// v2.21.1 SAFETY (JC, 17 Nov): the joint/admin account must never be deletable from the app. The live database rules
// are locked to it (since P1b by the data flag platform/protected/<uid>, no ID in the repo); if that Google sign-in were deleted, signing in again would create a NEW
// UID and lock JC and Becks out of all their data. Database rules can't stop a person deleting their own sign-in, so
// this guard is enforced in the deletion code (deleteMyAccount) and on the server (functions deleteAccount), not only
// in the UI.
import firebase from "./firebase.js";

export var RECENT_SIGN_IN_MS = 5 * 60 * 1000;
export var PROTECTED_MSG = "This account can't be deleted here: contact the developer.";

// P1b (Architect 24 Dec 21:30) + review 25 Dec 12:45: no account ID in the app, and two guards split BY PURPOSE.
// Both read only the signed-in account's own entries: platform/protected/<uid> and platform/admins/<uid> (exactly true).
// The server stays authoritative for deletion, consent and AI calls; these guards decide what the app shows and does.
function readFlags(uid) {
  var db = firebase.database();
  var denied = function(e) { return /permission/i.test(String((e && (e.code || e.message)) || e)); };
  return (async function() {
    var prot = null;   // a REFUSED read = "no flag" (only before the P1b rules deploy); other errors propagate
    try { prot = (await db.ref("platform/protected/" + uid).once("value")).val(); } catch (e) { if (!denied(e)) throw e; }
    if (prot === true) return true;
    return (await db.ref("platform/admins/" + uid).once("value")).val() === true;
  })();
}
/** Deletion (and joint-vs-individual data space): fails CLOSED. No uid or any read failure = protected, so a deletion
 *  is refused and the household is never routed into an empty individual space by mistake. */
export async function isProtectedForDeletion(uid) {
  if (!uid) return true;
  if (import.meta.env.DEV && uid === "test-uid-jc") return true;   // the emulator's test household account
  try { return await readFlags(uid); } catch (e) { return true; }
}
/** Consent exemption (and admin-only screens, plan reading): exempt ONLY on a flag that reads exactly true. Any error or
 *  refusal = NOT exempt, so onboarding/consent is shown and admin cards stay hidden. */
export async function isConsentExempt(uid) {
  if (!uid) return false;
  if (import.meta.env.DEV && uid === "test-uid-jc") return true;
  try { return await readFlags(uid); } catch (e) { return false; }
}
/** A deletion needs a sign-in within the last 5 minutes. */
export function needsRecentSignIn(lastSignInTime, now) {
  var t = Date.parse(lastSignInTime || ""); if (!isFinite(t)) return true;
  return (now || Date.now()) - t > RECENT_SIGN_IN_MS;
}
