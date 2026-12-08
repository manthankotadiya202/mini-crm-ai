import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN_STATE, expectActiveElement, openFirstContact } from "./helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s) - ${v.help}`);
  expect(summary).toEqual([]);
}

test("login page has no WCAG violations", async ({ page }) => {
  await page.goto("/login");
  await expectNoViolations(page);
});

test.describe("signed in", () => {
  test.use({ storageState: ADMIN_STATE });

  for (const path of ["/dashboard", "/contacts", "/contacts/new"]) {
    test(`${path} has no WCAG violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoViolations(page);
    });
  }

  test("contact page has no WCAG violations, including form errors", async ({ page }) => {
    await openFirstContact(page);
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Record donation" }).click();
    await expect(page.getByText("Enter an amount like 25 or 25.50.")).toBeVisible();
    await expectNoViolations(page);
  });

  test("skip link moves focus to the main content", async ({ page }) => {
    await page.goto("/dashboard");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expectActiveElement(skip);
    await page.keyboard.press("Enter");
    await expectActiveElement(page.locator("main#main"));
  });

  test("the contact form can be completed with the keyboard only", async ({ page }) => {
    await page.goto("/contacts/new");
    // Wait for the page to finish loading so focus isn't moved by late navigation work.
    await page.waitForLoadState("networkidle");
    await page.getByLabel("First name").click();
    await page.keyboard.type("Kay");
    await page.keyboard.press("Tab");
    await page.keyboard.type(`Board${Date.now()}`);
    // Email, phone, organization, city, then the submit button.
    for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
    await expectActiveElement(page.getByRole("button", { name: "Add contact" }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/contacts\/[a-z0-9]+$/);
  });
});
