import { expect, test } from "@playwright/test";
import { openFirstContact, VIEWER_STATE } from "./helpers";

test.use({ storageState: VIEWER_STATE });

test("viewers can read but see no editing controls", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page.getByRole("heading", { name: "Contacts" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add contact" })).toHaveCount(0);

  await openFirstContact(page);
  await expect(page.getByRole("button", { name: "Record donation" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Add note" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Edit details" })).toHaveCount(0);
  await expect(page.getByText("You have read-only access.")).toBeVisible();
});

test("viewers who open an admin page are told why they can't use it", async ({ page }) => {
  await page.goto("/contacts/new");
  await expect(page.getByText("Only admins can add contacts.")).toBeVisible();
  await expect(page.getByLabel("First name")).toHaveCount(0);
});

test("viewers can still generate a summary", async ({ page }) => {
  await openFirstContact(page, "haddad");
  const panel = page.getByRole("region", { name: "AI summary" });
  await panel.getByRole("button", { name: /summary/ }).click();
  await expect(panel.getByText(/Summary updated|Nothing has changed/)).toBeVisible();
  await expect(panel.getByText("Suggested next step")).toBeVisible();
});
