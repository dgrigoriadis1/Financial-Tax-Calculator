// Fails if any table created in supabase/migrations lacks row-level security,
// or has no policy scoped to the signed-in user (auth.uid()).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = new URL("../supabase/migrations/", import.meta.url).pathname;
const sql = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(dir, f), "utf8"))
  .join("\n")
  .toLowerCase();

const created = [...sql.matchAll(/create table (?:if not exists )?(?:public\.)?([a-z_][a-z0-9_]*)/g)].map((m) => m[1]);

const noRls = created.filter(
  (t) => !new RegExp(`alter table (?:public\\.)?${t} enable row level security`).test(sql),
);

// Each `create policy ... on <table> ... ;` statement, keyed by table.
const policies = [...sql.matchAll(/create policy [^;]*? on (?:public\.)?([a-z_][a-z0-9_]*)([^;]*);/g)];
const noUserPolicy = created.filter(
  (t) => !policies.some(([, table, body]) => table === t && /auth\.uid\(\)/.test(body)),
);

const problems = [];
if (noRls.length) problems.push(`Row-level security is missing on: ${noRls.join(", ")}`);
if (noUserPolicy.length) problems.push(`No policy scoped to auth.uid() on: ${noUserPolicy.join(", ")}`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Row-level security and user-scoped policies on all ${created.length} tables: ${created.join(", ")}`);
