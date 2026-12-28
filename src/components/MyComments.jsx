import React, { useEffect, useState } from "react";
import { layer } from "../constants/layers.js";
import { formCard } from "./FormCard.jsx";
import { MAX_COMMENT, myComment, onMyComment, setMyComment } from "../lib/myComments.js";

// v2.107.0 (E4): one shared "My Comments (optional)" box, 3 lines, placed above every Companion feedback button.
// The text lives in lib/myComments.js (by button id), so the feedback handler can add it to the prompt and clear it.
export default function MyComments({ id }) {
  const [v, setV] = useState(function() { return myComment(id); });
  useEffect(function() { return onMyComment(id, setV); }, [id]);
  /* Z9.2-4 (JC 28 Dec): an L3 white card → a grey Form box → the white comment field */
  return (<div data-testid={"my-comments-" + id} data-layer="L3" style={layer("L3", { marginBottom: 8, padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" })}>
    <div data-formcard="true" data-layer="form" style={formCard({ padding: 10 })}>
    <label htmlFor={"my-comments-" + id + "-box"} style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 3 }}>My Comments (optional)</label>
    <textarea id={"my-comments-" + id + "-box"} rows={3} maxLength={MAX_COMMENT} value={v} onChange={function(e) { setMyComment(id, e.target.value); }}
      placeholder="e.g. work events this week, ate badly"
      style={{ width: "100%", boxSizing: "border-box", padding: 8, fontSize: 12, lineHeight: 1.4, border: "1px solid #cbd5e1", borderRadius: 8, resize: "vertical", fontFamily: "inherit", background: "#fff", display: "block" }} />
    </div>
  </div>);
}
