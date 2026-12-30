import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { COLOUR_THEMES, DEFAULT_THEME } from "../src/constants/themes.js";
import { themePairs, KNOWN } from "../scripts/theme-contrast.mjs";

const NOPICK = async (page) => {   // the synthetic fixture saves a colour; remove it to see the default
  await fetch("http://127.0.0.1:9000/data/user_colour_jc.json?ns=life-care-app-64d04-default-rtdb", { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  await page.reload(); await page.getByText("Week ", { exact: false }).first().waitFor({ timeout: 20000 });
};
// v2.156.0 Z4 (JC via Architect 24 Dec 14:55): Slate is the default theme; the old default is kept as "Classic blue";
// every theme passes WCAG AA (4.5:1) for accent text, buttons and the RAG colours on its backgrounds.
test("every theme passes WCAG AA on every pair", () => {
  for (const [k, t] of Object.entries(COLOUR_THEMES)) {
    const bad = themePairs(t, k).filter((r) => !r.pass && !(KNOWN[k] || []).includes(r.what)).map((r) => k + ": " + r.what + " " + r.ratio);
    expect(bad).toEqual([]);
  }
});
test("Slate is the default and Classic blue is the old Blue", () => {
  expect(DEFAULT_THEME).toBe("slate");
  expect(COLOUR_THEMES.blue.label).toBe("Classic blue");
});
test("no theme picked: the app paints Slate and the picker marks it; picking Classic blue switches", async ({ page }) => {
  await openApp(page, "jc"); await NOPICK(page);
  const tabColour = () => page.evaluate(() => getComputedStyle([...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Home")).color);
  expect(await tabColour()).toBe("rgb(51, 65, 85)");   // Slate accent #334155 (Architect 25 Dec 10:20)
  await tab(page, "Settings");
  await page.getByRole("button", { name: /Classic blue/ }).first().click();
  await tab(page, "Home");
  await expect.poll(tabColour).toBe("rgb(29, 78, 216)");   // Classic blue accent #1d4ed8
});
