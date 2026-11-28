//
// API contracts (zod schemas) for the responses the suite relies on.
//
// Each schema lists only the fields the framework actually uses, so it fails on
// a change that would break us (a field removed, renamed or retyped) but not on
// harmless additions (unknown fields are allowed and ignored).
//
import { z } from "zod";

// ── EventHub (api.eventhub.rahulshettyacademy.com/api) ──────────────────────────
// Shapes confirmed against the live API: register/login return a token; events
// carry an owner and an isStatic flag (true for the built-in demo events).

/** Ids are numeric today; accept numeric strings too so an id-format change isn't a false alarm. */
const Id = z.union([z.number(), z.string().min(1)]);

export const EventHubAuth = z.object({ token: z.string().min(1) });

export const EventHubEvent = z.object({
  id: Id,
  title: z.string(),
  isStatic: z.boolean().optional(),
  availableSeats: z.number().int().nonnegative().optional(),
});

export const EventHubEventList = z.object({ data: z.array(EventHubEvent) });

export const EventHubEventCreated = z.object({
  data: EventHubEvent.extend({ totalSeats: z.number().int().positive() }),
});

export const EventHubBooking = z.object({
  id: Id,
  bookingRef: z.string().min(1),
  eventId: Id,
  quantity: z.number().int().positive(),
});

export const EventHubBookingCreated = z.object({ data: EventHubBooking });

// ── RSA client e-commerce (rahulshettyacademy.com/api/ecom) ─────────────────────

export const EcomLogin = z.object({
  token: z.string().min(1),
  userId: z.string().min(1),
});

export const EcomProduct = z.object({
  _id: z.string().min(1),
  productName: z.string(),
});

export const EcomProductList = z.object({ data: z.array(EcomProduct) });

export const EcomOrderCreated = z.object({ orders: z.array(z.string().min(1)).min(1) });

export const EcomOrder = z.object({
  _id: z.string().min(1),
  productName: z.string(),
});

export const EcomOrderList = z.object({ data: z.array(EcomOrder) });

export type EventHubEventT = z.infer<typeof EventHubEvent>;
export type EventHubCreatedEventT = z.infer<typeof EventHubEventCreated>["data"];
export type EventHubBookingT = z.infer<typeof EventHubBooking>;
export type EcomProductListT = z.infer<typeof EcomProductList>;
export type EcomOrderT = z.infer<typeof EcomOrder>;
