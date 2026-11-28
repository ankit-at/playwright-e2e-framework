import { EventHubPage } from "./eventhub.page";

export type EventDetails = {
  title: string;
  description: string;
  city: string;
  venue: string;
  /** `datetime-local` value, e.g. "2027-03-01T10:00" */
  dateTime: string;
  price: string | number;
  seats: string | number;
};

/**
 * AdminEventsPage — the admin "create event" form (`/admin/events`).
 */
export class AdminEventsPage extends EventHubPage {
  readonly titleInput = this.page.locator("#event-title-input");
  readonly descriptionInput = this.page.locator("#admin-event-form textarea");
  readonly cityInput = this.page.getByLabel("City");
  readonly venueInput = this.page.getByLabel("Venue");
  readonly dateTimeInput = this.page.getByLabel("Event Date & Time");
  readonly priceInput = this.page.getByLabel("Price ($)");
  readonly totalSeatsInput = this.page.getByLabel("Total Seats");
  readonly addEventButton = this.page.locator("#add-event-btn");
  readonly successToast = this.page.getByText("Event created!");

  async open(): Promise<void> {
    await this.actions.goto("/admin/events");
  }

  /** Fill and submit the create-event form. Build `event` with buildEvent(). */
  async createEvent({ title, description, city, venue, dateTime, price, seats }: EventDetails): Promise<void> {
    await this.open();
    await this.actions.fill(this.titleInput, title);
    await this.actions.fill(this.descriptionInput, description);
    await this.actions.fill(this.cityInput, city);
    await this.actions.fill(this.venueInput, venue);
    await this.actions.fill(this.dateTimeInput, dateTime);
    await this.actions.fill(this.priceInput, String(price));
    await this.actions.fill(this.totalSeatsInput, String(seats));
    await this.actions.click(this.addEventButton);
    await this.actions.waitFor(this.successToast);
  }
}
