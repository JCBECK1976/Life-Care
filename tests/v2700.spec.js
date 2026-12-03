import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.70.0 (30 Nov B2/B3): inside the "What is this?" box — the Food Checker (check → add to a list / shopping list) and
// Health → Medications / Bloods (read → the person reviews and edits → Confirm saves; nothing saved before).
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: JSON.stringify(obj) }] }) });

async function share(page) {   // an image shared in from another app
  await page.route("https://api.anthropic.com/**", (r) => {
    const b = r.request().postData() || "";
    if (/Extract medications/.test(b)) return r.fulfill(reply([{ name: "Test Levothyroxine", dose: "50mcg", freq: "daily", time: "morning", notes: "" }, { name: "Test Vitamin D", dose: "1000iu", freq: "daily", time: "", notes: "" }]));
    if (/Extract blood test results/.test(b)) return r.fulfill(reply({ date: "2026-11-20", tests: { tsh: 2.1, freeT4: 15, nonsense: 9 } }));
    if (/Identify this food or product/.test(b)) return r.fulfill(reply({ isFood: true, name: "Test Box Oat Bar", kcal: 180, protein: 4, fat: 7, satFat: 3, addedSugar: 9, rating: "AMBER", itemType: "packaged", ingredients: [], suitability: "Fine now and then." }));
    return r.fallback();
  });
  await page.evaluate((b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    window.dispatchEvent(new CustomEvent("lc-whatisthis", { detail: { files: [new File([u], "p.png", { type: "image/png" })], source: "share" } })); }, PNG.toString("base64"));
  await expect(page.getByTestId("share-picker")).toBeVisible();
}

test("Health → Medications: read, untick one, edit the dose, Confirm → only that one saved", async ({ page }) => {
  const { errors } = await openApp(page); await share(page);
  const before = ((await getKey("dashboard:data")).jc.meds || []).length;
  await page.getByTestId("wit-opt-health").click();
  await page.getByTestId("wit-health-meds").click();
  const rev = page.getByTestId("wit-health-review");
  await expect(rev.getByLabel("Name").first()).toHaveValue("Test Levothyroxine");
  expect(((await getKey("dashboard:data")).jc.meds || []).length).toBe(before);            // nothing saved yet
  await rev.getByLabel("Keep Test Vitamin D").uncheck();
  await rev.getByLabel("Dose").first().fill("75mcg");
  await page.getByTestId("wit-health-confirm").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  const meds = (await getKey("dashboard:data")).jc.meds;
  expect(meds.length).toBe(before + 1);
  expect(meds[meds.length - 1]).toMatchObject({ name: "Test Levothyroxine", dose: "75mcg", active: true });
  expect(errors).toEqual([]);
});

test("Health → Bloods: known tests only, reviewed, Confirm saves one dated result", async ({ page }) => {
  await openApp(page); await share(page);
  await page.getByTestId("wit-opt-health").click(); await page.getByTestId("wit-health-bloods").click();
  await expect(page.locator("#wit-bl-date")).toHaveValue("2026-11-20");
  await expect(page.locator("#wit-bl-nonsense")).toHaveCount(0);                              // not a known test: dropped
  await page.locator("#wit-bl-tsh").fill("2.4");
  await page.getByTestId("wit-health-confirm").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  const b = (await getKey("dashboard:data")).jc.bloods.find((x) => x.date === "2026-11-20");
  expect(b.tests).toEqual({ tsh: 2.4, freeT4: 15 });
});

test("Food Checker inside the box: check → coloured values + Add. ? → Add to snack → in the snack list", async ({ page }) => {
  await openApp(page); await share(page);
  await page.getByTestId("wit-opt-food").click();
  await page.getByTestId("wit-food-check").click();
  const r = page.getByTestId("wit-food-result");
  await expect(r).toContainText("Test Box Oat Bar");
  await expect(r.getByTestId("additives")).toHaveText("Add. ?");
  await page.locator("#wit-food-cat").selectOption("snack");
  await page.getByTestId("wit-food-add").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  await expect.poll(async () => ((await getKey("custom_snacks")) || []).some((x) => x.name === "Test Box Oat Bar")).toBe(true);
});

test("Cancel in a box form closes the box; nothing saved", async ({ page }) => {
  await openApp(page); await share(page);
  const before = JSON.stringify((await getKey("dashboard:data")).jc.meds || []);
  await page.getByTestId("wit-opt-health").click(); await page.getByTestId("wit-health-meds").click();
  await page.getByTestId("wit-health-form").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  expect(JSON.stringify((await getKey("dashboard:data")).jc.meds || [])).toBe(before);
});
