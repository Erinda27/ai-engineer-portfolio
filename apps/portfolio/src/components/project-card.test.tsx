import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Project } from "@/content/site";
import { ProjectCard } from "./project-card";

const base: Project = {
  slug: "x",
  name: "Example",
  summary: "Does things",
  highlights: ["Fast"],
  tech: ["TS"],
  repoPath: "apps/x",
};

describe("ProjectCard", () => {
  it("links to the demo and source with accessible names", () => {
    render(<ProjectCard project={{ ...base, demoUrl: "https://demo.test" }} repoUrl="https://github.com/u/r" />);
    expect(screen.getByRole("link", { name: /live demo of example/i })).toHaveAttribute("href", "https://demo.test");
    expect(screen.getByRole("link", { name: /source for example/i })).toHaveAttribute(
      "href",
      "https://github.com/u/r/tree/main/apps/x",
    );
  });

  it("shows a placeholder when no demo URL is set", () => {
    render(<ProjectCard project={base} repoUrl="https://github.com/u/r" />);
    expect(screen.getByText(/coming soon/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /live demo/i })).not.toBeInTheDocument();
  });
});
