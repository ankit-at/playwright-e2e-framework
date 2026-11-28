import { test as setup } from "@playwright/test";
import testData from "../../config/testData";
import { authState } from "../../config/authState";
import { EventHubApi } from "../../api/eventHubApi";
import { LoginPage } from "../../pages/eventhub";

/**
 * Setup project `setup-eventhub`: log in to EventHub ONCE per run and save the
 * session. The `eventhub` project depends on this one and starts every test from
 * the saved storageState, so no test pays for (or flakes on) a UI login.
 * Pattern: https://playwright.dev/docs/auth#basic-shared-account-in-all-tests
 */
setup("authenticate to EventHub", async ({ page, request }) => {
  const { email, password } = testData.eventhub.credentials;

  // EventHub keeps its own user store (separate from the /client app), and the
  // sandbox can lose accounts. Register-or-login via the API first so the UI
  // login below never targets a missing account, and so bad credentials fail
  // fast with a clear error instead of a 30s wait for the post-login page.
  await new EventHubApi(request).ensureAccount({ email, password });

  await new LoginPage(page).login(email, password);
  await page.context().storageState({ path: authState.eventhub });
});
