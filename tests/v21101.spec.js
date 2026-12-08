// v2.110.1 (A3): "Deploy hosting (assetlinks)" — JC publishes the Android App Links proof from his phone (GitHub app), no Firebase CLI.
import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const WF = ".github/workflows/deploy-hosting.yml";
const FP = Array.from({ length: 32 }, (_, i) => (i * 7 % 256).toString(16).toUpperCase().padStart(2, "0")).join(":");

test("A3 workflow: manual, main only, JC's approval, dry run by default, hosting only, guarded", () => {
  expect(existsSync(WF)).toBe(true);
  const y = readFileSync(WF, "utf8");
  expect(y).toMatch(/^name: Deploy hosting \(assetlinks\)$/m);
  expect(y).toMatch(/on:\s*\n\s*workflow_dispatch:/);
  expect(y).not.toMatch(/^\s*(push|pull_request|schedule):/m);
  expect(y).toContain("if: github.ref == 'refs/heads/main'");
  expect(y).toMatch(/environment: production/);
  expect(y).toMatch(/dry_run:\s*\n[^\n]*\n\s*type: boolean\s*\n\s*default: true/);
  expect(y).toContain("secrets.FIREBASE_DEPLOY_SERVICE_ACCOUNT");
  expect(y).toContain("--config firebase.hosting.json");
  expect(y).toContain("--only hosting");
  expect(y).not.toMatch(/--only[^\n]*(database|functions)/);
  expect(y).toContain("node scripts/make-assetlinks.mjs --check");
  expect(y).toContain("lc-hosting.txt");          // the "is this site ours?" guard
  expect(y).toContain("replace_existing_site");
  expect(y).toMatch(/Remove the key[\s\S]*if: always\(\)/);
});

test("A3 config: hosting-only deploy config; the emulator config has no hosting", () => {
  const h = JSON.parse(readFileSync("firebase.hosting.json", "utf8"));
  expect(Object.keys(h)).toEqual(["hosting"]);
  expect(h.hosting.public).toBe("hosting");
  expect(h.hosting.ignore).toEqual(["README.md"]);           // .well-known (a dot folder) must NOT be ignored
  expect(JSON.stringify(h.hosting.headers)).toContain("application/json");
  expect(JSON.parse(readFileSync("firebase.json", "utf8")).hosting).toBeUndefined();
  expect(existsSync("hosting/lc-hosting.txt")).toBe(true);
});

test("A3 make-assetlinks --check: good file passes; missing, bad fingerprint or wrong package fail with a message", () => {
  const d = mkdtempSync(join(tmpdir(), "al-"));
  const run = (f) => spawnSync(process.execPath, ["scripts/make-assetlinks.mjs", "--check", f], { encoding: "utf8" });
  const good = [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: "com.companionappsstudio.lifecare", sha256_cert_fingerprints: [FP] } }];
  writeFileSync(join(d, "good.json"), JSON.stringify(good));
  const ok = run(join(d, "good.json"));
  expect(ok.status, ok.stderr).toBe(0);
  expect(ok.stdout).toContain("1 fingerprint");

  const missing = run(join(d, "none.json"));
  expect(missing.status).not.toBe(0);
  expect(missing.stderr).toContain("make-assetlinks.mjs <SHA256>");

  const bad = structuredClone(good); bad[0].target.sha256_cert_fingerprints = ["AB:CD"];
  writeFileSync(join(d, "bad.json"), JSON.stringify(bad));
  expect(run(join(d, "bad.json")).stderr).toContain("not a SHA-256 fingerprint");

  const pkg = structuredClone(good); pkg[0].target.package_name = "com.example.other";
  writeFileSync(join(d, "pkg.json"), JSON.stringify(pkg));
  expect(run(join(d, "pkg.json")).status).not.toBe(0);
});
