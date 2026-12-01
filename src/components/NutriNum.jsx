import React from "react";
import { LEVEL, levelFor } from "../lib/fsa.js";

// v2.68.0 (C1): a nutrient number coloured by the FSA level (the text only; WCAG AA), with the level in words for
// screen readers and on hover/long-press. kcal is never coloured.
var sr = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" };
export default function NutriNum(props) {
  var lv = levelFor(props.k, props.info, props.drink), L = lv && LEVEL[lv];
  return (<b data-testid={"nut-" + props.k} data-level={lv || ""} title={L ? L.word : undefined} style={L ? { color: L.color, fontWeight: props.plain ? "inherit" : undefined } : (props.plain ? { fontWeight: "inherit" } : undefined)}>
    {props.children}{L && <span style={sr}> ({L.word})</span>}
  </b>);
}
