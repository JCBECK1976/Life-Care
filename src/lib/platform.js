// v2.16.3 Step 4: client feature flags for the Companion platform (ADR 0011). ALL OFF by default:
// with every flag off the app behaves exactly as before. Per device (localStorage "lc_flags"); nothing is live yet.
export var FLAGS = ["useAiProxy", "useAccounts", "showBuyEnergy", "useTiers", "useSteps", "useOnboarding"];   /* v2.22.0 useTiers: on for /build/ regardless (myPlan.js) */
/* v2.27.0: the go-live switches. A flag is on when the admin turned it on for everyone (platform/publicFlags — readable
   before sign-in, written by platform admins only, under the NEXT rules; until those rules are deployed nothing can read
   it, so beta and prod behave exactly as before) or on this device (localStorage "lc_flags", for testing). */
var remote = {};
var loaded = false;   // v2.154.0: true once the switches were READ from the server (not on a failed read or the 3 s give-up)
export function flag(name) {
  if (remote[name] === true) return true;
  try { var f = JSON.parse(localStorage.getItem("lc_flags") || "{}"); return f[name] === true; } catch (e) { return false; }
}
export var GO_LIVE_ORDER = ["useAiProxy", "useAccounts", "useTiers", "useOnboarding", "useSteps", "useWeighIns", "showBuyEnergy", "useAppLock"];   // v2.129.0 (A2): + weigh-ins after steps; v2.154.0 (SEC-LOCK): + app lock, last
/** Read the switches once at start-up (gives up after 3 s so the app never waits on it). */
var settled = Promise.resolve({});
/** v2.154.6 (Architect 24 Dec 21:30, SEC-LOCK2 nit): resolves when the server read itself finishes, even after the 3 s
 *  start-up wait gave up, so settings that depend on a switch can be applied again with the real value. */
export function remoteFlagsSettled() { return settled; }
export function loadRemoteFlags(db) {
  settled = db.ref("platform/publicFlags").once("value").then(function(s) { remote = s.val() || {}; loaded = true; return remote; }).catch(function() { remote = {}; return remote; });
  return Promise.race([
    settled,
    new Promise(function(res) { setTimeout(function() { res(remote); }, 3000); }),
  ]);
}
export function remoteFlags() { return Object.assign({}, remote); }
/** v2.154.0: did this start read the switches from the server? (false offline, or when the read failed or was slow) */
export function remoteFlagsLoaded() { return loaded; }
/** v2.23.0: the overnight-batch features (useSteps, useOnboarding, useAccounts) are ON for /build/ only; beta and prod
 *  stay off unless the flag is set on the device. */
export function buildFlag(name) { return (import.meta.env.VITE_APP_ENV === "build") || flag(name); }
/** v2.37.2 (Architect brief 23 Nov, PART 4): body-measurement photos, the Full Body row and Body Balance are HIDDEN
 *  everywhere (build included) until they are redesigned (plan BUG-MEASPHOTO). Code kept; on only with this device switch. */
export function bodyPhotosOn() { return flag("useBodyPhotos"); }
export var APP_ID = "lifecare";
export var FUNCTIONS_BASE = "https://europe-west1-life-care-app-64d04.cloudfunctions.net/";

/** Callable protocol, no SDK: POST {data} with the Firebase ID token; the reply is {result} or {error}. */
export async function callFunction(name, data, idToken, fetchImpl) {
  var r = await (fetchImpl || window._origFetch || fetch)(FUNCTIONS_BASE + name, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + idToken }, body: JSON.stringify({ data: data }) });
  var j = await r.json().catch(function() { return {}; });
  if (!r.ok || j.error) { var e = new Error((j.error && j.error.message) || ("HTTP " + r.status)); e.code = j.error && j.error.status; throw e; }
  return j.result;
}

/** App feature label (aiUsage.featureOf) → tier feature switch checked by the server. */
export function proxyFeature(f) { if (/^[a-z][A-Za-z]+$/.test(String(f || "")) && f !== "help") return f;   /* v2.22.0: already a plan feature (x-lc-feature) */
  var x = String(f || "").toLowerCase(); return x === "help" ? "help" : /photo|snap|food check/.test(x) ? "snap" : /meal/.test(x) ? "mealGenerator" : /balance/.test(x) ? "bodyBalance" : "aiFeedback"; }

export var UNAVAILABLE_MSG = "Your Companion is unavailable right now. Everything you record is still saved — please try again later.";
/** Turn a Messages API request body into a proxy call and give back a Response the existing code understands. */
export async function viaProxy(body, feature, idToken, fetchImpl) {
  var req = JSON.parse(body);
  try {
    var result = await callFunction("aiProxy", { appId: APP_ID, feature: proxyFeature(feature), request: { max_tokens: req.max_tokens, system: req.system, messages: req.messages } }, idToken, fetchImpl);
    return new Response(JSON.stringify(result), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    /* v2.31.1: if the AI can't be reached (no US fallback), say so plainly — everything else in the app keeps working */
    var down = e.code === "UNAVAILABLE" || /Failed to fetch|NetworkError|HTTP 404|HTTP 5\d\d|Load failed/i.test(String(e.message || e));
    var msg = e.code === "RESOURCE_EXHAUSTED" ? "Your credit balance is too low (Companion Energy is empty)" : down ? UNAVAILABLE_MSG : String(e.message || e);
    return new Response(JSON.stringify({ type: "error", error: { type: "proxy_error", message: msg } }), { status: 200, headers: { "Content-Type": "application/json" } });
  }
}

/** v2.16.6 ADR 0012 (behind useAccounts): the person tabs after sign-in — own tab first, then household members.
 *  A Hidden member's tab is greyed: "[Name] keeps this private", no data. */
export function householdTabs(selfUid, members, profiles, privacy) {
  var others = Object.keys(members || {}).filter(function(u) { return u !== selfUid; })
    .sort(function(a, b) { return String(((profiles || {})[a] || {}).name || a).localeCompare(String(((profiles || {})[b] || {}).name || b)); });
  return [selfUid].concat(others).map(function(u) {
    var name = ((profiles || {})[u] || {}).name || "Member";
    var pv = (privacy || {})[u] || {};
    var hidden = u !== selfUid && pv.visible !== true;
    return { uid: u, name: name, self: u === selfUid, hidden: hidden, canLog: !hidden && u !== selfUid && pv.logForMe === true, note: hidden ? name + " keeps this private" : "" };
  });
}
