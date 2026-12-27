import { useState, useRef, useLayoutEffect } from "react";
import { btnFilledOn, btnProgress } from "../constants/styles.js";
import Button from "./Button.jsx";
import { layer } from "../constants/ui.js";   // Z7 UI_BASELINE layers/boxes
// ═══════════════════════════════════════════════════
// CHART COMPONENTS
// ═══════════════════════════════════════════════════
// v2.30.1 (FINAL DROP Part 6): every chart has a text alternative — a spoken summary (first → latest, lowest, highest)
// and, under full charts, the numbers as text.
var fmt = function(v) { return typeof v === "number" ? (v % 1 === 0 ? String(v) : v.toFixed(1)) : String(v); };
export function seriesText(label, data, f) {   // v2.32.2: f = how a value is written
  var pts = (data || []).filter(function(d) { return typeof d.v === "number"; });
  if (!pts.length) return (label ? label + ": " : "") + "no data yet";
  var vals = pts.map(function(d) { return d.v; }), first = pts[0], last = pts[pts.length - 1];
  var wk = function(d) { return d.wk != null ? "week " + d.wk + " " : ""; };
  return (label ? label + ": " : "") + (pts.length === 1 ? wk(last) + (f || fmt)(last.v) : "from " + wk(first) + (f || fmt)(first.v) + " to " + wk(last) + (f || fmt)(last.v) + " (lowest " + (f || fmt)(Math.min.apply(null, vals)) + ", highest " + (f || fmt)(Math.max.apply(null, vals)) + ", " + pts.length + " entries)");
}
export function MiniChart({ data, color, height = 48, width = 140, label }) {
  if (!data || data.length < 2) return null;
  const vals = data.map(d => d.v).filter(v => typeof v === "number");
  if (vals.length < 2) return null;
  const mn = Math.min(...vals), mx = Math.max(...vals), sp = (mx - mn) * 0.3;
  const lo = mn - sp, hi = mx + sp, rng = hi - lo || 1;
  const pts = vals.map((v, i) => ((i / (vals.length - 1)) * width) + "," + (height - ((v - lo) / rng) * height)).join(" ");
  return (<svg width={width} height={height} role="img" aria-label={"Chart. " + seriesText(label, data)} style={{ display: "block" }}><polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />{vals.map((v, i) => <circle key={i} cx={(i / (vals.length - 1)) * width} cy={height - ((v - lo) / rng) * height} r="3.5" fill={color} />)}</svg>);
}

// v2.157.0 (Z5, Architect 24 Dec 14:55): a chart value from a logged string. Empty / not a number = null (not plotted),
// so a week with nothing logged never shows as 0. A real "0" stays 0.
export function chartNum(x) { if (x === null || x === undefined || String(x).trim() === "") return null; var n = parseFloat(x); return isFinite(n) ? n : null; }
// Which week labels fit: the first, the last and every n-th in between (about one per 30 px).
export function weekLabelIdx(count, width) { var max = Math.max(2, Math.floor(width / 30)); if (count <= max) return Array.from({ length: count }, function(_, i) { return i; }); var n = Math.ceil((count - 1) / (max - 1)); var out = []; for (var i = 0; i < count - 1; i += n) out.push(i); if (count - 1 - out[out.length - 1] < n / 2 && out.length > 1) out.pop(); out.push(count - 1); return out; }
// Value labels only where the value changes (and the first and last point).
export function changePoints(vals) { return vals.map(function(v, i) { return i === 0 || i === vals.length - 1 || v !== vals[i - 1]; }); }
/** Z6 (Architect 26 Dec 14:55): which value labels to draw so they never overlap. First, last, highest and lowest always
 *  show; any other change point shows only if its label sits at least `gap` (≈ px) from the last label drawn (in drawing
 *  order) and from the next one that must show. Every point's value still shows on tap. `xy` = [[x, y], …] per point. */
export function labelPoints(vals, xy, gap) {   // Z7.1 (UI_BASELINE C9): every shown value label is >= gap from every other
  gap = gap || 28; var n = vals.length, ch = changePoints(vals);
  if (!n) return [];
  var hi = 0, lo = 0; vals.forEach(function(v, i) { if (v > vals[hi]) hi = i; if (v < vals[lo]) lo = i; });
  var d = function(a, b) { return Math.hypot(xy[a][0] - xy[b][0], xy[a][1] - xy[b][1]); };
  var out = vals.map(function() { return false; }), shown = [];
  var tryAdd = function(i) { if (out[i]) return; if (shown.every(function(k) { return d(i, k) >= gap; })) { out[i] = true; shown.push(i); } };
  [n - 1, hi, lo, 0].forEach(tryAdd);   // priority: the latest value, the highest, the lowest, the first (a dropped one shows on tap)
  for (var i = 0; i < n; i++) if (ch[i]) tryAdd(i);
  return out;
}
// Z6 C (Architect 25 Dec 22:30): x-axis labels are VERTICAL, and the granularity steps up when they stop fitting:
// weeks → months → quarters (Q1 2027) → years. `start` = the date of week 1 (data.config.trainingStart); without it the
// week labels are thinned instead. Returns [{ wk, label }] for the weeks that carry a label.
export var AXIS_SLOT = 11;   // px per vertical label (fontSize 9)
export function axisLabels(wks, start, slots) {
  if (wks.length <= slots) return wks.map(function(wk) { return { wk: wk, label: "W" + wk }; });
  var t0 = start ? new Date(String(start).slice(0, 10) + "T12:00:00Z") : null;
  if (!t0 || isNaN(t0)) { var step = Math.ceil(wks.length / slots); return wks.filter(function(_, i) { return i % step === 0; }).map(function(wk) { return { wk: wk, label: "W" + wk }; }); }
  var dateOf = function(wk) { return new Date(t0.getTime() + (wk - 1) * 7 * 864e5); };
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var keyers = [
    function(d) { return MON[d.getUTCMonth()] + " " + String(d.getUTCFullYear()).slice(2); },
    function(d) { return "Q" + (Math.floor(d.getUTCMonth() / 3) + 1) + " " + d.getUTCFullYear(); },
    function(d) { return String(d.getUTCFullYear()); },
  ];
  for (var k = 0; k < keyers.length; k++) {
    var out = [], seen = {};
    wks.forEach(function(wk) { var key = keyers[k](dateOf(wk)); if (!seen[key]) { seen[key] = 1; out.push({ wk: wk, label: key }); } });
    if (out.length <= slots || k === keyers.length - 1) return out;
  }
}
export function FullChart({ series, height = 160, title, refLine, fmt: fmtV, start }) {   // v2.32.2: fmt = how a value is written (e.g. stones and pounds)
  const [tap, setTap] = useState(null);   // Z5: the tapped point shows its value
  const svgRef = useRef(null), [pxU, setPxU] = useState(1);   // Z7.1 C9: screen px per SVG unit, so value labels are >= 28 px apart as drawn
  useLayoutEffect(() => { const el = svgRef.current; if (el) { const w = el.getBoundingClientRect().width; if (w > 0) setPxU(w / 320); } }, []);
  const W = 320, PAD = 36, PR = 16, PB = 40, PT = 8;
  const cW = W - PAD - PR, cH = height - PB - PT;
  let allVals = [], allWks = [];
  series.forEach(s => s.data.forEach(d => { if (typeof d.v === "number") { allVals.push(d.v); allWks.push(d.wk); } }));
  if (refLine) allVals.push(refLine);
  if (allVals.length === 0) return <div style={{ fontSize: 11, color: "#475569", padding: 12 }}>No data yet</div>;
  const mn = Math.min(...allVals), mx = Math.max(...allVals), sp = (mx - mn) * 0.15 || 1;
  const lo = mn - sp, hi = mx + sp, rng = hi - lo || 1;
  const wks = [...new Set(allWks)].sort((a, b) => a - b);
  const x = wk => PAD + ((wks.indexOf(wk)) / Math.max(wks.length - 1, 1)) * cW;
  const y = v => PT + cH - ((v - lo) / rng) * cH;
  const lab = v => fmtV ? fmtV(v) : (v % 1 === 0 ? v : v.toFixed(1));
  return (
    <div data-layer="card" style={layer("card", { position: "relative", background: "#fff", borderRadius: 10, border: "1px solid #e2e8f0", padding: "10px 8px", marginBottom: 10 })}>
      {title && <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 6, paddingLeft: 4 }}>{title}</div>}
      <svg ref={svgRef} viewBox={"0 0 " + W + " " + height} role="img" aria-label={(title ? title + " chart. " : "Chart. ") + series.map(s => seriesText(s.label, s.data, fmtV)).join(". ")} style={{ width: "100%", height: "auto" }}>
        {axisLabels(wks, start, Math.floor(cW / AXIS_SLOT) + 1).map(a => (<text key={a.wk} data-axis-label="true" transform={"translate(" + (x(a.wk) + 3) + "," + (height - PB + 6) + ") rotate(-90)"} textAnchor="end" fontSize="9" fill="#64748b">{a.label}</text>))}
        {refLine && <line x1={PAD} x2={W - PR} y1={y(refLine)} y2={y(refLine)} stroke="#ef4444" strokeWidth="1" strokeDasharray="4,3" opacity="0.5" />}
        {refLine && <text x={PAD - 2} y={y(refLine) + 3} textAnchor="end" fontSize="8" fill="#ef4444">{refLine}</text>}
        {series.map((s, si) => {
          const pts = s.data.filter(d => typeof d.v === "number");
          if (pts.length < 1) return null;
          const line = pts.map(d => x(d.wk) + "," + y(d.v)).join(" ");
          return (<g key={si}>
            {pts.length > 1 && <polyline points={line} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity={series.length > 3 ? 0.8 : 1} />}
            {pts.map((d, i) => <circle key={i} cx={x(d.wk)} cy={y(d.v)} r={series.length > 5 ? 2.5 : 3} fill={s.color} />)}
            {pts.map((d, i) => <circle key={"h"+i} data-testid="chart-point" cx={x(d.wk)} cy={y(d.v)} r="9" fill="transparent" style={{ cursor: "pointer" }} onClick={() => setTap(tap && tap.s === si && tap.i === i ? null : { s: si, i })} />)}
            {(() => { const ch = labelPoints(pts.map(d => d.v), pts.map(d => [x(d.wk), y(d.v)]), 28 / Math.min(1, pxU)); return pts.map((d, i) => ((series.length <= 3 && ch[i]) || (tap && tap.s === si && tap.i === i)) ? <text key={"t"+i} data-testid="chart-value" x={x(d.wk)} y={y(d.v) - 6} textAnchor="middle" fontSize="8" fill={s.color} fontWeight="600">{lab(d.v)}</text> : null); })()}
          </g>);
        })}
      </svg>
      {series.length > 1 && <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingLeft: 4, marginTop: 4 }}>
        {series.map((s, i) => <div key={i} style={{ fontSize: 9, display: "flex", alignItems: "center", gap: 3 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />{s.label}</div>)}
      </div>}
      {/* Z6 C: no visible "As text"; the numbers stay for screen readers in a visually hidden list */}
      <div data-testid="chart-as-text" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0, padding: 0, margin: -1 }}>
        <ul>{series.map((s, i) => <li key={i}>{seriesText(s.label || title, s.data, fmtV)}{s.data.filter(d => typeof d.v === "number").length > 1 ? " — " + s.data.filter(d => typeof d.v === "number").map(d => (d.wk != null ? "W" + d.wk + " " : "") + (fmtV || fmt)(d.v)).join(", ") : ""}</li>)}</ul>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════
export function BodyCard({ label, value, rating, trend, onEye, eyeOpen }) {
  const hasVal = value != null && String(value).trim() !== "";   // Z6 review 2: no value = no rating
  const rc = rating === "Excellent" || rating === "Acceptable" ? "#15803d" : rating === "Standard" ? "#2563eb" : rating === "High" || rating === "Too High" ? "#b91c1c" : rating === "Low" ? "#d97706" : "#64748b";
  return (<div data-layer="card" style={layer("card", { background: "#fff", borderRadius: 10, padding: "10px 12px", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: 3, position: "relative", height: "100%", boxSizing: "border-box" })}><div style={{ fontSize: 11, color: "#475569", fontWeight: 500 }}>{label}</div><div style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", lineHeight: 1.1 }}>{hasVal ? value : "—"}</div>{hasVal && rating && <div style={{ fontSize: 10, fontWeight: 600, color: rc, textTransform: "uppercase" }}>{rating}</div>}{trend && <div style={{ fontSize: 10, color: String(trend).startsWith("-") ? "#15803d" : String(trend).startsWith("+") ? "#b91c1c" : "#475569" }}>{trend}</div>}{onEye && <Button variant={(eyeOpen) ? "close" : "view-progress"} onClick={onEye} style={Object.assign({}, eyeOpen ? btnFilledOn : btnProgress, { alignSelf: "flex-end", marginTop: "auto" })}   /* v2.13.4: pinned to the bottom of the card (cards in a row are equal height), so every Progress button lines up */ title={"View " + label + " detail"} aria-label={(eyeOpen ? "Close " : "") + label + " progress"} aria-expanded={!!eyeOpen}>{eyeOpen ? "✕ Progress" : "👁 Progress"}</Button>}</div>);
}

