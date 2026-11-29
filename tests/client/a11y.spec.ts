import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";

// Accessibility regression check (WCAG 2.1 A/AA, serious + critical) against the
// recorded baseline in test-data/a11y-baseline.json — see fixtures/a11y.fixtures.ts.
test.describe("Client shop accessibility", { tag: [TAG.regression, TAG.ui, TAG.a11y] }, () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("login page has no new a11y violations", async ({ clientLoginPage, expectNoNewA11yViolations }) => {
    await clientLoginPage.open();
    await expect(clientLoginPage.loginButton).toBeVisible();
    await expectNoNewA11yViolations("client-login");
  });
});
