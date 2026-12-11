// v2.118.3 (G2, Architect 10 Dec 18:55): the post-deploy smoke test waits for Pages to serve the new version
// (up to 5 minutes) before failing, instead of failing on the first read.
import { test, expect } from "@playwright/test";
import fs from "node:fs";

function fakeSite(versions) {   // the deployed version changes over time: versions[i] is served on the i-th read
  let reads = 0; const urls = [];
  const fetchText = async (u) => {
    urls.push(u);
    if (/assets\/index-/.test(u)) { const v = versions[Math.min(reads, versions.length - 1)]; reads++; return `const APP_VERSION_BASE="${v}";`; }
    return '<script type="module" src="/Life-Care/build/assets/index-AbC123.js"></script>';
  };
  return { fetchText, urls };
}
function clock() { let t = 0; return { now: () => t, sleep: async (ms) => { t += ms; } }; }

test("G2: the old version first, the new one 2 minutes later → ok, no failure", async () => {
  const { waitForVersion } = await import("../scripts/automation/deployedVersion.mjs");
  const site = fakeSite(["v2.118.0", "v2.118.0", "v2.118.0", "v2.118.0", "v2.118.0", "v2.118.0", "v2.118.0", "v2.118.0", "v2.118.1"]);
  const r = await waitForVersion("https://x/build/", "v2.118.1", Object.assign({ fetchText: site.fetchText }, clock()));
  expect(r).toMatchObject({ version: "v2.118.1", ok: true, tries: 9, waitedMs: 120000 });
  expect(site.urls.every((u) => /[?&]t=\d+/.test(u))).toBe(true);                    // caches bypassed
});

test("G2: still the old version after 5 minutes → fails, saying which version it saw", async () => {
  const { waitForVersion } = await import("../scripts/automation/deployedVersion.mjs");
  const site = fakeSite(["v2.118.0"]);
  const r = await waitForVersion("https://x/build/", "v2.118.1", Object.assign({ fetchText: site.fetchText }, clock()));
  expect(r.ok).toBe(false); expect(r.version).toBe("v2.118.0");
  expect(r.waitedMs).toBeLessThanOrEqual(5 * 60000); expect(r.waitedMs).toBeGreaterThanOrEqual(4.5 * 60000);
});

test("G2: smoke.mjs uses the wait (not a single read) for the version check", async () => {
  const src = fs.readFileSync("scripts/automation/smoke.mjs", "utf8");
  expect(src).toContain('from "./deployedVersion.mjs"');
  expect(src).toMatch(/await waitForVersion\(/);
});
