/**
 * Turns Playwright's JSON report into a Markdown job summary: totals, then every
 * flaky test (failed, then passed on retry) and every failed test, with where it
 * lives and the first line of its first error.
 *
 *   tsx scripts/test-summary.ts results/report.json "shard 1/2" >> "$GITHUB_STEP_SUMMARY"
 *
 * Job summaries of this public repo are public, so only titles, locations,
 * attempt counts and ONE error line are printed: never error details, page
 * content, attachments or stdout. The first line of a Playwright error is the
 * matcher or API that failed ("expect(locator).toBeVisible() failed"); values
 * and page text come on later lines. A missing report (the run stopped before
 * reporting) prints a note instead of failing the step.
 */
import { existsSync, readFileSync } from "node:fs";

type Result = { status: string; retry: number; error?: { message?: string } };
type Test = { projectName: string; status: string; results: Result[] };
type Spec = { title: string; file: string; line: number; tests: Test[] };
type Suite = { title: string; specs?: Spec[]; suites?: Suite[] };
type Report = {
  suites: Suite[];
  stats: { expected: number; unexpected: number; flaky: number; skipped: number; duration: number };
};

const [file = "results/report.json", label = ""] = process.argv.slice(2);
const heading = `### Test results${label ? ` (${label})` : ""}`;

if (!existsSync(file)) {
  console.log(`${heading}\n\nNo report: the run stopped before tests reported (see the log).\n`);
  process.exit(0);
}

const report = JSON.parse(readFileSync(file, "utf8")) as Report;

type Row = { project: string; where: string; title: string; attempts: number; error: string };
const flaky: Row[] = [];
const failed: Row[] = [];

/** First line of the first failed attempt's error, without colour codes, capped. */
function firstErrorLine(results: Result[]): string {
  const message = results.find((r) => r.error?.message)?.error?.message ?? "";
  // eslint-disable-next-line no-control-regex -- strips ANSI colour sequences
  const line = message.replace(/\u001b\[[0-9;]*m/g, "").split("\n").find((l) => l.trim()) ?? "";
  const capped = line.trim().length > 160 ? `${line.trim().slice(0, 157)}...` : line.trim();
  return capped.replace(/\|/g, "\\|").replace(/`/g, "'");
}

function walk(suite: Suite, path: string[]): void {
  const titlePath = suite.title && !suite.title.endsWith(".ts") ? [...path, suite.title] : path;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      if (t.status !== "flaky" && t.status !== "unexpected") continue;
      const row: Row = {
        project: t.projectName,
        where: `${spec.file}:${spec.line}`,
        title: [...titlePath, spec.title].join(" › ").replace(/\|/g, "\\|"),
        attempts: t.results.length,
        error: firstErrorLine(t.results),
      };
      (t.status === "flaky" ? flaky : failed).push(row);
    }
  }
  for (const child of suite.suites ?? []) walk(child, titlePath);
}
for (const suite of report.suites) walk(suite, []);

const { expected, unexpected, skipped, duration } = report.stats;
const out: string[] = [
  heading,
  "",
  "| Passed | Flaky | Failed | Skipped | Duration |",
  "| ---: | ---: | ---: | ---: | ---: |",
  `| ${expected} | ${flaky.length} | ${unexpected} | ${skipped} | ${Math.round(duration / 1000)}s |`,
  "",
];

function table(title: string, rows: Row[]): void {
  if (!rows.length) return;
  out.push(
    `**${title}**`,
    "",
    "| Project | Test | Location | Attempts | First error |",
    "| --- | --- | --- | ---: | --- |",
    ...rows.map((r) => `| ${r.project} | ${r.title} | \`${r.where}\` | ${r.attempts} | ${r.error} |`),
    "",
  );
}
table("Flaky: failed, then passed on retry. Fix the cause; a retry only hides it.", flaky);
table("Failed", failed);
if (!flaky.length && !failed.length) out.push("No flaky or failed tests.", "");

console.log(out.join("\n"));
