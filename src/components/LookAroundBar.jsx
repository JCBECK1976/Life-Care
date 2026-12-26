import React from "react";
import Button from "./Button.jsx";
import { SIGN_UP_MSG } from "../lib/lookAround.js";

// v2.74.0 (D): the Look around bar — always visible: what this is, and Sign in / Sign up. A blocked write or AI call
// shows "Sign up to use this" here for a few seconds.
export default function LookAroundBar(props) {
  var _m = React.useState(false), shout = _m[0], setShout = _m[1];
  React.useEffect(function() {
    var t = null, on = function() { setShout(true); clearTimeout(t); t = setTimeout(function() { setShout(false); }, 3000); };
    window.addEventListener("lc-lookaround-blocked", on);
    return function() { window.removeEventListener("lc-lookaround-blocked", on); clearTimeout(t); };
  }, [setShout]);
  return (<div data-testid="look-around-bar" role="region" aria-label="Look around" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 130, background: "#1e3a5f", color: "#fff", padding: "8px 12px", display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
    <span style={{ flex: 1 }} role="status" data-testid="look-around-msg">{shout ? <b>🔒 {SIGN_UP_MSG}</b> : <>👀 Looking around a demo (read-only)</>}</span>
    <Button variant="primary" type="button" data-testid="look-around-signin" onClick={props.onSignIn} style={{ minHeight: 36, padding: "6px 12px", borderRadius: 8, border: "none", background: "#fff", color: "var(--lc-heading, #1e3a5f)", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Sign in / Sign up</Button>
  </div>);
}
