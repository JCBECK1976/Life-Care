import { readImageForAI } from "./image.js";
import { handleApiError } from "./api.js";
import { finishSnap, requestBody, settleRecheck } from "./snap.js";
import { withAdditives } from "./offMatch.js";
import { itemRecheckPrompt } from "./snap.js";

/** v2.89.0 (H1): Re-check a list item (no photo): temperature 0, starts from `prev`, settled like a photo Re-check. */
export async function recheckItem(item, desc, prev) {
  var apiKey = await window.ensureApiKey();
  var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "foodRatings", "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, temperature: 0, messages: [{ role: "user", content: itemRecheckPrompt(item, String(desc || "").trim(), prev && (prev._raw || prev)) }] }) });
  var result = await resp.json();
  var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
  var txt = ""; (result.content || []).forEach(function(c) { if (c.text) txt += c.text; });
  var jm = txt.replace(/```json|```/g, "").trim().match(/{[\s\S]*}/); if (!jm) throw new Error("No JSON");
  var s = settleRecheck(prev, finishSnap(JSON.parse(jm[0])));
  return s._unchanged ? s : withAdditives(s);
}

/** v2.59.0 (brief 26 Nov P4): the photo check on its own (Home's Snap tile) — the same request as My Eating's Snap with
 *  nothing planned; returns the parsed result (deep = the independent Re-check). The photo is shrunk, sent and never stored. */
export async function analyzeSnap(file, desc, deep, prev) {   // v2.80.6 (F5): prev = the result on screen (Re-check starts from it)
  var img = await readImageForAI(file);
  var apiKey = await window.ensureApiKey();
  var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "snap", "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify(requestBody({ plannedName: "", desc: String(desc || "").trim(), deep: !!deep, prev: deep && prev ? (prev._raw || prev) : null }, { type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } })) });
  var result = await resp.json();
  var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
  var txt = ""; (result.content || []).forEach(function(c) { if (c.text) txt += c.text; });
  var jm = txt.replace(/```json|```/g, "").trim().match(/{[\s\S]*}/); if (!jm) throw new Error("No JSON");
  var info = finishSnap(JSON.parse(jm[0]));
  if (deep) { var s = settleRecheck(prev, info); return s._unchanged ? s : withAdditives(s); }   // v2.81.0 (F6): additives with every result
  return withAdditives(info);
}
