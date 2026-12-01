import { test, expect } from "@playwright/test";
import { scrub, counts, DEMO_LINES } from "../scripts/make-lookaround.mjs";
import { makeFixture } from "../scripts/make-fixture.mjs";

// v2.74.1 (Architect 1 Dec 09:05 D2/D3): the demo snapshot is a WHITELIST — no My Health at all, no free text (demo lines
// instead), user-typed food names generic, one person. Synthetic data with planted health and free text.
test("the demo scrub drops all health data and free text", () => {
  const f = makeFixture(), d = JSON.parse(f["dashboard:data"]), p = d.jc;
  p.meds = [{ name: "SECRET-MED", dose: "5mg" }]; p.bloods = [{ date: "2026-11-01", tests: { tsh: 2 } }]; p.vitals = [{ bp: "120/80" }];
  p.hrt = [{ x: 1 }]; p.symptoms = [{ s: "SECRET-SYMPTOM" }]; p.healthNotes = "SECRET-NOTE"; p.onboarding = { conditions: "SECRET-COND" };
  p.profile = { ...p.profile, notes: "SECRET-PROFILE", dob: "1970-01-01" };
  const ex = Object.values(p.exercises).flat()[0]; ex.notes = "SECRET-EXNOTE"; ex.prog[0].note = "SECRET-PROGNOTE";
  f["dashboard:data"] = JSON.stringify(d);
  f["comment:jc:" + ex.name + ":3"] = "SECRET-COMMENT";
  f.journal_jc = JSON.stringify([{ text: "SECRET-JOURNAL" }]);
  f["eat_children:jc:2026-11-29"] = JSON.stringify({ v: 1, children: { c_1: { parentId: "b_0", date: "2026-11-30", slot: "b", notes: "SECRET-EATNOTE", variations: { text: "SECRET-VAR" }, snapshot: { name: "SECRET-FOOD", kcal: 300 }, nutrition: { kcal: 300 } } }, empty: [], notes: { x: "SECRET-WEEKNOTE" } });
  const { out } = scrub(f), all = JSON.stringify(out), c = counts(out);
  expect(all).not.toMatch(/SECRET|1970-01-01|becks|Porridge/i);
  expect(c.people).toBe(1); expect(c.healthFields).toBe(0);
  expect(DEMO_LINES).toContain(out["comment:jc:" + ex.name + ":3"]);
  const kids = JSON.parse(out["eat_children:jc:2026-11-29"]).children;
  expect(kids.c_1.snapshot.name).toBe("Breakfast 1"); expect(kids.c_1.nutrition.kcal).toBe(300);
  expect(JSON.parse(out.custom_breakfasts)[0].name).toBe("Breakfast 1");
});
