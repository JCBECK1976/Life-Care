import React from "react";
import { consentBlocks, NOTE } from "../lib/accountConsent.js";
import { usePlan } from "../lib/myPlan.js";
import { BUTTONS } from "../constants/variants.js";
import { SHADOWS } from "../constants/ui.js";
var TILE = { bg: BUTTONS.tile[0], text: BUTTONS.tile[1], border: BUTTONS.tile[2].replace("1px solid ", "") };

// v2.79.0 (Architect 1 Dec 12:10, E4/E5): ONE set of picture buttons for the whole app, in the style of the Home Snap tile
// (white, bordered, the icon with a word underneath): Snap (camera) · Upload (photos) · Bar Code (camera, read a barcode).
//   onFile(file, "snap" | "upload")   onBarcode(file) — Bar Code is shown only when onBarcode is given and the phone can read barcodes
//   testPrefix → <prefix>-take (Snap), <prefix>-choose (Upload), <prefix>-barcode (Bar Code)
// v2.80.5 (F4): ONE tile size everywhere — the same width and height for Snap, Upload and Bar Code (never squeezed),
// and PIC_TILE_H for any button that sits beside them (My Body's Log).
export var PIC_TILE_W = 64, PIC_TILE_H = 44;
// Z6 (JC 22:58): the `tile` variant = these white icon tiles + a subtle shadow; colours from constants/variants.js (TILE).
export var tile = {   // Z6: also used for header tiles that are <label>s (My Medications / My Bloods Upload)
   display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, width: PIC_TILE_W, height: PIC_TILE_H, flexShrink: 0, padding: "4px 2px",
  background: TILE.bg, border: "1px solid " + TILE.border, borderRadius: 12, cursor: "pointer", boxSizing: "border-box", color: TILE.text, boxShadow: SHADOWS.card };   // Z7 B14 + §2 shadow-card
/** Layout of a tile, for a <Button variant="tile"> that sits beside these (My Body's header Log, JC 23:02). */
export var tileStyle = { display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, width: PIC_TILE_W, height: PIC_TILE_H, flexShrink: 0, padding: "4px 2px", borderRadius: 12, boxSizing: "border-box" };
var icon = { fontSize: 18, lineHeight: 1 };
var word = { fontSize: 10, fontWeight: 700, lineHeight: 1.1, whiteSpace: "nowrap" };
var hidden = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)", border: 0 };

export function PicButton(props) {
  var pick = function(e) { var f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) props.onFile(f); };
  return (<label data-testid={props.testid} data-variant="tile" aria-label={props.aria || props.word} style={Object.assign({ position: "relative" }, tile, props.grow ? { flex: 1, width: "auto", minWidth: PIC_TILE_W } : null, props.disabled ? { opacity: 0.45, cursor: "not-allowed" } : null)}>
    <span aria-hidden="true" style={icon}>{props.icon}</span><span style={word}>{props.word}</span>
    <input type="file" accept="image/*" capture={props.capture ? "environment" : undefined} disabled={props.disabled} onChange={pick} style={hidden} />
  </label>);
}

export default function PicButtons(props) {
  var p = props.testPrefix || "pic";
  usePlan();   // v2.119.0 (G4): re-render when a privacy switch changes
  if (consentBlocks("snap")) return <div data-testid={p + "-photos-off"} style={Object.assign({ fontSize: 11, color: "#475569", lineHeight: 1.4 }, props.style)}>{NOTE[consentBlocks("snap")]}</div>;   // photo checks off: no photo buttons
  var canBar = !!props.onBarcode && (props.barcodeSupported === undefined ? (typeof window !== "undefined" && typeof window.BarcodeDetector === "function") : props.barcodeSupported);
  return (<div data-testid={p + "-buttons"} style={Object.assign({ display: "flex", gap: 6, flexWrap: "wrap" }, props.style)}>
    <PicButton testid={p + "-take"} icon="📷" word="Snap" aria={props.snapLabel || "Snap a photo"} capture grow={props.grow} disabled={props.disabled} onFile={function(f) { props.onFile(f, "snap"); }} />
    <PicButton testid={p + "-choose"} icon="📤" word="Upload" aria={props.uploadLabel || "Upload from your photos"} grow={props.grow} disabled={props.disabled} onFile={function(f) { props.onFile(f, "upload"); }} />
    {canBar && <PicButton testid={p + "-barcode"} icon="▦" word="Bar Code" aria="Read a barcode" capture grow={props.grow} disabled={props.disabled} onFile={props.onBarcode} />}
  </div>);
}
