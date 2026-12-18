// v2.146.0 — Y4 (Architect 18 Dec 19:45, JC): text boxes sized to their content, app-wide.
// A textarea with text in it grows to fit that text, up to a maximum (half the screen, at most 320 px), then scrolls
// inside. An empty textarea keeps its own height (whatever its style gives it). A box opts out with data-autosize="off".
// One installer, called once from main.jsx, so every textarea in the app is covered without touching each one:
// - typing (input events), focus, boxes added to the page, and values set by the app (React sets .value).
var pending = new Set(), frame = 0;
var MAX = function() { return Math.min(320, Math.round((window.innerHeight || 800) * 0.5)); };

export function fit(ta) {
  if (!ta || ta.tagName !== "TEXTAREA" || !ta.isConnected || (ta.dataset && ta.dataset.autosize === "off")) return;
  if (ta._lcH && ta.style.height === ta._lcH) ta.style.height = "";   // our own height off first, to measure its natural one
  ta._lcH = "";
  if (!ta.value || !ta.offsetParent) return;                            // empty (or not shown): its normal height
  var cs = getComputedStyle(ta);
  var pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  var bord = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  var natural = ta.offsetHeight;
  var need = ta.scrollHeight + bord;                                    // the full height the text needs (border box)
  if (need <= natural) return;                                          // it already fits
  var h = Math.min(need, Math.max(MAX(), natural));
  ta.style.height = (cs.boxSizing === "border-box" ? h : h - pad - bord) + "px";
  ta._lcH = ta.style.height;
}

function schedule(ta) {
  pending.add(ta);
  if (frame) return;
  frame = requestAnimationFrame(function() { frame = 0; var list = Array.from(pending); pending.clear(); list.forEach(fit); });
}

export function installAutoSize() {
  if (typeof window === "undefined" || window._lcAutoSize) return;
  window._lcAutoSize = true;
  var d = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
  if (d && d.set && d.get) {
    Object.defineProperty(HTMLTextAreaElement.prototype, "value", { configurable: true, enumerable: d.enumerable,
      get: function() { return d.get.call(this); },
      set: function(v) { d.set.call(this, v); schedule(this); } });
  }
  var onEvt = function(e) { if (e.target && e.target.tagName === "TEXTAREA") schedule(e.target); };
  document.addEventListener("input", onEvt, true);
  document.addEventListener("focusin", onEvt, true);
  new MutationObserver(function(muts) {
    muts.forEach(function(m) {
      m.addedNodes.forEach(function(n) {
        if (n.nodeType !== 1) return;
        if (n.tagName === "TEXTAREA") schedule(n); else if (n.querySelectorAll) n.querySelectorAll("textarea").forEach(schedule);
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("resize", function() { document.querySelectorAll("textarea").forEach(function(t) { if (t._lcH) schedule(t); }); });
}
