import { test, expect } from "@playwright/test";
import fs from "node:fs";

// v2.72.1 (Architect 30 Nov 22:50, P1): native Android Google sign-in failed with "You CANNOT use scopes without
// modifying the main activity". The capgo plugin always asks for email, profile and openid (the ID token Firebase needs);
// passing ANY `scopes` on Android needs MainActivity to implement ModifiedMainActivityForSocialLoginPlugin. We need no
// extra scopes, so the Google call passes none (option a). Guard: scopes can't come back without that MainActivity change.
const native = fs.readFileSync("src/lib/native.js", "utf8");
const main = fs.readFileSync("android/app/src/main/java/com/companionappsstudio/lifecare/MainActivity.java", "utf8");

test("the native Google login passes no scopes (unless MainActivity is the plugin's modified activity)", () => {
  const calls = native.match(/login\(\s*\{\s*provider:\s*"google"[^)]*\)/g) || [];
  expect(calls.length).toBeGreaterThan(0);
  const modified = /implements\s+[^{]*ModifiedMainActivityForSocialLoginPlugin/.test(main);
  for (const c of calls) if (!modified) expect(c).not.toMatch(/scopes/);
});
