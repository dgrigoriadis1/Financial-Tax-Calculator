// Fails if any table created in supabase/migrations lacks row-level security,
// or has no policy scoped to the signed-in user (auth.uid()).
// Exception: tables named on a "-- anna:public-reference" line hold public
// reference data (such as credit card products). They must still enable
// row-level security, and may only have read (select) policies, never write ones.
// Tables named on a "-- anna:anonymous-counts" line hold anonymous counts with
// no personal data and no user id. They must enable row-level security and may
// only have insert policies, so nobody can read them back through the app.
// Tables named on a "-- anna:function-only" line are touched only by a security
// definer database function. They must enable row-level security and have no
// policies and no grants at all, so nobody reaches them through the API.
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
const reference = new Set(
  [...sql.matchAll(/^--\s*anna:public-reference\s+(.+)$/gm)].flatMap((m) => m[1].split(/[\s,]+/).filter(Boolean)),
);

const anonymous = new Set(
  [...sql.matchAll(/^--\s*anna:anonymous-counts\s+(.+)$/gm)].flatMap((m) => m[1].split(/[\s,]+/).filter(Boolean)),
);

const functionOnly = new Set(
  [...sql.matchAll(/^--\s*anna:function-only\s+(.+)$/gm)].flatMap((m) => m[1].split(/[\s,]+/).filter(Boolean)),
);

const noRls = created.filter(
  (t) => !new RegExp(`alter table (?:public\\.)?${t} enable row level security`).test(sql),
);

// Each `create policy ... on <table> ... ;` statement, with its table and body.
const policies = [...sql.matchAll(/create policy [^;]*? on (?:public\.)?([a-z_][a-z0-9_]*)([^;]*);/g)].map(
  ([, table, body]) => ({ table, body }),
);
const noUserPolicy = created.filter(
  (t) => !reference.has(t) && !anonymous.has(t) && !functionOnly.has(t) && !policies.some((p) => p.table === t && /auth\.uid\(\)/.test(p.body)),
);
const writableReference = policies.filter(
  (p) => reference.has(p.table) && !/^\s*for select\b/.test(p.body),
);

const problems = [];
if (noRls.length) problems.push(`Row-level security is missing on: ${noRls.join(", ")}`);
if (noUserPolicy.length) problems.push(`No policy scoped to auth.uid() on: ${noUserPolicy.join(", ")}`);
if (writableReference.length)
  problems.push(`Public reference tables may only have read policies: ${writableReference.map((p) => p.table).join(", ")}`);
const readableAnonymous = policies.filter(
  (p) => anonymous.has(p.table) && !/^\s*for insert\b/.test(p.body),
);
if (readableAnonymous.length)
  problems.push(`Anonymous count tables may only have insert policies: ${readableAnonymous.map((p) => p.table).join(", ")}`);
const grantedReads = [...sql.matchAll(/grant ([a-z, ()_]+) on (?:table )?(?:public\.)?([a-z_][a-z0-9_]*) to/g)].filter(
  ([, privileges, table]) => anonymous.has(table) && /select|update|delete|all/.test(privileges),
);
if (grantedReads.length)
  problems.push(`Anonymous count tables may only be granted insert: ${grantedReads.map((m) => m[2]).join(", ")}`);
const functionOnlyPolicies = policies.filter((p) => functionOnly.has(p.table));
if (functionOnlyPolicies.length)
  problems.push(`Function-only tables may have no policies: ${functionOnlyPolicies.map((p) => p.table).join(", ")}`);
const functionOnlyGrants = [...sql.matchAll(/grant ([a-z, ()_]+) on (?:table )?(?:public\.)?([a-z_][a-z0-9_]*) to/g)].filter(
  ([, , table]) => functionOnly.has(table),
);
if (functionOnlyGrants.length)
  problems.push(`Function-only tables may have no grants: ${functionOnlyGrants.map((m) => m[2]).join(", ")}`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(
  `Row-level security on all ${created.length} tables; user-scoped policies on ${created.length - reference.size - anonymous.size - functionOnly.size}; read-only reference tables: ${[...reference].join(", ") || "none"}; insert-only anonymous counts: ${[...anonymous].join(", ") || "none"}; function-only: ${[...functionOnly].join(", ") || "none"}`,
);
