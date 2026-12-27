import { layer } from "../constants/layers.js";   // Z9: the shared container layers
/* v2.153.0 (Z2, Architect 22 Dec 13:20; JC design): ONE card for every page's "My comments + My Companion … Feedback" block
   (Home, My Body ×2, My Exercise, My Eating day + week, My Health), laid out like Home → My Journal: a white card with an inner
   box, light grey instead of the Journal's light blue. The page passes its own comments box, feedback button, helper text,
   Show/Hide Feedback (and Home's history) and the feedback itself as children, so what is saved, sent and cleared is unchanged.
   Same gap above it on every page. `testid` keeps the older card ids (eat-day-feedback-card Y12, ex-session-feedback-card Z1). */
export const FEEDBACK_CARD = { background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" };
export const FEEDBACK_BOX = { margin: 12, background: "var(--lc-light, #dbeafe)", borderRadius: 8, border: "1px solid var(--lc-light-border, #9cb3f2)",   /* UI_CHANGES_v2 #1 */ padding: 12, display: "flex", flexDirection: "column", gap: 8 };
/* One even gap between the box's items on every page: the pages' own blocks still carry their old margins, so they are zeroed here. */
const BOX_CSS = "[data-fb-box] > * { margin-top: 0 !important; margin-bottom: 0 !important; }";

export default function FeedbackCard({ id, testid, margin, children }) {
  return (
    <div data-testid={testid || "fb-card-" + id} data-fb-card={id} data-layer="L3" style={layer("L3", Object.assign({}, FEEDBACK_CARD, { margin: margin || "20px 0 14px" }))}>
      <style>{BOX_CSS}</style>
      <div data-testid={"fb-box-" + id} data-fb-box="" data-layer="L2" style={layer("L2", FEEDBACK_BOX)}>{children}</div>
    </div>
  );
}
