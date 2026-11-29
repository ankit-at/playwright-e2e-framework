/**
 * The tag vocabulary for every test (`test("…", { tag: [...] }, …)`).
 * Use these constants instead of string literals so a typo is a compile error.
 *
 * Every test carries exactly ONE tier tag (enforced by `npm run check:tags`):
 *   smoke       fast, high-value checks; run on every push (`npm run test:smoke`)
 *   regression  the broader functional suite (`npm test` runs smoke + regression)
 *   perf        performance benchmarks; excluded from `npm test`, run nightly
 * and any number of type tags describing what the test exercises.
 */
export const TAG = {
  // tier — exactly one per test
  smoke: "@smoke",
  regression: "@regression",
  perf: "@perf",
  // type — any number
  ui: "@ui",
  api: "@api",
  e2e: "@e2e",
  mock: "@mock",
  security: "@security",
  a11y: "@a11y",
  visual: "@visual",
} as const;

export const TIER_TAGS: readonly string[] = [TAG.smoke, TAG.regression, TAG.perf];
