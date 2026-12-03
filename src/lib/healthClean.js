// v2.78.0 (E3): the pure part of reading My Health values from a photo — prompts, advice filter, cleaning (no browser imports).
export var RECORD_ONLY = " Record ONLY what is printed in the image. Do not add advice, dose suggestions, warnings or anything the image does not say.";
var ADVICE = /\b(should|must|recommend|advis|consider|ought|try to|consult|speak to your|ask your)\w*/i;
export function noAdvice(t) { return String(t || "").split(/(?<=[.!?])\s+/).filter(function(s) { return s.trim() && !ADVICE.test(s); }).join(" ").slice(0, 300); }
var num = function(v) { var n = parseFloat(v); return isFinite(n) ? n : null; };
var ymd = function(v) { return /^\d{4}-\d\d-\d\d$/.test(String(v || "")) ? String(v) : ""; };
export function healthPrompt(tests) {
  return "This image may be a medicine box or label, a prescription, a blood test result, a blood pressure / heart rate / oxygen reading, or a health letter or note." + RECORD_ONLY +
    " Sort what it shows into these groups (leave a group empty when the image has nothing for it): " +
    "meds = medications [{name, dose, freq, time, notes}]; bloods = blood test results {date: YYYY-MM-DD or \"\", tests: {key: number}} using ONLY these keys: " + tests.map(function(t) { return t.key + " " + t.name + " " + t.unit; }).join(", ") + "; " +
    "vitals = readings [{date: YYYY-MM-DD or \"\", time: HH:MM or \"\", systolic: number|null, diastolic: number|null, hr: number|null, spo2: number|null}]; " +
    "general = other health facts stated in the image, each one short factual line [{date: YYYY-MM-DD or \"\", note}]. " +
    "Return ONLY JSON: {\"meds\":[],\"bloods\":{\"date\":\"\",\"tests\":{}},\"vitals\":[],\"general\":[]}";
}
export function vitalsPrompt() { return "Extract blood pressure, heart rate and oxygen saturation readings from this image." + RECORD_ONLY + " Return ONLY a JSON array of {date: YYYY-MM-DD or \"\", time: HH:MM or \"\", systolic, diastolic, hr, spo2} (null when not shown)."; }
export function generalPrompt() { return "Extract the health facts stated in this image (e.g. a clinic letter or note) as short factual lines." + RECORD_ONLY + " Return ONLY a JSON array of {date: YYYY-MM-DD or \"\", note}."; }
/** Any AI JSON → the grouped, cleaned result (unknown blood keys dropped, advice removed, empty readings dropped). */
export function cleanHealth(r, tests) {
  r = r || {}; var keys = {}; (tests || []).forEach(function(t) { keys[t.key] = 1; });
  var meds = (Array.isArray(r.meds) ? r.meds : []).map(function(m) { return { name: String(m.name || "").slice(0, 80), dose: String(m.dose || "").slice(0, 40), freq: String(m.freq || "").slice(0, 40), time: String(m.time || "").slice(0, 40), notes: noAdvice(m.notes) }; }).filter(function(m) { return m.name.trim(); });
  var bt = {}; Object.keys((r.bloods && r.bloods.tests) || {}).forEach(function(k) { var v = num(r.bloods.tests[k]); if (keys[k] && v != null) bt[k] = String(v); });
  var vitals = (Array.isArray(r.vitals) ? r.vitals : []).map(function(v) { return { date: ymd(v.date), time: /^\d\d:\d\d$/.test(String(v.time || "")) ? v.time : "", systolic: num(v.systolic), diastolic: num(v.diastolic), hr: num(v.hr), spo2: num(v.spo2) }; })
    .filter(function(v) { return v.systolic != null || v.hr != null || v.spo2 != null; });
  var general = (Array.isArray(r.general) ? r.general : []).map(function(g) { return { date: ymd(g.date), note: noAdvice(g.note) }; }).filter(function(g) { return g.note; });
  return { meds: meds, bloods: { date: ymd(r.bloods && r.bloods.date), tests: bt }, vitals: vitals, general: general };
}
