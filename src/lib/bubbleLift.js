// Z6 review 8 (Architect 26 Dec 11:30): the chat bubble must not cover right-edge buttons (My Health "+ Add",
// My Body / My Exercise "Progress"). While scrolling (and on resize), if a button, link or field sits under the
// bubble, the bubble lifts to the first clear height (64 px steps, up to 256); where none is clear it fades and lets
// taps through until the area is clear. The bubble is marked data-lc-bubble.
var STEPS = [0, 64, 128, 192, 256];   // tried in order; the first height where nothing interactive sits under the bubble wins
var SEL = "button, a[href], input, select, textarea, label[data-variant]";
export function startBubbleLift() {
  if (typeof window === "undefined" || window._lcBubbleLift) return function() {};
  window._lcBubbleLift = true;
  var raf = 0;
  var check = function() {
    raf = 0;
    var b = document.querySelector("[data-lc-bubble]"); if (!b) return;
    var cur = Number(b.getAttribute("data-lift") || 0), r = b.getBoundingClientRect(), top0 = r.top + cur, M = 4;
    var rects = [];
    document.querySelectorAll(SEL).forEach(function(e) {
      if (b.contains(e) || e.closest("[data-testid=floating-save]")) return;
      var q = e.getBoundingClientRect();
      if (q.width && q.height && q.right > r.left + M && q.left < r.right - M && q.bottom > top0 - STEPS[STEPS.length - 1] && q.top < top0 + r.height) rects.push(q);
    });
    var free = function(dy) { var t = top0 - dy, bt = t + r.height; return !rects.some(function(q) { return q.bottom > t + M && q.top < bt - M; }); };
    var lift = STEPS.filter(free)[0], through = lift == null; if (through) lift = 0;
    // Nowhere clear (a dense column of right-edge buttons): stay down, fade, and let taps reach the button underneath.
    var was = b.getAttribute("data-through") === "true";
    if (lift !== cur || through !== was) {
      b.setAttribute("data-lift", String(lift)); b.setAttribute("data-lifted", lift ? "true" : "false"); b.setAttribute("data-through", through ? "true" : "false");
      b.style.transform = lift ? "translateY(-" + lift + "px)" : ""; b.style.opacity = through ? "0.4" : ""; b.style.pointerEvents = through ? "none" : "";
    }
  };
  var on = function() { if (!raf) raf = requestAnimationFrame(check); };
  window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
  var t = setInterval(on, 1000);   // content can change under a still page (a panel opens)
  on();
  return function() { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); clearInterval(t); window._lcBubbleLift = false; };
}
