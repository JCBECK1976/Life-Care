import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.112.1 (JC 8 Dec): the same fault as v2.112.0's getHealth() was in billing.js. plugin() was an async function that
// RETURNED the Capacitor plugin object (NativePurchases). That object is a Proxy that answers every property, `then` included,
// so `await plugin()` called NativePurchases.then(resolve, reject) — a method that doesn't exist — and never resolved. On a
// phone, Buy / Top up would wait for ever. This test uses the real plugin module (in the browser it is the same Proxy) and no
// injected stand-in, so it goes through plugin() exactly as the phone app does.
test("billing: Top up and Buy reach the store plugin and come back with an answer (never wait for ever)", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => {
    const b = await import("/Life-Care/src/lib/billing.js");
    const race = (p) => Promise.race([p, new Promise((res) => setTimeout(() => res("HUNG"), 4000))]);
    return { top: await race(b.buyTopUp({ native: true, platform: "android" })), plan: await race(b.buyPlan("silver", "monthly", { native: true, platform: "android" })) };
  });
  expect(r.top).not.toBe("HUNG");
  expect(r.plan).not.toBe("HUNG");
  expect(r.top).toEqual({ ok: false, msg: "The purchase didn't finish." });    // the browser's mock store gives no Play token: an answer, not a hang
  expect(r.plan).toEqual({ ok: false, msg: "The purchase didn't finish." });
});

test("billing: plugin() hands back a plain object (no `then`), so awaiting it is safe", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => {
    const b = await import("/Life-Care/src/lib/billing.js");
    if (!b.plugin) return "no export";
    const p = await Promise.race([b.plugin(), new Promise((res) => setTimeout(() => res("HUNG"), 4000))]);
    return p === "HUNG" ? "HUNG" : { then: typeof p.then, purchase: typeof p.purchaseProduct };
  });
  expect(r).toEqual({ then: "undefined", purchase: "function" });
});
