// Z7 UI BASELINE (docs/design/UI_BASELINE.md v1.0): layers, shadows, fields and message boxes. Values exactly as the
// document; tests/ui-audit.js checks the rendered screens against the document's own copy of these numbers.
export const SHADOWS = {   // §2
  card:  "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)",    // L4 content cards, charts, tiles
  lift:  "0 2px 4px rgba(15,23,42,.06), 0 8px 20px rgba(15,23,42,.08)",   // L2 panels and forms, floating Save, chat bubble
  btn:   "0 1px 2px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.10)",    // buttons >= 36px high
  btnSm: "0 1px 2px rgba(15,23,42,.10)",                                   // buttons < 36px high, chips
  field: "0 1px 3px rgba(15,23,42,.07)",                                   // every white input, textarea, select
};
export const PAGE_BG = "#f8fafc";                                                                              // L0
export const SECTION = { background: "#ffffff", borderRadius: 16, border: "1px solid #e2e8f0", boxShadow: "none" };      // L1
export const PANEL = { background: "#f1f5f9", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: SHADOWS.lift }; // L2
export const THEME_BOX = { background: "var(--lc-note-bg, #c9d6f8)", borderRadius: 12, border: "none", boxShadow: "none" }; // L3 (themed)
export const CARD = { background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", boxShadow: SHADOWS.card };   // L4
export const LAYERS = { section: SECTION, panel: PANEL, theme: THEME_BOX, card: CARD };
// §4 message boxes (I1 is themed: accent at lightness 93, border at 80)
export const INFO = { background: "var(--lc-info-bg, #e0e7fb)", border: "1px solid var(--lc-info-border, #a5baf3)", borderRadius: 10, color: "#334155", fontSize: 13, boxShadow: "none" };
export const COMPANION = Object.assign({}, INFO, { borderLeft: "3px solid var(--lc-accent, #1d4ed8)" });          // I3
export const EDITING = Object.assign({}, INFO, { fontWeight: 700 });                                                // I4
export const NOTE = { background: "var(--lc-note-bg, #c9d6f8)", color: "var(--lc-note-text, #0f2970)", borderRadius: 8 }; // I5
export const ERROR = { background: "#fee2e2", color: "#991b1b", border: "1px solid #fecaca", borderRadius: 10 };     // I6
export const BOXES = { info: INFO, companion: COMPANION, editing: EDITING, dismiss: INFO, note: NOTE, error: ERROR };
export const FIELD = { background: "#ffffff", borderRadius: 10, border: "1px solid #cbd5e1", boxShadow: SHADOWS.field };  // F1
export const LABEL = { fontSize: 13, fontWeight: 600, color: "#334155" };                                           // F2
export const HEADINGS = { page: { fontSize: 22, fontWeight: 800 }, section: { fontSize: 18, fontWeight: 800 }, panel: { fontSize: 16, fontWeight: 700 }, group: { fontSize: 13, fontWeight: 700, color: "#475569" } }; // T2

/** Style for a layer (L1–L4), keeping only layout keys (margin, padding, display, …) from `layout`. */
var LOOK = ["background", "backgroundColor", "border", "borderColor", "borderRadius", "boxShadow", "borderTop", "borderBottom", "borderLeft", "borderRight"];
function keepLayout(base, layout) { var o = Object.assign({}, base); Object.keys(layout || {}).forEach(function(k) { if (LOOK.indexOf(k) < 0) o[k] = layout[k]; }); return o; }
export function layer(kind, layout) { return keepLayout(LAYERS[kind], layout); }
/** A Section that sits flush under a tab bar (day / section tabs): rounded at the bottom only, no top border. */
export function attachedSection(layout) { return Object.assign(keepLayout(SECTION, layout), { borderRadius: "0 0 16px 16px", borderTop: "none" }); }
export const TAB_BAR_RADIUS = "16px 16px 0 0";
var TEXT = ["color", "fontSize"];
/** Style for a message box (I1–I7): the box's own fill, border, radius, text colour and size; `layout` adds layout only. */
export function box(kind, layout) { var l = {}; Object.keys(layout || {}).forEach(function(k) { if (TEXT.indexOf(k) < 0) l[k] = layout[k]; }); return keepLayout(BOXES[kind], l); }
// T2 heading tiers (Z7.1): page title 22/800; section title 18/800; panel title 16/700; group label 13/700 #475569
export const TITLE = {
  page: { fontSize: 22, fontWeight: 800, color: "#0f172a" },
  section: { fontSize: 18, fontWeight: 800, color: "#0f172a" },
  panel: { fontSize: 16, fontWeight: 700, color: "#0f172a" },
  group: { fontSize: 13, fontWeight: 700, color: "#475569" },
};
