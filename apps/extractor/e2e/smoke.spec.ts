import { expect, test } from "@playwright/test";

test("extracts the invoice sample to validated JSON", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /load invoice sample/i }).click();
  await page.getByRole("button", { name: /extract invoice/i }).click();
  const json = page.getByLabel("Extracted JSON");
  await expect(json).toContainText('"invoiceNumber": "INV-2026-0142"', { timeout: 15_000 });
  await expect(json).toContainText('"total": 2232');
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /download json/i }).click();
  expect((await download).suggestedFilename()).toBe("invoice-extraction.json");
});
