# Payments readiness (Google Play) — Coder report, 20 Dec 2026 (night run)

Against [GO_LIVE_CHECKLIST.md](GO_LIVE_CHECKLIST.md) sections C, D, E and [PLAY_SETUP_J_STEPS.md](PLAY_SETUP_J_STEPS.md) J22.
Sources: HANDOVER entries up to 20 Dec. Where HANDOVER has no record, the status is "not recorded" (JC to confirm).
Nothing in this report was run. No live data, no Play Console change, no workflow run.

## 1. Where things stand

| Area | Item | Status | Evidence |
|---|---|---|---|
| App code | Upgrade / Change plan / Manage, top-up, Play Billing client (`lib/billing.js`, `@capgo/native-purchases`) | **Done** (behind `showBuyEnergy`) | v2.22.0+ (PAY1), tests v2220 "Play Billing (client)" |
| Server code | `playVerify` (purchase check), `playNotify` (RTDN renewals/cancellations), Energy credits, plan from entitlements | **Done in code, not deployed** | functions/src/play.js, functions tests in every gate |
| B | J16–J21: Play Console account, upload key, app, internal testing, upload robot | **Done** | Play internal uploads (latest versionCode 1020, run 50136581530) |
| B | Health Connect declaration (step 12) | Not recorded | — |
| B | **J22** payments profile, subscriptions, `energy_5`, licence testers, service-account access, `play-rtdn` | **Not recorded as done** | — |
| C | Deploy key `FIREBASE_DEPLOY_SERVICE_ACCOUNT` + `production` environment (steps 21–25) | **Done** | HANDOVER 12–13 Dec |
| C | Rules deployed (target rules) | **Done** | HANDOVER 13 Dec ("dry run green, real green") |
| C | Make me admin (step 31) | **Done** | HANDOVER 13 Dec (run #2 read back true) |
| C | APIs, Vertex AI EU + quota, budget, `ANTHROPIC_API_KEY` secret, `production` variables (steps 15–20, 26) | Not recorded | — |
| C | Email-link provider, App Check web + Android (steps 27–30e) | Partly: App Check "not configured yet (J23)" | android-internal log |
| C | **Functions deploy** (`aiProxy`, `playVerify`, `playNotify`, …) (steps 35–39) | **Not done** | Only target "rules" has run |
| D | JC and Becks → own accounts + Platinum Family (migration) | **Not done** (after C) | — |
| E | Switches 47–52 | Only 51 (`useSteps`) on; 52 `showBuyEnergy` off | HANDOVER 13 Dec |

**What stands between today and a first real (licence-tester) purchase:** J22 → C steps 15–20, 26 (if not done) → the functions deploy → D → E 47–50 → a licence-tester purchase → switch 52.

## 2. Only JC can do these (identity, money, legal)
1. **Payments profile** (J22 step 40): create or link the Google payments (merchant) profile for Companion Apps Studio™. This needs the legal name and address, and possibly identity checks.
2. **Bank account** for payouts, in the payments profile. Google verifies it with a small test deposit, which JC confirms.
3. **Tax**: UK VAT status (Google collects and pays VAT to HMRC for UK consumer sales under the marketplace rules; JC records whether the business is VAT-registered and its VAT number if so), plus the tax information forms in the payments profile. Ask the accountant whether this needs more than the profile form.
4. **Licence testers** (step 51): Play Console → Settings → License testing (JC's and Becks's Google accounts, RESPOND_NORMALLY). This setting is **not in the Play Developer API**; it stays a Console step.
5. **Pub/Sub topic `play-rtdn` + publisher permission** (steps 54–55): Google Cloud console, unless the Architect agrees to add it to the functions deploy (possible with the deploy key; see §4).
6. **RTDN topic in Play Console** (step 56) and **Send test notification** (step 57): Console only.
7. **Give the server's service account purchase access** (step 53): Play Console → Users and permissions. That is an account permission and can't be done through the API.
8. Approving every `production` workflow run (deploy, products), as now.

## 3. What a one-click workflow can do (Play Developer API)
**Drafts (not run, not in `.github/workflows`):** [drafts/play-products.mjs](drafts/play-products.mjs) and [drafts/play-products.yml](drafts/play-products.yml).
- Creates the subscriptions `silver`, `gold` and `platinum`, each with base plans `monthly` (P1M) and `yearly` (P1Y) at the J22 GBP prices (UK only), then activates the base plans. This replaces J22 steps 41–49.
- Creates the one-time product `energy_5` (£5). This replaces step 50.
- The **default is a dry run**: it reads what exists and prints what it would create. `--apply` creates only what is missing. It never edits or deletes an existing product or price.
- It runs only on `main`, in the `production` environment, so JC approves each run. It uses the existing `PLAY_SERVICE_ACCOUNT_JSON` (never printed).
- Before the first real run, check it against the API reference: the `monetization.subscriptions.create` body and `regionsVersion`, `basePlans.activate`, and `inappproducts.insert`. Google is moving one-time products to `monetization.onetimeproducts`; switch if insert is refused.
- **Permission the upload robot needs:** Play Console → Users and permissions → the upload service account → App permissions for Lifecare Companion → **"Manage store presence"**. In current Play Console this covers in-app products and subscriptions; check the exact label when granting. Today it only has release permissions. It does **not** need financial data or order permissions; those are for the *server* account (step 53).
- **Not possible by API:** the payments profile, bank and tax, licence testers, account permissions, the RTDN topic setting and the test notification.

## 4. Other steps that could become workflow steps (proposals, for the Architect)
- **`play-rtdn` topic + publisher grant** (steps 54–55): the functions deploy could create the topic (`gcloud pubsub topics create`, `add-iam-policy-binding … roles/pubsub.publisher`). The deploy key would need **Pub/Sub Admin**, a new role, so JC must agree to it.
- **The functions deploy** already exists (Deploy functions + rules, target functions, dry run first).
- **A readiness check workflow** (read only): lists the Play products and base-plan states, whether the functions exist, and the switch values, then prints a ✓/✗ table like §1. It could replace this report's "not recorded" rows.

## 5. Suggested order (when the Architect schedules go-live)
1. JC: §2 items 1–3 (payments profile, bank, tax). These can take days for Google's checks, so start first.
2. Architect reviews the drafts → a PR moves them to `scripts/` and `.github/workflows/` → JC grants "Manage store presence" → run the dry run → then the real run.
3. JC: licence testers, server account access, `play-rtdn`, RTDN setting (§2 items 4–7).
4. Section C remainder → functions deploy → test notification → D → E 47–50 → a licence-tester purchase → switch 52.
