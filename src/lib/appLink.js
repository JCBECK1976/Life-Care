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
