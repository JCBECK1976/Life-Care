import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";

// Night run item 5 (Architect 20 Dec 23:00): an end-to-end tester journey on the emulator with a new synthetic account
// (the second test account, first run: no plan, onboarding on) — sign in → onboarding / consent → profile incl.
// equipment → add an exercise by hand → log a session → an eating day with a meal → a My Body weigh-in → Companion
// feedback (AI mocked) → Settings → Privacy switches → Send Feedback. A screenshot of each step (360 px, footer cropped).
const NS = "?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };
const put = (path, v) => fetch("http://127.0.0.1:9000/" + path + ".json" + NS, { method: "PUT", headers: H, body: JSON.stringify(v) });
const SHOTS = "test-results/tester-journey-shots/";
const shot = async (page, name) => {   // the visible screen, footer (owner's name) cropped off
  const vp = page.viewportSize(); const f = page.getByText("Lifecare Companion™ · Created by Companion Apps Studio™", { exact: true });
  let h = vp.height; if (await f.count()) { const b = await f.first().boundingBox(); if (b && b.y < vp.height) h = Math.max(100, Math.floor(b.y) - 4); }
  await page.screenshot({ path: SHOTS + name + ".png", clip: { x: 0, y: 0, width: vp.width, height: h } });
};

test("tester journey: a new account from sign-in to Send Feedback", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 360, height: 800 });
  await put("apps/lifecare", null);
  await page.clock.setFixedTime(new Date(2026, 11, 30, 10, 0, 0));   // Z8-T (Architect 27 Dec 18:05): a fixed clock (a Wednesday, after the synthetic data), so the journey does not depend on today's date (it failed on a Sunday)
  await page.addInitScript(() => localStorage.setItem("lc_flags", JSON.stringify({ useOnboarding: true })));
  const { errors, aiCalls } = await openApp(page, "member");
  // 1 onboarding / consent
  const ob = page.getByTestId("onboarding");
  await expect(ob).toBeVisible();
  await shot(page, "01-onboarding-age");
  await ob.getByTestId("ob-adult").check(); await ob.getByTestId("ob-next-1").click();
  await shot(page, "02-onboarding-terms");
  await ob.getByTestId("ob-agree").check(); await ob.getByTestId("ob-next-2").click();
  await shot(page, "03-onboarding-choices");
  await ob.getByTestId("ob-finish").click();
  await shot(page, "04-onboarding-start-choice");
  await ob.getByTestId("ob-path-explore").click();
  await page.getByTestId("how-it-works-close").click();
  await shot(page, "05-home-checklist");
  // 2 profile, incl. equipment (My Profile → Lifestyle → Equipment available)
  await tab(page, "Home");
  await page.getByRole("button", { name: "▼ My Profile" }).click();
  await page.getByRole("button", { name: "Lifestyle", exact: true }).first().click();
  const eq = page.getByPlaceholder(/Marcy HG5000 home gym/);
  await eq.fill("dumbbells, bench, resistance bands");
  await shot(page, "06-profile-equipment");
  await page.getByRole("button", { name: "Save Setup" }).click();
  await expect(page.getByRole("button", { name: "✓ Saved" })).toBeVisible();
  // 3 add an exercise by hand
  await tab(page, "My Exercise");
  await page.getByRole("button", { name: "+ Add Exercise", exact: true }).first().click();
  await page.getByPlaceholder("Search exercises or type new name...").fill("Dumbbell");
  await page.getByTestId("ex-match").first().click();
  await expect(page.getByTestId("ex-add-fields")).toBeEnabled();
  await shot(page, "07-add-exercise");
  await page.getByText("Weight (kg)", { exact: true }).locator("xpath=following::input[1]").fill("12");
  await page.getByText("Reps", { exact: true }).locator("xpath=following::input[1]").fill("10");
  await page.getByRole("button", { name: "Add Exercise", exact: true }).click();
  await expect(page.getByText("Dumbbell Bench Press", { exact: true }).first()).toBeVisible();
  // 4 log a session
  await page.getByTestId("ex-row").filter({ hasText: "Dumbbell Bench Press" }).getByRole("button", { name: "📋 Log", exact: true }).first().click();   // Z9.2-2b: the row Log button
  for (let i = 0; i < 3; i++) { await page.getByPlaceholder("Weight", { exact: true }).nth(i).fill("12"); await page.getByPlaceholder("Reps", { exact: true }).nth(i).fill(String(10 - i)); }
  await page.getByRole("button", { name: "Good", exact: true }).nth(0).click();
  await page.getByRole("button", { name: "Good", exact: true }).nth(1).click();
  await shot(page, "08-log-form");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);
  await expect(page.getByText("Dumbbell Bench Press: saved for", { exact: false })).toBeVisible();
  await shot(page, "09-logged");
  // 5 an eating day with a meal
  await tab(page, "My Eating");
  const goal = page.getByTestId("goal-setup"); if (await goal.count()) await page.keyboard.press("Escape");
  await page.getByTestId("picker-trigger").filter({ hasText: /Add breakfast/ }).first().click();
  await page.getByTestId("picker-results").getByRole("option").first().dispatchEvent("mousedown");
  await page.getByTestId("pick-confirm").click();
  await shot(page, "10-eating-day-meal");
  // 6 a new tester left the AI choices off at sign-up, so the feedback button explains and offers Privacy choices
  const before = aiCalls.length;
  await page.getByRole("button", { name: "My Companion Eating Feedback" }).click();
  await expect(page.getByRole("button", { name: "Privacy choices" })).toBeVisible();
  expect(aiCalls.length).toBe(before);                                            // nothing sent to the AI
  await shot(page, "11-ai-off-explained");
  // 7 Settings → Privacy switches: turn the Companion (AI) on
  await page.getByRole("button", { name: "Privacy choices" }).click();
  const card = page.getByTestId("privacy-data-card");
  await expect(card).toBeVisible();
  await card.getByTestId("choice-now-ai").scrollIntoViewIfNeeded();
  await shot(page, "12-settings-privacy-switches");
  await card.getByTestId("choice-now-ai").click();
  await shot(page, "12b-turn-on-ai-confirm");
  await page.getByTestId("yesno-yes").click();
  await expect(card.getByTestId("choice-now-ai")).toBeChecked();
  // 8 Companion feedback (AI mocked)
  await tab(page, "My Eating");
  await page.getByRole("button", { name: "My Companion Eating Feedback" }).click();
  await expect.poll(() => aiCalls.length).toBeGreaterThan(before);
  await expect(page.locator("[data-fb-new=eat-day]")).toBeVisible({ timeout: 20000 });
  await page.locator("[data-fb-new=eat-day]").scrollIntoViewIfNeeded();
  await shot(page, "13-companion-feedback");
  // 7 a My Body weigh-in
  await tab(page, "My Body");
  await page.getByRole("button", { name: "📋 Log", exact: true }).first().click();
  await shot(page, "14-weigh-in-form");
  await page.getByRole("button", { name: "kg", exact: true }).first().click();
  const kg = page.getByText("Weight", { exact: true }).first().locator("xpath=following::input[1]");
  await kg.fill("88.4");
  await page.getByText("Body Fat %", { exact: true }).locator("xpath=following::input[1]").fill("24.5");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);
  await expect(page.getByText("✓ Body comp saved")).toBeVisible();
  await expect(page.getByText("88.4 kg").first()).toBeVisible();
  await shot(page, "15-weighed-in");
  // 9 Send Feedback
  await page.getByRole("button", { name: "💬 Send Feedback" }).click();
  await page.getByPlaceholder(/What were you trying to do/).fill("Synthetic tester journey: everything worked; this is a test report.");
  await shot(page, "16-send-feedback");
  await page.getByRole("button", { name: "Send Feedback", exact: true }).click();
  await expect(page.getByTestId("feedback-done")).toBeVisible({ timeout: 20000 });
  await shot(page, "17-feedback-sent");
  expect(errors).toEqual([]);
});

// Night run 2 item 9 (Architect 24 Dec 15:05): the journey continues — Settings theme switch, then App lock turned on
// in Settings (a phone stand-in; the go-live switch on) → on reopening, the lock screen asks first. Synthetic data only.
test("tester journey, part 2: theme switch and App lock", async ({ page }) => {
  test.setTimeout(120000);
  await put("platform/publicFlags", { useAppLock: true });
  await page.addInitScript(() => {
    window.__prompts = [];
    window.__lcAppLock = {
      isAvailable: async () => ({ available: true, biometry: "fingerprint", reason: "" }),
      authenticate: async ({ reason }) => { window.__prompts.push(reason); return { ok: true }; },
      setRecentsPreview: async ({ hidden }) => ({ applied: true, hidden }),
    };
  });
  try {
    const { errors } = await openApp(page, "jc");
    await tab(page, "Settings");
    await page.getByRole("button", { name: /^Teal/ }).first().click();
    await expect.poll(async () => (await fetch("http://127.0.0.1:9000/data/user_colour_jc.json" + NS, { headers: H })).json()).toBe("teal");   // the choice is saved
    await shot(page, "18-theme-teal");
    const toggle = page.getByTestId("app-lock-toggle");
    await toggle.scrollIntoViewIfNeeded();
    await toggle.check();
    await expect(toggle).toBeChecked();
    await shot(page, "19-app-lock-on");
    await page.reload();
    await expect.poll(() => page.evaluate(() => window.__prompts.length)).toBeGreaterThan(0);   // the lock asked before the app opened
    await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });   // and let the person in
    expect(errors).toEqual([]);
  } finally { await put("platform/publicFlags", null); }
});
