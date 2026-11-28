/**
 * Fails if any test lacks exactly one tier tag (@smoke | @regression | @perf).
 * Tag-based runs (`--grep @smoke`, `--grep-invert @perf`) silently skip an
 * untagged test, so this keeps every test reachable. Needs no secrets: it reads
 * `playwright test --list` output. Run: npm run check:tags
 */
import { execFileSync } from "node:child_process";
import { TIER_TAGS } from "../config/tags";

type Spec = { title: string; file: string; line: number; tags: string[] };
type Suite = { specs?: Spec[]; suites?: Suite[] };

const json = execFileSync("npx", ["playwright", "test", "--list", "--reporter=json"], {
  encoding: "utf8",
  env: { ...process.env, FORCE_COLOR: "0" },
  maxBuffer: 32 * 1024 * 1024,
});
const report = JSON.parse(json) as { suites: Suite[] };

const specs: Spec[] = [];
const walk = (s: Suite): void => {
  specs.push(...(s.specs ?? []));
  (s.suites ?? []).forEach(walk);
};
report.suites.forEach(walk);

// Setup/teardown projects run as dependencies, not through tag filters.
const tests = specs.filter((s) => !/\.(setup|teardown)\.ts$/.test(s.file));
const problems = tests.flatMap((s) => {
  const tiers = s.tags.map((t) => `@${t.replace(/^@/, "")}`).filter((t) => TIER_TAGS.includes(t));
  return tiers.length === 1
    ? []
    : [`  ${s.file}:${s.line} "${s.title}" has ${tiers.length ? tiers.join(" + ") : "no tier tag"}`];
});

if (problems.length) {
  console.error(`Every test needs exactly one of ${TIER_TAGS.join(", ")}:\n${problems.join("\n")}`);
  process.exit(1);
}
console.log(`check:tags OK: ${tests.length} tests, each with exactly one tier tag.`);
