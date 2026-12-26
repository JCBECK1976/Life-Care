// Z7 (UI_BASELINE §1 L2, supersedes Z6 FormCard): the grey Panel. Every form and every expanded panel is one:
// #f1f5f9, radius 14, 1px #e2e8f0, shadow-lift. Use <FormCard>, or formCard(layout) on an existing <div> together with
// data-formcard (the audit reads it as data-layer="panel").
import React from "react";
import { PANEL, INFO as INFO_STYLE, layer } from "../constants/ui.js";
export var FORM_CARD = Object.assign({ padding: 14 }, PANEL);
/** The Panel style; `layout` may add margins/padding only (colours, border, radius and shadow are fixed). */
export function formCard(layout) { return Object.assign({ padding: 14 }, layer("panel", layout)); }
export default function FormCard(props) {
  var rest = Object.assign({}, props); delete rest.style; delete rest.children;
  return <div data-formcard="true" data-layer="panel" {...rest} style={formCard(props.style)}>{props.children}</div>;
}
// I1 info box (the My Profile style): theme tint at accent L93, 1px accent L80, radius 10, #334155 13px, no shadow.
export const INFO_BOX = Object.assign({ padding: 10 }, INFO_STYLE);
