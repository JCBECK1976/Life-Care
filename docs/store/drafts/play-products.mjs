// DRAFT (Coder, 20 Dec 2026 night run). NOT wired to any workflow and NEVER run. For the Architect's review.
// Creates the Play products that J22 steps 41–50 describe, via the Google Play Developer API (androidpublisher v3):
//   subscriptions silver / gold / platinum, each with base plans "monthly" (P1M) and "yearly" (P1Y), and the one-time
//   product energy_5. Prices and IDs come from PLAY_SETUP_J_STEPS.md J22 and functions/src/config.js (STORE_PRODUCTS,
//   TOP_UP); they must match the server.
// Default is a DRY RUN: it only reads what already exists and prints what it WOULD create. --apply creates the missing
// products and activates their base plans. It never changes or deletes an existing product or price.
// Env: PLAY_SERVICE_ACCOUNT_JSON (same key as the upload robot; never printed).
// Usage: node play-products.mjs com.companionappsstudio.lifecare [--apply]
// Verify each endpoint and body against the current API reference before the first real run
// (https://developers.google.com/android-publisher/api-ref/rest): monetization.subscriptions.create / basePlans.activate,
// monetization.convertRegionPrices, and inappproducts.insert (legacy; Google is moving one-time products to
// monetization.onetimeproducts; if insert is refused, switch to onetimeproducts.patch with allowMissing=true).
import crypto from "node:crypto";

const [pkg, flag] = process.argv.slice(2);
const APPLY = flag === "--apply";
if (!pkg) { console.error("usage: play-products.mjs <package> [--apply]"); process.exit(2); }
const sa = JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON || "null");
if (!sa || !sa.client_email || !sa.private_key) { console.error("✗ PLAY_SERVICE_ACCOUNT_JSON missing or not a service-account key"); process.exit(2); }

// The catalogue (GBP). UK only for the pilot: regionalConfigs for GB; other regions are not offered.
const SUBS = [
  { id: "silver", title: "Silver", monthly: "5.99", yearly: "49" },
  { id: "gold", title: "Gold", monthly: "9.99", yearly: "79" },
  { id: "platinum", title: "Platinum Family", monthly: "15.99", yearly: "159" },
];
const ONE_TIME = { id: "energy_5", title: "Companion Energy top-up", description: "£2.50 of Companion Energy", price: "5" };

const money = (gbp) => { const [u, f = ""] = String(gbp).split("."); return { currencyCode: "GBP", units: u, nanos: Number((f + "000000000").slice(0, 9)) }; };
const b64 = (x) => Buffer.from(x).toString("base64url");
async function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = crypto.createSign("RSA-SHA256").update(head + "." + claim).sign(sa.private_key, "base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + claim + "." + sig }) });
  const j = await r.json(); if (!j.access_token) throw new Error("✗ Google token (" + r.status + ")"); return j.access_token;
}
const API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/" + encodeURIComponent(pkg);
async function call(t, method, path, body) {
  const r = await fetch(API + path, { method, headers: { Authorization: "Bearer " + t, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(method + " " + path + " → " + r.status + ": " + ((j.error && j.error.message) || ""));
  return j;
}

const t = await token();
console.log("✓ Google token; mode: " + (APPLY ? "APPLY" : "DRY RUN (nothing is created)"));
const have = new Set(((await call(t, "GET", "/subscriptions")).subscriptions || []).map((s) => s.productId));
const plan = (period, gbp) => ({ basePlanId: period === "P1M" ? "monthly" : "yearly", state: "DRAFT",
  autoRenewingBasePlanType: { billingPeriodDuration: period, gracePeriodDuration: "P3D", resubscribeState: "RESUBSCRIBE_STATE_ACTIVE", prorationMode: "SUBSCRIPTION_PRORATION_MODE_CHARGE_ON_NEXT_BILLING_DATE" },
  regionalConfigs: [{ regionCode: "GB", newSubscriberAvailability: true, price: money(gbp) }] });
for (const s of SUBS) {
  if (have.has(s.id)) { console.log("= subscription " + s.id + " exists (left unchanged)"); continue; }
  const body = { packageName: pkg, productId: s.id, listings: [{ languageCode: "en-GB", title: s.title }], basePlans: [plan("P1M", s.monthly), plan("P1Y", s.yearly)] };
  if (!APPLY) { console.log("+ would create subscription " + s.id + " (monthly £" + s.monthly + ", yearly £" + s.yearly + ") and activate both base plans"); continue; }
  await call(t, "POST", "/subscriptions?productId=" + s.id + "&regionsVersion.version=2022/02", body);
  for (const bp of ["monthly", "yearly"]) await call(t, "POST", "/subscriptions/" + s.id + "/basePlans/" + bp + ":activate", { packageName: pkg, productId: s.id, basePlanId: bp });
  console.log("✓ created and activated " + s.id);
}
let oneTimeExists = true;
try { await call(t, "GET", "/inappproducts/" + ONE_TIME.id); } catch (e) { if (!/ 404:/.test(e.message)) throw e; oneTimeExists = false; }
if (oneTimeExists) console.log("= one-time product " + ONE_TIME.id + " exists (left unchanged)");
else if (!APPLY) console.log("+ would create one-time product " + ONE_TIME.id + " (£" + ONE_TIME.price + ")");
else {
  const p = money(ONE_TIME.price);
  await call(t, "POST", "/inappproducts?autoConvertMissingPrices=true", { packageName: pkg, sku: ONE_TIME.id, status: "active", purchaseType: "managedUser", defaultLanguage: "en-GB",
    listings: { "en-GB": { title: ONE_TIME.title, description: ONE_TIME.description } },
    defaultPrice: { currency: "GBP", priceMicros: String(Number(p.units) * 1e6 + Math.round(p.nanos / 1000)) } });
  console.log("✓ created " + ONE_TIME.id);
}
console.log(APPLY ? "done" : "dry run done — nothing was created");
