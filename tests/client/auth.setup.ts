import { test as setup, expect } from "@playwright/test";
import testData from "../../config/testData";
import { authState } from "../../config/authState";
import { LoginPage, DashboardPage } from "../../pages/client";

/**
 * Setup project `setup-client`: log in to the client shop through the UI ONCE per
 * run and save the session (the shop keeps its login token in localStorage, which
 * storageState captures). The `client` project depends on this one, so its tests
 * start already signed in instead of each logging in through a serial chain.
 */
setup("authenticate to the client shop", async ({ page }) => {
  const { email, password } = testData.client.credentials;
  await new LoginPage(page).login(email, password);
  // Logged in once the product list renders (its API call needs the token).
  await expect(new DashboardPage(page).firstProductTitle()).toBeVisible({ timeout: 30_000 });
  await page.context().storageState({ path: authState.client });
});
