#!/usr/bin/env node
// Z4 (Architect 24 Dec 14:55): WCAG AA contrast report for EVERY colour theme. Uses the app's own colour maths
// (src/lib/colour.js), so it checks the exact shades the app paints: accent text, the darker accent text, white text on a
// filled accent button, the grey text on the pale Open/Add buttons, and the RAG status colours on each theme background.
// AA: 4.5:1 for normal text (all of these are normal-size text). Exit 1 if any pair fails.   node scripts/theme-contrast.mjs [--md]
import { COLOUR_THEMES } from "../src/constants/themes.js";
import { accentVariant } from "../src/lib/colour.js";
import { themeVars } from "../src/constants/themes.js";

const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Known exceptions (Architect 24 Dec 22:30: Classic blue stays pixel-identical to today, so its pale background keeps
// #dbeafe; RAG green / amber text on it is below AA — as on prod today). Listed, reported, not counted as failures.
export const KNOWN = { blue: ["green on light", "amberMid on light"] };
export const RAG = { green: "#15803d", greenDark: "#166534", amber: "#92400e", amberMid: "#b45309", red: "#b91c1c", redDark: "#991b1b" };

// Z4b: the formerly fixed colours. Classic blue = today's values (the variables' fallbacks).
const TODAY = { "--lc-primary": "linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)", "--lc-primary-solid": "#1e3a5f", "--lc-link": "#1d4ed8", "--lc-open-text": "#2563eb",
  "--lc-open-bg": "#eff6ff", "--lc-banner-bg": "#eff6ff", "--lc-banner-text": "#1e40af", "--lc-banner-text2": "#1e3a8a", "--lc-heading": "#1e3a5f" };
export function fixedPairs(key) {
  const v = Object.assign({}, TODAY, themeVars(key)); const ends = v["--lc-primary"].match(/#[0-9a-f]{6}/gi);
  return [["white on primary, fixed (dark end)", "#ffffff", ends[0]], ["white on primary, fixed (light end)", "#ffffff", ends[1]], ["white on solid primary, fixed", "#ffffff", v["--lc-primary-solid"]],
    ["link on white", v["--lc-link"], "#ffffff"], ["link on page", v["--lc-link"], "#f8fafc"], ["link on info banner", v["--lc-link"], v["--lc-banner-bg"]],
    ["Open text on Open bg", v["--lc-open-text"], v["--lc-open-bg"]], ["Open text on white", v["--lc-open-text"], "#ffffff"],
    ["banner text on banner", v["--lc-banner-text"], v["--lc-banner-bg"]], ["banner dark text on banner", v["--lc-banner-text2"], v["--lc-banner-bg"]], ["heading on white", v["--lc-heading"], "#ffffff"], ["heading on info banner", v["--lc-heading"], v["--lc-banner-bg"]]]
    .map(([what, fg, bg]) => ({ what, fg, bg, ratio: Math.round(ratio(fg, bg) * 100) / 100, pass: ratio(fg, bg) >= 4.5 }));
}
export function themePairs(t, key) {
  const bgs = { white: "#ffffff", page: "#f8fafc", light: t.light, add: accentVariant(t.accent, 84), btn93: accentVariant(t.accent, 93) };
  const P = [];
  for (const [bn, bg] of Object.entries({ white: bgs.white, page: bgs.page, light: bgs.light, btn93: bgs.btn93 })) P.push(["accent text on " + bn, t.accent, bg]);
  for (const [bn, bg] of Object.entries(bgs)) P.push(["dark accent text on " + bn, accentVariant(t.accent, t.darkL || 25), bg]);
  P.push(["white on filled accent", "#ffffff", t.accent]);
  P.push(["Add button text on Add button", accentVariant(t.accent, t.darkL || 25), bgs.add]);
  P.push(["grey button text on pale accent (93)", "#475569", bgs.btn93]);
  for (const [rn, rc] of Object.entries(RAG)) for (const bn of ["white", "light"]) P.push([rn + " on " + bn, rc, bgs[bn]]);
  return P.map(([what, fg, bg]) => ({ what, fg, bg, ratio: Math.round(ratio(fg, bg) * 100) / 100, pass: ratio(fg, bg) >= 4.5 })).concat(key ? fixedPairs(key) : []);
}

if (import.meta.url === "file://" + process.argv[1]) {
  const md = process.argv.includes("--md"); let fails = 0;
  for (const [key, t] of Object.entries(COLOUR_THEMES)) {
    const rows = themePairs(t, key); const bad = rows.filter((r) => !r.pass && !(KNOWN[key] || []).includes(r.what)); const known = rows.filter((r) => !r.pass && (KNOWN[key] || []).includes(r.what)); fails += bad.length;
    if (md) { console.log("\n### " + t.label + " (`" + key + "`, accent " + t.accent + ", light " + t.light + ")\n\n| Pair | fg | bg | ratio | AA |\n|---|---|---|---|---|"); for (const r of rows) console.log("| " + r.what + " | " + r.fg + " | " + r.bg + " | " + r.ratio + " | " + (r.pass ? "✅" : (KNOWN[key] || []).includes(r.what) ? "⚠️ known (as today)" : "❌") + " |"); }
    else console.log(t.label.padEnd(14) + (bad.length ? "FAIL " + bad.map((r) => r.what + " " + r.ratio).join("; ") : "all " + (rows.length - known.length) + " pairs pass") + (known.length ? " + KNOWN (kept as today): " + known.map((r) => r.what + " " + r.ratio).join("; ") : "") + "  (lowest " + Math.min(...rows.map((r) => r.ratio)) + ")");
  }
  process.exit(fails ? 1 : 0);
}
