import { test, expect } from "../../fixtures";
import { TAG } from "../../config/tags";
import { buildEvent, buildCustomer } from "../../test-data/factories";

// Login happens once per run in the setup-eventhub project (tests/eventhub/auth.setup.ts),
// so this test starts already signed in. All UI interaction goes through page
// objects; the spec is arrange + assertions only.
//
// Each phase is a test.step, so the report, trace and a failure message all say
// which phase broke. The values a reader needs to debug a failure (event title,
// seats, booking ref) are attached to the report as booking.json, not printed.
test("create event via UI, book it, and verify seat reduction", { tag: [TAG.regression, TAG.ui, TAG.e2e] }, async ({
  page,
  adminEventsPage,
  eventsPage,
  bookingPage,
  myBookingsPage,
}, testInfo) => {
  // create + book + multi-page verification against a live, slow site
  test.setTimeout(120000);

  const event = buildEvent();
  const eventTitle = event.title;
  const facts: Record<string, string | number> = { eventTitle };

  try {
    // Static demo events are unbookable, so the test creates its own.
    await test.step("create a bookable event in the admin form", async () => {
      await adminEventsPage.createEvent(event);
      await expect(adminEventsPage.successToast).toBeVisible();
    });

    const seatsBeforeBooking = await test.step("find the new event and note its seats", async () => {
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
      expect(ref.charAt(0)).toBe(eventTitle.trim().charAt(0).toUpperCase());
      return ref;
    });

    await test.step("booking appears in My Bookings", async () => {
      await bookingPage.viewMyBookings();
      await expect(page).toHaveURL(myBookingsPage.url);
      await expect(myBookingsPage.bookingCards.first()).toBeVisible();

      const matchingCard = myBookingsPage.cardByRef(bookingRef);
      await expect(matchingCard).toBeVisible();
      await expect(matchingCard).toContainText(eventTitle);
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
    // Attached on pass and on failure: on a failure it shows how far the test got.
    await testInfo.attach("booking.json", {
      body: JSON.stringify(facts, null, 2),
      contentType: "application/json",
    });
  }
});
