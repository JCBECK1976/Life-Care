import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { openApp, tab } from "./helpers.js";

// v2.103.0 (L2, Architect 3 Dec 18:05): health connection hints name the REAL place. On the phone app, the My Body tip and
// the Home "connect" prompt say "Settings → 🔗 Connections" and are a working link that opens Settings scrolled to
// Connections. On the WEB they say "Connect in the Lifecare phone app (Android)" with no link (nothing to connect in a
// browser). No text anywhere still says "Connect my health data".
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const dash = async () => JSON.parse(await (await fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { headers: H })).json());
const putDash = (d) => fetch("http://127.0.0.1:9000/data/dashboard:data.json" + NS, { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(d)) });
const ready = (page) => expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
const WEB = "Connect in the Lifecare phone app (Android)";
const PLACE = "Settings → 🔗 Connections";

async function flags(page) { await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useWeighIns: true }))); }
async function phone(page) {
  await page.addInitScript(() => {
    localStorage.setItem("lc_flags", JSON.stringify({ useSteps: true, useWeighIns: true }));
    window.__lcHealth = { platform: "android", isAvailable: async () => ({ available: true }), requestAuthorization: async (r) => ({ readAuthorized: r.read, readDenied: [] }),
      queryAggregated: async () => ({ samples: [] }), readSamples: async () => ({ samples: [] }), openHealthConnectSettings: async () => {} };
  });
}
/** No steps ever stored (never set up), and 3 typed weigh-ins with no import (the scales tip shows). */
async function freshData(page) {
  const d = await dash(); delete d.jc.dailyActivity; delete d.jc.weighIns; d.jc.body.weight = [{ wk: 15, v: 81 }, { wk: 16, v: 80.8 }, { wk: 17, v: 80.5 }]; d.jc.tips = { scalesAsk: true };
  await putDash(d); await page.reload(); await ready(page);
}
async function connectionsInView(page) {
  const c = page.getByTestId("connections");
  await expect(c).toBeVisible();
  await expect.poll(async () => { const b = await c.boundingBox(); const vh = page.viewportSize().height; return !!b && b.y < vh && b.y + b.height > 0; }).toBe(true);
}

test("phone app — Home: the steps prompt says 'Settings → 🔗 Connections' and opens Settings at Connections", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await phone(page);
  const { errors } = await openApp(page); await freshData(page);
  const link = page.getByTestId("steps-connect").first();
  await expect(link).toHaveText(PLACE);
  await page.screenshot({ path: "test-results/v21030-shots/l2-home-phone-360.png" });
  await link.click();
  await connectionsInView(page);
  expect(errors).toEqual([]);
});

test("phone app — My Body: the scales tip names Settings → 🔗 Connections and opens it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await phone(page);
  await openApp(page); await freshData(page);
  await tab(page, "My Body");
  const tip = page.getByTestId("scales-tip");
  await expect(tip).toBeVisible();
  const link = tip.getByRole("button", { name: PLACE });
  await expect(link).toBeVisible();
  await tip.screenshot({ path: "test-results/v21030-shots/l2-body-tip-phone.png" });
  await link.click();
  await connectionsInView(page);
});

test("web — Home and My Body say 'Connect in the Lifecare phone app (Android)' with no link", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await flags(page);
  const { errors } = await openApp(page); await freshData(page);
  const home = page.getByTestId("steps-connect").first();
  await expect(home).toHaveText(WEB);
  await expect(home.locator("xpath=self::button|self::a")).toHaveCount(0);
  await expect(page.getByTestId("steps-day").first().getByRole("button")).toHaveCount(0);
  await tab(page, "My Body");
  const tip = page.getByTestId("scales-tip");
  await expect(tip).toContainText(WEB);
  await expect(tip.getByRole("button", { name: /Connect|Connections/ })).toHaveCount(0);
  await tip.screenshot({ path: "test-results/v21030-shots/l2-body-tip-web.png" });
  expect(errors).toEqual([]);
});

test("no text in the app still says 'Connect my health data' (or 'Connect my steps')", () => {
  const hits = [];
  const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(jsx?|md)$/.test(f) && /Connect my (health data|steps)/.test(fs.readFileSync(p, "utf8"))) hits.push(p); } };
  walk("src"); if (/Connect my (health data|steps)/.test(fs.readFileSync("APP_GUIDE.md", "utf8"))) hits.push("APP_GUIDE.md");
  expect(hits).toEqual([]);
});
