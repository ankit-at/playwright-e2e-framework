//
// Accessibility checks with axe-core, as a baseline (regression) check.
//
// The apps under test are third-party sites that already break some WCAG rules
// (e.g. colour contrast) we cannot fix, so "zero violations" would fail forever.
// Instead each page has a recorded baseline in test-data/a11y-baseline.json, and
// the check fails when a "serious" or "critical" rule is broken that the page's
// baseline doesn't list. A known rule failing on more or fewer elements (pages
// with lists vary in size run to run) is reported as an annotation, not a
// failure. The full axe results are attached to every test.
//
// Re-record a page's baseline (e.g. after the site fixes something):
//   A11Y_UPDATE_BASELINE=1 npx playwright test --grep @a11y --workers=1
//
import fs from "node:fs";
import path from "node:path";
import { test as base, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BASELINE_FILE = path.resolve(__dirname, "..", "test-data", "a11y-baseline.json");
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const GATED_IMPACTS = new Set(["serious", "critical"]);

// @axe-core/playwright only *types* its Page against playwright-core, and npm
// resolves that to the copy Artillery pins (an older version), so TypeScript sees
// two different Page types. At runtime axe just calls methods on the page we
// pass in, so this cast is type-only and safe.
type AxePage = ConstructorParameters<typeof AxeBuilder>[0]["page"];

type Baseline = Record<string, Record<string, number>>; // page key → rule id → failing nodes

const readBaseline = (): Baseline =>
  fs.existsSync(BASELINE_FILE) ? JSON.parse(fs.readFileSync(BASELINE_FILE, "utf8")) : {};

type A11yFixtures = {
  /** Scan the current page and fail on serious/critical violations not in its baseline. */
  expectNoNewA11yViolations: (pageKey: string) => Promise<void>;
};

export const a11yTest = base.extend<A11yFixtures>({
  expectNoNewA11yViolations: async ({ page }, use, testInfo) => {
    await use(async (pageKey) => {
      const results = await new AxeBuilder({ page: page as unknown as AxePage }).withTags(WCAG_TAGS).analyze();
      await testInfo.attach(`axe-${pageKey}.json`, {
        body: JSON.stringify(results.violations, null, 2),
        contentType: "application/json",
      });

      const current: Record<string, number> = {};
      for (const v of results.violations) {
        if (GATED_IMPACTS.has(v.impact ?? "")) current[v.id] = v.nodes.length;
      }

      if (process.env.A11Y_UPDATE_BASELINE === "1") {
        const all = readBaseline();
        all[pageKey] = current;
        fs.writeFileSync(BASELINE_FILE, JSON.stringify(all, null, 2) + "\n");
        testInfo.annotations.push({ type: "a11y", description: `baseline recorded: ${JSON.stringify(current)}` });
        return;
      }

      const baseline = readBaseline()[pageKey];
      expect(baseline, `No a11y baseline for "${pageKey}" — record one with A11Y_UPDATE_BASELINE=1`).toBeDefined();

      const regressions = Object.entries(current)
        .filter(([rule]) => !(rule in baseline!))
        .map(([rule, count]) => `${rule} (${count} element(s)) — not in the baseline`);
      const grown = Object.entries(current).filter(([rule, n]) => rule in baseline! && n > baseline![rule]);
      if (grown.length) {
        testInfo.annotations.push({
          type: "a11y changed",
          description: grown.map(([r, n]) => `${r}: ${n} element(s), baseline ${baseline![r]}`).join(", "),
        });
      }
      const known = Object.entries(baseline!).map(([rule, n]) => `${rule} ×${n}`);
      if (known.length) {
        testInfo.annotations.push({ type: "a11y known", description: known.join(", ") });
      }
      const improved = Object.entries(baseline!).filter(([rule, n]) => (current[rule] ?? 0) < n);
      if (improved.length) {
        testInfo.annotations.push({
          type: "a11y improved",
          description: `${improved.map(([r]) => r).join(", ")} improved — consider re-recording the baseline`,
        });
      }

      expect(regressions, `New serious/critical accessibility violations on "${pageKey}"`).toEqual([]);
    });
  },
});
