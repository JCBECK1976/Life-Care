// Z6 B (Architect 25 Dec 22:30, JC Q2 yes): the ONE form shell, every theme: a very light grey card with white fields,
// rounded corners, lifted with a shadow (like the floating Save / chat bubble). It replaces the thick blue outline.
// Use <FormCard> for new forms; formCard(layout) gives the same style to an existing panel <div> (with data-formcard).
import React from "react";
export var FORM_CARD = { background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, boxShadow: "0 4px 14px rgba(15,23,42,0.12)" };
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
