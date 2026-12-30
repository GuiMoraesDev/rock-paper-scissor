import { describe, expect, it } from "vitest";
import type { Game } from "@/@types/game.types";
import { deserializeGame, serializeGame } from "./game.serializer";

const baseGame: Game = {
  id: "ABC123",
  version: 0,
  rounds: 3,
  currentRound: 1,
  hasTimer: true,
  status: "waiting",
  players: [
    {
      id: "p1",
      name: "Ana",
      cardBack: "coin",
      ready: false,
      move: null,
      score: 0,
    },
    {
      id: "p2",
      name: "",
      cardBack: "coin",
      ready: true,
      move: "rock",
      score: 2,
    },
  ],
  roundResults: [{ round: 1, moves: ["rock", "paper"], winner: "player2" }],
};

const roundTrip = (game: Game) => deserializeGame(serializeGame({ game }));

describe("game serializer", () => {
  it("round-trips null moves, false flags, zero scores and empty names", () => {
    expect(roundTrip(baseGame)).toEqual(baseGame);
  });

  it("stores hash fields as strings", () => {
    expect(serializeGame({ game: baseGame }).meta).toEqual({
      id: "ABC123",
      rounds: "3",
      currentRound: "1",
      hasTimer: "true",
      status: "waiting",
    });
  });

  it("round-trips optional fields including rematchRequestedBy 0", () => {
    const game: Game = {
      ...baseGame,
      status: "finished",
      winner: "draw",
      hasTimer: false,
      roundDeadline: 1_800_000_000_000,
      rematchRequestedBy: 0,
      aiDifficulty: "hard",
      aiMoveHistory: ["rock", "scissors"],
    };

    expect(roundTrip(game)).toEqual(game);
  });

  it("round-trips empty players and round results", () => {
    const game: Game = { ...baseGame, players: [], roundResults: [] };

    expect(roundTrip(game)).toEqual(game);
  });

  it("gives the coin to players stored before card backs existed", () => {
    const { meta, rounds } = serializeGame({ game: baseGame });
    const players = [
      '{"id":"p1","name":"Ana","ready":false,"move":null,"score":0}',
    ];

    expect(deserializeGame({ meta, players, rounds })?.players[0]).toEqual({
      id: "p1",
      name: "Ana",
      cardBack: "coin",
      ready: false,
      move: null,
      score: 0,
    });
  });

  it("returns null when the meta hash is empty", () => {
    expect(deserializeGame({ meta: {}, players: [], rounds: [] })).toBeNull();
  });
});
