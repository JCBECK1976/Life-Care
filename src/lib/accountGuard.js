// v2.21.1 SAFETY (JC, 17 Nov): the joint/admin account must never be deletable from the app. The live database rules
// are locked to its UID (database.rules.json); if that Google sign-in were deleted, signing in again would create a NEW
// UID and lock JC and Becks out of all their data. Database rules can't stop a person deleting their own sign-in, so
// this guard is enforced in the deletion code (deleteMyAccount) and on the server (functions deleteAccount), not only
// in the UI.
import firebase from "./firebase.js";

// The UID the live rules are locked to (also in database.rules.json). SEC-REPO P1 (Architect 24 Dec): no longer in this
// public file. It comes from VITE_LOCKED_UIDS at build time (scripts/build-pages.sh and build-native.sh pass the repo
// secret LC_LOCKED_UIDS and refuse to build prod/beta/build without it). Not configured (outside dev) → deletions are
// refused for everyone (lockedConfigured(), fail closed).
export var LOCKED_UIDS = String(import.meta.env.VITE_LOCKED_UIDS || "").split(",").map(function(s) { return s.trim(); }).filter(Boolean);
export function lockedConfigured() { return LOCKED_UIDS.length > 0 || !!import.meta.env.DEV; }
export var RECENT_SIGN_IN_MS = 5 * 60 * 1000;
export var PROTECTED_MSG = "This account can't be deleted here: contact the developer.";

/** True for the rules-locked UID, any UID in platform/admins, and (dev/emulator only) the test admin. Unknown → protected. */
export async function isProtectedAccount(uid) {
  if (!uid) return true;
  if (LOCKED_UIDS.indexOf(uid) >= 0) return true;
  if (import.meta.env.DEV && uid === "test-uid-jc") return true;   // the emulator rules' locked test UID
  try { var v = (await firebase.database().ref("platform/admins/" + uid).once("value")).val(); if (v === true) return true; }
  catch (e) { /* platform/ isn't readable under today's rules: the locked-UID list decides */ }
  return false;
}
/** A deletion needs a sign-in within the last 5 minutes. */
export function needsRecentSignIn(lastSignInTime, now) {
  var t = Date.parse(lastSignInTime || ""); if (!isFinite(t)) return true;
  return (now || Date.now()) - t > RECENT_SIGN_IN_MS;
}
