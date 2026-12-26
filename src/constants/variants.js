// Z7 UI BASELINE (docs/design/UI_BASELINE.md v1.0, Architect 26 Dec 18:20; supersedes the Z6 values): the ONE source of
// button colours, sizes and shadows. Every button is a <Button variant="…"> (src/components/Button.jsx), which sets
// data-variant / data-size and takes its colours ONLY from here. tests/ui-audit.js checks the screens against the document.
// Fixed in every theme except `select` (THEMED: CSS variables set by themes.applyThemeVars).
import { GRAD_PRIMARY } from "./tokens.js";
import { SHADOWS } from "./ui.js";

export const ELECTRIC = GRAD_PRIMARY;                         // B1/B2 electric-blue gradient #1e3a5f → #2563eb
// §5 table: [fill, text, border]
export const BUTTONS = {
  close:           ["#1e293b", "#ffffff", "none"],                 // B3 darkest
  edit:            ["#475569", "#ffffff", "none"],                 // B4 dark
  secondary:       ["#cbd5e1", "#0f172a", "none"],                 // B5 mid, dark text
  cancel:          ["#f1f5f9", "#334155", "1px solid #cbd5e1"],    // B6 palest, outlined
  danger:          ["#dc2626", "#ffffff", "none"],                 // B7
  "danger-soft":   ["#fee2e2", "#b91c1c", "1px solid #fecaca"],    // B8
  "view-open":     ["#eff6ff", "#1d4ed8", "1px solid #93c5fd"],    // B9
  "view-log":      ["#f1f5ff", "#1e3a8a", "1px solid #a5b4fc"],    // B10
  "view-progress": ["#eef2ff", "#4338ca", "1px solid #c7d2fe"],    // B11
  outline:         ["transparent", "#334155", "1px solid #cbd5e1"],// B13
  tile:            ["#ffffff", "#0f172a", "1px solid #e2e8f0"],    // B14
  soft:            ["#f1f5f9", "#334155", "1px solid #e2e8f0"],    // B15
};
export const SELECT = {   // B12, THEMED: off = white + accent text + 1px accent border; on = solid dark accent + white text
  on:  { bg: "var(--lc-select-on, #1e3a8a)", text: "#ffffff", border: "var(--lc-select-on, #1e3a8a)" },
  off: { bg: "#ffffff", text: "var(--lc-select-on, #1e3a8a)", border: "var(--lc-select-off-border, #1d4ed8)" },
};
export const SIZES = { md: { minHeight: 44, borderRadius: 10 }, sm: { minHeight: 32, borderRadius: 8 } };   // §5
export const SHADOW = { sm: SHADOWS.btnSm, md: SHADOWS.btn, lg: SHADOWS.lift };
// Old Z6 names still accepted (they render as the UI_BASELINE name)
export const ALIASES = { open: "view-open", log: "view-log", progress: "view-progress", recheck: "soft" };

/** Colour set for a variant name (+ "on" for select). `keep` = a documented exception: the caller's own style is used. */
export function variantColours(variant, on) {
  variant = ALIASES[variant] || variant;
  if (variant === "ai" || variant === "primary") return { background: ELECTRIC, color: "#ffffff", border: "none" };
  if (variant === "select") { const s = on ? SELECT.on : SELECT.off; return { background: s.bg, color: s.text, border: "1px solid " + s.border }; }
  const b = BUTTONS[variant]; if (!b) return null;   // keep (documented exceptions) or unknown
  return { background: b[0], color: b[1], border: b[2] };
}
export const VARIANTS = ["ai", "primary", "close", "edit", "secondary", "cancel", "danger", "danger-soft", "view-open", "view-log", "view-progress", "select", "outline", "tile", "soft", "keep"];
