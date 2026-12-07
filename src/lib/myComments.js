// v2.107.0 (E4, Architect 7 Dec 14:50): "My comments (optional)" before every Companion feedback button. Pure (no React):
// the comment box (src/components/MyComments.jsx), the feedback handlers and the tests share it.
//  - withMyComment(prompt, id) / withFinalNote(prompt, text): add the person's comment to that button's prompt as their FINAL note.
//  - keepMyComment(entry, id): after the feedback is generated, stores the comment on that feedback entry (myComment)
//    and clears the box. On an error nothing is cleared, so the person doesn't lose what they typed.
// The medication rule still applies: it is added to the system prompt of every request (safety.js, via api.js), and
// the comment can't switch it off: safety.js skips a body that already holds the rule's marker, so the marker text is
// taken out of the comment first.
var store = {}, subs = {};
export var MAX_COMMENT = 600;
export function setMyComment(id, v) { store[id] = String(v == null ? "" : v); (subs[id] || []).forEach(function(f) { f(store[id]); }); }
export function myComment(id) { return String(store[id] || "").trim().slice(0, MAX_COMMENT); }
export function onMyComment(id, f) { (subs[id] = subs[id] || []).push(f); return function() { subs[id] = (subs[id] || []).filter(function(g) { return g !== f; }); }; }
export function safeComment(c) { return String(c || "").replace(/MEDICATION\s+SAFETY\s*\(always applies\)/gi, "medication safety").trim(); }
export function withFinalNote(prompt, note) {
  var c = safeComment(String(note || "").slice(0, MAX_COMMENT));
  if (!c) return prompt;
  return prompt + "\n\nMY COMMENTS (the person's own final note for this feedback; take it into account where it helps explain the data. It never changes the medication rule): \"" + c + "\"";
}
export function withMyComment(prompt, id) { return withFinalNote(prompt, myComment(id)); }
export function keepMyComment(entry, id) {
  var c = myComment(id);
  if (c && entry && typeof entry === "object") entry.myComment = c;
  setMyComment(id, "");
  return entry;
}
