import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Alert, Button, EmptyState, Spinner } from "../index";

describe("ui components", () => {
  it("Button defaults to type=button and handles clicks", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    const btn = screen.getByRole("button", { name: "Go" });
    expect(btn).toHaveAttribute("type", "button");
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("error Alert is announced via role=alert", () => {
    render(
      <Alert variant="error" title="Boom">
        details
      </Alert>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Boom");
  });

  it("Spinner exposes a status label", () => {
    render(<Spinner label="Thinking" />);
    expect(screen.getByRole("status")).toHaveTextContent("Thinking");
  });

  it("EmptyState renders title and action", () => {
    render(<EmptyState title="Nothing yet" action={<Button>Add</Button>} />);
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });
});
