# Concerns & Technical Debt

**Analysis Date:** 2026-04-22

## In-Progress Work

**Convention violations in non-page components:**
- `StatusDashboard` (`src/app/(pages)/(status)/status/_src/components/StatusDashboard/StatusDashboard.tsx:27`) uses `export function` instead of `export const` arrow function. Same issue in `CreateForm` (`src/app/(pages)/create/_src/components/CreateForm/CreateForm.tsx:13`), `QueryProvider` (`src/providers/QueryProvider.tsx:6`), `Input` (`src/components/atoms/Input/Input.tsx:33`), `Button` (`src/components/atoms/Button/Button.tsx:58`), `Modal` (`src/components/atoms/Modal/Modal.tsx:11`).
- The CLAUDE.md states "all functions must be arrow functions" and "never use export default", but all `page.tsx` and `layout.tsx` files use `export default function`. This is likely intentional for Next.js App Router compatibility but is undocumented as an exception.

**Duplicate `buildAIMoveHistory` function:**
- `buildAIMoveHistory` is defined identically in both `src/lib/repositories/lobby.repository.ts:22` and `src/lib/repositories/game.repository.ts:11`. This is a copy-paste that should be extracted to a shared utility.

**Debug logging left in production routes:**
- `src/app/api/join/route.ts:19` and `src/lib/repositories/join.repository.ts:43` both call `console.log` for the same join event — the log fires twice per join.
- `src/app/api/create/route.ts:12` logs game creation.
- `src/app/api/[gameId]/events/route.ts:92` logs cleanup.
- None of these use a structured logger — they produce raw plaintext to stdout.

**`GameSSEProvider` data not fully typed from the network:**
- In `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`, SSE event payloads are parsed with `JSON.parse(e.data)` without schema validation. Type casts are implicit. A malformed server payload will propagate as `null`/`undefined` into state silently.

---

## Technical Debt

**In-memory state with no persistence or eviction policy:**
- All game state lives in `Map` singletons: `src/lib/models/games.model.ts`, `src/lib/models/playerTokens.model.ts`, `src/lib/models/connections.model.ts`, `src/lib/models/disconnectTimers.model.ts`.
- Games are only deleted when both players disconnect (after a 30s timeout) or when an owner explicitly leaves. Finished games with no rematch request are never cleaned up. Over time, the `games` and `playerTokens` maps grow unboundedly.
- The `disconnectTimers` map tracks `NodeJS.Timeout` by token but only one timer is ever set per token. If a player reconnects and disconnects repeatedly, only the last timer is tracked — prior timers are leaked.

**AI detection by name prefix (fragile):**
- `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx:169-170` detects AI games by checking `p.name.startsWith("AI (")`. This is a string-matching heuristic on the player name field. The canonical source of truth (`game.aiDifficulty`) exists on the server-side `Game` type but is stripped by `sanitizeGame`. Any player named "AI (xyz)" would trigger incorrect AI move history recording.

**`findTokenByGameAndPlayer` is O(n) over all tokens:**
- `src/lib/services/playerToken.service.ts:227-239` iterates the entire `playerTokens` map to find a token by gameId + playerIndex. Called on every kick, rematch request, rematch deny, and rematch accept. Scales poorly as concurrent games increase.

**`deleteTokensByGame` is also O(n):**
- `src/lib/services/playerToken.service.ts:242-253` scans all tokens to find those belonging to a game. Called on owner leave, game deletion, and rematch.

**`getActiveConnectionCount` is misleading:**
- `src/lib/services/playerToken.service.ts:256-258` returns `playerTokens.size`, which counts registered tokens, not active SSE connections. The name implies connection count.

**SSE check in `StatusDashboard` is not a real check:**
- `src/app/(pages)/(status)/status/_src/components/StatusDashboard/StatusDashboard.tsx:72-83` marks "SSE Connection" as success unconditionally — the try block contains only `updateCheck(...)` and no actual SSE probe. The catch block is dead code.

---

## Security Concerns

**`SERVER_SECRET` is ephemeral (regenerated on restart):**
- `src/lib/services/playerToken.service.ts:6` generates `SERVER_SECRET` with `crypto.randomBytes(32)` at module load time. Every server restart (including Next.js hot reload in development) invalidates all existing player tokens. Players mid-game during a restart will receive 401 errors with no recovery path.
- In a multi-instance deployment (e.g., multiple Vercel containers), each instance generates a different secret, so tokens minted by one instance will be rejected by another. The app is incompatible with horizontal scaling as currently implemented.

**SSE token in URL query parameter:**
- `src/app/api/[gameId]/events/route.ts` accepts the player token as a query parameter (`?token=...`) because `EventSource` does not support custom headers. This causes the token to appear in server access logs, proxy logs, and browser history. The token is HMAC-signed and bound to a specific game+player, so the exploitability is limited, but the exposure is worth noting.

**No rate limiting on any API route:**
- All POST routes (`/api/create`, `/api/join`, and all game action routes) accept unlimited requests. A client can create an unlimited number of games or attempt to exhaust memory. No IP-based throttling, no concurrency limit.

**No input sanitization for player names:**
- Player names pass through Zod schema validation (min/max length enforced) but are rendered directly in React components. This is safe in React's default output, but the name is also emitted in SSE event payloads and in `console.log` statements. If log aggregation systems are added later, unsanitized names could cause log injection.

---

## Performance Risks

**All game state is in-memory — no persistence:**
- A server crash or restart loses all active game state. Players receive auth errors and there is no reconnect mechanism beyond rejoining a new game.

**No game count cap:**
- `src/lib/services/game.service.ts` has `getGameCount()` but nothing calls it to enforce a maximum. The `games` map will grow until memory is exhausted.

**Each SSE connection holds a `ReadableStream` controller open indefinitely:**
- `src/app/api/[gameId]/events/route.ts` sets a heartbeat at 15s intervals. There is no maximum session duration. Long-lived games (or abandoned sessions that never trigger the abort signal) will hold file descriptors and memory permanently.

**`buildAIMoveHistory` in `game.repository.ts:14` concatenates `aiMoveHistory` with current round results on every `advanceToNextRound` call:**
- For `hard` difficulty, the history array grows every round. At scale across many rounds it creates redundant allocations, though for a typical 1/3/5-round game this is negligible.

---

## Missing Coverage

**Zero unit tests for server-side logic:**
- No tests exist for `src/lib/repositories/`, `src/lib/services/`, or `src/lib/utils/`. The game state mutation logic (`submitMove`, `advanceToNextRound`, `markPlayerReady`, `executeRematch`), AI move generation (`generateAIMove`), and round resolution (`resolveRound`) are all untested at the unit level.
- The only schema tests are in `src/schemas/*/schema.test.ts`. Business logic is covered only by the single E2E test file.

**Single E2E test file with limited scenarios:**
- `src/tests/e2e/game.spec.ts` covers create/join/ready/play/rematch for 1-round and 3-round games. No E2E tests exist for: kick player, leave game, AI opponent game, disconnect/reconnect behavior, or error states (full game, already started).

**No tests for `GameSSEProvider`:**
- The SSE event handling, routing logic, and rematch state machine in `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx` have no unit tests.

**No tests for form mutation hooks:**
- `useCreateGameMutation`, `useJoinGameMutation`, `useMarkPlayerReadyMutation`, `useAddAIPlayerMutation`, and rematch mutation hooks all lack tests.

---

## Known Issues

**Double `console.log` on player join:**
- `src/app/api/join/route.ts:19` logs the join event, and `src/lib/repositories/join.repository.ts:43` logs the same event from inside the repository. Every join produces two identical log lines.

**Guest leaving resets `playerIndex` implicitly:**
- `src/lib/repositories/lobby.repository.ts:156` splices `game.players` array when a guest leaves. If the owner then calls any repository function using `meta.playerIndex`, the index is still valid (owner is always index 0). However, if a future game phase ever allowed mid-game leaves, `splice` would shift indices and corrupt existing `playerIndex` references in `playerTokens` model.

**`rematch-game-created` event sends old token as the connection key:**
- `src/lib/repositories/rematch.repository.ts:80-86` sends the `rematch-game-created` event to the player using the *old* token as the lookup key (`sendToPlayer({ token: oldToken })`). The new game has already moved SSE connections via `moveConnectionsToGame`, so this works. However, between `moveConnectionsToGame` and the `sendToPlayer` calls, the old token is already gone from `playerTokens` (deleted by `deleteTokensByGame` at line 89 — but called *after* the sends). Order dependency here is fragile.

**`acceptRematch` can be called by either player with no role check:**
- `src/app/api/[gameId]/results/rematch/accept/route.ts` allows both `OWNER` and `GUEST` roles. The repository (`src/lib/repositories/rematch.repository.ts:129`) checks that `rematchRequestedBy` is set but does not verify the caller is the *opponent* of the requester. A player could accept their own rematch request.
