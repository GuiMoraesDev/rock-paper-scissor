import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameState } from "@/@types/game.types";
import * as GameSSEProviderModule from "../../../../../../../_src/providers/GameSSEProvider";
import * as useMakeMovesMutationModule from "../../../../../hooks/useMakeMovesMutation";
import * as useTimeoutRoundMutationModule from "../../../../../hooks/useTimeoutRoundMutation";
import { GamePlay } from "./GamePlay";

vi.mock("../../../../../../../_src/providers/GameSSEProvider");
vi.mock("../../../../../../../_src/components/ReactionBubbles");
vi.mock("../../../../../../../_src/components/ReactionPicker");
vi.mock("../../../../../hooks/useMakeMovesMutation");
vi.mock("../../../../../hooks/useTimeoutRoundMutation");

const createGameState = (overrides: Partial<GameState> = {}): GameState => ({
  id: "ABC123",
  version: 1,
  rounds: 3,
  currentRound: 1,
  status: "playing",
  winner: undefined,
  players: [
    {
      name: "Player 1",
      cardBack: "coin",
      ready: true,
      score: 0,
      hasChosen: false,
    },
    {
      name: "Player 2",
      cardBack: "coin",
      ready: true,
      score: 0,
      hasChosen: false,
    },
  ],
  roundResults: [],
  ...overrides,
});

const mockMutate = vi.fn();
const mockSubmitTimeout = vi.fn();

const setupMocks = (
  game: GameState | null = createGameState(),
  playerIndex = 0,
  roundEndsAt?: number,
) => {
  vi.mocked(GameSSEProviderModule.useGameSSE).mockReturnValue({
    game,
    playerIndex,
    roundEndsAt,
    rematchState: "idle",
    rematchRequesterName: "",
    markRematchSent: vi.fn(),
    markRematchCancelled: vi.fn(),
    error: null,
    lastRoundResult: null,
    setGameNotFound: vi.fn(),
  } as never);

  vi.mocked(useMakeMovesMutationModule.useMakeMovesMutation).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
  } as never);

  vi.mocked(
    useTimeoutRoundMutationModule.useTimeoutRoundMutation,
  ).mockReturnValue({ mutate: mockSubmitTimeout } as never);
};

beforeEach(() => {
  vi.clearAllMocks();
});

const playingGame = () =>
  createGameState({
    status: "playing",
    currentRound: 2,
    rounds: 3,
    players: [
      {
        name: "Alice",
        cardBack: "coin",
        ready: true,
        score: 1,
        hasChosen: false,
      },
      {
        name: "Bob",
        cardBack: "coin",
        ready: true,
        score: 0,
        hasChosen: false,
      },
    ],
  });

describe("GamePlay", () => {
  it("shows the round and both scores", () => {
    setupMocks(playingGame());
    render(<GamePlay gameId="ABC123" />);
    expect(screen.getByText("Round 2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveTextContent(/Alice1.*Bob0/);
  });

  it("plays the clicked card once", () => {
    setupMocks(playingGame());
    render(<GamePlay gameId="ABC123" />);
    fireEvent.click(screen.getByRole("button", { name: "Rock" }));
    expect(mockMutate).toHaveBeenCalledWith(
      { gameId: "ABC123", move: "rock" },
      expect.anything(),
    );
  });

  it("moves between cards with the arrow keys", () => {
    setupMocks(playingGame());
    render(<GamePlay gameId="ABC123" />);
    const rock = screen.getByRole("button", { name: "Rock" });
    rock.focus();
    fireEvent.keyDown(rock, { key: "ArrowLeft" });
    expect(screen.getByRole("button", { name: "Scissors" })).toHaveFocus();
  });

  it("announces when the opponent has picked", () => {
    const game = playingGame();
    game.players[1].hasChosen = true;
    setupMocks(game);
    render(<GamePlay gameId="ABC123" />);
    expect(screen.getByRole("status")).toHaveTextContent("Bob has picked");
  });

  it("locks the cards after the player has chosen", () => {
    const game = playingGame();
    game.players[0].hasChosen = true;
    setupMocks(game);
    render(<GamePlay gameId="ABC123" />);
    for (const button of screen.getAllByRole("button"))
      expect(button).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Waiting for Bob");
  });

  it("warns near the end and hands the round to Tick when time runs out", () => {
    vi.useFakeTimers();
    setupMocks(playingGame(), 0, performance.now() + 4000);
    render(<GamePlay gameId="ABC123" />);
    expect(screen.getByTestId("round-clock")).toHaveTextContent("4");

    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("status")).toHaveTextContent("3 seconds left");
    expect(mockSubmitTimeout).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(3000));
    expect(mockSubmitTimeout).toHaveBeenCalledExactlyOnceWith({
      gameId: "ABC123",
      round: 2,
    });
    vi.useRealTimers();
  });
});
