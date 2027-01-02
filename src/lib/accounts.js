// v2.25.0 (Step 5, ADR 0012; flag useAccounts — build only): individual accounts.
// - The shared joint/admin account keeps today's shared data (SHARED_ROOT). Any other account reads and writes ONLY its
//   own data, apps/lifecare/users/{uid}/data/{area} (v2.28.0, ADR 0018: split by area; the family's shared lists in
//   households/{hid}/shared/{area}, or users/{uid}/shared without a family — lib/storage.js does the mapping), switched
//   here at sign-in BEFORE anything is read. It never sees the shared household data.
// - Sign-in: Google (web popup / Android account picker), Email link (no password), Apple (client ready; JC enables
//   the providers in Firebase, GO_LIVE_CHECKLIST).
// - Invite links: ?join=<hid>.<code> (a Platinum family) and ?pilot=<code> (a pilot test user) are kept through sign-in.
import firebase, { auth, setDataRoot } from "./firebase.js";
import { buildFlag, APP_ID } from "./platform.js";
import { isProtectedForDeletion } from "./accountGuard.js";
import { isNative, nativeSignIn, platform } from "./native.js";
import { findSignInLink } from "./signInLink.js";

export function accountsOn() { return buildFlag("useAccounts"); }
/** v2.125.0 (H4, Architect 11 Dec 23:15): shown on the sign-in screens (and a refusal) while personal accounts are off, so
 *  only the household's account opens the data. A tester typed her own Gmail and was refused with no word on which to use. */
export var HOUSEHOLD_EMAIL_HINT = "Use the email your household uses for Lifecare.";
export function storeOf(uid) { return "apps/" + APP_ID + "/users/" + uid + "/data"; }   // v2.28.0: the person's areas
export function familyRootOf(uid, hid) { return hid ? "apps/" + APP_ID + "/households/" + hid + "/shared" : "apps/" + APP_ID + "/users/" + uid + "/shared"; }

/** At sign-in: choose where this person's data lives. Returns { individual }. */
export async function prepareAccount(user) {
  window._lcIndividual = null;
  if (!user || !accountsOn() || await isProtectedForDeletion(user.uid)) { setDataRoot(null); return { individual: false }; }
  setDataRoot(storeOf(user.uid));
  window._lcIndividual = { uid: user.uid, name: user.displayName || (user.email || "").split("@")[0] || "Me" };
  var hid = null; try { hid = (await firebase.database().ref("apps/" + APP_ID + "/memberOf/" + user.uid).once("value")).val(); } catch (e) { hid = null; }
  window._lcFamilyRoot = familyRootOf(user.uid, hid);   // the family's shared lists (a family of one when not in a family)
  await loadHousehold(user.uid).catch(function() { window._lcMembers = null; });
  return { individual: true };
}

/** v2.25.0 / v2.27.3: the family members whose data this person may see (Visible) and write ("log for me").
 *  window._lcMembers = { viewKey: { uid, store, canWrite, name, realKey } }, ordered by name (own tab first, then them).
 *  Every NEW account keeps its own person under "jc" in its own store, so a member whose key clashes with one already
 *  in use gets a unique view key ("m" + part of their account id); storage.js translates it back on every read/write.
 *  Hidden members: window._lcHiddenMembers = [{ name }] — only their name and privacy switch are read (both allowed by the
 *  rules); their data is never requested. window._lcHouseholdReads lists what was read (tests check it). */
export function viewKeyFor(uid) { return "m" + String(uid).toLowerCase().replace(/[^a-z0-9]/g, ""); }   // the whole id: prefixes can clash
export async function loadHousehold(uid) {
  window._lcMembers = null; window._lcHiddenMembers = []; window._lcHouseholdReads = [];
  var db = firebase.database(); var A = "apps/" + APP_ID;
  var read = async function(p) { window._lcHouseholdReads.push(p); try { return (await db.ref(p).once("value")).val(); } catch (e) { return null; } };
  var hid = await read(A + "/memberOf/" + uid); if (!hid) return null;
  var h = await read(A + "/households/" + hid); if (!h) return null;
  var personsIn = async function(root) {   // the person keys in someone's areas (from whichever areas can be read)
    var ks = {};
    for (var a of ["settings", "exercise", "body", "eating", "health"]) { var v = await read(root + "/" + a + "/dashboard_data"); if (v) Object.keys(JSON.parse(v)).forEach(function(k) { ks[k] = true; }); }
    return Object.keys(ks);
  };
  var ownKeys = await personsIn(storeOf(uid));
  var used = {}; (ownKeys.length ? ownKeys : ["jc"]).forEach(function(k) { used[k] = true; });
  var vis = [];
  for (var m of Object.keys(h.members || {})) {
    if (m === uid) continue;
    var pv = (await read(A + "/users/" + m + "/privacy")) || {};
    var name = ((await read(A + "/users/" + m + "/profile")) || {}).name || "Member";
    if (pv.visible !== true) { window._lcHiddenMembers.push({ name: name }); continue; }
    vis.push({ uid: m, name: name, canWrite: pv.logForMe === true || Object.values(pv.logAreas || {}).some(function(x) { return x === true; }) });   // v2.28.1: per-area log-for-me (the rules decide per area)
  }
  vis.sort(function(x, y) { return x.name.localeCompare(y.name); });
  window._lcHiddenMembers.sort(function(x, y) { return x.name.localeCompare(y.name); });
  var out = {};
  for (var v of vis) {
    var keys = await personsIn(storeOf(v.uid));
    keys.forEach(function(k) {
      var view = used[k] ? viewKeyFor(v.uid) + (keys.length > 1 ? k : "") : k;
      for (var n = 2; used[view]; n++) view = viewKeyFor(v.uid) + "x" + n;   // never two people on one key
      used[view] = true;
      out[view] = { uid: v.uid, root: storeOf(v.uid), canWrite: v.canWrite, name: v.name, realKey: k };
    });
  }
  window._lcMembers = Object.keys(out).length ? out : null;
  return window._lcMembers;
}

/* ---------- invite links, kept through sign-in ---------- */
var INV = "lc_pending_invite";
export function captureInvite(search) {
  var q = new URLSearchParams(search || (typeof location !== "undefined" ? location.search : ""));
  var j = q.get("join"), p = q.get("pilot"), inv = null;
  if (j && /^[\w-]+\.[\w-]+$/.test(j)) inv = { kind: "family", hid: j.split(".")[0], code: j.split(".")[1] };
  else if (p && /^[\w-]+$/.test(p)) inv = { kind: "pilot", code: p };
  if (inv) { try { sessionStorage.setItem(INV, JSON.stringify(inv)); } catch (e) { /* ignore */ } }
  return inv;
}
export function pendingInvite() { try { return JSON.parse(sessionStorage.getItem(INV) || "null"); } catch (e) { return null; } }
export function clearInvite() {
  try { sessionStorage.removeItem(INV); } catch (e) { /* ignore */ }
  try { var u = new URL(location.href); u.searchParams.delete("join"); u.searchParams.delete("pilot"); history.replaceState(null, "", u.toString()); } catch (e) { /* ignore */ }
}

/* ---------- sign-in methods ---------- */
var EMAIL = "lc_email_for_link";
/** Email link: send a one-tap sign-in link (no password). */
export async function sendEmailLink(email) {
  var url = location.origin + location.pathname + location.search;
  await auth.sendSignInLinkToEmail(email, { url: url, handleCodeInApp: true });
  try { localStorage.setItem(EMAIL, email); } catch (e) { /* ignore */ }
}
/** Coming back from the email: finish signing in. Asks for the address if it was opened on another device. */
export async function completeEmailLink(askEmail) {
  if (!auth.isSignInWithEmailLink(location.href)) return false;
  var email = null; try { email = localStorage.getItem(EMAIL); } catch (e) { /* ignore */ }
  if (!email && askEmail) email = await askEmail();
  if (!email) return false;
  await auth.signInWithEmailLink(email, location.href);
  setSignInMethod("emailLink");
  try { localStorage.removeItem(EMAIL); } catch (e) { /* ignore */ }
  try { var u = new URL(location.href); ["apiKey", "oobCode", "mode", "lang"].forEach(function(k) { u.searchParams.delete(k); }); history.replaceState(null, "", u.toString()); } catch (e) { /* ignore */ }
  return true;
}
/* v2.104.0 (S2, Architect 7 Dec 14:50; plan B for P1 [16]): EMAIL-LINK sign-in INSIDE the phone app, for when Google
   sign-in can't work there (the Play post-quantum signing key, S1). The app can't receive the link itself (no link domain
   of our own), so the person COPIES the link from the email and PASTES it into the app. Firebase keeps one account per
   email address, so the household's address signs in to the SAME account as Google (same UID; proven on the emulator)
   and lands in the household data. The switch: ON in the phone app only (S1: Play has no opt-out of quantum-ready). */
export var NATIVE_EMAIL_LINK = true;
export function nativeEmailLinkOn() { return NATIVE_EMAIL_LINK && nativeSignIn(); }
/** Where the email's link would open if tapped (the web app; an authorised domain). Pasting it into the app is the way. */
export var ANDROID_PACKAGE = "com.companionappsstudio.lifecare";
export var EMAIL_LINK_CONTINUE = "https://jcbeck1976.github.io/Life-Care/?src=app";   // v2.128.1 (H3a): src=app marks links the phone app asked for
/* v2.108.1 (P1, Architect 7 Dec 22:50): "Sign in" did nothing visible on JC's phone. Each send is remembered (email, time,
   how many) so the paste step survives Android restarting the app while the person is in the mail app, and the Details
   can say which email is the newest (each send makes the earlier links stop working). */
var SENT = "lc_link_sent";
export function linkSent() { try { return JSON.parse(localStorage.getItem(SENT) || "null"); } catch (e) { return null; } }
export async function sendNativeEmailLink(email) {
  try { localStorage.setItem(EMAIL, email); } catch (e) { /* ignore */ }   // v2.109.0: remembered BEFORE the email can arrive
  // v2.109.0 (A3): the link is made for the Android app too, so tapping it opens the app (Android App Links)
  await auth.sendSignInLinkToEmail(email, { url: EMAIL_LINK_CONTINUE, handleCodeInApp: true, android: { packageName: ANDROID_PACKAGE, installApp: false } });
  try { localStorage.setItem(EMAIL, email); var p = linkSent(); localStorage.setItem(SENT, JSON.stringify({ email: email, at: Date.now(), count: (p && p.email === email ? p.count : 0) + 1 })); } catch (e) { /* ignore */ }
}
/** The facts shown in the Details box when a pasted link fails (no secrets: never the link's code or key). */
export function linkFacts(email, pasted, err) {
  var link = findSignInLink(pasted), ok = false, host = "—";
  try { ok = !!link && auth.isSignInWithEmailLink(link); } catch (e) { ok = false; }
  try { host = link ? new URL(link).host : (String(pasted || "").trim() ? new URL(String(pasted).trim()).host : "—"); } catch (e) { host = "not a web address"; }
  var sent = linkSent(), when = sent ? new Date(sent.at) : null;
  return [
    ["Tap received", "yes"],   // v2.108.2 (P1): the tap reached the code
    ["Pasted length", String(String(pasted || "").length)],
    ["Error code", String((err && err.code) || "—")],
    ["Error", String((err && err.message) || err || "")],
    ["Sign-in link", ok ? "yes" : "no"],
    ["Link host", host],
    ["Email used", email || "—"],
    ["Link sent to", sent ? sent.email : "— (not sent from this phone)"],
    ["Links sent", sent ? sent.count + " (newest at " + when.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + "; only the newest works)" : "0"],
    ["Auth domain", (firebase.app().options && firebase.app().options.authDomain) || "—"],
    ["Signed in now", auth.currentUser ? "yes" : "no"],
  ];
}
/** Finish signing in with a pasted link. Throws a plain message when the paste isn't a sign-in link, and an error with
 *  code "timeout" when Firebase doesn't answer in time (never a silent wait). */
export async function completePastedLink(email, pasted) {
  var link = findSignInLink(pasted), ok = false;
  try { ok = !!link && auth.isSignInWithEmailLink(link); } catch (e) { ok = false; }
  if (!String(pasted || "").trim()) { var ee = new Error("Paste the link from the email first: in the email, press and hold the sign-in link, choose Copy link, then paste it in the box."); ee.code = "empty"; throw ee; }
  if (!ok) { var p40 = String(pasted).trim().replace(/\s+/g, " "), ne = new Error("That doesn't look like a sign-in link: \u201c" + p40.slice(0, 40) + (p40.length > 40 ? "\u2026" : "") + "\u201d. Copy the whole link from the newest email and paste it here."); ne.code = "not-a-sign-in-link"; throw ne; }
  var ms = (typeof window !== "undefined" && window.__lcLinkTimeoutMs) || 20000, timer;
  var late = new Promise(function(_, rej) { timer = setTimeout(function() { var te = new Error("No answer from Firebase after " + Math.round(ms / 1000) + " seconds. Check the phone is online and try again."); te.code = "timeout"; rej(te); }, ms); });
  try { await Promise.race([auth.signInWithEmailLink(email, link), late]); } finally { clearTimeout(timer); }
  setSignInMethod("emailLink");
  try { localStorage.removeItem(EMAIL); localStorage.removeItem(SENT); } catch (e) { /* ignore */ }
}
/* v2.109.0 (B2): the Account card says how this session signed in. Firebase reports an email link as "password", so the
   app remembers its own email-link sign-ins here (cleared at sign-out). */
var METHOD = "lc_signin_method";
export function signInMethod() { try { return localStorage.getItem(METHOD) || ""; } catch (e) { return ""; } }
export function setSignInMethod(m) { try { if (m) localStorage.setItem(METHOD, m); else localStorage.removeItem(METHOD); } catch (e) { /* ignore */ } }
export function savedLinkEmail() { try { return localStorage.getItem(EMAIL) || ""; } catch (e) { return ""; } }
/** Apple: web popup; in the native app, the system Apple sign-in (iOS) via the social-login plugin. */
export async function appleSignIn() {
  if (isNative()) {   // v2.29.0: the system Apple sign-in on iPhone (required by Apple when Google sign-in is offered)
    var SL = (await import("@capgo/capacitor-social-login")).SocialLogin;
    try { await SL.initialize({ apple: {} }); } catch (e) { /* already set up */ }
    var raw = Math.random().toString(36).slice(2) + Date.now().toString(36);
    /* v2.157.x (iOS only, item 7): Firebase checks that Apple's token carries SHA-256(raw nonce) in hex; the plugin hands
       the nonce to Apple unchanged, so iOS sends the hash to Apple and the raw nonce to Firebase. Android: unchanged. */
    var sent = raw;
    if (platform() === "ios") { var h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)); sent = Array.from(new Uint8Array(h)).map(function(b) { return b.toString(16).padStart(2, "0"); }).join(""); }
    var r = await SL.login({ provider: "apple", options: { scopes: ["email", "name"], nonce: sent } });
    var tok = r && r.result && (r.result.idToken || (r.result.accessToken && r.result.accessToken.token));
    var cred = new firebase.auth.OAuthProvider("apple.com").credential({ idToken: tok, rawNonce: raw });
    return auth.signInWithCredential(cred);
  }
  var p = new firebase.auth.OAuthProvider("apple.com"); p.addScope("email"); p.addScope("name");
  return auth.signInWithPopup(p);
}
