import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { currentWeek } from "../scripts/make-fixture.mjs";

// v2.131.0 (Architect 13 Dec 22:00, K4): Companion context — recency + one shared memory.
//  (a) JC's session feedback referred to his October holiday (6 weeks earlier) as if recent. Every Companion prompt now
//      carries today's date, dates / "N days/weeks ago" on its context items, and the rule: older than ~2 weeks is background
//      unless the person raises it.
//  (b) JC discussed swapping back to Squat Row in the Companion chat; session feedback didn't acknowledge it (the shared
//      memory kept only the last 2 chat exchanges, undated). Session feedback, eating feedback and the Home check-in now get
//      a dated summary of that person's OWN chat from the last 14 days (never the other person's).
// Synthetic data only.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const DAY = 864e5, NOW = Date.now(), CW = currentWeek();
const D = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date().getDay()];
const SECRET = "BECKS_PRIVATE_CHAT_77";
const iso = (ms) => new Date(ms).toISOString().split("T")[0];
async function seed(page) {
  const jc = [{ q: "I'm thinking of swapping back to Squat Row instead of the Seated Cable Row — thoughts?", a: "Squat Row is a good fit; swap it in on Sunday.", ts: NOW - 3 * DAY }];
  for (let i = 0; i < 6; i++) jc.push({ q: "Quick question number " + i + " about protein", a: "Answer " + i, ts: NOW - DAY + i * 60e3 });
  jc.unshift({ q: "Ancient chat about a marathon", a: "old", ts: NOW - 40 * DAY });
  await put("qa_history", { jc, becks: [{ q: "Becks asks " + SECRET, a: "Reply " + SECRET, ts: NOW - DAY }] });
  await put("journal_jc", [
    { id: "2", date: iso(NOW - 2 * DAY), text: "Good sleep, legs a bit stiff", mood: null, ts: new Date(NOW - 2 * DAY).toISOString() },
    { id: "1", date: iso(NOW - 42 * DAY), text: "Off on holiday to Portugal tomorrow", mood: null, ts: new Date(NOW - 42 * DAY).toISOString() },
  ]);
  const dash = await get("dashboard:data");
  dash.jc.exercises[D] = [{ name: "Seated Cable Row", exType: "weights", status: "consolidating", current: "49kg", reps: "12x3", sets: 3, prog: [{ wk: CW - 1, w: "49kg", r: "12x3" }] }];
  await put("dashboard:data", dash);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
}
function checkPrompt(txt) {
  expect(txt).toContain("DATES AND RECENCY");
  expect(txt).toMatch(/older than about 2 weeks/);
  expect(txt).toContain("swapping back to Squat Row");      // 3 days old, before the last 6 chat messages
  expect(txt).toMatch(/\(3 days ago\): They asked: I'm thinking of swapping back to Squat Row/);
  expect(txt).not.toContain("Ancient chat about a marathon"); // older than 14 days
  expect(txt).not.toContain(SECRET);                         // never the other person's chat
}

test("session feedback: today's date + recency rule, the 3-day-old Squat Row chat (dated), the 6-week-old holiday marked '6 weeks ago'", async ({ page }) => {
  const { aiCalls } = await openApp(page);
  await seed(page);
  await tab(page, "My Exercise");
  const n0 = aiCalls.length;
  await page.getByRole("button", { name: "My Companion Session Feedback" }).click();
  await expect.poll(() => aiCalls.length).toBeGreaterThan(n0);
  const txt = JSON.stringify(aiCalls.slice(n0)).replace(/\\n/g, "\n").replace(/\\"/g, '"');
  checkPrompt(txt);
  expect(txt).toMatch(/Off on holiday to Portugal tomorrow[^\n]*/);
  expect(txt).toMatch(/\(6 weeks ago\)[^\n]*Off on holiday to Portugal/);
});

test("eating feedback and the Home check-in get the same dated chat summary and rule", async ({ page }) => {
  const { aiCalls } = await openApp(page);
  await seed(page);
  await tab(page, "My Eating");
  let n0 = aiCalls.length;
  await page.getByRole("button", { name: "My Companion Eating Feedback" }).click();
  await expect.poll(() => aiCalls.length).toBeGreaterThan(n0);
  checkPrompt(JSON.stringify(aiCalls.slice(n0)).replace(/\\n/g, "\n").replace(/\\"/g, '"'));
  await tab(page, "Home");
  n0 = aiCalls.length;
  await page.getByRole("button", { name: "My Companion Feedback" }).first().click();
  await expect.poll(() => aiCalls.length).toBeGreaterThan(n0);
  checkPrompt(JSON.stringify(aiCalls.slice(n0)).replace(/\\n/g, "\n").replace(/\\"/g, '"'));
});

test("helpers: plain 'how long ago' words; the chat summary is the person's own, last 14 days, newest kept within the budget", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async (NOW) => {
    const m = await import("/Life-Care/src/lib/memory.js"); const DAY = 864e5;
    const many = Array.from({ length: 60 }, (_, i) => ({ q: "message " + i + " " + "x".repeat(80), a: "ok", ts: NOW - 10 * DAY + i * 3600e3 }));
    return { ago: [0, 1, 3, 13, 15, 42, 90].map((d) => m.agoText(NOW - d * DAY, NOW)), sum: m.chatSummary(many, NOW), none: m.chatSummary([{ q: "old", ts: NOW - 20 * DAY }], NOW) };
  }, NOW);
  expect(r.ago).toEqual(["today", "yesterday", "3 days ago", "13 days ago", "2 weeks ago", "6 weeks ago", "3 months ago"]);
  expect(r.sum.length).toBeLessThanOrEqual(1700);
  expect(r.sum).toContain("message 59 ");   // the newest is kept
  expect(r.sum).not.toContain("message 0 ");
  expect(r.none).toBe("");
});
