import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import React from "react";
import ReactDOM from "react-dom/client";

// v2.116.0 (F4, JC / Architect 10 Dec 13:10): a clear in-app Yes / No question instead of the browser's OK / Cancel box.
// askYesNo(question, detail) → Promise<boolean>. Yes = true, No (or Escape) = false.
export var SAVE_FOR_NEXT_TIME = "Save this to your list so you can pick it next time?";
function YesNo(props) {
  var yes = React.useRef(null);
  React.useEffect(function() {
    if (yes.current) yes.current.focus();
    var k = function(e) { if (e.key === "Escape") props.done(false); };
    document.addEventListener("keydown", k); return function() { document.removeEventListener("keydown", k); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  var b = { flex: 1, minHeight: 44, padding: "8px 12px", borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: "pointer" };
  return (<div data-testid="yesno" role="alertdialog" aria-modal="true" aria-labelledby="yesno-q" style={{ position: "fixed", inset: 0, zIndex: 3000, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div style={{ background: "#fff", borderRadius: 12, padding: 16, width: "100%", maxWidth: 360, boxSizing: "border-box" }}>
      <div id="yesno-q" data-testid="yesno-q" style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", lineHeight: 1.4 }}>{props.question}</div>
      {props.detail && <div data-testid="yesno-detail" style={{ fontSize: 13, color: "#475569", marginTop: 6 }}>{props.detail}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <Button variant="primary" type="button" ref={yes} data-testid="yesno-yes" onClick={function() { props.done(true); }} style={Object.assign({}, b, { background: GRAD_PRIMARY, color: "#fff", border: "none" })}>Yes</Button>
        <Button variant="cancel" type="button" data-testid="yesno-no" onClick={function() { props.done(false); }} style={Object.assign({}, b, { background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1" })}>No</Button>
      </div>
    </div>
  </div>);
}
export function askYesNo(question, detail) {
  return new Promise(function(resolve) {
    var host = document.createElement("div"); document.body.appendChild(host);
    var root = ReactDOM.createRoot(host);
    var done = function(v) { root.unmount(); host.remove(); resolve(v); };
    root.render(<YesNo question={question} detail={detail} done={done} />);
  });
}
