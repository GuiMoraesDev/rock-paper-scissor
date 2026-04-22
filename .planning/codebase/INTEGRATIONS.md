# Integrations

**Analysis Date:** 2026-04-22

## External Services

**Sentry** — error tracking, performance monitoring, and request error capture
- SDK: `@sentry/nextjs` 10.48+
- Server config: `sentry.server.config.ts`
- Edge config: `sentry.edge.config.ts`
- Next.js instrumentation hook: `src/instrumentation.ts`
- Client instrumentation: `src/instrumentation-client.ts`
- Org: `guilherme-moraes`, Project: `rps-web-client`
- Tracing sample rate: `1` (100%, all environments)
- Tunnel route: `/monitoring` (proxies browser reports through Next.js to bypass ad-blockers)
- Vercel Cron Monitors: enabled via `automaticVercelMonitors`
- Captures unhandled request errors via `Sentry.captureRequestError`
- Error helper: `src/lib/utils/capture-error.ts` — `captureApiError` sends unknown errors to Sentry

## APIs Consumed

No third-party REST or GraphQL APIs consumed. All data flows through the app's own Next.js API routes:

- `POST /api/create` — create game
- `POST /api/join` — join game
- `GET /api/[gameId]/events?token=<signed>` — SSE stream
- `GET /api/[gameId]/check` — game existence check
- `POST /api/[gameId]/lobby/{ready|add-ai|kick|leave}`
- `POST /api/[gameId]/game/{move|next-round}`
- `POST /api/[gameId]/results/rematch/{request|accept|deny}`

Client HTTP calls go through axios instance at `src/services/api.ts`. No external API base URLs are configured beyond `NEXT_PUBLIC_SERVER_URL` (legacy, see env vars).

## Storage / Databases

**No persistent database.** All game state is held in in-memory `Map` singletons on the Node.js process:

- `src/lib/models/games.model.ts` — `Map<gameId, Game>`
- `src/lib/models/connections.model.ts` — `Map<gameId, Map<token, SSEController>>`
- `src/lib/models/playerTokens.model.ts` — `Map<token, PlayerMeta>`
- `src/lib/models/disconnectTimers.model.ts` — `Map<token, NodeJS.Timeout>`

State is lost on server restart. No database client, ORM, or caching layer (Redis, Memcached, etc.) is present.

**Browser storage:**
- `sessionStorage` — player token and game ID are persisted client-side; AI move history stored per session. Managed via `src/lib/game-api.ts`.

## Authentication

Custom HMAC-SHA256 token scheme — no external auth provider (no NextAuth, Auth0, Clerk, etc.):
- Tokens are generated server-side using `node:crypto` (`src/lib/services/playerToken.service.ts`)
- Server secret: ephemeral `crypto.randomBytes(32)` — regenerated on each process start
- Token format: `base64url(payload).base64url(hmac-sha256)`
- POST routes validate via `X-Player-Token` request header
- SSE route validates via `?token=` query parameter

## Environment Variables

Keys found in `.env.example`:
- `NEXT_PUBLIC_SERVER_URL` — URL of a Socket.IO server (legacy; appears unused in current SSE-based architecture)

Keys referenced in code:
- `NEXT_RUNTIME` — injected by Next.js runtime (`"nodejs"` or `"edge"`); used in `src/instrumentation.ts` to load the correct Sentry config
- `CI` — standard CI flag; used in `playwright.config.ts` to control dev server reuse and Sentry source map upload verbosity

Sentry DSN is hardcoded in `sentry.server.config.ts` and `sentry.edge.config.ts` (not read from env).

## Infrastructure / Deployment

- **Hosting:** Vercel (inferred from `automaticVercelMonitors: true` in `next.config.js` and Sentry Vercel Cron integration)
- **Deployment model:** Serverless via Vercel; Next.js App Router with API route handlers
- **In-memory state limitation:** serverless deployments may run multiple instances; in-memory Maps are per-instance and not shared across instances
- **CI:** `CI` env var referenced in Playwright and Sentry configs; no CI pipeline config file (`.github/`, `Jenkinsfile`, etc.) detected in the repository root
- **Containerization:** No `Dockerfile` or `docker-compose.yml` detected

## Webhooks & Callbacks

- No incoming webhooks from external services
- No outgoing webhooks configured

---

*Integration audit: 2026-04-22*
