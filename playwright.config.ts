import { defineConfig } from "@playwright/test";
// Importing testData also loads the local .env (config/env.ts) and selects ENV.
import testData from "./config/testData";
import { authState } from "./config/authState";

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: "./tests",

  // Validates ENV + credentials once, before any test runs (see config/env.ts).
  globalSetup: "./config/global-setup.ts",

  // Every test is independent (no serial chains), so tests inside a file run in
  // parallel too, not just whole files.
  fullyParallel: true,

  // Prevents a stray test.only from silently disabling the entire suite on CI
  forbidOnly: !!process.env.CI,

  // One retry absorbs a genuinely transient blip on the live third-party sites.
  // Known flakiness is handled where it happens (e.g. toPass for the shop's
  // add-to-cart quirk) instead of hiding behind retries; a test that needs its
  // retry shows up as "flaky" in the report.
  retries: process.env.CI ? 1 : 0,

  // GitHub-hosted runners have 2 vCPUs — 5 workers causes CPU thrash and login
  // timeouts
  workers: process.env.CI ? 2 : undefined,

  timeout: 30 * 1000,
  expect: {
    timeout: 30 * 1000,
    // Visual baselines are rendered on GitHub's Linux runners (see the
    // visual-baselines job). Allow at most a few stray anti-aliased pixels: a
    // ratio-based tolerance would let small real changes (one digit of a price)
    // slip through on a large element.
    toHaveScreenshot: { maxDiffPixels: 10, animations: "disabled", caret: "hide" },
  },

  // Screenshot baselines depend on the exact browser build and installed fonts,
  // so they are only compared where they were made: GitHub Actions. Elsewhere
  // (local runs, Jenkins) toHaveScreenshot() is skipped; everything else runs.
  ignoreSnapshots: !process.env.GITHUB_ACTIONS,

  // Sharded CI (PLAYWRIGHT_BLOB=1) writes blob reports that a later job merges
  // into one HTML report; other CI (Jenkins) and local runs report directly.
  reporter: process.env.PLAYWRIGHT_BLOB
    ? [["list"], ["blob"]]
    : process.env.CI
    ? [
        ["list"],
        ["html", { open: "never" }],
        ["allure-playwright"],
        ["junit", { outputFile: "results/junit.xml" }],
      ]
    : [["list"], ["html", { open: "never" }], ["allure-playwright"]],

  use: {
    // EventHub locates many controls by data-testid — make getByTestId target it.
    testIdAttribute: "data-testid",
    navigationTimeout: 60000, // rahulshettyacademy.com can be slow on CI runners
    headless: true,
    // Traces/screenshots capture login request bodies, bearer tokens and filled-in
    // password fields. This repo is PUBLIC and its CI artifacts are downloadable by
    // anyone, so we never generate them on CI (even a flaky-then-passed test would
    // otherwise embed a trace into the uploaded report). Locally they stay on for
    // debugging. To debug a CI failure, reproduce locally or make the repo private.
    screenshot: process.env.CI ? "off" : "only-on-failure",
    trace: process.env.CI ? "off" : "on-first-retry",
  },

  // One project per app under test. Each owns a folder under tests/ and the host
  // its page objects navigate relative to (baseURL), so specs and page objects use
  // paths like "/login" and work in any ENV. Run one app with --project=<name>.
  // All run on Chromium: the apps are third-party live sites, so we deliberately
  // don't fan out across browsers on every run (cost + flakiness).
  projects: [
    // Seeds the EventHub accounts and logs in once per run, saving the session
    // for the `eventhub` project. Its teardown deletes the data this run created.
    {
      name: "setup-eventhub",
      testDir: "./tests/eventhub",
      testMatch: "auth.setup.ts",
      teardown: "teardown-eventhub",
      use: { browserName: "chromium", baseURL: testData.eventhub.baseURL },
    },
    {
      name: "teardown-eventhub",
      testDir: "./tests/eventhub",
      testMatch: "cleanup.teardown.ts",
      use: { browserName: "chromium", baseURL: testData.eventhub.baseURL },
    },
    {
      name: "eventhub",
      testDir: "./tests/eventhub",
      dependencies: ["setup-eventhub"],
      use: {
        browserName: "chromium",
        baseURL: testData.eventhub.baseURL,
        storageState: authState.eventhub,
      },
    },
    // Logs in to the client shop once per run and saves the session.
    {
      name: "setup-client",
      testDir: "./tests/client",
      testMatch: "auth.setup.ts",
      use: { browserName: "chromium", baseURL: testData.client.baseURL },
    },
    {
      name: "client",
      testDir: "./tests/client",
      dependencies: ["setup-client"],
      use: {
        browserName: "chromium",
        baseURL: testData.client.baseURL,
        storageState: authState.client,
      },
    },
    {
      name: "protocommerce",
      testDir: "./tests/protocommerce",
      use: { browserName: "chromium", baseURL: testData.practiceSitesURL },
    },
    {
      name: "practice",
      testDir: "./tests/practice",
      use: { browserName: "chromium", baseURL: testData.practiceSitesURL },
    },
  ],
});
