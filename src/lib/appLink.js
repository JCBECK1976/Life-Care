// v2.109.0 (A3, Architect 8 Dec 09:40): tapping the sign-in email's link OPENS THE APP (Android App Links). The email's
// link is Firebase's action URL on the project's auth domain (…firebaseapp.com/__/auth/action?mode=signIn&oobCode=…), or a
// /__/auth/links?link=… wrapper around it. The app's manifest claims those paths (autoVerify), and assetlinks.json on the
// domain (scripts/make-assetlinks.mjs → hosting/) proves the app owns them. Pure; tested on its own.
import { findSignInLink } from "./signInLink.js";

export var AUTH_LINK_HOSTS = ["life-care-app-64d04.firebaseapp.com", "life-care-app-64d04.web.app"];
var PATHS = ["/__/auth/action", "/__/auth/links"];

/** The sign-in link inside a URL the app was opened with, or null when it isn't one of ours. `extraHosts` lets the dev
 *  server accept the local auth emulator's links. */
export function appLinkFor(url, extraHosts) {
  var u; try { u = new URL(String(url || "")); } catch (e) { return null; }
  var hosts = AUTH_LINK_HOSTS.concat(extraHosts || []);
  var ours = hosts.indexOf(u.host) >= 0 && (PATHS.some(function(p) { return u.pathname.indexOf(p) === 0; }) || (extraHosts || []).indexOf(u.host) >= 0);
  if (!ours) return null;
  var link = findSignInLink(url); if (!link) return null;
  try { if (hosts.indexOf(new URL(link).host) < 0) return null; } catch (e) { return null; }
  return link;
}
export function isAuthAppLink(url, extraHosts) { return !!appLinkFor(url, extraHosts); }

/* v2.126.0 (H3 part 1, Architect 11 Dec 23:15): a tester's sign-in link opened in Chrome and signed the WEBSITE in. On an
   Android phone's browser, a sign-in link (the web app's URL with mode=signIn&oobCode=…) is turned into an Android intent link
   for the Lifecare package, to the same Firebase action link the app claims (above); the page shows one button with it and
   doesn't sign the website in. Not installed → Play's page for the app. Null anywhere else. Pure; tested on its own. */
export var LC_PACKAGE = "com.companionappsstudio.lifecare";
export var LC_PLAY_URL = "https://play.google.com/store/apps/details?id=" + LC_PACKAGE;
/* v2.128.1 (H3a): a link the phone app asked for carries src=app in its continue URL (accounts.js EMAIL_LINK_CONTINUE): on the
   landing page itself, or inside the continueUrl parameter of the firebaseapp.com action link. */
function fromApp(q) {
  if (q.get("src") === "app") return true;
  var c = q.get("continueUrl"); if (!c) return false;
  try { return new URL(c).searchParams.get("src") === "app"; } catch (e) { return false; }
}
export function openInAppLink(href, userAgent) {
  if (!/\bAndroid\b/i.test(String(userAgent || ""))) return null;
  var u; try { u = new URL(String(href || "")); } catch (e) { return null; }
  var q = u.searchParams; if (q.get("mode") !== "signIn" || !q.get("oobCode")) return null;
  if (!fromApp(q)) return null;   // v2.128.1 (H3a, Architect 12 Dec 13:55): only links the app asked for; the website's sign the website in
  var keep = new URLSearchParams();
  ["apiKey", "oobCode", "mode", "lang", "continueUrl"].forEach(function(k) { if (q.get(k) != null) keep.set(k, q.get(k)); });
  return "intent://" + AUTH_LINK_HOSTS[0] + PATHS[0] + "?" + keep.toString() + "#Intent;scheme=https;package=" + LC_PACKAGE + ";S.browser_fallback_url=" + encodeURIComponent(LC_PLAY_URL) + ";end";
}
