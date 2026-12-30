import { describe, expect, it } from "vitest";
import { formatGameCode } from "./format-game-code";

describe("formatGameCode", () => {
  it.each([
    ["k7rx4m", "K7RX4M"],
    [" K7-RX 4M ", "K7RX4M"],
    ["K7RX4MZZ", "K7RX4M"],
    ["IO01AB", "AB"],
    ["", ""],
  ])("turns %j into %j", (text, code) => {
    expect(formatGameCode({ text })).toBe(code);
  });
});
