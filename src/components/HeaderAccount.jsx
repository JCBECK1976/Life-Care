import React from "react";
import Button from "./Button.jsx";
import { APP_ENV } from "../constants/version.js";
import { auth } from "../lib/firebase.js";
import { lookingAround } from "../lib/lookAround.js";
import EnvBadge from "./EnvBadge.jsx";
import { firstName } from "../lib/firstName.js";

// v2.75.0 (Architect 1 Dec 09:05, header change APPROVED; JC 30 Nov): the spot under the cog.
//   Signed out (Look around): "Sign in / Sign up".
//   Signed in on prod: the account's first name in the pill spot. On beta/build: the BETA/BUILD pill stays, with the
//   first name next to it (it wraps below when the row is tight). No name on the account → nothing extra.
export default function HeaderAccount() {
  if (lookingAround()) return (<Button variant="primary" type="button" data-testid="header-signin" onClick={function() { window.dispatchEvent(new CustomEvent("lc-lookaround-signin")); }}
    style={{ minHeight: 24, padding: "2px 8px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.5)", background: "#fff", color: "#0f172a", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Sign in / Sign up</Button>);
  var name = firstName(auth.currentUser), pill = APP_ENV === "build" || APP_ENV === "beta";
  if (!name) return <EnvBadge />;
  return (<span style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: 4, maxWidth: 150 }}>
    {pill && <EnvBadge />}
    <span data-testid="header-name" title="Signed in" style={{ display: "inline-block", padding: "2px 8px", borderRadius: 6, background: "rgba(255,255,255,0.14)", color: "#fff", fontSize: 11, fontWeight: 700, maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "middle" }}>{name}</span>
  </span>);
}
