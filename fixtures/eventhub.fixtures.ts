//
// EventHub test fixtures, merged into the shared `test` in fixtures/index.ts.
//
// Lazily injects the EventHub page objects and the EventHubApi service client.
// Tests start already logged in: the `eventhub` project reuses the session the
// `setup-eventhub` project saved (tests/eventhub/auth.setup.ts).
//
import { test as base } from "@playwright/test";
import { EventHubApi } from "../api/eventHubApi";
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
};

export const eventHubTest = base.extend<EventHubFixtures>({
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
});

