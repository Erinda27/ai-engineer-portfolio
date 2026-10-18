import { expect, test } from "@playwright/test";

test("runs the starter suite and renders summary, charts and table", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("No runs yet")).toBeVisible();
  await page.getByRole("button", { name: /run suite/i }).click();
  await expect(page.getByRole("button", { name: /run suite/i })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Pass rate", { exact: true })).toBeVisible();
  await expect(page.getByText("Latency per case (ms)")).toBeVisible();
  await expect(page.locator(".recharts-surface").first()).toBeVisible();
  await expect(page.getByRole("table")).toContainText("capital-fr");
  await expect(page.getByRole("table")).toContainText("Fail");
});
