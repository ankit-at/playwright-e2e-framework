//
// Test-data factories: build realistic, unique data per test instead of
// hard-coding it in specs or page objects.
//
//   const event = buildEvent();                   // all defaults
//   const event = buildEvent({ seats: 3 });       // override what the test cares about
//
// - Every record a test CREATES on a live system starts with runPrefix()
//   ("E2E-<run id>"), so the run's teardown can delete exactly its own data
//   without touching records of another run that is still in progress.
// - Uniqueness comes from a random id, not Date.now(), so parallel workers can't
//   collide by creating records in the same millisecond.
// - Set FAKER_SEED in .env (or as a CI variable) to reproduce the same
//   names/emails/etc. across runs (the unique id stays random, so seeded runs
//   still don't collide). It is read and validated in config/env.ts.
//
import { randomUUID } from "node:crypto";
import { faker } from "@faker-js/faker";
import { fakerSeed } from "../config/env";
import type { EventDetails } from "../pages/eventhub/adminEvents.page";
import type { CustomerDetails } from "../pages/eventhub/booking.page";
import type { CardDetails } from "../pages/client/payment.page";

if (fakerSeed !== undefined) faker.seed(fakerSeed);

/** Prefix on every record the suite creates on a live system. */
export const E2E_PREFIX = "E2E";

/**
 * "E2E-<run id>": identifies this test run's records. config/global-setup.ts sets
 * E2E_RUN_ID once per run and Playwright passes it to every worker; outside a
 * Playwright run (e.g. Artillery) it falls back to "local".
 */
export const runPrefix = (): string => `${E2E_PREFIX}-${process.env.E2E_RUN_ID ?? "local"}`;

/** A short random id that keeps created records unique across workers and runs. */
export const uniqueId = (): string => randomUUID().slice(0, 8);

/** `datetime-local` value (YYYY-MM-DDTHH:mm) for a date `days` from now, at 10:00. */
function futureDateTime(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`;
}

/** An EventHub event, always in the future and uniquely titled. */
export function buildEvent(overrides: Partial<EventDetails> = {}): Required<EventDetails> {
  return {
    title: `${runPrefix()} ${faker.commerce.productAdjective()} Summit ${uniqueId()}`,
    description: faker.lorem.sentence(),
    city: faker.location.city(),
    venue: `${faker.company.name()} Hall`,
    // Relative date: a fixed date (the old "2027-12-31") silently breaks once it passes.
    dateTime: futureDateTime(faker.number.int({ min: 30, max: 365 })),
    price: String(faker.number.int({ min: 10, max: 500 })),
    seats: String(faker.number.int({ min: 20, max: 100 })),
    ...overrides,
  };
}

/** A booking customer. Emails use the reserved example.com domain, never a real one. */
export function buildCustomer(overrides: CustomerDetails = {}): Required<CustomerDetails> {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  return {
    name: `${firstName} ${lastName}`,
    email: faker.internet.email({ firstName, lastName, provider: "example.com" }).toLowerCase(),
    // 10-digit Indian mobile format, which the EventHub form accepts.
    phone: `9${faker.string.numeric(9)}`,
    ...overrides,
  };
}

/**
 * Card details for the client app's demo checkout. The number, expiry and
 * coupon are the values the demo store accepts; only the holder name and CVV vary.
 */
export function buildCard(overrides: CardDetails = {}): Required<CardDetails> {
  return {
    number: "1111 1111 1111 1111",
    month: "12",
    year: "25",
    cvv: faker.string.numeric(3),
    nameOnCard: faker.person.fullName(),
    coupon: "rahulshettyacademy",
    ...overrides,
  };
}
