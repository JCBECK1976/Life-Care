// v2.128.0 (H2, Architect 11 Dec 23:15): "Having problems? Chat with your Companion" in Settings → Connections (Android).
// The chat opens in a help mode: the Companion sees the Connections → Details lines (no health values beyond today's step
// total) and the Samsung / Health Connect checklist (docs/support/TESTER_INSTALL_AND_HEALTH_CONNECT_LOG_2026-12-11.md §4),
// and none of the person's other health data. The usual AI consent rules apply (feature "chat": the plan/consent gate in
// ChatPanel and the request wrapper in api.js); a screenshot needs photo checks on, like every other photo.
import { handleApiError } from "./api.js";

export var HC_CHECKLIST = [
  "Samsung Health installed and signed in.",
  "Samsung Health → Settings → Privacy: \"Consent to the processing of health and wellness data\" ON.",
  "Health Connect → App permissions → Samsung Health → write Steps (and Weight) ON.",
  "Phone Settings → Apps → Samsung Health → Battery \"Unrestricted\"; not in Sleeping / Deep sleeping apps.",
  "Open Samsung Health once; Health Connect → Data and access should then show Steps. The first share from Samsung Health can take a day or two.",
  "Health Connect → Data and access → Steps → Data sources and priority: the preferred source at the top.",
  "Lifecare → Settings → Connections → Apply.",
];

/* v2.132.0 (K7b, Architect 13 Dec 22:12): weigh-ins — support log §5–6 (Fitdays had Health Connect access but never wrote
   anything until its OWN Health Connect sync was switched on; shared scales send a reading to whichever phone is nearby). */
export var WEIGH_CHECKLIST = [
  "Scales app (e.g. Fitdays) installed on your own phone, signed in to your own profile.",
  "In the scales app: switch on its own Health Connect sync and allow Weight (and Body fat). Access in Health Connect alone is not enough.",
  "Health Connect → App permissions → the scales app: write Weight / Body fat ON.",
  "Weigh with your own phone nearby and the scales app open; check the reading is in the scales app (shared scales send it to whichever phone is nearby).",
  "Health Connect → Data and access → Weight should now show it.",
  "Lifecare → Settings → Connections → Apply.",
];

export var HELP_FIRST = "My steps aren't coming through. Can you walk me through it?";

/** Open the Companion chat in help mode with these diagnostics (App listens for the event). */
export function openSupportChat(details) {
  window.dispatchEvent(new CustomEvent("lc-support-chat", { detail: { details: String(details || "") } }));
}

/** The system prompt: the job, the rules, the checklist and the diagnostics. Nothing else about the person. */
export function supportSystem(details) {
  return "You are the Lifecare Companion, helping someone get their step count (from Samsung Health) or their weigh-ins (from their smart scales app) through Health Connect into the Lifecare app on their Android phone. "
    + "Walk them through it ONE step at a time: give a single step, say exactly where to tap, then stop and wait for them to say it's done or what they see. "
    + "Use the diagnostics below to skip steps that are clearly already fine, and start from the first step that could be the problem. "
    + "If seeing their screen would help, ask them to add a screenshot with the \"Add a screenshot\" button under the message box, then tell them what to tap next from what you see. "
    + "Keep each reply short (under 80 words), plain and friendly, in British English. Stay on this topic: no health or medical advice. "
    + "When the steps or the weigh-in show up in Lifecare, say so and finish.\n\n"
    + "Steps checklist (from what worked on real phones):\n" + HC_CHECKLIST.map(function(s, i) { return (i + 1) + ". " + s; }).join("\n")
    + "\n\nWeigh-in checklist (for \"my weigh-in didn't come through\"):\n" + WEIGH_CHECKLIST.map(function(s, i) { return (i + 1) + ". " + s; }).join("\n")
    + "\n\nDiagnostics from Lifecare → Settings → Connections → Details (no health readings beyond today's step total):\n" + String(details || "");
}

/** The conversation so far ({ q, a } entries) plus the new question (with the screenshot, if any) → API messages. */
export function supportMessages(history, question, image) {
  var out = [];
  (history || []).forEach(function(e) { if (e && e.q && e.a) { out.push({ role: "user", content: e.q }); out.push({ role: "assistant", content: e.a }); } });
  out.push({ role: "user", content: image ? [{ type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } }, { type: "text", text: question }] : question });
  return out;
}

/** One turn of the help chat: returns the Companion's answer (throws with a plain message on an API error). */
export async function askSupport(o) {
  var r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-lc-feature": "chat", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 600, system: supportSystem(o.details), messages: supportMessages(o.history, o.question, o.image) }),
  });
  var result = await r.json();
  var err = handleApiError(result); if (err) { var e = new Error(err); e.api = true; throw e; }   // a plan / consent / energy message is shown as it is
  var a = ""; (result.content || []).forEach(function(c) { if (c.text) a += c.text; });
  if (!a) throw new Error("No answer received.");
  return a;
}
