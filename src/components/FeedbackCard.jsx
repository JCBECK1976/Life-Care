import React from "react";
/* v2.153.0 (Z2, Architect 22 Dec 13:20; JC design): ONE card for every page's "My comments + My Companion … Feedback" block
   (Home, My Body ×2, My Exercise, My Eating day + week, My Health), laid out like Home → My Journal: a white card with an inner
   box, light grey instead of the Journal's light blue. The page passes its own comments box, feedback button, helper text,
   Show/Hide Feedback (and Home's history) and the feedback itself as children, so what is saved, sent and cleared is unchanged.
   Same gap above it on every page. `testid` keeps the older card ids (eat-day-feedback-card Y12, ex-session-feedback-card Z1). */
/* Z7 (UI_BASELINE C1): the My Comments card IS the grey Panel (L2): no white card around it any more. */
import { layer } from "../constants/ui.js";
export const FEEDBACK_CARD = {};
export const FEEDBACK_BOX = layer("panel", { padding: 14, display: "flex", flexDirection: "column", gap: 8 });
/* One even gap between the box's items on every page: the pages' own blocks still carry their old margins, so they are zeroed here. */
const BOX_CSS = "[data-fb-box] > * { margin-top: 0 !important; margin-bottom: 0 !important; }";

export default function FeedbackCard({ id, testid, margin, children }) {
  // Z7 N1: a Panel always sits in a Section. Where the page already gives one (My Eating day/week, an exercise day) the
  // card is just the Panel; on a page background (Home, My Body, My Health) it brings its own white Section.
  var ref = React.useRef(null), [own, setOwn] = React.useState(false);
  React.useLayoutEffect(function() { var el = ref.current; setOwn(!!el && !(el.parentElement && el.parentElement.closest('[data-layer="section"]'))); }, []);
  return (
    <div ref={ref} data-testid={testid || "fb-card-" + id} data-fb-card={id} {...(own ? { "data-layer": "section" } : {})} style={own ? layer("section", { margin: margin || "20px 0 14px", padding: 12 }) : { margin: margin || "20px 0 14px" }}>
      <style>{BOX_CSS}</style>
      <div data-testid={"fb-box-" + id} data-fb-box="" data-layer="panel" style={FEEDBACK_BOX}>{children}</div>
    </div>
  );
}
