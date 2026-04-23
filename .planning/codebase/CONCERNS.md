# Codebase Concerns

**Analysis Date:** 2026-04-23

## Technical Debt

**Ephemeral HMAC secret — tokens invalidated on every server restart:**
- Issue: `SERVER_SECRET` is generated with `crypto.randomBytes(32)` at module load time in `src/server/services/playerToken.service.ts` (line 6). Every cold start or hot reload produces a new secret, invalidating all existing player tokens and SSE connections instantly.
- Files: `src/server/services/playerToken.service.ts`
- Impact: Players mid-game get silently kicked on any deploy or serverless cold start. On Vercel, different function instances each have their own secret, making the app incompatible with horizontal scaling.
- Fix approach: Read from `process.env.TOKEN_SECRET` and throw a descriptive startup error if missing.

**`buildAIMoveHistory` duplicated across two repositories:**
- Issue: Identical private function copied verbatim into both `src/server/repositories/lobby.repository.ts` (line 23) and `src/server/repositories/game.repository.ts` (line 12). Both have the same logic and type signature.
- Files: `src/server/repositories/lobby.repository.ts`, `src/server/repositories/game.repository.ts`
- Impact: Any fix to AI move history logic must be applied in two places. Silent drift risk.
- Fix approach: Extract to `src/server/utils/build-ai-move-history.ts` and import in both repositories.

**`status: "ready"` defined in types but never set by any server code:**
- Issue: `Game.status` and `GameState.status` both include `"ready"` in their union types (`src/@types/game.types.ts` lines 25, 54), but no server repository or service ever transitions a game to `"ready"` status. The client routing in `GameSSEProvider.tsx` maps `"ready"` to `/lobby` (line 103), so it passes through silently.
- Files: `src/@types/game.types.ts`, `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`
- Impact: Misleading type contract. Devs reading the types assume `"ready"` is a valid server-emitted transition.
- Fix approach: Remove `"ready"` from both unions, or implement the server-side transition if it was intended.

**Stale CLAUDE.md "In progress" note for `api/_lib/` migration:**
- Issue: The root `CLAUDE.md` documents `api/_lib/` as legacy code being migrated. That directory was deleted in commit `318212b`. The note now points to non-existent code.
- Files: `CLAUDE.md`
- Fix approach: Remove the "In progress" block and the `api/_lib/` entry from the API Routes section.

## Security Concerns

**HMAC secret not environment-configurable (overlaps with Technical Debt):**
- Risk: Tokens cannot survive restarts. On serverless platforms a new function instance always has a new secret, so tokens minted by one instance are rejected by another.
- Files: `src/server/services/playerToken.service.ts`
- Current mitigation: None.
- Recommendations: Use `process.env.TOKEN_SECRET` with a startup assertion.

**No rate limiting on public game creation/join routes:**
- Risk: `POST /api/create` and `POST /api/join` require no authentication and have no request throttling. An attacker can flood the server with games, exhausting in-memory state and triggering the 100-attempt `generateGameId` loop.
- Files: `src/app/api/create/route.ts`, `src/app/api/join/route.ts`
- Current mitigation: None.
- Recommendations: Add IP-based rate limiting via Next.js middleware or platform-level throttling (e.g., Vercel's edge rate limiting).

**Player token exposed as URL query parameter for SSE:**
- Risk: The HMAC-signed token is passed as `?token=<value>` in the SSE URL (`GameSSEProvider.tsx` line 40). Query parameters appear in server access logs, browser history, and Referrer headers.
- Files: `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`, `src/app/api/[gameId]/events/route.ts`
- Current mitigation: Token is HMAC-signed and bound to a specific game+player, so it is not forgeable. The EventSource API does not support custom headers, making the query param the only standard mechanism.
- Recommendations: Accept this as a known limitation of EventSource. Document the trade-off explicitly.

**No HTTP security headers configured:**
- Risk: `next.config.js` exports a bare empty config (no security headers beyond Next.js defaults). No `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, or `Strict-Transport-Security` are set.
- Files: `next.config.js`
- Current mitigation: None beyond Next.js defaults.
- Recommendations: Add a `headers()` export with standard security headers.

**`acceptRematch` does not verify the caller is the opponent of the requester:**
- Risk: `src/app/api/[gameId]/results/rematch/accept/route.ts` allows both `OWNER` and `GUEST` roles. The repository (`src/server/repositories/rematch.repository.ts` line 132) checks that `rematchRequestedBy` is set but not that the caller is the opposing player. A player could accept their own rematch request.
- Files: `src/server/repositories/rematch.repository.ts`, `src/app/api/[gameId]/results/rematch/accept/route.ts`
- Current mitigation: Functionally benign since both players end up in the new game, but it is a logic gap.
- Fix approach: In `acceptRematch`, verify `playerIndex !== game.rematchRequestedBy`.

## Scalability Limits

**All state in process-local `Map` singletons — zero horizontal scale:**
- Issue: `games`, `connections`, `playerTokens`, and `disconnectTimers` are plain JavaScript `Map` objects in the Node.js process heap. No shared store.
- Files: `src/server/models/games.model.ts`, `src/server/models/connections.model.ts`, `src/server/models/playerTokens.model.ts`, `src/server/models/disconnectTimers.model.ts`
- Impact: Multiple server instances cannot share game state. Players on different instances cannot join the same game. SSE connections cannot be load-balanced across instances. A process crash loses all state.
- Scaling path: Replace `Map` singletons with a shared store (Redis, Upstash) and move SSE broadcasting to a pub/sub layer. This is a large architectural change.

**Finished games are never automatically cleaned up:**
- Issue: A game that reaches `status: "finished"` and is then abandoned stays in the `games` and `playerTokens` maps permanently. Cleanup only happens on: explicit leave, kick, or when both players disconnect and the 30-second timer fires with zero remaining connections.
- Files: `src/app/api/[gameId]/events/route.ts` (lines 88-96), `src/server/models/games.model.ts`
- Current capacity: Unlimited — memory grows with every abandoned finished game.
- Fix approach: Add a TTL-based `setInterval` sweep (in `instrumentation.ts`) that deletes `finished`-status games and their tokens older than N minutes.

**Linear scan for token lookups scales O(n) with token count:**
- Issue: `findTokenByGameAndPlayer` and `deleteTokensByGame` both iterate the full `playerTokens` Map with `.forEach` to find tokens by `gameId`.
- Files: `src/server/services/playerToken.service.ts` (lines 227-253)
- Impact: Negligible at small scale. Noticeable if hundreds of concurrent games exist.
- Fix approach: Maintain a reverse index `Map<gameId, Set<token>>` for O(1) game-scoped lookups.

**No cap on concurrent games:**
- Issue: `getGameCount()` exists in `src/server/services/game.service.ts` but nothing calls it to enforce a limit. The `games` map will grow until memory is exhausted.
- Files: `src/server/services/game.service.ts`, `src/app/api/create/route.ts`
- Fix approach: Check `getGameCount()` in the create route and reject with 503 if it exceeds a configurable maximum.

## Missing Test Coverage

**Zero unit tests for all server-side code:**
- What's not tested: The entire `src/server/` directory has no test files. This includes: HMAC token auth logic, game state mutation logic (`submitMove`, `advanceToNextRound`, `markPlayerReady`, `executeRematch`), AI move generation, round resolution, game ID generation, and the sanitize-game utility.
- Files: `src/server/services/`, `src/server/repositories/`, `src/server/utils/`
- Risk: Core game rules (scoring, round resolution, AI logic, rematch flow) can regress silently. Auth edge cases are only caught by e2e tests.
- Priority: High. These are pure functions with no I/O — straightforward to unit test with Vitest.

**`GameSSEProvider` has no unit tests:**
- What's not tested: All SSE event handlers, routing side effects, rematch state machine, and AI move history writes in `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx` (271 lines).
- Files: `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`
- Risk: SSE message handling is the primary real-time data path. Unit-level regression on event parsing or state transitions goes undetected.
- Priority: High. Mock `EventSource` and test each event handler in isolation.

**No tests for `CreateForm` or `JoinForm`:**
- What's not tested: `src/app/(pages)/create/_src/components/CreateForm/CreateForm.tsx` and `src/app/(pages)/join/_src/components/JoinForm/JoinForm.tsx` — the entry points for all game sessions.
- Files: `src/app/(pages)/create/_src/components/CreateForm/CreateForm.tsx`, `src/app/(pages)/join/_src/components/JoinForm/JoinForm.tsx`
- Risk: Form validation, mutation wiring, and error display are untested at unit level.
- Priority: Medium.

**API route handlers have no tests:**
- What's not tested: None of the 11 route handlers in `src/app/api/` have unit or integration tests.
- Files: `src/app/api/[gameId]/game/move/route.ts`, `src/app/api/[gameId]/lobby/ready/route.ts`, and all sibling routes.
- Risk: Auth bypass via malformed tokens, incorrect HTTP status codes, and Zod validation edge cases are only covered by the single E2E test file.
- Priority: Medium. Route handlers can be tested by constructing `Request` objects directly without an HTTP server.

**E2E tests cover limited game scenarios:**
- What's not tested in `src/tests/e2e/game.spec.ts`: kick player, leave game, AI opponent full game flow, disconnect/reconnect behavior, error states (full game, game already started).
- Files: `src/tests/e2e/game.spec.ts`
- Priority: Low — good to have but the unit test gaps are more urgent.

## Architecture Risks

**`GameState` omits `aiDifficulty` — client detects AI games by player name prefix:**
- Issue: `GameState` (the sanitized client type, `src/@types/game.types.ts` line 50) does not expose `aiDifficulty`. The client detects AI games by checking `p.name.startsWith("AI (")` in `GameSSEProvider.tsx` (lines 169-170). This is a brittle heuristic: any human player named "AI (easy)" would trigger incorrect AI move history recording. Renaming the AI name format on the server would silently break client behavior without a type error.
- Files: `src/@types/game.types.ts`, `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`, `src/server/utils/sanitize-game.ts`
- Fix approach: Add `isAIGame: boolean` to `GameState` and populate it in `sanitizeGame`. Remove the name-based heuristic from the client.

**Disconnect cleanup may leak tokens for disconnected player when opponent stays connected:**
- Issue: The cleanup `setTimeout` in `src/app/api/[gameId]/events/route.ts` (lines 88-94) only calls `deleteGame` (and thus token cleanup) if `getGameConnectionCount(gameId) === 0`. If player 1 disconnects but player 2 stays connected, the timer fires but does NOT delete the game — and player 1's token is never deleted.
- Files: `src/app/api/[gameId]/events/route.ts`
- Impact: Stale tokens accumulate in `playerTokens` Map. Disconnected player holds a slot indefinitely.
- Fix approach: In the timer callback, always delete the disconnected player's token regardless of whether the whole game is cleaned up.

**`leaveGame` splices `game.players` array — fragile index semantics:**
- Issue: `leaveGame` in `src/server/repositories/lobby.repository.ts` (line 170) calls `game.players.splice(playerIndex, 1)` when a GUEST leaves. Splicing shifts array indices, potentially invalidating `playerIndex` values stored in `PlayerMeta`. Currently safe because only the GUEST (index 1) can splice in the lobby and the OWNER is always index 0, but the invariant is implicit rather than enforced.
- Files: `src/server/repositories/lobby.repository.ts`
- Fix approach: Use a `null` sentinel slot instead of splicing, or add an explicit invariant check.

**SSE event payloads are parsed without schema validation:**
- Issue: In `GameSSEProvider.tsx`, all SSE event handlers call `JSON.parse(e.data)` without validating the shape with a Zod schema. A malformed server payload propagates silently as `undefined` into React state.
- Files: `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`
- Impact: Low risk in a controlled deployment, but schema drift between server and client would produce silent UI failures rather than clear errors.
- Fix approach: Add Zod schemas for each SSE event payload shape and parse in each handler.

## Improvement Opportunities

**Extract `buildAIMoveHistory` to a shared utility** (quick win, eliminates duplication):
- Create `src/server/utils/build-ai-move-history.ts` and update both callers: `src/server/repositories/lobby.repository.ts` and `src/server/repositories/game.repository.ts`.

**Add `isAIGame` to `GameState` and `sanitizeGame`** (small change, removes brittle heuristic):
- One field added to `src/@types/game.types.ts`, one line in `src/server/utils/sanitize-game.ts`, one-line fix in `GameSSEProvider.tsx`.

**Add `TOKEN_SECRET` environment variable support** (security + deploy reliability):
- One change in `src/server/services/playerToken.service.ts`. Enables stable tokens across restarts and multi-instance deployments.

**Add security headers to `next.config.js`** (low-effort, high-value):
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, basic `Content-Security-Policy`. Five lines of config.

**Add finished-game TTL sweep** (prevents memory leak):
- A `setInterval` in `instrumentation.ts` that purges `finished`-status games older than a configurable TTL and removes their tokens.

**Write unit tests for `src/server/`** (highest priority test gap):
- `resolve-round.ts` and `generate-ai-move.ts` are the most valuable first targets — they encode core game rules and are pure functions with no dependencies.

---

*Concerns audit: 2026-04-23*
