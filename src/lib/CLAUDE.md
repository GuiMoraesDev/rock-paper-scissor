# Lib

Shared server-side infrastructure and client utilities for the app. Organized as MVC layers: models → services → repositories.

## Structure

```
src/lib/
├── models/           # In-memory data stores (singletons)
├── services/         # Business logic and data access operations
├── repositories/     # Orchestration layer — compose services into domain actions
├── utils/            # Shared utilities (error types, error handling)
├── game-api.ts       # Client-side token and AI move history helpers
├── gameplay.ts       # Server-side game logic (AI strategy, move resolution)
└── types.ts          # Shared game types
```

## Models

Raw in-memory `Map` singletons. Never import models directly in route handlers — use services instead.

- **`games.model.ts`** — `Map<gameId, Game>`: the active game registry.
- **`connections.model.ts`** — `Map<gameId, Map<token, SSEController>>`: active SSE connections per game.
- **`playerTokens.model.ts`** — `Map<token, PlayerMeta>`: registered player tokens (revocation store).
- **`disconnectTimers.model.ts`** — `Map<token, NodeJS.Timeout>`: pending disconnect grace-period timers.

## Services

Thin wrappers around models. Each service owns one concern and exposes named functions.

- **`game.service.ts`** — CRUD over `games` model: `setGame`, `deleteGame`, `hasGame`, `getGameById`, `getGameCount`, `generateGameId`
- **`playerToken.service.ts`** — HMAC token lifecycle and auth: `createPlayerToken`, `setPlayerToken`, `deletePlayerToken`, `getPlayerMeta`, `findTokenByGameAndPlayer`, `deleteTokensByGame`, `authenticatePlayer`, `authenticateSSE`, `getActiveConnectionCount`
- **`sse-connections.service.ts`** — SSE connection management and broadcast: `addConnection`, `removeConnection`, `hasConnection`, `getGameConnectionCount`, `broadcastToGame`, `sendToPlayer`, `moveConnectionsToGame`, `removeGameConnections`
- **`timers.service.ts`** — Disconnect grace-period timers: `setDisconnectTimer`, `clearDisconnectTimer`, `getDisconnectTimer`

## Repositories

Orchestrate services into single domain operations for a route. Each repository function is one named action that a route handler calls.

- **`create.repository.ts`** — `createGame`: generates a unique game ID, mints the owner token, initializes the `Game` record, registers it in the game store and token store.
- **`join.repository.ts`** — `joinGame`: validates game state, mints the guest token, appends the player to the game, registers the token.

> **In progress:** remaining in-game routes (`[gameId]/lobby/*`, `[gameId]/game/*`, `[gameId]/results/rematch/*`) still call `api/_lib/` directly. They will be migrated to repositories here.

## Utils

- **`errors.ts`** — `ApiError` class (extends `Error` with a `.status` field). Throw these from repositories/services; catch them in `handleApiError`.
- **`capture-error.ts`** — `handleApiError` (returns a `NextResponse` from any thrown error: `ApiError` → status code, `ZodError` → 400, unknown → 500 + Sentry capture) and `captureApiError` (sends to Sentry).

## Client-side module

- **`game-api.ts`** — Browser-only. Token management (`getPlayerToken`, `setPlayerToken`, `clearPlayerToken`, `getStoredGameId`) and AI move history (`getAIMoveHistory`). Reads/writes `sessionStorage`. Does **not** make HTTP calls — those live in `src/services/`.

## Conventions

- **Layer order:** routes → repositories → services → models. Never skip a layer downward (routes must not import models directly).
- **Single responsibility:** each service file owns one model; each repository file owns one domain action.
- **No UI code here.** Everything in `src/lib/` is server-side infrastructure or browser-only utilities — no React imports.
- Game communication uses SSE (server→client) and HTTP POST (client→server) via Next.js API routes — no external server.
