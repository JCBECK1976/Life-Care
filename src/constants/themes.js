// v2.17.0 P6: accents darkened so text in the accent colour passes WCAG 4.5:1 on the theme's light background
// v2.156.0 (Z4): pale backgrounds lightened (and Amber's accent a touch darker) so the RAG colours and accent text pass
// WCAG AA 4.5:1 on every theme — report: node scripts/theme-contrast.mjs
export const COLOUR_THEMES = {
  blue: { accent: "#1d4ed8", light: "#ebf4fe", label: "Classic blue" },   // v2.156.0 (Z4): the old default, kept by name
  purple: { accent: "#6d28d9", light: "#f7f5ff", label: "Purple" },
  green: { accent: "#047857", light: "#dafbea", label: "Green", darkL: 23 },   // darkL: lightness of the dark accent text (default 25)
  teal: { accent: "#0e7490", light: "#d2fafe", label: "Teal" },
  rose: { accent: "#be123c", light: "#fff0f1", label: "Rose" },
  amber: { accent: "#a64b07", light: "#fef3c7", label: "Amber" },
  indigo: { accent: "#4338ca", light: "#f0f3ff", label: "Indigo" },
  slate: { accent: "#475569", light: "#f1f5f9", label: "Slate" }
};

// v2.156.0 (Z4): the theme for anyone who hasn't picked one.
export const DEFAULT_THEME = "slate";
