import React from "react";
import { loadChoices, saveChoices, choiceOff } from "../lib/consent.js";
import { OPTINS, accountConsent, consentApplies, saveAccountConsent } from "../lib/accountConsent.js";
import { askYesNo } from "./YesNo.jsx";
import { auditLog } from "../lib/audit.js";

// v2.119.0 (G4, Architect 10 Dec 21:55): Settings → Privacy & your data → "AI and photo checks". Two switches, for every
// account: an individual account changes its account consent (the same record as onboarding and My privacy choices);
// the shared household account changes this person's own switches (lib/consent.js, consent_choices:<person>).
// Off takes effect at once. On again asks with the onboarding wording (UK GDPR Art 7(3): as easy to withdraw as to give).
var ROWS = [
  { k: "ai", label: "Companion AI feedback", line: "What you enter and ask is sent to the AI service for feedback, ratings and answers. Off: the app still works as manual tracking." },
  { k: "photos", label: "Photo checks: food, barcodes, menus, scales, body, health items, feedback screenshots", line: "Photos you take or upload are sent for AI analysis. Photos are analysed, then deleted. Never stored. Needs Companion AI feedback." },
];
var hintOf = function(k) { var o = OPTINS.find(function(x) { return x.k === k; }); return o ? o.hint : ""; };
var askOf = { ai: "Turn on AI processing (the Companion)?", photos: "Turn on photo analysis?" };

export default function AiPhotoChoices(props) {
  var who = props.person, acct = consentApplies();
  var ref = React.useRef(null);
  var [own, setOwn] = React.useState(null);   // the household person's switches (null = never changed = both on)
  var [, setTick] = React.useState(0);
  var [msg, setMsg] = React.useState("");
  var [local, setLocal] = React.useState(null);   // shown straight away while saving
  React.useEffect(function() { var live = true; if (!acct) loadChoices(who).then(function(c) { if (live) setOwn(c); }); return function() { live = false; }; }, [who, acct]);
  React.useEffect(function() {   // a "Privacy choices" link from a blocked feature lands here when there is no My privacy choices card
    var on = function() { if (document.querySelector('[data-testid="account-consent"]')) return; setTimeout(function() { if (ref.current && ref.current.scrollIntoView) ref.current.scrollIntoView({ block: "start" }); }, 50); };
    window.addEventListener("lc-open-privacy", on);
    var re = function() { setTick(function(t) { return t + 1; }); };
    window.addEventListener("lc-consent-changed", re);
    return function() { window.removeEventListener("lc-open-privacy", on); window.removeEventListener("lc-consent-changed", re); };
  }, []);
  var c = acct ? (accountConsent() || {}) : null;
  var isOn = function(k) { if (local) return local[k]; return acct ? c[k] === true : !choiceOff(own, k); };
  var set = async function(k, v) {
    if (v && !(await askYesNo(askOf[k], hintOf(k)))) return;
    var n = { ai: isOn("ai"), photos: isOn("photos") }; n[k] = v; if (k === "ai" && !v) n.photos = false;
    setLocal(n);
    if (!acct && window._lcChoicesFor === who) { window._lcChoices = { ai: n.ai, photos: n.photos }; window.dispatchEvent(new CustomEvent("lc-consent-changed")); }   // off takes effect at once, before the save returns
    if (acct) {
      var a = { ai: c.ai, photos: c.photos, health: c.health, bodyBalance: c.bodyBalance, symptoms: c.symptoms }; a.ai = n.ai; a.photos = n.photos;
      if (!a.ai || !a.photos) a.bodyBalance = false;
      await saveAccountConsent(a);
    } else {
      var saved = await saveChoices(who, n); setOwn(saved);
      if (window._lcChoicesFor === who) window._lcChoices = saved;
      window.dispatchEvent(new CustomEvent("lc-consent-changed"));
      auditLog("consent", who, k + (v ? " on" : " off"));
    }
    setLocal(null);
    setMsg(v ? "✓ Turned on." : "Turned off. The features that need it are off now; nothing you've recorded is deleted.");
  };
  return (<div ref={ref} data-testid="ai-photo-choices" style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid #f1f5f9" }}>
    <div style={{ fontSize: 11, fontWeight: 700, color: "#0f172a", marginBottom: 2 }}>AI and photo checks</div>
    {ROWS.map(function(o) { var dis = o.k === "photos" && !isOn("ai"); return (<label key={o.k} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "6px 0", fontSize: 12, minHeight: 44, opacity: dis ? 0.55 : 1 }}>
      <input type="checkbox" data-testid={"choice-now-" + o.k} disabled={dis} checked={isOn(o.k)} onChange={function(e) { set(o.k, e.target.checked); }} style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0 }} />
      <span><b>{o.label}</b><br /><span style={{ color: "#475569", fontSize: 11 }}>{o.line}</span></span></label>); })}
    {msg && <div role="status" aria-live="polite" data-testid="choice-now-msg" style={{ fontSize: 11, marginTop: 4, color: "#0f172a" }}>{msg}</div>}
  </div>);
}
