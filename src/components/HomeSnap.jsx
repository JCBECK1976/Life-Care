import React from "react";
import Button from "./Button.jsx";
import { planAllows, usePlan } from "../lib/myPlan.js";
import { consentBlocks } from "../lib/accountConsent.js";
import { GatePrompt } from "./PlanGate.jsx";
import { layer } from "../constants/ui.js";   // Z7
import EnsureSection from "./EnsureSection.jsx";

// v2.59.0 (Architect brief 26 Nov, PART 4): Home's quick Snap. The top row is the Companion Energy box + a white Snap
// tile (as tall as the Energy box, shaped like the mood buttons). Snap opens the panel directly below that row: the
// yellow "Additional Information" box with the optional details, Take photo → the result in the same place with
// "Add to:" (today's category, by time of day), the person on a shared account, and Confirm / Re-check / Cancel.
// Confirm adds a NEW row in today's chosen category ("Added to today's lunch" + Undo). The photo is never stored.
export var SNAP_GAP = 8;   // = the gap between the My Eating and My Exercises boxes


export default function HomeSnap(props) {
  /* v2.62.0 (Architect 30 Nov, B1/B2): the tile takes or picks a photo, then opens the SAME "What is this?" overlay as share-in
     (only the options with a Snap feature). Nothing renders inline on Home; the overlay closes when done or cancelled. */
  var _g = React.useState(false), gate = _g[0], setGate = _g[1];
  usePlan();
  var photosOff = !!consentBlocks("snap");   // v2.119.0 (G4): photo checks switched off → no Snap tile (the Energy box takes the row)
  var tap = function() {
    if (!planAllows("snap")) { setGate(!gate); return; }
    /* v2.65.0 (Architect 30 Nov 19:05): the overlay opens FIRST with Take photo / Choose from photos, then the options */
    setGate(false); window.dispatchEvent(new CustomEvent("lc-whatisthis", { detail: { pick: true, source: "home" } }));
  };
  return (<>
    <EnsureSection style={{ marginBottom: 10 }}>
    <div data-testid="home-top-row" data-layer="theme" style={layer("theme", { display: "flex", gap: SNAP_GAP, alignItems: "stretch", padding: 8 })}>   {/* Z7 C11: Energy + Snap content cards on a theme box */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>{props.energy}</div>{/* no Energy box (Bronze): the tile keeps its place on the right */}
      {!photosOff && <Button variant="tile" type="button" data-testid="home-snap-tile" aria-label="Snap a photo of your food" onClick={tap}
        style={{ width: 92, minHeight: props.energy ? undefined : 64, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, background: "#fff", border: "1px solid " + (props.accentBorder || "#e2e8f0"), borderRadius: 12, cursor: "pointer", padding: 4 }}>
        <span aria-hidden="true" style={{ fontSize: 26, lineHeight: 1 }}>📷</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>Snap</span>
      </Button>}
    </div>
    </EnsureSection>
    {gate && <GatePrompt feature="snap" style={{ marginBottom: 10 }} />}
  </>);
}
