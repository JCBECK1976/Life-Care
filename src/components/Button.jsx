// Z7 (UI_BASELINE.md §5, supersedes Z6): the ONE button. `variant` decides the colours (src/constants/variants.js),
// `size` the height: md = 44px (primary actions in forms), sm = 32px (row actions). Without `size`, a full-width or
// 13px+ button is md, anything smaller sm. A passed `style` may set layout only: colour, border, radius and shadow keys
// are removed, so a screen can't drift. data-variant / data-size are set on every button for tests/ui-audit.js.
// variant="keep" is for the documented exceptions only (UI_BASELINE §5 "Excluded"): their own style is used unchanged.
import React from "react";
import { variantColours, SIZES, SHADOW, ALIASES } from "../constants/variants.js";
import { SHADOWS } from "../constants/ui.js";

var COLOUR_KEYS = ["background", "backgroundColor", "backgroundImage", "color", "border", "borderColor", "borderTop", "borderBottom", "borderLeft", "borderRight", "borderWidth", "borderStyle", "boxShadow", "outline", "borderRadius", "minHeight", "height"];
function layoutOnly(style) {
  var out = {}; if (!style) return out;
  Object.keys(style).forEach(function(k) { if (COLOUR_KEYS.indexOf(k) < 0) out[k] = style[k]; });
  return out;
}
/** md or sm (UI_BASELINE §5). */
export function sizeOf(size, style, variant) {
  if (size === "md" || size === "sm") return size;
  if (variant === "cancel") return "md";   // C5: Cancel shares the form's Save row, so it matches Save's 44 px
  if (style && parseFloat(style.minHeight) >= 40) return "md";   // a caller asking for a 44 px+ touch target is md
  var fs = parseFloat((style && style.fontSize) || 12), wide = style && (style.width === "100%" || style.flex === 1 || style.flex === "1");
  return wide || fs >= 13 ? "md" : "sm";
}

export default function Button(props) {
  var variant = ALIASES[props.variant] || props.variant, on = props.on, keep = props.keep, style = props.style;
  var rest = Object.assign({}, props); delete rest.variant; delete rest.on; delete rest.keep; delete rest.style; delete rest.size; delete rest.lift;
  var colours = variantColours(variant, on), data = { "data-variant": variant || "missing" }, final;
  if (!colours) final = style || {};
  else if (variant === "tile") final = Object.assign(layoutOnly(style), style && style.height ? { height: style.height } : null, style && style.minHeight ? { minHeight: style.minHeight } : null, colours, { borderRadius: 12, boxShadow: SHADOWS.card });   // a tile keeps its fixed tile size (PIC_TILE_H)   // §2: tiles = shadow-card
  else {
    var size = sizeOf(props.size, style, variant), sz = SIZES[size];
    data["data-size"] = size;
    final = Object.assign({ display: "inline-flex", alignItems: "center", justifyContent: "center" }, layoutOnly(style), colours,
      { minHeight: Math.max(sz.minHeight, (size === "md" && style && parseFloat(style.minHeight)) || 0), borderRadius: sz.borderRadius, boxShadow: props.lift ? SHADOWS.lift : size === "md" ? SHADOW.md : SHADOW.sm });   // lift: C12 floating Save   // md keeps a taller caller minHeight (56 px picker rows, agreed exception)
    if (size === "sm" && !(style && style.alignSelf)) final.alignSelf = "center";   // a 32 px button never stretches to a row's height
  }
  if (colours && final.cursor === undefined) final.cursor = rest.disabled ? "default" : "pointer";
  if (variant === "select") data["data-on"] = on ? "true" : "false";
  if (variant === "keep") data["data-keep"] = keep || "unnamed";
  return <button {...rest} {...data} style={final}>{props.children}</button>;   // type stays as the caller set it (forms rely on the default)
}
