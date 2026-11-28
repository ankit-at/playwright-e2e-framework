import { test, expect } from "../../fixtures";
import { findBrokenLinks } from "../../utils/links";
import { TAG } from "../../config/tags";

// AutomationPractice widgets. Previously one 120s serial test titled "should have
// correct title" that did everything below in sequence; now each widget group is
// its own test, so a failure names what broke and the rest still run.
test.describe("AutomationPractice widgets", { tag: [TAG.regression, TAG.ui] }, () => {
  test.beforeEach(async ({ automationPracticePage }) => {
    await automationPracticePage.open();
  });

  test("radio, autocomplete, dropdown and checkboxes", async ({ automationPracticePage: practice }) => {
    const radio2 = practice.radioByValue("radio2");
    await radio2.check();
    await expect(radio2).toBeChecked();

    await practice.selectAutocomplete("ind", /^India$/);
    await expect(practice.autocompleteInput).toHaveValue("India");

    await practice.dropdown.selectOption("option3");
    await expect(practice.dropdown).toHaveValue("option3");

    for (const value of ["option2", "option3"]) {
      const checkbox = practice.checkboxByValue(value);
      await checkbox.check();
      await expect(checkbox).toBeChecked();
    }
  });

  test("new window and new tab open and navigate", async ({ automationPracticePage: practice }) => {
    // Assert on the URL (not the title): the destinations are third-party pages
    // whose <title> we don't control, so verify the tab opened and navigated.
    const windowUrl = await practice.openInNewTabAndGetUrl(practice.openWindowButton);
    expect(windowUrl).toMatch(/^https?:\/\//);

    const tabUrl = await practice.openInNewTabAndGetUrl(practice.openTabButton);
    expect(tabUrl).toMatch(/^https?:\/\//);
  });

  test("web tables can be read", async ({ automationPracticePage: practice }) => {
    console.table(await practice.readTable(0));
    console.table(await practice.readTable(1));
  });

  test("broken-link sweep", async ({ page }) => {
    test.setTimeout(90_000); // probes every link on the page over HTTP
    const result = await findBrokenLinks(page, "a");
    console.log("Broken Links:", result.brokenLinks);
    console.log("Empty Links:", result.emptyLinks);
  });
});
