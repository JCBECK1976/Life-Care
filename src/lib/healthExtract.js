// v2.70.0 (30 Nov B3): the My Health photo extraction (Medications, Bloods) for the "What is this?" box — the SAME requests
// as the 📄 Upload buttons in My Health. Values only; the photo is never stored. Medication rule: no advice on
// starting / stopping / changing medicines (nothing here gives any; it only reads the label).
import { readImageForAI } from "./image.js";
import { handleApiError } from "./api.js";

async function ask(file, text) {
  var img = await readImageForAI(file);
  var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "autoInfo", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } }, { type: "text", text: text }] }] }) });
  var result = await resp.json();
  var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
  var txt = (result.content || []).map(function(x) { return x.text || ""; }).join("");
  return JSON.parse(txt.replace(/```json|```/g, "").trim());
}
/** → [{ name, dose, freq, time, notes }] */
export async function extractMeds(file) {
  var ext = await ask(file, "Extract medications from these images. Return ONLY a JSON array of objects with name, dose, freq, time, notes fields.");
  return (Array.isArray(ext) ? ext : []).map(function(m) { return { name: m.name || "", dose: m.dose || "", freq: m.freq || "", time: m.time || "", notes: m.notes || "" }; });
}
/** → { date, tests: { key: value } } (tests = [{ key, name, unit }]) */
export async function extractBloods(file, tests) {
  var tks = tests.map(function(t) { return t.key + " " + t.name + " " + t.unit; }).join(", ");
  var ext = await ask(file, "Extract blood test results from these images. Match to these test keys: " + tks + ". Return ONLY JSON object with date and tests fields.");
  return { date: (ext && ext.date) || "", tests: (ext && ext.tests) || {} };
}
