// v2.21.1 SAFETY (JC, 17 Nov): the joint/admin account must never be deletable from the app. The live database rules
// are locked to it (since P1b by the data flag platform/protected/<uid>, no ID in the repo); if that Google sign-in were deleted, signing in again would create a NEW
// UID and lock JC and Becks out of all their data. Database rules can't stop a person deleting their own sign-in, so
// this guard is enforced in the deletion code (deleteMyAccount) and on the server (functions deleteAccount), not only
// in the UI.
import firebase from "./firebase.js";

export var RECENT_SIGN_IN_MS = 5 * 60 * 1000;
export var PROTECTED_MSG = "This account can't be deleted here: contact the developer.";

/** P1b (Architect 24 Dec 21:30): no account ID in the app. True when platform/protected/<uid> or platform/admins/<uid>
 *  is exactly true (each readable only by its own account), and (dev/emulator only) for the test household account.
 *  A REFUSED read of platform/protected counts as "no flag": that happens only before the P1b rules are deployed, when
 *  the household account is still recognised by its admin entry (it is an admin). Any other failure (offline, error)
 *  fails CLOSED: protected, so a deletion is refused, never allowed by mistake. */
export async function isProtectedAccount(uid) {
  if (!uid) return true;
  if (import.meta.env.DEV && uid === "test-uid-jc") return true;   // the emulator's test household account
  var db = firebase.database();
  var denied = function(e) { return /permission/i.test(String((e && (e.code || e.message)) || e)); };
  try {
    var prot = null;
    try { prot = (await db.ref("platform/protected/" + uid).once("value")).val(); } catch (e) { if (!denied(e)) throw e; }
    if (prot === true) return true;
    return (await db.ref("platform/admins/" + uid).once("value")).val() === true;
  } catch (e) { return true; }
}
/** A deletion needs a sign-in within the last 5 minutes. */
export function needsRecentSignIn(lastSignInTime, now) {
  var t = Date.parse(lastSignInTime || ""); if (!isFinite(t)) return true;
  return (now || Date.now()) - t > RECENT_SIGN_IN_MS;
}
