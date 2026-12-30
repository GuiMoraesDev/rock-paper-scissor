# App (Pages)

Next.js 16 App Router pages. Pages are **server components by default** — only interactive parts live in client components inside `_src/`.

## Routes

Pages live under the `(pages)/` route group (no URL segment). File paths use `(pages)/` but routes are the same.

- `/` (`page.tsx`) — Landing page with Create/Join buttons
- `not-found.tsx`, `error.tsx` — Unknown addresses and crashes, drawn with `StatusScreen`. `global-error.tsx` cannot use the providers, so it is a plain `Window`.
- `favicon.ico`, `apple-icon.png`, `opengraph-image.png` — Picked up by Next from their file names, not from `metadata`.
- `/create` (`(pages)/create/page.tsx`) — Enter name, select rounds (1/3/5), POSTs to `/api/create`
- `/join` (`(pages)/join/page.tsx`) — Enter name + 6-char game code, POSTs to `/api/join`
- `/[gameId]/layout.tsx` (`(pages)/[gameId]/layout.tsx`) — Shared layout for all game phases. Provides `GameNotFoundContext` and renders the "Game not found" screen when any provider signals it. Every screen brings its own `<main>` through the `Stage` atom.
- `/[gameId]/lobby` (`(pages)/[gameId]/lobby/page.tsx`) — Waiting room. Players ready up; owner can add AI or kick.
- `/[gameId]/game` (`(pages)/[gameId]/game/page.tsx`) — Active gameplay: move selection and round result screen.
- `/[gameId]/results` (`(pages)/[gameId]/results/page.tsx`) — Final scoreboard with rematch options.

## Server-first principle

- `page.tsx` files must be **server components** (no `"use client"`). They handle layout, metadata, and static content.
- Only code that requires client interaction (hooks, event listeners, browser APIs, state) goes into `"use client"` components inside the `_src/` folder.
- The page imports and composes these client components, keeping the boundary as narrow as possible.

## Page-scoped code (`_src/`)

Each page can have a `_src/` directory for page-specific client components, hooks, and utilities (e.g., `create/_src/components/CreateForm.tsx`). This keeps interactive code co-located with its page without polluting shared components.

Client components that grow in complexity should extract hooks into a `hooks/` subdirectory co-located with the component. Follow these naming conventions:

- `use<Entity>Mutation` — wraps a TanStack `useMutation` call, including side effects (token storage, navigation, error toasts). Example: `useCreateGameMutation`.
- `use<Form>Validation` — wraps `useForm` with a Zod resolver for that form's schema. Example: `useCreateGameValidation`.

## Conventions

- Keep `page.tsx` thin and server-side — delegate interactivity to `_src/` client components.
- SSE is managed by a single shared `GameSSEProvider` at `(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`, mounted in `[gameId]/layout.tsx`. It maintains ONE persistent `EventSource` for the entire game session (across all phase transitions), handles all routing between phases using `usePathname()` to avoid re-pushing the current route, and exposes shared state via `useGameSSE()`: `game`, `roundEndsAt` (on the `performance.now` clock, unset without a timer), `playerIndex`, `error`, `isReconnecting`, `reconnectingPlayerName`, `lastRoundResult`, `fightStartedAt`, `rematchState`, `rematchRequesterName`, `reactions` (latest reaction by player index, cleared after 2.5 s), `markRematchSent`, `markRematchCancelled`. `setGameNotFound` is NOT part of `useGameSSE()` — it comes from `useGameNotFound()` and is called internally by the provider on 404 responses.
- Each game phase page (`lobby`, `game`, `results`) delegates entirely to a `*View` component (e.g. `LobbyView`, `GameView`, `ResultsView`) inside `_src/views/`. The View is a `"use client"` component that calls `useGameSSE()` directly and composes page-specific sub-components from its own `_src/components/` directory. There are no phase-level providers.
- "Game not found" is centralized in `[gameId]/layout.tsx` via `GameNotFoundProvider`. `GameSSEProvider` calls `setGameNotFound(true)` on a 404 response; the layout renders the error UI instead of children.
- Screens that replace the page move focus to their heading with `focusOnMount`, so keyboard and screen reader players land on the new content.
- `MuteButton` is mounted once in the root layout. A page moves it on phones with `data-mute-place="bottom"` or `"above-menu"` on any element (`StageWindow` sets `bottom`); the default is below the match bar.
- Pages compose atoms from `@/components/` alongside page-specific `_src/` components.
- Navigation uses `useRouter().push()` after receiving API responses or SSE events (inside client components).
