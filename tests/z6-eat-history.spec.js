import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
import { collectMyData, deletionUpdate } from "../src/lib/myDataCore.js";
import { locate } from "../functions/src/areas.js";

// Z6 A7 (Architect 26 Dec 11:30): My Eating gets a Feedback History, the same shape as Home's feedback_history:
// eat_feedback_history = { person: [earlier feedback (+ _key = a date or "week"), newest first, max 10] }.
// A new feedback archives the one it replaces (never a failed one). The key is in "Download my data" and account deletion.
const NS = "?ns=life-care-app-64d04-default-rtdb";
const KEY = (k) => "http://127.0.0.1:9000/data/" + encodeURIComponent(k) + ".json" + NS;
const H = { Authorization: "Bearer owner" };
const getRaw = async (k) => (await fetch(KEY(k), { headers: H })).json();
const P = (v) => (typeof v === "string" ? JSON.parse(v) : v);
const put = (k, v) => fetch(KEY(k), { method: v == null ? "DELETE" : "PUT", headers: H, body: v == null ? undefined : JSON.stringify(v) });
// The same all-fields reply as tests/v21070.spec.js (each feedback handler picks what it needs).
const REPLY = { wins: ["New win"], tweaks: ["New tweak"], outlook: "New outlook", chat: "Hello from the Companion.", good: ["g"], opportunities: ["o"], focus: ["f"],
  summary: "s", nextSession: "n", exercises: [], overall: "ok", positives: ["p"], concerns: [], suggestions: ["s"], targets: null };

test("pure: eat_feedback_history is exported, deleted per person and filed under companion", () => {
  const hist = JSON.stringify({ jc: [{ wins: ["a"], _when: "1 Dec", _key: "week" }], becks: [{ wins: ["b"], _when: "2 Dec", _key: "week" }] });
  const root = { eat_feedback_history: hist };
  expect(collectMyData(root, "jc", 0).feedback.eat_feedback_history).toEqual([{ wins: ["a"], _when: "1 Dec", _key: "week" }]);
  const up = deletionUpdate(root, "jc");
  expect(JSON.parse(up.eat_feedback_history)).toEqual({ becks: [{ wins: ["b"], _when: "2 Dec", _key: "week" }] });
  expect(locate("eat_feedback_history").area).toBe("companion");
});

test("UI: a new week feedback keeps the old one in My Eating's Feedback History (Show/Hide, outline)", async ({ page }) => {
  const before = await getRaw("eat_feedback"), beforeHist = await getRaw("eat_feedback_history");
  try {
    await put("eat_feedback_history", null);
    await openApp(page);
    await page.route("https://api.anthropic.com/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m", type: "message", role: "assistant", model: "claude-sonnet-4-6",
      content: [{ type: "text", text: JSON.stringify(REPLY) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }) }));
    await tab(page, "My Eating"); await page.getByText("Week", { exact: true }).first().click();
    const old = P(before).jc.week;
    await expect(page.getByTestId("eat-week-fb-history")).toHaveCount(0);   // nothing archived yet
    await page.getByRole("button", { name: "My Companion Week's Feedback" }).click();
    const btn = page.getByTestId("eat-week-fb-history").getByRole("button", { name: "Show Feedback History (1)" });
    await expect(btn).toBeVisible({ timeout: 15000 });
    expect(await btn.getAttribute("data-variant")).toBe("link");   // UI_CHANGES_v2 #7 (Z8): a link, not a button
    await btn.click();
    const item = page.getByTestId("eat-fb-history-item");
    await expect(item).toHaveCount(1);
    await expect(item).toContainText("Generated " + old._when);
    await expect(item).toContainText(old.wins[0]);
    const stored = P(await getRaw("eat_feedback_history"));
    expect(stored.jc.length).toBe(1); expect(stored.jc[0]._key).toBe("week"); expect(stored.jc[0].wins).toEqual(old.wins);
    await page.getByRole("button", { name: "Hide Feedback History (1)" }).click();
    await expect(item).toHaveCount(0);
  } finally { await put("eat_feedback", before == null ? null : before); await put("eat_feedback_history", beforeHist); }
});
