import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { parseBody, saveBodyStats } from "../src/lib/bodyStats.js";
import { cleanHealth, noAdvice } from "../src/lib/healthClean.js";
import { trainingWeekOf, isoDay } from "../src/lib/calories.js";

// v2.78.0 (Architect 1 Dec 12:10, E3): Home Snap → Add to today's eating · Food Checker · Help me · Body stats (weight) ·
// Health. Body stats: read only what's shown → confirm form in the box → My Body with the new entry highlighted.
// Health: "Let my Companion decide" or one tab → values grouped by tab, untick any → My Health on the first affected tab,
// new entries highlighted. Medicines: what the label says only — no advice. Photos never stored.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: JSON.stringify(obj) }] }) });
const TODAY = isoDay(new Date());
async function snap(page, replies) {
  await page.route("https://api.anthropic.com/**", (r) => {
    const b = r.request().postData() || "";
    for (const [re, obj] of replies) if (re.test(b)) return r.fulfill(reply(obj));
    return r.fallback();
  });
  await page.getByTestId("home-snap-tile").click();
  await page.getByTestId("wit-choose").locator("input").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
}

test("body values: only what's shown, in range; never guessed", () => {
  const r = parseBody(JSON.stringify({ readable: true, date: "2026-11-30", weightKg: 80.46, bodyFat: 21.3, bmi: null, bodyAge: 400, muscleMass: "n/a" }));
  expect(r).toEqual({ readable: true, date: "2026-11-30", values: { weightKg: 80.5, bodyFat: 21.3 } });
  expect(parseBody('{"readable":false}').readable).toBe(false);
  expect(parseBody("not json").values).toEqual({});
  const p = { body: {} }; const s = saveBodyStats(p, "2026-11-30", { weightKg: 80.5, waist: 90 });
  expect(s.wk).toBe(trainingWeekOf("2026-11-30"));
  expect(p.body.weight[0]).toMatchObject({ wk: s.wk, kg: 80.5 }); expect(p.measurements.waist[0]).toEqual({ wk: s.wk, v: 90 });
});
test("health: advice removed, unknown blood tests dropped, empty readings dropped", () => {
  expect(noAdvice("Take one daily. You should take it with food. Store below 25°C.")).toBe("Take one daily. Store below 25°C.");
  const h = cleanHealth({ meds: [{ name: "Test Med", dose: "5mg", notes: "Consider asking your GP." }], bloods: { date: "2026-11-20", tests: { tsh: 2.1, nonsense: 4 } }, vitals: [{ systolic: null, hr: null }], general: [{ note: "" }] }, [{ key: "tsh" }]);
  expect(h.meds[0].notes).toBe(""); expect(h.bloods.tests).toEqual({ tsh: "2.1" }); expect(h.vitals).toEqual([]); expect(h.general).toEqual([]);
});

test("Home Snap offers Body stats and Health after the photo, in order", async ({ page }) => {
  await openApp(page); await snap(page, []);
  const ids = await page.locator('[data-testid^="wit-opt-"], [data-testid="share-eat"]').evaluateAll((els) => els.map((e) => e.dataset.testid));
  expect(ids).toEqual(["share-eat", "wit-opt-food", "wit-opt-help", "wit-opt-body", "wit-opt-health"]);
});

test("Body stats: read → confirm in the box → saved → My Body with the new week highlighted", async ({ page }) => {
  const { errors } = await openApp(page);
  await snap(page, [[/body measurement/, { readable: true, date: TODAY, weightKg: 80.5, bodyFat: 21.3, bmi: null }]]);
  await page.getByTestId("wit-opt-body").click();
  await expect(page.locator("#wit-body-weightKg")).toHaveValue("80.5");
  await expect(page.locator("#wit-body-bmi")).toHaveValue("");                                          // not in the image: not guessed
  await page.locator("#wit-body-bodyFat").fill("21.0");
  await page.getByTestId("wit-body-confirm").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  const p = (await getKey("dashboard:data")).jc, wk = trainingWeekOf(TODAY);
  expect(p.body.weight.find((e) => e.wk === wk)).toMatchObject({ kg: 80.5 });
  expect(p.body.bodyFat.find((e) => e.wk === wk)).toMatchObject({ v: 21 });
  await expect(page.locator('[data-testid="body-hist-row"][data-highlight="1"]')).toContainText(String(wk));
  expect(errors).toEqual([]);
});

test("Body stats: unreadable → says so, offers manual entry", async ({ page }) => {
  await openApp(page);
  await snap(page, [[/body measurement/, { readable: false }]]);
  await page.getByTestId("wit-opt-body").click();
  await expect(page.getByTestId("wit-body-note")).toContainText("Couldn't read any values");
  await expect(page.locator("#wit-body-weightKg")).toHaveValue("");
});

test("Health → Let my Companion decide: grouped by tab, untick one, Confirm → My Health on the first tab, highlighted", async ({ page }) => {
  const { errors } = await openApp(page);
  await snap(page, [[/Sort what it shows/, { meds: [{ name: "Test Ramipril", dose: "5mg", freq: "daily", notes: "Take in the morning. You should avoid salt substitutes." }], vitals: [{ date: TODAY, time: "08:15", systolic: 128, diastolic: 82, hr: 64, spo2: null }], general: [{ date: TODAY, note: "Annual review done" }], bloods: { date: "", tests: {} } }]]);
  await page.getByTestId("wit-opt-health").click();
  await page.getByTestId("wit-health-auto").click();
  const rev = page.getByTestId("wit-health-review");
  await expect(rev.locator('[data-group="general"]')).toContainText("General");
  await expect(rev.locator('[data-group="vitals"]')).toContainText("Vitals");
  await expect(rev.locator('[data-group="meds"]')).toContainText("Medications");
  await rev.getByLabel("Keep note 1").uncheck();
  await page.getByTestId("wit-health-confirm").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  const p = (await getKey("dashboard:data")).jc;
  expect(p.vitals.find((v) => v.date === TODAY && v.time === "08:15")).toMatchObject({ bp: "128/82", hr: 64 });
  const med = p.meds.find((m) => m.name === "Test Ramipril");
  expect(med.notes).toBe("Take in the morning.");                                                       // no advice kept
  expect((p.healthLog || []).some((h) => h.note === "Annual review done")).toBe(false);                  // unticked
  await expect(page.getByTestId("health-tab-vitals")).toHaveAttribute("aria-pressed", "true");          // the first affected tab
  await expect(page.locator('[data-highlight="1"]').first()).toContainText("128/82");
  expect(errors).toEqual([]);
});
