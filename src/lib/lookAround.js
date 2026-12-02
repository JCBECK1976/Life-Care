// v2.74.0 (Architect 30 Nov DECISIONS D): "Look around" — signed out, the whole app READ-ONLY on a bundled snapshot
// (src/data/lookAround.json, made by scripts/make-lookaround.mjs; SYNTHETIC until the Architect approves a real one).
// No database reads or writes, no AI (no Energy): storage reads come from the snapshot, every write and every AI call
// stops with "Sign up to use this". On /build/ (and with the device switch useLookAround) only, for now.
import SNAP from "../data/lookAround.json";
import { buildFlag } from "./platform.js";
import { demoWeekValue } from "./demoWeek.js";

export function lookAroundAvailable() { return buildFlag("useLookAround"); }
export function lookingAround() { return typeof window !== "undefined" && !!window._lcLookAround; }
export function startLookAround() { window._lcLookAround = true; }
export function stopLookAround() { window._lcLookAround = false; }
export var SIGN_UP_MSG = "Sign up to use this";
/** A write or AI call was attempted: tell the person (the bar shows the message). */
export function blocked() { try { window.dispatchEvent(new CustomEvent("lc-lookaround-blocked")); } catch (e) { /* not in a browser */ } }
export function snapGet(key) { var v = SNAP[key]; if (v === undefined) v = demoWeekValue(SNAP, key, "jc");   // v2.86.0 (G4): the demo week shown as THIS week
  return v === undefined ? null : v; }
export function snapScan(start, end) { var out = {}; Object.keys(SNAP).forEach(function(k) { if (k >= start && k <= end) out[k] = SNAP[k]; }); return out; }
