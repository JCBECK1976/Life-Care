// Z6 (Architect 25 Dec 22:30): the ONE button. `variant` decides the colours (src/constants/variants.js); a passed
// `style` may set size and layout only: its colour keys are removed, so a screen can't drift. data-variant is set on
// every button for the enforcement tests. variant="keep" is for the documented exceptions only (tab bars, person
// switch, Session Quality toggles, header Help): their own style is used unchanged, and `keep` names the exception.
import React from "react";
import { variantColours, SHADOW } from "../constants/variants.js";

var COLOUR_KEYS = ["background", "backgroundColor", "backgroundImage", "color", "border", "borderColor", "borderTop", "borderBottom", "borderLeft", "borderRight", "borderWidth", "borderStyle", "boxShadow", "outline"];
function layoutOnly(style) {
  var out = {}; if (!style) return out;
  Object.keys(style).forEach(function(k) { if (COLOUR_KEYS.indexOf(k) < 0) out[k] = style[k]; });
  return out;
}
/** Shadow scaled to the button's size (A9): small buttons barely, full-width ones more. */
function shadowFor(style, variant) {
  if (variant === "link") return "none";
  if (variant === "tile") return SHADOW.sm;   // Z9-14: every icon tile (Snap / Upload labels and Log buttons) has the same shadow   // UI_CHANGES_v2 #5: every button has a shadow; #7: links have none
  var fs = parseFloat((style && style.fontSize) || 12), wide = style && (style.width === "100%" || style.flex);
  if (fs <= 10.5 && !wide) return SHADOW.sm;
  return SHADOW.md;
}

export default function Button(props) {
  var variant = props.variant, on = props.on, keep = props.keep, style = props.style;
  var rest = Object.assign({}, props); delete rest.variant; delete rest.on; delete rest.keep; delete rest.style;
  var colours = variantColours(variant, on);
  var final = colours ? Object.assign(layoutOnly(style), colours, { boxShadow: shadowFor(style, variant) }) : (style || {});
  if (colours && final.cursor === undefined) final.cursor = rest.disabled ? "default" : "pointer";
  var data = { "data-variant": variant || "missing" };
  if (variant === "select") data["data-on"] = on ? "true" : "false";
  if (variant === "keep") data["data-keep"] = keep || "unnamed";
  return <button {...rest} {...data} style={final}>{props.children}</button>;   // type stays as the caller set it (forms rely on the default)
}
