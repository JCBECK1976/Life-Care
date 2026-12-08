// v2.109.0 (A3): writes hosting/.well-known/assetlinks.json — proof for Android that the app may open the sign-in links on
// the Firebase auth domain. It needs the SHA-256 of EVERY key the app can be signed with: Play's two app-signing keys
// (classical + quantum-ready) and the upload key — Play Console → Test and release → App integrity → App signing.
// Usage: node scripts/make-assetlinks.mjs <SHA256> [<SHA256> …]   (public values, not secrets)
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PACKAGE = "com.companionappsstudio.lifecare";
const FP = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
export function assetLinks(pkg, fingerprints) {
  const fps = fingerprints.map((f) => String(f).trim().toUpperCase());
  if (!fps.length) throw new Error("at least one SHA-256 fingerprint is needed");
  fps.forEach((f) => { if (!FP.test(f)) throw new Error("not a SHA-256 fingerprint (32 pairs like AB:CD:…): " + f); });
  return [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: fps } }];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = assetLinks(PACKAGE, process.argv.slice(2));
  mkdirSync("hosting/.well-known", { recursive: true });
  writeFileSync("hosting/.well-known/assetlinks.json", JSON.stringify(out, null, 2) + "\n");
  console.log("wrote hosting/.well-known/assetlinks.json with " + out[0].target.sha256_cert_fingerprints.length + " fingerprint(s)");
}
