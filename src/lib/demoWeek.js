// v2.86.0 (G4, JC 2 Dec): Look around shows a real-looking "this week" — the snapshot marks the most recent COMPLETE week
// of eating (_demoEatWeek); when the app asks for the CURRENT week, that week is returned with its dates shifted.
// Pure (no imports): used by lib/lookAround.js and scripts/make-lookaround.mjs, and unit-tested.
var DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
export var BASE = [2026, 6, 19];   // the training start (Sun-Sat weeks), as in App.jsx
export function ymd(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function parse(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
export function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
export function daysBetween(a, b) { return Math.round((parse(b) - parse(a)) / 864e5); }
/** The Sunday that starts the week holding `now` (calendar days, as children.currentWeekStart). */
export function thisWeekStart(now) { var base = new Date(BASE[0], BASE[1], BASE[2]); now = now || new Date(); var ws = new Date(base); ws.setDate(ws.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7); return ymd(ws); }
/** How many of the 7 days have something logged: a children doc (dated children) or an old day-name plan. */
export function daysCovered(doc, kind) {
  if (!doc || typeof doc !== "object") return 0;
  if (kind === "children") { var seen = {}; Object.keys(doc.children || {}).forEach(function(id) { var c = doc.children[id]; if (c && (c.weekday || c.date)) seen[c.weekday || c.date] = 1; }); return Object.keys(seen).length; }
  return DAYS.filter(function(d) { var v = doc[d]; return v && typeof v === "object" && Object.keys(v).some(function(k) { return v[k] && v[k] !== "__empty__"; }); }).length;
}
/** The most recent COMPLETE week (7 days) of eating for the person; else the most recent with the most days. */
export function pickDemoWeek(flat, person) {
  var best = null;
  Object.keys(flat).forEach(function(k) {
    var m = new RegExp("^eat_children:" + person + ":(\\d{4}-\\d\\d-\\d\\d)$").exec(k) || new RegExp("^mealplan:(\\d{4}-\\d\\d-\\d\\d):" + person + "$").exec(k);
    if (!m) return;
    var kind = k.indexOf("eat_children:") === 0 ? "children" : "mealplan", v = flat[k];
    try { v = typeof v === "string" ? JSON.parse(v) : v; } catch (e) { return; }
    var n = daysCovered(v, kind); if (!n) return;
    var cand = { key: k, week: m[1], kind: kind, days: n };
    if (!best || (n === 7) > (best.days === 7) || ((n === 7) === (best.days === 7) && (cand.week > best.week || (cand.week === best.week && kind === "children")))) best = cand;
  });
  return best;
}
/** That week's children doc moved to `toWeek` (dates and ids shifted; nothing else changes). */
export function shiftChildren(doc, fromWeek, toWeek) {
  var d = daysBetween(fromWeek, toWeek), out = Object.assign({}, doc, { children: {} });
  Object.keys(doc.children || {}).forEach(function(id) {
    var c = Object.assign({}, doc.children[id]);
    if (c.date) c.date = addDays(c.date, d);
    var nid = c.date && c.slot ? "c_" + c.date + "_" + c.slot : id; c.id = nid; out.children[nid] = c;
  });
  return out;
}
/** For Look around: the value for `key`, or the demo week shifted onto THIS week when the app asks for it. */
export function demoWeekValue(snap, key, person, now) {
  var marker = snap._demoEatWeek; if (!marker) return undefined;
  var m; try { m = typeof marker === "string" ? JSON.parse(marker) : marker; } catch (e) { return undefined; }
  var cur = thisWeekStart(now);
  if (!m || m.week === cur) return undefined;
  if (key === "eat_children:" + person + ":" + cur) {
    if (m.kind !== "children") return undefined;
    var doc = snap[m.key]; try { doc = typeof doc === "string" ? JSON.parse(doc) : doc; } catch (e) { return undefined; }
    return JSON.stringify(shiftChildren(doc, m.week, cur));
  }
  if (key === "mealplan:" + cur + ":" + person && m.kind === "mealplan") return snap[m.key];
  return undefined;
}
