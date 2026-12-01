// v2.70.0 (30 Nov B3): the My Health photo extraction (Medications, Bloods) for the "What is this?" box — the SAME requests
// as the 📄 Upload buttons in My Health. Values only; the photo is never stored. Medication rule: no advice on
// starting / stopping / changing medicines (nothing here gives any; it only reads the label).
import { readImageForAI } from "./image.js";
import { handleApiError } from "./api.js";
import { healthPrompt, vitalsPrompt, generalPrompt, cleanHealth, RECORD_ONLY } from "./healthClean.js";
export { noAdvice, cleanHealth, healthPrompt } from "./healthClean.js";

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
  var ext = await ask(file, "Extract medications from these images." + RECORD_ONLY + " Return ONLY a JSON array of objects with name, dose, freq, time, notes fields.");
  return (Array.isArray(ext) ? ext : []).map(function(m) { return { name: m.name || "", dose: m.dose || "", freq: m.freq || "", time: m.time || "", notes: m.notes || "" }; });
}
/** → { date, tests: { key: value } } (tests = [{ key, name, unit }]) */
export async function extractBloods(file, tests) {
  var tks = tests.map(function(t) { return t.key + " " + t.name + " " + t.unit; }).join(", ");
  var ext = await ask(file, "Extract blood test results from these images. Match to these test keys: " + tks + ". Return ONLY JSON object with date and tests fields.");
  return { date: (ext && ext.date) || "", tests: (ext && ext.tests) || {} };
}

// v2.78.0 (Architect 1 Dec 12:10, E3): Health from a photo — "Let my Companion decide" (which My Health tab(s) the image
// belongs to) or one tab. Values are grouped by destination tab; the person unticks or edits anything, then confirms.
// Medication rule: record what the image says ONLY — no advice, no dose suggestions, no "should" (prompt + filter).
// HRT is not offered here: the HRT log is a record that is never sent to the AI (v2.30.0) — see HANDOVER.
/** only = "" (let my Companion decide) | "general" | "vitals" | "meds" | "bloods" → cleanHealth(...) */
export async function extractHealth(file, tests, only) {
  if (only === "meds") return cleanHealth({ meds: await extractMeds(file) }, tests);
  if (only === "bloods") return cleanHealth({ bloods: await extractBloods(file, tests) }, tests);
  if (only === "vitals") return cleanHealth({ vitals: await ask(file, vitalsPrompt()) }, tests);
  if (only === "general") return cleanHealth({ general: await ask(file, generalPrompt()) }, tests);
  return cleanHealth(await ask(file, healthPrompt(tests)), tests);
}
