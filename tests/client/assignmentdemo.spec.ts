import { test, expect } from "../../fixtures";
import testData from "../../config/testData";
import { TAG } from "../../config/tags";

// These tests are about logging in, so start signed out (the client project
// otherwise reuses the setup-client session).
test.use({ storageState: { cookies: [], origins: [] } });

const client = testData.client;

test("Verify invalid login", { tag: [TAG.smoke, TAG.ui] }, async ({ clientLoginPage }) => {
  await clientLoginPage.login(client.invalid.email, client.invalid.password);

  await expect(clientLoginPage.toastMessage).toContainText(client.invalid.errorMessage);
});

// Login only: it stops at the store. It used to also add to the cart, but the
// account's cart is shared with purchase.spec.ts, whose checkout buys (and so
// empties) everything in it — when the two ran at the same time, this test found
// an empty cart. Adding to and checking out the cart is covered end to end by
// purchase.spec.ts.
test("Verify valid login and verify first product", { tag: [TAG.regression, TAG.ui] }, async ({
  page,
  clientLoginPage,
  dashboardPage,
}) => {
  await clientLoginPage.login(client.credentials.email, client.credentials.password);

  await expect(page).toHaveURL(/dashboard/);
  await expect(dashboardPage.firstProductTitle()).toHaveText(client.productName);
});
