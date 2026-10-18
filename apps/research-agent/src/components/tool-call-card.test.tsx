import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToolCallCard } from "./tool-call-card";

describe("ToolCallCard", () => {
  it("shows a running state with the input", () => {
    render(
      <ToolCallCard
        step={1}
        call={{ toolName: "calculator", state: "input-available", input: { expression: "1+1" } }}
      />,
    );
    expect(screen.getByText("Running")).toBeInTheDocument();
    expect(screen.getByText('{"expression":"1+1"}')).toBeInTheDocument();
  });

  it("shows errors prominently", () => {
    render(
      <ToolCallCard
        step={2}
        call={{ toolName: "fetch_url", state: "output-error", errorText: "Blocked: private address" }}
      />,
    );
    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByText("Blocked: private address")).toBeInTheDocument();
  });

  it("hides the untrusted-content fence in displayed output", () => {
    render(
      <ToolCallCard
        step={1}
        call={{
          toolName: "fetch_url",
          state: "output-available",
          output: { content: '<untrusted_content source="u">\nPage text\n</untrusted_content>' },
        }}
      />,
    );
    expect(screen.getByText(/Page text/)).toBeInTheDocument();
    expect(screen.queryByText(/untrusted_content/)).not.toBeInTheDocument();
  });
});
