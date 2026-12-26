// Z7 (UI_BASELINE N1): Panels and theme boxes always sit inside a white Section (L1). A shared block that appears both
// inside a page's Section and directly on the page background wraps itself in its own Section only when it has none.
import React from "react";
import { layer } from "../constants/ui.js";
export default function EnsureSection(props) {
  var ref = React.useRef(null), [own, setOwn] = React.useState(false);
  React.useLayoutEffect(function() { var el = ref.current; setOwn(!!el && !(el.parentElement && el.parentElement.closest('[data-layer="section"]'))); }, []);
  return <div ref={ref} data-testid={props.testid} {...(own ? { "data-layer": "section" } : {})} style={own ? layer("section", Object.assign({ padding: 10 }, props.style)) : props.style}>{props.children}</div>;
}
