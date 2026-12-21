import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.144.0 — Y7–Y9 (Architect 18 Dec 19:58, JC): "My Companion Generate Exercises" moves to Gold (planAllows("aiPlans"));
// gated buttons stay VISIBLE in their normal style and a tap shows the standard gate prompt instead of running (the
// generator on Bronze/Silver; My Eating → Update Lists → "My own" on Bronze); the gate wording lists every plan that
// includes the feature. Synthetic data only; AI mocked.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const put = (path, v) => fetch("http://127.0.0.1:9000/" + path + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
const ME = "test-uid-member";
const reply = (o) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(o) }], stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 10 } }) });
const BATCH = { recommendations: [{ name: "Synthetic Wall Sit", works: "Legs", why: "Test.", exerciseType: "timed_hold", sets: 3, metric1: 0, metric2: 30, repRange: "", progression: "Add 5 s.", notes: "", equipment: [] }] };

async function asTier(page, tier) {
  await put("apps/lifecare", { entitlements: { [ME]: { tier, source: "admin" } } });
  await page.addInitScript(() => { localStorage.setItem("lc_flags", JSON.stringify({ useTiers: true })); localStorage.removeItem("lc_plan_preview"); });
  const r = await openApp(page, "member");
  const headers = [];   // the plan feature each generator request is tagged with (taken off before it leaves the device)
  await page.evaluate(() => { const f = window.fetch; window._lcFeat = []; window.fetch = function(u, o) { if (o && o.headers && /EXGEN_/.test(o.body || "")) window._lcFeat.push(o.headers["x-lc-feature"]); return f.apply(this, arguments); }; });
  await page.route("https://api.anthropic.com/**", async (route) => {   // registered after openApp's mock so it is asked first
    const body = route.request().postData() || "";
    if (/EXGEN_BATCH/.test(body)) { headers.push("sent"); return route.fulfill(reply(BATCH)); }
    return route.fallback();
  });
  await page.waitForFunction(() => window._lcPlan && window._lcPlan.loaded);
  return Object.assign(r, { headers });
}
test.afterAll(async () => { await put("apps/lifecare", null); });

test("Y9 wording: every plan that includes the feature is listed", async ({ page }) => {
  await openApp(page);
  const m = await page.evaluate(async () => { const t = await import("/Life-Care/src/constants/tiers.js"); return [t.gateMessage("chat"), t.gateMessage("aiPlans"), t.gateMessage("household"), t.gateMessage("aiPlans", null, "Generate Exercises")]; });
  expect(m).toEqual(["Chat with your Companion is part of Silver, Gold and Platinum.", "Companion training plans is part of Gold and Platinum.", "Household sharing is part of Platinum.", "Generate Exercises is part of Gold and Platinum."]);
});

for (const tier of ["bronze", "silver"]) {
  test(`Y7/Y8 ${tier}: the generate button is visible in its normal style; a tap shows the gate prompt (part of Gold and Platinum) and nothing runs`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const { errors, headers } = await asTier(page, tier);
    await tab(page, "My Exercise");
    const b = page.getByTestId("exgen-open").first();
    await expect(b).toBeVisible();
    await expect(b).toBeEnabled();
    await b.click();
    const d = page.getByTestId("plan-gate-dialog");
    await expect(d).toContainText("Generate Exercises is part of Gold and Platinum.");   // v2.148.1 (Y10): the button's own name
    await expect(d).not.toContainText("Companion training plans");
    await expect(d.getByTestId("see-plans")).toBeVisible();
    await expect(page.getByTestId("exgen-panel")).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(headers.length).toBe(0);
    await page.screenshot({ path: `test-results/v21440-shots/${tier}-generate-gate-360.png` });
    await d.getByRole("button", { name: "Not now" }).click();
    await expect(page.getByRole("button", { name: "+ Add Exercise", exact: true }).first()).toBeVisible();   // manual stays for everyone
    expect(errors).toEqual([]);
  });
}

test("Y7 gold: the generator runs, and its requests are sent as aiPlans", async ({ page }) => {
  const { errors, headers } = await asTier(page, "gold");
  await tab(page, "My Exercise");
  await page.getByTestId("exgen-open").first().click();
  await page.getByTestId("exgen-find").click();   // v2.149.0 (Y11): nothing is fetched until Find
  await expect(page.getByTestId("exgen-card").first()).toContainText("Synthetic Wall Sit");
  await expect(page.getByTestId("plan-gate-dialog")).toHaveCount(0);
  expect(headers).toEqual(["sent"]);
  expect(await page.evaluate(() => window._lcFeat)).toEqual(["aiPlans"]);
  expect(errors).toEqual([]);
});

test("Y8 bronze: Update Lists shows all three tabs and no 'available on Silver' note; My own shows the gate prompt", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await asTier(page, "bronze");
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  await expect(page.getByTestId("ul-tabs").getByRole("tab")).toHaveText(["Single item", "Build a meal", "My own"]);
  await expect(page.getByTestId("ul-own-gate")).toHaveCount(0);
  await page.getByTestId("ul-tabs").getByRole("tab", { name: "My own" }).click();
  await expect(page.getByTestId("plan-gate-myOwnItem")).toContainText("My own item is part of Silver, Gold and Platinum.");
  await page.getByTestId("update-lists").screenshot({ path: "test-results/v21440-shots/bronze-my-own-gate-360.png" });
  expect(errors).toEqual([]);
});
