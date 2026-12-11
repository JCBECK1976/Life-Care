// v2.113.2 (N1, Architect 10 Dec): the legal documents keep the solicitor's review notes in their source
// (docs/legal, public/legal), but users never see them: the in-app notice, the built legal .md files and the public
// privacy-policy / terms pages all pass through this. A review note is a [bracketed note] that is not a Markdown link
// (with a "See " right before it, if any), or an *(… for legal review …)* aside.
export function stripReviewNotes(md) {
  return String(md || "").split("\n").map(function(l) {
    var t = l.replace(/(?:\s*\bSee)?\s*\[[^\]\n]*\](?!\()/g, "").replace(/\s*\*?\([^)\n]*(?:legal review|[Ss]olicitor)[^)\n]*\)\*?/g, "");
    return t === l ? l : t.replace(/\s+$/, "");
  }).filter(function(l, i, a) { return !(l === "" && a[i - 1] === "" ); }).join("\n");
}
