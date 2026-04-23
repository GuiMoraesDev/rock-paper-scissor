# Testing

**Analysis Date:** 2026-04-23

## Test Infrastructure

**Unit test runner:** Vitest with jsdom environment
- Config: `vitest.config.ts`
- Setup file: `vitest.setup.ts`
- Globals enabled (`describe`, `it`, `expect`, `vi` available without imports, though tests import them explicitly)
- Path alias `@/*` → `src/` mirrored from tsconfig
- E2E directory excluded: `src/tests/e2e/**`

**Testing Library:** `@testing-library/react` v16 + `@testing-library/jest-dom/vitest`

**E2E runner:** Playwright (Chromium only)
- Config: `playwright.config.ts`
- Test dir: `src/tests/e2e/`
- `fullyParallel: false`, `retries: 1`, `timeout: 60000ms`, `expect.timeout: 10000ms`
- Automatically starts Next.js dev server on port 3000 before running (`reuseExistingServer: !process.env.CI`)

**Run commands:**
```bash
npm run test         # vitest run (unit tests)
npm run test:e2e     # playwright test
npm run test:e2e:ui  # playwright test --ui
```

**Global mocks in `vitest.setup.ts`:**
- `framer-motion` — all `motion.*` components rendered as plain DOM elements via `React.createElement(tag, props)`. `AnimatePresence` passes children through. Animation props (`initial`, `animate`, `exit`, `transition`, `whileHover`, `whileTap`) are stripped. No per-test setup needed for motion components.
- `@/services/lobby.api` — globally mocked; individual test files override specific exports as needed.
- `@/services/game.api` — globally mocked; individual test files override specific exports as needed.

## Unit Tests

**Coverage:** UI components (atoms + page views), Zod schemas, mutation hook integration.

**Location:** Co-located with components.
```
ComponentName/
├── ComponentName.tsx
├── ComponentName.test.tsx    <- unit test here
└── index.ts
```
Schema tests co-located with schemas:
```
src/schemas/createGame/
├── schema.ts
└── schema.test.ts
```

**Atom component tests** (`src/components/atoms/*/`):
- `Button/Button.test.tsx` — variant classes, disabled state, `asChild` rendering, click handler, glow animation.
- `Input/Input.test.tsx`
- `Modal/Modal.test.tsx` — open/closed rendering, backdrop click, Escape key.

**View component tests** (page-level `*View.test.tsx`):
- `src/app/(pages)/[gameId]/lobby/_src/views/LobbyView/LobbyView.test.tsx`
- `src/app/(pages)/[gameId]/game/_src/views/GameView/GameView.test.tsx`
- `src/app/(pages)/[gameId]/game/_src/views/GameView/_src/components/GamePlay/GamePlay.test.tsx`
- `src/app/(pages)/[gameId]/game/_src/views/GameView/_src/components/RoundResultScreen/RoundResultScreen.test.tsx`
- `src/app/(pages)/[gameId]/results/_src/views/ResultsView/ResultsView.test.tsx`

**Schema tests** (`src/schemas/*/schema.test.ts`):
- `createGame/schema.test.ts`, `joinGame/schema.test.ts`, `makeMove/schema.test.ts`, `addAI/schema.test.ts`
- Pure Vitest (no Testing Library) — no JSX, no `render`.

### View test pattern

Views mock `useGameSSE` and relevant mutation hooks, then assert on rendered output and user interactions. Child components that would require complex setup are replaced with minimal stubs.

```typescript
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameState } from "@/@types/game.types";
import * as GameSSEProviderModule from "../../../../_src/providers/GameSSEProvider";
import { LobbyView } from "./LobbyView";

// Mock the SSE provider module (auto-mock all exports)
vi.mock("../../../../_src/providers/GameSSEProvider");

// Replace complex child components with minimal stubs
vi.mock("./_src/components/ReadyButton", () => ({
  ReadyButton: () => <button type="button">Ready</button>,
}));

// Factory for building test game state
const createGameState = (overrides: Partial<GameState> = {}): GameState => ({
  id: "ABC123",
  rounds: 3,
  currentRound: 1,
  status: "waiting",
  winner: undefined,
  players: [
    { name: "Player 1", ready: false, score: 0, hasChosen: false },
    { name: "Player 2", ready: false, score: 0, hasChosen: false },
  ],
  roundResults: [],
  ...overrides,
});

// Setup helper that configures useGameSSE return value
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

describe("LobbyView", () => {
  it("renders the lobby screen when game is available", () => {
    setupMocks();
    render(<LobbyView gameId="ABC123" />);
    expect(screen.getByTestId("lobby-screen")).toBeInTheDocument();
  });

  it("renders nothing when game is null", () => {
    setupMocks(null);
    const { container } = render(<LobbyView gameId="ABC123" />);
    expect(container).toBeEmptyDOMElement();
  });
});
```

### Service mocking pattern

Service modules are mocked inline per test file using `vi.mock` factories — no shared `__mocks__` directory. Each test file declares only the exports it needs:

```typescript
vi.mock("@/services/game.api", () => ({
  makeMove: vi.fn().mockResolvedValue(undefined),
  startNextRound: vi.fn().mockResolvedValue(undefined),
}));
```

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

  // Use it.each for boundary/enum coverage
  it.each([1, 3, 5])("accepts %i as a valid round count", (rounds) => {
    const result = createGameSchema.safeParse({ playerName: "Alice", rounds });
    expect(result.success).toBe(true);
  });
});
```

Cover: valid input, each validation boundary (min, max, exact length), enum values, any transforms.

### Selectors

- Prefer `screen.getByTestId("...")` for elements with `data-testid` attributes.
- Use `screen.getByRole("button")`, `screen.getByText(...)` for semantic/content queries.
- Assert on `className` content for style-based tests (variant classes): `expect(btn.className).toContain("bg-rps-blue")`.

## E2E Tests

**Coverage:** Full happy-path user flows through the running app.

**Location:** `src/tests/e2e/game.spec.ts`

**Scenarios covered:**
- Create game → opponent joins → both ready → play 1-round game → see win/loss result.
- Second player joins an existing game, plays, sees results and round-by-round breakdown.
- Multi-round game (best of 3) with round result screens and next-round transitions.
- Game not found screen for invalid game code.
- Rematch button visible and URL correct after game finishes.

**Pattern — isolated browser contexts per player:**
```typescript
test("full game flow", async ({ browser }) => {
  const player1Context = await browser.newContext();
  const player2Context = await browser.newContext();
  const player1 = await player1Context.newPage();
  const player2 = await player2Context.newPage();

  await createGame(player1, "Alice", 1);
  const gameCode = await getGameCode(player1);
  await joinGame(player2, "Bob", gameCode);
  await bothPlayersReady(player1, player2);
  await makeMove(player1, "rock");
  await makeMove(player2, "scissors");

  await expect(player1.getByTestId("game-finished-screen")).toBeVisible();

  await player1Context.close();
  await player2Context.close();
});
```

**Helper functions** in `src/tests/e2e/game.spec.ts` encapsulate repeated flows:
- `createGame(page, playerName, rounds)` — navigates to `/create`, fills form, submits.
- `getGameCode(page)` — reads `data-testid="game-code"` text content.
- `joinGame(page, playerName, gameCode)` — navigates to `/join`, fills form, submits.
- `bothPlayersReady(player1, player2)` — clicks ready for both, asserts `gameplay-screen` visible.
- `makeMove(page, move)` — clicks `data-testid="move-{move}"`.

**Selector strategy:** `data-testid` attributes exclusively. When a target element lacks one, add it to the source component first.

**Framer Motion compatibility:** Use `{ force: true }` on clicks for elements with Framer Motion animations to bypass "element not stable" errors:
```typescript
await player1.getByTestId("next-round-button").click({ force: true });
```

**SSE note:** Only one player needs to trigger `next-round` — the server transitions the game state for all connected players.

## Test Data & Fixtures

- No shared fixture files or factories. Each test file defines its own `createGameState(overrides)` factory function.
- Factory pattern uses a full default object with `...overrides` spread for targeted modifications.
- Test IDs use simple values like `"ABC123"` for game IDs.

## Coverage & Gaps

**No coverage thresholds enforced** in `vitest.config.ts`.

**Well covered:**
- Atom components (`Button`, `Input`, `Modal`) — rendering, variants, interactions.
- Page-level view components (`LobbyView`, `GameView`, `GamePlay`, `RoundResultScreen`, `ResultsView`) — conditional rendering based on game state.
- Zod schemas — all four schema domains with boundary and enum coverage.
- E2E happy paths — full create→join→play→result flows including multi-round and rematch entry point.

**Not tested / gaps:**
- Mutation hooks (`useMarkPlayerReadyMutation`, `useLeaveGameMutation`, etc.) — no dedicated unit tests; exercised only indirectly through view tests.
- `GameSSEProvider` (`src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`) — mocked in all view tests; SSE connection logic, routing, and state transitions have no unit tests.
- Server-side layer — `src/server/services/`, `src/server/repositories/`, `src/server/models/` have no test files.
- API route handlers (`src/app/api/`) — no unit or integration tests.
- `src/services/api.ts` — axios instance with interceptors has no tests.
- Rematch flows (`acceptRematch`, `denyRematch`) — not covered in e2e beyond verifying the rematch button is visible.
- AI player logic (`src/server/utils/generate-ai-move.ts`) — no tests.
- Create and Join page form components — no unit tests for `CreateForm` or `JoinForm`.
- `src/server/utils/resolve-round.ts` — round resolution logic has no unit tests.

---

*Testing analysis: 2026-04-23*
