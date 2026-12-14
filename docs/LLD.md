# Lifecare Companion™ — Low-Level Design (LLD)

Version 1, 13 Nov 2026 (prod v2.15.1). Public document. It describes **how the code is organised, what data it keeps and how it calls the AI**. It replaces `TECHNICAL_REFERENCE.md`, which is kept as a pointer and as the historical reference for older details. The high-level view is in [HLD.md](HLD.md). Decisions are in [adr/](adr/). Security architecture, access-control specifics and the threat model are in the private SAD, not here.

## 1. Runtime and build
- **Stack:**
  - Vite 5 and React 18, built into one bundle.
  - Firebase compat SDK: Realtime Database and Authentication (Google sign-in).
  - Hosted as static files on GitHub Pages.
- **Environment:** each build gets three values at build time: the environment (`VITE_APP_ENV`: `prod` / `beta` / `build`), its data root (`VITE_DATA_ROOT`) and version details.
  - The version string is set in one place, `src/constants/version.js` (`APP_VERSION_BASE`).
  - Beta shows `-beta.N`; Build shows `-build.<sha>`.
- **`vite.config.js` plugins:**
  - Copies `APP_GUIDE.md` next to `index.html`; Help fetches it.
  - Publishes `docs/plan.json` as `plan.json` when present (the prod build fails if it isn't valid).
  - Adds `noindex` and a title prefix on build and beta.
  - Generates the installable-app manifest and a network-only service worker per environment. The service worker caches nothing, except images shared into the app from other Android apps until they are picked up.
- **Deploy:**
  - `scripts/build-pages.sh` builds all three branches into one Pages artifact.
  - `scripts/check-pages.mjs` checks it: prod/beta never refer to the Build data copy; required files are present.
  - `.github/workflows/deploy.yml`: only main's run deploys.
- **Server (local only, v2.16.3):** `functions/` (Cloud Functions, `europe-west1`, emulator-tested, **not deployed**): `aiProxy`, `setTier`, `adminAccounts`, `createCheckout`, `stripeWebhook`, and household functions `createHousehold`, `inviteMember`, `acceptInvite`, `removeMember`, `leaveHousehold` (ADR 0012); `retentionDaily` (P10, `src/retention.js`); handlers in `functions/src/core.js`, AI backends in `backends.js`; tests `npm --prefix functions test`. Next rules: `database.rules.next.json` (not deployed). Design: [design/ACCOUNTS_TIERS_ENERGY.md](design/ACCOUNTS_TIERS_ENERGY.md).
- **Test data:** `scripts/make-fixture.mjs` makes synthetic data (the default emulator seed).

## 2. Modules
| Path | Responsibility |
|---|---|
| `src/main.jsx` | Mounts the app inside the top-level error boundary; registers the service worker in builds. |
| `src/App.jsx` | `Dashboard`: shared state, data loading (dashboard first, then everything else in parallel), `saveData`, per-person settings, the cross-section AI handlers (Home feedback, eating day/week feedback, thread replies, Chat, Help, body-composition screenshot reading, RAG recalculation, Google Health sync), header, navigation, footer. **Large: read by line ranges only.** |
| `src/sections/` | One component per tab: `Home`, `Body`, `BodyBalance`, `Exercise`, `Eating`, `Shop`, `Health`, `Settings` (admin sections since v2.15.0), `Data` (admin data tools: Download backup, Restore, Data viewer). Each receives what it needs from `Dashboard` as a `ctx` prop. |
| `src/components/` | Shared UI: `AuthGate` (sign-in gate), `OpenForm` (the Open pattern: read-only → Edit/Save, Remove/Delete inside), `HistoryRows`, `MeasureSnap` (measurement photo reading), `NoFoodPanel`, `Tracker`, `AiUsageCard`, `ContactEmailCard`, `ChatPanel`, `HelpPanel`, `FeedbackForm`, `PrivacyPolicy`, `PrivacyNote`, `ReviewItemOverlay`, `SharePicker`, `PersonTabs`, `EnvBadge`, `ErrorBoundary`, `LoadingScreen`, `charts`. |
| `src/lib/storage.js` | `sGet` / `sSet`: read and write one key under the data root. Values are mostly JSON strings. Errors are swallowed (treated as "no data"). |
| `src/lib/firebase.js` | Firebase initialisation; `DATA_ROOT`; development and tests switch to the local emulator. |
| `src/lib/api.js` | AI helpers: API key loading, error mapping (`handleApiError`, `aiErrorMsg`), the fetch wrapper that sends each reply's token counts to the usage ledger, Companion Energy status. |
| `src/lib/aiUsage.js` | The AI usage ledger (`featureOf`, `costOf`, transactional add, list prices). |
| `src/lib/image.js` | `readImageForAI`: every photo is shrunk (long edge ≤ 1568 px, JPEG 0.85) before sending. |
| `src/lib/fbTarget.js` | v2.121.0–v2.122.0 (E6, E7): the "Set my next session" pre-fill for a Companion recommendation. `suggestBoxes(ex, rec, "main"\|"alt")` → `{m1, m2}` in the exercise's own fields (Log form order: m1 = weight/plate/minutes, m2 = reps/seconds/km). Weights: the Companion's `next` numbers if they match `loadChange` (or the direction read from its words), else `stepWeight` (last × 1.05 / 0.95 rounded to `weightStep`, the smallest step in the history, else 2.5 kg; never equal to last). `repsLow` = the bottom of a range. Used by `SetNextSession.jsx` (which also has `acceptText` / `AcceptLabel` for the live "Accept 27.5 kg × 8", v2.120.0 E5). |
| `src/lib/supportChat.js` | v2.128.0 (H2): the Connections help chat. `openSupportChat(details)` fires `lc-support-chat` (App opens the chat in help mode); `supportSystem(details)` = the job, one-step-at-a-time rules, the Samsung / Health Connect checklist (`HC_CHECKLIST`, support log §4) and the Details lines, nothing else about the person; `askSupport({question, details, history, image})` sends feature `chat` (plan/consent gate as usual), model claude-sonnet-4-6. Help-mode thread is in memory only (App state `support`, `supportHist`, `supportShot`); ChatPanel shows it, with **Add a screenshot** unless photo checks are off. |
| `src/lib/appLink.js` | Email-link sign-in for the phone app (App Links on `life-care-app-64d04.firebaseapp.com/__/auth/action` and `/__/auth/links`). v2.126.0 (H3): `openInAppLink(href, ua)` → on an Android browser with a sign-in link (mode=signIn + oobCode), an `intent://` link to the same path in package `com.companionappsstudio.lifecare` (Play listing as fallback); `AuthGate` then shows only **Open in the Lifecare app** (`OpenInApp`) and doesn't sign in on the web. Part 2: `scripts/make-assetlinks.mjs` writes `hosting/.well-known/assetlinks.json` from the Play SHA-256s; JC runs the Deploy hosting workflow. |
| `src/lib/children.js`, `meals.js`, `eatPhase.js` | Eating model: parents/children, weekday view ↔ children, snapshots, eaten vs planned. |
| `src/lib/rag.js` | Portion-based RAG bands and frequency allowance (rules in code). |
| `src/lib/portion.js`, `src/lib/clarify.js`, `components/UpdateLists.jsx` (v2.19.0) | Per-portion items ([design/EATING_LISTS.md](design/EATING_LISTS.md)): `itemNutrition`, `withPortionValues`, `packagedItem`/`setPortionGrams` (per100 × grams), `offProduct`/`offToItem` (OFF → per100 + default portion), `componentNutrition`/`mealNutrition`/`mealItem` (Σ ÷ serves), `validateItemReply` (schema, ranges, plausibility), `migrateItem`/`migrateList` (idempotent, on load in App). `clarifyTurn` (one AI turn, ≤ 2 retries, `FRIENDLY` fallback); v2.19.1 `askItem` (photo), `askItemsBatch` (bulk, per line), `recheckBatch` + `recheckFlag` (Re-check per portion). v2.19.2: `identifyFood` (Describe it instead); `foodSearch.js` (`words`, `distance`, `skeleton`, `matchScore`, `fuzzyFind`, `SYNONYMS`, `searchGeneric`, `genericItem`, `correctedQuery`); `constants/genericFoods.js` (`GENERIC_FOODS`, per 100 g + typical portion); `off.js` (`searchOffRaw`/`searchOff`: retries, timeout, cache; `productType`, `needsPortionCheck`, `packSize`; also used by App `searchOFF`). `offProduct` adds `packG`, `packText`, `categories`. UpdateLists: `useSearch` + `FoodSearch` (grouped results), `DescribeIt`; SaveStep reuses a same-name item already in a list. v2.20.0: `lib/mealNames.js` (`mealName`, `namesLine`); `lib/memory.js` (`historyBlock`, `apiTurns`, `rollingSummary`, `sharedContext`, `qaToMessages`; used by askQuestion, askHelp, threadReply, getCrossSectionCtx); `lib/chat.js` `newestFirst` + `components/ChatThread.jsx` (`COMPANION_LABEL`); `lib/exercise.js` progression (`nextLogPrefill`, `resolveTargetWeight`, `progressionRange`, `nextSteps`, `incrementsOf`, `measureOf`, `displayCurrent`; exercise fields `progressionValue`, `progressionSetWk`); `goals.dayTable` `onTrackPlanned`; `styles.js` `FIELD_BORDER`/`FIELD_RADIUS` + index.html `--field-border` and coarse-pointer 44 px rule; `lib/a11y.js` (`useDialog`, `installFieldHelpers`); `components/FloatingSave.jsx`. `UpdateLists` = SingleItem, MealBuilder (also edits meals), ClarifyChat (also used when an edited item's ingredients change), SaveStep (categories + "Add to <slot> now"). Item fields: `portion { desc, grams }`, `per100`, `meal { serves, components [{ ref, name, amount, unit, n, per100, portionGrams }] }`, `servings`, `source` (off \| catalogue \| meal \| own \| generic), `sourceLabel`, `portionCheck`. |
| `src/lib/nutrition.js`, `snap.js` | Nutrition recalculation and plausibility; photo portion checks and the "no food" rule. |
| `src/lib/bodyBalance.js`, `bodyPhotoCheck.js`, `measureReading.js` | Body balance prompt and parsing; body-photo recognition flags; measurement reading from a photo. |
| `src/lib/calories.js` | v2.17.1 calorie model ([design/CALORIES.md](design/CALORIES.md)): `bmrOf` (Katch-McArdle / Mifflin / average), `planOf` (baseline, goal, floor, step allowance), `dayCredit` (total-burned or steps + exercise MET), `dayBudget`, `dayFoodKcal` (from the week's children), `kcalLimit`; R5 helpers. Data: `calorieSettings: { deficitPct, adjPct, adjHistory }`, `dailyActivity[date] = { steps, source, at }`, `googleDaily`. |
| `src/lib/goals.js` (v2.18.0) | Person goals ([design/CALORIES.md §7](design/CALORIES.md)): `GOALS`, `ACTIVITY`, `setupMissing`/`setupComplete`, `aimOf` (aim per goal), `paceCheck` (safety, alternatives), `targetAllowed` (BMI 18.5), `dayTable` (Planned \| Actual), `weekToDate`, `progressOf`, `goalSuggestion`, `goalCtx` (every companion), `recommendedTarget` / `targetInUse` / `isOwnTarget` (v2.18.1), `personalLimits` (v2.18.2: rating a person's selections); `src/lib/refreshRatings.js` (v2.18.3: one-off refresh of current/future weeks' stored ratings, flag `ratings_refresh_v2183`; `occurrences(doc, limits)` and `refreshDocRatings` in `children.js`), `kcalTargetText`/`goalKcal` (prompts and My Eating colours). |
| `components/GoalSetup.jsx`, `PlanActual.jsx` (`DayRows`, `WeekPlanActual`), `TodayCard.jsx`, `src/lib/bodyNotes.js`, `src/lib/cleanupCore.js` | Mandatory goal setup dialog (App, until complete; also from My Profile → Change my goal); the Planned \| Actual table (Home Today, My Eating day and week); body-record notes in `getCrossSectionCtx`; one-off clean-ups. `CalorieCard.jsx` and `weekSoFar.js` were removed in v2.18.0. |
| `src/lib/googleHealth.js` | R4 (v2.16.2): token on the device (localStorage `lc_gh_token_<person>`, never the database), `fetchWeekCalories` (daily total calories, honest errors), `mergeDaily` (12-month retention), `ghStatus`. The data type name `GH.totalCalories` is unverified until J10. |
| `src/lib/platform.js` | v2.16.3 Step 4: client flags `useAiProxy`, `useAccounts`, `showBuyEnergy` (localStorage `lc_flags`, **all off by default**); `callFunction` / `viaProxy` (Cloud Functions callable protocol). With `useAiProxy` on, the `api.js` wrapper sends Messages requests to `aiProxy`. |
| `src/lib/consent.js`, `components/ConsentScreen.jsx`, `LegalViewer.jsx`, `MarkdownText.jsx` | v2.16.7 P9/P8: consent per person (`consent:<person>` = { version, accepted, at, ai, photos, health }), `LEGAL_VERSION`; legal docs served from `public/legal/*.md` (copied from `docs/legal`, labelled "Pilot version — date"), rendered as React elements (no HTML). Flag `pilotConsent` (off). |
| `src/lib/myData.js` + `myDataCore.js`, `components/PrivacyDataCard.jsx`, `src/lib/audit.js` | v2.16.7 P2: export one person's data (JSON) and erase it from the live app; audit entries `audit/<id>` = { at, account (masked), person, action, target, version } (no content). |
| `src/lib/exercise.js` | Exercise types, per-set weights and reps, progression status; week helpers (`findWeekIdx`, `previousEntry`, `latestEntry`) used by the Log form and the overwrite check; Companion feedback per week (`attachCompanion`, `setCompanionDecision`). v2.124.0 (H6): `showNotes` / `dropSetBy` strip "(set by you…)" on display only (stored notes keep it for the target parser). |
| `src/lib/chat.js`, `aiContext.js` | Conversation ordering (latest exchange first); mood, profile and journal context for prompts. |
| `src/lib/backup.js` | Parse a backup or console export; counts; restore targets. Writes nothing itself. |
| `src/lib/tracker.js`, `plan.js` | Tracker entries; plan loading and upsert (`syncPlan`, `planEntry`, `phaseTotals`). |
| `scripts/automation/deployedVersion.mjs` | v2.118.3 (G2): `readVersion` / `waitForVersion` (cache-busted, every 15 s, up to 5 min), used by `smoke.mjs`. |
| `scripts/make-admin.mjs` | v2.129.0 (A1): run by the manual workflow `make-admin.yml` (main only, `production` approval, deploy service account). Sets `platform/admins/<LOCKED_UIDS[0]>` = true and reads it back (`--dry-run` only reads); the uid comes from `functions/src/config.js` and never appears in the output. Test: `functions/test/make-admin.test.mjs` (emulator). |
| `src/lib/memory.js` (v2.131.0, K4) | `recencyRule()` (today's date + "older than ~2 weeks is background"), `agoText()` / `dated()`, `chatSummary()` (the person's own chat, last 14 days, dated, ≤ ~1,500 chars); `sharedContext()` lines end "(N days ago)". All used by `getCrossSectionCtx` in App.jsx, which every Companion prompt includes. |
| Log save (v2.129.1–v2.129.3, K5/K1/K2) | App.jsx `saveOthers()` saves the other people on the Log form's person tabs (incl. their own Skipped box), called by the normal and the Skipped save. New logs store `prog[].tg` = the target they were logged against; `setLine(ex, name, card, wkEntry)` shows it for a logged week. `nextTarget()` fills a weights target's missing weight from `lastWeight(ex)` (marked `wFilled`; pre-fill keeps per-set weights). |
| Logged week lines (v2.132.1, L1) | `lib/sessionLines.js`: `weekEntry(ex, wk)` = that week's prog entry or null; `setLine(…, wkEntry)` → "Logged (week N): …" / "Skipped (week N)" (with or without `tg`); `nextLine(ex)` → "Next session: …" from `nextTarget` or "". Exercise.jsx card and the Log form's yellow box (when editing that week) use them; not logged → "Set for this session" + last session as before. |
| `src/components/ConnectionsCard.jsx` (v2.132.0, K7) | `noWeigh`: weigh-ins applied, chosen, allowed and read (`weighLastSync`) but no `weighIns` day in the last 7 days → the `conn-no-weighins` box. `lib/supportChat.js` `WEIGH_CHECKLIST` in the help chat's system prompt. |
| `src/components/AiPhotoChoices.jsx` | v2.119.0 (G4): Settings → Privacy & your data → "AI and photo checks" (every account). Individual accounts: their account consent (`saveAccountConsent`). Household account: per person `consent_choices:<person>` (`lib/consent.js` `loadChoices`/`saveChoices`/`choiceOff`), loaded by App into `window._lcChoices`; `consentBlocks` and `api.js` honour it. `PicButtons` and `HomeSnap` hide photo buttons when `consentBlocks("snap")`. |
| `src/lib/feedbackInfo.js` | v2.118.0 (F6): `deviceInfo`/`deviceLine` (device details saved with each Send Feedback item, no health data); `describeShot` (screenshot described once by the AI via `aiHelp`, image discarded). |
| `components/YesNo.jsx` | v2.116.0 (F4): `askYesNo(question, detail)`, an in-app Yes/No box (replaces `window.confirm` for "Save this to your list…"). |
| `src/lib/legalStrip.js` | v2.113.2 (N1): `stripReviewNotes` removes `[bracketed]` and solicitor/legal-review asides from public legal pages (Vite build + `LegalViewer` at runtime). |
| `src/lib/steps.js` (v2.114.0 additions) | N3: one aggregate query per local day; re-read on open/resume/visibility/My Exercise (throttled 60 s); `stepOrigins` (apps with steps today) and `stepsReadAt` saved to device settings; `goals.js dayStatus` (F1) is the one day status rule. |
| `src/lib/contact.js`, `debugLog.js` | Feedback email setting; safe Debug Mode summaries. |
| `src/lib/safety.js` | v2.15.2: `MEDICATION_RULE`, added by the `api.js` fetch wrapper to the system prompt of every Messages API request (first block in a block-list system prompt, so Help's cached prefix stays identical). |
| `src/constants/` | Version, styles (button standard), themes, tone rules, defaults, food and exercise constants, the admin Documentation list (`docsIndex.js`). |
| `scripts/automation/` | Nightly backup, Build refresh, post-deploy smoke test, daily database-rules drift check (run by GitHub Actions). Also `.github/workflows/codeql.yml` (code scanning) and `.github/dependabot.yml` (weekly dependency PRs to `build`). |

### 2a. Native Android (v2.21.0, N1; ADR 0016)
- `capacitor.config.json` (appId `com.companionappsstudio.lifecare`, webDir `dist-native`), `android/` (Capacitor 8 project; `app/build.gradle`: upload signing only from `LC_UPLOAD_*` env vars, `versionCode`/`versionName` from `LC_VERSION_*`, debug `.debug` suffix, `checkNativeWebRelease/Debug` run before every build).
- `scripts/build-native.sh release|debug` → `vite build --base ./` with `VITE_NATIVE=1` (no service worker) and the env/data root (release prod/`data`, debug build/`data_build`) → `cap sync android` → `scripts/check-native.mjs` (the guard: data root, prod title, no noindex, Google client ID for release, APP_GUIDE).
- `src/lib/native.js`: `isNative`, `nativeGoogleSignIn` (`@capgo/capacitor-social-login` → `GoogleAuthProvider.credential(idToken)` → `signInWithCredential`; `VITE_GOOGLE_WEB_CLIENT_ID`), `nativeSignOut`, `installNativeBackButton` (Back = Esc on a dialog, else minimise).
- `src/lib/myData.js` `deleteMyAccount(person)`: `deleteMyData` + audit `delete-account` + Firebase Auth user delete (re-auth on `requires-recent-login`) + sign-out; UI in `PrivacyDataCard` (always shown).
- Public pages: `public/delete-account.html`; `privacy-policy.html` / `terms-of-use.html` generated from `public/legal/*.md` by `scripts/md-page.mjs` (Vite plugin `legalPages`); `check-pages.mjs` requires both Play pages in prod.
- CI: `.github/workflows/android-internal.yml` (manual) → `scripts/play-upload.mjs` (Play Developer API v3; edit → bundle upload → track → commit; refuses production).
  Since v2.110.0 (B1) it runs from **main** only (another branch needs `allow_non_main` and never uploads); `scripts/check-native.mjs` refuses a bundle with a -beta/-build version.
- Android App Links (v2.109.0/v2.110.1): `hosting/` (`.well-known/assetlinks.json` from `scripts/make-assetlinks.mjs`, `--check` validates) is published by `.github/workflows/deploy-hosting.yml` (manual, main only, `production` approval, dry run default) with `firebase.hosting.json` (hosting only; `firebase.json` is the emulator config).

### 2b. Plans and gating (v2.22.0, ADR 0017; flag `useTiers`, on for /build/)
- `src/constants/tiers.js` = `functions/src/tiers.js` (identical; a test checks): `DEFAULT_TIERS` (feature switches, prices, allowances, `maxMembers`, `sharedPool`), `FEATURES`, `tierAllows`, `minTierFor`, `gateMessage`, `TOP_UP`, `STORE_PRODUCTS`.
- Every `api.anthropic.com/v1/messages` call sends header `x-lc-feature: <feature>`; `lib/api.js` reads and strips it, and if `planAllows(feature)` is false returns `{type:"error", error:{type:"plan"}}` without sending, and fires `lc-plan-gate` (shown only within 4 s of a tap). With `useAiProxy` the feature goes to `aiProxy` as-is.
- `src/lib/myPlan.js`: `loadPlan` (joint/admin account → Platinum all on, build-only preview in `lc_plan_preview`; else `apps/lifecare/entitlements/{uid}`, Platinum via `memberOf` → household owner, energy from `energy/{uid}` or `familyEnergy/{owner}`), `planAllows` (false until loaded), `usePlan`, `showGate`, `openPlans` (`lc-open-plans` → Settings → My Plan).
- UI: `components/MyPlanCard.jsx`, `PlanGate.jsx` (`GatePrompt`, `PlanGateHost` in main.jsx), `HelpFaq.jsx` + `lib/faq.js` (Bronze Help); gates in ChatPanel, HelpPanel, UpdateLists (My own), Eating edit form (ingredients read-only).
- Billing: `lib/billing.js` (`@capgo/native-purchases` 8.9.6; `buyPlan`, `buyTopUp`, `accountTag` = sha256("lifecare:"+uid)[:64], `manageUrl`) → `playVerify`. Server: `functions/src/play.js` (`playVerify`, `playNotify` RTDN on topic `play-rtdn`, `playApi` with the default service account); `core.js` `planOf`, wallets (own / family pool, never below zero), `creditPlan`, `adminTopUp`, Platinum-only households (owner + 4); Stripe `createCheckout` off unless `STRIPE_WEB_ENABLED`, never native.
- **Ratings display (v2.22.1):** every rating colour / word / badge / cue / dot / frequency warning goes through `src/lib/rating.js` (`ratingsShown`, `ratingColor`, `ratingBg`, `ratingBorder`, `ratingDot`, `ratingLabel`, `NEUTRAL`) or `components/Rating.jsx` (`Rating`, `RatingsHint`). Without the `foodRatings` switch: neutral text, no label. Rating LOGIC (meal generator, prompts, stored fields) is unchanged.
- Emulator rules: live rules + `apps`/`platform` from `database.rules.next.json` (`familyEnergy` readable by family members; `entitlements` readable within the household).

### 2c. Overnight batch (v2.22.3 – v2.27.1, 18 Nov 2026) — all behind switches, off on beta/prod
- **Switches:** `lib/platform.js` `flag()` = `platform/publicFlags/{name}` (everyone; admin-written; read at start-up, max 3 s) or device `lc_flags`; `buildFlag()` = on for /build/ too. Order and UI: `GO_LIVE_ORDER`, `components/GoLiveSwitches.jsx`.
- **Steps (N6):** `lib/steps.js` — stepsSource interface (`healthConnect` | `healthKit` | `manual` | `none`) on `@capgo/capacitor-health` 8.11.14; device settings `lc_steps_device`; `readDays` (daily sums, today + 7), `mergeDays` / `removeDays` (pure), `syncSteps`, `useStepsSync` (open/resume). UI `components/StepsCard.jsx`. Calorie model: `calories.activeOn/sourceOn`, `goals.dayTable` mode `active`.
- **Consent (Step 4):** `lib/accountConsent.js` (`apps/lifecare/users/{uid}/consent`, history append-only), `CONSENT_NEEDS` in `constants/tiers.js` (shared with the server), `planAllows` checks consent first; `components/Onboarding.jsx`, `AccountConsentCard.jsx`; server `core.consentMissing` in `aiProxy`.
- **Accounts (Step 5):** `firebase.js` `DATA_ROOT` is a live binding; `lib/accounts.js` `prepareAccount` switches individual accounts to their own store at sign-in (since v2.28.0 by area: see 2d); `loadHousehold` + `storage.js` route a Visible member's keys/person to their store (writes only with log-for-me). New accounts start from `newAccountData()`. Invites: `captureInvite`, `components/InviteScreen.jsx`; pilot: `PilotInviteCard.jsx`, server `createPilotInvite` / `acceptPilotInvite`. Migration: `scripts/migrate-accounts.mjs` (pure `storeFor` / `plan`, dry run = counts).
- **Server (deploy-ready):** `backends.js` Vertex + fallback; Energy units (`balance`, ledger `energy`; debit = AI cost × `ENERGY_PER_AI_PENNY`); `grantMonthly`; `exportMyData`; `deleteAccount` removes `users/{uid}` + family link; Stripe in `index.stripe.js` (not deployed); `firebase.deploy.json`; workflow `deploy-functions.yml`.

### 2d. Final code drop (v2.28.0 – v2.30.1, 18 Nov 2026) — build only, behind switches
- **Data by area (v2.28.0, ADR 0018 — final for pilot; changes additive only):** `lib/areas.js` maps every key and person field to an area (`exercise`, `body`, `eating`, `health`, `mood`, `journal`, `settings`, `companion`) or the family area. Individual account: `apps/lifecare/users/{uid}/data/{area}/{key}`; family lists once in `apps/lifecare/households/{hid}/shared/{key}` (`users/{uid}/shared` when not in a family). `lib/storage.js` `pathOf` / `getDash` (assembles the person from areas) / `setDash` (writes only changed areas) / `sScan` / `flatSnapshot`. The joint account keeps the flat root. Rules per area (`database.rules.next.json`): own read/write; family members by `privacy.visible` + `privacy.areas.{area}`, writes also `privacy.logAreas.{area}` (default `logForMe`). Migration script `scripts/migrate-accounts.mjs` (dry run; not run).
- **Sharing screen (v2.28.1):** `components/FamilySharingCard.jsx` (Hidden/Visible + per group see / log-for-me; `SHARING_GROUPS`).
- **App Check (v2.28.2 Android, v2.29.0 iOS):** own local plugins — `android/…/LcAppCheckPlugin.java` (Play Integrity; debug provider only in debug builds) and `native/lc-app-check` (Swift, App Attest; Firebase iOS SDK 12.19.3); `lib/appCheck.js` `startNativeAppCheck`. Not enforced.
- **iPhone (v2.29.0):** `ios/` (Capacitor 8, SPM), the same release/debug data guard as Android (an Xcode build step runs `scripts/check-native.mjs`), entitlements (HealthKit, Sign in with Apple, App Attest), `PrivacyInfo.xcprivacy`. Purchases: `lib/billing.js` (`storeProductId` per plan + period on iOS, `appleTag` UUID) → server `functions/src/apple.js` (`appleVerify` via the App Store Server API, JWS chain to the pinned Apple Root CA – G3; `appleNotify` = Notifications v2). CI: `.github/workflows/ios-build.yml` (unsigned simulator build, macos-26), `ios-testflight.yml` (manual).
- **Pilot features (v2.30.0, flag `usePilotFeatures`):** `lib/pilot.js` (symptom list, `upsertCheckIn`, `trendStats`/`trendText`, `hrtCurrent`, `gpFacts`/`gpPrompt`/`gpDocument`), `components/SymptomCheckIn.jsx`, `HrtLog.jsx`, `GpSummary.jsx` (feature `gpSummary`, Silver+), `lib/pdf.js` (own PDF writer; native share via `@capacitor/share` + `@capacitor/filesystem`). Person fields `symptoms[] {d, s:{key:0–3}, n}`, `hrt[] {id, d, action, product, type, route, dose, notes}`, `gpSummaries[] {at, from, to, areas, doc}` — all in the Health area. Consent `consent/symptoms`. HRT and medicines are never sent to the AI; `MEDICATION_RULE` (app `lib/safety.js`, server `config.js`) names HRT.
- **Polish (v2.30.1):** `lib/undo.js` + `components/UndoToast.jsx` (accepted Delete/Remove/Stop confirmation → the next `saveData` offers Undo; refused if anything else was saved since); `lib/tapGuard.js` (double tap = same action button twice in 300 ms with nothing between); `components/BottomSheet.jsx` (`BottomSheet`, `SheetSelect`; person sheet in `PersonTabs`); `components/Skeleton.jsx`; `native.js` `followPhoneTextSize` (`@capacitor/text-zoom`, ≤ 200%); chart text alternatives in `components/charts.jsx` (`seriesText`).

### 2e. Additions (v2.31.0 – v2.32.1, 18 Nov 2026)
- **Prompt caching (v2.31.0):** `lib/caching.js` = `functions/src/caching.js` (`withCaching`: breakpoint at the end of a long system prompt and on the last earlier turn of a long conversation; applied in the app's request wrapper and in `aiProxy`). Chat sends its persona + profile + data as the system prompt (`chatSplit` in App.jsx). Server ledger `apps/{app}/usage/{uid}/{day}` + `cw`, `cr`, `f.{feature}`. Report: `scripts/ai-cost-report.mjs`.
- **No US fallback (v2.31.1):** `backends.pickBackend` falls back to the direct API only with `opts.allowDirect`, from `apps/{app}/config/allowDirectFallback` (default false); otherwise `aiProxy` → HttpsError `unavailable`. App: `api.js` sends per-person accounts (`window._lcIndividual`) through `viaProxy` always; `platform.UNAVAILABLE_MSG`.
- **Review demo (v2.31.2):** `functions/src/demo.js` `createReviewDemo` (admin), `functions/src/fixture.js` (the generator; `makeDemoFlat`), `functions/src/areas.js` (= `src/lib/areas.js`), `components/ReviewDemoCard.jsx`.
- **Weigh-ins (v2.32.0, flag `useWeighIns`):** `lib/weighIns.js` (`perDay`, `readWeighIns` via the health plugin's `readSamples`, `mergeWeighIns`, `alsoRecorded`, `removeWeighIns`, `stCode` — the app's stone format, `syncWeighIns`, run after the steps sync in `useStepsSync`); person fields `weighIns{YYYY-MM-DD: {kg, fatPct?, source, time, at}}`, imported weekly entries `body.weight/bodyFat[{wk, v, src, day}]`, `tips{scalesAsk, scalesTip}`; device setting `weighIns`, `weighLastSync`. `components/HealthSetup.jsx` (guided setup; onboarding step 4 and Settings), `components/WeighInsPanel.jsx` (My Body), `StepsCard` switch. Android: READ_WEIGHT + READ_BODY_FAT; iOS usage text.
- **v2.32.2:** `lib/weight.js` (`readWeight` — the only reader of stored weigh-ins, ADR 0019; `withKg` for writers; `aiBody`, `latestLabel`, `stLabel`) used by App (card, change, AI), Body (chart `fmt`, history `fmt`/`badge`), calories, goals, pilot, weighIns. Help: `lib/faq.js` `helpSections` (≤ 5 sections, ≈ 12,000 chars; `helpScore` with a topic map) + `helpIndex`; the request keeps the `=== APP GUIDE ===` marker the usage ledger uses.

## 3. Data (Realtime Database)
One root per environment: `data` (prod and beta) or `data_build` (Build). Most values are **JSON strings under flat keys**, so a save rewrites that whole key. Keys are sanitised (`. # $ / [ ]` → `_`).

| Key | Shape (summary) |
|---|---|
| `dashboard:data` | `{ config: { week, session, trainingStart, lastUpdate }, <person>: { profile, exercises: { <day>: [ { name, current, reps, status, prog: [ { wk, w, r, sets: [ {w, r} ], companion?: { verdict, recommendation, at, decision?: accepted or rejected, decisionNote? }, fullRange, goodForm, note } ] } ] }, body: { weight: [ {wk, v, date?, source?} ], bodyFat, muscleMass, … }, measurements: { <part>: [ {wk, v, date?} ] }, healthLog, bloods, progressPhotos: [ … ], bodyPhotos: [ … ], activity: [ … ] } }` Since v2.16.2 each person may also have `calorieSettings: { deficitPct (v2.17.1), r6Active and deficit (removed on load since v2.17.2), adjPct, adjHistory: [ { date, kind (manual or suggestion), value, reason?, decision?, decidedOn?, acknowledged? } ] }`, `googleDaily: { "YYYY-MM-DD": { kcal, at } }` (daily totals only, 12 months), `dailyActivity: { "YYYY-MM-DD": { steps, source, at } }` (v2.17.1, 12 months) and `googleSync: { at, days, error? }`. |
| `custom_breakfasts`, `custom_lunches`, `custom_meals`, `custom_snacks`, `custom_desserts`, `custom_drinks` | Food lists (**parents**): `[ { id, name, kcal, protein, fat, satFat, addedSugar, carbs, fibre, salt, rating, ragFreq, band, itemType, ingredients, suitability } ]` |
| `eat_children:<person>:<Sunday YYYY-MM-DD>` | `{ v, children: { "c_<date>_<slot>": { parentId, date, weekday, slot, snapshot, portion, variations, nutrition, rating, ragFreq, band, parentBand, tracked, source, notes } }, empty: [ "<weekday>:<slot>" ], notes }` |
| `mealplan:…`, `meal_tracking:<person>`, `portion_overrides:<person>` | Older eating formats, converted to children once when a week is opened. |
| `meal_defaults`, `shop_defaults`, `supermarket_pref` | Eating and shopping preferences. |
| `feedback_results`, `feedback_history`, `eat_feedback`, `session_feedback_all`, `body_feedback`, `meas_feedback`, `health_feedback`, `health_fb_<person>` | AI feedback per person/section, with conversation threads. |
| `qa_history`, `help_history` | Chat and Help conversations per person. |
| `user_colour_<p>`, `user_mood_<p>`, `daily_mood_<p>`, `journal_<p>`, `wellbeing_flags_<p>`, `rag_health_hash_<p>` | Per-person settings and entries. |
| `custom_exercises`, `custom_meas_types`, `custom_med_names`, `custom_blood_tests` | User-added types. |
| `companion_energy` | `{ initial, balance, spent, pct, depleted, needsCalibration, calibratedAt, ledgerAtCalibration, keyStatus, lastCheck }` |
| `ai_usage` | `{ total: { n, in, out, cw, cr, cost }, days: { "YYYY-MM-DD": { "<feature>": { n, in, out, cw, cr, cost } } } }`, kept 120 days. **Counts only, never content.** |
| `tracker/<id>` (object node) | Feedback/admin entry: `{ id, created, updated, version, env, account (masked), person, kind, text, category, status, priority, note, ref, source }`. Plan entry `tracker/plan_<id>`: plus `planId, title, phase, tokenPct, version, planNotes, order` (plan fields overwritten on sync; `note` kept). |
| `feedback_email` | Admin setting: where Send Feedback emails go (empty = Tracker only). |
| Admin configuration keys | Service settings kept by the admin; not listed in this public document. |

**Structured photo results (photos themselves are never stored):**
- `progressPhotos[]` (Body balance): `{ date, week, pose, scores: { <region>: 1–5 }, notes, flags, summary }`. Regions are defined in `bodyBalance.js`.
- `bodyPhotos[]` (Body Type Photos): `{ date, name, type }` plus the analysis text. Kept to the last 20.
- Measurement and portion photo checks keep only the values the person confirms.

**Writes:**
- `saveData` writes the whole `dashboard:data`.
- Children are written per week document.
- `ai_usage` uses a transaction.
- Tracker entries are written per entry.
- Every change must stay readable by the released prod version ([ADR 0002](adr/0002-shared-database-backward-compatible-changes.md)).


### 3a. Calorie model fields and flow (v2.17.1; goals v2.18.0)
Design: [design/CALORIES.md](design/CALORIES.md). All per person under `dashboard:data.<person>`; everything else is derived on the fly, never stored.

| Field / input | Where it comes from | Used for |
|---|---|---|
| `body.weight[]` (stone), `body.bodyFat[]` (%) | Weigh-ins (📋 Record, 📷 Upload) | BMR inputs: lean mass from the average of the last 3–4 weigh-ins with body fat |
| `profile` height, date of birth / age, sex | My Profile | Mifflin-St Jeor fallback; stride (height × 0.415) for the step allowance |
| `body.<metric>[].note`, `measurements.<part>[].note` | My Notes on Record / Open → Edit | Body-record notes (`bodyNotesCtx`) in `getCrossSectionCtx` → every companion |
| `calorieSettings.deficitPct` | Calorie card → Change deficit (0–40, default 20) | Goal = baseline × (1 − deficit %), floored at `safeMinimum(bmr, male)` = max(90% of BMR, 1,200 / 1,500 kcal) (v2.17.2) |
| `calorieSettings.adjPct`, `adjHistory[]` | Change adjustment (50–150, default 100) or an accepted R5 suggestion | Credit × adjustment % |
| `dailyActivity[date] = { steps, source, at }` | Google Health sync (`mergeSteps`) | Steps above the step allowance; 👣 line in My Exercise |
| `googleDaily[date] = { kcal, at }` | Google Health sync (`mergeDaily`) | Total-burned mode: credit = total − baseline |
| exercise `type` → MET (`MET` in `calories.js`), session minutes or sets × 3 | My Exercise logs for that date's weekday and training week | Exercise credit = (MET − 1) × kg × hours |
| Step allowance | Derived: steps equivalent of 0.15 × BMR − 10% of goal, clamped 2,000–3,500 | Shown as "Your first ~N steps are already in your goal" |

Older `calorieSettings.r6Active` and `deficit` (kcal) are removed once on load by `stripOldCalorieSettings` (`src/lib/cleanupCore.js`, v2.17.2; idempotent, nothing else touched). `weekSoFar` skips days with no food logged (`logged: false`, `notLogged` count).

| `goal = { id, months?, targetKg?, recommendedKg?, targetSource? (recommended \| own, v2.18.1), setAt, startKg, dismissed? }` (v2.18.0) | Goal setup (Home → My Profile → Change my goal) | Aim, pace, progress vs pace, companions' context, suggestions |
| `profile.activityLevel` (`sitting` \| `feet` \| `very`), `profile.weightKg` (only when there are no weigh-ins) | Goal setup | Body burn on days without step data (× 1.15 / 1.3 / 1.45); BMR fallback weight |
| `healthConditions` (text) | My Health → My conditions, or the goal setup | Required for "Support my health"; nutrient priorities; every companion |

**Flow (v2.18.0):** `dayTable(p, date, weekDoc)` → `{ ready, burn, aim, exercise: { planned, actual, mode }, goal: { planned, actual }, eating: { planned (snapshot kcal), actual (stored nutrition) }, onTrack, floored }`, built on `bmrOf`, `planOf(p, now, goalKcal)` (step allowance from the goal-based daily goal), `exerciseOn`, `stepsOn`. `deficitPct` is internal only (no user control). **Earlier flow (v2.17):** `planOf(p)` → `{ bmr, method, estimate, baseline, deficitPct, goalRaw, goal, minimum, floored, stepAllowance, adjPct … }`; `dayCredit(p, date, plan)` → `{ mode: total|parts, steps, exercise, credit }`; `dayBudget(p, date, foodKcal)` → goal, food, credit, left. **Displayed** by `CalorieCard` on Home (`WeekSoFar`, today) and on each My Eating day; `kcalLimit` gives My Eating's daily limit (goal + credit); `weekSoFar(p, doc, now)` drives the Plan vs Actual card.

## 4. AI call map
- **Common settings:**
  - Every request carries the medication safety rule (`safety.js`), except the daily energy ping, which sends no data.
  - Every call goes from the browser to the Anthropic Messages API with model `claude-sonnet-4-6`.
  - Each request has a `max_tokens` cap set per feature.
  - Every reply passes through the fetch wrapper, which records token counts in the ledger.
- **Photos:** shrunk first and never stored. Photo replies carry recognition flags (`isFood`; `readable` / `matchesPart`; `isPerson` / `isFullBody` / `matchesPose`). A failed check disables Confirm/Save and nothing is saved.

| Where | Calls |
|---|---|
| `App.jsx` | Home check-in feedback; eating day and week feedback (eaten vs planned); thread replies; Chat (person's data as context); Help (app guide as a **cached** system prompt); body-composition screenshot reading; RAG re-rating; daily energy ping (at most once a day). |
| `sections/Eating.jsx` | Food lookup and classification; bulk paste add; recipe totals; Update Item recalculation; 📷 Snap and portion photo checks (first check at temperature 0; Re-check is an independent deep dive); Help Me with What to Eat; Food Checker; meal suggestions. |
| `sections/Exercise.jsx` | Exercise guides; warm-up/cool-down; session feedback and replies. |
| `sections/Body.jsx`, `BodyBalance.jsx`, `components/MeasureSnap.jsx` | Body and measurement feedback; Body balance check (structured scores); measurement reading from a photo. |
| `sections/Home.jsx` | Body Type Photos analysis; Home helpers. |
| `sections/Health.jsx`, `Shop.jsx` | Health feedback and document reading; shopping photo and list helpers. |

Replies are parsed defensively. Cut-off or unreadable replies are reported to the person, never shown as if complete. Ratings come from code (`rag.js`), never from the AI.

## 5. Patterns to keep
- **Open pattern:** saved things open read-only. Edit → Save/Cancel; Remove (take out of a week/meal/history) or Delete (permanently delete a list item/type) sit inside the form. Buttons follow the shared colours in `styles.js`.
- **Person safety:** per-person loads ignore stale results after a person switch.
- **Eating:** screens read the children; the parent lists change only through Update Lists.
- **No secrets in code:** settings that vary are admin settings in the database; credentials for automation are GitHub secrets ([ADR 0008](adr/0008-automation-via-github-secrets.md)).
- **Docs:** every user-visible change updates `APP_GUIDE.md` (read live by Help).

## 6. Tests
See [TEST_STRATEGY.md](TEST_STRATEGY.md).
- **How they run:** Playwright with the local Firebase emulator (seeded with synthetic data from `scripts/make-fixture.mjs`; the real backup only by opt-in) and a mocked AI (`tests/mock-ai.js` plus per-test mocks).
- **Per version:** each version has its own spec (`tests/v2xx.spec.js`), plus feature specs (eating, exercise, backup, people, pwa, env-build, visual).
- **Pure helpers** (`rag`, `children`, `plan`, `measureReading`, `bodyPhotoCheck`, `debugLog`) are tested directly.
- **Prod compatibility:** checked on demand against the released version.
- **Security (v2.16.1):** a Content-Security-Policy meta tag is added to every page by the `csp()` plugin in `vite.config.js` (allowed hosts in `CSP_HOSTS`; inline scripts only by hash; the dev server adds the local emulators). No component renders raw HTML (`LoadingDots`, `setPlainNote`). `tests/v2161.spec.js` injects script through an AI reply and a food name.
