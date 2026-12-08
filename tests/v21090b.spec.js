import { test, expect } from "@playwright/test";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { mockAnthropic } from "./mock-ai.js";
import { openApp, ensureUser, USERS } from "./helpers.js";

// v2.109.0, batch B (Architect 8 Dec 09:50, added to the sign-in redesign):
//  B1 a phone build showed the BETA pill and a beta version. Android builds come from main only: the workflow refuses
//     another branch unless explicitly allowed for a test build, and never uploads one; the native guard refuses a bundle
//     with a beta/build version in it.
//  B2 the Account card says how this session signed in ("Signed in by email link as …"), not always "with Google".
//  B3 Settings → 🔗 Connections ALWAYS shows (phone: the tick list + Apply; web: the "phone app" message); useSteps only
//     gates the steps display and sync.
const AUTH = "http://127.0.0.1:9099";
const P = "life-care-app-64d04";
async function lastLink(email) {
  const codes = (await (await fetch(AUTH + "/emulator/v1/projects/" + P + "/oobCodes")).json()).oobCodes.filter((c) => c.email === email && c.requestType === "EMAIL_SIGNIN");
  return codes[codes.length - 1].oobLink;
}

test("B1: the Android workflow builds from main only (another branch: test build only, never uploaded)", () => {
  const wf = readFileSync(".github/workflows/android-internal.yml", "utf8");
  expect(wf).toMatch(/allow_non_main:[\s\S]*?default: false/);
  const guard = wf.slice(wf.indexOf("name: Release rule"), wf.indexOf("uses: actions/checkout"));
  expect(guard).toContain('if [ "$REF" != "main" ]');
  expect(guard).toMatch(/ALLOW" != "true"[\s\S]*?exit 1/);
  expect(guard).toMatch(/UPLOAD" = "true"[\s\S]*?exit 1/);
  expect(wf.indexOf("name: Release rule")).toBeLessThan(wf.indexOf("uses: actions/checkout"));   // before anything is built
});

test("B1: the native release guard refuses a bundle with a beta or build version (only prod goes in the app)", () => {
  const mk = (js) => {
    const d = mkdtempSync(join(tmpdir(), "lc-native-"));
    mkdirSync(join(d, "assets"));
    writeFileSync(join(d, "index.html"), '<html><head><title>Lifecare Companion</title></head><body><script type="module" src="./assets/index.js"></script></body></html>');
    writeFileSync(join(d, "assets", "index.js"), js + ';var c="464885753789-abcdefgh.apps.googleusercontent.com";');
    writeFileSync(join(d, "APP_GUIDE.md"), "# guide");
    return d;
  };
  const run = (d) => spawnSync("node", ["scripts/check-native.mjs", "release", d], { encoding: "utf8" });
  const prod = run(mk('var v="v2.109.0";'));
  expect(prod.status, prod.stdout + prod.stderr).toBe(0);
  const beta = run(mk('var GQ="v2.109.0",du=GQ+"-beta.0";'));
  expect(beta.status).not.toBe(0);
  expect(beta.stdout + beta.stderr).toContain("beta or build version");
});

test("B2: after an email-link sign-in the Account card says 'Signed in by email link as …'", async ({ page }) => {
  await ensureUser("jc");
  await page.setViewportSize({ width: 360, height: 800 });
  await mockAnthropic(page);
  await page.goto("./");
  await expect(page.getByTestId("sign-in")).toBeVisible({ timeout: 20000 });
  await page.evaluate(async (email) => { const a = await import("/Life-Care/src/lib/accounts.js"); await a.sendNativeEmailLink(email); }, USERS.jc.email);
  const link = await lastLink(USERS.jc.email);
  await page.evaluate(async ([email, l]) => { const a = await import("/Life-Care/src/lib/accounts.js"); await a.completePastedLink(email, l); }, [USERS.jc.email, link]);
  await expect(page.getByText("Week ", { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await page.locator('button[title="Settings"]').first().click();
  await expect(page.getByTestId("account-method")).toHaveText("Signed in by email link as jc•••@example.com");
  await page.getByTestId("account-card").screenshot({ path: "test-results/v21090b-shots/b2-account-email-link-360.png" });
});

test("B2: the method words — Google, Apple, email link, email and password", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(async () => { const m = await import("/Life-Care/src/components/AccountCard.jsx"); return [m.methodWords("google.com", ""), m.methodWords("apple.com", ""), m.methodWords("password", "emailLink"), m.methodWords("password", ""), m.methodWords("", "")]; });
  expect(r).toEqual(["Signed in with Google as", "Signed in with Apple as", "Signed in by email link as", "Signed in with email and password as", "Signed in as"]);
});

test("B3: Settings → 🔗 Connections shows with no switches on — web: the 'phone app' message", async ({ page }) => {
  await openApp(page, "member");
  expect(await page.evaluate(() => localStorage.getItem("lc_flags"))).toBeNull();
  await page.locator('button[title="Settings"]').first().click();
  await expect(page.getByTestId("connections")).toBeVisible();
  await expect(page.getByTestId("connections-web")).toContainText("Connect steps and weigh-ins in the Lifecare phone app.");   // v2.112.0 wording (Architect 8 Dec 21:50)
});
