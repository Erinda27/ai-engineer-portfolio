import { expect, test } from "@playwright/test";

// Uses the calculator path so the smoke test needs no external network.
test("runs an agent and shows the trace and answer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "What is (1250 * 1.08) / 12?" }).click();
  const trace = page.getByRole("list", { name: "Agent steps" });
  await expect(trace).toContainText("Calculator", { timeout: 15_000 });
  await expect(trace).toContainText("Done");
  await expect(page.getByRole("region", { name: "Answer" })).toContainText("112.5");
});
