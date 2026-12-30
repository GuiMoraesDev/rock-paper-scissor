import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSecondsLeft } from "./useSecondsLeft";

const useGameSSE = vi.hoisted(() => vi.fn());

vi.mock("../../../_src/providers/GameSSEProvider", () => ({ useGameSSE }));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSecondsLeft", () => {
  it("counts down to zero and stops", () => {
    useGameSSE.mockReturnValue({ roundEndsAt: performance.now() + 2500 });
    const { result } = renderHook(() => useSecondsLeft());
    expect(result.current).toBe(3);

    act(() => vi.advanceTimersByTime(500));
    expect(result.current).toBe(2);
    act(() => vi.advanceTimersByTime(1999));
    expect(result.current).toBe(1);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current).toBe(0);
  });

  it("is null in a round without a timer", () => {
    useGameSSE.mockReturnValue({});
    const { result } = renderHook(() => useSecondsLeft());
    expect(result.current).toBeNull();
  });
});
