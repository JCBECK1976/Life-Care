// v2.118.0 (F6, JC / Architect 10 Dec 13:10): Send Feedback is tracker-only, with an optional screenshot that the AI
// describes once and that is then discarded, and every item records the device details automatically.
import { APP_ENV, APP_VERSION } from "../constants/version.js";
import { isNative, platform } from "./native.js";
import { readImageForAI } from "./image.js";
import { handleApiError } from "./api.js";
import { consentBlocks } from "./accountConsent.js";

/** The device details stored on every feedback item. No health data. screen: the section the person was on. */
export async function deviceInfo(screen, now) {
  var ua = "", native = isNative(), plat = platform();
  try { ua = navigator.userAgent || ""; } catch (e) { ua = ""; }
  var hints = null;
  try { if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) hints = await navigator.userAgentData.getHighEntropyValues(["model", "platformVersion"]); } catch (e) { hints = null; }
  var os = "", model = "", m;
  if ((m = /Android ([\d.]+)/.exec(ua))) os = "Android " + m[1];
  else if ((m = /(iPhone|iPad).*? OS ([\d_]+)/.exec(ua))) os = "iOS " + m[2].replace(/_/g, ".");
  else if ((m = /Windows NT ([\d.]+)/.exec(ua))) os = "Windows " + m[1];
  else if ((m = /Mac OS X ([\d_]+)/.exec(ua))) os = "macOS " + m[1].replace(/_/g, ".");
  else if (/Linux/.test(ua)) os = "Linux";
  if (native) {
    model = (hints && hints.model) || ((m = /Android [\d.]+; ([^;)]+?)(?: Build\/[^;)]*)?[;)]/.exec(ua)) ? m[1].trim() : "") || (/iPhone/.test(ua) ? "iPhone" : "");
  } else {
    model = (m = /(Edg|OPR|SamsungBrowser|Firefox|CriOS|Chrome|Version)\/([\d.]+)/.exec(ua)) ? ({ Edg: "Edge", OPR: "Opera", CriOS: "Chrome", Version: "Safari" }[m[1]] || m[1]) + " " + m[2].split(".")[0] : "browser";
  }
  var build = "";
  if (native) { try { var app = await import("@capacitor/app"); var inf = await app.App.getInfo(); build = String(inf.build || ""); } catch (e) { build = ""; } }
  var w = typeof window !== "undefined" ? window : {};
  return {
    version: APP_VERSION, channel: APP_ENV || "prod",
    platform: native ? (plat === "ios" ? "iPhone app" : "Android app") : "web",
    build: build, os: os, device: model,
    screenSize: (w.innerWidth || 0) + "×" + (w.innerHeight || 0) + (w.devicePixelRatio ? " @" + Math.round(w.devicePixelRatio * 100) / 100 + "x" : ""),
    screen: screen || "", at: new Date(now || Date.now()).toISOString(),
  };
}
/** One line for the Tracker: "v2.118.0 (beta) · Android app · build 1015 · Android 14 · SM-S911B · 412×915 @2.63x · eating · 10 Dec 2026, 14:05". */
export function deviceLine(d) {
  if (!d) return "";
  var at = d.at ? new Date(d.at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  return [d.version ? "v" + String(d.version).replace(/^v/, "") + (d.channel ? " (" + d.channel + ")" : "") : "", d.platform, d.build ? "build " + d.build : "", d.os, d.device, d.screenSize, d.screen ? "screen: " + d.screen : "", at].filter(Boolean).join(" · ");
}

export var SHOT_NOTE = "Your screenshot is read by AI to write a description, then deleted. It's never stored.";
export var SHOT_FAILED = "Screenshot could not be described";
export var SHOT_PROMPT = "This is a screenshot of the Lifecare Companion app, attached to a feedback report. Describe what the screen shows and what looks wrong, quoting the on-screen numbers and labels needed to understand the issue. Do NOT include names, email addresses, phone numbers, account IDs or anything else that identifies a person: leave them out or write [name] / [email] instead. Plain text, at most 150 words.";
/** Never keeps the image: it is read into memory, sent once, and dropped. Returns the description, or SHOT_FAILED. */
export async function describeShot(file, fetchImpl) {
  if (consentBlocks("snap")) return "";   // v2.118.4 (G3): no photo consent, no screenshot to the AI
  var img = null;
  try {
    img = await readImageForAI(file);
    var resp = await (fetchImpl || fetch)("https://api.anthropic.com/v1/messages", { method: "POST",
      headers: { "x-lc-feature": "aiHelp", "Content-Type": "application/json", "x-api-key": window.ensureApiKey ? await window.ensureApiKey() : "", "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 500, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } }, { type: "text", text: SHOT_PROMPT }] }] }) });
    var result = await resp.json();
    if (handleApiError(result)) return SHOT_FAILED;
    var txt = (result.content || []).map(function(x) { return x.text || ""; }).join("").trim();
    return txt ? txt.slice(0, 2000) : SHOT_FAILED;
  } catch (e) { return SHOT_FAILED; }
  finally { img = null; }
}
