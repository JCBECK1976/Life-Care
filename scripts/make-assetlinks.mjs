// v2.109.0 (A3): writes hosting/.well-known/assetlinks.json — proof for Android that the app may open the sign-in links on
// the Firebase auth domain. It needs the SHA-256 of EVERY key the app can be signed with: Play's two app-signing keys
// (classical + quantum-ready) and the upload key — Play Console → Test and release → App integrity → App signing.
// Usage: node scripts/make-assetlinks.mjs <SHA256> [<SHA256> …]   (public values, not secrets)
//        node scripts/make-assetlinks.mjs --check [file]   (v2.110.1: checks a file, default hosting/.well-known/assetlinks.json)
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PACKAGE = "com.companionappsstudio.lifecare";
const FP = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
export function assetLinks(pkg, fingerprints) {
  const fps = fingerprints.map((f) => String(f).trim().toUpperCase());
  if (!fps.length) throw new Error("at least one SHA-256 fingerprint is needed");
  fps.forEach((f) => { if (!FP.test(f)) throw new Error("not a SHA-256 fingerprint (32 pairs like AB:CD:…): " + f); });
  return [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: fps } }];
}
export const FILE = "hosting/.well-known/assetlinks.json";
// v2.110.1: the file must be exactly what assetLinks() makes for our package (used by "Deploy hosting (assetlinks)").
export function checkFile(file = FILE) {
  if (!existsSync(file)) throw new Error(file + " is missing. Make it first: node scripts/make-assetlinks.mjs <SHA256> [<SHA256> …]");
  const got = JSON.parse(readFileSync(file, "utf8"));
  const fps = got?.[0]?.target?.sha256_cert_fingerprints || [];
  const want = assetLinks(PACKAGE, fps);
  if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(file + " is not the assetlinks.json for " + PACKAGE + " (remake it with this script)");
  return fps.length;
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === "--check") {
  try { const n = checkFile(process.argv[3]); console.log("✓ " + (process.argv[3] || FILE) + ": " + PACKAGE + ", " + n + " fingerprint(s)"); }
  catch (e) { console.error("✗ " + e.message); process.exit(1); }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = assetLinks(PACKAGE, process.argv.slice(2));
  mkdirSync("hosting/.well-known", { recursive: true });
  writeFileSync(FILE, JSON.stringify(out, null, 2) + "\n");
  console.log("wrote hosting/.well-known/assetlinks.json with " + out[0].target.sha256_cert_fingerprints.length + " fingerprint(s)");
}
