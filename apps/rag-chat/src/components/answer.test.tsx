import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Answer } from "./answer";

const sources = { passages: [{ n: 1, id: "d#0", docName: "Policy.md", text: "The stipend is 600 EUR." }] };

describe("Answer", () => {
  it("turns citations into buttons that reveal the passage", async () => {
    render(<Answer text="It is 600 EUR [1]." sources={sources} />);
    const chip = screen.getByRole("button", { name: "Show source 1" });
    expect(chip).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(chip);
    expect(chip).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("blockquote")).toHaveTextContent("The stipend is 600 EUR.");
  });

  it("leaves unknown citation numbers as plain text", () => {
    render(<Answer text="See [9]." sources={sources} />);
    expect(screen.queryByRole("button", { name: /source 9/ })).not.toBeInTheDocument();
    expect(screen.getByText(/See \[9\]\./)).toBeInTheDocument();
  });
});
