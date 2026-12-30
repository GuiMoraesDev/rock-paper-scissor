import { render, screen } from "@testing-library/react";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameState } from "@/@types/game.types";
import * as GameSSEProviderModule from "../../../../_src/providers/GameSSEProvider";
import { LobbyView } from "./LobbyView";

vi.mock("../../../../_src/providers/GameSSEProvider");
vi.mock("../../../../_src/components/ReactionBubbles");
vi.mock("../../../../_src/components/ReactionPicker");
vi.mock("./_src/components/ReadyButton", () => ({
  ReadyButton: () => <button type="button">Ready</button>,
}));
vi.mock("./_src/components/KickPlayerButton", () => ({
  KickPlayerButton: () => <button type="button">Kick</button>,
}));
vi.mock("./_src/components/AddAIButton", () => ({
  AddAIButton: () => <button type="button">Add AI</button>,
}));
vi.mock("next/navigation", () => ({ useRouter: vi.fn() }));
vi.mock("@/lib/player-session");
vi.mock("@/services/game.api", () => ({
  makeMove: vi.fn().mockResolvedValue(undefined),
  startNextRound: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../../hooks/useLeaveGameMutation", () => ({
  useLeaveGameMutation: () => ({ mutate: vi.fn(), isPending: false }),
}));

const createGameState = (overrides: Partial<GameState> = {}): GameState => ({
  id: "ABC123",
  version: 1,
  rounds: 3,
  currentRound: 1,
  status: "waiting",
  winner: undefined,
  players: [
    {
      name: "Player 1",
      cardBack: "coin",
      ready: false,
      score: 0,
      hasChosen: false,
    },
    {
      name: "Player 2",
      cardBack: "coin",
      ready: false,
      score: 0,
      hasChosen: false,
    },
  ],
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
  vi.mocked(useRouter).mockReturnValue({ push: vi.fn() } as never);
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

  it("shows the code and offers the AI while the seat is empty", () => {
    setupMocks(
      createGameState({ players: createGameState().players.slice(0, 1) }),
    );
    render(<LobbyView gameId="ABC123" />);
    expect(screen.getByTestId("game-code")).toHaveTextContent("ABC123");
    expect(screen.getByText("Add AI")).toBeInTheDocument();
    expect(screen.getByTestId("waiting-opponent")).toBeInTheDocument();
  });

  it("swaps the code for the ready button when someone joins", () => {
    setupMocks();
    render(<LobbyView gameId="ABC123" />);
    expect(screen.queryByTestId("game-code")).not.toBeInTheDocument();
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByTestId("player-0")).toHaveTextContent("Player 1");
    expect(screen.getByTestId("player-1")).toHaveTextContent("Player 2");
  });
});
