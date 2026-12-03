// v2.88.0 (F11, Architect 2 Dec 06:50): a person's health context for AI prompts, built at RUNTIME from their own record
// (My Health: age and sex, the latest bloods, the medicines they take, their health profile). No health values live in
// the source code (it is a public repo); tests/v2880 guards that. The HRT record is never included (v2.30.0 rule).
var str = function(v) { return v == null ? "" : String(v).trim(); };
export function healthBrief(person) {
  var p = person || {}, prof = p.profile || {}, out = [];
  var who = [str(prof.sex), prof.age ? "age " + prof.age : ""].filter(Boolean).join(", "); if (who) out.push(who);
  var bl = Array.isArray(p.bloods) && p.bloods.length ? p.bloods[p.bloods.length - 1] : null;
  if (bl && bl.tests && typeof bl.tests === "object") {
    var t = Object.keys(bl.tests).filter(function(k) { return str(bl.tests[k]) !== ""; }).map(function(k) { return k + " " + str(bl.tests[k]); });
    if (t.length) out.push("latest bloods" + (bl.date ? " (" + bl.date + ")" : "") + ": " + t.join(", "));
  }
  var meds = (Array.isArray(p.meds) ? p.meds : []).filter(function(m) { return m && m.name && m.active !== false && m.type !== "supplement"; });
  if (meds.length) out.push("medicines: " + meds.map(function(m) { return [str(m.name), str(m.dosage)].filter(Boolean).join(" "); }).join(", "));
  var hp = typeof p.healthProfile === "string" ? p.healthProfile : p.healthProfile && typeof p.healthProfile === "object" ? Object.keys(p.healthProfile).map(function(k) { var v = p.healthProfile[k]; return typeof v === "string" && v.trim() ? v.trim() : ""; }).filter(Boolean).join("; ") : "";
  if (str(hp)) out.push("health profile: " + str(hp).slice(0, 400));
  return out.join("; ") || "no health details recorded";
}
