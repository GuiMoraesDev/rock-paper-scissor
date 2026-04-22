# Directory Structure

**Analysis Date:** 2026-04-22

## Root Layout

```
rock-paper-scissor/
├── src/                    # All application source code
├── public/                 # Static assets
│   └── assets/             # Images and icons
├── .planning/              # GSD planning docs (not shipped)
│   └── codebase/           # Codebase analysis documents
├── .husky/                 # Git hooks
├── .claude/                # Claude Code project config
├── sentry.server.config.ts # Sentry server-side init
├── sentry.edge.config.ts   # Sentry edge runtime init
├── playwright.config.ts    # E2E test configuration
├── vitest.config.ts        # Unit test configuration
├── vitest.setup.ts         # Test setup (Framer Motion mock)
├── tailwind.config.js      # Tailwind + custom theme/animations
├── tsconfig.json           # TypeScript config (path alias @/* → src/)
├── next.config.ts          # Next.js config
└── package.json
```

## Source Layout (src/)

```
src/
├── app/                    # Next.js App Router
│   ├── layout.tsx          # Root layout: QueryProvider + Toaster
│   ├── page.tsx            # Landing page (home)
│   ├── global-error.tsx    # Global error boundary
│   ├── (pages)/            # Route group — all user-facing pages
│   │   ├── create/         # /create — game creation form
│   │   │   ├── page.tsx
│   │   │   └── _src/components/CreateForm/
│   │   ├── join/           # /join — game join form
│   │   │   ├── page.tsx
│   │   │   └── _src/components/JoinForm/
│   │   ├── [gameId]/       # Dynamic game route
│   │   │   ├── layout.tsx  # GameNotFoundProvider + GameSSEProvider
│   │   │   ├── _src/       # Shared game-phase components and providers
│   │   │   │   ├── components/   # GameErrorScreen, GameLoadingScreen, GameNotFound
│   │   │   │   └── providers/    # GameSSEProvider, GameNotFoundProvider
│   │   │   ├── lobby/      # /[gameId]/lobby — waiting room
│   │   │   │   ├── page.tsx
│   │   │   │   └── _src/
│   │   │   │       ├── hooks/    # useMarkPlayerReadyMutation, useAddAIPlayerMutation, etc.
│   │   │   │       └── views/LobbyView/
│   │   │   ├── game/       # /[gameId]/game — active gameplay
│   │   │   │   ├── page.tsx
│   │   │   │   └── _src/
│   │   │   │       ├── hooks/    # useMakeMovesMutation, useNextRoundMutation
│   │   │   │       └── views/GameView/
│   │   │   └── results/    # /[gameId]/results — final scoreboard
│   │   │       ├── page.tsx
│   │   │       └── _src/
│   │   │           ├── hooks/    # useRequestRematchMutation, useAcceptRematchMutation, etc.
│   │   │           └── views/ResultsView/
│   │   └── (status)/       # Route group — internal pages (no layout impact)
│   │       └── status/     # /status — server status dashboard
│   └── api/                # Next.js API route handlers
│       ├── create/route.ts           # POST /api/create
│       ├── join/route.ts             # POST /api/join
│       └── [gameId]/
│           ├── check/route.ts        # GET /api/[gameId]/check
│           ├── events/route.ts       # GET /api/[gameId]/events (SSE stream)
│           ├── lobby/
│           │   ├── ready/route.ts    # POST — mark player ready
│           │   ├── add-ai/route.ts   # POST — add AI opponent
│           │   ├── kick/route.ts     # POST — kick guest player (OWNER only)
│           │   └── leave/route.ts    # POST — leave game
│           ├── game/
│           │   └── move/route.ts     # POST — submit move
│           └── results/rematch/
│               ├── request/route.ts  # POST — request rematch
│               ├── accept/route.ts   # POST — accept rematch
│               └── deny/route.ts     # POST — deny rematch
├── lib/                    # Server-side infrastructure + client utilities
│   ├── models/             # In-memory Map singletons
│   │   ├── games.model.ts           # Map<gameId, Game>
│   │   ├── connections.model.ts     # Map<gameId, Map<token, SSEController>>
│   │   ├── playerTokens.model.ts    # Map<token, PlayerMeta>
│   │   └── disconnectTimers.model.ts # Map<token, NodeJS.Timeout>
│   ├── services/           # Thin wrappers over models (one file = one model concern)
│   │   ├── game.service.ts          # CRUD over games model
│   │   ├── playerToken.service.ts   # HMAC token lifecycle + auth
│   │   ├── sse-connections.service.ts # SSE connection management + broadcast
│   │   └── timers.service.ts        # Disconnect grace-period timers
│   ├── repositories/       # Orchestrate services into domain actions (one action per route)
│   │   ├── create.repository.ts     # createGame
│   │   ├── join.repository.ts       # joinGame
│   │   ├── lobby.repository.ts      # markPlayerReady, addAIPlayer, kickPlayer, leaveGame
│   │   ├── game.repository.ts       # submitMove, advanceToNextRound
│   │   └── rematch.repository.ts    # requestRematch, acceptRematch, denyRematch
│   ├── utils/
│   │   ├── errors.ts                # ApiError class
│   │   ├── capture-error.ts         # handleApiError, captureApiError (Sentry)
│   │   ├── sanitize-game.ts         # sanitizeGame — strips server fields for SSE
│   │   ├── resolve-round.ts         # resolveRound — pure win/loss/draw logic
│   │   └── generate-ai-move.ts      # generateAIMove — AI strategy
│   └── game-api.ts         # Browser-only: sessionStorage token + AI move history helpers
├── services/               # Client-side HTTP layer (axios wrappers)
│   ├── api.ts              # Shared axios instance with X-Player-Token interceptor
│   ├── lobby.api.ts        # createGame, joinGame, markPlayerReady, addAIPlayer, kickPlayer, leaveGame
│   ├── game.api.ts         # makeMove, startNextRound
│   ├── results.api.ts      # requestRematch, acceptRematch, denyRematch
│   └── __mocks__/          # Manual mocks for Vitest
├── components/             # Shared UI components (Atomic Design)
│   └── atoms/
│       ├── Button/         # Button.tsx + index.ts + Button.test.tsx
│       ├── Input/          # Input.tsx + index.ts + Input.test.tsx
│       ├── Modal/          # Modal.tsx + index.ts + Modal.test.tsx
│       └── Toaster/        # Toaster.tsx + index.ts (toast notifications)
├── providers/
│   └── QueryProvider.tsx   # TanStack React Query client provider
├── schemas/                # Zod validation schemas for API request bodies
│   ├── createGame/schema.ts + schema.test.ts
│   ├── joinGame/schema.ts + schema.test.ts
│   ├── addAI/schema.ts + schema.test.ts
│   └── makeMove/schema.ts + schema.test.ts
├── constants/
│   ├── moves.constants.ts        # MOVES_OPTIONS: ["rock", "paper", "scissors"]
│   ├── rounds.constants.ts       # Valid round counts
│   └── sse-events.constants.ts   # SSE event name constants
├── @types/
│   └── game.types.ts       # Shared types: Game, GameState, Player, Move, RoundResult, PlayerMeta, AIDifficulty, Token
├── tests/
│   └── e2e/
│       └── game.spec.ts    # Playwright E2E tests
├── styles/
│   └── globals.css         # Global CSS + Tailwind directives
├── instrumentation.ts      # Next.js instrumentation (Sentry server-side init)
└── instrumentation-client.ts # Sentry client-side init
```

## Key Files

- `src/@types/game.types.ts` — canonical type definitions for all game entities
- `src/app/(pages)/[gameId]/layout.tsx` — mounts `GameSSEProvider` and `GameNotFoundProvider`; all game-phase pages live under this layout
- `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx` — single persistent SSE connection; exposes `useGameSSE()` context hook
- `src/app/(pages)/[gameId]/_src/providers/GameNotFoundProvider.tsx` — flag for "game not found" state used by layout
- `src/app/api/[gameId]/events/route.ts` — SSE stream handler; manages heartbeat and disconnect cleanup
- `src/lib/services/playerToken.service.ts` — HMAC token creation, verification (`verifyToken`), and two auth entry points (`authenticatePlayer`, `authenticateSSE`)
- `src/lib/utils/sanitize-game.ts` — `sanitizeGame()` transforms server `Game` → client `GameState`, hiding moves during play
- `src/lib/utils/resolve-round.ts` — pure RPS win/loss/draw logic
- `src/lib/utils/generate-ai-move.ts` — AI move generation with difficulty strategies
- `src/lib/game-api.ts` — browser-only sessionStorage helpers for token and AI move history
- `src/services/api.ts` — axios instance; injects `X-Player-Token` header on every request
- `src/constants/moves.constants.ts` — canonical `MOVES_OPTIONS` array (use this, never redefine)
- `vitest.setup.ts` — global Framer Motion mock; no per-test setup needed for motion components
- `tailwind.config.js` — custom colors (`rps-blue`, `rps-red`, `rps-yellow`), font (`font-fun`), and animations

## Naming Conventions

**Files:**
- React components: `PascalCase.tsx` (e.g., `GameView.tsx`)
- Hooks: `camelCase.ts` prefixed with `use` (e.g., `useMakeMovesMutation.ts`)
- Service/repository/model/utility modules: `kebab-case.<type>.ts` (e.g., `game.service.ts`, `create.repository.ts`, `games.model.ts`)
- Schema files: `schema.ts` inside a named folder (e.g., `src/schemas/createGame/schema.ts`)
- Barrel files: `index.ts` re-exports the component

**Directories:**
- Page-scoped code: `_src/` inside the page directory
- Sub-components within a view: `_src/components/` inside the view directory
- Shared atoms: `src/components/atoms/<ComponentName>/`

## Where to Add New Code

**New API route action:**
1. Create repository function in `src/lib/repositories/<domain>.repository.ts`
2. Create route file at `src/app/api/[gameId]/<domain>/<action>/route.ts`
3. Add client service function to `src/services/<domain>.api.ts`
4. Add `useMutation` hook at `src/app/(pages)/[gameId]/<phase>/_src/hooks/use<Action>Mutation.ts`

**New game-phase UI component:**
- Phase-specific: `src/app/(pages)/[gameId]/<phase>/_src/views/<PhaseView>/_src/components/<ComponentName>/`
- Each component folder contains: `ComponentName.tsx`, `index.ts`, `ComponentName.test.tsx`

**New shared atom:**
- `src/components/atoms/<ComponentName>/ComponentName.tsx` + `index.ts` + `ComponentName.test.tsx`

**New Zod schema for API body:**
- `src/schemas/<actionName>/schema.ts` + `schema.test.ts`

**New model (in-memory store):**
- `src/lib/models/<name>.model.ts` — export a single `Map` singleton
- Wrap access in a new service file `src/lib/services/<name>.service.ts`

**New SSE event:**
- Add event name constant to `src/constants/sse-events.constants.ts`
- Add handler in `GameSSEProvider` (`src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`)
- Broadcast from the relevant route handler using `broadcastToGame()` or `sendToPlayer()`

## Special Directories

**`.planning/`:**
- Purpose: GSD planning documents and codebase analysis
- Generated: No (manually maintained)
- Committed: Yes

**`.next/`:**
- Purpose: Next.js build output
- Generated: Yes
- Committed: No

**`node_modules/`:**
- Purpose: npm dependencies
- Generated: Yes
- Committed: No

**`test-results/`:**
- Purpose: Playwright test output
- Generated: Yes
- Committed: No

---

*Structure analysis: 2026-04-22*
