// v2.21.0 (N1, Android via Google Play internal testing): the web app runs inside a Capacitor shell.
// Everything here is a no-op on the web. Plugins are loaded only inside the native app.
import { Capacitor } from "@capacitor/core";

/** v2.29.0: "ios" | "android" | "web" */
export function platform() { try { return Capacitor.getPlatform(); } catch (e) { return "web"; } }
export function isNative() { try { return Capacitor.isNativePlatform(); } catch (e) { return false; } }

// Google blocks its sign-in page inside app WebViews, so the native app signs in with Android's own Google account picker
// (Credential Manager) and hands the ID token to Firebase. Needs the app's SHA-1 fingerprints in Firebase (J steps).
var ready = null;
/* v2.103.1: tests stand in for the native plugins with window.__lcNativeSignIn = { login, appInfo } (never set in the app). */
function standIn() { return typeof window !== "undefined" && window.__lcNativeSignIn ? window.__lcNativeSignIn : null; }
/** The native Google account picker is used (the Android / iPhone app; or the tests' stand-in). */
export function nativeSignIn() { return isNative() || !!standIn(); }
async function social() {
  if (standIn()) return { login: standIn().login, logout: async function() {} };
  const { SocialLogin } = await import("@capgo/capacitor-social-login");
  /* v2.29.0: on iPhone Google also needs the iOS client ID (J15); Apple sign-in is native there (no extra settings). */
  if (!ready) ready = SocialLogin.initialize(Object.assign({ google: { webClientId: import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID, iOSClientId: import.meta.env.VITE_GOOGLE_IOS_CLIENT_ID || undefined, mode: "online" } }, platform() === "ios" ? { apple: {} } : {}));
  await ready;
  return SocialLogin;
}
// v2.103.1 (P1 [16] "Account reauth failed", Architect 3 Dec 22:50, step 4): the two Google flows the plugin offers, with
// the account options EXPLICIT (both false = every Google account on the phone, no silent auto-pick). "standard" is the
// Sign in with Google button flow (the default since v2.21.0); "bottom" is the Credential Manager bottom sheet.
export var SIGN_IN_STYLES = {
  standard: { style: "standard", filterByAuthorizedAccounts: false, autoSelectEnabled: false },
  bottom: { style: "bottom", filterByAuthorizedAccounts: false, autoSelectEnabled: false },
};
var lastStyle = "standard";
export async function nativeGoogleSignIn(firebase, auth, style) {
  lastStyle = SIGN_IN_STYLES[style] ? style : "standard";
  const SocialLogin = await social();
  /* v2.72.1 (Architect 30 Nov 22:50, P1): NO custom scopes. The plugin always asks for email, profile and openid (the ID
     token Firebase needs); any `scopes` on Android requires the plugin's modified MainActivity and otherwise fails with
     "You CANNOT use scopes without modifying the main activity". Health Connect permissions don't go through Google sign-in.
     Guarded by tests/v2721.spec.js. */
  const r = await SocialLogin.login({ provider: "google", options: Object.assign({}, SIGN_IN_STYLES[lastStyle]) });
  const idToken = r && r.result && (r.result.idToken || (r.result.credential && r.result.credential.idToken));
  if (!idToken) throw new Error("Google didn't return a sign-in token");
  return auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(idToken));
}
/** The web client ID shown in Details: its start and end only (it's public, but no need to show it whole). */
export function maskClientId(id) {
  if (!id) return "(not set)";
  var m = String(id).match(/^(\d+-[a-z0-9]{4})[a-z0-9]*(\.apps\.googleusercontent\.com)$/i);
  return m ? m[1] + "…" + m[2] : String(id).slice(0, 17) + "…";
}
/** v2.103.1 (P1 [16], step 1): what the sign-in "Details" shows after a native sign-in failure — the RUNNING app's package
 *  and signing SHA-1 (LcAppInfo; the same values the plugin logs under GoogleProvider), the web client ID this build
 *  passes to Google (masked), the flow tried and the error. Public identifiers only; never a token or a secret. */
export async function signInDetails(err) {
  var info = {};
  try {
    if (standIn() && standIn().appInfo) info = await standIn().appInfo();
    else if (isNative()) { const { registerPlugin } = await import("@capacitor/core"); info = await registerPlugin("LcAppInfo").info(); }
  } catch (e) { info = { error: String((e && e.message) || e) }; }
  var o = SIGN_IN_STYLES[lastStyle];
  return [
    ["Package", info.package || "unknown"],
    ["Signing SHA-1", info.signingSha1 || "unknown"],
    ["App version", (info.versionName || "?") + " (" + (info.versionCode != null ? info.versionCode : "?") + ")"],
    ["Android", info.sdk != null ? "API " + info.sdk : "?"],
    ["Web client ID", maskClientId(import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID)],
    ["Google flow", o.style + " · filterByAuthorizedAccounts " + o.filterByAuthorizedAccounts + " · autoSelectEnabled " + o.autoSelectEnabled],
    ["Error", String((err && (err.message || err.errorMessage)) || err || "")],
    ["Error code", String((err && err.code) || "—")],
  ].concat(info.error ? [["App info error", info.error]] : []);
}
/** v2.109.0: the running app's version name and code (LcAppInfo), or {} on the web. */
export async function appInfo() {
  if (standIn() && standIn().appInfo) return standIn().appInfo();
  if (!isNative()) return {};
  const { registerPlugin } = await import("@capacitor/core");
  return registerPlugin("LcAppInfo").info();
}
/** v2.109.0 (A3): the URLs the app is opened with (Android App Links): the one that started it, then each one while it
 *  runs. Returns a stop function. Tests stand in with window.__lcNativeSignIn.appLinks = { launchUrl, listen(cb) }. */
export function listenAppLinks(cb) {
  var si = standIn();
  if (si && si.appLinks) {
    if (si.appLinks.launchUrl) setTimeout(function() { cb(si.appLinks.launchUrl); }, 0);
    return si.appLinks.listen(function(e) { cb(e && e.url ? e.url : e); }) || function() {};
  }
  if (!isNative()) return function() {};
  var handle = null, stopped = false;
  import("@capacitor/app").then(async function(m) {
    if (stopped) return;
    try { var l = await m.App.getLaunchUrl(); if (l && l.url) cb(l.url); } catch (e) { /* none */ }
    handle = await m.App.addListener("appUrlOpen", function(e) { cb(e.url); });
    if (stopped && handle) handle.remove();
  }).catch(function() { /* no plugin */ });
  return function() { stopped = true; if (handle) handle.remove(); };
}
export async function nativeSignOut() { if (!isNative()) return; try { const SocialLogin = await social(); await SocialLogin.logout({ provider: "google" }); } catch (e) { /* already signed out */ } }

// The Android Back button closes an open dialog or sheet (as Esc does on a keyboard); otherwise it leaves the app.
export async function installNativeBackButton() {
  if (!isNative()) return;
  const { App } = await import("@capacitor/app");
  App.addListener("backButton", function() {
    if (document.querySelector('[role="dialog"], [data-testid="picker-sheet"]')) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    } else { App.minimizeApp(); }
  });
}

/** v2.30.1 (FINAL DROP Part 6): the app follows the phone's text size (Settings → Display → Font size on Android,
 *  Larger Text on iPhone), up to 200%; the layouts reflow (tested at double-size text, 360 px wide). */
export async function followPhoneTextSize(deps) {
  if (!(deps && deps.native) && !isNative()) return null;
  try {
    var TZ = (deps && deps.plugin) || (await import("@capacitor/text-zoom")).TextZoom;
    var pref = await TZ.getPreferred();
    var v = Math.max(1, Math.min(2, Number(pref && pref.value) || 1));
    await TZ.set({ value: v });
    return v;
  } catch (e) { return null; }
}
/** v2.34.0: the text size is read again whenever the app comes back to the front, so changing it in the phone's
 *  settings (Android Font size, iPhone Larger Text / Dynamic Type) takes effect without restarting the app. */
export function watchPhoneTextSize(deps) {
  if (!(deps && deps.native) && !isNative()) return function() {};
  var again = function() { if (document.visibilityState !== "hidden") followPhoneTextSize(deps); };
  document.addEventListener("resume", again);            // Capacitor: back from the background
  document.addEventListener("visibilitychange", again);
  return function() { document.removeEventListener("resume", again); document.removeEventListener("visibilitychange", again); };
}
