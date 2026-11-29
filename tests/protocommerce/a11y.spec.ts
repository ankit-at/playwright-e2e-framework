import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";

// Accessibility regression check (WCAG 2.1 A/AA, serious + critical) against the
// recorded baseline in test-data/a11y-baseline.json — see fixtures/a11y.fixtures.ts.
test("ProtoCommerce login page has no new a11y violations", { tag: [TAG.regression, TAG.ui, TAG.a11y] }, async ({
  protoLoginPage,
  expectNoNewA11yViolations,
}) => {
  await protoLoginPage.open();
  await expect(protoLoginPage.usernameInput).toBeVisible();
  await expectNoNewA11yViolations("protocommerce-login");
});
