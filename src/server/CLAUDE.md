# src/server — Server-side Infrastructure

Pure server-side module. No browser APIs, no HTTP concerns. Follows a strict layered architecture: routes → repositories → services → models.

**Never skip a layer.** Routes must not import models directly.

## Layer responsibilities

| Layer | Location | Role |
|---|---|---|
| Models | `models/` | In-memory `Map` singletons — raw data stores |
| Services | `services/` | Named functions over a single model — no HTTP concerns |
| Repositories | `repositories/` | Compose services into one domain action per route |
| Utils | `utils/` | Pure helpers with no model dependencies |

## Models

- `connections.model.ts` — `connections: Map<gameId, Map<token, SSEController>>`

Models are singletons. Only services import them.

## Services

Each service owns exactly one model.

- `game.service.ts` — `setGame`, `deleteGame`, `hasGame`, `getGameById`, `updateGame`, `markGameAbandoned`, `generateGameId` — all async; reads return copies, so every mutation goes through `updateGame` (or an explicit `setGame`). Keep side effects (`trackAction`, broadcasts, token writes) outside `mutate`
- `playerToken.service.ts` — `createPlayerToken`, `authenticatePlayer`, `authenticateSSE`, `getPlayerMeta`, `setPlayerToken`, `deletePlayerToken`, `findTokenByGameAndPlayer`, `deleteTokensByGame` — async, backed by Redis (`token:{t}` hash + `game:{id}:tokens` set)
- `sse-connections.service.ts` — `addConnection`, `removeConnection`, `sendToConnection` (this instance only), `broadcastToGame`, `sendToPlayer`, `dropConnections` (published through Redis, so they reach players on every server instance; always `await` them, or Vercel may freeze the function first)
- `player-presence.service.ts` — `markPlayerOnline`, `markPlayerAway`, `markPlayerGone`, `isPlayerOnline`, `isPlayerAway` — one Redis key per token holding the presence and the connection id, so an old connection cannot override a newer one
- `reaction-cooldown.service.ts` — `startReactionCooldown` — atomic Redis key with expiry, `false` while the player must wait

## Repositories

One file per route domain. Each exported function maps to one API action.

- `create.repository.ts` — `createGame`
- `join.repository.ts` — `joinGame`
- `lobby.repository.ts` — `markPlayerReady`, `addAIPlayer`, `kickPlayer`, `leaveGame`
- `game.repository.ts` — `submitMove`, `submitTimeout`, `advanceToNextRound`
- `connection.repository.ts` — `openPlayerConnection`, `closePlayerConnection` — a dropped player has 30 seconds to return (`player-reconnecting` → `player-reconnected` or `player-disconnected`). `vercel.json` turns on `supportsCancellation` for the events route; without it Vercel never reports a dropped player
- `rematch.repository.ts` — `requestRematch`, `acceptRematch`, `denyRematch`
- `reaction.repository.ts` — `claimReaction`

## Redis

Persistence layer for games and tokens. Services import it the way they import models; `models/` keeps only the SSE connections open on this instance.

- `client.ts` — `getRedisClient` — ioredis singleton cached on `globalThis.__redis` (HMR-safe, lazy connect, reads `REDIS_URL`)
- `keys.ts` — `buildGameKeys`, `buildTokenKey`, `buildReactionCooldownKey`, `buildGameChannel`, `buildPresenceKey` — the only place Redis key and channel names are built
- `game.serializer.ts` — `serializeGame`, `deserializeGame` — `Game` ↔ meta hash + players/rounds JSON lists
- `player-meta.serializer.ts` — `serializePlayerMeta`, `deserializePlayerMeta` — `PlayerMeta` ↔ hash
- `refresh-game-ttl.ts` — `refreshGameTTL` — sets the TTL on every game key and its tokens in one `MULTI`
- `save-game.ts` — `saveGame` — Lua compare-and-set on `meta.version`: rewrites meta/players/rounds atomically, keeps the remaining TTL when it is shorter, returns `false` on a stale version
- `game-ttl.ts` — `MAX_GAME_LIFETIME_SECONDS` (3600), `FINISHED_GAME_TTL_SECONDS` (300), `ABANDONED_GAME_TTL_SECONDS` (600). A game's deadline is set when it is created and only ever shortens: `saveGame` and `refreshGameTTL` never extend it, so no game outlives its players' tokens
- `client.mock.ts` — `ioredis-mock` client for unit tests: `vi.mock("@/server/redis/client", () => import("@/server/redis/client.mock"))`

## Utils

Pure functions — no model or service imports.

- `errors.ts` — `ApiError` (extends `Error` with `.status`)
- `capture-error.ts` — `handleApiError`, `captureApiError` (Sentry)
- `pick-ai-card-back.ts` — `pickAICardBack` — picks a random card back different from the owner's
- `resolve-round.ts` — `resolveRound` — determines round winner from two moves
- `start-round-timer.ts` — `startRoundTimer` — sets the 15 s `roundDeadline`; none against the AI or when `hasTimer` is off
- `pick-random-move.ts` — `pickRandomMove` — even random move
- `generate-ai-move.ts` — `generateAIMove` — picks AI move based on difficulty + history
- `sanitize-game.ts` — `sanitizeGame` — strips server-only fields before broadcasting
