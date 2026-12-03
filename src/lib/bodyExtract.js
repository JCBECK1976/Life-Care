// v2.78.0 (Architect 1 Dec 12:10, E3): "Body stats (weight)" from a photo — a scale's display or a screenshot from a
// scales / measurement app. Reads ONLY what the image shows (never guesses a value that isn't there); the person
// confirms or edits every value, then it is saved to My Body → Weigh In (weight + body composition) and Measurements
// (waist). The photo is only looked at, never stored. Same AI / Energy / tier rules as food Snap ("snap").
import { readImageForAI } from "./image.js";
import { handleApiError } from "./api.js";
import { bodyPrompt, parseBody } from "./bodyStats.js";
export { BODY_FIELDS, bodyPrompt, parseBody, saveBodyStats } from "./bodyStats.js";

export async function extractBody(file) {
  var img = await readImageForAI(file);
  var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "snap", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 500, temperature: 0, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } }, { type: "text", text: bodyPrompt() }] }] }) });
  var result = await resp.json();
  var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
  return parseBody((result.content || []).map(function(x) { return x.text || ""; }).join(""));
}
