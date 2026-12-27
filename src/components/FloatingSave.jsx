import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import { SHADOWS } from "../constants/ui.js";   // Z7.1 C12: floating Save = shadow-lift
import React from "react";
// v2.20.0 polish (JC): on long forms the Save button stays reachable. While the form's own action row (targetId) is off
// screen, a copy of its main button floats at the bottom, above the chat button and the phone's safe area.
export default function FloatingSave(props) {
  var [show, setShow] = React.useState(false);
  var id = props.targetId;
  React.useEffect(function() {
    var el = document.getElementById(id); if (!el || typeof IntersectionObserver === "undefined") return;
    var io = new IntersectionObserver(function(entries) { setShow(!entries[0].isIntersecting); }, { rootMargin: "0px 0px -72px 0px" });
    io.observe(el); return function() { io.disconnect(); };
  }, [id]);
  // Z6 review 8 (Architect 26 Dec 11:30): while the bar shows, the page gets extra room at the bottom equal to the bar's
  // height, so the last fields (My Notes, the person switch) can always be scrolled clear of it.
  React.useEffect(function() {
    var root = document.documentElement;
    if (show) root.style.setProperty("--lc-float-pad", "72px"); else root.style.removeProperty("--lc-float-pad");
    return function() { root.style.removeProperty("--lc-float-pad"); };
  }, [show]);
  if (!show) return null;
  return (<div data-testid="floating-save" style={{ position: "fixed", left: 12, right: 76, bottom: "calc(12px + env(safe-area-inset-bottom))", zIndex: 900, maxWidth: 420, margin: "0 auto", display: "flex" }}>
    <Button variant="primary" lift type="button" aria-label={props.label + " this log"} onClick={props.onClick} disabled={props.disabled} style={{ flex: 1, minHeight: 48, padding: "12px 16px", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700, color: "#fff", cursor: props.disabled ? "not-allowed" : "pointer", background: props.disabled ? "#94a3b8" : GRAD_PRIMARY, boxShadow: SHADOWS.lift }}>{props.label}</Button>
  </div>);
}
