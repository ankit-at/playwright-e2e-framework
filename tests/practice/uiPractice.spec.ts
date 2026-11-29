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
    for (const table of [0, 1]) {
      const rows = await practice.readTable(table);
      expect(rows.length, `table ${table} has data rows`).toBeGreaterThan(0);
      // Every row is keyed by the table's (non-empty) header texts.
      const headers = Object.keys(rows[0]);
      expect(headers.length).toBeGreaterThan(1);
      expect(headers.every((h) => h.length > 0)).toBe(true);
    }
  });

  test("broken-link sweep", async ({ page }) => {
    test.setTimeout(90_000); // probes every link on the page over HTTP
    const result = await findBrokenLinks(page, "a");
    // The page has one deliberately broken link (…/brokenlink → 404). Finding it
    // proves the sweeper works; the full results go into the report.
    await test.info().attach("link-sweep.json", {
      body: JSON.stringify(result, null, 2),
      contentType: "application/json",
    });
    expect(result.brokenLinks.map((l) => l.href)).toContainEqual(expect.stringMatching(/\/brokenlink$/));
  });
});
