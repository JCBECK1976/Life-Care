import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { setUserAdditives, addOf, userCanEdit, boxValue } from "../src/lib/additives.js";
import { addTotalText } from "../src/components/Additives.jsx";

// v2.90.0 (H2, JC 2 Dec, Architect 16:15): an Additives box on the confirm card, like Portions. Known (label, Open Food Facts,
// an estimate with a number) → the number, read-only and grey. Not known ("?") or home-made / whole ("–") → editable (empty,
// or 0 for "–"); the person's count is saved with additivesSource "user". The same box on a list item's card.
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const get = async (k) => { const v = await (await fetch(KEY(k), { headers: H })).json(); return v == null ? null : JSON.parse(v); };
const put = (k, v) => fetch(KEY(k), { method: "PUT", headers: H, body: JSON.stringify(JSON.stringify(v)) });
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text: JSON.stringify(obj) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }) });

test("unit: who may type a count; the user count is stored, shown and totalled; clearing puts back what was there", () => {
  expect(userCanEdit({ additivesSource: "estimate", additives: ["en:e322"] })).toBe(false);
  expect(userCanEdit({ name: "x" })).toBe(true); expect(userCanEdit({ additivesSource: "n/a" })).toBe(true);
  expect(boxValue({ additivesSource: "off-match", additives: ["en:e322", "en:e500"] })).toBe("2"); expect(boxValue({ additivesSource: "n/a" })).toBe("0"); expect(boxValue({ name: "x" })).toBe("");
  const u = setUserAdditives({ name: "Bar" }, "3");
  expect(addOf(u)).toEqual({ tags: null, source: "user", count: 3, match: "" });
  expect(addOf(setUserAdditives(u, ""))).toMatchObject({ source: "unknown" });
  expect(addOf(setUserAdditives({ additivesSource: "n/a" }, "0")).source).toBe("n/a");   // "–" stays "–" at 0
  expect(addTotalText([{ additivesSource: "off-match", additives: ["en:e322"] }, u])).toBe("4");
});

test("confirm card: a known count is read-only grey; a '?' can be typed and is saved with the food as 'user'", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openApp(page);
  let obj = { isFood: true, name: "Mystery bar", packaged: true, additives: ["E322", "E500"], additivesSource: "estimate", kcal: 200, protein: 5, satFat: 2, addedSugar: 10, countSeen: 1 };
  await page.route("https://api.anthropic.com/**", (r) => { const t = r.request().postData() || ""; if (!/"type":"image"/.test(t)) return r.fallback(); return r.fulfill(reply(obj)); });
  const snap = async () => { await page.getByTestId("home-snap-tile").click(); await page.getByTestId("wit-choose").locator("input").setInputFiles(PNG); await page.getByTestId("share-eat").click(); await page.getByTestId("wit-eat-check").click(); return page.getByTestId("wit-eat-card"); };
  let card = await snap();
  const box = card.getByTestId("add-box");
  await expect(box).toHaveValue("2"); await expect(box).toHaveAttribute("readonly", "");
  await card.screenshot({ path: "test-results/v2900-shots/h2-known-readonly.png" });
  await card.getByRole("button", { name: "Cancel", exact: true }).click();
  obj = { ...obj, name: "Unknown bar", additives: null, additivesSource: "" };
  card = await snap();
  await expect(card.getByTestId("add-box")).toHaveValue(""); await expect(card.getByTestId("add-box")).not.toHaveAttribute("readonly", "");
  await card.getByTestId("add-box").fill("4");
  await expect(card.getByTestId("additives")).toHaveText("Add. 4 (yours)");
  await card.screenshot({ path: "test-results/v2900-shots/h2-user-count.png" });
  await card.getByTestId("wit-eat-confirm").click();
  // saved with the food (today's child) as additivesSource "user", count 4
  const NS = "?ns=life-care-app-64d04-default-rtdb";
  await expect.poll(async () => {
    const keys = Object.keys(await (await fetch("http://127.0.0.1:9000/data.json" + NS + "&shallow=true", { headers: H })).json()).filter((k) => /eat_children/.test(k) && /jc/.test(k));
    for (const k of keys) { let v = await (await fetch("http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS, { headers: H })).json(); v = typeof v === "string" ? JSON.parse(v) : v;
      const c = Object.values((v && v.children) || {}).find((x) => x.snapshot && x.snapshot.name === "Unknown bar"); if (c) return c.snapshot.additivesSource + ":" + c.snapshot.additivesCount; }
    return "";
  }).toBe("user:4");
});

test("list item card: '?' or '–' → an editable box saved on the item; a known count has no box", async ({ page }) => {
  await openApp(page);
  await put("custom_snacks", [{ id: "u1", name: "Odd snack", jcKcal: 150, beckKcal: 150, rating: "AMBER" }, { id: "u2", name: "Known snack", jcKcal: 150, beckKcal: 150, rating: "AMBER", additivesSource: "estimate", additives: ["en:e322"], additives_tags: ["en:e322"] }]);
  await page.reload(); await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "Update Eating Lists" }).click();
  const open = async (n) => { await page.getByText(n).first().locator("xpath=ancestor::*[.//button[normalize-space()='Open']][1]").getByRole("button", { name: "Open" }).first().click(); return page.getByTestId("item-view"); };
  let v = await open("Odd snack (150 kcal)");
  await v.getByTestId("add-box").fill("2");
  await expect.poll(async () => ((await get("custom_snacks")) || []).find((x) => x.id === "u1")?.additivesCount).toBe(2);
  expect(((await get("custom_snacks")) || []).find((x) => x.id === "u1").additivesSource).toBe("user");
  await v.getByRole("button", { name: /close/i }).first().click();
  v = await open("Known snack (150 kcal)");
  await expect(v.getByTestId("view-additives")).toContainText("1: E322");
  await expect(v.getByTestId("add-box")).toHaveCount(0);
});
