import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExtractorApp } from "./extractor-app";

const okBody = {
  ok: true,
  data: { invoiceNumber: "INV-1", total: 10 },
  attempts: [
    { attempt: 1, ok: false, errors: ["total: Expected number"] },
    { attempt: 2, ok: true, errors: [] },
  ],
  usage: { inputTokens: 100, outputTokens: 20 },
  mode: "demo",
  model: "demo-heuristics",
};

afterEach(() => vi.unstubAllGlobals());

describe("ExtractorApp", () => {
  it("validates empty input client-side", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ExtractorApp />);
    await userEvent.click(screen.getByRole("button", { name: /extract invoice/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/paste some text/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads a sample, extracts, and shows JSON plus the retry log", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(okBody), { status: 200 })),
    );
    render(<ExtractorApp />);
    await userEvent.click(screen.getByRole("button", { name: /load invoice sample/i }));
    expect((screen.getByLabelText("Text") as HTMLTextAreaElement).value).toContain("INVOICE");
    await userEvent.click(screen.getByRole("button", { name: /extract invoice/i }));
    await waitFor(() => expect(screen.getByLabelText("Extracted JSON")).toHaveTextContent('"invoiceNumber": "INV-1"'));
    expect(screen.getByRole("button", { name: /download json/i })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Validation attempts" })).toHaveTextContent("total: Expected number");
  });

  it("switches schema and shows server errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: { code: "rate_limited", message: "Too many requests." } }), {
            status: 429,
          }),
      ),
    );
    render(<ExtractorApp />);
    await userEvent.click(screen.getByText("Email"));
    await userEvent.type(screen.getByLabelText("Text"), "Hello");
    await userEvent.click(screen.getByRole("button", { name: /extract email/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Too many requests.");
  });
});
