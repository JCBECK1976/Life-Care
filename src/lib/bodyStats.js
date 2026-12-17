// v2.78.0 (E3): the pure part of reading body stats from a photo — fields, prompt, parsing and saving (no browser imports).
import { trainingWeekOf, isoDay } from "./calories.js";
import { weighInEntry } from "./weight.js";

// [key, label, unit, min, max] — where it is saved: body.<key> (weightKg → body.weight, waist → measurements.waist)
export var BODY_FIELDS = [["weightKg", "Weight", "kg", 20, 350], ["bodyFat", "Body fat", "%", 2, 75], ["muscleMass", "Muscle mass", "kg", 5, 150],
  ["skeletalMuscle", "Skeletal muscle", "%", 5, 80], ["bodyWater", "Body water", "%", 20, 80], ["visceralFat", "Visceral fat", "", 1, 60],
  ["boneMass", "Bone mass", "kg", 0.5, 10], ["bmr", "BMR", "kcal", 600, 5000], ["bmi", "BMI", "", 10, 80], ["bodyAge", "Body age", "years", 10, 110],
  ["waist", "Waist", "cm", 40, 200]];

export function bodyPrompt() {
  return "This image should show a body measurement: a bathroom scale's display, a smart-scale or body-composition app screenshot, or a tape measure. " +
    "Read ONLY values that are clearly shown. NEVER estimate, calculate or guess a value that is not in the image: use null for anything not shown. " +
    "Convert stones/pounds to kg (1 st = 6.35029318 kg, 1 lb = 0.45359237 kg) and inches to cm; keep % values as shown. " +
    "If the image shows a date for the reading, give it as YYYY-MM-DD, else \"\". If nothing readable is shown, set readable false. " +
    "Return ONLY JSON: {\"readable\":true|false,\"date\":\"YYYY-MM-DD or empty\"," + BODY_FIELDS.map(function(f) { return "\"" + f[0] + "\":number|null"; }).join(",") + "}";
}
/** AI text → { readable, date, values: { key: number } } — only finite values inside a sane range. */
export function parseBody(text) {
  var m = String(text || "").replace(/```json|```/g, "").match(/\{[\s\S]*\}/);
  var r = {}; try { r = m ? JSON.parse(m[0]) : {}; } catch (e) { r = {}; }
  var values = {};
  BODY_FIELDS.forEach(function(f) { var v = parseFloat(r[f[0]]); if (isFinite(v) && v >= f[3] && v <= f[4]) values[f[0]] = Math.round(v * 10) / 10; });
  var date = /^\d{4}-\d\d-\d\d$/.test(String(r.date || "")) ? r.date : "";
  return { readable: r.readable !== false && Object.keys(values).length > 0, date: date, values: values };
}
/** Save confirmed values into a person's record (mutates p). Returns { wk, saved: [keys] }. A value for the same week replaces it. */
export function saveBodyStats(p, date, values) {
  var day = /^\d{4}-\d\d-\d\d$/.test(date || "") ? date : isoDay(new Date());
  var wk = trainingWeekOf(day), saved = [];
  p.body = p.body || {};
  var put = function(arr, ent) { var i = arr.findIndex(function(e) { return e.wk === wk; }); if (i >= 0) arr[i] = Object.assign({}, arr[i], ent); else arr.push(ent); arr.sort(function(a, b) { return a.wk - b.wk; }); };
  BODY_FIELDS.forEach(function(f) {
    var v = parseFloat(values[f[0]]); if (!isFinite(v)) return;
    var typedAt = new Date().toISOString();   // v2.141.0 (N6): a photo read the person confirmed counts as typed now
    var typed = function(arr) { var e = arr.find(function(x) { return x.wk === wk; }); if (e) { e.at = typedAt; delete e.src; delete e.day; } };
    if (f[0] === "weightKg") { put(p.body.weight = p.body.weight || [], weighInEntry(wk, v)); typed(p.body.weight); }
    else if (f[0] === "bodyFat") { put(p.body.bodyFat = p.body.bodyFat || [], { wk: wk, v: v }); typed(p.body.bodyFat); }
    else if (f[0] === "waist") { p.measurements = p.measurements || {}; put(p.measurements.waist = p.measurements.waist || [], { wk: wk, v: v }); }
    else put(p.body[f[0]] = p.body[f[0]] || [], { wk: wk, v: v });
    saved.push(f[0]);
  });
  return { wk: wk, day: day, saved: saved };
}
