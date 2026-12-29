// Night run 2, item 4 (Architect 24 Dec 15:05): ONE place for the app's fixed colours, so a theme can change them later
// (Z4). v2.156.0 (Z4b, Architect 24 Dec 22:30): theme variables; the fallback is today's value, so Classic blue (no
// variables set) is pixel-identical. Status colours, Progress violet, Log green and the red destructive buttons stay fixed.
// (Z4). Values are exactly the old literals: no visual change (every baseline pixel-identical).
export const GRAD_PRIMARY = "linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)";   // fixed in every theme (JC, Architect 25 Dec 10:20): gradient buttons + chat bubble   // primary buttons, header, chat bubble
export const NAVY = "var(--lc-outline, #1e3a5f)";
export const OPEN = { text: "var(--lc-open-text, #2563eb)", border: "var(--lc-open-border, #93c5fd)", bg: "var(--lc-open-bg, #eff6ff)" };          // Open / 📷 Snap
export const PROGRESS = { text: "#6d28d9", border: "#c4b5fd", bg: "#f5f3ff" };      // 👁 Progress (violet, by action type)
export const LOG = { text: "#15803d", border: "#86efac", bg: "#f0fdf4" };           // 📋 Log (green, by action type)
export const LINK = "var(--lc-link, #1d4ed8)";
