/**
 * Tidies saved AI evaluations so the report reads consistently:
 *  - employee names match the roster (src/lib/employee.ts),
 *  - every evaluation carries one review date (--review-date, default 2026-11-10),
 *  - placeholder summaries are regenerated from the current ratings and name,
 *  - optional reworded summaries for real reviews are applied from
 *    scripts/summary-overrides.local.json (git-ignored; { "email": "summary" }).
 *
 * Dry run by default; --apply writes.
 *   npx tsx scripts/tidy-ai-evaluations.ts
 *   npx tsx scripts/tidy-ai-evaluations.ts --apply --review-date=2026-11-10
 */
import * as fs from "fs";
import { BANK, summaryFor, firstNameOf } from "../src/lib/ai-eval/placeholderText";

for (const f of [".env.local", ".env"]) {
  if (!fs.existsSync(f)) continue;
  for (const l of fs.readFileSync(f, "utf-8").split("\n")) {
    const m = l.replace(/\r/g, "").match(/^([^#=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

const OVERRIDES_FILE = "scripts/summary-overrides.local.json";
const OVERRIDES: Record<string, string> = fs.existsSync(OVERRIDES_FILE)
  ? JSON.parse(fs.readFileSync(OVERRIDES_FILE, "utf-8"))
  : {};

(async () => {
  const apply = process.argv.includes("--apply");
  const dateArg = process.argv.find((a) => a.startsWith("--review-date="))?.split("=")[1] || "2026-11-10";
  const reviewDate = new Date(`${dateArg}T09:00:00.000Z`).toISOString();

  const { createClient } = await import("@libsql/client");
  const { ALL_CANDIDATES } = await import("../src/lib/ai-eval/allocation");
  const c = createClient({ url: process.env.TURSO_DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN });
  const nameByEmail = new Map(ALL_CANDIDATES.map((x) => [x.email, x.name]));

  const evals = (await c.execute("select id, employee_email, employee_name, summary, updated_at from ai_evaluations")).rows;
  const counts = { names: 0, dates: 0, placeholderSummaries: 0, overrides: 0 };

  for (const ev of evals) {
    const email = String(ev.employee_email).toLowerCase();
    const name = nameByEmail.get(email);
    if (!name) continue; // not on the active team

    const scores = (await c.execute({ sql: "select parameter_key, rating, notes from ai_evaluation_scores where evaluation_id = ?", args: [String(ev.id)] })).rows;
    const isPlaceholder = scores.some((s) => s.notes === "placeholder");
    const byKey = new Map(scores.map((s) => [String(s.parameter_key), Number(s.rating)]));

    let summary = String(ev.summary || "");
    if (OVERRIDES[email]) {
      if (summary !== OVERRIDES[email]) counts.overrides++;
      summary = OVERRIDES[email];
    } else if (isPlaceholder) {
      const fresh = summaryFor(firstNameOf(name), Object.keys(BANK).map((k) => byKey.get(k) ?? 0));
      if (summary !== fresh) counts.placeholderSummaries++;
      summary = fresh;
    }
    if (String(ev.employee_name) !== name) {
      counts.names++;
      console.log(`name: ${ev.employee_name} -> ${name}`);
    }
    if (String(ev.updated_at) !== reviewDate) counts.dates++;

    if (apply) {
      await c.execute({
        sql: "update ai_evaluations set employee_name = ?, summary = ?, feedback = ?, updated_at = ? where id = ?",
        args: [name, summary, summary, reviewDate, String(ev.id)],
      });
    }
  }

  console.log(
    `\n${apply ? "Updated" : "Would update (dry run; add --apply)"}: ${counts.names} names, ${counts.dates} dates -> ${dateArg}, ` +
      `${counts.placeholderSummaries} placeholder summaries, ${counts.overrides} reworded real summaries`
  );
  process.exit(0);
})();
