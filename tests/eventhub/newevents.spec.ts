import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";
import { buildEvent, buildCustomer } from "../../test-data/factories";

// Same end-to-end flow as events.spec.ts, kept as a separate scenario. Login is
// handled once per worker by the authenticated fixture; the spec only arranges
// (via page objects) and asserts.
test("End to End Event Booking Flow", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  page,
  adminEventsPage,
  eventsPage,
  bookingPage,
  myBookingsPage,
}) => {
  test.setTimeout(120000);

  const event = buildEvent();
  const eventTitle = event.title;
  await adminEventsPage.createEvent(event);
  await expect(adminEventsPage.successToast).toBeVisible();

  await eventsPage.open();
  const matchedCard = eventsPage.cardByTitle(eventTitle);
  await expect(matchedCard).toBeVisible({ timeout: 5000 });

  const seatForBooking = await eventsPage.seatsFor(matchedCard);
  console.log(`Seats before booking: ${seatForBooking}`);

  await eventsPage.bookNow(matchedCard);

  await bookingPage.waitUntilReady();
  await expect(bookingPage.ticketCount).toHaveText("1");

  await bookingPage.fillCustomerDetails(buildCustomer());
  await bookingPage.confirm();

  await expect(bookingPage.bookingRef).toBeVisible();
  const bookingRef = await bookingPage.getBookingRef();

  await bookingPage.viewMyBookings();
  await expect(page).toHaveURL(myBookingsPage.url);
  await expect(myBookingsPage.bookingCards.first()).toBeVisible();

  const matchedBookingCard = myBookingsPage.cardByRef(bookingRef);
  await expect(matchedBookingCard).toBeVisible();
  await expect(matchedBookingCard).toContainText(eventTitle);

  await eventsPage.open();
  const updatedCard = eventsPage.cardByTitle(eventTitle);
  await expect(updatedCard).toBeVisible();

  const seatAfterBooking = await eventsPage.seatsFor(updatedCard);
  console.log(`Seats after booking: ${seatAfterBooking}`);
  expect(seatAfterBooking).toBe(seatForBooking - 1);
});
