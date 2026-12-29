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

export default function FeedbackCard({ id, testid, margin, section, flat, children }) {
  /* Z9.4-4 (JC 29 Dec 06:46): `flat` = the My Profile exception, like "My training style": ONE L3 white card with the label,
     the white field, the button and the link straight in it (no theme box inside). */
  if (flat) return (
    <div data-testid={testid || "fb-card-" + id} data-fb-card={id} data-layer="L3" style={layer("L3", { borderRadius: 12, border: "1px solid #e2e8f0", padding: 12, margin: margin || "20px 0 14px" })}>
      <style>{BOX_CSS}</style>
      <div data-testid={"fb-box-" + id} data-fb-box="" style={{ display: "flex", flexDirection: "column", gap: 8 }}>{children}</div>
    </div>
  );
  /* Z9.2-4 (JC 28 Dec): L1 section → L2 theme box (this card) → the page's items. The extra white wrapper is gone;
     My Comments is an L3 white card holding a grey Form box (MyComments.jsx). */
  var card = (
    <div data-testid={testid || "fb-card-" + id} data-fb-card={id} data-layer="L2" style={layer("L2", Object.assign({}, FEEDBACK_BOX, { margin: section ? 0 : (margin || "20px 0 14px") }))}>
      <style>{BOX_CSS}</style>
      <div data-testid={"fb-box-" + id} data-fb-box="" style={{ display: "flex", flexDirection: "column", gap: 8 }}>{children}</div>
    </div>
  );
  /* Z9.2-4: where no white section surrounds the card (My Health, Home, My Profile's box), `section` draws it:
     "L1" on the page, "L3" inside a theme box. Elsewhere the page's own white section is the L1. */
  if (!section) return card;
  return (<div data-testid={"fb-section-" + id} data-layer={section} style={layer(section, Object.assign({}, FEEDBACK_CARD, { padding: 12, margin: margin || "20px 0 14px" }))}>{card}</div>);
}
