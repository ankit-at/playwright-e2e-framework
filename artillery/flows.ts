// Artillery + Playwright flow.
// Each Artillery virtual user runs this function with a real Playwright `page`.
// Artillery automatically records browser metrics (FCP, LCP, TTFB, step timings).
import type { Page } from "@playwright/test";
import testData from "../config/testData";

const { baseURL, credentials } = testData.client;

type ArtilleryEvents = { emit: (type: string, ...args: unknown[]) => void };
type ArtilleryTest = { step: (name: string, fn: () => Promise<void>) => Promise<void> };

export async function loginFlow(
  page: Page,
  _vuContext: unknown,
  events: ArtilleryEvents,
  test: ArtilleryTest,
): Promise<void> {
  const { step } = test;

  // Step timings show up as named metrics in the Artillery report.
  await step("go to login page", async () => {
    await page.goto(baseURL, { waitUntil: "load" });
    await page.locator("#userEmail").waitFor();
  });

  await step("submit login", async () => {
    await page.locator("#userEmail").fill(credentials.email);
    await page.locator("#userPassword").fill(credentials.password);
    await page.locator("#login").click();
  });

  await step("land on dashboard", async () => {
    await page.locator("div.card-body h5").first().waitFor();
    // Custom counter: count successful logins.
    events.emit("counter", "login.success", 1);
  });
}
