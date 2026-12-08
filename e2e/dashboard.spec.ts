import { expect, test } from "@playwright/test";
import { ADMIN_STATE, expectActiveElement } from "./helpers";

test.use({ storageState: ADMIN_STATE });

test("dashboard shows totals, a chart with a table view and follow-ups", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByText("Raised in the last 12 months")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Donations by month" })).toBeVisible();

  // Chart data is also available as a table.
  await page.getByText("Show as table").click();
  await expect(
    page.getByRole("table", { name: "Donations per month" }).getByRole("row"),
  ).toHaveCount(13);

  // Follow-up suggestions link to the contact.
  const followUps = page.getByRole("region", { name: "Who to follow up with" });
  const firstLink = followUps.getByRole("link").first();
  const name = await firstLink.innerText();
  await firstLink.click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
});

test("chart months can be reached with the keyboard and show a tooltip", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForLoadState("networkidle");
  // Real keyboard path: focus the table toggle, then Shift+Tab back into the chart.
  await page.getByText("Show as table").focus();
  await page.keyboard.press("Shift+Tab");
  const lastMonth = page.locator('svg [role="img"]').last();
  await expectActiveElement(lastMonth);
  await expect(page.locator("div[aria-hidden=true]").filter({ hasText: /gifts?$/ })).toBeVisible();
});
