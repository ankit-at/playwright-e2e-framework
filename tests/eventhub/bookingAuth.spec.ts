import { test, expect } from "@playwright/test";
import testData from "../../config/testData";
import { EventHubApi } from "../../api/eventHubApi";
import { expectJson } from "../../api/http";
import { EventHubAuth } from "../../api/schemas";
import { buildEvent } from "../../test-data/factories";
import { LoginPage, BookingDetailsPage } from "../../pages/eventhub";
import { TAG } from "../../config/tags";

const users = testData.eventhub.personas;

test.describe("Booking authorization — cross-user access is denied (IDOR)", { tag: [TAG.smoke, TAG.security, TAG.api, TAG.ui] }, () => {
  // This test logs in as its own personas, so opt out of the project's shared
  // EventHub session (otherwise the page would start as the default account).
  test.use({ storageState: { cookies: [], origins: [] } });

  // Both persona accounts are seeded once per run by the setup-eventhub project.

  test("Gmail user cannot view a booking made by the Yahoo user", async ({ page, request }) => {
    const api = new EventHubApi(request);

    // Step 1 — Login as Yahoo user
    const loginRes = await api.login(users.yahoo);
    expect(loginRes.status()).toBe(200);

    const { token } = await expectJson(loginRes, EventHubAuth, "POST /auth/login");

    // Step 2 — As Yahoo, create an event and book it (via the API). Yahoo books
    // its OWN fresh event, so the booking always succeeds — no need to loop over
    // the demo events hoping one is bookable.
    const event = await api.createEvent(token, buildEvent());
    try {
      const booking = await api.bookEvent(token, event.id, users.yahoo, 1);

      // Step 3 — Login as Gmail user (via the UI)
      await new LoginPage(page).login(users.gmail.email, users.gmail.password);

      // Step 4 — Attempt IDOR access to Yahoo's booking
      const bookingDetails = new BookingDetailsPage(page);
      await bookingDetails.open(booking.id);

      // Step 5 — Verify authorization protection
      await expect(bookingDetails.accessDeniedHeading).toBeVisible();
      await expect(bookingDetails.accessDeniedMessage).toBeVisible();
    } finally {
      // Deleting the event also deletes the booking, freeing Yahoo's sandbox slots.
      await api.deleteEvent(token, event.id);
    }
  });
});
