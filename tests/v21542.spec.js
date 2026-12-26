import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// Night run 2 item 9 (Architect 24 Dec 15:05): N6 weigh-in merge EDGE cases (pure, synthetic data). Complements v21410.
test("N6 merge edge cases", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => {
    const w = await import("/Life-Care/src/lib/weighIns.js"); const c = await import("/Life-Care/src/lib/calories.js");
    const d1 = "2026-12-14", d2 = "2026-12-16", wk = c.trainingWeekOf(new Date(d1 + "T12:00:00"));
    const rd = (day, kg, fat, time) => ({ [day]: Object.assign({ kg, source: "Fitdays" }, time === undefined ? { time: "07:00" } : time === null ? {} : { time }, fat == null ? {} : { fatPct: fat }) });
    const P = (body) => ({ body: JSON.parse(JSON.stringify(body || {})) });
    const o = {};
    // a. reading at exactly the typed time is NOT newer → typed stays
    let p = P({ weight: [{ wk, v: 13.0, kg: 82.6, at: new Date(d1 + "T07:00:00").toISOString() }] });
    w.mergeWeighIns(p, rd(d1, 80.0, null, "07:00")); o.a = p.body.weight[0].kg;
    // b. a reading with no time counts as 00:00 of its day → older than a typed entry saved that morning → typed stays
    p = P({ weight: [{ wk, v: 13.0, kg: 82.6, at: new Date(d1 + "T06:00:00").toISOString() }] });
    w.mergeWeighIns(p, rd(d1, 80.0, null, null)); o.b = p.body.weight[0].kg;
    // c. two imported days in one week → the LATER day is the week's value
    p = P(); w.mergeWeighIns(p, Object.assign(rd(d1, 81.0), rd(d2, 80.5))); o.c = { kg: p.body.weight[0].kg, day: p.body.weight[0].day, n: p.body.weight.length };
    // d. a reading with only body fat... (weight is required by the source, so: fat-only change) → weight entry unchanged, fat replaced
    p = P(); w.mergeWeighIns(p, rd(d1, 81.0, 22.0)); const ch = w.mergeWeighIns(p, rd(d1, 81.0, 21.5)); o.d = { kg: p.body.weight[0].kg, fat: p.body.bodyFat[0].v, changed: ch };
    // e. the week's note survives an import replacing a typed value
    p = P({ weight: [{ wk, v: 13.0, kg: 82.6, note: "after holiday", at: new Date(d1 + "T05:00:00").toISOString() }] });
    w.mergeWeighIns(p, rd(d1, 80.0)); o.e = { kg: p.body.weight[0].kg, note: p.body.weight[0].note };
    // f. typedWeighIn refuses blank, zero, negative and non-numbers
    p = P({ weight: [{ wk, v: 13.0 }] });
    o.f = [w.typedWeighIn(p, "weight", wk, { v: "" }), w.typedWeighIn(p, "weight", wk, { v: 0 }), w.typedWeighIn(p, "weight", wk, { v: -2 }), w.typedWeighIn(p, "weight", wk, { v: "abc" }), p.body.weight[0].v];
    // g. same reading twice → no change reported the second time
    p = P(); w.mergeWeighIns(p, rd(d1, 81.0, 22.0)); o.g = w.mergeWeighIns(p, rd(d1, 81.0, 22.0));
    // h. empty readings / no person → false, nothing thrown
    o.h = [w.mergeWeighIns(null, rd(d1, 81)), w.mergeWeighIns(P(), {})];
    return o;
  });
  expect(r.a).toBe(82.6);
  expect(r.b).toBe(82.6);
  expect(r.c).toEqual({ kg: 80.5, day: "2026-12-16", n: 1 });
  expect(r.d).toEqual({ kg: 81.0, fat: 21.5, changed: true });
  expect(r.e).toEqual({ kg: 80.0, note: "after holiday" });
  expect(r.f).toEqual([false, false, false, false, 13.0]);
  expect(r.g).toBe(false);
  expect(r.h).toEqual([false, false]);
});
