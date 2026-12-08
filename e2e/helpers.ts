import { expect, type Locator, type Page } from "@playwright/test";

export const ADMIN = {
  email: "admin@example.com",
  password: process.env.SEED_ADMIN_PASSWORD || "demo-password",
};
export const VIEWER = {
  email: "viewer@example.com",
  password: process.env.SEED_VIEWER_PASSWORD || "demo-password",
};

export const ADMIN_STATE = "e2e/.auth/admin.json";
export const VIEWER_STATE = "e2e/.auth/viewer.json";

export async function signIn(page: Page, user: { email: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

/** Unique suffix so tests can run repeatedly against the same database. */
export function uniqueId() {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
}

/** Opens the first contact in the list (optionally filtered by a search query). */
export async function openFirstContact(page: Page, query?: string) {
  await page.goto(query ? `/contacts?q=${encodeURIComponent(query)}` : "/contacts");
  await page.getByRole("table").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/contacts\/[a-z0-9]+$/);
}

/**
 * Checks that the element is the document's active element.
 * Unlike `toBeFocused`, this doesn't also require the browser window itself to have focus,
 * which isn't always true in headless runs.
 */
export async function expectActiveElement(locator: Locator) {
  await expect
    .poll(() => locator.evaluate((element) => element === document.activeElement))
    .toBe(true);
}
