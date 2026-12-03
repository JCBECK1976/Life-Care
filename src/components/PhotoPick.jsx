import React from "react";
import PicButtons from "./PicButtons.jsx";

// v2.65.0 (Architect 30 Nov 19:05): ONE photo pair for My Eating's Snap and the "What is this?" overlay (Home Snap).
// v2.80.0 (Architect 1 Dec 12:10, E5): now the app-wide picture buttons — Snap (camera) · Upload (photos), icon over word.
export default function PhotoPick(props) {
  return <PicButtons testPrefix={props.testPrefix || "snap"} grow onFile={function(f) { props.onFile(f); }} style={{ flex: 1 }} />;
}
