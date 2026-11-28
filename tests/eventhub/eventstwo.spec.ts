import { test, expect } from "../../fixtures";
import type { MyBookingsPage, BookingDetailsPage } from "../../pages/eventhub";
import { TAG } from "../../config/tags";

// Seed through the API, verify in the UI: these tests are about the refund-
// eligibility check, so the event AND the booking are created via the API
// (seedEvent / seedBooking, ~1s) and the test goes straight to the booking's
// detail page. Creating and booking through the UI is covered by events.spec.ts
// and newevents.spec.ts.

/** Open a booking's detail page and check its reference matches the event title. */
async function openBookingDetails(
  bookingDetailsPage: BookingDetailsPage,
  myBookingsPage: MyBookingsPage,
  booking: { id: string | number; bookingRef: string },
  eventTitle: string,
): Promise<void> {
  await bookingDetailsPage.open(booking.id);
  await expect(myBookingsPage.bookingInformation).toBeVisible();
  await expect(myBookingsPage.detailEventTitle).toHaveText(eventTitle);
  await expect(myBookingsPage.detailBookingRef).toHaveText(booking.bookingRef);
  // Business rule: a booking reference starts with the event title's first letter.
  expect(booking.bookingRef.charAt(0)).toBe(eventTitle.charAt(0));
}

test("Check Eligibility for Refund when non-group ticket is booked", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  seedEvent,
  seedBooking,
  bookingDetailsPage,
  myBookingsPage,
}) => {
  const event = await seedEvent();
  const booking = await seedBooking(event.id, 1);
  await openBookingDetails(bookingDetailsPage, myBookingsPage, booking, event.title);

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
  seedEvent,
  seedBooking,
  bookingDetailsPage,
  myBookingsPage,
}) => {
  const event = await seedEvent();
  const booking = await seedBooking(event.id, 3);
  await openBookingDetails(bookingDetailsPage, myBookingsPage, booking, event.title);

  await myBookingsPage.checkRefundEligibility();
  await expect(myBookingsPage.refundSpinner).toBeVisible();
  await expect(myBookingsPage.refundSpinner).not.toBeVisible({ timeout: 6000 });
  await expect(myBookingsPage.refundResult).toBeVisible();
  await expect(myBookingsPage.refundResult).toContainText("Not eligible for refund");
  await expect(myBookingsPage.refundResult).toContainText(
    "Group bookings (3 tickets) are non-refundable",
  );
});
