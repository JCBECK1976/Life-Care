// v2.74.0 (Architect 30 Nov DECISIONS D): "Look around" — signed out, the whole app READ-ONLY.
// v2.91.0 (I3, JC decision 2 Dec, Architect 22:45): an EMPTY app — one person called "Name" with empty records (the same
// shape as a new account), no bundled demo data. No database reads or writes, no AI (no Energy): storage reads come from
// this empty household, every write and every AI call stops with "Sign up to use this". On /build/ (and with the device
// switch useLookAround) only, for now.
import { buildFlag } from "./platform.js";
import { newAccountData } from "../constants/defaultData.js";

var EMPTY = null;
function empty() { if (!EMPTY) EMPTY = { "dashboard:data": JSON.stringify(newAccountData("Name")) }; return EMPTY; }
export function lookAroundAvailable() { return buildFlag("useLookAround"); }
export function lookingAround() { return typeof window !== "undefined" && !!window._lcLookAround; }
export function startLookAround() { window._lcLookAround = true; }
export function stopLookAround() { window._lcLookAround = false; }
export var SIGN_UP_MSG = "Sign up to use this";
/** A write or AI call was attempted: tell the person (the bar shows the message). */
export function blocked() { try { window.dispatchEvent(new CustomEvent("lc-lookaround-blocked")); } catch (e) { /* not in a browser */ } }
export function snapGet(key) { var v = empty()[key]; return v === undefined ? null : v; }
export function snapScan() { return {}; }
