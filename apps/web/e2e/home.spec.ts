import { expect, test } from "@playwright/test";

test("home page shows the mission", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("follows Christ");
  await expect(page.getByText("Mission", { exact: true })).toBeVisible();
});
