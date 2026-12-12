import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";
import { phone } from "./hc-mock.js";

// v2.128.0 (H2, Architect 11 Dec 23:15; evidence docs/support/TESTER_INSTALL_AND_HEALTH_CONNECT_LOG_2026-12-11.md):
// Settings → Connections (Android) has "Having problems? Chat with your Companion". It opens the Companion chat in a help
// mode: the system prompt holds the Connections → Details lines and the §4 Samsung / Health Connect checklist, and nothing
// else about the person (no profile, meals, meds, bloods; the only health value is today's step total). One step at a
// time; a screenshot can be added (photo checks on). AI consent applies: with Companion features off, no call is made.
const settings = (page) => page.locator('button[title="Settings"]').first().click();
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const helpCalls = (calls) => calls.filter((c) => c && typeof c.system === "string" && c.system.includes("Diagnostics from Lifecare"));

test("H2: Connections → Having problems? opens the help chat with the Details and the checklist only; one step at a time; screenshot", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await phone(page, ["android", "com.sec.android.app.shealth"]);
  const { errors, aiCalls } = await openApp(page);
  await settings(page);
  const c = page.getByTestId("connections");
  await expect(c.getByTestId("conn-details")).toContainText("Steps read:");
  const btn = c.getByTestId("conn-help-chat");
  await expect(btn).toHaveText("Having problems? Chat with your Companion");
  await btn.click();
  const dlg = page.getByRole("dialog", { name: "Chat with your Companion" });
  await expect(dlg.getByTestId("help-mode")).toHaveText(" · Connections help");
  await expect(dlg.getByTestId("help-intro")).toContainText("your other health data isn't shared in this chat");
  const box = dlg.locator('textarea[id^="qa-input-"]');
  await expect(box).toHaveValue("My steps aren't coming through. Can you walk me through it?");
  await page.screenshot({ path: "test-results/v21280-shots/h2-help-chat-open-360.png" });
  await dlg.getByRole("button", { name: "Send" }).click();
  await expect(dlg.getByTestId("help-thread")).toContainText("Mocked companion reply.");
  let h = helpCalls(aiCalls);
  expect(h.length).toBe(1);
  const sys = h[0].system;
  expect(sys).toContain("ONE step at a time");
  expect(sys).toContain("Consent to the processing of health and wellness data");          // the §4 checklist
  expect(sys).toContain("Health Connect → Data and access → Steps → Data sources and priority");
  expect(sys).toMatch(/Steps read: \d\d:\d\d · today [\d,]+ · apps with steps today: /);   // the Details lines
  expect(sys).toContain("Allowed now:");
  for (const banned of ["Meds:", "Bloods:", "Health:", "Activity:", "Documents:", "Body assessment"]) expect(sys).not.toContain(banned);
  expect(h[0].model).toBe("claude-sonnet-4-6");
  expect(h[0].messages).toEqual([{ role: "user", content: "My steps aren't coming through. Can you walk me through it?" }]);
  // a screenshot goes with the next message, after the conversation so far
  await dlg.getByTestId("help-shot").locator('input[type="file"]').setInputFiles({ name: "hc.png", mimeType: "image/png", buffer: PNG });
  await expect(dlg.getByTestId("help-shot-added")).toContainText("Screenshot added");
  await box.fill("This is what I see");
  await dlg.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => helpCalls(aiCalls).length).toBe(2);
  h = helpCalls(aiCalls);
  const m = h[1].messages;
  expect(m.length).toBe(3);
  expect(m[1]).toEqual({ role: "assistant", content: "Mocked companion reply." });
  expect(m[2].content[0].type).toBe("image");
  expect(m[2].content[1]).toEqual({ type: "text", text: "This is what I see" });
  await expect(dlg.getByTestId("help-thread")).toContainText("This is what I see (screenshot added)");
  await expect(dlg.getByTestId("help-shot")).toBeVisible();                                   // used once, then cleared
  await page.screenshot({ path: "test-results/v21280-shots/h2-help-chat-reply-360.png" });
  // closing leaves help mode: the normal chat is the usual one
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Chat with your Companion", exact: true }).click();   // the floating chat button (not "Having problems? …")
  await expect(page.getByRole("dialog", { name: "Chat with your Companion" }).getByTestId("help-mode")).toHaveCount(0);
  expect(errors).toEqual([]);
  await page.close();
});

test("H2: with Companion features switched off, the help chat shows the usual note and makes no AI call; no button on the web", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await phone(page, ["android", "com.sec.android.app.shealth"]);
  const { aiCalls } = await openApp(page);
  await page.evaluate(() => { window._lcChoices = { ai: false, photos: false }; });
  await settings(page);
  await page.getByTestId("connections").getByTestId("conn-help-chat").click();
  const dlg = page.getByRole("dialog", { name: "Chat with your Companion" });
  await expect(dlg.getByTestId("help-mode")).toBeVisible();
  await expect(dlg.locator('textarea[id^="qa-input-"]')).toHaveCount(0);
  await expect(dlg).toContainText(/off in your privacy choices|are off/);
  expect(helpCalls(aiCalls)).toEqual([]);
  await page.close();
  // the web app (no Health Connect) has no help button
  const web = await browser.newPage();
  await openApp(web);
  await settings(web);
  await expect(web.getByTestId("conn-help-chat")).toHaveCount(0);
  await web.close();
});
