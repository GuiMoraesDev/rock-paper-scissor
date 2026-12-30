import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as lobbyApi from "@/services/lobby.api";
import { JoinForm } from "./JoinForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const openCodeStep = async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <JoinForm />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByTestId("name-input"), {
    target: { value: "Bob" },
  });
  fireEvent.click(screen.getByTestId("next-step-button"));

  return screen.findByTestId("game-code-input");
};

beforeEach(() => {
  localStorage.clear();
});

describe("JoinForm", () => {
  it("asks for a name before the code", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <JoinForm />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByTestId("next-step-button"));

    expect(await screen.findByText(/play with no name/)).toBeInTheDocument();
    expect(screen.queryByTestId("game-code-input")).not.toBeInTheDocument();
  });

  it("keeps only the characters a code can have", async () => {
    const codeInput = await openCodeStep();
    fireEvent.change(codeInput, { target: { value: "k7-r0x" } });

    expect(codeInput).toHaveValue("K7RX");
  });

  it("joins with the chosen card back", async () => {
    localStorage.setItem("rps-card-back", "ghost");
    vi.mocked(lobbyApi.joinGame).mockRejectedValue(new Error("Game is full!"));
    const codeInput = await openCodeStep();
    fireEvent.change(codeInput, { target: { value: "K7RX4M" } });
    fireEvent.click(screen.getByTestId("join-game-button"));

    await screen.findByText("Game is full!");
    expect(vi.mocked(lobbyApi.joinGame).mock.lastCall?.[0]).toMatchObject({
      cardBack: "ghost",
    });
  });

  it("shows a refused join under the code and keeps the code", async () => {
    vi.mocked(lobbyApi.joinGame).mockRejectedValue(new Error("Game is full!"));
    const codeInput = await openCodeStep();
    fireEvent.change(codeInput, { target: { value: "K7RX4M" } });
    fireEvent.click(screen.getByTestId("join-game-button"));

    expect(await screen.findByText("Game is full!")).toBeInTheDocument();
    expect(codeInput).toHaveValue("K7RX4M");
  });
});
