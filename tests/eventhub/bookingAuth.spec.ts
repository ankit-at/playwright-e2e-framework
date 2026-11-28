import { test, expect } from "@playwright/test";
import testData from "../../config/testData";
import { EventHubApi } from "../../api/eventHubApi";
import { expectJson } from "../../api/http";
import { EventHubAuth, EventHubEventList, EventHubBookingCreated } from "../../api/schemas";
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

    // Step 2 — Get events
    const eventsRes = await api.getEvents(token);
    expect(eventsRes.status()).toBe(200);

    const { data: events } = await expectJson(eventsRes, EventHubEventList, "GET /events");
    expect(events.length).toBeGreaterThan(0);

    let yahooBookingId: string | number | undefined;

    // Step 3 — Try booking events until one succeeds
    for (const event of events) {
      const bookingRes = await api.createBooking(token, {
        eventId: event.id,
        customerName: users.yahoo.name,
        customerEmail: users.yahoo.email,
        customerPhone: users.yahoo.phone,
        quantity: 1,
      });

      console.log(`Booking event ${event.id} (${event.title}) -> ${bookingRes.status()}`);
      // Do not log the raw booking response — it echoes customerEmail/customerPhone.

      if (bookingRes.ok()) {
        const booking = await expectJson(bookingRes, EventHubBookingCreated, "POST /bookings");
        yahooBookingId = booking.data.id;
        break;
      }
    }

    expect(yahooBookingId, "Unable to create a booking for any available event").toBeTruthy();

    try {
      // Step 4 — Login as Gmail user (via the UI)
      await new LoginPage(page).login(users.gmail.email, users.gmail.password);

      // Step 5 — Attempt IDOR access
      const bookingDetails = new BookingDetailsPage(page);
      await bookingDetails.open(yahooBookingId!);

      // Step 6 — Verify authorization protection
      await expect(bookingDetails.accessDeniedHeading).toBeVisible();
      await expect(bookingDetails.accessDeniedMessage).toBeVisible();
    } finally {
      // Free the Yahoo account's booking slot (the sandbox keeps at most 9).
      const cleanup = await api.deleteBooking(token, yahooBookingId!);
      if (!cleanup.ok()) console.warn(`[cleanup] booking not deleted (HTTP ${cleanup.status()})`);
    }
  });
});
