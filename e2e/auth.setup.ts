import { test as setup } from "@playwright/test";
import { ADMIN, ADMIN_STATE, signIn, VIEWER, VIEWER_STATE } from "./helpers";

setup("sign in as admin", async ({ page }) => {
  await signIn(page, ADMIN);
  await page.context().storageState({ path: ADMIN_STATE });
});

setup("sign in as viewer", async ({ page }) => {
  await signIn(page, VIEWER);
  await page.context().storageState({ path: VIEWER_STATE });
});
