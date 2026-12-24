#!/usr/bin/env node
// Z4 (Architect 24 Dec 14:55): WCAG AA contrast report for EVERY colour theme. Uses the app's own colour maths
// (src/lib/colour.js), so it checks the exact shades the app paints: accent text, the darker accent text, white text on a
// filled accent button, the grey text on the pale Open/Add buttons, and the RAG status colours on each theme background.
// AA: 4.5:1 for normal text (all of these are normal-size text). Exit 1 if any pair fails.   node scripts/theme-contrast.mjs [--md]
import { COLOUR_THEMES } from "../src/constants/themes.js";
import { accentVariant } from "../src/lib/colour.js";

const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const RAG = { green: "#15803d", greenDark: "#166534", amber: "#92400e", amberMid: "#b45309", red: "#b91c1c", redDark: "#991b1b" };

export function themePairs(t) {
  const bgs = { white: "#ffffff", page: "#f8fafc", light: t.light, add: accentVariant(t.accent, 84), btn93: accentVariant(t.accent, 93) };
  const P = [];
  for (const [bn, bg] of Object.entries({ white: bgs.white, page: bgs.page, light: bgs.light, btn93: bgs.btn93 })) P.push(["accent text on " + bn, t.accent, bg]);
  for (const [bn, bg] of Object.entries(bgs)) P.push(["dark accent text on " + bn, accentVariant(t.accent, t.darkL || 25), bg]);
  P.push(["white on filled accent", "#ffffff", t.accent]);
  P.push(["Add button text on Add button", accentVariant(t.accent, t.darkL || 25), bgs.add]);
  P.push(["grey button text on pale accent (93)", "#475569", bgs.btn93]);
  for (const [rn, rc] of Object.entries(RAG)) for (const bn of ["white", "light"]) P.push([rn + " on " + bn, rc, bgs[bn]]);
  return P.map(([what, fg, bg]) => ({ what, fg, bg, ratio: Math.round(ratio(fg, bg) * 100) / 100, pass: ratio(fg, bg) >= 4.5 }));
}

if (import.meta.url === "file://" + process.argv[1]) {
  const md = process.argv.includes("--md"); let fails = 0;
  for (const [key, t] of Object.entries(COLOUR_THEMES)) {
    const rows = themePairs(t); const bad = rows.filter((r) => !r.pass); fails += bad.length;
    if (md) { console.log("\n### " + t.label + " (`" + key + "`, accent " + t.accent + ", light " + t.light + ")\n\n| Pair | fg | bg | ratio | AA |\n|---|---|---|---|---|"); for (const r of rows) console.log("| " + r.what + " | " + r.fg + " | " + r.bg + " | " + r.ratio + " | " + (r.pass ? "✅" : "❌") + " |"); }
    else console.log(t.label.padEnd(14) + (bad.length ? "FAIL " + bad.map((r) => r.what + " " + r.ratio).join("; ") : "all " + rows.length + " pairs pass") + "  (lowest " + Math.min(...rows.map((r) => r.ratio)) + ")");
  }
  process.exit(fails ? 1 : 0);
}
