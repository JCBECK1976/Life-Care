import { test, expect } from "@playwright/test";
import { openApp, tab } from "./helpers.js";
// Z9.3-8 (JC 28 Dec 21:58): "+ Add Journal Entry doesn't work". The entry was saved but Recent Entries stayed collapsed,
// so nothing showed. Now Add saves it, Recent Entries opens with the entry first, and a note says it was added. Synthetic text only.
const DB = (k) => "http://127.0.0.1:9000/data/" + k + ".json?ns=life-care-app-64d04-default-rtdb";
const H = { Authorization: "Bearer owner" };

test("Z9.3-8: typing a Journal entry and tapping Add saves it and shows it under Recent Entries", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  await tab(page, "Home");
  const add = page.getByTestId("journal-add");
  await expect(add).toBeEnabled();                                     // never half-faded
  await expect(add).toHaveCSS("background-color", "rgb(30, 58, 95)");  // the navy Add (as "+ Add Exercise")
  await add.click();                                                   // empty: a hint, nothing saved
  await expect(page.getByTestId("journal-note")).toHaveText("Type your entry above first");
  await expect(page.locator("#journal-text")).toBeFocused();
  await page.locator("#journal-text").fill("Synthetic journal entry Z93");
  await add.click();
  await expect(page.getByTestId("journal-note")).toHaveText("✓ Journal entry added");
  await expect(page.locator("#journal-text")).toHaveValue("");
  await expect(page.getByText("Synthetic journal entry Z93")).toBeVisible();   // Recent Entries opened, newest first
  const saved = await (await fetch(DB("journal_jc"), { headers: H })).json();
  expect(JSON.parse(saved)[0].text).toBe("Synthetic journal entry Z93");
  await page.reload(); await tab(page, "Home");
  await page.getByRole("button", { name: /Recent Entries/ }).click();
  await expect(page.getByText("Synthetic journal entry Z93")).toBeVisible();   // still there after a reload
});

test("Z9.3-8: every '+ Add …' button uses the navy Add style", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openApp(page);
  const bad = [];
  for (const t of ["Home", "My Body", "My Exercise", "My Eating", "My Shop", "My Health"]) {
    await tab(page, t);
    if (t === "My Exercise") await page.getByRole("button", { name: "Sun", exact: true }).click();
    const btns = page.locator("button:visible").filter({ hasText: /^\s*\+\s?Add\b/ });
    for (let i = 0; i < await btns.count(); i++) {
      const b = btns.nth(i);
      const [v, bg, txt] = await b.evaluate((e) => [e.getAttribute("data-variant"), getComputedStyle(e).backgroundColor, e.textContent.trim()]);
      if (v !== "add" || bg !== "rgb(30, 58, 95)") bad.push(t + ": " + txt + " (" + v + ", " + bg + ")");
    }
  }
  expect(bad).toEqual([]);
});
