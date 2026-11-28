//
// EventHub test fixtures, merged into the shared `test` in fixtures/index.ts.
//
// Lazily injects the EventHub page objects, the EventHubApi service client and
// API-seeding fixtures. Tests start already logged in: the `eventhub` project
// reuses the session the `setup-eventhub` project saved (tests/eventhub/auth.setup.ts).
//
// Seed through the API, verify in the UI: a test that is ABOUT booking or refunds
// gets its event (and booking) from seedEvent / seedBooking in ~1s via the API,
// instead of filling in the admin form through the browser first.
//
import { test as base } from "@playwright/test";
import { EventHubApi } from "../api/eventHubApi";
import type { EventHubCreatedEventT, EventHubBookingT } from "../api/schemas";
import testData from "../config/testData";
import { buildEvent, buildCustomer } from "../test-data/factories";
import type { EventDetails } from "../pages/eventhub/adminEvents.page";
import {
  LoginPage,
  AdminEventsPage,
  EventsPage,
  BookingPage,
  MyBookingsPage,
  BookingDetailsPage,
} from "../pages/eventhub";

type EventHubFixtures = {
  eventHubLoginPage: LoginPage;
  adminEventsPage: AdminEventsPage;
  eventsPage: EventsPage;
  bookingPage: BookingPage;
  myBookingsPage: MyBookingsPage;
  bookingDetailsPage: BookingDetailsPage;
  eventHubApi: EventHubApi;
  /** Create an event via the API as the logged-in account; deleted after the test. */
  seedEvent: (overrides?: Partial<EventDetails>) => Promise<EventHubCreatedEventT>;
  /** Book `quantity` tickets of an event via the API (removed with the event). */
  seedBooking: (eventId: string | number, quantity?: number) => Promise<EventHubBookingT>;
};

type EventHubWorkerFixtures = {
  /** API token of the default EventHub account — the same user the UI session is. */
  eventHubToken: string;
};

export const eventHubTest = base.extend<EventHubFixtures, EventHubWorkerFixtures>({
  // Page objects
  eventHubLoginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  adminEventsPage: async ({ page }, use) => {
    await use(new AdminEventsPage(page));
  },
  eventsPage: async ({ page }, use) => {
    await use(new EventsPage(page));
  },
  bookingPage: async ({ page }, use) => {
    await use(new BookingPage(page));
  },
  myBookingsPage: async ({ page }, use) => {
    await use(new MyBookingsPage(page));
  },
  bookingDetailsPage: async ({ page }, use) => {
    await use(new BookingDetailsPage(page));
  },

  // API service client
  eventHubApi: async ({ request }, use) => {
    await use(new EventHubApi(request));
  },

  // One API login per worker (the account is seeded by setup-eventhub).
  eventHubToken: [
    async ({ playwright }, use) => {
      const ctx = await playwright.request.newContext();
      const token = await new EventHubApi(ctx).ensureAccount(testData.eventhub.credentials);
      await ctx.dispose();
      await use(token);
    },
    { scope: "worker" },
  ],

  seedEvent: async ({ eventHubApi, eventHubToken }, use) => {
    const created: EventHubCreatedEventT[] = [];
    await use(async (overrides = {}) => {
      const event = await eventHubApi.createEvent(eventHubToken, buildEvent(overrides));
      created.push(event);
      return event;
    });
    // Delete right away to free the account's 6-event sandbox slots; the run's
    // teardown project is the safety net if this is skipped (e.g. a crash).
    for (const event of created) await eventHubApi.deleteEvent(eventHubToken, event.id);
  },

  seedBooking: async ({ eventHubApi, eventHubToken }, use) => {
    await use((eventId, quantity = 1) =>
      eventHubApi.bookEvent(eventHubToken, eventId, buildCustomer(), quantity),
    );
  },
});

