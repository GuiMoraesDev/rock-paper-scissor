# Architecture

**Analysis Date:** 2026-04-22

## Overview

A real-time multiplayer Rock Paper Scissors game built with Next.js 15 App Router. All game state lives in in-memory `Map` singletons on the server (no external database). Real-time synchronization uses SSE (server→client) paired with HTTP POST (client→server) — no WebSockets, no external message broker.

## Key Patterns

- **MVC on the server:** routes → repositories → services → models. Routes never import models directly.
- **In-memory state only:** all data lives in process-local `Map` singletons; game data is lost on process restart.
- **Single SSE connection per player per game:** `GameSSEProvider` holds one persistent `EventSource` across all phase transitions.
- **HMAC-signed tokens:** player identity is a `base64url(payload).hmac_signature` string. Token validity is also checked against a revocation `Map` (`playerTokens.model.ts`).
- **Sanitized game state for clients:** `sanitizeGame()` strips server-only fields (raw moves during play) before broadcasting via SSE. Moves are revealed only in `round-result` and `finished` states with `revealMoves: true`.
- **Atomic Design for UI components:** shared primitives in `src/components/atoms/`; page-specific components inside each page's `_src/` directory.
- **TanStack React Query for mutations:** all client→server HTTP calls go through `useMutation` hooks wrapping functions from `src/services/`.

## Data Flow

### Game creation / join

1. Client POSTs to `/api/create` or `/api/join` (no token required).
2. Route handler parses body with Zod schema, calls the repository function (`createGame` / `joinGame`).
3. Repository generates a unique game ID, mints an HMAC-signed player token, writes to `games` and `playerTokens` maps, returns sanitized `GameState` + token.
4. Client stores token in `sessionStorage` via `setPlayerToken()` (`src/lib/game-api.ts`) and navigates to `/{gameId}/lobby`.

### SSE connection lifecycle

1. `GameSSEProvider` opens `EventSource` to `GET /api/{gameId}/events?token=<signed>`.
2. Server validates token signature + revocation, registers `ReadableStream` controller in `connections` map, sends `game-state` event with current state + `playerIndex`.
3. 15-second heartbeat (`: heartbeat\n\n`) keeps connection alive.
4. On client disconnect (AbortSignal), server removes connection, broadcasts `player-disconnected`, and schedules a 30-second cleanup timer to delete the game if no connections remain.

### In-game action (POST → broadcast)

1. Client calls service function (e.g. `makeMove` in `src/services/game.api.ts`) which POSTs via axios with `X-Player-Token` header.
2. Route handler calls `authenticatePlayer()` — verifies HMAC signature, revocation, game membership, and role.
3. Repository function mutates the in-memory `Game` object and returns a sanitized `GameState`.
4. Route handler calls `broadcastToGame()` which iterates all registered SSE controllers for that `gameId` and pushes the event.
5. `GameSSEProvider` receives the SSE event, updates React state, and triggers routing if game phase changed.

### Phase routing

`GameSSEProvider.resolveRoute()` maps game status to route:
- `waiting` / `ready` → `/{gameId}/lobby`
- `playing` / `round-result` → `/{gameId}/game`
- `finished` → `/{gameId}/results`

On each `game-updated` or `game-state` event the provider calls `router.push()` if the target differs from `usePathname()`.

## Component Boundaries

**Root layout** (`src/app/layout.tsx`):
- Wraps entire app with `QueryProvider` (TanStack React Query) and renders `<Toaster>`.

**Game layout** (`src/app/(pages)/[gameId]/layout.tsx`):
- Provides `GameNotFoundProvider` and `GameSSEProvider` for all game-phase pages.
- Renders `GameNotFound`, `GameErrorScreen`, or `GameLoadingScreen` guards before showing children.

**Page components** (`src/app/(pages)/[gameId]/lobby/page.tsx`, `game/page.tsx`, `results/page.tsx`):
- Server components. Delegate all interactivity to `*View` client components in `_src/views/`.

**View components** (e.g. `LobbyView`, `GameView`, `ResultsView`):
- `"use client"` components. Call `useGameSSE()` to access shared SSE state. Compose phase-specific sub-components from their own `_src/components/` directory.

**Shared atoms** (`src/components/atoms/`):
- `Button`, `Input`, `Modal`, `Toaster` — generic UI primitives used across all pages.

## State Management

All real-time game state flows through `GameSSEProvider` (`src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`). It exposes via context:

| Field | Type | Updated by |
|---|---|---|
| `game` | `GameState \| null` | `game-state`, `game-updated`, `round-result`, `game-finished` SSE events |
| `playerIndex` | `number` | `game-state` event |
| `error` | `GameError \| null` | `player-disconnected` event or `EventSource.onerror` |
| `lastRoundResult` | `RoundResult \| null` | `round-result` event |
| `rematchState` | `"idle" \| "requested" \| "received"` | `rematch-*` SSE events and `markRematchSent` / `markRematchCancelled` |

No external state management library is used. Form state uses `react-hook-form` (within individual mutation hooks). Server-side state is plain `Map` mutations inside repository/service functions.

## Error Handling

**Server-side:**
- Repository/service functions throw `ApiError` (extends `Error` with `.status`) for known error conditions.
- `handleApiError()` in `src/lib/utils/capture-error.ts` catches `ApiError` (uses `.status`), `ZodError` (→ 400), or unknown (→ 500 + Sentry capture).
- Route handlers wrap repository calls in `try/catch` and delegate to `handleApiError()`.

**Client-side:**
- Axios response interceptor extracts `error` field from JSON body and rejects with a plain `Error`.
- `useMutation` error callbacks show `toast.error()` messages.
- SSE `error-msg` events show `toast.error()`.
- SSE `EventSource.onerror` sets `error` state to `{ type: "connection-lost" }`, which renders `GameErrorScreen`.

## Authentication

Tokens are HMAC-SHA256 signed with a per-process secret (`crypto.randomBytes(32)` on startup). Token format: `base64url(JSON payload).base64url(hmac)`. Payload contains `gameId`, `playerIndex`, and a UUID nonce.

Two auth entry points:
- `authenticatePlayer()` — reads `X-Player-Token` header (used by all POST action routes).
- `authenticateSSE()` — reads `token` query parameter (used by the SSE stream route).

Both verify: HMAC signature, presence in revocation map, `gameId` match, game existence, and role for `authenticatePlayer`.

---

*Architecture analysis: 2026-04-22*
