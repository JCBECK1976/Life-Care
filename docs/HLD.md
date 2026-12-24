# Lifecare Companion™ — High-Level Design (HLD)

Draft 1.1, 13 Nov 2026 (prod v2.15.1; Architect review applied). Public document. It describes **what the system is made of and how the parts work together**. Security architecture, threat model, access control detail and data-protection assessment are in the private SAD and DPIA (vault), not here. The low-level design is [LLD.md](LLD.md).

## 1. Purpose and scope
Lifecare Companion is a personal **wellness** companion (not a medical device) for a household. It brings together exercise logs, eating plans and food ratings, body composition and measurements, health notes, mood and journal. An AI "Companion" turns that data into feedback, answers questions and checks photos.
Current users: JC and Becks. The design anticipates more users (Steps 3–5 in `MIGRATION_BRIEF.md`), but nothing here assumes them yet.

## 2. System context
```
 Phone / desktop browser (installable PWA)
   │  React app (static files)            ── GitHub Pages: /Life-Care/ (prod) · /beta/ · /build/
   │
   ├── Google sign-in ─────────────────── Firebase Authentication
   ├── reads / writes data ───────────── Firebase Realtime Database (one data root per environment)
   ├── AI requests ────────────────────── Anthropic Messages API (claude-sonnet-4-6)
   └── product search ─────────────────── Open Food Facts (public, no personal data sent)
 GitHub Actions: build + deploy all three environments; nightly encrypted backups, Build refresh, smoke tests, tagging (live since 13 Nov)
```
There is **no application server**: the app is static files; data lives in Firebase; AI calls go from the app to Anthropic.

## 3. Environments and release flow
| Environment | URL path | Data root | Who |
|---|---|---|---|
| Build | `/Life-Care/build/` | `data_build` (a copy of real data, refreshed nightly once automation is on) | Architect checks every change |
| Beta | `/Life-Care/beta/` | `data` (real data, shared with prod) | JC tests before release |
| Prod | `/Life-Care/` | `data` | JC and Becks, daily |

- Source changes go **build → beta → main** by pull request; only main's workflow deploys, and every deploy rebuilds all three environments (`scripts/build-pages.sh`).
- The data root is written into each bundle at build time (`VITE_DATA_ROOT`), and a check (`scripts/check-pages.mjs`) stops a prod/beta bundle that refers to the build copy.
- Because beta and prod share real data, every change must be **backward compatible** with the released prod version (a prod-compatibility test runs the released version against new data shapes before a beta PR).
- Versions: `v2.X.0` feature/layout, `v2.X.Y` fix; beta shows `-beta.N`, build `-build.<sha>`. See [CHANGELOG](CHANGELOG.md).

## 4. Application structure
- **Vite + React 18**, one bundle. `src/App.jsx` holds shared state and loads data; each tab is a section component (`src/sections/`: Home, Body, Exercise, Eating, Shop, Health, Settings, Data tools). Shared UI is in `src/components/` (e.g. `OpenForm`, `HistoryRows`, `MeasureSnap`, `Tracker`), logic in `src/lib/`.
- **The Open pattern** is the standard for anything saved: a row with key data and **Open** → a read-only form → Edit/Save, with Remove (take out of a week/meal/history) or Delete (permanently delete a list item or type) inside the form. Button colours are standard across the app.
- **Start-up:** after sign-in the app loads the dashboard record, then reads all other keys **in parallel** (since v2.14.0) and the current and four past eating weeks.
- A minimal service worker makes the app installable and receives images shared from other apps (Android share target). It does not cache the app.

## 5. Data model (Realtime Database)
Each environment has one root (`data` or `data_build`). Values are mostly JSON strings under flat keys.

| Area | Keys (examples) | Content |
|---|---|---|
| People and their records | `dashboard:data` | Per person: profile, exercises by day (with weekly progress entries and per-set weights/reps), body composition history, tape measurements, health profile, body balance results. Plus shared config (training start, week). |
| Food lists (parents) | `custom_breakfasts`, `custom_lunches`, `custom_meals`, `custom_snacks`, `custom_desserts`, `custom_drinks` | The household's food items with nutrition, rating (RAG), type and ingredients. |
| Eating (children) | `eat_children:<person>:<Sunday>` | One document per person per week: dated **child** selections. |
| Feedback and chats | `feedback_results`, `eat_feedback`, `session_feedback_all`, `body_feedback`, `qa_history`, `help_history`, … | AI feedback and conversation threads. |
| Personal settings | `user_colour_<person>`, `user_mood_<person>`, `journal_<person>`, … | Per-person preferences and entries. |
| AI usage | `ai_usage` | Token **counts** per day and feature, plus a running cost total. No content. |
| Tracker | `tracker/<id>` | Feedback, Defect and Feature entries (text only). |

**Parent / child eating model (v2.6.5).** A food list item is the **parent**. Choosing it for a meal creates a **child** for that date and slot, with its own snapshot of the parent's nutrition, its own portion (factor, photo-checked values or AI-recalculated "changes"), its own nutrition and its own rating. Editing or deleting a parent never changes past meals; changing a meal never changes the parent. Week and frequency rules ("already 3 times this week") count children. Rating rules (D11) are code (`src/lib/rag.js`), not AI.

**Eating lists per portion (v2.19.0, [design/EATING_LISTS.md](design/EATING_LISTS.md), [ADR 0015](adr/0015-eating-lists-per-portion.md)).** Every list item and meal stores nutrition **per portion** with a portion description ("1 portion = ¼ jar (88 g)"); packaged / Open Food Facts items keep per-100 g source data and an editable portion size, and per-portion values are derived in code. Meal drop-downs show only items already in that list; **"+ Not in my list?"** opens **Update Lists** (Add single item · Build a meal · Create my own item) and returns to the slot with the item selected. **Build a meal** = Σ components ÷ serves, in code. **Create my own item** is a clarifying AI conversation (JSON schema, retries, validation and a plausibility check; never a dead end). An idempotent migration adds portion descriptions and flags recipes without servings ("Check me — confirm portions").

## 6. AI flows
All AI calls use the Anthropic Messages API with `claude-sonnet-4-6`.

| Flow | Input | Output | Notes |
|---|---|---|---|
| Feedback (Home check-in, session, eating day/week, body, measurements, health) | The person's relevant data and recent conversation | Structured feedback (JSON) + a conversation thread | Eating feedback knows eaten vs planned. Replies that are cut off or unreadable are reported, never silently shown. |
| Chat and Help | Question + context (Chat: the person's data; Help: the app guide) | Answer | Help's guide is sent as a **cached** system prompt. |
| Food rating and recalculation | Item name/ingredients, portion, changes | Nutrition values | Ratings then come from rules in code. Recalculations are checked for plausibility. |
| Create my own item / recalculate an edited item (v2.19.0) | The person's description and answers | A question, or one item's nutrition **per portion** (JSON) | Clarifying conversation (≤ 3 questions); malformed or implausible replies retried twice, then a friendly question. |
| Photo checks (📷 Snap, Food Checker, Help Me Eat, measurement Snap, Body Type Photos, Body balance) | A photo, **shrunk before sending** (≤ 1568 px), optional description | Values, assessment or structured scores | **Images are analysed and then discarded: never stored**, not in the database, not in backups. Only the result is kept. A Re-check is an independent second look. |
| Energy check | A minimal request, at most once a day | OK / error | Drives the Companion Energy status. |
| Google Health sync (R4, v2.16.2; steps v2.17.1) | Each person's own Google account: daily total calories burned and daily steps | Stored per day; used for the activity credit (below) | Not an AI call. The Google token stays on the device, never in the database. |
| Activity adjustment suggestion (R5) | Weight trend vs food eaten over a few weeks | A suggested activity adjustment % with a reason | The person accepts or declines; nothing changes on its own. |

Every reply's token counts go to the **AI usage ledger**; Companion Energy is the ledger's spend since the admin last set the balance to 100%.

## 6a. Person goals, calorie model, Planned vs Actual and body-record notes (v2.17.1–v2.18.0)
Full design: [design/CALORIES.md](design/CALORIES.md) · decisions: [ADR 0013](adr/0013-calorie-model.md), [ADR 0014](adr/0014-person-goals.md). Pure calculations in code (`src/lib/calories.js`, `src/lib/goals.js`), not AI.
- **Person goal (v2.18.0):** one of five goals (healthy body weight · maintain · build fitness & strength · grow to a healthy lifestyle · support my health), with a timescale for weight goals and safety limits (≤ 1% body weight/week, gap ≤ 25% of body burn, never below the safe minimum, target never below BMI 18.5). **Mandatory setup** (goal, sex, age, height, weight, activity level) before any calorie goal is shown.
- **Daily goal = Body burn + Aim + Exercise.** Body burn = BMR (Katch-McArdle from lean mass; labelled estimates as fallback) × 1.15 on days with step data, else × the activity level (1.15 / 1.3 / 1.45). Aim from the goal. Exercise net of resting: device total − body burn, or steps above the allowance + logged exercise (MET); × the activity adjustment % (R5). Never below the safe minimum (max(90% BMR, 1,200 F / 1,500 M)).
- **One goal everywhere:** Home **Today** table (Planned | Actual: body burn, aim, exercise, goal, eating, on track; Week to date; earlier days; footnote), each My Eating day and the week view, and every AI prompt. Fixed per-person kcal targets removed.
- **Companions** receive the goal, timescale, pace and progress, frame feedback by it, and may only suggest a goal change.
- **My Notes on body records:** a note on each weigh-in and measurement, sent as context to every Companion that sees body data.
- Wellness guidance, not medical advice ([Intended use](legal/INTENDED_USE.md)).

## 7. Feedback, Defect & Feature tracker
💬 Send Feedback saves an entry (time, version, environment, masked account, person, text; *Feedback / New*) and, only if the admin has set a feedback email address, opens the phone's email app pre-filled (the person presses Send there; v2.14.1/v2.14.3). The admin triages entries in Settings → 📝 Tracker (re-categorise, status, priority, note, ref) and can add Defects and Features directly. Admin features (Settings sections, Tracker, Data tools) are a convenience view for the app owner, not an access control. Approved items get IDs in [backlog/](backlog/), which is the planned record. The **plan** (`docs/plan.json`, every item with phase, status, priority and Token %) is published with each main deploy as `/Life-Care/plan.json`; opening the Tracker loads it and updates its items by id (the admin's notes are kept, feedback is untouched).

## 8. Privacy principles
- **Minimum data:** only what the features need. Photos are never stored; the AI usage ledger and the tracker hold no images; the tracker stores a masked account.
- **Purpose:** the data is used only to give the household feedback and guidance; it is not shared or sold.
- **Processors:** Firebase (Google) stores data and handles sign-in. Anthropic processes AI requests, currently in the US under Anthropic's Data Processing Addendum. GitHub hosts the static app and the private, encrypted backups.
- **Planned (before pilot users):** AI processing moves to the EU. Requests will go through a server proxy in an EU region (Cloud Function) to Claude on Google Cloud Vertex AI's EU endpoint, which also removes the API key from the app (plan G4 / SAD-A1).
- **Separation:** test changes run on the Build copy. The Build copy is limited to JC and Becks: the nightly refresh refuses to copy if the data holds anyone else. Before pilot users, test areas use only consenting users' data or anonymised data.
- **Backups:** full snapshots, encrypted before they leave the runner, stored only in a private repository; never in this public repository (`.gitignore` blocks backup/export file names).
- **Wellness, not medical:** the Companion never gives medical advice; health data adds context to feedback only.
The full assessment is the DPIA (private).

## 9. Quality, operations and constraints
- Tests and checks: see [TEST_STRATEGY.md](TEST_STRATEGY.md).
- Releases only after JC has tested beta; rollback = revert the release merge on main, so the previous v2 release redeploys. (The old v1.374.2 single-file fallback was removed in v2.14.2; it remains in git history at tag `legacy-v1.374.2`.)
- Automation (live since 13 Nov 2026): nightly encrypted backup to a private repository, nightly Build refresh, post-deploy smoke test, release tagging. The backup encryption key is never stored alongside the backups.
- Personal-data gate (v2.154.3): every push/PR to build, beta and main is scanned for secrets (gitleaks) and personal data (scripts/pii-scan.mjs) before it can merge.
- Constraints: one bundle (no code splitting yet; lazy-loaded sections trialled on wip/perf-lazy: −33 % first download, not landed); no offline data; Realtime Database values are mostly JSON strings (one key per area), so a save writes the whole area.

## 10. Related documents
[LLD.md](LLD.md) · `APP_GUIDE.md` (user guide, read live by Help) · [CHANGELOG](CHANGELOG.md) · [backlog](backlog/) · `MIGRATION_BRIEF.md` · private: SAD (incl. threat model), DPIA, SDD.
