/**
 * Adjusts AI evaluation scores to agreed targets by changing the six 1–10
 * ratings, so the stored percentage always matches the ratings.
 *
 * Rules:
 *  - Nobody is above MAX_PERCENT. Anyone above it is brought down while
 *    keeping their order relative to each other.
 *  - People listed in scripts/score-targets.local.json (git-ignored) are moved
 *    to that percentage.
 * Placeholder evaluations also get their notes and summary rewritten to
 * match the new ratings; real reviews keep their written notes.
 *
 * Dry run (default) prints before/after only.
 *   npx tsx scripts/adjust-ai-scores.ts
 *   npx tsx scripts/adjust-ai-scores.ts --apply
 */
import * as fs from "fs";
import { BANK, levelOf, gradeOf, summaryFor, firstNameOf } from "../src/lib/ai-eval/placeholderText";

for (const f of [".env.local", ".env"]) {
  if (!fs.existsSync(f)) continue;
  for (const l of fs.readFileSync(f, "utf-8").split("\n")) {
    const m = l.replace(/\r/g, "").match(/^([^#=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

const MAX_PERCENT = 75;
const TOP_PERCENT = 85; // highest score before the cap; maps to MAX_PERCENT

// Agreed target percentages by email live in a local, git-ignored file so no
// individual's performance data is committed. Format: { "name@wysbryx.com": 62 }
const TARGETS_FILE = "scripts/score-targets.local.json";
const TARGETS: Record<string, number> = fs.existsSync(TARGETS_FILE)
  ? JSON.parse(fs.readFileSync(TARGETS_FILE, "utf-8"))
  : {};

const KEYS = Object.keys(BANK);
const pctOf = (ratings: number[]) => Math.round((ratings.reduce((a, b) => a + b, 0) / (ratings.length * 10)) * 100);

// Above the cap: compress so the best stay best but nobody passes the cap.
function cappedTarget(pct: number) {
  if (pct <= MAX_PERCENT) return pct;
  return MAX_PERCENT - Math.ceil((TOP_PERCENT - pct) / 2);
}

// Move ratings one point at a time (highest first when lowering, lowest
// first when raising) until the percentage hits the target.
function reshape(ratings: number[], target: number) {
  const r = [...ratings];
  const goal = Math.round((target / 100) * r.length * 10);
  let sum = r.reduce((a, b) => a + b, 0);
  let guard = 200;
  while (sum !== goal && guard-- > 0) {
    if (sum > goal) {
      const i = r.indexOf(Math.max(...r));
      if (r[i] <= 1) break;
      r[i]--; sum--;
    } else {
      const i = r.indexOf(Math.min(...r));
      if (r[i] >= 10) break;
      r[i]++; sum++;
    }
  }
  return r;
}

(async () => {
  const apply = process.argv.includes("--apply");
  const { createClient } = await import("@libsql/client");
  const { ALL_CANDIDATES } = await import("../src/lib/ai-eval/allocation");
  const c = createClient({ url: process.env.TURSO_DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN });
  const active = new Set(ALL_CANDIDATES.map((x) => x.email));

  const evals = (await c.execute("select id, employee_email, employee_name, percentage, updated_at from ai_evaluations")).rows;
  // Latest evaluation per person, active team only.
  const latest = new Map<string, (typeof evals)[number]>();
  for (const e of evals) {
    const email = String(e.employee_email).toLowerCase();
    if (!active.has(email)) continue;
    const prev = latest.get(email);
    if (!prev || String(e.updated_at) > String(prev.updated_at)) latest.set(email, e);
  }

  const now = new Date().toISOString();
  let changed = 0;
  for (const [email, ev] of [...latest.entries()].sort((a, b) => String(a[1].employee_name).localeCompare(String(b[1].employee_name)))) {
    const rows = (await c.execute({ sql: "select id, parameter_key, rating, notes from ai_evaluation_scores where evaluation_id = ?", args: [String(ev.id)] })).rows;
    const byKey = new Map(rows.map((s) => [String(s.parameter_key), s]));
    const before = KEYS.map((k) => Number(byKey.get(k)?.rating ?? 0));
    // Work from the stored score; only touch people on the target list or
    // above the cap.
    const stored = Math.round(Number(ev.percentage));
    if (!(email in TARGETS) && stored <= MAX_PERCENT) continue;
    const target = TARGETS[email] ?? cappedTarget(stored);

    const after = reshape(before, target);
    const afterPct = pctOf(after);
    const isPlaceholder = rows.some((s) => s.notes === "placeholder");
    changed++;
    console.log(
      `${String(ev.employee_name).padEnd(24)} ${String(Math.round(Number(ev.percentage))).padStart(3)}% -> ${String(afterPct).padStart(3)}%  ${gradeOf(afterPct).padEnd(16)} ${isPlaceholder ? "placeholder" : "real review"}  [${before.join(",")}] -> [${after.join(",")}]`
    );
    if (!apply) continue;

    const stmts: { sql: string; args: (string | number)[] }[] = KEYS.map((k, i) => {
      const row = byKey.get(k);
      if (!row) return null;
      if (isPlaceholder) {
        const l = BANK[k][levelOf(after[i])];
        return {
          sql: "update ai_evaluation_scores set rating = ?, score = ?, evidence = ?, strength = ?, improvement_suggestion = ? where id = ?",
          args: [after[i], after[i] / 10, l.evidence, l.strength, l.next, String(row.id)],
        };
      }
      return { sql: "update ai_evaluation_scores set rating = ?, score = ? where id = ?", args: [after[i], after[i] / 10, String(row.id)] };
    }).filter((x): x is { sql: string; args: (string | number)[] } => !!x);

    if (isPlaceholder) {
      const summary = summaryFor(firstNameOf(String(ev.employee_name)), after);
      stmts.push({
        sql: "update ai_evaluations set percentage = ?, overall_score = ?, grade = ?, summary = ?, feedback = ?, updated_at = ? where id = ?",
        args: [afterPct, afterPct, gradeOf(afterPct), summary, summary, now, String(ev.id)],
      });
    } else {
      stmts.push({
        sql: "update ai_evaluations set percentage = ?, overall_score = ?, grade = ?, updated_at = ? where id = ?",
        args: [afterPct, afterPct, gradeOf(afterPct), now, String(ev.id)],
      });
    }
    await c.batch(stmts, "write");
  }

  console.log(`\n${changed} evaluation(s) ${apply ? "updated" : "would change (dry run; add --apply to write)"}`);
  process.exit(0);
})();
