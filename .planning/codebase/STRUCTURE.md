# File Structure

**Analysis Date:** 2026-04-23

## Top-level Layout

```
rock-paper-scissor/
├── src/                        # All application source code
├── public/                     # Static assets (images, favicon)
│   └── assets/
├── .planning/                  # GSD planning docs (not shipped)
│   └── codebase/               # Codebase analysis documents
├── sentry.server.config.ts     # Sentry server-side init
├── sentry.edge.config.ts       # Sentry edge runtime init
├── playwright.config.ts        # E2E test config
├── vitest.config.ts            # Unit test config
├── vitest.setup.ts             # Framer Motion global mock
├── tailwind.config.js          # Custom theme, colors, animations
├── tsconfig.json               # TypeScript config (@/* path alias)
├── biome.json                  # Linting/formatting config
├── next.config.js              # Next.js config
└── package.json
```

## Source Layout (src/)

```
src/
├── app/                            # Next.js App Router
│   ├── layout.tsx                  # Root layout: AppProvider + Toaster
│   ├── page.tsx                    # Landing page (home)
│   ├── global-error.tsx            # Global error boundary
│   ├── CLAUDE.md                   # App Router conventions doc
│   ├── (pages)/                    # Route group — user-facing pages (no URL segment)
│   │   ├── create/                 # /create — game creation
│   │   │   ├── page.tsx            # Server component
│   │   │   └── _src/components/CreateForm/
│   │   │       ├── CreateForm.tsx
│   │   │       ├── index.ts
│   │   │       └── hooks/
│   │   │           ├── useCreateGameMutation.tsx
│   │   │           ├── useCreateFormSteps.tsx
│   │   │           └── useCreateGameValidation.tsx
│   │   ├── join/                   # /join — game join
│   │   │   ├── page.tsx
│   │   │   └── _src/components/JoinForm/
│   │   │       ├── JoinForm.tsx
│   │   │       ├── index.ts
│   │   │       └── hooks/
│   │   │           ├── useJoinGameMutation.tsx
│   │   │           ├── useJoinFormSteps.tsx
│   │   │           └── useJoinGameValidation.tsx
│   │   └── [gameId]/               # Dynamic game route
│   │       ├── layout.tsx          # Mounts GameNotFoundProvider + GameSSEProvider
│   │       ├── _src/               # Shared across all game phases
│   │       │   ├── components/     # GameErrorScreen, GameLoadingScreen, GameNotFound
│   │       │   └── providers/
│   │       │       ├── GameSSEProvider.tsx    # Single SSE connection; useGameSSE() hook
│   │       │       └── GameNotFoundProvider.tsx
│   │       ├── lobby/              # /[gameId]/lobby — waiting room
│   │       │   ├── page.tsx
│   │       │   └── _src/
│   │       │       ├── hooks/
│   │       │       │   ├── useMarkPlayerReadyMutation.ts
│   │       │       │   ├── useAddAIPlayerMutation.ts
│   │       │       │   ├── useKickPlayerMutation.ts
│   │       │       │   └── useLeaveGameMutation.ts
│   │       │       └── views/LobbyView/
│   │       │           ├── LobbyView.tsx
│   │       │           ├── LobbyView.test.tsx
│   │       │           ├── index.ts
│   │       │           └── _src/components/
│   │       │               ├── ReadyButton/
│   │       │               ├── AddAIButton/
│   │       │               │   └── _src/components/AIDifficultyModal/
│   │       │               └── KickPlayerButton/
│   │       ├── game/               # /[gameId]/game — active gameplay
│   │       │   ├── page.tsx
│   │       │   └── _src/
│   │       │       ├── hooks/
│   │       │       │   ├── useMakeMovesMutation.ts
│   │       │       │   └── useNextRoundMutation.ts
│   │       │       └── views/GameView/
│   │       │           ├── GameView.tsx
│   │       │           ├── GameView.test.tsx
│   │       │           ├── index.ts
│   │       │           └── _src/components/
│   │       │               ├── GamePlay/
│   │       │               └── RoundResultScreen/
│   │       └── results/            # /[gameId]/results — final scoreboard
│   │           ├── page.tsx
│   │           └── _src/
│   │               ├── hooks/
│   │               │   ├── useRequestRematchMutation.ts
│   │               │   ├── useAcceptRematchMutation.ts
│   │               │   └── useDenyRematchMutation.ts
│   │               └── views/ResultsView/
│   │                   ├── ResultsView.tsx
│   │                   ├── ResultsView.test.tsx
│   │                   ├── index.ts
│   │                   └── _src/components/
│   │                       ├── RequestRematchButton.tsx
│   │                       └── AnswerRematchButton.tsx
│   └── api/                        # API route handlers
│       ├── create/route.ts         # POST /api/create
│       ├── join/route.ts           # POST /api/join
│       └── [gameId]/
│           ├── check/route.ts      # GET  — game existence check (no token)
│           ├── events/route.ts     # GET  — SSE stream (token via query param)
│           ├── lobby/
│           │   ├── ready/route.ts     # POST — mark player ready
│           │   ├── add-ai/route.ts    # POST — add AI opponent (OWNER only)
│           │   ├── kick/route.ts      # POST — kick guest (OWNER only)
│           │   └── leave/route.ts     # POST — leave game
│           ├── game/
│           │   ├── move/route.ts      # POST — submit move
│           │   └── next-round/route.ts # POST — advance to next round
│           └── results/rematch/
│               ├── request/route.ts   # POST — request rematch
│               ├── accept/route.ts    # POST — accept rematch
│               └── deny/route.ts      # POST — deny rematch
│
├── server/                         # Server-side infrastructure (MVC layers)
│   ├── CLAUDE.md                   # Server layer conventions doc
│   ├── models/                     # In-memory Map singletons (raw data stores)
│   │   ├── games.model.ts          # Map<gameId, Game>
│   │   ├── connections.model.ts    # Map<gameId, Map<token, SSEController>>
│   │   ├── playerTokens.model.ts   # Map<token, PlayerMeta>
│   │   └── disconnectTimers.model.ts # Map<token, NodeJS.Timeout>
│   ├── services/                   # Named functions over a single model each
│   │   ├── game.service.ts         # setGame, deleteGame, hasGame, getGameById, generateGameId
│   │   ├── playerToken.service.ts  # createPlayerToken, authenticatePlayer, authenticateSSE, HMAC lifecycle
│   │   ├── sse-connections.service.ts # addConnection, removeConnection, broadcastToGame, sendToPlayer
│   │   └── timers.service.ts       # setDisconnectTimer, clearDisconnectTimer
│   ├── repositories/               # Domain actions — one file per route group
│   │   ├── create.repository.ts    # createGame
│   │   ├── join.repository.ts      # joinGame
│   │   ├── lobby.repository.ts     # markPlayerReady, addAIPlayer, kickPlayer, leaveGame
│   │   ├── game.repository.ts      # submitMove, advanceToNextRound
│   │   └── rematch.repository.ts   # requestRematch, acceptRematch, denyRematch
│   └── utils/                      # Pure helpers — no model/service imports
│       ├── errors.ts               # ApiError class (extends Error with .status)
│       ├── capture-error.ts        # handleApiError, captureApiError (Sentry)
│       ├── sanitize-game.ts        # sanitizeGame — strips server fields for SSE broadcast
│       ├── resolve-round.ts        # resolveRound — pure RPS win/loss/draw logic
│       └── generate-ai-move.ts     # generateAIMove — AI strategy by difficulty
│
├── lib/                            # Shared client + monitoring utilities
│   ├── player-session.ts           # Browser-only sessionStorage: getPlayerToken, setPlayerToken, clearPlayerToken, getAIMoveHistory
│   └── monitoring/
│       ├── index.ts                # Re-exports: log, trackAction
│       └── sentry.ts               # Sentry wrapper helpers
│
├── services/                       # Client-side HTTP layer (axios wrappers)
│   ├── CLAUDE.md                   # Services conventions doc
│   ├── api.ts                      # Shared axios instance; injects X-Player-Token header
│   ├── lobby.api.ts                # createGame, joinGame, markPlayerReady, addAIPlayer, kickPlayer, leaveGame
│   ├── game.api.ts                 # makeMove, startNextRound
│   └── results.api.ts              # requestRematch, acceptRematch, denyRematch
│
├── components/                     # Shared UI components (Atomic Design)
│   ├── CLAUDE.md                   # Component conventions doc
│   └── atoms/
│       ├── Button/                 # Button.tsx + index.ts + Button.test.tsx
│       ├── Input/                  # Input.tsx + index.ts + Input.test.tsx
│       ├── Modal/                  # Modal.tsx + index.ts + Modal.test.tsx
│       └── Toaster/                # Toaster.tsx + index.ts (sonner toast wrapper)
│
├── providers/                      # App-level React providers
│   ├── AppProvider.tsx             # Composes QueryProvider + PageViewTrackProvider
│   └── src/
│       ├── QueryProvider.tsx       # TanStack React Query client (retries disabled)
│       └── PageViewTrackProvider.tsx # Analytics page view tracking
│
├── schemas/                        # Zod validation schemas for API request bodies
│   ├── CLAUDE.md                   # Schema conventions doc
│   ├── createGame/schema.ts + schema.test.ts
│   ├── joinGame/schema.ts + schema.test.ts
│   ├── addAI/schema.ts + schema.test.ts
│   └── makeMove/schema.ts + schema.test.ts
│
├── constants/                      # Application-wide constants
│   ├── moves.constants.ts          # MOVES_OPTIONS: ["rock", "paper", "scissors"]
│   ├── rounds.constants.ts         # Valid round counts
│   └── sse-events.constants.ts     # SSE event name constants
│
├── @types/                         # Shared TypeScript types
│   └── game.types.ts               # Game, GameState, Player, Move, RoundResult, PlayerMeta, AIDifficulty, Token
│
├── tests/
│   └── e2e/                        # Playwright E2E tests
│
└── styles/
    └── globals.css                 # Global CSS + Tailwind directives
```

## Key Directories

**`src/app/(pages)/`** — All user-facing pages in a route group (no URL segment). Pages are server components; interactivity lives in `_src/` subdirectories.

**`src/app/(pages)/[gameId]/_src/`** — Shared providers and guard screens for all game-phase pages. `GameSSEProvider.tsx` is the most critical file in the codebase — it manages the SSE connection and exposes `useGameSSE()`.

**`src/server/`** — Entire server-side MVC stack. Never import from here in client components. Layer order: models → services → repositories → routes.

**`src/lib/`** — Shared client utilities and monitoring helpers. `player-session.ts` is browser-only (reads/writes `sessionStorage`).

**`src/services/`** — Client-side HTTP layer. Components never call `fetch` or axios directly — they use functions from these files via TanStack `useMutation` hooks.

**`src/schemas/`** — Zod schemas for every API route that accepts a request body. Each schema lives in its own named folder with a co-located test.

**`src/components/atoms/`** — Generic reusable primitives. No page-specific logic.

## Naming Conventions

**Files:**
- React components: `PascalCase.tsx` (e.g., `GameView.tsx`, `ReadyButton.tsx`)
- Hooks: `camelCase.ts` with `use` prefix (e.g., `useMakeMovesMutation.ts`, `useCreateGameValidation.tsx`)
- Server modules: `kebab-case.<layer>.ts` (e.g., `game.service.ts`, `create.repository.ts`, `games.model.ts`)
- Schema files: `schema.ts` inside a named folder (e.g., `src/schemas/createGame/schema.ts`)
- Barrel files: always `index.ts`, re-exports the primary export of the folder

**Directories:**
- Page-scoped code: `_src/` inside the page or component directory
- Sub-components within a view: `_src/components/` inside the view directory
- Shared atoms: `src/components/atoms/<ComponentName>/`
- Hooks co-located with their component: `hooks/` subdirectory inside the component folder

**Component folders always contain:**
- `ComponentName.tsx` — implementation
- `index.ts` — barrel re-export
- `ComponentName.test.tsx` — co-located unit test (for interactive components)

## Path Aliases

- `@/*` maps to `src/*` (configured in `tsconfig.json`)
- Example: `import { Button } from "@/components/atoms/Button"`

## Where to Add New Code

**New API route action:**
1. Add repository function to `src/server/repositories/<domain>.repository.ts`
2. Create route file at `src/app/api/[gameId]/<domain>/<action>/route.ts`
3. Add client service function to `src/services/<domain>.api.ts`
4. Add `useMutation` hook at `src/app/(pages)/[gameId]/<phase>/_src/hooks/use<Action>Mutation.ts`

**New game-phase UI component:**
- Phase-specific: `src/app/(pages)/[gameId]/<phase>/_src/views/<PhaseView>/_src/components/<ComponentName>/`
- Each component folder: `ComponentName.tsx` + `index.ts` + `ComponentName.test.tsx`

**New shared atom:**
- `src/components/atoms/<ComponentName>/ComponentName.tsx` + `index.ts` + `ComponentName.test.tsx`

**New Zod schema for an API body:**
- `src/schemas/<actionName>/schema.ts` + `schema.test.ts`

**New in-memory model:**
- `src/server/models/<name>.model.ts` — export a single `Map` singleton
- Wrap access in `src/server/services/<name>.service.ts`
- Never import the model from outside its paired service

**New SSE event:**
1. Add event name constant to `src/constants/sse-events.constants.ts`
2. Add listener in `GameSSEProvider.tsx` (`src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`)
3. Broadcast from the relevant route handler using `broadcastToGame()` or `sendToPlayer()`

## Special Directories

**`.planning/codebase/`** — GSD codebase analysis documents. Committed. Not shipped.

**`.next/`** — Next.js build output. Generated. Not committed.

**`node_modules/`** — npm dependencies. Generated. Not committed.

**`test-results/`** — Playwright test artifacts. Generated. Not committed.

---

*Structure analysis: 2026-04-23*
