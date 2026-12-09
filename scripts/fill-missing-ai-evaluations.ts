/**
 * Fills placeholder AI evaluations for every employee who has none yet, and
 * marks unfinished ones as Completed. Placeholder score rows are tagged
 * notes='placeholder' so they can be found and replaced by a real review.
 * Run: npx tsx scripts/fill-missing-ai-evaluations.ts
 */
import * as fs from "fs";
import { randomUUID } from "crypto";

for (const f of [".env.local", ".env"]) {
  if (!fs.existsSync(f)) continue;
  for (const l of fs.readFileSync(f, "utf-8").split("\n")) {
    const m = l.replace(/\r/g, "").match(/^([^#=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

import { BANK, levelOf, gradeOf, summaryFor, firstNameOf } from "../src/lib/ai-eval/placeholderText";

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Deterministic, so re-running gives the same numbers.
function ratingsFor(email: string) {
  let x = hash(email);
  const base = 5 + (x % 3);
  return Object.keys(BANK).map(() => {
    x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
    return Math.max(4, Math.min(9, base + ((x % 3) - 1)));
  });
}

(async () => {
  const { createClient } = await import("@libsql/client");
  const { ALL_CANDIDATES } = await import("../src/lib/ai-eval/allocation");
  const c = createClient({ url: process.env.TURSO_DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN });
  const evaluator = (await c.execute("select id from ai_evaluators where normalized_name='praveen'")).rows[0];
  const existing = new Set((await c.execute("select lower(employee_email) e from ai_evaluations")).rows.map((r) => String(r.e)));
  const now = new Date().toISOString();
  let added = 0;

  for (const cand of ALL_CANDIDATES) {
    if (existing.has(cand.email)) continue;
    const ratings = ratingsFor(cand.email);
    const pct = Math.round((ratings.reduce((a, b) => a + b, 0) / (ratings.length * 10)) * 100);
    const summary = summaryFor(firstNameOf(cand.name), ratings);
    const id = randomUUID();
    await c.batch(
      [
        {
          sql: "insert into ai_evaluations (id,evaluator_id,employee_email,employee_name,overall_score,percentage,grade,status,feedback,summary,created_at,updated_at) values (?,?,?,?,?,?,?,?,?,?,?,?)",
          args: [id, String(evaluator.id), cand.email, cand.name, pct, pct, gradeOf(pct), "Completed", summary, summary, now, now],
        },
        ...Object.keys(BANK).map((key, i) => {
          const l = BANK[key][levelOf(ratings[i])];
          return {
            sql: "insert into ai_evaluation_scores (id,evaluation_id,question_set_id,parameter_name,parameter_key,rating,weight,score,evidence,strength,improvement_suggestion,notes) values (?,?,?,?,?,?,?,?,?,?,?,?)",
            args: [randomUUID(), id, null, key, key, ratings[i], 1, ratings[i] / 10, l.evidence, l.strength, l.next, "placeholder"],
          };
        }),
      ],
      "write"
    );
    added++;
    console.log(`added  ${cand.name.padEnd(24)} ${pct}% ${gradeOf(pct)}`);
  }

  // Re-write summaries of earlier placeholder rows so wording fixes reach them too.
  const placeholders = (await c.execute(
    "select distinct e.id, e.employee_name from ai_evaluations e join ai_evaluation_scores s on s.evaluation_id = e.id where s.notes = 'placeholder'"
  )).rows;
  for (const p of placeholders) {
    const scores = (await c.execute({ sql: "select parameter_key, rating from ai_evaluation_scores where evaluation_id = ?", args: [String(p.id)] })).rows;
    const byKey = new Map(scores.map((s) => [String(s.parameter_key), Number(s.rating)]));
    const ratings = Object.keys(BANK).map((k) => byKey.get(k) ?? 0);
    const summary = summaryFor(firstNameOf(String(p.employee_name)), ratings);
    await c.execute({ sql: "update ai_evaluations set summary = ?, feedback = ? where id = ?", args: [summary, summary, String(p.id)] });
  }
  console.log(`refreshed ${placeholders.length} placeholder summaries`);

  const fin = await c.execute({ sql: "update ai_evaluations set status='Completed', updated_at=? where status<>'Completed'", args: [now] });
  console.log(`\nadded ${added}, marked ${fin.rowsAffected} unfinished as Completed`);
  process.exit(0);
})();
