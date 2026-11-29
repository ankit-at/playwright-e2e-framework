import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";

// Accessibility regression checks (WCAG 2.1 A/AA, serious + critical) against the
// recorded baseline in test-data/a11y-baseline.json — see fixtures/a11y.fixtures.ts.
test.describe("EventHub accessibility", { tag: [TAG.regression, TAG.ui, TAG.a11y] }, () => {
  test.describe("signed out", () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test("login page has no new a11y violations", async ({ eventHubLoginPage, expectNoNewA11yViolations }) => {
      await eventHubLoginPage.open();
      await expect(eventHubLoginPage.loginButton).toBeVisible();
      await expectNoNewA11yViolations("eventhub-login");
    });
  });

  test("events page has no new a11y violations", async ({ eventsPage, expectNoNewA11yViolations }) => {
    await eventsPage.open();
    await expect(eventsPage.eventCards.first()).toBeVisible();
    await expectNoNewA11yViolations("eventhub-events");
  });
});
