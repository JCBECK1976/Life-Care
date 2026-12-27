import { TITLE } from "../constants/ui.js";   // T2 tiers
import Button from "./Button.jsx";
// v2.133.0 (L2, Architect 14 Dec 13:05): the Week header with ‹ › — the same control and look as My Eating's.
// Props: wk (number), label ("14 Dec – 20 Dec"), onPrev / onNext (omit or null → that arrow is hidden but keeps its space).
export default function WeekNav({ wk, label, onPrev, onNext, headingId }) {
  var btn = { background: "#e2e8f0", border: "none", borderRadius: 6, padding: "6px 12px", fontSize: 16, fontWeight: 600, cursor: "pointer" };
  var gap = <div style={{ width: 36 }}></div>;
  return (<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
    {onPrev ? <Button variant="keep" keep="week-nav" type="button" aria-label="Previous week" onClick={onPrev} style={btn}>&lsaquo;</Button> : gap}
    <div style={{ textAlign: "center" }}><div role="heading" aria-level={2} data-testid={headingId} style={{ ...TITLE.section }}>Week {wk}</div><div style={{ fontSize: 10, color: "#475569" }}>{label}</div></div>
    {onNext ? <Button variant="keep" keep="week-nav" type="button" aria-label="Next week" onClick={onNext} style={btn}>&rsaquo;</Button> : gap}
  </div>);
}
