import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

// v2.118.0 (F6, JC / Architect 10 Dec 13:10): Send Feedback is tracker-only (no email). An optional screenshot goes to the AI
// ONCE to be described in words (no names, emails, phone numbers, account IDs), then is dropped: it is never written
// anywhere. If the AI can't describe it, the item is still saved with "Screenshot could not be described". Every item
// records the device details automatically, and the Tracker's detail view shows them.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const trackerAll = async () => (await (await fetch("http://127.0.0.1:9000/data/tracker.json" + NS, { headers: H })).json()) || {};
const clearTracker = () => fetch("http://127.0.0.1:9000/data/tracker.json" + NS, { method: "DELETE", headers: H });
const openTracker = async (page) => { await page.locator("button").nth(1).click(); const t = page.getByTestId("tracker"); await t.getByRole("button", { name: /📝 Tracker/ }).click(); return t; };
// a tiny PNG (a real image, so the shrink step can decode it)
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==", "base64");
const DESC = "My Eating, Sunday tab: the calorie number 2,240 shows in red although the Summary says On Track −110.";
const reply = (text) => ({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6", content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 10 } }) });

async function send(page, text, withShot) {
  await page.getByRole("button", { name: "💬 Send Feedback" }).click();
  await expect(page.getByTestId("feedback-shot-note")).toHaveText("Your screenshot is read by AI to write a description, then deleted. It's never stored.");
  await page.getByPlaceholder(/What were you trying to do/).fill(text);
  if (withShot) { await page.getByTestId("feedback-shot").setInputFiles({ name: "screen.png", mimeType: "image/png", buffer: PNG }); await expect(page.getByTestId("feedback-shot-name")).toContainText("screen.png"); }
  await page.getByRole("button", { name: "Send Feedback", exact: true }).click();
  await expect(page.getByTestId("feedback-done")).toBeVisible({ timeout: 20000 });
}

test("screenshot: described once by the AI (prompt says no names / emails / phones / IDs), only the words are saved; device details recorded; detail view shows both", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { errors } = await openApp(page); await clearTracker();
  const asked = [];
  await page.route("https://api.anthropic.com/**", (r) => { const b = r.request().postData() || ""; if (!/attached to a feedback report/.test(b)) return r.fallback(); asked.push(JSON.parse(b)); return r.fulfill(reply(DESC)); });
  await page.evaluate(() => { window._open = 0; window.open = () => { window._open++; return null; }; });
  await page.getByRole("button", { name: "💬 Send Feedback" }).click();
  await page.getByTestId("feedback-shot-btn").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/v21180-shots/feedback-form-360.png" });
  await page.getByRole("button", { name: "Cancel" }).last().click();
  await send(page, "Sunday shows red", true);
  expect(asked).toHaveLength(1);
  const content = asked[0].messages[0].content;
  expect(content[0].type).toBe("image");
  expect(content[1].text).toContain("Do NOT include names, email addresses, phone numbers, account IDs");
  await expect.poll(async () => Object.keys(await trackerAll()).length).toBe(1);
  const e = Object.values(await trackerAll())[0];
  expect(e).toMatchObject({ category: "Feedback", source: "feedback", text: "Sunday shows red", shot: DESC });
  expect(e.device).toMatchObject({ channel: "prod", platform: "web", screenSize: expect.stringMatching(/^360×800/), screen: "overview" });
  expect(e.device.version).toMatch(/^v?2\.\d+\.\d+/); expect(e.device.at).toMatch(/^\d{4}-\d\d-\d\dT/); expect(e.device.os).toBeTruthy(); expect(e.device.device).toBeTruthy();
  const raw = JSON.stringify(await trackerAll());
  expect(raw).not.toContain(PNG.toString("base64").slice(0, 40)); expect(raw).not.toMatch(/data:image|"type":"image"|base64/);   // the image is never stored
  expect(await page.evaluate(() => window._open)).toBe(0);                                              // no email
  const t = await openTracker(page);
  await t.getByRole("button", { name: /^Open Feedback/ }).first().click();
  const form = t.getByTestId("tracker-open-form");
  await expect(form.getByTestId("tr-shot")).toContainText(DESC);
  await expect(form.getByTestId("tr-device")).toContainText(/(prod)/);
  await expect(form.getByTestId("tr-device")).toHaveText(/^v2\.\d+\.\d+ \(prod\) · web · /);                  // v2.118.1: one "v", not "vv2.118.0"
  await expect(form.getByTestId("tr-device")).toContainText("web");
  await expect(form.getByTestId("tr-device")).toContainText("360×800");
  await expect(form.getByTestId("tr-device")).toContainText("screen: overview");
  await form.scrollIntoViewIfNeeded(); await form.screenshot({ path: "test-results/v21180-shots/tracker-detail-360.png" });
  expect(errors).toEqual([]);
});

test("the AI can't describe it: the item is still saved, with 'Screenshot could not be described'; no screenshot = no AI call, no shot text", async ({ page }) => {
  await openApp(page); await clearTracker();
  let calls = 0;
  await page.route("https://api.anthropic.com/**", (r) => { if (!/attached to a feedback report/.test(r.request().postData() || "")) return r.fallback(); calls++; return r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ type: "error", error: { type: "api_error", message: "boom" } }) }); });
  await send(page, "with a shot", true);
  await expect.poll(async () => Object.keys(await trackerAll()).length).toBe(1);
  expect(Object.values(await trackerAll())[0]).toMatchObject({ text: "with a shot", shot: "Screenshot could not be described" });
  expect(calls).toBe(1);
  await expect(page.getByTestId("feedback-done")).toHaveCount(0, { timeout: 6000 });
  await send(page, "no shot", false);
  await expect.poll(async () => Object.keys(await trackerAll()).length).toBe(2);
  expect(Object.values(await trackerAll()).find((x) => x.text === "no shot").shot).toBe("");
  expect(calls).toBe(1);
});
