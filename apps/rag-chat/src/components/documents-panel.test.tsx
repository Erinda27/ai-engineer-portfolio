import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DocumentsPanel } from "./documents-panel";

const noop = async () => {};

describe("DocumentsPanel", () => {
  it("offers the sample document when empty", async () => {
    const onLoadSample = vi.fn();
    render(<DocumentsPanel documents={[]} onUpload={noop} onRemove={vi.fn()} onLoadSample={onLoadSample} />);
    await userEvent.click(screen.getByRole("button", { name: /load sample/i }));
    expect(onLoadSample).toHaveBeenCalled();
  });

  it("shows a validation error for unsupported files without uploading", async () => {
    const onUpload = vi.fn(noop);
    render(<DocumentsPanel documents={[]} onUpload={onUpload} onRemove={vi.fn()} onLoadSample={vi.fn()} />);
    const input = screen.getByLabelText(/choose a file/i);
    await userEvent.upload(input, new File(["x"], "virus.exe"), { applyAccept: false });
    expect(await screen.findByRole("alert")).toHaveTextContent(/unsupported file type/i);
    expect(onUpload).not.toHaveBeenCalled();
  });

  it("lists documents with a remove button and truncation warning", async () => {
    const onRemove = vi.fn();
    render(
      <DocumentsPanel
        documents={[{ id: "d1", name: "big.pdf", chars: 400000, chunks: 400, truncated: true, pages: 300 }]}
        onUpload={noop}
        onRemove={onRemove}
        onLoadSample={vi.fn()}
      />,
    );
    expect(screen.getByText(/truncated/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove big.pdf" }));
    expect(onRemove).toHaveBeenCalledWith("d1");
  });
});
