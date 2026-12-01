import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { trainingWeekOf, isoDay } from "../src/lib/calories.js";

// v2.79.0 (Architect 1 Dec 12:10, E4): My Body → Body stats: Snap · Upload BEFORE Log; My Health: Snap · Upload once at the
// top. Both open the SAME flow as Home Snap (E3), straight at that destination (no other options).
const NS = "?ns=life-care-app-64d04-default-rtdb";
const url = (k) => "http://127.0.0.1:9000/data/" + k.replace(/[.#$/[\]]/g, "_") + ".json" + NS;
const getKey = async (k) => { const v = await (await fetch(url(k), { headers: { Authorization: "Bearer owner" } })).json(); return v == null ? null : JSON.parse(v); };
const PNG = { name: "p.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") };
const reply = (obj) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ content: [{ type: "text", text: JSON.stringify(obj) }] }) });
const TODAY = isoDay(new Date());

test("My Body: Snap · Upload sit before Log; Upload opens Body stats straight away → saved → highlighted", async ({ page }) => {
  const { errors } = await openApp(page);
  await page.route("https://api.anthropic.com/**", (r) => /body measurement/.test(r.request().postData() || "") ? r.fulfill(reply({ readable: true, date: TODAY, weightKg: 79.9 })) : r.fallback());
  await tab(page, "My Body");
  const snap = page.getByTestId("body-pic-take"), up = page.getByTestId("body-pic-choose"), log = page.getByRole("button", { name: "📋 Log" }).first();
  await expect(snap).toContainText("Snap"); await expect(up).toContainText("Upload");
  const [s, u, l] = [await snap.boundingBox(), await up.boundingBox(), await log.boundingBox()];
  expect(s.x).toBeLessThan(u.x); expect(u.x).toBeLessThan(l.x);                                   // Snap · Upload · Log
  await up.locator("input").setInputFiles(PNG);
  const o = page.getByTestId("share-picker");
  await expect(o.getByTestId("wit-body-form")).toBeVisible();
  await expect(o.getByTestId("share-eat")).toHaveCount(0); await expect(o.getByTestId("wit-opt-food")).toHaveCount(0);   // only this destination
  await expect(page.locator("#wit-body-weightKg")).toHaveValue("79.9");
  await page.getByTestId("wit-body-confirm").click();
  await expect(o).toHaveCount(0);
  const wk = trainingWeekOf(TODAY);
  expect((await getKey("dashboard:data")).jc.body.weight.find((e) => e.wk === wk)).toMatchObject({ kg: 79.9 });
  await expect(page.locator('[data-testid="body-hist-row"][data-highlight="1"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("My Health: Snap · Upload at the top read into the open tab (Vitals)", async ({ page }) => {
  const { errors } = await openApp(page);
  await page.route("https://api.anthropic.com/**", (r) => /blood pressure, heart rate and oxygen/.test(r.request().postData() || "") ? r.fulfill(reply([{ date: TODAY, time: "07:40", systolic: 131, diastolic: 84, hr: 70, spo2: 97 }])) : r.fallback());
  await tab(page, "My Health");
  await page.getByTestId("health-tab-vitals").click();
  await expect(page.getByTestId("health-pic-row")).toContainText("Read a photo into Vitals");
  await page.getByTestId("health-pic-take").locator("input").setInputFiles(PNG);
  const rev = page.getByTestId("wit-health-review");
  await expect(rev.locator('[data-group="vitals"]')).toBeVisible();
  await expect(rev.getByLabel("Systolic")).toHaveValue("131");
  await page.getByTestId("wit-health-confirm").click();
  await expect(page.getByTestId("share-picker")).toHaveCount(0);
  expect((await getKey("dashboard:data")).jc.vitals.find((v) => v.time === "07:40")).toMatchObject({ bp: "131/84", hr: 70, spo2: 97 });
  await expect(page.locator('[data-highlight="1"]').first()).toContainText("131/84");
  expect(errors).toEqual([]);
});
