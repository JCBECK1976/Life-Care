// v2.129.0 (A1): made the household account an admin for the go-live switches (platform/admins/<uid> = true).
// RETIRED by P1b (Architect 24 Dec 21:30): no account ID is kept in the repo any more, and the admin entry already
// exists in live data (set by this script in December). To add another admin, use the Firebase console
// (Realtime Database → platform → admins). The workflow "Make me admin" now only explains this and stops.
// Usage: node scripts/make-admin.mjs [--dry-run]   → prints the notice and exits 1. It never reads or writes anything.
export const RETIRED = "make-admin is retired (P1b): the admin entry is already in live data and no account ID is kept in the repo. Add admins in the Firebase console.";
export async function makeAdmin() { throw new Error(RETIRED); }

if (process.argv[1] && process.argv[1].endsWith("make-admin.mjs")) {
  console.error("::error::" + RETIRED);
  process.exit(1);
}
