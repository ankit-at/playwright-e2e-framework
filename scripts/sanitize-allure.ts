/**
 * Prepares Allure results for PUBLIC publishing (GitHub Pages): keeps only the
 * attachment types the suite attaches on purpose and removes the rest, both the
 * files and their references in the results.
 *
 *   tsx scripts/sanitize-allure.ts allure-results
 *
 * Kept: JSON and plain text (booking.json, products.json, axe-*.json,
 * perf-summary.txt, stdout of setup/teardown). Removed: everything else, such
 * as screenshots, videos, traces, HTML and the Markdown "error-context" Playwright
 * attaches to failures. Normal CI records no screenshots or traces and skips
 * the error-context page snapshot already (playwright.config.ts); this is the
 * second line of defence if someone turns them on.
 */
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const KEEP = new Set(["application/json", "text/plain"]);

type Attachment = { name: string; source: string; type: string };
type Step = { attachments?: Attachment[]; steps?: Step[] };

const dir = process.argv[2] ?? "allure-results";
const files = readdirSync(dir);
const kept = new Set<string>();
let removed = 0;

function filter(node: Step): void {
  if (node.attachments) {
    node.attachments = node.attachments.filter((a) => {
      if (KEEP.has(a.type)) {
        kept.add(a.source);
        return true;
      }
      removed++;
      return false;
    });
  }
  node.steps?.forEach(filter);
}

for (const f of files.filter((n) => n.endsWith("-result.json") || n.endsWith("-container.json"))) {
  const p = path.join(dir, f);
  const data = JSON.parse(readFileSync(p, "utf8")) as Step & { befores?: Step[]; afters?: Step[] };
  filter(data);
  data.befores?.forEach(filter);
  data.afters?.forEach(filter);
  writeFileSync(p, JSON.stringify(data));
}

// Delete every attachment file nothing references any more.
let deleted = 0;
for (const f of files.filter((n) => n.includes("-attachment"))) {
  if (!kept.has(f)) {
    rmSync(path.join(dir, f));
    deleted++;
  }
}
console.log(`sanitize-allure: kept ${kept.size} attachments, removed ${removed} references and ${deleted} files.`);
