import { expect, test } from "@playwright/test";

test("load sample, ask a question, get a cited answer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Demo mode").first()).toBeVisible();
  await page.getByRole("button", { name: /load sample/i }).click();
  await expect(page.getByRole("list", { name: "Loaded documents" })).toContainText("Northwind");

  await page.getByLabel("Your question").fill("How much is the home office stipend?");
  await page.getByRole("button", { name: "Send question" }).click();

  const chip = page.getByRole("button", { name: /show source \d/i }).first();
  await expect(chip).toBeVisible({ timeout: 15_000 });
  await chip.click();
  await expect(page.locator("blockquote")).toContainText("600 EUR");
});

test("uploads and indexes a real PDF", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/choose a file/i).setInputFiles("tests/fixtures/sample.pdf");
  await expect(page.getByRole("list", { name: "Loaded documents" })).toContainText("sample.pdf", { timeout: 15_000 });
  await expect(page.getByRole("list", { name: "Loaded documents" })).toContainText("1 page");
});
