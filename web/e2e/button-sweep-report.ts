import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildReport, summaryMarkdown, type Report, type SizePart } from "./button-sweep-lib";

/** Where the button sweep writes: one part per size while it runs, then report.json and summary.md. CI uploads it. */
export const REPORT_DIR = join(__dirname, "..", "test-results", "button-sweep");

/** Merges every size's part into report.json and summary.md. Safe to call more than once; the last call wins. */
export function writeReport(dir = REPORT_DIR): Report {
  mkdirSync(dir, { recursive: true });
  const parts: SizePart[] = existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => /^part-.+\.json$/.test(f))
        .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as SizePart)
    : [];
  const report = buildReport(parts);
  writeFileSync(join(dir, "report.json"), JSON.stringify(report, null, 1));
  writeFileSync(join(dir, "summary.md"), parts.length ? summaryMarkdown(report) : "# Button sweep\n\nNo size finished its survey, so there is nothing to report. See the CI log.\n");
  return report;
}
