import React from "react";

// v2.76.0 (Architect 1 Dec 12:10, E1): a small key under a food result (and the E2 tables) giving the full name of every
// abbreviation shown there — only the ones actually shown. Muted text, AA contrast (#475569 on white/pale green).
export var NUTRI_ABBR = { kcal: "calories", prot: "protein", "s/fat": "saturated fat", carbs: "carbohydrate", fib: "fibre", "Add.": "additives" };
export function keyItems(shown) {
  var seen = {}; return (shown || []).filter(function(a) { if (!NUTRI_ABBR[a] || seen[a]) return false; seen[a] = 1; return true; });
}
export default function NutriKey(props) {
  var items = keyItems(props.shown);
  if (!items.length) return null;
  return (<div data-testid="nutri-key" style={{ fontSize: 10, color: "#475569", lineHeight: 1.4, marginTop: props.marginTop === undefined ? 4 : props.marginTop }}>
    {items.map(function(a, i) { return <span key={a}>{i ? " · " : ""}<b style={{ fontWeight: 700 }}>{a}</b> = {NUTRI_ABBR[a]}</span>; })}
  </div>);
}
