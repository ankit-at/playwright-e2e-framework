import { defineConfig, type Project } from "@playwright/test";
// Importing testData also loads the local .env (config/env.ts) and selects ENV.
import testData from "./config/testData";
import { authState } from "./config/authState";

/** Opt-in CI traces (manual "debug_traces" run only); see `use` below. */
const ciTraces = process.env.CI_TRACES === "1";

// On a failure Playwright attaches "error-context": the error plus a text
// snapshot of the page. On these sites the page header shows the signed-in
// account's email, and a flaky test keeps that attachment even after its retry
// passes, so it would reach the published reports (HTML artifact, Allure on
// GitHub Pages). On CI, skip the page snapshot; the error and source excerpt
// stay. Debug-trace runs keep it, since they are only uploaded encrypted.
// Set here, before workers start, so every worker inherits it.
if (process.env.CI && !ciTraces) process.env.PLAYWRIGHT_NO_COPY_PROMPT ??= "1";

// Setup/teardown projects: log in once per run and save sessions (and clean up
// EventHub data). They always run on Chromium; the saved storageState is just
// cookies + localStorage, so every browser's app projects can reuse it.
const setupProjects: Project[] = [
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
  // Logs in to the client shop once per run and saves the session.
  {
    name: "setup-client",
    testDir: "./tests/client",
    testMatch: "auth.setup.ts",
    use: { browserName: "chromium", baseURL: testData.client.baseURL },
  },
];

// The app projects, on Chromium.
const appProjects: Project[] = [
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
];

// Nightly cross-browser coverage (CROSS_BROWSER=1, set only by the nightly
// cross-browser CI job): Firefox and WebKit copies of every app project, named
// "<app>-firefox" / "<app>-webkit". Visual and a11y checks stay Chromium-only —
// their baselines were recorded on Chromium, so other engines differ by design,
// not because of a bug.
const crossBrowserProjects: Project[] = process.env.CROSS_BROWSER
  ? (["firefox", "webkit"] as const).flatMap((browserName) =>
      appProjects.map((app) => ({
        ...app,
        name: `${app.name}-${browserName}`,
        grepInvert: /@visual|@a11y/,
        use: { ...app.use, browserName },
      })),
    )
  : [];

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
  // Every CI run also writes Allure results (published with history to GitHub
  // Pages from main) and results/report.json, which scripts/test-summary.ts turns
  // into the job summary (totals plus every flaky and failed test).
  reporter: process.env.PLAYWRIGHT_BLOB
    ? [["list"], ["blob"], ["allure-playwright"], ["json", { outputFile: "results/report.json" }]]
    : process.env.CI
    ? [
        ["list"],
        ["html", { open: "never" }],
        ["allure-playwright"],
        ["junit", { outputFile: "results/junit.xml" }],
        ["json", { outputFile: "results/report.json" }],
      ]
    : [["list"], ["html", { open: "never" }], ["allure-playwright"]],

  use: {
    // EventHub locates many controls by data-testid — make getByTestId target it.
    testIdAttribute: "data-testid",
    navigationTimeout: 60000, // rahulshettyacademy.com can be slow on CI runners
    // HEADED=1 (the manual CI run's "headed" input, or locally) shows the browsers.
    headless: process.env.HEADED !== "1",
    // Traces/screenshots capture login request bodies, bearer tokens and filled-in
    // password fields. This repo is PUBLIC and its CI artifacts are downloadable by
    // anyone, so CI normally doesn't generate them (even a flaky-then-passed test
    // would otherwise embed a trace into the uploaded report). Locally they stay on.
    //
    // CI_TRACES=1 is the opt-in for debugging a CI-only failure: set by the manual
    // workflow run's "debug_traces" input, it keeps a trace and screenshot for
    // every failed attempt, and the workflow uploads them only ENCRYPTED, never as
    // a plain report (see .github/workflows/playwright.yml and the README).
    screenshot: !process.env.CI || ciTraces ? "only-on-failure" : "off",
    trace: !process.env.CI ? "on-first-retry" : ciTraces ? "retain-on-failure" : "off",
  },

  // One project per app under test. Each owns a folder under tests/ and the host
  // its page objects navigate relative to (baseURL), so specs and page objects use
  // paths like "/login" and work in any ENV. Run one app with --project=<name>.
  // Everything runs on Chromium by default; the nightly cross-browser job adds
  // Firefox and WebKit copies of the app projects (CROSS_BROWSER=1, see below).
  projects: [...setupProjects, ...appProjects, ...crossBrowserProjects],
});
