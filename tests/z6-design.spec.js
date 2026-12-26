import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { openApp, tab } from "./helpers.js";
import { DOC as UI_DOC } from "./ui-audit.js";   // Z7: the literal UI_BASELINE.md values, not the app's own tokens

// Z6 D (Architect 25 Dec 22:30): enforcement of docs/design/DESIGN_SYSTEM.md.
// Static: no raw <button> outside Button.jsx; every <Button> names a variant; variant="keep" only for the exceptions
// documented in DESIGN_SYSTEM.md; no thick-outline form panels (forms use FormCard / formCard()).
// Runtime: on every page, in Slate and Classic blue, every button has data-variant and its computed colours are the
// variant's tokens for the active theme.
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.jsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
const SRC = walk("src");
const DOC = fs.readFileSync("docs/design/DESIGN_SYSTEM.md", "utf8");
const KEEP_DOC = [...DOC.matchAll(/^\| `keep:([a-z-]+)` \|/gm)].map((m) => m[1]);
const PANEL_DOC = [...DOC.matchAll(/^\| `panel:([A-Za-z]+)` \|/gm)].map((m) => m[1]);   // toggled panels that are not forms

test("Z6 static: buttons only through <Button variant>, keep only for documented exceptions, forms only through FormCard", () => {
  const raw = [], noVariant = [], badKeep = [], panels = [];
  for (const f of SRC) {
    const s = fs.readFileSync(f, "utf8");
    if (!f.endsWith("Button.jsx")) for (const m of s.matchAll(/<button[\s>]|createElement\("button"/g)) { const pre = s.slice(s.lastIndexOf("\n", m.index) + 1, m.index); if (!/\/\/|^\s*\*/.test(pre)) raw.push(f + ":" + (s.slice(0, m.index).split("\n").length)); }
    for (const m of s.matchAll(/<Button\b([^>]{0,200})/g)) {
      if (!/\bvariant=/.test(m[1])) noVariant.push(f + ":" + s.slice(0, m.index).split("\n").length);
      const k = /variant="keep" keep="([a-z-]+)"/.exec(m[1]); if (k && !KEEP_DOC.includes(k[1])) badKeep.push(f + ": keep=" + k[1]);
    }
    for (const m of s.matchAll(/border: ?"[23]px solid ?" ?\+ ?accent/g)) panels.push(f + ":" + s.slice(0, m.index).split("\n").length);
    // Z6 review 9 (Architect 26 Dec 11:30): the check above only caught thick accent outlines, so 1px tinted or white
    // toggled panels (Copy Day, Send Feedback…) slipped through. Any `xOpen/xForm/showX && (<div style={{ background`
    // panel must be a FormCard (data-formcard) unless DESIGN_SYSTEM.md lists it as a non-form panel.
    for (const m of s.matchAll(/\b([A-Za-z]*(?:Open|Form)|show[A-Z][A-Za-z]*) && \(?<div style=\{\{ ?background/g)) if (!PANEL_DOC.includes(m[1])) panels.push(f + ":" + s.slice(0, m.index).split("\n").length + " " + m[1]);
  }
  expect(raw, "raw <button> outside Button.jsx").toEqual([]);
  expect(noVariant, "<Button> without a variant").toEqual([]);
  expect(badKeep, "keep exceptions not documented in DESIGN_SYSTEM.md").toEqual([]);
  expect(panels, "thick accent-outline form panels (use FormCard)").toEqual([]);
  expect(KEEP_DOC.length).toBeGreaterThan(0);
  // JC 26 Dec 11:50: the round "+" in each meal box is a documented exception: part of the field, subtle grey, not a Button.
  expect(DOC).toContain("`exception:meal-row-plus`");
  const eat = fs.readFileSync("src/sections/Eating.jsx", "utf8"), icon = /<span data-testid="row-icon"[^>]*>/.exec(eat);
  expect(icon, "row-icon span in Eating.jsx").not.toBeNull();
  expect(icon[0]).toContain('"#f1f5f9"');
});

const NOPICK = async (page) => {
  await fetch("http://127.0.0.1:9000/data/user_colour_jc.json?ns=life-care-app-64d04-default-rtdb", { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  await page.reload(); await page.getByText("Week ", { exact: false }).first().waitFor({ timeout: 20000 });
};
const RESTORE = () => fetch("http://127.0.0.1:9000/data/user_colour_jc.json?ns=life-care-app-64d04-default-rtdb", { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify("blue") });
const PAGES = ["Home", "My Body", "My Exercise", "My Eating", "My Shop", "My Health"];

for (const theme of ["slate", "classic"]) {
  test("Z6 runtime (" + theme + "): every button has a data-variant whose computed colours match its tokens", async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 412, height: 915 });
    await openApp(page, "jc");
    try {
      if (theme === "slate") await NOPICK(page);
      const bad = []; let checked = 0;
      for (const p of PAGES) {
        await tab(page, p); await page.waitForTimeout(300);
        const r = await page.evaluate(async (B) => {
          // Z7: expected colours come from UI_BASELINE.md §5 (tests/ui-audit.js DOC), so a token drift fails here.
          // select (B12) is themed: on = --lc-select-on fill + white text; off = white + --lc-select-on text.
          const rootCs = getComputedStyle(document.documentElement), selOn = rootCs.getPropertyValue("--lc-select-on").trim() || "#1e3a8a";
          const V = { variantColours: (v, on) => v === "select" ? (on ? { background: selOn, color: "#ffffff" } : { background: "#ffffff", color: selOn }) : B[v] ? { background: B[v][0] === "grad" ? "linear-gradient" : B[v][0], color: B[v][1] } : { background: "?", color: "?" } };
          const probe = document.createElement("div"); document.body.appendChild(probe);
          const norm = (c) => { probe.style.color = ""; probe.style.color = c; return getComputedStyle(probe).color; };
          const out = []; let n = 0;
          document.querySelectorAll("button").forEach((b) => {
            const v = b.getAttribute("data-variant"), name = (b.getAttribute("aria-label") || b.textContent || "").trim().slice(0, 30);
            if (!v || v === "missing") { out.push("no variant: " + name); return; }
            if (v === "keep") return; n++;
            const want = V.variantColours(v, b.getAttribute("data-on") === "true"), cs = getComputedStyle(b);
            const bg = /gradient/.test(want.background) ? (/gradient/.test(cs.backgroundImage) ? "ok" : "no gradient") : want.background === "transparent" ? (cs.backgroundColor === "rgba(0, 0, 0, 0)" ? "ok" : "bg " + cs.backgroundColor + " ≠ transparent") : (norm(want.background) === cs.backgroundColor ? "ok" : "bg " + cs.backgroundColor + " ≠ " + norm(want.background));
            const fg = norm(want.color) === cs.color ? "ok" : "text " + cs.color + " ≠ " + norm(want.color);
            if (bg !== "ok" || fg !== "ok") out.push(v + " '" + name + "': " + [bg, fg].filter((x) => x !== "ok").join(", "));
          });
          probe.remove(); return { out, n };
        }, UI_DOC.buttons);
        checked += r.n; r.out.forEach((x) => bad.push(p + " · " + x));
      }
      expect(bad).toEqual([]);
      expect(checked, "buttons checked across the six pages").toBeGreaterThan(40);
      expect(await page.evaluate(() => document.documentElement.getAttribute("data-lc-theme"))).toBe(theme === "slate" ? "slate" : "blue");
    } finally { await RESTORE(); }
  });
}
