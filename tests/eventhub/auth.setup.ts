import { test as setup } from "@playwright/test";
import testData from "../../config/testData";
import { authState } from "../../config/authState";
import { EventHubApi } from "../../api/eventHubApi";
import { LoginPage } from "../../pages/eventhub";

/**
 * Setup project `setup-eventhub`, run once per test run before the `eventhub`
 * project:
 *  1. Seed every EventHub account the suite uses (register-or-login via the API).
 *  2. Log in through the UI as the default account and save the session; the
 *     `eventhub` project starts every test from that storageState.
 * Its teardown project (cleanup.teardown.ts) removes the data this run created.
 * Pattern: https://playwright.dev/docs/test-global-setup-teardown#option-1-project-dependencies
 */
setup("seed EventHub accounts", async ({ request }) => {
  // EventHub keeps its own user store (separate from the /client app), and the
  // sandbox can lose accounts. Register-or-login via the API first so later UI
  // logins never target a missing account, and so bad credentials fail fast with
  // a clear error instead of a 30s wait for the post-login page.
  const api = new EventHubApi(request);
  const { credentials, personas } = testData.eventhub;
  await api.ensureAccount(credentials);
  await api.ensureAccount(personas.yahoo);
  await api.ensureAccount(personas.gmail);
});

setup("authenticate to EventHub", async ({ page }) => {
  const { email, password } = testData.eventhub.credentials;
  await new LoginPage(page).login(email, password);
  await page.context().storageState({ path: authState.eventhub });
});
