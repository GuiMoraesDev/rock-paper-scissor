import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePokes } from "./usePokes";

type PokeParams = { times: number; hasCard: boolean };

const pokeQuickly = ({ times, hasCard }: PokeParams) => {
  const { result } = renderHook(() => usePokes({ hasCard }));
  for (let poke = 0; poke < times; poke++) {
    act(() => result.current.pokeTick());
    act(() => vi.advanceTimersByTime(200));
  }
  return result;
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("usePokes", () => {
  it("gives the card after seven quick pokes", () => {
    expect(pokeQuickly({ times: 6, hasCard: false }).current.mood).toBe("calm");
    expect(pokeQuickly({ times: 7, hasCard: false }).current.mood).toBe("gift");
  });

  it("forgets the pokes after a pause", () => {
    const result = pokeQuickly({ times: 6, hasCard: false });
    act(() => vi.advanceTimersByTime(1500));
    act(() => result.current.pokeTick());
    expect(result.current.pokes).toBe(1);
  });

  it("never pops again once the card is found", () => {
    expect(pokeQuickly({ times: 12, hasCard: true }).current.mood).toBe("calm");
  });
});
