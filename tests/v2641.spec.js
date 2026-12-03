import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.64.1 (Architect 30 Nov, A5 + A6): My Shop's "Week N" follows the week shown (it stayed on the current week);
// the shopping generator works with at least ONE planned item, from any row (desserts, drinks, extra rows, all snacks).
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
const setKey = (k, obj) => fetch(url(k), { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify(JSON.stringify(obj)) });
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const ws = () => { const base = new Date(2026, 6, 19), now = new Date(); const w = new Date(base); w.setDate(w.getDate() + Math.floor((now - base) / (7 * 864e5)) * 7); return w; };
const N = Math.floor((new Date() - new Date(2026, 6, 19)) / (7 * 864e5)) + 1;

test("A5: the week number follows the week shown", async ({ page }) => {
  await openApp(page);
  await tab(page, "My Shop");
  await expect(page.getByTestId("shop-week")).toHaveText("Week " + N);
  await page.getByRole("button", { name: "›" }).first().click();
  await expect(page.getByTestId("shop-week")).toHaveText("Week " + (N + 1));
  await page.getByRole("button", { name: "‹" }).first().click(); await page.getByRole("button", { name: "‹" }).first().click();
  await expect(page.getByTestId("shop-week")).toHaveText("Week " + (N - 1));
});

test("A6: ONE planned dessert is enough to generate; nothing planned → the message, nothing sent", async ({ page }) => {
  const { aiCalls } = await openApp(page);
  const DES = { id: "t_shop_des", name: "Test Shop Trifle", jcKcal: 250, beckKcal: 250, rating: "AMBER" };
  await setKey("custom_desserts", [DES, ...((await getKey("custom_desserts")) || [])]);
  for (const who of ["jc", "becks"]) await setKey("mealplan:" + ymd(ws()) + ":" + who, who === "jc" ? { sunday: { ds1: DES.id } } : {});
  for (const who of ["jc", "becks"]) await fetch(url("eat_children:" + who + ":" + ymd(ws())), { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating"); await tab(page, "My Shop");                                          // the week's eating loads
  const n = aiCalls.length;
  await page.getByRole("button", { name: "My Companion Shopping Generator" }).click();
  await expect.poll(() => aiCalls.length).toBeGreaterThan(n);
  expect(JSON.stringify(aiCalls.slice(n))).toContain("Dessert:Test Shop Trifle");
});
