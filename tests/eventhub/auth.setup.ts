import { test as setup } from "@playwright/test";
import testData from "../../config/testData";
import { authState } from "../../config/authState";
import { LoginPage } from "../../pages/eventhub";

/**
 * Setup project `setup-eventhub`: log in to EventHub ONCE per run and save the
 * session. The `eventhub` project depends on this one and starts every test from
 * the saved storageState, so no test pays for (or flakes on) a UI login.
 * Pattern: https://playwright.dev/docs/auth#basic-shared-account-in-all-tests
 */
setup("authenticate to EventHub", async ({ page }) => {
  const { email, password } = testData.eventhub.credentials;
  await new LoginPage(page).login(email, password);
  await page.context().storageState({ path: authState.eventhub });
});
