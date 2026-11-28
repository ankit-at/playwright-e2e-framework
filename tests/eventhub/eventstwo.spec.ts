import type { Page } from "@playwright/test";
import { test, expect } from "../../fixtures";
import type { AdminEventsPage, EventsPage, BookingPage, MyBookingsPage } from "../../pages/eventhub";
import { TAG } from "../../config/tags";
import { buildEvent, buildCustomer } from "../../test-data/factories";

/**
 * Arrange: create a fresh event and book `tickets` of it, landing on the
 * confirmation. Static demo events are unbookable, so each test seeds its own
 * event — same pattern as events/newevents specs.
 */
async function bookFreshEvent(
  {
    adminEventsPage,
    eventsPage,
    bookingPage,
  }: { adminEventsPage: AdminEventsPage; eventsPage: EventsPage; bookingPage: BookingPage },
  tickets: number,
): Promise<void> {
  // Enough seats for the largest booking a test makes (group = 3 tickets).
  const event = buildEvent({ seats: 50 });
  const eventTitle = event.title;
  await adminEventsPage.createEvent(event);

  await eventsPage.open();
  const card = eventsPage.cardByTitle(eventTitle);
  await eventsPage.bookNow(card);

  await bookingPage.waitUntilReady();
  await bookingPage.addTickets(tickets - 1); // 1 ticket = 0 extra clicks
  await bookingPage.fillCustomerDetails(buildCustomer());
  await bookingPage.confirm();
  await bookingPage.confirmationHeading
    .waitFor({ state: "visible", timeout: 15000 })
    .catch(() => {});
}

/**
 * Open the just-booked booking's detail view and assert the booking reference's
 * first character matches the event title's first character.
 */
async function openDetailsAndValidateRef(
  bookingPage: BookingPage,
  myBookingsPage: MyBookingsPage,
  page: Page,
): Promise<void> {
  await bookingPage.viewMyBookings();
  await expect(page).toHaveURL(myBookingsPage.url);
  await expect(myBookingsPage.bookingCards.first()).toBeVisible();

  await myBookingsPage.openFirstDetails();
  await expect(myBookingsPage.bookingInformation).toBeVisible();

  const bookingRef = (await myBookingsPage.detailBookingRef.innerText()).trim();
  const eventTitle = (await myBookingsPage.detailEventTitle.innerText()).trim();
  console.log(`Booking Ref: ${bookingRef}, Event Title: ${eventTitle}`);
  expect(bookingRef.charAt(0)).toBe(eventTitle.charAt(0));
}

test("Check Eligibility for Refund when non-group ticket is booked", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  page,
  adminEventsPage,
  eventsPage,
  bookingPage,
  myBookingsPage,
}) => {
  test.setTimeout(120000);

  await bookFreshEvent({ adminEventsPage, eventsPage, bookingPage }, 1);
  await openDetailsAndValidateRef(bookingPage, myBookingsPage, page);

  await myBookingsPage.checkRefundEligibility();
  await expect(myBookingsPage.refundSpinner).toBeVisible();
  await expect(myBookingsPage.refundSpinner).not.toBeVisible({ timeout: 6000 });
  await expect(myBookingsPage.refundResult).toBeVisible();
  await expect(myBookingsPage.refundResult).toContainText("Eligible for refund");
  await expect(myBookingsPage.refundResult).toContainText(
    "Single-ticket bookings qualify for a full refund",
  );
});

test("Check Eligibility for Refund when group ticket is booked", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  page,
  adminEventsPage,
  eventsPage,
  bookingPage,
  myBookingsPage,
}) => {
  test.setTimeout(120000);

  await bookFreshEvent({ adminEventsPage, eventsPage, bookingPage }, 3);
  await openDetailsAndValidateRef(bookingPage, myBookingsPage, page);

  await myBookingsPage.checkRefundEligibility();
  await expect(myBookingsPage.refundSpinner).toBeVisible();
  await expect(myBookingsPage.refundSpinner).not.toBeVisible({ timeout: 6000 });
  await expect(myBookingsPage.refundResult).toBeVisible();
  await expect(myBookingsPage.refundResult).toContainText("Not eligible for refund");
  await expect(myBookingsPage.refundResult).toContainText(
    "Group bookings (3 tickets) are non-refundable",
  );
});
