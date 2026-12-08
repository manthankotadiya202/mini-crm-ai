import { expect, test } from "@playwright/test";
import { ADMIN_STATE, openFirstContact, uniqueId } from "./helpers";

test.use({ storageState: ADMIN_STATE });

test("admin adds a contact, records a gift, writes a note and tags them", async ({ page }) => {
  const id = uniqueId();
  const lastName = `Tester${id}`;

  await page.goto("/contacts");
  await page.getByRole("link", { name: "Add contact" }).click();
  await page.getByLabel("First name").fill("Jordan");
  await page.getByLabel("Last name").fill(lastName);
  await page.getByLabel("Email").fill(`jordan.${id}@example.org`);
  await page.getByLabel("City").fill("Ottawa");
  await page.getByRole("button", { name: "Add contact" }).click();

  await expect(page.getByRole("heading", { level: 1, name: `Jordan ${lastName}` })).toBeVisible();
  await expect(page.getByText("Nothing here yet.")).toBeVisible();

  // Invalid amount keeps the input and explains the problem.
  await page.getByLabel("Amount (CAD)").fill("12.345");
  await page.getByRole("button", { name: "Record donation" }).click();
  await expect(page.getByText("Enter an amount like 25 or 25.50.")).toBeVisible();
  await expect(page.getByLabel("Amount (CAD)")).toHaveValue("12.345");
  await expect(page.getByLabel("Amount (CAD)")).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("Amount (CAD)").fill("1,250.50");
  await page.getByLabel("Campaign").fill("Winter appeal");
  await page.getByRole("button", { name: "Record donation" }).click();
  await expect(page.getByText("Donation recorded.")).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: "$1,250.50" })).toBeVisible();

  await page.getByLabel("Note", { exact: true }).fill("Met at the open house.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Note added.")).toBeVisible();
  await expect(page.getByText("Met at the open house.")).toBeVisible();

  await page.getByLabel("Volunteer").check();
  await page.getByLabel("New tag").fill(`Event ${id}`);
  await page.getByRole("button", { name: "Save tags" }).click();
  await expect(page.getByText("Tags saved.")).toBeVisible();

  // The new contact shows up in search with the right total.
  await page.goto(`/contacts?q=${lastName}`);
  const row = page.getByRole("row", { name: new RegExp(lastName) });
  await expect(row).toContainText("$1,250.50");
  await expect(row).toContainText("Volunteer");
});

test("duplicate emails show a field error instead of failing", async ({ page }) => {
  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill("Copy");
  await page.getByLabel("Last name").fill("Cat");
  await page.getByLabel("Email").fill("admin-dup-check@example.org");
  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(page).toHaveURL(/\/contacts\/[a-z0-9]+$/);

  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill("Copy");
  await page.getByLabel("Last name").fill("Cat");
  await page.getByLabel("Email").fill("admin-dup-check@example.org");
  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(page.getByText("Another contact already uses this email.")).toBeVisible();
});

test("search and tag filters narrow the list", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByLabel("Tag").selectOption("Board");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/tag=Board/);
  await expect(page.getByText(/tagged Board/)).toBeVisible();
  const rows = page.getByRole("table").getByRole("row");
  const count = await rows.count();
  expect(count).toBeGreaterThan(1);
  for (let i = 1; i < count; i++) {
    await expect(rows.nth(i)).toContainText("Board");
  }
});

test("archiving hides a contact from the default list", async ({ page }) => {
  const id = uniqueId();
  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill("Archie");
  await page.getByLabel("Last name").fill(`Ved${id}`);
  await page.getByRole("button", { name: "Add contact" }).click();
  await page.getByRole("button", { name: "Archive contact" }).click();
  await expect(page.getByText(/Archived on/)).toBeVisible();

  await page.goto(`/contacts?q=Ved${id}`);
  await expect(page.getByText("No contacts match these filters.")).toBeVisible();
  await page.goto(`/contacts?q=Ved${id}&archived=1`);
  await expect(page.getByRole("row", { name: new RegExp(`Ved${id}`) })).toContainText("(archived)");
});

test("an existing contact shows its giving timeline", async ({ page }) => {
  await openFirstContact(page, "okafor");
  await expect(page.getByRole("heading", { name: "Giving and notes" })).toBeVisible();
  await expect(page.getByText(/Gift on/).first()).toBeVisible();
});
