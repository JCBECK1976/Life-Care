import React from "react";

// v2.65.0 (Architect 30 Nov 19:05): ONE "📷 Take photo / 🖼 Choose from photos" pair, used by My Eating's Snap and by the
// "What is this?" overlay opened from Home Snap (same component, same look). Take opens the camera; Choose opens the gallery.
var base = { flex: 1, padding: 8, borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: "pointer", textAlign: "center" };
var take = Object.assign({}, base, { background: "linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)", color: "#fff" });
var choose = Object.assign({}, base, { background: "#fff", color: "#1e3a8a", border: "1px solid #2563eb" });

export default function PhotoPick(props) {
  var pick = function(e) { var f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) props.onFile(f); };
  var p = props.testPrefix || "snap";
  return (<>
    <label data-testid={p + "-take"} style={take}>📷 Take photo<input type="file" accept="image/*" capture="environment" onChange={pick} style={{ display: "none" }} /></label>
    <label data-testid={p + "-choose"} style={choose}>🖼 Choose from photos<input type="file" accept="image/*" onChange={pick} style={{ display: "none" }} /></label>
  </>);
}
