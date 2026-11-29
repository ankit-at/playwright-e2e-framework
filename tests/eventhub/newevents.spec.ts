import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";
import { buildCustomer } from "../../test-data/factories";

// The booking flow through the UI. The event is seeded through the API
// (seedEvent): this test is about booking, and creating an event through the
// admin form is already covered by events.spec.ts.
//
// Phases are test.steps; the debugging values go into the report as booking.json.
test("End to End Event Booking Flow", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  page,
  seedEvent,
  eventsPage,
  bookingPage,
  myBookingsPage,
}, testInfo) => {
  test.setTimeout(60000);

  const event = await seedEvent();
  const eventTitle = event.title;
  const facts: Record<string, string | number> = { eventTitle };

  try {
    const seatsBeforeBooking = await test.step("find the seeded event and note its seats", async () => {
      await eventsPage.open();
      const card = eventsPage.cardByTitle(eventTitle);
      await expect(card).toBeVisible({ timeout: 5000 });
      const seats = await eventsPage.seatsFor(card);
      facts.seatsBeforeBooking = seats;
      await eventsPage.bookNow(card);
      return seats;
    });

    const bookingRef = await test.step("book one ticket", async () => {
      await bookingPage.waitUntilReady();
      await expect(bookingPage.ticketCount).toHaveText("1");
      await bookingPage.fillCustomerDetails(buildCustomer());
      await bookingPage.confirm();

      await expect(bookingPage.bookingRef).toBeVisible();
      const ref = await bookingPage.getBookingRef();
      facts.bookingRef = ref;
      return ref;
    });

    await test.step("booking appears in My Bookings", async () => {
      await bookingPage.viewMyBookings();
      await expect(page).toHaveURL(myBookingsPage.url);
      await expect(myBookingsPage.bookingCards.first()).toBeVisible();

      const card = myBookingsPage.cardByRef(bookingRef);
      await expect(card).toBeVisible();
      await expect(card).toContainText(eventTitle);
    });

    await test.step("seat count dropped by exactly one", async () => {
      await eventsPage.open();
      const updatedCard = eventsPage.cardByTitle(eventTitle);
      await expect(updatedCard).toBeVisible();

      const seatsAfterBooking = await eventsPage.seatsFor(updatedCard);
      facts.seatsAfterBooking = seatsAfterBooking;
      expect(seatsAfterBooking).toBe(seatsBeforeBooking - 1);
    });
  } finally {
    await testInfo.attach("booking.json", {
      body: JSON.stringify(facts, null, 2),
      contentType: "application/json",
    });
  }
});
