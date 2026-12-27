import { test, expect } from "@playwright/test";
import { audit } from "./ui-audit.js";

// Z7.1 (Architect 26 Dec 22:05): the audit must catch MISSING structure. These fixtures are the shapes it found on
// v2.157.0 (an exercise row straight on the day Panel, a field on a white Section, a yellow box) and their fixed forms.
const SECTION = 'data-layer="section" style="background:#fff;border-radius:16px;border:1px solid #e2e8f0;padding:12px"';
const PANEL = 'data-layer="panel" style="background:#f1f5f9;border-radius:14px;border:1px solid #e2e8f0;box-shadow:0 2px 4px rgba(15,23,42,.06), 0 8px 20px rgba(15,23,42,.08);padding:12px"';
const CARD = 'data-layer="card" style="background:#fff;border-radius:12px;border:1px solid #e2e8f0;box-shadow:0 1px 2px rgba(15,23,42,.06), 0 1px 3px rgba(15,23,42,.1);padding:10px"';
const page0 = (body) => '<html><body style="margin:0;background:#f8fafc;font-family:sans-serif">' + body + "</body></html>";
const rules = (list, r) => list.filter((s) => s.split(" · ")[0] === r);

test("ui-audit self-test: C8 fails on an exercise row without its own content card, passes with one", async ({ page }) => {
  await page.setContent(page0("<div " + SECTION + "><div " + PANEL + '><div id="ex-Sunday-0" style="padding:10px 3px">Leg Press</div></div></div>'));
  expect(rules(await audit(page), "C8").length, "today's C8 gap is caught").toBe(1);
  await page.setContent(page0("<div " + SECTION + "><div " + PANEL + '><div id="ex-Sunday-0"><div ' + CARD + ">Leg Press</div></div></div></div>"));
  expect(rules(await audit(page), "C8"), "fixed shape passes").toEqual([]);
});

test("ui-audit self-test: C5 a field outside a Panel, and I2 a computed yellow background, are caught", async ({ page }) => {
  await page.setContent(page0("<div " + SECTION + '><input aria-label="x" style="width:200px;height:40px"><div style="background:#fef9c3;width:240px;height:30px">note</div></div>'));
  const out = await audit(page);
  expect(rules(out, "C5").length).toBe(1);
  expect(rules(out, "I2").length).toBeGreaterThan(0);
});
