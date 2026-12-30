import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendReaction } from "@/services/reactions.api";
import { useGameSSE } from "../../providers/GameSSEProvider";
import { ReactionPicker } from "./ReactionPicker";

vi.mock("@/services/reactions.api", () => ({
  sendReaction: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../../providers/GameSSEProvider", () => ({ useGameSSE: vi.fn() }));

type RenderPickerParams = { rival: string };

const renderPicker = ({ rival }: RenderPickerParams) => {
  vi.mocked(useGameSSE).mockReturnValue({
    game: { id: "ABC234", players: [{ name: "Ana" }, { name: rival }] },
  } as ReturnType<typeof useGameSSE>);

  render(
    <QueryClientProvider client={new QueryClient()}>
      <ReactionPicker />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  vi.mocked(sendReaction).mockClear();
});

describe("ReactionPicker", () => {
  it("moves focus in on open, and back on Escape", () => {
    renderPicker({ rival: "Bia" });
    const opener = screen.getByTestId("reaction-button");
    fireEvent.click(opener);

    const firstChoice = screen.getByTestId("reaction-nice-one");
    expect(firstChoice).toHaveFocus();

    fireEvent.keyDown(firstChoice, { key: "Escape" });
    expect(firstChoice).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("sends the id once, then waits for the cooldown", async () => {
    renderPicker({ rival: "Bia" });
    const opener = screen.getByTestId("reaction-button");
    fireEvent.click(opener);
    fireEvent.click(screen.getByTestId("reaction-oof"));

    await waitFor(() =>
      expect(opener).toHaveAttribute("aria-disabled", "true"),
    );
    expect(vi.mocked(sendReaction).mock.calls[0][0]).toEqual({
      gameId: "ABC234",
      reaction: "oof",
    });

    fireEvent.click(opener);
    expect(screen.queryByTestId("reaction-oof")).not.toBeInTheDocument();
    await waitFor(
      () => expect(opener).toHaveAttribute("aria-disabled", "false"),
      { timeout: 3000 },
    );
  });

  it("is hidden against the AI", () => {
    renderPicker({ rival: "AI (Easy)" });
    expect(screen.queryByTestId("reaction-button")).not.toBeInTheDocument();
  });
});
