import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { openApp, tab } from "./helpers.js";
import { healthBrief } from "../src/lib/personHealth.js";
import { DEFAULT_DATA } from "../src/constants/defaultData.js";

// v2.88.0 (F11, P1 privacy, Architect 2 Dec 06:50): personal health details were hard-coded in prompt text in this PUBLIC
// repo (Help Me ×2, Food Checker ×2, list photo/bulk prompts, the re-rate prompt, Home placeholders). The prompt context is
// now built at runtime from the person's own record (lib/personHealth.js). Guard: no known personal health values in src/.
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
// values and phrases that identify JC's or Becks's health (from the old prompts); generic words like "statin" alone are fine
const PERSONAL = /TSH\s*\(?\s*\d|HbA1c\s*\d|\bLDL\s*\d|\bHDL\s*\d|eGFR\s*\d|Cholesterol\s*(Ratio\s*)?\d|Triglycerides\s*\d|Non-HDL\s*\d|male 49|female 48|Levothyroxine\s*200|Statin\s*20\s*mg|Atorvastatin\s*20|suspected FH|Perimenopausal, citalopram|Portfolio Diet framework/i;
// v2.90.1 (Architect 2 Dec 09:45): the guard covers src/constants/ too — the empty-database seed (defaultData.js) is neutral now.
const EXEMPT = new Set([]);

test("guard: no personal health values in any source file used to build prompts (src/)", () => {
  const hits = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(jsx?|mjs)$/.test(e.name) && !EXEMPT.has(p)) fs.readFileSync(p, "utf8").split("\n").forEach((l, i) => { const m = PERSONAL.exec(l); if (m) hits.push(p + ":" + (i + 1) + " " + m[0]); }); });
  walk("src");
  expect(hits).toEqual([]);
});

test("unit: the health line comes from the record (age, sex, latest bloods, medicines, profile) — never the HRT log", () => {
  const p = { profile: { sex: "Female", age: 52 }, bloods: [{ date: "2026-01-01", tests: { ldl: 2.0 } }, { date: "2026-11-01", tests: { ldl: 3.1, hba1c: 39, tsh: "" } }],
    meds: [{ name: "Tablet A", dosage: "10mg", active: true }, { name: "Old tablet", active: false }, { name: "Creatine", type: "supplement", active: true }], healthProfile: "Hypothyroid", hrt: [{ name: "Gel X" }] };
  expect(healthBrief(p)).toBe("Female, age 52; latest bloods (2026-11-01): ldl 3.1, hba1c 39; medicines: Tablet A 10mg; health profile: Hypothyroid");
  expect(healthBrief({})).toBe("no health details recorded");
  expect(healthBrief(p)).not.toContain("Gel X");
});

test("Help Me photo: the request carries the person's OWN record (synthetic), not hard-coded values", async ({ page }) => {
  await openApp(page);
  const bodies = [];
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/"type":"image"/.test(t)) return r.fallback(); bodies.push(t); return r.fallback(); });
  await tab(page, "My Eating");
  await page.getByRole("button", { name: /^dinner$/i }).last().click();
  await page.getByTestId("help-take").locator("input").setInputFiles(PNG);
  await expect.poll(() => bodies.length).toBeGreaterThan(0);
  const text = JSON.parse(bodies[0]).messages[0].content.find((c) => c.type === "text").text;
  expect(text).toMatch(/Health: [^.]*latest bloods/);                                  // from the (synthetic) record
  for (const old of ["TSH 14.2", "HbA1c 43", "LDL 7.2", "male 49", "statin 20mg", "Total Cholesterol 9.6"]) expect(text).not.toContain(old);   // the old hard-coded values
});

test("v2.90.1: the empty-database seed is neutral — names only, no birth dates, medicines, bloods, body data or programmes", () => {
  for (const k of ["jc", "becks"]) {
    const p = DEFAULT_DATA[k];
    expect(p.profile.dob).toBeUndefined(); expect(p.profile.age).toBe(""); expect(p.profile.notes).toBe("");
    expect(p.meds).toEqual([]); expect(p.bloods).toEqual([]); expect(p.body.weight).toEqual([]);
    expect(Object.values(p.exercises).flat()).toEqual([]);
  }
});
