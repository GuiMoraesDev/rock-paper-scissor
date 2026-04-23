# Architecture

**Analysis Date:** 2026-04-23

## System Overview

A real-time multiplayer Rock Paper Scissors game built on Next.js 15 App Router. All game state lives in-memory on the server in plain `Map` singletons — no external database. Real-time updates flow server→client via SSE; client→server actions go through HTTP POST. No external state management library or WebSockets.

## Layer Model

The server follows a strict four-layer hierarchy in `src/server/`. Layers must be accessed top-down only — never skip a layer.

```
Routes  →  Repositories  →  Services  →  Models
```

| Layer | Location | Responsibility |
|---|---|---|
| Routes | `src/app/api/` | Parse request, authenticate, call one repository function, broadcast SSE, return response |
| Repositories | `src/server/repositories/` | Compose multiple services into one complete domain action per API route |
| Services | `src/server/services/` | Named functions scoped to a single model — no HTTP or broadcast concerns |
| Models | `src/server/models/` | Raw `Map` singletons — data storage only |
| Utils | `src/server/utils/` | Pure helper functions with no model or service dependencies |

**Hard rules:**
- Routes must never import models directly.
- Each service owns exactly one model.
- Utils (`resolve-round.ts`, `generate-ai-move.ts`, `sanitize-game.ts`, `errors.ts`, `capture-error.ts`) have no model or service dependencies.

**In-memory models:**
- `src/server/models/games.model.ts` — `Map<gameId, Game>`
- `src/server/models/connections.model.ts` — `Map<gameId, Map<token, SSEController>>`
- `src/server/models/playerTokens.model.ts` — `Map<token, PlayerMeta>`
- `src/server/models/disconnectTimers.model.ts` — `Map<token, NodeJS.Timeout>`

## Data Flow

### Game creation / join

1. Client POSTs to `/api/create` or `/api/join` (no token required).
2. Route handler parses body with Zod schema (`src/schemas/createGame/schema.ts` or `src/schemas/joinGame/schema.ts`), calls the repository function (`createGame` / `joinGame`).
3. Repository generates a unique game ID, mints an HMAC-signed player token, writes to `games` and `playerTokens` maps, returns sanitized `GameState` + token.
4. Client stores token in `sessionStorage` via `setPlayerToken()` in `src/lib/player-session.ts` and navigates to `/{gameId}/lobby`.

### SSE connection lifecycle

1. `GameSSEProvider` (`src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`) opens `EventSource` to `GET /api/{gameId}/events?token=<signed>`.
2. Route (`src/app/api/[gameId]/events/route.ts`) validates token via `authenticateSSE()`, registers `ReadableStream` controller in `connections` map, sends initial `game-state` event with sanitized `GameState` + `playerIndex`.
3. 15-second heartbeat (`": heartbeat\n\n"`) keeps connection alive.
4. On client disconnect (AbortSignal fires): removes connection, broadcasts `player-disconnected` event, schedules a 30-second cleanup timer — if no connections remain, the game is deleted.

### HTTP POST action → SSE broadcast

Example: player marks ready (`POST /api/[gameId]/lobby/ready`):

1. Client mutation hook calls service function from `src/services/lobby.api.ts` which POSTs via axios with `X-Player-Token` header (injected by interceptor in `src/services/api.ts`).
2. Route handler (`src/app/api/[gameId]/lobby/ready/route.ts`) calls `authenticatePlayer()` — verifies HMAC signature, revocation map, game membership, and role.
3. Route calls `markPlayerReady()` from `src/server/repositories/lobby.repository.ts`.
4. Repository calls `getGameById()` from `game.service.ts`, mutates game state, calls `sanitizeGame()` to produce a client-safe `GameState`.
5. Route calls `broadcastToGame()` from `sse-connections.service.ts` — iterates all registered SSE controllers for `gameId` and pushes `game-updated` event.
6. `GameSSEProvider` on each connected client receives the event, updates React state, and triggers `router.push()` if the game phase changed.

### Phase routing

`GameSSEProvider.resolveRoute()` maps `game.status` to URL:

| Status | Route |
|---|---|
| `waiting` / `ready` | `/{gameId}/lobby` |
| `playing` / `round-result` | `/{gameId}/game` |
| `finished` | `/{gameId}/results` |

On each `game-state` or `game-updated` event, the provider pushes the target route only if it differs from `usePathname()` (guarded via a `pathnameRef`).

## Component Boundaries

**Root layout** (`src/app/layout.tsx`):
- Wraps entire app with `AppProvider` (TanStack React Query + page view tracking) and renders `<Toaster>`.

**Game layout** (`src/app/(pages)/[gameId]/layout.tsx`):
- Provides `GameNotFoundProvider` and `GameSSEProvider` for all game-phase pages.
- `GameLayoutInner` renders guard screens (`GameNotFound`, `GameErrorScreen`, `GameLoadingScreen`) before showing children.

**Page components** (`lobby/page.tsx`, `game/page.tsx`, `results/page.tsx`):
- Server components. Delegate all interactivity to `*View` client components in `_src/views/`.

**View components** (`LobbyView`, `GameView`, `ResultsView`):
- `"use client"` components. Call `useGameSSE()` to access shared SSE state. Compose phase-specific sub-components from their own `_src/components/` directory.

**Shared atoms** (`src/components/atoms/`):
- `Button`, `Input`, `Modal`, `Toaster` — generic UI primitives used across all pages.

## State Management

All real-time game state flows through `GameSSEProvider`. It exposes via context (`useGameSSE()`):

| Field | Type | Updated by |
|---|---|---|
| `game` | `GameState \| null` | `game-state`, `game-updated`, `round-result`, `game-finished` SSE events |
| `playerIndex` | `number` | `game-state` event |
| `error` | `GameError \| null` | `player-disconnected` event or `EventSource.onerror` |
| `lastRoundResult` | `RoundResult \| null` | `round-result` event |
| `rematchState` | `"idle" \| "requested" \| "received"` | `rematch-*` SSE events + `markRematchSent()` / `markRematchCancelled()` |
| `rematchRequesterName` | `string` | `rematch-requested` SSE event |

`setGameNotFound` is NOT exposed via `useGameSSE()` — it comes from `useGameNotFound()` (separate context) and is called internally by `GameSSEProvider` on 404 responses.

No external state management library. Form state uses `react-hook-form` inside individual mutation hooks. Server-side state is plain `Map` mutations.

## Key Design Decisions

**HMAC-signed tokens:** Token format is `base64url(JSON payload).base64url(hmac_sha256)`. Payload contains `gameId`, `playerIndex`, and a UUID nonce. Tokens are also stored server-side in the `playerTokens` map, making them revocable (on kick/leave). SSE reads token from query param; POST routes read it from `X-Player-Token` header.

**Single SSE provider across game phases:** `GameSSEProvider` is mounted in `[gameId]/layout.tsx` and persists across lobby → game → results transitions — one `EventSource` for the entire session, no reconnection cost.

**In-memory state only:** No database. State is lost on server restart. Deliberate simplicity tradeoff.

**`sanitizeGame` as the SSE boundary:** Every broadcast sends a `GameState` (sanitized by `src/server/utils/sanitize-game.ts`), never the raw `Game`. Player `move` values are replaced with `hasChosen: boolean`. Moves are only revealed (`revealMoves: true`) in `round-result` and `finished` events.

**AI move pre-generation:** AI move for the next round is computed and stored on `Game.players[1].move` at round-start time inside `advanceToNextRound()` and `markPlayerReady()`. The value is stripped by `sanitizeGame` until reveal.

## Game Domain Logic

**Status state machine:**

```
waiting → ready → playing → round-result → playing (next round)
                                         → finished → [rematch] → waiting (new gameId)
```

- `waiting`: game created, 1 player
- `ready`: 2nd player joined; transitions to `playing` when both players mark ready
- `playing`: active round, awaiting both moves
- `round-result`: both moves received; winner determined by `resolveRound()` in `src/server/utils/resolve-round.ts`
- `finished`: all rounds complete; `game.winner` set

**Domain logic locations:**

| Concern | Location |
|---|---|
| Round winner | `src/server/utils/resolve-round.ts` — pure function |
| AI move generation | `src/server/utils/generate-ai-move.ts` — pure function |
| Move submission + round completion | `src/server/repositories/game.repository.ts` — `submitMove()` |
| Round advancement | `src/server/repositories/game.repository.ts` — `advanceToNextRound()` |
| Lobby transitions | `src/server/repositories/lobby.repository.ts` — `markPlayerReady()`, `addAIPlayer()`, `kickPlayer()`, `leaveGame()` |
| Rematch flow | `src/server/repositories/rematch.repository.ts` — `requestRematch()`, `acceptRematch()`, `denyRematch()` |

**Rematch:** For human vs. human, `requestRematch` sets `game.rematchRequestedBy`. On `acceptRematch`, `executeRematch()` creates a new `Game` with a new ID, mints new tokens, migrates SSE connections from old to new `gameId`, sends `rematch-game-created` to each player with their new token, then deletes the old game.

## Authentication

Two auth entry points in `src/server/services/playerToken.service.ts`:
- `authenticatePlayer()` — reads `X-Player-Token` header; used by all POST action routes. Checks: HMAC signature, revocation map, `gameId` match, game existence, role.
- `authenticateSSE()` — reads `token` query param; used by the SSE stream route. Same checks minus role.

Both return a discriminated union `AuthResult` — routes early-return `auth.response` on failure.

## Error Handling

**Server:** Repository/service functions throw `ApiError` (`src/server/utils/errors.ts`, extends `Error` with `.status`) for known violations. `handleApiError()` in `src/server/utils/capture-error.ts` catches `ApiError` (uses `.status`), `ZodError` (→ 400), or unknown errors (→ 500 + Sentry capture via `captureApiError()`).

**Client:** Axios response interceptor in `src/services/api.ts` extracts `error` field from JSON body. `useMutation` error callbacks show `toast.error()`. SSE `error-msg` events show `toast.error()`. SSE `EventSource.onerror` sets `error` state to `{ type: "connection-lost" }`, rendering `GameErrorScreen`.

---

*Architecture analysis: 2026-04-23*
