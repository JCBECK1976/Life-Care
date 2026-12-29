// v2.17.0 P6: accents darkened so text in the accent colour passes WCAG 4.5:1 on the theme's light background
// v2.156.0 (Z4): pale backgrounds lightened (and Amber's accent a touch darker) so the RAG colours and accent text pass
// WCAG AA 4.5:1 on every theme — report: node scripts/theme-contrast.mjs
export const COLOUR_THEMES = {
  blue: { accent: "#1d4ed8", light: "#dbeafe", label: "Classic blue" },   // v2.156.0 (Z4/Z4b): the old default, kept by name and pixel-identical to today (Architect 24 Dec 22:30), incl. its pale background
  purple: { accent: "#6d28d9", light: "#f7f5ff", label: "Purple" },
  green: { accent: "#047857", light: "#dafbea", label: "Green", darkL: 23 },   // darkL: lightness of the dark accent text (default 25)
  teal: { accent: "#0e7490", light: "#d2fafe", label: "Teal" },
  rose: { accent: "#be123c", light: "#fff0f1", label: "Rose" },
  amber: { accent: "#a64b07", light: "#fef3c7", label: "Amber" },
  indigo: { accent: "#4338ca", light: "#f0f3ff", label: "Indigo" },
  slate: { accent: "#334155", light: "#f1f5f9", label: "Slate" }
};

// v2.156.0 (Z4): the theme for anyone who hasn't picked one.
export const DEFAULT_THEME = "slate";

// v2.156.0 (Z4b, Architect 24 Dec 22:30): the theme also drives the formerly fixed links, Open/outline style, info
// banners, navy headings, selected states and focus ring. 25 Dec 10:20 (JC): the gradient buttons, solid primary buttons, chat
// bubble and header stay fixed in every theme through CSS variables. Classic blue sets NONE, so every
// variable falls back to today's value (pixel-identical). Slate has its own dark-slate set; the others derive from
// their accent. Status colours, Progress violet, Log green and red destructive buttons are never themed.
import { accentVariant } from "../lib/colour.js";
export const THEME_VAR_NAMES = ["--lc-outline", "--lc-link", "--lc-open-text", "--lc-open-border", "--lc-open-bg",
  "--lc-banner-bg", "--lc-banner-border", "--lc-banner-text", "--lc-banner-text2", "--lc-heading", "--lc-focus",
  "--lc-select-on", "--lc-select-off-border",
  "--lc-note-bg", "--lc-note-text", "--lc-light", "--lc-light-border", "--lc-pill-bg", "--lc-l2-bg", "--lc-l2-border"];   // Z9.1-2: the L2 theme container has its own pair, so Slate can differ from the form grey   // UI_CHANGES_v2 #1: the theme palette box (My Journal)   // Z6 B5: exercise note pills = a darker tint of the theme background   // Z6 A4: option pickers (on = dark accent; off = white with an accent border)
const SLATE_VARS = {
  "--lc-outline": "#334155",
  "--lc-link": "#334155", "--lc-open-text": "#334155", "--lc-open-border": "#94a3b8", "--lc-open-bg": "#f8fafc",
  "--lc-banner-bg": "#f1f5f9", "--lc-banner-border": "#cbd5e1", "--lc-banner-text": "#334155", "--lc-banner-text2": "#1e293b",
  "--lc-heading": "#1e293b", "--lc-focus": "#475569",
  "--lc-select-on": "#1e293b", "--lc-select-off-border": "#334155",
  "--lc-note-bg": "#d9dfe8", "--lc-note-text": "#1e293b", "--lc-light": "#f1f5f9", "--lc-light-border": "#b9c5d5", "--lc-pill-bg": "#f2f4f7", "--lc-l2-bg": "#e2e8f0", "--lc-l2-border": "#cbd5e1",   /* Z9.1-2 (JC 27 Dec 23:46): Slate L2 ≠ form #f1f5f9 */
};
/** The CSS variables for a theme key ({} for Classic blue = today's colours). */
export function themeVars(key) {
  if (!key || key === "blue" || !COLOUR_THEMES[key]) return {};
  if (key === "slate") return Object.assign({}, SLATE_VARS);
  const t = COLOUR_THEMES[key], a = t.accent, dark = accentVariant(a, t.darkL || 25);
  return {
    "--lc-outline": accentVariant(a, 22),
    "--lc-link": dark, "--lc-open-text": dark, "--lc-open-border": accentVariant(a, 78), "--lc-open-bg": accentVariant(a, 97),
    "--lc-banner-bg": accentVariant(a, 96), "--lc-banner-border": accentVariant(a, 85), "--lc-banner-text": dark, "--lc-banner-text2": accentVariant(a, 20),
    "--lc-heading": accentVariant(a, 18), "--lc-focus": a,
    "--lc-select-on": accentVariant(a, 26), "--lc-select-off-border": a,
    "--lc-note-bg": accentVariant(a, 88), "--lc-note-text": dark, "--lc-light": t.light, "--lc-light-border": accentVariant(a, 78), "--lc-pill-bg": accentVariant(a, 96), "--lc-l2-bg": t.light, "--lc-l2-border": accentVariant(a, 78),
  };
}
/** Puts a theme's variables on the page root (so dialogs and overlays get them too). Safe to call on every render. */
export function applyThemeVars(key) {
  if (typeof document === "undefined") return;
  const root = document.documentElement, vars = themeVars(key), k = key && COLOUR_THEMES[key] ? key : "blue";
  if (root.getAttribute("data-lc-theme") === k) return;
  THEME_VAR_NAMES.forEach(function(n) { if (vars[n]) root.style.setProperty(n, vars[n]); else root.style.removeProperty(n); });
  root.setAttribute("data-lc-theme", k);
  if (!document.getElementById("lc-theme-css")) {   // Slate links are underlined (they are slate text, not a distinct hue)
    const st = document.createElement("style"); st.id = "lc-theme-css";
    st.textContent = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea, select { box-shadow: 0 1px 2px rgba(15,23,42,.05); }';   // UI_CHANGES_v2 #10
    document.head.appendChild(st);
  }
}
