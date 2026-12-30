// Z6 DESIGN SYSTEM (Architect 25 Dec 22:30 + JC 22:58 / 23:02): the ONE source of button colours. Every button in the
// app is a <Button variant="…"> (src/components/Button.jsx), which sets data-variant and takes its colours ONLY from here.
// docs/design/DESIGN_SYSTEM.md is the human-readable copy of this table; tests/z6-*.spec.js enforce it.
// Fixed in every theme unless marked THEMED (those read CSS variables set by themes.applyThemeVars, Classic-blue fallback).
import { GRAD_PRIMARY } from "./tokens.js";

export const ELECTRIC = GRAD_PRIMARY;                         // the electric-blue gradient (ai + primary)
export const GREYS = {                                       // A3: four fixed neutral greys (zinc scale), every theme
  close:     { bg: "#1e293b", text: "#ffffff", border: "#1e293b" },   // darkest: every Close / ✕ … (UI_CHANGES_v2 #20)
  edit:      { bg: "#64748b", text: "#ffffff", border: "#64748b" },   // dark: Edit, Update Eating Lists (UI_CHANGES_v2 #20: clearly lighter than Close)
  secondary: { bg: "#d4d4d8", text: "#27272a", border: "#a1a1aa" },   // mid: Update, Back, Edit Previous Entry
  cancel:    { bg: "#f8fafc", text: "#334155", border: "#cbd5e1" },   // light: Cancel (UI_CHANGES_v2 #20)
};
export const VIEW = {                                        // A5: three DIFFERENT blues, light fill + coloured border/text
  open:     { bg: "#eff6ff", text: "#1d4ed8", border: "#93c5fd" },    // Open (blue)
  log:      { bg: "#e0e7ff", text: "#4338ca", border: "#a5b4fc" },    // Log: Z9-13 (JC 27 Dec 20:42) the same style as the Progress button beside it
  progress: { bg: "#e0e7ff", text: "#4338ca", border: "#a5b4fc" },    // Progress, Full Breakdown (indigo-blue)
};
export const DANGER = {                                      // A6 (unchanged look) + Stop → pink
  solid: { bg: "#dc2626", text: "#ffffff", border: "#dc2626" },       // Delete, Clear Week
  soft:  { bg: "#fee2e2", text: "#b91c1c", border: "#fca5a5" },       // Remove, Del, Stop
};
export const OUTLINE = { bg: "transparent", text: "#475569", border: "#e2e8f0" };   // A7: Show Feedback (+ history)
export const RECHECK = { bg: "#f1f5f9", text: "#475569", border: "#e2e8f0" };       // A8: Re-rate all lists, Re-check… (kept)
export const ADD = { bg: "#1e3a5f", text: "#ffffff" };   // UI_CHANGES_v2 #6: every "+ Add …" / "Add" / "Add to …" = solid navy, white text, no gradient, every theme
export const LINK = { text: "var(--lc-link, #1d4ed8)" };   // UI_CHANGES_v2 #7: "more information" links: theme dark accent text, no border/background/shadow
export const TILE = { bg: "#ffffff", text: "#334155", border: "#e2e8f0" };          // JC 22:58: icon tiles (icon above label)
export const SELECT = {   // A4, THEMED. One rule in every theme (Architect 26 Dec 11:30, Q3/Q4): selected = solid dark accent + white text;
                          // unselected = white + accent border + dark-accent text. So a select never looks like a grey or electric-blue button.
  on:  { bg: "var(--lc-select-on, #1e3a8a)", text: "#ffffff", border: "var(--lc-select-on, #1e3a8a)" },
  off: { bg: "#ffffff", text: "var(--lc-select-on, #1e3a8a)", border: "var(--lc-select-off-border, #1d4ed8)" },
};
export const SHADOW = {                                      // A9: subtle, scaled to size (the chat bubble / Save = lg). UI_CHANGES_v2 #5 values
  sm: "0 1px 2px rgba(15,23,42,.10)",
  md: "0 1px 2px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.10)",
  lg: "0 4px 14px rgba(30,58,95,0.4)",
};

/** Colour set for a variant name (+ "on" for select). `keep` = a documented exception: the caller's own style is used. */
export function variantColours(variant, on) {
  switch (variant) {
    case "ai": case "primary": return { background: ELECTRIC, color: "#ffffff", border: "none" };
    case "add": return { background: ADD.bg, color: ADD.text, border: "none" };
    case "link": return { background: "transparent", color: LINK.text, border: "1px solid transparent" };   // transparent border: the box keeps its size
    case "close": case "edit": case "secondary": case "cancel": { const g = GREYS[variant]; return { background: g.bg, color: g.text, border: "1px solid " + g.border }; }
    case "open": case "log": case "progress": { const v = VIEW[variant]; return { background: v.bg, color: v.text, border: "1px solid " + v.border }; }
    case "danger": return { background: DANGER.solid.bg, color: DANGER.solid.text, border: "1px solid " + DANGER.solid.border };
    case "danger-soft": return { background: DANGER.soft.bg, color: DANGER.soft.text, border: "1px solid " + DANGER.soft.border };
    case "outline": return { background: OUTLINE.bg, color: OUTLINE.text, border: "1px solid " + OUTLINE.border };
    case "recheck": return { background: RECHECK.bg, color: RECHECK.text, border: "1px solid " + RECHECK.border };
    case "tile": return { background: TILE.bg, color: TILE.text, border: "1px solid " + TILE.border };
    case "select": { const s = on ? SELECT.on : SELECT.off; return { background: s.bg, color: s.text, border: "1px solid " + s.border }; }
    default: return null;   // keep (documented exceptions) or unknown
  }
}
export const VARIANTS = ["ai", "primary", "add", "link", "close", "edit", "secondary", "cancel", "select", "open", "log", "progress", "danger", "danger-soft", "outline", "recheck", "tile", "keep"];
