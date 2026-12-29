import { GRAD_PRIMARY, LOG, OPEN, PROGRESS } from "./tokens.js";
// v2.20.0: the one field border/radius (also --field-border in index.html)
export const FIELD_BORDER = "1px solid #cbd5e1";
export const FIELD_RADIUS = 8;
export const inputStyle = { width: "100%", padding: "10px 12px", border: FIELD_BORDER, borderRadius: FIELD_RADIUS, fontSize: 13, boxSizing: "border-box", background: "#fff" };

export const labelStyle = { fontSize: 11, fontWeight: 600, color: "#475569", marginBottom: 4, display: "block" };

export const btnP = (on = true) => ({ width: "100%", padding: 12, background: on ? GRAD_PRIMARY : "#e2e8f0", color: on ? "#fff" : "#475569", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: on ? "pointer" : "default", letterSpacing: 0.3 });

export const btnS = { padding: "8px 16px", background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 12, color: "#475569", cursor: "pointer" };

// ═══════════════════════════════════════════════════
// STANDARD BUTTON STYLES (app version: see constants/version.js)
// ═══════════════════════════════════════════════════
// Actions (deep blue gradient, white text)
export const btnAction = { padding: "4px 10px", background: GRAD_PRIMARY, color: "#fff", border: "none", borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 };

export const btnActionLg = { padding: "8px 16px", background: GRAD_PRIMARY, color: "#fff", border: "none", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 };

// Edits on existing content
export const btnEdit = { padding: "4px 10px", background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 10, color: "#475569", cursor: "pointer", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 3 };

// v2.13.3 shared OUTLINED buttons (JC): one shape for Open, 📷 Snap, 👁 Progress and 📋 Log — same border weight,
// radius, padding and text weight; each in its own colour family (outline + text). An open panel's button stays filled.
var outline = function(text, border, bg) { return { padding: "4px 10px", background: bg, border: "1px solid " + border, borderRadius: 6, fontSize: 10, color: text, cursor: "pointer", fontWeight: 600, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 3, flexShrink: 0, whiteSpace: "nowrap", boxSizing: "border-box" }; };
export const btnOpen = outline(OPEN.text, OPEN.border, OPEN.bg);          // blue
export const btnSnap = btnOpen;                                              // 📷 Snap = exactly the Open style
export const btnProgress = outline(PROGRESS.text, PROGRESS.border, PROGRESS.bg);      // violet
export const btnLog = outline(LOG.text, LOG.border, LOG.bg);           // green
export const btnFilledOn = Object.assign({}, btnOpen, { background: "#1e3a5f", border: "1px solid var(--lc-outline, #1e3a5f)", color: "#fff" });   // open state ("✕ Progress")
export const btnPortion = { padding: "4px 10px", background: "var(--lc-banner-bg, #eff6ff)", border: "1px solid var(--lc-banner-border, #bfdbfe)", borderRadius: 6, fontSize: 10, color: "var(--lc-link, #1d4ed8)", cursor: "pointer", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 3 };

export const btnStop = { padding: "4px 10px", background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: 6, fontSize: 10, color: "#b91c1c", cursor: "pointer", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 3 };

export const btnDelete = { padding: "4px 10px", background: "#fee2e2", color: "#b91c1c", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3 };

// Muted (grey, inside content cards — matches Activities Log/Progress style)
export const btnMuted = { padding: "4px 8px", background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 10, cursor: "pointer", fontWeight: 600, color: "#475569", display: "inline-flex", alignItems: "center", gap: 2 };

/* v2.153.0 (Z2, Architect 22 Dec 13:20): every "+ Add …" button — a stronger shade of the person's colour than the light panel,
   with dark text in the same hue (navy for blue). The colours come from CSS variables App sets from the theme; defaults = blue. */
export const btnAdd = Object.assign({}, btnMuted, { background: "var(--lc-add-bg, #bfdbfe)", border: "1px solid var(--lc-add-border, #60a5fa)", color: "var(--lc-add-text, #1e3a5f)" });

// Close/Clear
// Z9-22 (JC 27 Dec 20:42): every icon-only close ✕ / × is one size; its colours (#1e293b) come from the close variant.
export const btnCloseX = { width: 24, height: 24, margin: "-3px 0", padding: 0, borderRadius: 6, fontSize: 14, fontWeight: 600, lineHeight: 1, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxSizing: "border-box" };
export const btnClose = { padding: "4px 10px", background: GRAD_PRIMARY, color: "#fff", border: "none", borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3 };

export const btnClear = { padding: "4px 10px", background: "#dc2626", color: "#fff", border: "none", borderRadius: 6, fontSize: 10, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3 };

/* v2.36.0 (Architect, 23 Nov): the v2.30.1 extra 2 px margins are removed (sizes as beta v2.20.2). The small buttons meet
   WCAG 2.2 AA 2.5.8 through its spacing rule: no 24 px circle round one target touches another (tests/v2360.spec.js). */
