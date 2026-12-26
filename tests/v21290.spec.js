import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { openApp, tab } from "./helpers.js";

// v2.129.0 (Architect 13 Dec 18:10)
// A2: the go-live switches have a row for weigh-ins (useWeighIns, My Body → Weigh In), after Steps; it is an everyone-switch
//     like the others (a boolean under platform/publicFlags) and turns the weigh-ins panel on for a device with no local flags.
// A1: the workflow "Make me admin (go-live switches)" — manual, main only, waits for JC (production), dry run by default,
//     runs scripts/make-admin.mjs (tested in functions/test/make-admin.test.mjs), never holds or prints the household uid.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const put = (p, v) => fetch("http://127.0.0.1:9000/" + p + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
const get = async (p) => (await fetch("http://127.0.0.1:9000/" + p + ".json" + NS, { headers: H })).json();
test.afterEach(async () => { await put("platform/publicFlags", null); await put("platform/admins/test-uid-jc", null); });

test("A2: the switches list has 'Weigh-ins from Health Connect' (useWeighIns) after Steps; it flips the everyone-switch", async ({ page }) => {
  await put("platform/admins/test-uid-jc", true);
  await openApp(page, "jc");
  await page.locator('button[title="Settings"]').first().click(); await page.locator('[data-testid="section-loading"]').waitFor({ state: "detached", timeout: 15000 });   // v2.155.0: Settings loads on first open
  const card = page.getByTestId("go-live-switches");
  const labels = (await card.locator("label b").allInnerTexts()).map((l) => l.replace(/^\d+\. /, ""));
  expect(labels.indexOf("Weigh-ins from Health Connect")).toBe(labels.indexOf("Steps from Health Connect") + 1);
  await expect(card.locator("label", { hasText: "Weigh-ins from Health Connect" })).toContainText("6. Weigh-ins from Health Connect");
  await card.getByTestId("golive-useWeighIns").check();
  await expect(card.getByTestId("golive-msg")).toContainText("✓ On: Weigh-ins from Health Connect");
  expect(await get("platform/publicFlags")).toEqual({ useWeighIns: true });
  await card.getByTestId("golive-useWeighIns").uncheck();
  expect(await get("platform/publicFlags")).toEqual({ useWeighIns: false });
});

test("A2: weigh-ins switched on for everyone → My Body shows the weigh-ins panel on a device with no local flags", async ({ page }) => {
  await openApp(page);
  await tab(page, "My Body");
  await expect(page.getByTestId("weighins-panel")).toHaveCount(0);                          // off: as beta and prod today
  await put("platform/publicFlags", { useWeighIns: true });
  await page.reload();
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  expect(await page.evaluate(() => localStorage.getItem("lc_flags"))).toBeNull();
  await tab(page, "My Body");
  await expect(page.getByTestId("weighins-panel")).toBeVisible();
});

test("A1: 'Make me admin (go-live switches)' is manual, main only, waits for JC, dry run by default, and holds no uid", () => {
  const w = fs.readFileSync(".github/workflows/make-admin.yml", "utf8");
  expect(w).toMatch(/^name: Make me admin \(go-live switches\)$/m);
  expect(w).toMatch(/^on:\n  workflow_dispatch:/m);
  expect(w).not.toMatch(/^\s*(push|pull_request|schedule|workflow_run):/m);
  expect(w).toMatch(/if: github\.ref == 'refs\/heads\/main'/);
  expect(w).toMatch(/environment: production/);
  expect(w).toMatch(/dry_run:[\s\S]*?default: true/);
  expect(w).toMatch(/node scripts\/make-admin\.mjs \$\{\{ inputs\.dry_run && '--dry-run' \|\| '' \}\}/);
  expect(w).toMatch(/if: always\(\)\n\s+run: rm -f "\$RUNNER_TEMP\/sa\.json"/);
  const uid = /LOCKED_UIDS = \["([^"]+)"\]/.exec(fs.readFileSync("functions/src/config.js", "utf8"))[1];
  expect(w.includes(uid)).toBe(false);
  expect(fs.readFileSync("scripts/make-admin.mjs", "utf8").includes(uid)).toBe(false);
  expect(fs.readFileSync("scripts/make-admin.mjs", "utf8")).toMatch(/ref\("platform\/admins\/" \+ ADMIN_UID\)/);
});
