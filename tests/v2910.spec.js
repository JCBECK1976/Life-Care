import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { collectErrors } from "./helpers.js";

// v2.91.0 (I3, JC decision 2 Dec, Architect 22:45): Look around is an EMPTY read-only app. The real-data snapshot is
// abandoned: no bundled demo data, no "Alex"; the snapshot workflow and script are deleted (build and main). Every tab
// shows its empty state; every action says "🔒 Sign up to use this"; no AI calls and no database writes.
test("the demo snapshot machinery is gone (no bundled data, script or workflow)", () => {
  for (const f of ["src/data/lookAround.json", "src/lib/demoWeek.js", "scripts/make-lookaround.mjs", ".github/workflows/demo-snapshot.yml"]) expect(fs.existsSync(f), f).toBe(false);
});

test("Look around: one empty person called 'Name', every tab opens empty, an action says Sign up, nothing written, no AI", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const errors = collectErrors(page);
  const dbWrites = [], ai = [];
  page.on("request", (r) => { if (/127\.0\.0\.1:9000/.test(r.url()) && r.method() !== "GET") dbWrites.push(r.url()); });
  await page.route("https://api.anthropic.com/**", (r) => { ai.push(1); return r.abort(); });
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useLookAround: true })));
  await page.goto("./");
  await page.getByTestId("look-around").click();
  await expect(page.getByTestId("look-around-bar")).toBeVisible();
  await expect(page.getByRole("button", { name: "Name", exact: true }).first()).toBeVisible({ timeout: 20000 });   // the person pill
  await expect(page.locator("body")).not.toContainText("Alex");
  for (const t of ["My Body", "My Exercise", "My Eating", "My Shop", "My Health", "Home"]) {
    await page.getByRole("button", { name: t, exact: true }).first().click();
    await expect(page.locator("body")).not.toContainText("Alex");
  }
  await page.screenshot({ path: "test-results/v2910-shots/i3-look-around-empty.png" });
  await page.getByRole("button", { name: /Mood: Good/ }).first().click();                     // an action
  await expect(page.getByTestId("look-around-msg")).toHaveText("🔒 Sign up to use this");
  expect(dbWrites).toEqual([]); expect(ai).toEqual([]);
  expect(errors.filter((e) => !/permission|PERMISSION_DENIED/i.test(e))).toEqual([]);
});
