import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { execFile } from "node:child_process";
import YAML from "yaml";

// v2.103.2 (Architect 3 Dec 22:50: "make play-upload.mjs print WHICH check failed"). Traced run #3 (and #2): the Play upload
// never ran — in android-internal.yml the step's run line was a plain YAML scalar, and " #${{ github.run_number }}" starts
// a YAML COMMENT, so the command was cut at "(main" and bash stopped with "unexpected EOF while looking for matching `"'"
// (exit 2), before the key was even read. Fix: the run is a block scalar (the whole line reaches bash). And the script now
// says which key check failed, never a value.
const run = (env) => new Promise((r) => execFile("node", ["scripts/play-upload.mjs", "com.companionappsstudio.lifecare", "x.aab", "internal", "completed", "v"],
  { env: { ...process.env, PLAY_TOKEN_URL: "http://127.0.0.1:9/none", PLAY_API_ROOT: "http://127.0.0.1:9", ...env } }, (e, out, err) => r({ code: e ? e.code : 0, out: out + err })));

test("the workflow's upload step reaches bash whole (no YAML comment cuts it at ' #')", () => {
  const w = YAML.parse(fs.readFileSync(".github/workflows/android-internal.yml", "utf8"));
  const step = w.jobs.aab.steps.find((s) => /Upload to Play/.test(s.name || ""));
  expect(step.run).toContain("node scripts/play-upload.mjs");
  expect(step.run.trim()).toMatch(/\(\$\{\{ inputs\.ref \}\} #\$\{\{ github\.run_number \}\}\)"$/);
  const quotes = (step.run.replace(/'[^']*'/g, "").match(/"/g) || []).length;                 // balanced outside the node -e '…'
  expect(quotes % 2).toBe(0);
});

test("play-upload.mjs says WHICH key check failed, and never prints the value", async () => {
  const SECRET = "s3cr3t-value-should-not-print";
  const cases = [
    [{ PLAY_SERVICE_ACCOUNT_JSON: "" }, "is not set"],
    [{ PLAY_SERVICE_ACCOUNT_JSON: '{"type":"service_account","private_key":"' + SECRET }, "is not valid JSON"],
    [{ PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({ type: "authorized_user", client_secret: SECRET }) }, 'is not a service-account key (type is "authorized_user")'],
    [{ PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({ type: "service_account", private_key: SECRET }) }, "has no client_email"],
    [{ PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({ type: "service_account", client_email: "ci@x.iam.gserviceaccount.com" }) }, "has no private_key"],
    [{ PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({ type: "service_account", client_email: "ci@x.iam.gserviceaccount.com", private_key: SECRET }) }, "doesn't start with BEGIN PRIVATE KEY"],
    [{ PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({ type: "service_account", client_email: "ci@x.iam.gserviceaccount.com", private_key: "-----BEGIN PRIVATE KEY-----\n" + SECRET + "\n-----END PRIVATE KEY-----\n" }) }, "private_key can't be read"],
  ];
  for (const [env, says] of cases) {
    const r = await run(env);
    expect(r.code).toBe(2);
    expect(r.out).toContain("✗ check failed: ");
    expect(r.out).toContain(says);
    expect(r.out).not.toContain(SECRET);
  }
});
