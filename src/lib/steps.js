// v2.23.0 (N6): steps from the phone's health store — the stepsSource interface.
//   healthConnect  Android (Health Connect; Samsung Health and Fit write into it)
//   healthKit      iOS (Apple Health) — same plugin, wired in Part 6 / J15
//   manual         typed by the person (existing Body/Exercise entries)
//   none           not connected
// We read ONLY daily step totals (+ daily active calories behind a separate toggle), for today and the last 7 days,
// when the app opens or comes back to the front. Only one total per day is stored, per person, at
// data[person].dailyActivity[YYYY-MM-DD] = { steps, activeKcal?, source, at }. Nothing else leaves the phone.
// The settings for THIS phone (which source, whose steps on the shared account, the calories toggle) are kept on the
// device (localStorage), because a phone belongs to one person.
import { useEffect } from "react";
import { isNative } from "./native.js";
import { planAllows } from "./myPlan.js";
import { isoDay } from "./calories.js";

export var SOURCES = {
  healthConnect: { id: "healthConnect", label: "Health Connect", platform: "android" },
  healthKit: { id: "healthKit", label: "Apple Health", platform: "ios" },
  manual: { id: "manual", label: "Typed in", platform: "any" },
  none: { id: "none", label: "Not connected", platform: "any" },
};
export var DAYS = 8;   // today + the last 7 days
export var HC_PLAY_URL = "https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata";
var KEY = "lc_steps_device";

/* ---------- this phone's settings ---------- */
export function deviceSettings() {
  // v2.111.0 (JC 8 Dec): active calories are never read (exercise is logged in the app; they would double-count), even on a
  // phone that had them ticked before.
  try { return Object.assign({ source: "none", person: "", weighIns: false }, JSON.parse(localStorage.getItem(KEY) || "{}"), { activeCalories: false }); } catch (e) { return { source: "none", person: "", activeCalories: false, weighIns: false }; }   // v2.32.0: + weighIns
}
export function saveDeviceSettings(patch) {
  var s = Object.assign(deviceSettings(), patch || {});
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: works for this session only */ }
  try { window.dispatchEvent(new CustomEvent("lc-health-settings")); } catch (e) { /* no window in tests */ }   // v2.32.0: open cards refresh
  return s;
}

/* ---------- the native health store (or a test stand-in in development) ---------- */
// v2.112.0 (Architect 8 Dec 21:50): ROOT CAUSE of "allowed in Health Connect, but the app doesn't see it" and of "Applying…" /
// "Checking…" never ending on the phone. getHealth() used to RETURN the Capacitor plugin object from this async function. That
// object is a Proxy that answers every property, `then` included, so `await getHealth()` took it for a promise and called
// Health.then(resolve, reject): a native method that doesn't exist. Capacitor rejects that internally and never calls resolve,
// so every `await getHealth()` waited for ever. Now we hand back a PLAIN object (no `then`) whose methods call the plugin, and
// every call has a time limit, so nothing can wait for ever again.
export var HEALTH_METHODS = ["isAvailable", "checkAuthorization", "requestAuthorization", "queryAggregated", "readSamples", "openHealthConnectSettings"];
export var CALL_MS = 15000;
export function plainHealth(src) {
  if (!src) return null;
  var o = {};
  HEALTH_METHODS.forEach(function(m) {
    if (typeof src[m] !== "function") return;   // a stand-in without it stays without it
    o[m] = function(opts) { return withTimeout(src[m](opts), m === "requestAuthorization" ? hcTimeoutMs() : CALL_MS, m); };
  });
  return o;
}
export async function getHealth() {
  if (import.meta.env.DEV && window.__lcHealth) return plainHealth(window.__lcHealth);
  if (!isNative()) return null;
  var mod = await import("@capgo/capacitor-health");   // the module is fine to await; the plugin object (mod.Health) is not
  return plainHealth(mod.Health);
}
export function nativeSource() {
  try { var p = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform(); } catch (e) { p = ""; }
  if (import.meta.env.DEV && window.__lcHealth) return window.__lcHealth.platform === "ios" ? "healthKit" : "healthConnect";
  return p === "ios" ? "healthKit" : p === "android" ? "healthConnect" : "none";
}

/** Can this phone connect? { ok, reason: "web" | "not-installed" | "update" | "unsupported" | "" } */
export async function availability(health) {
  if (!health) return { ok: false, reason: "web" };
  try {
    var r = await health.isAvailable();
    if (r && r.available) return { ok: true, reason: "", said: "available" };   // v2.111.0: `said` = Health Connect's own words, for Details
    var why = String((r && r.reason) || "").toLowerCase();
    return { ok: false, said: (r && r.reason) || "not available", reason: /update/.test(why) ? "update" : /install|not.?available|provider/.test(why) ? "not-installed" : "unsupported" };
  } catch (e) { return { ok: false, reason: e && e.timeout ? "unsupported" : "not-installed", said: "isAvailable failed: " + (e && e.timeout ? "no answer after " + Math.round(e.timeout / 1000) + " s" : (e && e.message) || e) }; }
}
export function typesFor(activeCalories) { return activeCalories ? ["steps", "calories"] : ["steps"]; }

/** v2.111.0 (Architect 8 Dec 14:15 P1): how long the health store may take to answer a permission request. */
export function hcTimeoutMs() { return (typeof window !== "undefined" && window.__lcHcTimeoutMs) || 20000; }
/** A promise that rejects with { timeout: ms } if `p` hasn't settled within `ms`. */
export function withTimeout(p, ms, what) { return new Promise(function(ok, no) { var t = setTimeout(function() { no({ timeout: ms, what: what || "" }); }, ms); Promise.resolve(p).then(function(v) { clearTimeout(t); ok(v); }, function(e) { clearTimeout(t); no(e); }); }); }
/** v2.111.0: what's already allowed (no screen), or null if the store can't say. */
export async function allowedNow(health, types) {
  if (!health || !health.checkAuthorization) return null;
  try { var c = await withTimeout(health.checkAuthorization({ read: types, write: [] }), 8000); return (c && c.readAuthorized) || []; } catch (e) { return null; }
}
/** v2.111.0: allowed types after asking ONLY for what isn't allowed yet. Never waits for ever: no answer → a clear error. */
export async function askRead(health, types) {
  var g = (await allowedNow(health, types)) || [];
  var miss = types.filter(function(t) { return g.indexOf(t) < 0; });
  if (!miss.length) return g;
  var r;
  try { r = await withTimeout(health.requestAuthorization({ read: miss, write: [] }), hcTimeoutMs()); }
  catch (e) {
    var store = nativeSource() === "healthKit" ? "Apple Health" : "Health Connect";
    if (e && e.timeout) throw new Error(store + " didn't answer within " + Math.round(e.timeout / 1000) + " seconds. Open " + store + " → App permissions → Lifecare Companion, allow it there, then come back.");
    throw e;
  }
  return g.concat(((r && r.readAuthorized) || []).filter(function(t) { return g.indexOf(t) < 0; }));
}

/** Ask the health store for permission (the system screen). Returns { ok, missing: [] }. */
export async function connect(health, activeCalories) {
  var types = typesFor(activeCalories);
  var granted = await askRead(health, types);   // v2.111.0: check first, timeout
  return { ok: granted.indexOf("steps") >= 0, missing: types.filter(function(t) { return granted.indexOf(t) < 0; }) };
}

/** Daily totals for today + the last 7 days: { "YYYY-MM-DD": { steps, activeKcal? } } */
export async function readDays(health, activeCalories, now) {
  var end = new Date(now || Date.now());
  var start = new Date(end); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (DAYS - 1));
  var out = {};
  var q = async function(type, field) {
    var r = await health.queryAggregated({ dataType: type, startDate: start.toISOString(), endDate: end.toISOString(), bucket: "day", aggregation: "sum" });
    ((r && r.samples) || []).forEach(function(b) {
      var d = isoDay(new Date(b.startDate)); var v = Number(b.value);
      if (isFinite(v)) { out[d] = out[d] || {}; out[d][field] = Math.round(v); }
    });
  };
  await q("steps", "steps");
  if (activeCalories) { try { await q("calories", "activeKcal"); } catch (e) { /* not granted: steps only */ } }
  return out;
}

/** Pure: put daily totals on one person's record. Only that person; only daily totals. Returns true if anything changed. */
export function mergeDays(p, days, source, now) {
  if (!p) return false;
  p.dailyActivity = p.dailyActivity || {};
  var changed = false; var at = new Date(now || Date.now()).toISOString();
  Object.keys(days || {}).forEach(function(d) {
    var cur = p.dailyActivity[d] || {}; var v = days[d];
    var next = Object.assign({}, cur, { source: source });
    if (v.steps != null) next.steps = v.steps;
    if (v.activeKcal != null) next.activeKcal = v.activeKcal; else if (cur.source === source) delete next.activeKcal;
    if (cur.steps !== next.steps || cur.activeKcal !== next.activeKcal || cur.source !== next.source) { next.at = at; p.dailyActivity[d] = next; changed = true; }
  });
  return changed;
}
/** Pure: Disconnect + "delete stored totals": removes only what this source wrote. Returns how many days were removed. */
export function removeDays(p, source) {
  var n = 0; var da = (p && p.dailyActivity) || {};
  Object.keys(da).forEach(function(d) { if (da[d] && da[d].source === source) { delete da[d]; n++; } });
  return n;
}

/** The people whose steps a phone can hold on today's shared data (JC / Becks), by tab key. */
export function peopleOf(data) { return ["jc", "becks"].filter(function(k) { return data && data[k]; }).map(function(k) { return { key: k, name: (data[k].profile && data[k].profile.name) || (k === "jc" ? "JC" : "Becks") }; }); }

/** Read and store, if this phone is connected and the plan includes it. Returns { ok, days, person } or { skipped }. */
export async function syncSteps(data, saveData, opts) {
  // v2.111.0 (JC 8 Dec): what is connected in Settings → Connections is read, whatever the go-live switch useSteps says
  // (it still gates the steps display, StepsLine).
  var st = deviceSettings();
  if (st.source === "none" || st.source === "manual" || !st.person) return { skipped: "not connected" };
  if (!planAllows("healthSync")) return { skipped: "plan" };
  var health = (opts && opts.health) || await getHealth(); if (!health) return { skipped: "no health store" };
  var days = await readDays(health, false, opts && opts.now);   // v2.111.0: never active calories
  var nd = JSON.parse(JSON.stringify(data));
  if (!nd[st.person]) return { skipped: "unknown person" };
  var changed = mergeDays(nd[st.person], days, SOURCES[st.source].label, opts && opts.now);
  saveDeviceSettings({ lastSync: Date.now() });
  if (changed) await saveData(nd);
  return { ok: true, days: Object.keys(days).length, person: st.person, changed: changed };
}

/** On app open and every time it comes back to the front. */
export function useStepsSync(data, saveData) {
  var ready = !!data;
  useEffect(function() {
    if (!ready) return undefined;
    var busy = false;
    /* v2.32.0: then the weigh-ins (their own switch), reading the data the steps sync may just have saved */
    var run = function() { if (busy || document.visibilityState === "hidden") return; busy = true; syncSteps(window._lcData || data, window._lcSaveData || saveData).catch(function() {})
      .then(function() { return import("./weighIns.js").then(function(w) { return w.syncWeighIns(window._lcData || data, window._lcSaveData || saveData); }); }).catch(function() {}).then(function() { busy = false; }); };
    run();
    document.addEventListener("visibilitychange", run);
    window.addEventListener("lc-steps-sync", run);
    return function() { document.removeEventListener("visibilitychange", run); window.removeEventListener("lc-steps-sync", run); };
  }, [ready]);   // eslint-disable-line react-hooks/exhaustive-deps
}
