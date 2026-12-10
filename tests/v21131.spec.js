import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import fs from "fs";

// v2.113.1 (Architect 9 Dec 21:20, JC option B): the public Privacy Notice (in-app + privacy-policy.html) synced with the
// Architect's updated copy (Health Connect: daily steps + one weigh-in a day, nothing written back; AI via EU), keeping
// the "Pilot version" heading and the delete-account link, and the same legal version (nobody asked to accept again).
// Step 3's Privacy Notice link opens at the Health Connect part.
async function phone(page, o = {}) {
  await page.addInitScript((o) => {
    window.__hc = { asked: [], granted: o.granted || [] };
    window.__lcHealth = {
      platform: "android",
      isAvailable: async () => ({ available: true, platform: "android" }),
      checkAuthorization: async (r) => ({ readAuthorized: r.read.filter((t) => window.__hc.granted.includes(t)), readDenied: r.read.filter((t) => !window.__hc.granted.includes(t)), writeAuthorized: [], writeDenied: [] }),
      requestAuthorization: async (r) => { window.__hc.asked.push(r.read.join("+")); r.read.forEach((t) => { if (!window.__hc.granted.includes(t)) window.__hc.granted.push(t); }); return { readAuthorized: r.read, readDenied: [] }; },
      queryAggregated: async (q) => { const s = new Date(q.startDate), out = []; for (let i = 0; i < 8; i++) { const d = new Date(s); d.setDate(d.getDate() + i); out.push({ startDate: d.toISOString(), endDate: d.toISOString(), value: 5932, unit: "count" }); } return { samples: out }; },
      readSamples: async (q) => ({ samples: q.dataType === "weight" ? [{ startDate: new Date().toISOString(), value: 82.4, sourceName: "com.fitdays.fitdays" }] : [] }),
      openHealthConnectSettings: async () => {},
    };
  }, o);
}
async function connections(page) {
  await page.setViewportSize({ width: 360, height: 780 });
  await openApp(page);
  await page.locator('button[title="Settings"]').first().click();
  const c = page.getByTestId("connections"); await c.scrollIntoViewIfNeeded();
  const who = c.getByTestId("connections-whose"); if (await who.count()) await who.getByLabel(/JC/).check();
  return c;
}

test("public notice synced: Health Connect wording, no old Google Health line, Pilot heading kept, no DRAFT, delete-account link, same legal version", async () => {
  const n = fs.readFileSync("public/legal/privacy-notice.md", "utf8");
  expect(n).toContain("**From Health Connect (Android) or Apple Health (iPhone), only if you connect it in the phone app (Settings → Connections):** your **daily step total** and **one weigh-in a day (weight and body fat)**.");
  expect(n).toContain("Lifecare never writes anything to Health Connect or Apple Health");
  expect(n).toContain("| Health Connect / Apple Health daily steps and weigh-ins (if connected) |");
  expect(n).not.toContain("Google Health"); expect(n).not.toContain("DRAFT"); expect(n).not.toContain("currently processed by Anthropic in the United States");
  expect(n).toContain("> **Pilot version — 14 November 2026.**");
  expect(n).toContain("https://jcbeck1976.github.io/Life-Care/delete-account.html");
  expect(n).toContain("Google Cloud's Vertex AI");
  expect(fs.readFileSync("src/lib/consent.js", "utf8")).toContain('export var LEGAL_VERSION = "pilot-2026-11-14";');
});

test("Step 3's Privacy Notice link opens at the Health Connect part, in view", async ({ page }) => {
  await phone(page);
  const c = await connections(page);
  await expect(c.getByTestId("conn-privacy")).toHaveText("Privacy Notice (Health Connect part)");
  await c.getByTestId("conn-privacy").click();
  const box = page.getByTestId("legal-privacy");
  const t = box.getByTestId("legal-target");
  await expect(t).toContainText("From Health Connect (Android) or Apple Health (iPhone)");
  await expect(t).toBeInViewport();
  await expect(box.getByRole("heading", { name: /Privacy Notice/ })).not.toBeInViewport();
  await page.screenshot({ path: "test-results/v21131-shots/privacy-health-360.png" });
});
