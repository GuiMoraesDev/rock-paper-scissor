import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("renders children text", () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText("Click me")).toBeInTheDocument();
  });

  it("renders as a button by default", () => {
    render(<Button>Action</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("calls onClick when clicked", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders child element when asChild is true", () => {
    render(
      <Button asChild variant="main">
        <a href="/test">Go</a>
      </Button>,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/test");
    expect(link).toHaveClass("shadow-button-main");
  });

  it("is plain by default", () => {
    render(<Button>Plain</Button>);
    expect(screen.getByRole("button")).toHaveClass("bg-indigo-light");
  });

  it("applies the main variant", () => {
    render(<Button variant="main">Main</Button>);
    expect(screen.getByRole("button")).toHaveClass("shadow-button-main");
  });

  it("applies the icon size", () => {
    render(<Button size="icon">+</Button>);
    expect(screen.getByRole("button")).toHaveClass("size-11");
  });

  it("disables the button when disabled prop is true", () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("supports submit type", () => {
    render(<Button type="submit">Submit</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });
});
