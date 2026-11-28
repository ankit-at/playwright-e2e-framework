import { test as teardown } from "@playwright/test";
import testData from "../../config/testData";
import { EventHubApi } from "../../api/eventHubApi";
import { expectJson } from "../../api/http";
import { EventHubEventList } from "../../api/schemas";
import { runPrefix } from "../../test-data/factories";

/**
 * Teardown project `teardown-eventhub`: runs once after every test that depends
 * on `setup-eventhub` has finished, even when some of them failed.
 *
 * Deletes the EventHub events THIS run created: the ones titled with this run's
 * prefix ("E2E-<run id>", see test-data/factories.ts). Deleting an event also
 * deletes its bookings. Events of other runs are left alone, so a CI run never
 * deletes data another run is still using.
 *
 * Why it matters: EventHub keeps at most 6 custom events and 9 bookings per
 * account and silently replaces the oldest when full. Freeing this run's slots
 * keeps overlapping runs from evicting each other's events mid-test.
 *
 * Cleanup is best-effort: a failed delete is reported (console + annotation) but
 * does not fail the run, because the tests themselves already passed or failed.
 */
teardown("delete this run's EventHub events", async ({ request }) => {
  const api = new EventHubApi(request);
  const prefix = runPrefix();
  const token = await api.ensureAccount(testData.eventhub.credentials);

  // The account holds at most 6 custom events plus the demo ones: one page is enough.
  const res = await api.getEvents(token, { page: 1, limit: 100 });
  let events;
  try {
    ({ data: events } = await expectJson(res, EventHubEventList, "GET /events"));
  } catch (error) {
    console.warn(`[cleanup] ${(error as Error).message}; nothing deleted.`);
    return;
  }
  const ours = events.filter((e) => !e.isStatic && e.title.startsWith(`${prefix} `));

  const failed: string[] = [];
  for (const event of ours) {
    const del = await api.deleteEvent(token, event.id);
    if (!del.ok()) failed.push(`${event.id} (HTTP ${del.status()})`);
  }

  const summary = `deleted ${ours.length - failed.length}/${ours.length} events titled "${prefix} …"`;
  console.log(`[cleanup] ${summary}`);
  teardown.info().annotations.push({ type: "cleanup", description: summary });
  if (failed.length) console.warn(`[cleanup] Could not delete: ${failed.join(", ")}`);
});
