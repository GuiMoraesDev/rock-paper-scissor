import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, type AxiosResponse } from "axios";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "@/components/atoms/Toaster";
import { submitTimeout } from "@/services/game.api";
import { useTimeoutRoundMutation } from "./useTimeoutRoundMutation";

vi.mock("@/services/game.api", () => ({ submitTimeout: vi.fn() }));
vi.mock("@/components/atoms/Toaster", () => ({ toast: { error: vi.fn() } }));

type WrapperProps = { children: ReactNode };

const wrapper = ({ children }: WrapperProps) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

type BuildRefusalParams = { status: number };

const buildRefusal = ({ status }: BuildRefusalParams) =>
  new AxiosError("Refused", undefined, undefined, undefined, {
    status,
  } as AxiosResponse);

describe("useTimeoutRoundMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retries quietly when the round still has time left", async () => {
    vi.mocked(submitTimeout)
      .mockRejectedValueOnce(buildRefusal({ status: 425 }))
      .mockResolvedValueOnce(undefined);
    const { result } = renderHook(useTimeoutRoundMutation, { wrapper });

    act(() => result.current.mutate({ gameId: "ABC123", round: 1 }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(submitTimeout).toHaveBeenCalledTimes(2);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("gives up quietly when the round has moved on", async () => {
    vi.mocked(submitTimeout).mockRejectedValue(buildRefusal({ status: 409 }));
    const { result } = renderHook(useTimeoutRoundMutation, { wrapper });

    act(() => result.current.mutate({ gameId: "ABC123", round: 1 }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(submitTimeout).toHaveBeenCalledTimes(1);
    expect(toast.error).not.toHaveBeenCalled();
  });
});
