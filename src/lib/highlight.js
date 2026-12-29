// v2.78.0 (Architect 1 Dec 12:10, E3): after a confirm in the "What is this?" box the app goes to where the values were
// saved and highlights the new entries for a few seconds (and scrolls to the first one).
var cur = null;
export var HL_BG = "var(--lc-note-bg, #c9d6f8)";   // UI_CHANGES_v2 #9 (Architect 27 Dec 18:05): no yellow bands
export function setHighlight(h) {
  cur = Object.assign({ at: Date.now() }, h);
  [350, 900].forEach(function(ms) { setTimeout(function() { var el = typeof document !== "undefined" && document.querySelector('[data-highlight="1"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: "center" }); }, ms); });
}
export function clearHighlight() { cur = null; }
function live(area) { return cur && cur.area === area && Date.now() - cur.at < 20000 ? cur : null; }
/** My Body: the week number to highlight for a metric (Weigh In "weight" … or Measurements "waist"), else null. */
export function bodyHighlightWk(metric) { var h = live("body"); return h && h.metrics && h.metrics.indexOf(metric) >= 0 ? h.wk : null; }
/** My Health: is this entry one of the new ones? tab = "meds" | "bloods" | "vitals" | "general". */
export function isHealthHl(tab, e) {
  var h = live("health"); if (!h || !e) return false;
  var list = (h.items && h.items[tab]) || [];
  return list.some(function(x) {
    if (tab === "meds") return x.name === e.name && x.dose === e.dose;
    if (tab === "bloods") return x.date === e.date;
    if (tab === "vitals") return x.date === e.date && x.time === e.time;
    return x.date === e.date && x.note === e.note;
  });
}
export function hlStyle(on, style) { return on ? Object.assign({}, style, { background: HL_BG, outline: "2px solid var(--lc-banner-border, #bfdbfe)", outlineOffset: -2, borderRadius: 6 }) : style; }
