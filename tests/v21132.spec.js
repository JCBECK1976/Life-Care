import { test, expect } from "@playwright/test";
import fs from "fs";
import { execSync } from "child_process";
import { openApp } from "./helpers.js";
import { stripReviewNotes } from "../src/lib/legalStrip.js";

// v2.113.2 (N1, Architect 10 Dec 09:25): users never see the solicitor's review notes. They stay in the source
// (docs/legal and public/legal), and are stripped from the in-app notice, the built legal .md files and the public pages.
test("strip: bracketed review notes and 'for legal review' asides go; Markdown links and the rest stay", () => {
  expect(stripReviewNotes("A sentence. [Solicitor to review this section.]\nNext")).toBe("A sentence.\nNext");
  expect(stripReviewNotes("Would come with terms. See [PAYMENTS_STATEMENT.md.]")).toBe("Would come with terms.");
  expect(stripReviewNotes("**not stored**. *(Added v2.35.0 — for legal review.)*")).toBe("**not stored**.");
  expect(stripReviewNotes("Go to [the page](https://example.org) now.")).toBe("Go to [the page](https://example.org) now.");
  const src = fs.readFileSync("public/legal/privacy-notice.md", "utf8");
  expect(src).toContain("[Solicitor");   // the source keeps them
});

test("built notice: no review notes in dist/legal/*.md, privacy-policy.html or terms-of-use.html", async () => {
  test.setTimeout(300000);
  const out = "test-results/v21132-dist";
  execSync(`npx vite build --outDir ${out} --emptyOutDir --logLevel error`, { stdio: "pipe" });
  for (const f of ["legal/privacy-notice.md", "legal/terms-of-use.md", "privacy-policy.html", "terms-of-use.html"]) {
    const t = fs.readFileSync(`${out}/${f}`, "utf8");
    expect(t, f).not.toContain("[Solicitor"); expect(t, f).not.toContain("for legal review"); expect(t, f).not.toContain("PAYMENTS_STATEMENT");
  }
  expect(fs.readFileSync(`${out}/privacy-policy.html`, "utf8")).toContain("Health Connect");
  fs.rmSync(out, { recursive: true, force: true });
});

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

test("in-app Privacy Notice shows no review notes (opened from Connections, Step 3)", async ({ page }) => {
  await phone(page);
  const c = await connections(page);
  await c.getByTestId("conn-privacy").click();
  const t = page.getByTestId("legal-text-privacy");
  await expect(t).toContainText("Health Connect");
  await expect(t).not.toContainText("[Solicitor"); await expect(t).not.toContainText("for legal review");
});
