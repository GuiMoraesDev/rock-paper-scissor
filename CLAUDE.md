# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Next.js dev server on port 3000
npm run build        # Production build
npm run test         # Run unit tests (Vitest + Testing Library)
npm run test:e2e     # Run e2e tests (Playwright)
npm run lint         # Lint with Biome
npm run lint:fix     # Auto-fix lint issues
npm run check-types  # TypeScript type check
npm run art:build    # Redraw public/art and src/constants/sprites.json from art/*.py
```

## Architecture

Next.js 16 App Router frontend with Tailwind CSS, SSE for real-time updates, and API routes for game logic. No external server or state management library.

### Real-time game flow

All state synchronization uses **SSE (Server-Sent Events)** for server→client and **HTTP POST** for client→server. Game logic runs in Next.js API route handlers. Game state lives in Redis (`src/server/redis/`); SSE connections and disconnect timers stay in memory per instance.

**Game phases:** Home → Create/Join → Lobby (waiting + ready) → Playing → Round Result → (repeat) → Finished

**API routes (client→server):** `POST /api/create`, `/api/join`, `/api/[gameId]/lobby/{action}`, `/api/[gameId]/game/{action}`, `/api/[gameId]/results/rematch/{action}`, `/api/[gameId]/reactions`
**SSE events (server→client):** `game-state`, `game-updated`, `round-result`, `game-finished`, `error-msg`, `player-reconnecting`, `player-reconnected`, `player-disconnected`, `player-kicked`, `rematch-requested`, `rematch-denied`, `rematch-game-created`, `reaction`
**SSE stream:** `GET /api/[gameId]/events?token=<signed>`

### Player Authentication

Players are identified by **HMAC-signed tokens** that bind `gameId + playerIndex + nonce`. Tokens are generated on game creation/join and sent as `X-Player-Token` header (POST) or query param (SSE). Each API route validates the token signature, game membership, and player role (`OWNER` = creator, `GUEST` = joiner).

### Animations

- Scenes, characters and the fight are painted on the `Stage` canvas at 12 steps a second by the `paint*` functions in `src/lib/stage/`. A painter reads time from `painter.now` and `painter.step`, and holds still when `painter.isStill` (reduced motion).
- Use **Tailwind CSS animations** for the few DOM effects (`animate-drop-in`).
- Sounds are made in the browser from `src/lib/sound/sound-effects.ts`. Every sound has something visible with it.
- `DESIGN.md` holds the visual rules. Each art style (words, moves, sounds) is one entry in `src/constants/art-styles.constants.ts`, with its sheets in `public/art/<style>/`.

### Testing

- **Unit tests** — Vitest + Testing Library, co-located with components. Run with `npm run test`.
- **E2E tests** — Playwright in `src/tests/e2e/`. Run with `npm run test:e2e`. See `src/tests/CLAUDE.md` for conventions.
- Use `data-testid` attributes on interactive elements for stable e2e selectors. Vitest excludes the `src/tests/e2e/` directory.

### TypeScript conventions

- Prefer `type` over `interface` for all type definitions.
- Import types directly (e.g., `type ReactNode`, `type ComponentProps`).
- Always use named exports (`export const`). Never use `export default`.
- All functions must be **arrow functions**: `export const foo = async (...) => { ... }`.
- All function parameters must use a **single destructured object** — no positional arguments.
- **No inline types** on function signatures — always declare a named `type` for params and non-primitive returns.
- Each type must be declared **immediately before its first usage**, not grouped at the top of the file.
- All function names must start with a **verb** (e.g. `createGame`, `markPlayerReady`, `startNextRound`).
- Never export anything that is not used outside the file.

## Client-side API

`src/lib/player-session.ts` — Player session state (browser-only, reads/writes `sessionStorage`):

- **Token management**: `getPlayerToken()`, `setPlayerToken()`, `clearPlayerToken()`, `getStoredGameId()` — persists HMAC-signed tokens and game ID across page reloads
- **AI move history**: `getAIMoveHistory()` — reads the stored AI opponent move list
- SSE connection logic lives in `[gameId]/_src/providers/GameSSEProvider.tsx`

`src/services/` — HTTP action helpers (one file per domain). Components never call `fetch` or axios directly.

- `lobby.api.ts` — `createGame`, `joinGame`, `markPlayerReady`, `addAIPlayer`, `kickPlayer`, `leaveGame`
- `game.api.ts` — `makeMove`, `startNextRound`
- `results.api.ts` — `requestRematch`, `acceptRematch`, `denyRematch`
- `reactions.api.ts` — `sendReaction`

`src/lib/sound/` — Sound effects made in the browser. `playSound({ name })` is silent until the first tap or key and while muted. Clicks on any element with `data-sound="<SoundName>"` play that sound; `Button` defaults to `tap`.

`src/providers/QueryProvider.tsx` — Wraps the app with `QueryClientProvider` from TanStack React Query (mutations retry disabled by default).

## lib Architecture

`src/lib/` is a shared module — it contains both server-side infrastructure and browser-only utilities. Server-side code follows an MVC pattern (models, services, repositories) with thin route handlers in `src/app/api/`.

### Layer responsibilities

| Layer | Location | Role |
|---|---|---|
| Models | `src/lib/models/` | In-memory `Map` singletons — raw data stores |
| Services | `src/lib/services/` | Named functions over a single model — no HTTP concerns |
| Repositories | `src/lib/repositories/` | Compose services into one domain action per route |
| Routes | `src/app/api/` | Parse request, call repository, return response |

**Layer order:** routes → repositories → services → models. Never skip a layer (routes must not import models directly).

### `src/lib/` modules

- `models/connections.model.ts` — `Map<gameId, Map<token, SSEController>>`
- `models/disconnectTimers.model.ts` — `Map<token, NodeJS.Timeout>`
- `services/game.service.ts` — game CRUD + ID generation
- `services/playerToken.service.ts` — HMAC token lifecycle, `authenticatePlayer`, `authenticateSSE`; tokens stored in Redis (`token:{t}` hash + `game:{id}:tokens` set)
- `services/sse-connections.service.ts` — connection management, `broadcastToGame`, `sendToPlayer`
- `services/timers.service.ts` — disconnect grace-period timers
- `repositories/create.repository.ts` — `createGame` (create + join flows)
- `repositories/join.repository.ts` — `joinGame`
- `utils/errors.ts` — `ApiError` (extends `Error` with `.status`)
- `utils/capture-error.ts` — `handleApiError`, `captureApiError` (Sentry)

> **In progress:** `[gameId]/lobby/*`, `[gameId]/game/*`, and `[gameId]/results/rematch/*` routes still call `api/_lib/` directly and will be migrated to repositories in `src/lib/repositories/`.

### API Routes

- `api/_lib/` — Legacy server-side infrastructure being migrated to `src/lib/`. Contains game logic (`game.logic.ts`) still used by in-game routes.
- `api/create/` and `api/join/` — Public routes (no token needed); delegate to `src/lib/repositories/`
- `api/[gameId]/events/` — SSE stream (GET, requires token as query param)
- `api/[gameId]/check/` — Game existence check (GET, no token)
- `api/[gameId]/lobby/{action}/` — Lobby actions: `ready`, `add-ai`, `kick`, `leave` (POST, requires `X-Player-Token`)
- `api/[gameId]/game/{action}/` — Game actions: `move`, `next-round`, `timeout` (POST, requires `X-Player-Token`)
- `api/[gameId]/results/rematch/{action}/` — Rematch actions: `request`, `accept`, `deny` (POST, requires `X-Player-Token`)

## Components

Organized using **Atomic Design** — see `src/components/CLAUDE.md` for full conventions.

- `atoms/` — Generic reusable primitives (Button, Input, Toaster, Modal, Stage, Window)

Page-specific components live inside each page's `_src/` directory, not in the shared `src/components/` tree. Game phase pages (`[gameId]/lobby`, `[gameId]/game`, `[gameId]/results`) each delegate to a `*View` component in `_src/views/` (e.g. `LobbyView`, `GameView`, `ResultsView`). Views call `useGameSSE()` directly and compose sub-components from their own `_src/components/` directory. Each component has its own folder with barrel file and co-located unit test. Interactive elements should have `data-testid` attributes for e2e test targeting.

## Styling

- Tailwind with custom theme in `tailwind.config.js`: 16-bit palette (`ink`, `night`, `indigo`, `cream`, `gold`, ...), Jersey 15 font (`font-fun`), `wide:` for the desktop layout
- `1rem` is always 8 art pixels (`--art-pixel` in `globals.css`), so sizes in `rem` line up with the canvas
- Scenes are painted on a canvas by the `Stage` atom with the `paint*` functions in `src/lib/stage/`; `arrangeStage` holds every position
- Path alias `@/*` maps to `src/`
- Use `clsx` for composing Tailwind classes. Prefer arrays of strings for readability over template literals:
  ```ts
  className={clsx(
    "font-fun text-2xl",
    "px-8 py-5 rounded-2xl",
    condition && "animate-pulse",
    className,
  )}
  ```
- Use `tailwind-variants` (`tv`) for component variants. Export the variants function so styles can be reused independently:

  ```ts
  import { tv, type VariantProps } from "tailwind-variants";

  const buttonVariants = tv({
    base: ["font-fun", "cursor-pointer"],
    variants: {
      variant: { blue: "bg-rps-blue", ghost: "bg-transparent" },
      size: { md: "text-2xl px-8 py-5", sm: "text-xl px-4 py-2" },
    },
    defaultVariants: { variant: "blue", size: "md" },
  });

  type Props = ComponentProps<"button"> & VariantProps<typeof buttonVariants>;
  ```

## HTML & layout conventions

- Use semantic HTML tags (`section`, `header`, `footer`, `nav`, `article`) over generic `div` wrappers. Choose the tag that best describes the content's role.
- Use Fragments (`<>...</>`) instead of wrapping elements when no extra DOM node is needed.
- Prefer `gap` (via `flex`/`grid` parent) over margin utilities (`mb-*`, `mt-*`) for spacing between sibling elements.

## Props conventions

For React component props, use `ComponentProps<"element">` from React and extend it:

```ts
import { type ComponentProps } from "react";

type Props = ComponentProps<"button"> & {
  variant?: "blue" | "red";
};
```

## Providers conventions

When exposing state through context, wrap state transitions in **named functions** (verb-based, e.g. `markRematchSent`) instead of exposing raw setter functions. Named functions communicate intent and prevent callers from setting arbitrary values.

## Types

Game types live in `src/lib/types.ts`: `Move`, `Player`, `GameState`, `RoundResult`, `SSEEvents`, `AIDifficulty`.
