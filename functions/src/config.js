// Companion platform config (ADR 0011). No keys here: secrets come from Firebase secrets / env at runtime.
export const REGION = "europe-west1";
export const DEFAULT_APP = "lifecare";
export const MODEL = "claude-sonnet-4-6";                 // the app's model; not changed by the proxy
// AI cost → pence. Prices per million tokens in USD (Sonnet), converted at USD_GBP. Check before go-live.
export const PRICES = { inUsd: 3, outUsd: 15, cacheWriteUsd: 3.75, cacheReadUsd: 0.3 };
export const USD_GBP = parseFloat(process.env.USD_GBP || "0.79");
// v2.22.0 (JC 17 Nov 2026): one Energy top-up, £5 → £2.50 of AI cost, Silver and up. Bought through Google Play in the
// native app (playVerify). The Stripe route below stays in the code but is OFF unless STRIPE_WEB_ENABLED=true (a possible
// web-only route later) and is always refused for the native apps.
export const PACKS = {
  pack5: { pricePence: 500, creditPence: 250, name: "Companion Energy — £5 top-up" },
};
export const STRIPE_WEB_ENABLED = () => process.env.STRIPE_WEB_ENABLED === "true";
export const PLAY_PACKAGE = "com.companionappsstudio.lifecare";
export const AI_BACKEND = () => process.env.AI_BACKEND || "direct";   // "vertex" (EU) | "direct" (fallback) | "mock" (emulator)
export const VERTEX = { region: process.env.VERTEX_REGION || "europe-west1", project: process.env.GCLOUD_PROJECT || process.env.VERTEX_PROJECT || "" };

// The P7 medication rule (same text as src/lib/safety.js in the app; the server adds it to every request).
export const MEDICATION_RULE = "MEDICATION SAFETY (always applies): Never suggest starting, stopping or changing any medication or dose, including supplements taken as medicine. If medication comes up, say it is a question for their GP or pharmacist. This includes HRT (hormone replacement therapy): HRT entries are the person's own record only — never comment on or advise about HRT products, doses, routes, timing, side effects, or starting, stopping or changing HRT; say it is for their GP, nurse or pharmacist.";

export function costPence(usage) {
  const u = usage || {};
  const usd = ((u.input_tokens || 0) * PRICES.inUsd + (u.output_tokens || 0) * PRICES.outUsd
    + (u.cache_creation_input_tokens || 0) * PRICES.cacheWriteUsd + (u.cache_read_input_tokens || 0) * PRICES.cacheReadUsd) / 1e6;
  return Math.round(usd * USD_GBP * 100 * 10000) / 10000;   // pence, 4 dp
}
// v2.21.1 SAFETY: the UID(s) the live database rules are locked to (database.rules.json). Never deletable.
// SEC-REPO P1 (Architect 24 Dec): the value is no longer in this public file. It comes from LOCKED_UIDS in the
// Functions environment (functions/.env, written at deploy from the repo secret LC_LOCKED_UIDS; comma-separated).
// Read at call time. Not configured → lockedConfigured() is false and deletions are refused (fail closed); nobody
// gains the household's exemptions (isLockedUid is false for everyone).
export function lockedUids() { return String(process.env.LOCKED_UIDS || "").split(",").map((s) => s.trim()).filter(Boolean); }
export function lockedConfigured() { return lockedUids().length > 0; }
export function isLockedUid(uid) { return !!uid && lockedUids().indexOf(uid) >= 0; }
export const P = {
  energy: (app, uid) => `apps/${app}/energy/${uid}`,
  ledger: (app, uid) => `apps/${app}/ledger/${uid}`,
  usage: (app, uid, day) => `apps/${app}/usage/${uid}/${day}`,
  ent: (app, uid) => `apps/${app}/entitlements/${uid}`,
  tiers: (app) => `apps/${app}/config/tiers`,
  config: (app, k) => `apps/${app}/config/${k}`,   // v2.31.1: admin settings (e.g. allowDirectFallback)
  account: (app, uid) => `apps/${app}/admin/accounts/${uid}`,
  admin: (uid) => `platform/admins/${uid}`,
  // v2.22.0 Platinum: ONE shared Energy pool per family, keyed by the owner's uid (members' AI calls debit it)
  pool: (app, owner) => `apps/${app}/familyEnergy/${owner}`,
  poolLedger: (app, owner) => `apps/${app}/familyLedger/${owner}`,
  purchases: (app, key) => `apps/${app}/purchases/${key}`,          // Play purchase token (hashed) → uid; no content
};
// v2.22.0: the four plans (JC 17 Nov 2026) — the same file as the app's src/constants/tiers.js.
export { DEFAULT_TIERS, TIER_ORDER, TOP_UP, STORE_PRODUCTS, CONSENT_NEEDS, ENERGY_PER_AI_PENNY, tierAllows } from "./tiers.js";
