import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MuteButton } from "./MuteButton";

beforeEach(() => {
  localStorage.clear();
});

describe("MuteButton", () => {
  it("remembers the choice on the device", () => {
    const { unmount } = render(<MuteButton />);
    const button = screen.getByRole("button", { name: "Sound" });
    expect(button).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");

    unmount();
    render(<MuteButton />);
    expect(screen.getByTestId("mute-button")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
