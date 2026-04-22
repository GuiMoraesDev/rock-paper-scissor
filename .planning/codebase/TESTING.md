# Testing

**Analysis Date:** 2026-04-22

## Test Infrastructure

**Unit test runner:** Vitest with jsdom environment
- Config: `vitest.config.ts`
- Setup file: `vitest.setup.ts`
- Globals enabled (`describe`, `it`, `expect`, `vi` available without imports, though tests import them explicitly)
- Path alias `@/*` → `src/` mirrored from tsconfig

**Testing Library:** `@testing-library/react` + `@testing-library/jest-dom/vitest`

**E2E runner:** Playwright (Chromium only)
- Config: `playwright.config.ts`
- Test dir: `src/tests/e2e/`
- `fullyParallel: false`, `retries: 1`, `timeout: 60000ms`
- Automatically starts Next.js dev server on port 3000 before running (`reuseExistingServer: !process.env.CI`)

**Run commands:**
```bash
npm run test         # Vitest unit tests
npm run test:e2e     # Playwright e2e tests
```

**Global mocks in `vitest.setup.ts`:**
- `framer-motion` — all `motion.*` components rendered as plain DOM elements, `AnimatePresence` passes children through. No animation-related test failures.
- `@/services/lobby.api` — globally mocked, overridden per test as needed.
- `@/services/game.api` — globally mocked, overridden per test as needed.

## Unit Tests

**Coverage:** UI components (atoms + page views), Zod schemas, mutation hook integration.

**Location:** Co-located with components.
```
ComponentName/
├── ComponentName.tsx
├── ComponentName.test.tsx    ← unit test here
└── index.ts
```
Schema tests co-located with schemas:
```
src/schemas/createGame/
├── schema.ts
└── schema.test.ts
```

**Atom component tests** (`src/components/atoms/*/`):
- `Button/Button.test.tsx` — variant classes, disabled state, `asChild` rendering, click handler.
- `Input/Input.test.tsx`
- `Modal/Modal.test.tsx` — open/closed rendering, backdrop click, Escape key.

**View component tests** (page-level `*View.test.tsx`):
- `LobbyView/LobbyView.test.tsx`
- `GameView/GameView.test.tsx`
- `GamePlay/GamePlay.test.tsx`
- `RoundResultScreen/RoundResultScreen.test.tsx`
- `ResultsView/ResultsView.test.tsx`

**Schema tests** (`src/schemas/*/schema.test.ts`):
- `createGame/schema.test.ts`, `joinGame/schema.test.ts`, `makeMove/schema.test.ts`, `addAI/schema.test.ts`
- Pure Vitest (no Testing Library) — no JSX, no render.

### View test pattern

Views mock `useGameSSE` and relevant mutation hooks, then assert on rendered output and user interactions:

```typescript
import * as GameSSEProviderModule from "../../../../_src/providers/GameSSEProvider";

vi.mock("../../../../_src/providers/GameSSEProvider");
vi.mock("./_src/components/ReadyButton", () => ({
  ReadyButton: () => <button type="button">Ready</button>,
}));

const createGameState = (overrides: Partial<GameState> = {}): GameState => ({
  id: "ABC123",
  rounds: 3,
  currentRound: 1,
  status: "waiting",
  winner: undefined,
  players: [...],
  roundResults: [],
  ...overrides,
});

const setupMocks = (game: GameState | null = createGameState()) => {
  vi.mocked(GameSSEProviderModule.useGameSSE).mockReturnValue({
    game,
    playerIndex: 0,
    rematchState: "idle",
    rematchRequesterName: "",
    markRematchSent: vi.fn(),
    markRematchCancelled: vi.fn(),
    error: null,
    lastRoundResult: null,
    setGameNotFound: vi.fn(),
  } as never);
};

beforeEach(() => {
  vi.clearAllMocks();
});
```

Child components that would require complex setup are replaced with minimal stubs via `vi.mock(...)`.

### Schema test pattern

```typescript
import { describe, expect, it } from "vitest";
import { createGameSchema } from "./schema";

describe("createGameSchema", () => {
  it("accepts a valid input", () => {
    const result = createGameSchema.safeParse({ playerName: "Alice", rounds: 3 });
    expect(result.success).toBe(true);
  });

  it("rejects invalid input with the right error message", () => {
    const result = createGameSchema.safeParse({ playerName: "", rounds: 3 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Hey, whoever-you-are, you can't play without a name.");
  });

  it.each([1, 3, 5])("accepts %i as a valid round count", (rounds) => {
    const result = createGameSchema.safeParse({ playerName: "Alice", rounds });
    expect(result.success).toBe(true);
  });
});
```

### Selectors

- Prefer `screen.getByTestId("...")` for elements with `data-testid` attributes.
- Use `screen.getByRole("button")`, `screen.getByText(...)` for semantic/content queries.
- Assert on `className` content for style-based tests (variant classes): `expect(btn.className).toContain("bg-rps-blue")`.

## E2E Tests

**Coverage:** Full happy-path user flows through the running app.

**Location:** `src/tests/e2e/game.spec.ts`

**Scenarios covered:**
- Create game → opponent joins → both ready → play → see result (1-round win/loss).
- Multi-round game (best of 3) with round result screens and next-round transitions.
- Game not found screen for invalid game code.
- Rematch button visible and URL correct after game finishes.

**Pattern:** Each test creates two isolated browser contexts to simulate two separate clients:
```typescript
const player1Context = await browser.newContext();
const player2Context = await browser.newContext();
const player1 = await player1Context.newPage();
const player2 = await player2Context.newPage();
// ...
await player1Context.close();
await player2Context.close();
```

Helper functions encapsulate repeated flows:
- `createGame(page, playerName, rounds)` — fills form and creates game.
- `joinGame(page, playerName, gameCode)` — fills form and joins.
- `bothPlayersReady(player1, player2)` — clicks ready for both, asserts gameplay screen.
- `makeMove(page, move)` — clicks move button by `data-testid`.

All element targeting uses `data-testid` attributes exclusively. Clicks on animated elements use `{ force: true }` to bypass Framer Motion stability checks.

## Gaps

- **Hooks (`use*Mutation`)** — mutation hooks (`useMarkPlayerReadyMutation`, `useLeaveGameMutation`, etc.) have no dedicated unit tests. They are exercised indirectly through view tests.
- **`GameSSEProvider`** — the SSE provider is mocked in all view tests; its internal connection logic, routing, and state transitions have no unit tests.
- **Server-side layer** — `src/lib/services/`, `src/lib/repositories/`, and `src/lib/models/` have no test files detected.
- **API route handlers** (`src/app/api/`) — no unit or integration tests for route handlers.
- **`src/services/api.ts`** — axios instance with interceptors has no tests.
- **Rematch flows** — the results page rematch interactions (accept/deny) have no detailed unit test coverage beyond a basic render check in `ResultsView.test.tsx`.
- **AI player logic** — `api/_lib/game.logic.ts` AI move generation has no test files.
- **Home, Create, and Join pages** — `src/app/(pages)/create` and `src/app/(pages)/join` form components have no unit tests.
- **No coverage thresholds enforced** in `vitest.config.ts`.

---

*Testing analysis: 2026-04-22*
