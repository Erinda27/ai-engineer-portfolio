import { expect, test } from "@playwright/test";

test("home page renders all sections and toggles theme", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const name of ["About", "Projects", "Skills", "Contact"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  await expect(page.getByRole("link", { name: /source for/i })).toHaveCount(4);

  const html = page.locator("html");
  const before = await html.getAttribute("class");
  await page.getByRole("button", { name: /switch to|toggle theme/i }).click();
  await expect(html).not.toHaveAttribute("class", before ?? "");
});
