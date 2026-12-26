#!/usr/bin/env node
// Z6 (Architect 25 Dec 22:30, D/f): WCAG AA report for EVERY button variant in EVERY theme, from the app's own tokens
// (src/constants/variants.js + themes.js). Text vs fill, 4.5:1 (all button text is normal size). The electric gradient is
// checked at both ends. Exit 1 if any pair fails.   node scripts/variant-contrast.mjs [--md]
import { COLOUR_THEMES, themeVars } from "../src/constants/themes.js";
import { BUTTONS } from "../src/constants/variants.js";
import { ratio } from "./theme-contrast.mjs";

// Z7: UI_BASELINE.md §5 button table and §4 message boxes (I1 info text #334155 on accent L93; I5 note pill).
const SEL_FALLBACK = { on: "#1e3a8a", border: "#1d4ed8", noteBg: "#c9d6f8", noteText: "#0f2970", infoBg: "#e0e7fb" };   // Classic blue fallbacks
export function variantPairs(key) {
  const v = themeVars(key), on = v["--lc-select-on"] || SEL_FALLBACK.on, border = v["--lc-select-off-border"] || SEL_FALLBACK.border;
  const table = Object.keys(BUTTONS).map((k) => [k + (BUTTONS[k][0] === "transparent" ? " (on white)" : ""), BUTTONS[k][1], BUTTONS[k][0] === "transparent" ? "#ffffff" : BUTTONS[k][0]]);
  return [
    ["ai / primary (gradient start)", "#ffffff", "#1e3a5f"], ["ai / primary (gradient end)", "#ffffff", "#2563eb"],
    ...table,
    ["select on", "#ffffff", on], ["select off (dark-accent text on white)", on, "#ffffff"], ["select off border (needs 3:1, WCAG 1.4.11)", border, "#ffffff"],
    ["note pill I5", v["--lc-note-text"] || SEL_FALLBACK.noteText, v["--lc-note-bg"] || SEL_FALLBACK.noteBg],
    ["info box I1", "#334155", v["--lc-info-bg"] || SEL_FALLBACK.infoBg],
    ["error box I6", "#991b1b", "#fee2e2"],
  ].map(([name, fg, bg]) => ({ name, fg, bg, r: ratio(fg, bg) }));
}
if (process.argv[1] && process.argv[1].endsWith("variant-contrast.mjs")) {
  const md = process.argv.includes("--md"); let fails = 0;
  const keys = Object.keys(COLOUR_THEMES);
  if (md) { console.log("| Variant | " + keys.map((k) => COLOUR_THEMES[k].label).join(" | ") + " |"); console.log("|---|" + keys.map(() => "---").join("|") + "|"); }
  const rows = {}; keys.forEach((k) => variantPairs(k).forEach((p) => { (rows[p.name] = rows[p.name] || []).push(p); if (p.r < 4.5) fails++; }));
  Object.keys(rows).forEach((n) => {
    if (md) console.log("| " + n + " | " + rows[n].map((p) => p.r.toFixed(2) + (p.r < 4.5 ? " ✗" : "") + " (" + p.fg + " on " + p.bg + ")").join(" | ") + " |");
    else console.log(n.padEnd(30) + rows[n].map((p) => p.r.toFixed(2).padStart(6)).join(""));
  });
  console.log((md ? "\n" : "") + (fails ? fails + " pair(s) below AA" : "All variants pass WCAG AA 4.5:1 in all " + keys.length + " themes."));
  process.exit(fails ? 1 : 0);
}
