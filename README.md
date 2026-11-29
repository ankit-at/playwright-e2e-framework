# Playwright E2E Framework

[![Playwright Tests](https://github.com/ankit-at/playwright-e2e-framework/actions/workflows/playwright.yml/badge.svg)](https://github.com/ankit-at/playwright-e2e-framework/actions/workflows/playwright.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Playwright](https://img.shields.io/badge/Playwright-1.59-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev)
[![Node](https://img.shields.io/badge/Node-24-339933?logo=node.js&logoColor=white)](https://nodejs.org)

A production-grade end-to-end test automation framework built with **Playwright + TypeScript**, covering **UI, API, performance, and load** testing — organised in clean, single-responsibility layers with full CI/CD integration via **GitHub Actions** and **Jenkins**.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running Tests](#running-tests)
- [Performance & Load Testing](#performance--load-testing)
- [CI/CD Integration](#cicd-integration)
- [Reporting](#reporting)
- [Environment Variables](#environment-variables)
- [Code Quality](#code-quality)
- [MCP Server](#mcp-server)

---

## Overview

A full-stack test automation suite written in **strict TypeScript** (Playwright runs `.ts` natively — no build step). It demonstrates:

- **UI Automation** — browser end-to-end tests across 7 apps, organised as one Playwright project per app, with login done once per run by a setup project.
- **API Testing** — REST validation through Playwright's `request` context and reusable service clients.
- **Performance Testing** — in-browser Web Vitals (FCP/LCP/TBT) and Navigation Timing, with budget gates.
- **Load Testing** — stress scenarios with **Artillery** (real browser per VU) and **k6** (API + browser).
- **Type Safety & Linting** — `tsc --noEmit` + `typescript-eslint` keep the suite clean.
- **CI/CD** — automated on-push and nightly pipelines on both **GitHub Actions** and **Jenkins**.

> **37 independent tests across 21 spec files**, in 4 per-app projects (plus login setup and cleanup projects), all on Chromium against live practice sites.

---

## Tech Stack

| Tool | Version | Purpose |
| --- | --- | --- |
| [Playwright](https://playwright.dev) | `^1.59` | UI, API & performance testing |
| [TypeScript](https://www.typescriptlang.org) | `^6` | Strict, fully-typed test code |
| [typescript-eslint](https://typescript-eslint.io) | `^8` | Linting for `.ts` |
| [Artillery](https://www.artillery.io) | `^2` | Browser-based load testing |
| [k6](https://k6.io) | — | API & browser load testing (via esbuild bundle) |
| [Allure](https://allurereport.org) | `^3` | Rich test reporting |
| [ExcelJS](https://github.com/exceljs/exceljs) | `^4` | Excel upload/download test data |
| [esbuild](https://esbuild.github.io) / [tsx](https://github.com/privatenumber/tsx) | — | Bundle k6 `.ts`; run standalone TS scripts |
| Jenkins / GitHub Actions | — | CI/CD pipelines (nightly + on-push) |

---

## Architecture

Specs are thin: they **arrange** (via fixtures, page objects, and API clients) and **assert**. They never touch raw selectors, URLs, or credentials directly. Every common browser interaction is defined **once** in a central `PageActions` library.

```
tests/  ──  specs: arrange + assert only (no raw selectors / URLs / creds)
   │
   ├─►  fixtures/   per-app page objects + API clients (test.extend<…>), merged
   │                into ONE `test` with mergeTests() — specs import fixtures/index.ts
   │
   ├─►  pages/      Page Object Model — one class per screen; owns locators
   │      │           + intent-revealing actions, holds NO assertions
   │      │
   │      └─►  pages/actions.ts  ◄── central PageActions library
   │             every page object calls this.actions.* (fill / click / waitFor /
   │             selectOption / readTable / openInNewTab / …) instead of raw
   │             page.* — so common interactions live in ONE place
   │
   ├─►  api/        request-context service clients (EventHubApi, EcomApi) — seed state
   ├─►  mocks/      page.route stubs (empty-state / fixed-payload responses)
   └─►  config/     typed config per environment (environments/<env>.ts) + secrets
                      from env, validated with zod (env.ts), merged in testData.ts
```

**Key principles**

- **Central actions (`pages/actions.ts`).** A `PageActions` class groups every generic interaction — *navigation, form, wait, text, dialog, tab/window, table, file, frame*. `BasePage` exposes `this.actions`, so a selector or timing tweak for "fill", "click", or "read a table" changes one method, not 19 page objects.
- **One `test` for every spec.** `fixtures/index.ts` merges the per-app fixture sets with `mergeTests()`, so any spec can request any page object or API client by name (`clientLoginPage`, `eventHubApi`, `productsPage`, …). Fixtures stay lazy, and names are unique across apps.
- **Page objects hold no assertions.** Assertions live in specs, so one page object serves both success and failure tests.
- **Cross-browser nightly.** With `CROSS_BROWSER=1`, every app project gets Firefox and WebKit copies (`client-firefox`, `eventhub-webkit`, …). The nightly `cross-browser` CI job runs them all (`--project='*-firefox' --project='*-webkit' --grep-invert @perf`). Visual and a11y checks stay Chromium-only, since their baselines are Chromium's. Pushes and PRs stay Chromium-only and fast. Locally: `npx playwright install firefox webkit`, then `CROSS_BROWSER=1 npx playwright test --project='*-firefox'`.
- **Visual regression on mocked data.** `tests/eventhub/visual.spec.ts` (tagged `@visual`) mocks the events API with fixed data and compares the event-card grid and the sandbox banner with `toHaveScreenshot()`, allowing at most 10 differing pixels (enough to catch a one-digit price change). The timezone and locale are pinned, and the sticky header, which shows the account email, is hidden while capturing. Baselines are rendered on GitHub's Linux runners: run the workflow manually with **update_visual_baselines** checked, and the `visual-baselines` job prints them (base64) to its log and uploads them as an artifact for committing. Comparisons only run on GitHub Actions (`ignoreSnapshots` elsewhere), because fonts and browser builds differ between machines.
- **Accessibility as a regression check.** `@axe-core/playwright` scans the EventHub login and events pages, the client-shop login and the ProtoCommerce login against WCAG 2.1 A/AA (`tests/*/a11y.spec.ts`, tagged `@a11y`). These third-party pages already break some serious rules (e.g. colour contrast), so each page has a baseline in `test-data/a11y-baseline.json`, and a test fails when a serious or critical rule **not** in its baseline starts failing. Known violations are listed in the report, and the full axe results are attached. Re-record with `A11Y_UPDATE_BASELINE=1 npx playwright test --grep @a11y --workers=1`.
- **Seed through the API, verify in the UI.** A test that is about booking or refunds gets its data from fixtures, not from clicking through other screens first: `seedEvent()` creates an event via the API (deleted after the test) and `seedBooking(eventId, quantity)` books it. Only `events.spec.ts` still creates its event through the admin form, because that form is what it covers.
- **Checked API responses.** Every response the suite relies on goes through `expectJson(res, Schema, "POST /path")` (`api/http.ts`). A non-2xx status fails at once with the API's own message, and the body is validated against a zod contract in `api/schemas.ts`, so a removed or retyped field fails with its path (`data[0].id: expected number`) instead of an `undefined` later. Error messages never include raw bodies, which can echo personal data.
- **Data factories, not hard-coded data.** `test-data/factories.ts` builds realistic, unique records with faker (`buildEvent()`, `buildCustomer()`, `buildCard()`, each with overrides). Created records start with `E2E` and carry a random id, so parallel runs never collide and leftovers are easy to find; event dates are always in the future. Set `FAKER_SEED=<integer>` in `seed.env` (gitignored, loaded after `.env`) or as the `FAKER_SEED` CI variable to reproduce the same names and emails. Page objects take complete data objects and hold no default values.
- **Tags, not file lists.** Every test carries exactly one tier tag (`@smoke`, `@regression` or `@perf`) plus type tags (`@ui`, `@api`, `@e2e`, `@mock`, `@security`) from `config/tags.ts`. Runs select by tag, so a new test joins the right run without editing scripts or CI, and `npm run check:tags` (run in CI) fails if a test is missing its tier tag.
- **Single, typed, validated config.** URLs and test data live in `config/environments/<env>.ts` (selected with `ENV`, default `qa`). Credentials come only from the environment and are validated with **zod** in `config/env.ts`; a global setup stops the run up front, naming any missing variable. `config/testData.ts` merges the two into one frozen object.
- **One project per app.** `playwright.config.ts` defines `client`, `eventhub`, `protocommerce` and `practice` projects. Each owns a folder under `tests/` and sets the `baseURL` its page objects navigate relative to (`goto("/login")`), so the same code runs against any `ENV`.
- **Login once per run.** Setup projects log in once and save `storageState`, and each app project depends on its setup and starts every test already signed in: `setup-eventhub` (`tests/eventhub/auth.setup.ts`, which also seeds every EventHub account the suite uses via the API) and `setup-client` (`tests/client/auth.setup.ts`). Tests that are about logging in opt out with `test.use({ storageState: { cookies: [], origins: [] } })`.
- **Built-in waiting, real assertions, one retry.** Tests wait with Playwright's auto-waiting assertions, `expect.poll` and `expect(...).toPass()`; there is no `waitForTimeout` or `networkidle` (PageActions no longer offers them). Known quirks are handled where they happen. For example, the demo shop's unreliable first add-to-cart is retried by the `addOpenProductToCart` fixture with `toPass`, not by blanket retries. So CI retries once, and a test that needed it is reported as flaky. Every test asserts something: none only logs.
- **Independent tests, fully parallel.** No serial chains or shared module-level state: every test arranges its own data (fixtures, API seeding), so `fullyParallel: true` runs tests inside a file in parallel too, a failure never skips unrelated tests, and a retry re-runs only the failed test. Multi-phase journeys use `test.step` for a readable report.
- **Report, don't print.** Tests don't use `console.log`: each phase of a journey is a `test.step` (shown in the report and trace, and named in the failure message), and debugging data goes into the report with `testInfo.attach`. For example, the EventHub booking specs attach `booking.json` (event title, seats before and after, booking ref) whether they pass or fail, so a failure shows how far the test got. Console output from parallel workers is interleaved, isn't tied to a test, and is missing from the merged CI report. ESLint's `no-console` enforces this in `tests/` and `fixtures/`. Two exceptions are deliberate: setup and teardown print one status line to the CI log, and the performance benchmark prints its summary table because its job uses the line reporter (it also attaches `perf-summary.txt` and `perf-samples.json`).
- **Each run cleans up after itself.** `config/global-setup.ts` gives every run an id, and the factories title created events `E2E-<run id> …`. After all EventHub tests finish (pass or fail), the `teardown-eventhub` project (`tests/eventhub/cleanup.teardown.ts`) deletes exactly those events through the API, which also deletes their bookings. Other runs' data is never touched. This matters because EventHub keeps at most **6 custom events and 9 bookings** per account and silently replaces the oldest, so overlapping runs would otherwise evict each other's events mid-test.

---

## Project Structure

```
playwright-e2e-framework/
├── config/
│   ├── environments/                 # typed, non-secret config per environment (qa.ts, …)
│   ├── env.ts                        # ENV selection + zod-validated credentials
│   ├── global-setup.ts               # fails fast on missing credentials
│   ├── authState.ts                  # where setup projects save logged-in sessions
│   ├── tags.ts                       # tag vocabulary (@smoke/@regression/@perf + type tags)
│   └── testData.ts                   # frozen object merging the two (what specs import)
├── api/
│   ├── http.ts                       # expectJson(): status check + contract validation, PII-safe errors
│   ├── schemas.ts                    # zod API contracts for every response the suite relies on
│   ├── eventHubApi.ts                # EventHub REST service client
│   └── ecomApi.ts                    # rahulshettyacademy /api/ecom service client
├── mocks/
│   ├── eventHubMocks.ts              # events-listing route stub
│   └── ecomMocks.ts                  # empty orders / products route stubs
├── fixtures/
│   ├── index.ts                      # ★ mergeTests() of the sets below — specs import from here
│   ├── a11y.fixtures.ts              # expectNoNewA11yViolations(): axe scan vs recorded baseline
│   ├── eventhub.fixtures.ts          # EventHub page objects + api + seedEvent / seedBooking
│   ├── client.fixtures.ts            # RSA client page objects + EcomApi
│   ├── protocommerce.fixtures.ts     # ProtoCommerce page objects
│   └── practice.fixtures.ts          # AutomationPractice / datepicker / angular / upload pages
├── pages/
│   ├── actions.ts                    # ★ central PageActions — all common interactions
│   ├── base.page.ts                  # BasePage: exposes this.page + this.actions
│   ├── eventhub/  client/  protocommerce/
│   └── automationPractice/  datepicker/  angularPractice/  uploadDownload/
│                                     #   one folder per app, each with an index.ts barrel
├── utils/
│   ├── links.ts                      # broken-link sweeper
│   └── perf.ts                       # percentile / summary stats for the perf benchmark
├── test-data/
│   ├── factories.ts                  # buildEvent / buildCustomer / buildCard (faker, E2E-prefixed)
│   ├── a11y-baseline.json            # known serious/critical axe violations per page
│   └── *.json                        # mock payloads (sixEvents / fourEvents)
├── tests/                            # specs, one folder per Playwright project
│   ├── client/                       #   RSA e-commerce: UI, API, hybrid, performance
│   ├── eventhub/                     #   EventHub UI + IDOR; auth.setup.ts (seed + login) / cleanup.teardown.ts
│   ├── protocommerce/                #   ProtoCommerce login page
│   └── practice/                     #   standalone widget/practice pages
├── artillery/                        # Artillery browser load test (YAML + TS processor + report script)
├── k6/                               # k6 API + browser load tests (TS, bundled via esbuild)
├── mcp/server.ts                     # MCP server exposing list/run/typecheck/lint tools (.mcp.json)
├── scripts/check-tags.ts             # CI check: every test has exactly one tier tag
├── scripts/encrypt-traces.sh         # CI: encrypts debug_traces artifacts (TRACE_PASSPHRASE)
├── scripts/test-summary.ts           # CI: job summary (totals, flaky and failed tests) from the JSON report
├── scripts/sanitize-allure.ts        # CI: keeps only JSON/text attachments before publishing Allure
├── patches/                          # patch-package fixes applied on `npm install` (postinstall)
├── infra/  docker-compose.yml        # self-hosted Jenkins / GH runner / Nginx + Allure
├── .github/workflows/                # GitHub Actions CI (hosted + self-hosted)
├── .env.example                      # credential template — copy to .env (gitignored)
├── playwright.config.ts              # Playwright config: per-app projects + baseURL, setup dependency
├── playwright.service.config.ts      # optional Azure Playwright Workspaces (cloud parallel run)
├── tsconfig.json                     # strict type-checking config (tsc --noEmit)
├── eslint.config.js                  # typescript-eslint flat config
├── Jenkinsfile                       # Jenkins declarative pipeline
└── package.json
```

**Not committed (gitignored, created locally):** `tools/` (holds the k6 binary you download — see [Prerequisites](#prerequisites)), `dist/` (esbuild k6 bundles; Artillery also writes `artillery/dist/` when it bundles `flows.ts`), `.env`, and the generated `results/`, `test-results/`, `playwright-report/`, `allure-results/` and `allure-report/` directories.

---

## Prerequisites

- **Node.js v24+** (the CI runs on Node 24)
- **npm v10+**
- For **k6** load tests: a `k6` binary at `./tools/k6`. It is **not committed** (`tools/` is gitignored) — download the build for your OS from the [k6 releases](https://github.com/grafana/k6/releases), then `mkdir -p tools`, place the `k6` executable there and `chmod +x tools/k6`
- For **Jenkins** CI: Jenkins with the NodeJS plugin (tool named **`Node24`**); SMTP is only needed if you enable the (currently commented-out) failure email

---

## Installation

```bash
# Clone
git clone https://github.com/ankit-at/playwright-e2e-framework.git
cd playwright-e2e-framework

# Install dependencies
npm ci

# Install the Chromium browser (with OS deps)
npx playwright install --with-deps chromium

# Configure credentials
cp .env.example .env   # then fill in the values (see Environment Variables)
```

---

## Running Tests

```bash
# Full suite
npm test                       # smoke + regression (everything except @perf)

# By tag
npm run test:smoke             # @smoke: fast, high-value checks (one or more per app)
npm run test:regression        # @regression: the broader functional suite
npx playwright test --grep "@api|@security"   # any tag expression

# A single spec
npx playwright test tests/client/webAPI.spec.ts

# One app only (its setup project runs first automatically)
npx playwright test --project=eventhub

# Filter by title
npx playwright test -g "banner is visible"

# Pick a reporter
npx playwright test --reporter=html
npx playwright test --reporter=allure-playwright

# Type-check (no test run) and lint
npm run typecheck
npm run lint
```

---

## Performance & Load Testing

```bash
# Playwright in-browser performance benchmark (Web Vitals + budgets)
npm run perf

# Artillery — real Chromium per virtual user
mkdir -p results                                           # Artillery won't create the output dir
npm run load:browser -- --output results/artillery-out.json
npm run report:artillery results/artillery-out.json results/report.html   # build the HTML report

# k6 — bundled from TypeScript via esbuild, then executed
npm run load:k6            # API load test
npm run load:k6-browser   # browser load test (Chromium from your Playwright cache)
```

> **k6 + TypeScript:** k6 can't run `.ts` directly, so `build:k6` bundles `k6/*.ts` to `dist/k6/*.js` (esbuild, k6 modules externalised) before running. The `load:k6*` scripts do this automatically.
>
> **Note:** `load:k6-browser` sets `K6_BROWSER_EXECUTABLE_PATH` to the Playwright-managed Chromium. Update that path if your Playwright cache directory differs from the default macOS location.

---

## CI/CD Integration

### GitHub Actions

`.github/workflows/playwright.yml` runs on **push** (`main`, `feature/**`), **pull requests**, **nightly** (02:00 UTC), and **manual dispatch**.

- A secret-free **`validate`** job (type-check, lint, `playwright test --list`) runs on every push and PR, including Dependabot and fork PRs.
- The main **`test`** job installs Chromium on the GitHub-hosted runner and runs the suite with the app-login secrets. It is skipped for Dependabot and fork PRs, which have no access to secrets.
- The `test` job is **sharded**: a matrix runs the suite as 2 parallel shards (`--shard=1/2`, `--shard=2/2`). Each shard runs its own setup and teardown projects with its own run id, so one shard's cleanup never touches another's data. Shards write **blob reports**, and a `merge-reports` job combines them into one HTML report. To scale, add shard indexes and raise `shardTotal`.
- The **[Azure Playwright Workspaces](https://aka.ms/pww)** steps (`--config=playwright.service.config.ts --workers=5`, authenticated via `azure/login` + `AZURE_SECRET` and `PLAYWRIGHT_SERVICE_URL`) are kept in the workflow but **commented out** until an Azure subscription is attached.
- Node 24, least-privilege `GITHUB_TOKEN` (`contents: read`), `NODE_OPTIONS=--disable-warning=DEP0040`.
- The HTML report is uploaded **only on success** — this repo is public, and traces/screenshots can capture credentials, so failure artifacts are never published in readable form. Normal CI runs record no traces or screenshots at all. To debug a failure that only happens on CI, use a manual **debug_traces** run (see [Debugging a CI failure](#debugging-a-ci-failure)): its traces are uploaded encrypted.
- Every test job writes a **job summary** (`scripts/test-summary.ts`, from the JSON reporter): passed, flaky, failed and skipped counts, plus a table of every **flaky** test (failed, then passed on retry) and every failed test, with its location, number of attempts and the first line of its error. It runs on failure too, so the run page shows what broke without downloading anything. It prints no error details, page content or attachments, since job summaries of a public repo are public.
- An **`allure-pages`** job publishes the Allure report, **with history**, to GitHub Pages after every green push to `main` and every green nightly run, so trends (pass rate, retries, durations) build up over time. It is the only job with write permissions (`pages: write`, `id-token: write`). It's off until you enable it (see [Allure history on GitHub Pages](#allure-history-on-github-pages)).
- A separate **`load-tests`** job runs the performance benchmark (with its own local Chromium) on **schedule / manual only**, so it never blocks a PR.

`.github/workflows/playwright-self-hosted.yml` is **manual-dispatch only** — it targets a `[self-hosted, linux, playwright]` runner; push/PR/schedule triggers were removed so jobs don't hang in `queued` until such a runner is registered.

### Jenkins

`Jenkinsfile` is a declarative pipeline (NodeJS tool **`Node24`**), with credentials scoped per stage:

| Stage | Trigger | Description |
| --- | --- | --- |
| Checkout | Always | Pull latest via SCM |
| Install | Always | `npm ci` + install Chromium |
| Test | Always | Full Playwright suite |
| Performance | Nightly / Manual | `performance.spec.ts` only |

Runs nightly at 2 AM (cron) and on demand. Post-build: JUnit XML published, HTML report archived per build, `test-results/**` and `allure-report/**` saved. The failure email is stubbed out (commented `mail()` step) until SMTP is configured.

### Self-hosted runner (optional)

`docker-compose.yml` + `infra/nginx/` orchestrate Jenkins, a GitHub self-hosted runner, and an Nginx-served Allure site on a cloud VM. Register the runner with the `[self-hosted, linux, playwright]` labels so the self-hosted workflow above can target it. Set `GH_RUNNER_REPO`, `GH_RUNNER_TOKEN`, `GH_RUNNER_NAME`, `GH_RUNNER_LABELS` before `docker-compose up -d`.

### Azure Playwright Workspaces

`playwright.service.config.ts` wraps the base config to run tests on Microsoft's hosted browser grid for massive parallelism (currently disabled in CI — see above). To run against it locally, authenticate to Azure and pass the service config:

```bash
npx playwright test --config=playwright.service.config.ts
```

---

## Reporting

```bash
# Playwright HTML report (generated in playwright-report/)
npx playwright show-report

# Allure report
npx allure generate allure-results --clean -o allure-report
npx allure open allure-report
```

### Allure history on GitHub Pages

Locally, `allure-results/` holds one run, so the report has no trends. On CI, the `allure-pages` job keeps history across runs:

1. The test shards upload their Allure results (only when they pass).
2. The job merges them and removes every attachment that isn't JSON or plain text (`scripts/sanitize-allure.ts`).
3. It downloads the previous report's `history/` folder from the published site, generates the new report and deploys it.

**When it runs:** only for pushes to `main` and the nightly run, and only when every shard passed. Pull requests, feature branches, manual runs and failed runs never publish.

One-time setup:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Settings → Secrets and variables → Actions → Variables:** add `ALLURE_PAGES` = `true`.

The report is then at `https://<owner>.github.io/<repo>/`. **The site is public**, like the repo. It shows test titles, steps, timings, error messages and the suite's own JSON attachments (generated test data), and never screenshots, traces or page snapshots.

On a failure, Playwright attaches `error-context`: the error plus a text snapshot of the page, which on these sites includes the header with the signed-in account's email. A flaky test keeps it even after its retry passes, so it would reach the HTML report and the Allure site. On CI, `playwright.config.ts` turns that page snapshot off (`PLAYWRIGHT_NO_COPY_PROMPT=1`). The error message and source excerpt remain. Encrypted debug-trace runs keep the snapshot.

### Debugging a CI failure

Locally, a failing test keeps a trace (`trace: on-first-retry`) and a screenshot. Normal CI runs keep neither: this repo is public, anyone can download its workflow artifacts, and a trace holds every request of the test, including login bodies with passwords, bearer tokens and filled-in password fields.

When a failure only reproduces on CI, run the workflow manually (**Actions → Playwright Tests → Run workflow**) with **debug_traces** checked:

- `CI_TRACES=1` switches on `trace: retain-on-failure` and `screenshot: only-on-failure` for the `test` shards and the `cross-browser` job. Every failed attempt keeps its trace, including the first attempt of a test that then passed on retry.
- No readable report is uploaded from that run, even if every shard passes, since a passing shard can still hold a flaky test's failed trace. Each job packs its traces, screenshots and report into `debug-traces.tar.gz.gpg`, encrypted with AES-256 using the `TRACE_PASSPHRASE` secret (`scripts/encrypt-traces.sh`), and uploads it as `debug-traces-<shard>` / `debug-traces-cross-browser`, kept for **2 days**.
- The run stops before any test if `TRACE_PASSPHRASE` isn't set, so traces can never be uploaded unencrypted.
- Only people with write access can start a manual run.

One-time setup: add a repository secret **`TRACE_PASSPHRASE`** (GitHub → Settings → Secrets and variables → Actions), a long random string such as the output of `openssl rand -base64 32`. Keep it in a password manager, not in the repo or chat.

To read the traces, download the artifact and:

```bash
gpg --decrypt debug-traces.tar.gz.gpg | tar -xz     # asks for TRACE_PASSPHRASE
npx playwright merge-reports --reporter html blob-report && npx playwright show-report   # test shards
npx playwright show-trace test-results/<test-folder>/trace.zip                           # or one trace
```

Delete the artifact from the run page when you're done. If the artifact or the passphrase may have been shared, rotate the passphrase and the passwords of the test accounts (see [Test accounts](#test-accounts)).

---

## Environment Variables

Credentials are **never committed** — they come only from the environment (a gitignored `.env` locally; GitHub Actions / Jenkins secrets in CI). Copy `.env.example` to `.env` and fill in:

| Variable | Used by |
| --- | --- |
| `RSA_EMAIL` / `RSA_PASSWORD` | rahulshettyacademy account — `/client` UI + API, EventHub, angular form, k6 |
| `PROTO_USER` / `PROTO_PASS` | ProtoCommerce loginpagePractise account (uibasic) |
| `YAHOO_EMAIL` / `YAHOO_PASSWORD` | EventHub booking persona (bookingAuth) |
| `GMAIL_EMAIL` / `GMAIL_PASSWORD` | EventHub booking persona (bookingAuth) |
| `ENV` | Target environment, a file in `config/environments/` (default `qa`) |
| `REQUIRED_SECRETS` | Optional: check only these secrets (used by the performance jobs) |
| `SKIP_SECRETS_CHECK` | Optional: `1` skips the credential check (login-free tests only) |
| `CI_TRACES` | CI only: `1` keeps traces and screenshots of failed tests. Set by the manual **debug_traces** run, not by hand |
| `TRACE_PASSPHRASE` | GitHub secret: encrypts the **debug_traces** artifacts (not needed locally) |

`config/env.ts` validates these with zod, and `config/global-setup.ts` stops the run before any test starts if one is missing, naming it (never printing values). `playwright test --list` and type-checking need no secrets. In Jenkins they are bound per-stage via the `credentials()` helper.

### Test accounts

Everything a test logs in with can end up in a trace, a screenshot or a third-party demo site's database, so the suite only uses **dedicated, low-privilege test accounts**:

- One account per secret, created only for this suite, on the practice sites only. Never a personal, work or admin account.
- A unique, generated password for each, not reused anywhere else, so a leaked trace exposes nothing beyond that demo account.
- No real personal data, payment details or anything of value on them. The checkout uses the demo store's test card, and the factories generate all customer details (`example.com` emails).
- If possible, the email addresses should be aliases or throwaway inboxes rather than a primary address, since the sites show the email in their header. The suite hides that header in visual screenshots.
- Rotate the passwords (and the GitHub secrets) if a debug-traces artifact or its passphrase may have been shared, or when someone with access to the secrets leaves.

To add an environment, create `config/environments/<name>.ts` (typed by `EnvironmentConfig`), register it in `config/environments/index.ts`, and run with `ENV=<name>`.

---

## Code Quality

```bash
npm run typecheck   # tsc --noEmit against tsconfig.json (strict)
npm run lint        # eslint . --max-warnings=0 (typescript-eslint + eslint-plugin-playwright)
npm run lint:fix    # auto-fix
npm run check:tags  # every test has exactly one tier tag (@smoke / @regression / @perf)
```

ESLint uses the **flat config** format in `eslint.config.js`: `typescript-eslint` recommended rules for all `.ts`, plus **`eslint-plugin-playwright`**'s recommended rules for `tests/` and `fixtures/`. The plugin catches Playwright-specific mistakes such as a missing `await` on an assertion (which silently never runs), `test.only`, `waitForTimeout`, `networkidle`, conditional or missing `expect`s and non-web-first assertions. Warnings fail the lint (`--max-warnings=0`), so CI enforces them. Setup and teardown files are exempt from the "must assert" and "no conditionals" rules, because they arrange and clean up rather than test. `no-console` is an error in tests and fixtures (use `test.step` / `testInfo.attach`); setup and teardown files may log a status line.

---

## MCP Server

The repo ships an [MCP](https://modelcontextprotocol.io) config (`.mcp.json`) so an AI client — Claude Code, Claude Desktop, Cursor, … — can run this suite through tools instead of shell commands. Opening the folder in such a client launches **two** servers over stdio:

| Server | What it is |
| --- | --- |
| `playwright` | Microsoft's official [`@playwright/mcp`](https://github.com/microsoft/playwright-mcp) — generic "drive a browser" tools (open, click, type, snapshot). Knows nothing about this suite; use it to explore a page or prototype a selector. |
| `playwright-e2e-framework` | This repo's own server (`mcp/server.ts`), which exposes the suite as tools. |

### Tools (`playwright-e2e-framework`)

| Tool | Runs | Arguments |
| --- | --- | --- |
| `list_tests` | `playwright test --list` | — |
| `run_tests` | `playwright test …` | `spec` (one file under `tests/`, e.g. `webAPI.spec.ts`), `grep` (title filter), `headed` |
| `run_smoke` | `npm run test:smoke` | — (every `@smoke`-tagged test) |
| `typecheck` | `npm run typecheck` | — |
| `lint` | `npm run lint` | — |

Ask the client in plain language ("run the smoke tests", "run webAPI.spec.ts headed", "typecheck and lint") and it calls the matching tool, waits, and reports pass/fail from the tail of the log.

### How it works

- **Stdio + TypeScript.** The client spawns `npx tsx mcp/server.ts` and speaks JSON-RPC over stdin/stdout; logs go to stderr so they don't corrupt the channel.
- **No shell.** Commands are spawned with an argument array, so a `spec` or `grep` value can't inject. `spec` is additionally validated and anchored to an exact file name.
- **One command at a time.** A tool call while another is running is refused — the runs share login sessions and the EventHub sandbox (6 events / 9 bookings per account), so overlapping runs would corrupt each other's data.
- **Clean timeouts.** Each command runs in its own process group (2 min for `--list`, 3 min for typecheck/lint, 10 min for a test run); on timeout the whole tree is killed, so no Playwright workers or browsers are orphaned.
- **Output.** The last ~12 KB of combined stdout/stderr is returned, prefixed with the command and its exit code.

### Requirements

- `npm ci` first — the server imports the MCP SDK and the tools shell out to Playwright, `tsx` and ESLint.
- A populated `.env` for anything that logs in: `run_tests` and `run_smoke` trigger the global setup, which stops with a named-variable error if a secret is missing (see [Environment Variables](#environment-variables)). `list_tests`, `typecheck` and `lint` need no secrets.
- Because tool output is returned to the client, the `no-console` rule in tests matters here too — a test that printed a secret would surface it in the result.

---

## Branch Strategy

| Branch | Purpose |
| --- | --- |
| `main` | Default branch — stable, CI-gated |
| `feature/**` | Feature development (also CI-triggered on push) |
