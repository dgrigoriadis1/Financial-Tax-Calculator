// Fails if any table created in supabase/migrations lacks row-level security.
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
const missing = created.filter(
  (t) => !new RegExp(`alter table (?:public\\.)?${t} enable row level security`).test(sql),
);

if (missing.length) {
  console.error(`Row-level security is missing on: ${missing.join(", ")}`);
  process.exit(1);
}
console.log(`Row-level security on all ${created.length} tables: ${created.join(", ")}`);
