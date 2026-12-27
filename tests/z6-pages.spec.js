import { put as fbPut } from "./fbnext-helpers.js";   // Z8: synthetic Weekly Defaults for the change 13 crop
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { openApp, tab } from "./helpers.js";
test.use({ locale: "en-GB", timezoneId: "Europe/London" });   // Z6 review 12: UK dates (dd/mm/yyyy) in the shots

// Z6 G + E (Architect 25 Dec 22:30 / 23:10): axe (WCAG 2.0/2.1/2.2 A + AA) on every page, tab, form and dialog OPEN, in
// Slate and Classic blue, at 412 px on the synthetic emulator data. With SHOTDIR set it also saves the screenshot set
// (docs/screens/z6) and a coverage list; the footer (it names the owner) is hidden. 0 violations required.
const SHOTDIR = process.env.SHOTDIR;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DB = (k) => "http://127.0.0.1:9000/data/" + k + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const READY = (page) => page.getByText("Week ", { exact: false }).first().waitFor({ timeout: 20000 });
const btn = (page, rx) => page.locator("button:visible").filter({ hasText: rx }).first();
const byName = (page, rx) => page.getByRole("button", { name: rx }).first();

// page → list of [shot name, steps]; a step is a regex (click the first visible button whose text or name matches) or a function
const PLAN = {
  "Home": [["page", []], ["my-day", [/^My Day/]], ["recent-entries", [/^Recent Entries/]],
    ["setup-tab-2", [/My Profile/, (p) => p.locator('[data-keep="tabs"]:visible').nth(1).click()]], ["profile", [/My Profile/]], ["feedback-history", [/Feedback History/]],
    ["send-feedback", [(p) => p.locator("button:visible").filter({ hasText: /Send Feedback/ }).last().click()]]],   /* Z8 crops: the Send Feedback form (change 8) */
  "My Body": [["page", []], ["weigh-in-form", [(p) => p.locator('[data-variant="tile"][aria-label="📋 Log"]').first().click()]], ["weight-progress", [/Progress$/]],
    ["measurements", [(p) => byName(p, /^Measurements$/).click()]], ["measurement-log", [(p) => byName(p, /^Measurements$/).click(), (p) => p.locator('[data-variant="log"]:visible').first().click()]],
    ["add-measurement", [(p) => byName(p, /^Measurements$/).click(), /Add Body Measurement/]]],
  "My Exercise": [["page", [(p) => byName(p, /^Sun$/).click()]], ["progress", [(p) => byName(p, /^Sun$/).click(), /Progress$/]],
    ["log-form", [(p) => byName(p, /^Sun$/).click(), (p) => p.getByRole("button", { name: "📋 Log", exact: true }).first().click()]],
    ["add-exercise", [(p) => byName(p, /^Sun$/).click(), /\+ Add Exercise/]], ["week-tab-mon", [(p) => byName(p, /^Mon$/).click()]],
    /* Z8 crops: viewed entry (Edit/Close, change 20) and Show Feedback (change 7) */
    ["viewed-entry", [(p) => byName(p, /^Sun$/).click(), /Progress$/, (p) => p.locator('[data-variant="open"]:visible').first().click()]],
    /* Z8 change 20 crop: the log form's Save / Cancel without the floating Save bar over them (hidden for the shot only) */
    ["log-form-nofloat", [(p) => byName(p, /^Sun$/).click(), (p) => p.getByRole("button", { name: "📋 Log", exact: true }).first().click(), (p) => p.addStyleTag({ content: '[data-testid="floating-save"] { display: none !important; }' })]],
    ["show-feedback", [(p) => byName(p, /^Sun$/).click(), /Show Feedback$/]]],
  "My Eating": [["page", []], ["add-dinner-sheet", [(p) => p.getByTestId("picker-trigger").filter({ hasText: /Add dinner/ }).first().click()]],
    ["update-lists", [/Update Eating Lists/]], ["copy-day", [/Copy Day/]], ["help-what-to-eat", [(p) => p.locator('[data-variant="select"]:visible').filter({ hasText: /^breakfast$/ }).first().click()]],
    ["week", [(p) => p.getByRole("button", { name: "Week", exact: true }).first().click()]], ["day-breakdown", [/Full Breakdown/]],
    /* Z8 crops: meal selection form (changes 8/9/22), Copy Week, Show Feedback, "Adding for …" (change 23) */
    ["meal-form", [(p) => p.getByTestId("picker-trigger").filter({ hasText: /Add dinner/ }).first().click(), (p) => p.getByTestId("picker-results").locator("[role=option]").first().click()]],
    ["copy-week", [(p) => p.getByRole("button", { name: "Week", exact: true }).first().click(), /Copy Week/]],
    ["show-feedback", [(p) => p.getByRole("button", { name: "Week", exact: true }).first().click(), /Show Feedback$/]],
    ["adding-for", [(p) => p.getByTestId("picker-trigger").filter({ hasText: /Add dinner/ }).first().click(), /Not in my list/]]],
  "My Shop": [["page", []], ["shopping-generator", [/Shopping Generator/]],
    /* Z8 change 13 crop: one shopping-list item ticked as a Weekly Default (synthetic) */
    ["weekly-defaults", [async (p) => { await fbPut("shop_defaults", ["Synthetic oats", "Synthetic milk"]); await p.reload(); await p.getByRole("button", { name: "My Shop", exact: true }).click(); await p.getByText("Weekly Defaults", { exact: true }).waitFor(); }]]],   // synthetic defaults (as tests/v21390)
  "My Health": [["page", []], ["tab-2", [(p) => p.locator('[data-testid^="health-tab-"]').nth(1).click()]], ["tab-3", [(p) => p.locator('[data-testid^="health-tab-"]').nth(2).click()]],
    ["tab-4", [(p) => p.locator('[data-testid^="health-tab-"]').nth(3).click()]], ["med-form", [(p) => p.locator('[data-testid^="health-tab-"]').nth(2).click(), /^\+ ?Add/]],
    /* Z8: the pilot tabs (flag usePilotFeatures, on for build), for change 21 (symptom cards) */
    ["symptoms", [(p) => p.getByTestId("health-tab-symptoms").click()]], ["hrt", [(p) => p.getByTestId("health-tab-hrt").click()]], ["gp-prep", [(p) => p.getByTestId("health-tab-gp").click()]]],
  "Settings": [["page", []]],
};

async function hideFooter(page) {
  await page.evaluate(() => { document.querySelectorAll("*").forEach((el) => { if (el.children.length === 0 && /Created by/.test(el.textContent || "")) { (el.closest("footer") || el.parentElement).style.visibility = "hidden"; } }); });
}
// Z8 evidence (UI_CHANGES_v2 §Evidence): with BOXDIR set, every visible element's box (x, y, width, height, page coordinates)
// is saved per state, keyed by its DOM path, so two versions can be compared element by element (tests/z8-boxdiff.mjs).
async function dumpBoxes(page, name) {
  if (!process.env.BOXDIR) return;
  const boxes = await page.evaluate(() => {
    const out = {}, path = (el) => { const p = []; for (let e = el; e && e !== document.body; e = e.parentElement) { const i = Array.prototype.indexOf.call(e.parentElement.children, e); p.unshift(e.tagName.toLowerCase() + ":" + i); } return p.join("/"); };
    document.querySelectorAll("body *").forEach((el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return; const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") return;
      out[path(el)] = { x: Math.round((r.left + scrollX) * 10) / 10, y: Math.round((r.top + scrollY) * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, t: el.tagName.toLowerCase(), txt: (el.children.length === 0 ? (el.textContent || "") : (el.getAttribute("aria-label") || "")).trim().slice(0, 40) }; });
    return out; });
  fs.writeFileSync(process.env.BOXDIR + "/" + name + ".json", JSON.stringify(boxes));
}
async function step(page, s) { if (typeof s === "function") await s(page); else await btn(page, s).click({ timeout: 4000 }); await page.waitForTimeout(450); }
async function goPage(page, name) {
  await page.reload(); await page.getByText("Week ", { exact: false }).first().waitFor({ timeout: 20000 });
  if (name === "Settings") await page.locator('[data-keep="header"]').first().click(); else await tab(page, name);
  await page.waitForTimeout(400);
}

for (const theme of ["slate", "classic"]) {
  test("Z6 axe + screens (" + theme + "): every page, tab, form and dialog open — 0 violations", async ({ page }) => {
    test.setTimeout(600000);
    await page.setViewportSize({ width: 412, height: 915 });
    await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ usePilotFeatures: true })));   // Z8: pilot tabs reachable
    await openApp(page, "jc");
    page.setDefaultTimeout(6000);   // a state that can't be reached is reported, not waited on
    const violations = [], coverage = [];
    try {
      if (theme === "slate") await fetch(DB("user_colour_jc"), { method: "DELETE", headers: H });
      for (const [pg, shots] of Object.entries(PLAN)) {
        for (const [shot, steps] of shots) {
          const name = theme + "--" + pg.replace(/ /g, "") + "--" + shot;
          if (process.env.Z6_ONLY && !new RegExp(process.env.Z6_ONLY).test(name)) continue;   // debugging: one state
          try {
            await goPage(page, pg);
            for (const s of steps) await step(page, s);
          } catch (e) { if (process.env.Z6_DETAIL) console.log("STEPERR " + name + " " + String(e.message || e).split("\n").slice(0, 12).join(" | ")); coverage.push(name + ": NOT REACHED (" + String(e.message || e).split("\n")[0].slice(0, 90) + ")"); continue; }
          const v = (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations;
          v.forEach((x) => violations.push(name + " · " + x.id + " ×" + x.nodes.length + " e.g. " + x.nodes[0].html.slice(0, 110)));
          if (process.env.Z6_DETAIL) v.forEach((x) => x.nodes.forEach((n) => console.log("AXE " + name + " " + x.id + " | " + n.html.slice(0, 160) + " | " + JSON.stringify((n.any[0] || n.all[0] || {}).data || {}).slice(0, 160))));
          coverage.push(name + ": ok" + (v.length ? " (" + v.length + " axe)" : ""));
          if (SHOTDIR) { await hideFooter(page); await page.screenshot({ path: SHOTDIR + "/" + name + ".png", fullPage: true, animations: "disabled", caret: "hide" }); } await dumpBoxes(page, name);
        }
      }
      if (theme === "classic" && !process.env.Z6_ONLY) {
        const extra = async (name, fn) => {
          try { await fn(); } catch (e) { coverage.push(name + ": NOT REACHED (" + String(e.message || e).split("\n")[0].slice(0, 90) + ")"); return; }
          const v = (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations;
          v.forEach((x) => violations.push(name + " · " + x.id + " ×" + x.nodes.length + " e.g. " + x.nodes[0].html.slice(0, 110)));
          coverage.push(name + ": ok" + (v.length ? " (" + v.length + " axe)" : ""));
          if (SHOTDIR) { await hideFooter(page); await page.screenshot({ path: SHOTDIR + "/" + name + ".png", fullPage: true, animations: "disabled", caret: "hide" }); } await dumpBoxes(page, name);
        };
        // Becks's tab on Home: the person switch is unchanged
        await extra("classic--Home--second-person-tab", async () => { await goPage(page, "Home"); await page.getByTestId("person-tabs").getByRole("button").nth(1).click(); await page.waitForTimeout(600); });
      }
      if (SHOTDIR) fs.writeFileSync(SHOTDIR + "/coverage-" + theme + ".txt", coverage.join("\n") + "\n\nAXE:\n" + violations.join("\n") + "\n");
      expect.soft(coverage.filter((c) => /NOT REACHED/.test(c)), "states not reached").toEqual([]);
      expect(violations).toEqual([]);
    } finally { await fetch(DB("user_colour_jc"), { method: "PUT", headers: H, body: JSON.stringify("blue") }); }
  });
}

test("Z6 axe + screens: the empty state (no data) of every page — 0 violations", async ({ page }) => {
  test.setTimeout(300000);
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page, "jc");
  page.setDefaultTimeout(6000);
  const violations = [], coverage = [];
  const extra = async (name, fn) => {
    try { await fn(); } catch (e) { coverage.push(name + ": NOT REACHED (" + String(e.message || e).split("\n")[0].slice(0, 90) + ")"); return; }
    const v = (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations;
    v.forEach((x) => violations.push(name + " · " + x.id + " ×" + x.nodes.length + " e.g. " + x.nodes[0].html.slice(0, 110)));
    coverage.push(name + ": ok" + (v.length ? " (" + v.length + " axe)" : ""));
    if (SHOTDIR) { await hideFooter(page); await page.screenshot({ path: SHOTDIR + "/" + name + ".png", fullPage: true, animations: "disabled", caret: "hide" }); } await dumpBoxes(page, name);
  };
  // empty states: the same synthetic account with its section emptied, then put back
        const KEY = DB("dashboard:data"), orig = await (await fetch(KEY, { headers: H })).json();
        try {
          const d = JSON.parse(orig); const KEEP = ["profile", "onboarding", "healthProfile", "goal"];   // "no data": every list emptied, the set-up kept
          for (const [k, v] of Object.entries(d.jc || {})) if (!KEEP.includes(k)) d.jc[k] = Array.isArray(v) ? [] : (v && typeof v === "object") ? Object.fromEntries(Object.entries(v).map(([kk, vv]) => [kk, Array.isArray(vv) ? [] : (vv && typeof vv === "object") ? {} : vv])) : v;
          await fetch(KEY, { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(d)) });
          for (const pg of ["Home", "My Body", "My Exercise", "My Eating", "My Shop", "My Health"]) {
            await extra("classic--" + pg.replace(/ /g, "") + "--empty", async () => {
              await page.reload(); await page.getByRole("button", { name: "Home", exact: true }).first().waitFor({ timeout: 20000 }); await page.waitForTimeout(800);
              const dlg = page.getByRole("dialog");
              if (await dlg.count()) {   // a new account first sees the goal dialog: shoot it once, then close it
                if (pg === "Home") { await hideFooter(page); if (SHOTDIR) await page.screenshot({ path: SHOTDIR + "/classic--Home--empty-goal-dialog.png", fullPage: true, animations: "disabled" });
                  const v = (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations; v.forEach((x) => violations.push("classic--Home--empty-goal-dialog · " + x.id + " ×" + x.nodes.length)); coverage.push("classic--Home--empty-goal-dialog: ok" + (v.length ? " (" + v.length + " axe)" : "")); }
                await dlg.getByRole("button", { name: /later|not now|skip/i }).first().click().catch(() => page.keyboard.press("Escape"));
                await page.waitForTimeout(500);
              }
              await tab(page, pg); await page.waitForTimeout(600);
            });
          }
        } finally { await fetch(KEY, { method: "PUT", headers: H, body: JSON.stringify(orig) }); }
  if (SHOTDIR) fs.writeFileSync(SHOTDIR + "/coverage-empty.txt", coverage.join("\n") + "\n\nAXE:\n" + violations.join("\n") + "\n");
  expect.soft(coverage.filter((c) => /NOT REACHED/.test(c)), "states not reached").toEqual([]);
  expect(violations).toEqual([]);
});
