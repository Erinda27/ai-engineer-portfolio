import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_SUITE } from "@/lib/sample-suite";
import { EvalApp } from "./eval-app";

// Recharts needs real layout; charts are covered by the e2e test.
vi.mock("./charts", () => ({
  LatencyChart: () => null,
  ScorerChart: () => null,
  TrendChart: () => null,
  CostChart: () => null,
}));

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      const { testCase } = JSON.parse(String(init.body));
      const passed = testCase.id !== "trick-q";
      return new Response(
        JSON.stringify({
          result: {
            caseId: testCase.id,
            scorer: testCase.scorer.type,
            output: "x",
            score: passed ? 1 : 0,
            passed,
            detail: "",
            latencyMs: 100,
            inputTokens: 10,
            outputTokens: 5,
            costUsd: 0.0001,
          },
        }),
      );
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("EvalApp", () => {
  it("shows an empty state, runs the suite, and summarises results", async () => {
    render(<EvalApp mode="demo" defaultModel="claude-opus-5-5" />);
    expect(screen.getByText("No runs yet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /run suite/i }));
    const total = SAMPLE_SUITE.cases.length;
    await waitFor(() =>
      expect(
        screen.getByText(`${Math.round(((total - 1) / total) * 100)}% (${total - 1}/${total})`),
      ).toBeInTheDocument(),
    );
    const table = screen.getByRole("table");
    expect(within(table).getAllByText("Pass")).toHaveLength(total - 1);
    expect(within(table).getAllByText("Fail")).toHaveLength(1);
    // Persisted for the next visit.
    expect(window.localStorage.getItem("eval-dashboard:runs:v1")).toContain("trick-q");
  });

  it("rejects an invalid suite in the editor", async () => {
    render(<EvalApp mode="demo" defaultModel="claude-opus-5-5" />);
    await userEvent.click(screen.getByText("Edit test suite"));
    const editor = screen.getByLabelText("Suite JSON");
    await userEvent.clear(editor);
    await userEvent.type(editor, "[[not json");
    await userEvent.click(screen.getByRole("button", { name: "Apply suite" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Not valid JSON.");
  });
});
