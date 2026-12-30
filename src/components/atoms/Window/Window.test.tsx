import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Window } from "./Window";

describe("Window", () => {
  it("renders its content with extra classes", () => {
    render(<Window className="absolute">Hello</Window>);
    expect(screen.getByText("Hello")).toHaveClass("bg-indigo", "absolute");
  });

  it("renders as the child element when asChild is true", () => {
    render(
      <Window asChild>
        <nav>Menu</nav>
      </Window>,
    );
    expect(screen.getByRole("navigation")).toHaveClass("bg-indigo");
  });
});
