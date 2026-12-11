import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// v2.119.0 (G4, Architect 10 Dec 21:55): Settings → Privacy & your data has an "AI and photo checks" block with two
// switches, for every account (the shared household account too, which never had a consent record). Off takes effect
// at once (Snap and the feedback screenshot go, "Photo checks are off…" shown); on again asks with the onboarding wording.
const tryFeat = (page, f) => page.evaluate(async (f) => {
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-lc-feature": f, "x-api-key": "k", "anthropic-version": "2023-06-01" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 5, messages: [{ role: "user", content: "hi" }] }) });
  const j = await r.json(); return j.type === "error" ? j.error.message : "sent";
}, f);
const settings = (page) => page.locator('button[title="Settings"]').first().click();

test("G4: Privacy & your data shows the AI and photo checks switches (on by default) on the household account", async ({ page }) => {
  const { errors } = await openApp(page);
  await settings(page);
  const box = page.getByTestId("privacy-data-card").getByTestId("ai-photo-choices");
  await expect(box).toContainText("AI and photo checks");
  await expect(box.getByTestId("choice-now-ai")).toBeChecked();
  await expect(box.getByTestId("choice-now-photos")).toBeChecked();
  await expect(box).toContainText("Companion AI feedback");
  await expect(box).toContainText("Photo checks: food, barcodes, menus, scales, body, health items, feedback screenshots");
  await expect(box).toContainText("Photos are analysed, then deleted. Never stored.");
  await box.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/v21190-shots/privacy-ai-photo-412.png" });
  expect(errors).toEqual([]);
});

test("G4: photo checks off → at once: Snap and the feedback screenshot go, the note shows, AI still works; kept after reload", async ({ page }) => {
  await openApp(page);
  expect(await tryFeat(page, "snap")).toBe("sent");
  await expect(page.getByTestId("home-snap-tile")).toBeVisible();
  await settings(page);
  const box = page.getByTestId("ai-photo-choices");
  await box.getByTestId("choice-now-photos").uncheck();
  await expect(box.getByTestId("choice-now-msg")).toContainText("Turned off");
  expect(await tryFeat(page, "snap")).toContain("Photo checks are off");
  expect(await tryFeat(page, "aiFeedback")).toBe("sent");
  await page.keyboard.press("Escape");   // close the prompt the blocked call opened
  await page.getByRole("button", { name: "💬 Send Feedback" }).click();
  await expect(page.getByTestId("feedback-shot-btn")).toHaveCount(0);
  await expect(page.getByTestId("feedback-shot-off")).toContainText("Photo checks are off");
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId("home-snap-tile")).toHaveCount(0);
  expect(await tryFeat(page, "snap")).toContain("Photo checks are off");
  await settings(page);
  await expect(page.getByTestId("ai-photo-choices").getByTestId("choice-now-photos")).not.toBeChecked();
});

test("G4: turning photo checks back on asks with the onboarding wording; Yes → Snap works again", async ({ page }) => {
  await openApp(page);
  await settings(page);
  const box = page.getByTestId("ai-photo-choices");
  await box.getByTestId("choice-now-photos").uncheck();
  await expect(box.getByTestId("choice-now-photos")).not.toBeChecked();
  const hint = await page.evaluate(async () => (await import("/Life-Care/src/lib/accountConsent.js")).OPTINS.find((c) => c.k === "photos").hint);
  await box.getByTestId("choice-now-photos").click();
  await expect(page.getByTestId("yesno-detail")).toHaveText(hint);
  await page.getByTestId("yesno-no").click();
  await expect(box.getByTestId("choice-now-photos")).not.toBeChecked();
  await box.getByTestId("choice-now-photos").click();
  await page.getByTestId("yesno-yes").click();
  await expect(box.getByTestId("choice-now-msg")).toContainText("Turned on");
  await expect(box.getByTestId("choice-now-photos")).toBeChecked();
  expect(await tryFeat(page, "snap")).toBe("sent");
});

test("G4: Companion AI off → every AI call stops (calm note) and photo checks go off with it; per person", async ({ page }) => {
  const { aiCalls } = await openApp(page);
  await settings(page);
  const box = page.getByTestId("ai-photo-choices");
  await box.getByTestId("choice-now-ai").uncheck();
  await expect(box.getByTestId("choice-now-msg")).toContainText("Turned off");
  await expect(box.getByTestId("choice-now-photos")).not.toBeChecked();
  await expect(box.getByTestId("choice-now-photos")).toBeDisabled();
  const before = aiCalls.length;
  expect(await tryFeat(page, "aiFeedback")).toContain("Companion features are off");
  expect(await tryFeat(page, "snap")).toContain("off");
  expect(aiCalls.length).toBe(before);
  await page.keyboard.press("Escape");
  await tab(page, "Becks");   // the other person on the shared account keeps their own choice
  await expect(page.getByTestId("ai-photo-choices").getByTestId("choice-now-ai")).toBeChecked();
  expect(await tryFeat(page, "aiFeedback")).toBe("sent");
});
