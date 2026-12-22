# Integrations

**Analysis Date:** 2026-04-23

## External Services

**Sentry** — error tracking, performance monitoring, and request error capture
- SDK: `@sentry/nextjs` 10.48+
- Server config: `sentry.server.config.ts`
- Edge config: `sentry.edge.config.ts`
- Org: `guilherme-moraes`, Project: `rps-web-client`
- Tracing sample rate: `1` (100%, all environments)
- Tunnel route: `/monitoring` (proxies browser reports through Next.js to bypass ad-blockers)
- Vercel Cron Monitors: enabled via `automaticVercelMonitors` in `next.config.js`
- Error helper: `src/server/utils/capture-error.ts` — `captureApiError` sends unknown errors to Sentry

## Internal Service Boundaries

All client→server communication goes through Next.js API routes. The client HTTP layer (`src/services/`) wraps axios; components never call `fetch` or axios directly.

**Client-side service files:**
- `src/services/api.ts` — shared axios instance with `X-Player-Token` interceptor
- `src/services/lobby.api.ts` — `createGame`, `joinGame`, `markPlayerReady`, `addAIPlayer`, `kickPlayer`, `leaveGame`
- `src/services/game.api.ts` — `makeMove`, `startNextRound`
- `src/services/results.api.ts` — `requestRematch`, `acceptRematch`, `denyRematch`

**Server-side layer boundaries (strict, no layer skipping):**
- Routes (`src/app/api/`) → Repositories (`src/server/repositories/`) → Services (`src/server/services/`) → Models (`src/server/models/`)

**API routes:**
- `POST /api/create` — create game (no token required)
- `POST /api/join` — join game (no token required)
- `GET /api/[gameId]/events?token=<signed>` — SSE stream
- `GET /api/[gameId]/check` — game existence check (no token required)
- `POST /api/[gameId]/lobby/{ready|add-ai|kick|leave}` — requires `X-Player-Token`
- `POST /api/[gameId]/game/{move|next-round}` — requires `X-Player-Token`
- `POST /api/[gameId]/results/rematch/{request|accept|deny}` — requires `X-Player-Token`

## Authentication / Authorization

Custom HMAC-SHA256 token scheme — no external auth provider (no NextAuth, Auth0, Clerk, etc.):
- Tokens generated server-side using `node:crypto` in `src/server/services/playerToken.service.ts`
- Server secret: ephemeral `crypto.randomBytes(32)` — regenerated on each process start; not persistent across restarts
- Token format: `base64url(payload).base64url(hmac-sha256)` where payload encodes `{ gameId, playerIndex, nonce }`
- Token verified with `crypto.timingSafeEqual` to prevent timing attacks
- Tokens are also registered in `playerTokens` model for revocation support
- POST routes validate token via `X-Player-Token` request header (`authenticatePlayer`)
- SSE route validates token via `?token=` query parameter (`authenticateSSE`)
- Roles: `OWNER` (creator) and `GUEST` (joiner) — some actions restricted by role
- Client persists token in `sessionStorage` via `src/lib/player-session.ts`

## Real-time / Eventing

**Protocol:** Server-Sent Events (SSE) — unidirectional server→client push; no WebSockets

**Connection management:**
- Single persistent `EventSource` per game session, opened in `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`
- One connection survives all phase transitions (lobby → game → results)
- Server connections tracked in `src/server/models/connections.model.ts`
- `src/server/services/sse-connections.service.ts` — `broadcastToGame`, `sendToPlayer`, `moveConnectionsToGame`

**SSE endpoint:** `GET /api/[gameId]/events?token=<signed>`

**Events emitted by server (server→client):**

| Event | Payload | Trigger |
|-------|---------|---------|
| `game-state` | `{ game, playerIndex }` | Initial connection |
| `game-updated` | `{ game }` | Any game state change |
| `round-result` | `{ game, roundResult }` | Round resolved |
| `game-finished` | `{ game }` | Final round completed |
| `player-kicked` | `{ message }` | Player removed by owner |
| `player-disconnected` | `{ playerName }` | Player lost connection |
| `rematch-requested` | `{ playerName }` | Opponent requests rematch |
| `rematch-denied` | `{ playerName }` | Opponent declines rematch |
| `rematch-game-created` | `{ gameId, playerToken }` | New rematch game ready |
| `error-msg` | `{ message }` | Server-side error for player |

**Client→server:** HTTP POST only (no bidirectional channel)

**Disconnect handling:** Grace-period timers in `src/server/models/disconnectTimers.model.ts` managed by `src/server/services/timers.service.ts` — delayed cleanup allows reconnection within grace window

## Storage

**No persistent database.** All game state is held in in-memory `Map` singletons on the Node.js process:
- `src/server/models/games.model.ts` — `Map<gameId, Game>`
- `src/server/models/connections.model.ts` — `Map<gameId, Map<token, SSEController>>`
- `src/server/models/playerTokens.model.ts` — `Map<token, PlayerMeta>`
- `src/server/models/disconnectTimers.model.ts` — `Map<token, NodeJS.Timeout>`

State is lost on server restart. No database client, ORM, or caching layer present.

**Browser storage:**
- `sessionStorage` — player token and game ID persisted client-side; AI move history stored per session
- Managed via `src/lib/player-session.ts`

## Infrastructure / Deployment

- **Hosting:** Vercel (inferred from `automaticVercelMonitors: true` in `next.config.js`)
- **Deployment model:** Serverless; in-memory Maps are per-instance — state not shared across multiple Vercel instances
- **CI:** `CI` env var referenced in `playwright.config.ts` and `next.config.js`; no CI pipeline config file detected in the repo root
- **Containerization:** No `Dockerfile` or `docker-compose.yml` detected

## Environment Variables

- `NEXT_RUNTIME` — injected by Next.js (`"nodejs"` or `"edge"`); used in instrumentation to load correct Sentry config
- `CI` — standard CI flag; controls dev server reuse in Playwright and Sentry source map verbosity
- Sentry DSN is hardcoded in `sentry.server.config.ts` and `sentry.edge.config.ts` (not read from env)

---

*Integration audit: 2026-04-23*
