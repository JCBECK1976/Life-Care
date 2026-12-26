import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { openApp } from "./helpers.js";
import { FEATURES, TIER_ORDER, tierAllows } from "../src/constants/tiers.js";

// Night run 2 item 9 (Architect 24 Dec 15:05): tier gating — every gated feature on every plan. Synthetic data only.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const put = (p, v) => fetch("http://127.0.0.1:9000/" + p + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
const ME = "test-uid-member";
test.afterAll(async () => { await put("apps/lifecare", null); });

test("every gate name the code uses is a real plan feature", () => {
  const used = new Set();
  // CodeQL (25 Dec): no stat-then-read; the directory entry says what it is, and each file is read once in a try/catch.
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { walk(p); continue; } if (!/\.(js|jsx)$/.test(e.name)) continue;
    let text; try { text = fs.readFileSync(p, "utf8"); } catch { continue; }
    for (const m of text.matchAll(/\b(?:planAllows|tapGate|showGate|gateText|gateReason)\("([a-zA-Z_]+)"/g)) used.add(m[1]); } };
  walk("src");
  expect(used.size).toBeGreaterThan(5);
  expect([...used].filter((f) => !(f in FEATURES))).toEqual([]);
});

for (const tier of TIER_ORDER) {
  test("plan " + tier + ": each feature is allowed exactly when the plan includes it", async ({ page }) => {
    await put("apps/lifecare", { entitlements: { [ME]: { tier, source: "admin" } } });
    await page.addInitScript(() => { localStorage.setItem("lc_flags", JSON.stringify({ useTiers: true })); localStorage.removeItem("lc_plan_preview"); });
    await openApp(page, "member");
    await page.waitForFunction(() => window._lcPlan && window._lcPlan.loaded);
    const got = await page.evaluate(async (feats) => {
      const m = await import("/Life-Care/src/lib/myPlan.js");
      const out = {}; for (const f of feats) out[f] = { allows: m.planAllows(f), reason: m.planAllows(f) ? null : m.gateReason(f) }; return { tier: m.getPlan().tier, out };
    }, Object.keys(FEATURES));
    expect(got.tier).toBe(tier);
    for (const f of Object.keys(FEATURES)) {
      const want = tierAllows(tier, f);
      if (want) expect(got.out[f].allows || got.out[f].reason === "consent", tier + " " + f).toBe(true);   // a missing consent may still block
      else expect(got.out[f].allows, tier + " " + f).toBe(false);
    }
  });
}
