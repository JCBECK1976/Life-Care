// Z9 (JC 27 Dec 20:42, docs/design/UI_CHANGES_v2.md "Z9 addendum"): THE container layers, defined once. Every container in
// the app is one of these, set with  <div data-layer="L3" style={layer("L3", { padding: 10, marginBottom: 8 })}>.
// layer() keeps the caller's layout (padding, margins, size, radius, overflow…) and sets the layer's look; the caller
// cannot override it. Shadow strengths are the agreed ones (UI_CHANGES_v2 changes 3 and 8). Nothing screen-by-screen.
//   L1 section card   white, rounded, card shadow
//   L2 theme container  theme tint (--lc-light) + theme border, rounded, card shadow
//   L3 content area   white, rounded, card shadow (stat tiles, charts, list rows, view cards, opened panels)
//   form              #f1f5f9, rounded, 1px #e2e8f0, white fields, form shadow (anything opened to enter or edit)
//   info              --lc-note-bg (the Help Me with What to Eat colour), no shadow
export const SHADOW_CARD = "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)";   // change 3
export const SHADOW_FORM = "0 2px 4px rgba(15,23,42,.06), 0 8px 20px rgba(15,23,42,.08)";  // change 8
export const L2_BG = "var(--lc-l2-bg, var(--lc-light, #dbeafe))", L2_BORDER = "var(--lc-l2-border, var(--lc-light-border, #9cb3f2))";
export const FORM_BG = "#f1f5f9", FORM_BORDER = "#e2e8f0";
export const INFO_BG = "var(--lc-note-bg, #c9d6f8)";
var LOOK = {
  L1: { background: "#fff", shadow: SHADOW_CARD },
  L2: { background: L2_BG, border: L2_BORDER, shadow: SHADOW_CARD },
  L3: { background: "#fff", shadow: SHADOW_CARD },
  form: { background: FORM_BG, border: FORM_BORDER, shadow: SHADOW_FORM },
  info: { background: INFO_BG, shadow: "none" },
};
export var LAYERS = Object.keys(LOOK);
var COLOUR_KEYS = ["background", "backgroundColor", "backgroundImage", "boxShadow"];
/** The style for a container on layer `name`; `style` gives its layout. A layer with its own border colour (L2, form)
 *  recolours the caller's border, or draws a 1px ring with the shadow (no change of size) where the caller has none. */
export function layer(name, style) {
  var L = LOOK[name]; if (!L) throw new Error("unknown layer " + name);
  var out = {}; Object.keys(style || {}).forEach(function(k) { if (COLOUR_KEYS.indexOf(k) < 0) out[k] = style[k]; });
  out.background = L.background;
  var shadow = L.shadow;
  if (L.border) {
    var sides = ["border", "borderTop", "borderRight", "borderBottom", "borderLeft"], had = false;
    sides.forEach(function(k) { var v = out[k]; if (typeof v === "string" && v !== "none" && !/^0(px)? /.test(v)) { out[k] = (v.match(/^\s*([\d.]+px)/) || [0, "1px"])[1] + " solid " + L.border; had = true; } });
    if (!had && out.border !== "none") shadow = "0 0 0 1px " + L.border + ", " + shadow;
  }
  out.boxShadow = shadow;
  if (out.borderRadius == null) out.borderRadius = 8;
  return out;
}
