// Z6 B (Architect 25 Dec 22:30, JC Q2 yes): the ONE form shell, every theme: a very light grey card with white fields,
// rounded corners, lifted with a shadow (like the floating Save / chat bubble). It replaces the thick blue outline.
// Use <FormCard> for new forms; formCard(layout) gives the same style to an existing panel <div> (with data-formcard).
import React from "react";
export var FORM_CARD = { background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, boxShadow: "0 2px 4px rgba(15,23,42,.06), 0 8px 20px rgba(15,23,42,.08)" };   // UI_CHANGES_v2 #8
/** The FormCard style; `layout` may add margins/padding only (colours, border and shadow are fixed). */
export function formCard(layout) {
  var out = Object.assign({}, FORM_CARD);
  Object.keys(layout || {}).forEach(function(k) { if (["background", "border", "boxShadow", "borderColor"].indexOf(k) < 0) out[k] = layout[k]; });
  return out;
}
export default function FormCard(props) {
  var rest = Object.assign({}, props); delete rest.style; delete rest.children;
  return <div data-formcard="true" {...rest} style={formCard(props.style)}>{props.children}</div>;
}

// Z6 review (Architect 26 Dec 11:30, items 7 + 13/B3): the My Profile info style, for every info box and info message.
// Red/pink is only for errors and destructive actions.
export const INFO_BOX = { background: "var(--lc-note-bg, #c9d6f8)",   /* UI_CHANGES_v2 #9 */ border: "1px solid var(--lc-banner-border, #bfdbfe)", color: "var(--lc-banner-text2, #1e3a8a)", borderRadius: 8, padding: 10 };
