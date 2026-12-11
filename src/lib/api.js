import { sGet, sSet } from "./storage.js";
import { withMedicationRule } from "./safety.js";
import { withAdditiveRule } from "./additives.js";
import { withCaching } from "./caching.js";
import { flag, viaProxy, UNAVAILABLE_MSG } from "./platform.js";
import { planAllows, showGate, gateText } from "./myPlan.js";
import { allowedBy, choiceOff } from "./consent.js";
import { auth } from "./firebase.js";
import firebase, { DATA_ROOT } from "./firebase.js";
import { PRICES, addToLedger, costOf, energyFromLedger, featureOf } from "./aiUsage.js";

window.ensureApiKey = async function() {
  if (window._lcLookAround) { try { window.dispatchEvent(new CustomEvent("lc-lookaround-blocked")); } catch (e) { /* */ } throw new Error("Sign up to use this"); }   // v2.74.0 (D): no AI in Look around
  if (window._anthropicKey) return window._anthropicKey;
  var ak = await sGet("anthropic_api_key");
  if (ak) { window._anthropicKey = ak; return ak; }
  return "";
};

/* v2.14.0 item 9: every AI reply's token counts go into the usage ledger (src/lib/aiUsage.js), and Companion Energy
   is worked out from the ledger total (spent since the last "Set as 100%"). Counts only, never content. */
window.API_PRICES = PRICES;
window.trackApiUsage = async function(usage, model, feature) {
  try {
    var ref = firebase.database().ref(DATA_ROOT + "/ai_usage");
    var res = await ref.transaction(function(cur) { var L = null; try { L = cur ? JSON.parse(cur) : null; } catch (e) {} return JSON.stringify(addToLedger(L, usage, model, feature || "Other")); });
    var total = JSON.parse(res.snapshot.val()).total.cost;
    var stored = await sGet("companion_energy");
    if (!stored) return;
    var energy = energyFromLedger(JSON.parse(stored), total, total - costOf(usage, model));
    energy.lastUsed = new Date().toISOString();
    await sSet("companion_energy", JSON.stringify(energy));
    /* Update state if the app component can see it */
    window._companionEnergyPct = energy.pct;
    window._companionEnergyStatus = energy.keyStatus || "active";
    if (window._setCompanionEnergy) window._setCompanionEnergy(energy);
  } catch(e) {}
};
// The ledger's running cost total (for "Set as 100%").
window.aiUsageTotal = async function() { try { var v = (await firebase.database().ref(DATA_ROOT + "/ai_usage").once("value")).val(); return v ? JSON.parse(v).total.cost : 0; } catch (e) { return 0; } };

/* Intercept all Anthropic API calls to track usage and block when empty */
/* v2.31.0: cache breakpoints for large stable context (lib/caching.js; the server applies the same) */
function cached(body) { try { return JSON.stringify(withCaching(JSON.parse(body))); } catch (e) { return body; } }
export var _origFetch = window.fetch;

window._origFetch = _origFetch;

window.fetch = function() {
  var url = arguments[0];
  if (typeof url === "string" && url.indexOf("api.anthropic.com") !== -1) {
    /* v1.366.1: Local energy ledger is a DISPLAY estimate only — it must never block
       a real API call. Anthropic is the authority on credit: if the account is genuinely
       out, the API returns a "credit balance" error and handleApiError surfaces it.
       The old client-side gate here blocked every call once its own estimate drifted
       past 95% of a hardcoded $5, which made all AI features fail while real credit
       was fine, and never reliably reset. */
    var opts = arguments[1] || {};
    /* v2.22.0 (ADR 0017): every AI call carries its plan feature (header x-lc-feature). It is taken off before the request
       leaves the device; a feature the plan doesn't include is stopped here (no AI call) and the "part of Silver" prompt shown.
       The server (aiProxy) checks the same feature again. With the flag off, planAllows is always true. */
    var planFeature = null;
    if (opts.headers && opts.headers["x-lc-feature"]) {
      planFeature = opts.headers["x-lc-feature"];
      var _h = Object.assign({}, opts.headers); delete _h["x-lc-feature"];
      opts = Object.assign({}, opts, { headers: _h });
      arguments[1] = opts;
    }
    if (url.indexOf("/v1/messages") !== -1 && !planAllows(planFeature || "aiFeedback")) {
      showGate(planFeature || "aiFeedback");
      return Promise.resolve(new Response(JSON.stringify({ type: "error", error: { type: "plan", message: gateText(planFeature || "aiFeedback") } }), { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    var feature = featureOf(typeof opts.body === "string" ? opts.body : "", { section: window._lcSection, chatOpen: window._lcChatOpen });
    /* v2.15.2 P7: every Messages API request carries the medication safety rule (src/lib/safety.js) */
    var args = Array.prototype.slice.call(arguments);
    if (url.indexOf("/v1/messages") !== -1 && typeof opts.body === "string") args[1] = Object.assign({}, opts, { body: cached(withMedicationRule(withAdditiveRule(opts.body, planFeature))) });   /* v2.81.0: + the additives fields on nutrition requests */   /* v2.31.0: + prompt caching */
    /* v2.16.3 Step 4: flag "useAiProxy" (default OFF) sends the request to the server proxy instead (EU, energy checked server-side) */
    var _self = this;
    /* v2.16.7 P9: while pilotConsent is on, AI (and photo) requests need the person's consent. v2.119.0 (G4): and never when the person switched AI / photo checks off */
    var _isPhoto = typeof opts.body === "string" && opts.body.indexOf('"type":"image"') >= 0;
    if (url.indexOf("/v1/messages") !== -1 && (!allowedBy(window._lcConsent, "ai") || (_isPhoto && !allowedBy(window._lcConsent, "photos")) || (!window._lcIndividual && (choiceOff(window._lcChoices, "ai") || (_isPhoto && choiceOff(window._lcChoices, "photos")))))) {
      return Promise.resolve(new Response(JSON.stringify({ type: "error", error: { type: "consent", message: (_isPhoto ? "Photo checks" : "Companion features") + " are off in your privacy choices (Settings → Privacy & your data)" } }), { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    /* v2.31.1 (Architect): per-person accounts ALWAYS go through the server (EU, never the US direct API, even before the
       go-live switch); only the joint household account keeps the direct route until useAiProxy is switched on. */
    var send = ((flag("useAiProxy") || !!window._lcIndividual) && url.indexOf("/v1/messages") !== -1 && typeof opts.body === "string")
      ? auth.currentUser.getIdToken().then(function(t) { return viaProxy(args[1].body, planFeature || feature, t); })
      : _origFetch.apply(_self, args);
    return send.then(function(resp) {
      var cloned = resp.clone();
      cloned.json().then(function(data) {
        if (data && data.usage) {
          window.trackApiUsage(data.usage, data.model, feature);
        }
      }).catch(function() {});
      return resp;
    });
  }
  return _origFetch.apply(this, arguments);
};

/* Helper: detect ENERGY_EMPTY errors and return user-friendly message */
window.isEnergyEmpty = function(e) { return e && (e.message === "ENERGY_EMPTY" || String(e).indexOf("ENERGY_EMPTY") !== -1); };

window.energyEmptyMsg = "⚡ Companion Energy Empty. Please top up!";

window.aiErrorMsg = function(e, fallback) { if (/Your Companion is unavailable/.test(String(e && e.message || e))) return UNAVAILABLE_MSG;   /* v2.31.1: said plainly */
  return window.isEnergyEmpty(e) ? window.energyEmptyMsg : (fallback || ("Error: " + String(e).substring(0, 100))); };

// Handle API errors - detect credit exhaustion
export function handleApiError(result) {
  if (result && result.error) {
    if (result.error.type === "plan") return result.error.message;   /* v2.22.0: "Snap is part of Silver." (the prompt is shown too) */
    var msg = (result.error.message || "").toLowerCase();
    var errType = (result.error.type || "").toLowerCase();
    if (msg.indexOf("credit balance") >= 0 || msg.indexOf("billing") >= 0 || msg.indexOf("payment required") >= 0 || errType === "insufficient_quota") {
      /* Anthropic says the account is out of credit — the only true "empty" signal */
      sGet("companion_energy").then(function(st) { var en = st ? JSON.parse(st) : { initial: 5 }; en.balance = 0; en.pct = 0; en.spent = en.initial || 5; en.depleted = true; en.needsCalibration = false; en.keyStatus = "active"; sSet("companion_energy", JSON.stringify(en)); if (window._setCompanionEnergy) window._setCompanionEnergy(en); }).catch(function(){});
      return "ENERGY_EMPTY";
    }
    if (errType === "rate_limit_error" || msg.indexOf("rate limit") >= 0) {
      return "Rate limit reached — wait a moment and try again";
    }
    if (errType === "authentication_error" || msg.indexOf("invalid x-api-key") >= 0 || msg.indexOf("invalid api key") >= 0) {
      return "Invalid API key — check your key in Admin settings";
    }
    if (errType === "overloaded_error" || msg.indexOf("overloaded") >= 0) {
      return "API busy — try again in a moment";
    }
    return "Error: " + (result.error.message || JSON.stringify(result.error)).substring(0, 150);
  }
  return null;
}
