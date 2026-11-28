import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";
import { buildEvent, buildCustomer } from "../../test-data/factories";

// Login happens once per run in the setup-eventhub project (tests/eventhub/auth.setup.ts),
// so this test starts already signed in. All UI interaction goes through page
// objects; the spec is arrange + assertions only.
test("create event via UI, book it, and verify seat reduction", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  page,
  adminEventsPage,
  eventsPage,
  bookingPage,
  myBookingsPage,
}) => {
  // create + book + multi-page verification against a live, slow site
  test.setTimeout(120000);

  // ── Create a bookable event (static demo events are unbookable) ───────────
  const event = buildEvent();
  const eventTitle = event.title;
  await adminEventsPage.createEvent(event);
  await expect(adminEventsPage.successToast).toBeVisible();
  console.log(`Created event: "${eventTitle}"`);

  // ── Find the new card and capture seats before booking ───────────────────
  await eventsPage.open();
  const card = eventsPage.cardByTitle(eventTitle);
  await expect(card).toBeVisible({ timeout: 5000 });

  const seatsBeforeBooking = await eventsPage.seatsFor(card);
  console.log(`Seats before booking: ${seatsBeforeBooking}`);

  await eventsPage.bookNow(card);

  // ── Fill the booking form ────────────────────────────────────────────────
  await bookingPage.waitUntilReady();
  await expect(bookingPage.ticketCount).toHaveText("1");
  await bookingPage.fillCustomerDetails(buildCustomer());
  await bookingPage.confirm();

  // ── Verify booking confirmation ──────────────────────────────────────────
  await expect(bookingPage.bookingRef).toBeVisible();
  const bookingRef = await bookingPage.getBookingRef();
  expect(bookingRef.charAt(0)).toBe(eventTitle.trim().charAt(0).toUpperCase());
  console.log(`Booking confirmed. Ref: ${bookingRef}`);

  // ── Booking appears in My Bookings ───────────────────────────────────────
  await bookingPage.viewMyBookings();
  await expect(page).toHaveURL(myBookingsPage.url);
  await expect(myBookingsPage.bookingCards.first()).toBeVisible();

  const matchingCard = myBookingsPage.cardByRef(bookingRef);
  await expect(matchingCard).toBeVisible();
  await expect(matchingCard).toContainText(eventTitle);
  console.log(`Booking card found in My Bookings for ref: ${bookingRef}`);

  // ── Seat count dropped by exactly one ────────────────────────────────────
  await eventsPage.open();
  const updatedCard = eventsPage.cardByTitle(eventTitle);
  await expect(updatedCard).toBeVisible();

  const seatsAfterBooking = await eventsPage.seatsFor(updatedCard);
  console.log(`Seats after booking: ${seatsAfterBooking}`);
  expect(seatsAfterBooking).toBe(seatsBeforeBooking - 1);
});
