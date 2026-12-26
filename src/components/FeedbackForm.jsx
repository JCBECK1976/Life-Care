import React from "react";
import Button from "./Button.jsx";
import { btnP, btnS } from "../constants/styles.js";
import { currentEmail, feedbackEntry, saveEntry } from "../lib/tracker.js";
import { SHOT_NOTE, describeShot, deviceInfo } from "../lib/feedbackInfo.js";
import { consentBlocks, NOTE } from "../lib/accountConsent.js";
import { formCard } from "./FormCard.jsx";
import { layer } from "../constants/ui.js";   // Z7   // Z6 review 9: every form panel = FormCard

// Moved verbatim from Dashboard in App.jsx. It receives the Dashboard values it uses
// (state, setters, handlers) as one `ctx` prop; state management is unchanged.
export default function FeedbackForm({ ctx }) {
  const {
    activeTab, section, feedbackOpen, feedbackSending, feedbackSent, feedbackText, feedbackType, setFeedbackOpen, setFeedbackSending,
    setFeedbackSent, setFeedbackText, setFeedbackType
  } = ctx;
  /* v2.118.0 (F6, JC / Architect 10 Dec 13:10): tracker only (the email option is gone). An optional screenshot is read by
     the AI once to write a description, then dropped (kept in memory only, never stored); the device details are recorded
     automatically. */
  var _d = React.useState(""); var doneMsg = _d[0]; var setDoneMsg = _d[1];
  var _f = React.useState(null); var shot = _f[0]; var setShot = _f[1];
  React.useEffect(function() { if (!feedbackOpen) setShot(null); }, [feedbackOpen, setShot]);

  return (<>
<div {...(feedbackOpen ? { "data-layer": "section" } : {})} style={feedbackOpen ? layer("section", { margin: "8px 16px", padding: 12, textAlign: "center" }) : { padding: "8px 16px", textAlign: "center" }}>   {/* Z7 N1: the open form sits in a Section */}
        {!feedbackOpen && !feedbackSent && <Button variant="outline" onClick={function(){ setFeedbackOpen(true); setFeedbackType("bug"); setFeedbackText(""); }} style={{ padding: "6px 16px", background: "none", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 10, fontWeight: 600, color: "#475569", cursor: "pointer" }}>💬 Send Feedback</Button>}
        {feedbackSent && <div data-testid="feedback-done" role="status" style={{ fontSize: 11, color: "#15803d", fontWeight: 600, padding: 8, lineHeight: 1.5 }}>{doneMsg || "✓ Saved to the Tracker for the app owner — thank you!"}</div>}
        {feedbackOpen && (<div data-formcard="true" style={formCard({ textAlign: "left", marginTop: 6 })}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>Send Feedback</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <Button variant="select" on={feedbackType === "bug"} aria-pressed={feedbackType === "bug"} onClick={function(){ setFeedbackType("bug"); }} style={{ flex: 1, padding: "6px 10px", background: feedbackType === "bug" ? "#fef2f2" : "#f8fafc", border: "1px solid " + (feedbackType === "bug" ? "#fca5a5" : "#e2e8f0"), borderRadius: 6, fontSize: 11, fontWeight: 600, color: feedbackType === "bug" ? "#b91c1c" : "#475569", cursor: "pointer" }}>🐛 Bug</Button>
            <Button variant="select" on={feedbackType === "feature"} aria-pressed={feedbackType === "feature"} onClick={function(){ setFeedbackType("feature"); }} style={{ flex: 1, padding: "6px 10px", background: feedbackType === "feature" ? "#f0fdf4" : "#f8fafc", border: "1px solid " + (feedbackType === "feature" ? "#86efac" : "#e2e8f0"), borderRadius: 6, fontSize: 11, fontWeight: 600, color: feedbackType === "feature" ? "#15803d" : "#475569", cursor: "pointer" }}>✨ Feature</Button>
          </div>
          <textarea value={feedbackText} onChange={function(e){ setFeedbackText(e.target.value); }} placeholder={feedbackType === "bug" ? "What were you trying to do when the issue occurred?" : "Describe the feature you'd like to see..."} style={{ width: "100%", minHeight: 80, padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 11, resize: "vertical", boxSizing: "border-box", lineHeight: 1.4 }} />
          {/* v2.118.4 (G3): a screenshot is photo analysis (the consent names it), so it needs AI + photo consent */}
          {consentBlocks("snap") ? <div data-testid="feedback-shot-off" style={{ fontSize: 10, color: "#475569", marginTop: 8 }}>{NOTE[consentBlocks("snap")]}</div> : <>
          <div style={{ marginTop: 8 }}>
            <label data-testid="feedback-shot-btn" data-variant="outline" data-size="sm" style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, padding: "6px 12px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 11, fontWeight: 600, color: "#334155", background: "transparent", boxShadow: "0 1px 2px rgba(15,23,42,.10)", cursor: "pointer" }}>
              📎 {shot ? "Change screenshot" : "Attach a screenshot"}
              <input data-testid="feedback-shot" type="file" accept="image/*" onChange={function(e) { var f = e.target.files && e.target.files[0]; setShot(f || null); e.target.value = ""; }} style={{ display: "none" }} />
            </label>
            {shot && <span data-testid="feedback-shot-name" style={{ fontSize: 10, color: "#475569", marginLeft: 6 }}>{shot.name || "screenshot"} <Button variant="close" type="button" data-testid="feedback-shot-remove" onClick={function() { setShot(null); }} style={{ background: "none", border: "none", color: "#b91c1c", fontSize: 11, cursor: "pointer", padding: "0 4px" }} aria-label="Remove the screenshot">✕</Button></span>}
            <div data-testid="feedback-shot-note" style={{ fontSize: 10, color: "#475569", marginTop: 4 }}>{SHOT_NOTE}</div>
          </div>
          </>}
          <div data-testid="feedback-how" style={{ fontSize: 10, color: "#475569", lineHeight: 1.5, marginTop: 6 }}>It's saved to the Tracker for the app owner, with your app version and device details.</div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Button variant="primary" data-testid="feedback-send" onClick={async function(){
              if (!feedbackText.trim()) return;
              setFeedbackSending(true);
              var file = shot; setShot(null);
              var described = file ? await describeShot(file) : "";
              file = null;   // the image is dropped here: only the description is kept
              var dev = null; try { dev = await deviceInfo(section); } catch (de) { dev = null; }
              try {
                await saveEntry(feedbackEntry({ email: currentEmail(), person: activeTab, kind: feedbackType, text: feedbackText.trim(), device: dev, shot: described }));
                setDoneMsg("✓ Saved to the Tracker for the app owner — thank you!");
              } catch (te) { setDoneMsg("Couldn't save it just now. Please try again."); }
              setFeedbackOpen(false);
              setFeedbackSent(true);
              setTimeout(function(){ setFeedbackSent(false); }, 4000);
              setFeedbackSending(false);
            }} disabled={feedbackSending || !feedbackText.trim()} style={{ ...btnP(!!feedbackText.trim()), flex: 1 }}>{feedbackSending ? "Saving..." : "Send Feedback"}</Button>
            <Button variant="cancel" onClick={function(){ setFeedbackOpen(false); }} style={btnS}>Cancel</Button>
          </div>
        </div>)}
      </div>
  </>);
}
