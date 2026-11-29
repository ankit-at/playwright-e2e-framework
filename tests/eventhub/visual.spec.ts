import path from "node:path";
import { test, expect } from "../../fixtures";
import { mockEventsApi } from "../../mocks/eventHubMocks";
import { TAG } from "../../config/tags";
import SIX_EVENTS_RESPONSE from "../../test-data/sixEvents.json";

// Visual regression on a page whose content is fully controlled: the events
// API is mocked with fixed data, so any pixel change is a UI change, not data.
//
// - Timezone and locale are pinned, because card dates are formatted with them.
// - The sticky site header is hidden while the screenshot is taken: it shows
//   the logged-in account's email, which must never end up in a baseline image.
// - Baselines live next to this file (visual.spec.ts-snapshots/) and are
//   rendered on GitHub's Linux runners by the workflow's visual-baselines job;
//   comparisons only run on GitHub Actions (see ignoreSnapshots in the config).
const HIDE_HEADER = path.resolve(__dirname, "../../test-data/visual-hide-header.css");

test.describe("EventHub visual regression (mocked data)", { tag: [TAG.regression, TAG.ui, TAG.mock, TAG.visual] }, () => {
  test.use({ timezoneId: "UTC", locale: "en-US" });

  test.beforeEach(async ({ page, eventsPage }) => {
    await mockEventsApi(page, SIX_EVENTS_RESPONSE);
    await eventsPage.open();
    await expect(eventsPage.eventCards).toHaveCount(6);
  });

  test("event card grid matches the baseline", async ({ eventsPage }) => {
    await expect(eventsPage.eventGrid).toHaveScreenshot("events-grid.png", { stylePath: HIDE_HEADER });
  });

  test("sandbox banner matches the baseline", async ({ eventsPage }) => {
    await expect(eventsPage.sandboxBanner).toHaveScreenshot("sandbox-banner.png", { stylePath: HIDE_HEADER });
  });
});
