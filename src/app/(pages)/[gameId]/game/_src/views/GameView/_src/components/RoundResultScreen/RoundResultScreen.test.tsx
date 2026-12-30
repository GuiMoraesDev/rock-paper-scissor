import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameState, RoundResult } from "@/@types/game.types";
import * as GameSSEProviderModule from "../../../../../../../_src/providers/GameSSEProvider";
import * as useNextRoundMutationModule from "../../../../../hooks/useNextRoundMutation";
import { RoundResultScreen } from "./RoundResultScreen";

vi.mock("../../../../../../../_src/providers/GameSSEProvider");
vi.mock("../../../../../../../_src/components/ReactionBubbles");
vi.mock("../../../../../../../_src/components/ReactionPicker");
vi.mock("../../../../../hooks/useNextRoundMutation");

const createGameState = (overrides: Partial<GameState> = {}): GameState => ({
  id: "ABC123",
  version: 1,
  rounds: 3,
  currentRound: 1,
  status: "round-result",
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

const createRoundResult = (
  overrides: Partial<RoundResult> = {},
): RoundResult => ({
  round: 1,
  moves: ["rock", "scissors"],
  winner: "player1",
  ...overrides,
});

const mockMutate = vi.fn();

const setupMocks = (
  game: GameState | null = createGameState(),
  lastRoundResult: RoundResult | null = createRoundResult(),
  playerIndex = 0,
) => {
  vi.mocked(GameSSEProviderModule.useGameSSE).mockReturnValue({
    game,
    playerIndex,
    lastRoundResult,
    fightStartedAt: performance.now(),
    rematchState: "idle",
    rematchRequesterName: "",
    markRematchSent: vi.fn(),
    markRematchCancelled: vi.fn(),
    error: null,
    setGameNotFound: vi.fn(),
  } as never);

  vi.mocked(useNextRoundMutationModule.useNextRoundMutation).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
  } as never);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const roundResultGame = () =>
  createGameState({
    status: "round-result",
    rounds: 3,
    currentRound: 2,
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

const winResult = createRoundResult({
  round: 1,
  moves: ["rock", "scissors"],
  winner: "player1",
});

describe("RoundResultScreen", () => {
  it.each([
    { playerIndex: 0, title: "Crushed it" },
    { playerIndex: 1, title: "Oof" },
  ])("tells player $playerIndex: $title", ({ playerIndex, title }) => {
    setupMocks(roundResultGame(), winResult, playerIndex);
    render(<RoundResultScreen gameId="ABC123" />);
    expect(screen.getByTestId("game-result")).toHaveTextContent(title);
    expect(screen.getByText("Rock flattens Scissors.")).toBeInTheDocument();
  });

  it("shows a draw", () => {
    setupMocks(
      roundResultGame(),
      createRoundResult({ winner: "draw", moves: ["rock", "rock"] }),
    );
    render(<RoundResultScreen gameId="ABC123" />);
    expect(screen.getByTestId("game-result")).toHaveTextContent("Too close");
  });

  it("unlocks the next round only after the full fight time", () => {
    setupMocks(roundResultGame(), winResult);
    render(<RoundResultScreen gameId="ABC123" />);
    const nextRound = screen.getByTestId("next-round-button");
    expect(nextRound).toBeDisabled();

    act(() => vi.advanceTimersByTime(3900));
    fireEvent.click(nextRound);
    expect(mockMutate).toHaveBeenCalledWith({ gameId: "ABC123" });
  });

  it("leaves the last round to the results page", () => {
    setupMocks({ ...roundResultGame(), status: "finished" }, winResult);
    render(<RoundResultScreen gameId="ABC123" />);
    expect(screen.queryByTestId("next-round-button")).not.toBeInTheDocument();
  });

  it("says when Tick picked the player's card", () => {
    setupMocks(
      roundResultGame(),
      createRoundResult({ pickedByTick: [true, false] }),
    );
    render(<RoundResultScreen gameId="ABC123" />);
    expect(
      screen.getByText("Tick picked. Rock flattens Scissors."),
    ).toBeInTheDocument();
  });
});
