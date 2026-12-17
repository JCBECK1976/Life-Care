import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.141.0 — N6 (Architect 17 Dec 09:35, JC; replaces M1's "typed wins silently"): when a second weigh-in arrives for a week that
// already has one (import over typed, typed over import, import over import), each field the NEWER reading has replaces the old
// value; fields it doesn't have keep theirs. Never a blank or zero over a value. Newer = the later recorded time (a typed entry
// counts from when it was saved; older typed entries saved before v2.141.0 carry no time and are never overwritten by an import).
// The View/Edit card shows the latest reading's Source/Recorded, plus "Other values …" when that week's fields came from
// different sources. Synthetic data only.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const dash = async () => JSON.parse(await (await fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { headers: H })).json());
const putDash = (d) => fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(d)) });
const ready = (page) => expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });

test("pure: newer reading overwrites field by field; never blanks; same reading twice changes nothing; old typed entries kept", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => {
    const w = await import("/Life-Care/src/lib/weighIns.js"); const c = await import("/Life-Care/src/lib/calories.js");
    const day = "2026-12-15", wk = c.trainingWeekOf(new Date(day + "T12:00:00"));
    const before = new Date(day + "T06:00:00").toISOString(), after = new Date(day + "T20:00:00").toISOString();
    const reading = (kg, fat, time) => ({ [day]: Object.assign({ kg, source: "Fitdays", time: time || "07:00" }, fat == null ? {} : { fatPct: fat }) });
    const P = (body) => ({ body: JSON.parse(JSON.stringify(body)) });
    const out = {};
    // 1. typed full (weight, fat, muscle) at 06:00 → import 07:00 (weight, fat) → weight + fat replaced, muscle kept
    let p = P({ weight: [{ wk, v: 13.0, kg: 82.6, at: before }], bodyFat: [{ wk, v: 23.0, at: before }], muscleMass: [{ wk, v: "55.0", at: before }] });
    w.mergeWeighIns(p, reading(81.9, 22.1));
    out.t1 = { kg: p.body.weight[0].kg, src: p.body.weight[0].src, fat: p.body.bodyFat[0].v, fatSrc: p.body.bodyFat[0].src, muscle: p.body.muscleMass[0].v };
    // 2. import 07:00 → typed weight only at 20:00 → weight replaced (typed), fat kept (imported)
    p = P({}); w.mergeWeighIns(p, reading(81.9, 22.1));
    w.typedWeighIn(p, "weight", wk, { v: 12.13, kg: 77.6 }, after);
    w.mergeWeighIns(p, reading(81.9, 22.1));                                                 // the same import runs again on the next open
    out.t2 = { kg: p.body.weight[0].kg, src: p.body.weight[0].src || "typed", fat: p.body.bodyFat[0].v, fatSrc: p.body.bodyFat[0].src };
    // 3. import with a missing field (no body fat) → the existing fat isn't blanked
    p = P({ bodyFat: [{ wk, v: 23.0, at: before }] });
    w.mergeWeighIns(p, reading(81.9, null));
    out.t3 = { fat: p.body.bodyFat[0].v, weight: p.body.weight[0].kg };
    // typed never writes a blank or zero
    w.typedWeighIn(p, "bodyFat", wk, { v: "" }, after); w.typedWeighIn(p, "bodyFat", wk, { v: 0 }, after);
    out.t3b = p.body.bodyFat[0].v;
    // 4. the same reading imported twice → no change
    p = P({}); w.mergeWeighIns(p, reading(81.9, 22.1));
    const snap = JSON.stringify(p.body); const changed = w.mergeWeighIns(p, reading(81.9, 22.1));
    out.t4 = { changed, same: JSON.stringify(p.body) === snap };
    // a typed entry saved AFTER the reading wins; an older typed entry with no time is never overwritten
    p = P({ weight: [{ wk, v: 13.0, kg: 82.6, at: after }] }); w.mergeWeighIns(p, reading(81.9, 22.1));
    out.typedNewer = p.body.weight[0].kg;
    p = P({ weight: [{ wk, v: 13.0, kg: 82.6, note: "after holiday" }] }); w.mergeWeighIns(p, reading(81.9, 22.1));
    out.legacyTyped = p.body.weight[0].kg;
    // an import over typed keeps the week's note
    p = P({ weight: [{ wk, v: 13.0, kg: 82.6, at: before, note: "after holiday" }] }); w.mergeWeighIns(p, reading(81.9, 22.1));
    out.noteKept = p.body.weight[0].note;
    return out;
  });
  expect(r.t1).toEqual({ kg: 81.9, src: "Fitdays", fat: 22.1, fatSrc: "Fitdays", muscle: "55.0" });
  expect(r.t2).toEqual({ kg: 77.6, src: "typed", fat: 22.1, fatSrc: "Fitdays" });
  expect(r.t3).toEqual({ fat: 23.0, weight: 81.9 });
  expect(r.t3b).toBe(23.0);
  expect(r.t4).toEqual({ changed: false, same: true });
  expect(r.typedNewer).toBe(82.6);
  expect(r.legacyTyped).toBe(82.6);
  expect(r.noteKept).toBe("after holiday");
});

test("typed over import in My Body: the typed weight replaces the imported one, body fat stays; the Open card says where each came from", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => { localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useWeighIns: true })); localStorage.setItem("lc_steps_device", JSON.stringify({ source: "healthConnect", person: "jc", weighIns: false })); });
  const { errors } = await openApp(page);
  const d = await dash(); const wk = d.config.week;
  const day = new Date(); day.setDate(day.getDate() - 1); const iso = day.toISOString().slice(0, 10);
  d.jc.body = { weight: [{ wk: wk - 1, v: 13.04, kg: 83.0 }, { wk, v: 12.13, kg: 82.1, src: "Fitdays", day: iso }], bodyFat: [{ wk, v: 22.4, src: "Fitdays", day: iso }] };
  d.jc.weighIns = { [iso]: { kg: 82.1, fatPct: 22.4, source: "Fitdays", time: "07:02", at: 1 } };
  await putDash(d); await page.reload(); await ready(page); await tab(page, "My Body");
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  const form = page.getByText("Body Composition").locator("xpath=..");
  await form.getByText("Week", { exact: true }).locator("xpath=following::input[1]").fill(String(wk));
  await form.getByTestId("bw-st").fill("12"); await form.getByTestId("bw-lb").fill("11");      // 12 st 11 lb ≈ 81.2 kg, typed now
  await form.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(async () => Math.round((await dash()).jc.body.weight.find((e) => e.wk === wk).kg)).toBe(81);
  const after = await dash();
  const we = after.jc.body.weight.find((e) => e.wk === wk), fe = after.jc.body.bodyFat.find((e) => e.wk === wk);
  expect(we.src).toBeUndefined(); expect(typeof we.at).toBe("string");                         // typed now, with its save time
  expect(fe).toMatchObject({ v: 22.4, src: "Fitdays" });                                         // body fat kept from the scales
  await page.getByTitle("View Weight detail").click();
  await page.getByRole("button", { name: "Open week " + wk }).click();
  const f = page.getByTestId("body-hist-open-form");
  await expect(f.getByTestId("body-hist-f-source")).toHaveText("Typed by you");
  await expect(f.getByTestId("body-hist-f-recorded")).not.toBeEmpty();
  await expect(f.getByTestId("body-hist-f-others")).toHaveText("Other values from Fitdays (Health Connect)");
  await f.screenshot({ path: "test-results/v21410-shots/weight-open-mixed-sources-360.png" });
  expect(errors).toEqual([]);
});
