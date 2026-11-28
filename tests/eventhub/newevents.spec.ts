import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";
import { buildCustomer } from "../../test-data/factories";

// The booking flow through the UI. The event is seeded through the API
// (seedEvent): this test is about booking, and creating an event through the
// admin form is already covered by events.spec.ts.
test("End to End Event Booking Flow", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  page,
  seedEvent,
  eventsPage,
  bookingPage,
  myBookingsPage,
}) => {
  test.setTimeout(60000);

  const event = await seedEvent();
  const eventTitle = event.title;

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
