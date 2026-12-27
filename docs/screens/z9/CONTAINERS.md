# Z9 container inventory: every container and its layer (v2.156.2, wip/z9)

Layers are defined once in `src/constants/layers.js` (`layer(name, style)`), and every container carries `data-layer`.

| Layer | Look |
|---|---|
| L1 Section card | white, rounded, card shadow (change 3) |
| L2 Theme container | theme tint `--lc-light` + `--lc-light-border`, rounded, card shadow |
| L3 Content area | white, rounded, card shadow (stat tiles, charts, list rows, view cards, opened panels) |
| form | #f1f5f9, rounded, 1px #e2e8f0, white fields, form shadow (change 8) |
| info | `--lc-note-bg`, no shadow |


## 1. On screen (runtime audit, Slate, 412 px, every state the harness opens)

Audit: 466 container boxes across all states; **0 without a layer**. A container = a div/section/details/form/li/table at least 100×24 px with its own background, border or shadow.

Not counted, by design: buttons, fields and segmented choices (`data-field`), the header band and tab bars (R4), status/alert messages, and fixed overlays (listed in section 3). The same container in several states is listed once (the first state it appears in).

| Screen | Container (testid or first text) | Layer | First seen in state |
|---|---|---|---|
| Home | energy-box | L3 | Home--feedback-history |
| Home | "Good evening, JC" | L1 | Home--feedback-history |
| Home | "My Mood" | L1 | Home--feedback-history |
| Home | "My Day" | L1 | Home--feedback-history |
| Home | "My Eating" | L2 | Home--feedback-history |
| Home | "My Exercises" | L2 | Home--feedback-history |
| Home | today-card | L3 | Home--feedback-history |
| Home | "My Journal" | L1 | Home--feedback-history |
| Home | "Journal Entry" | L2 | Home--feedback-history |
| Home | fb-card-home | L3 | Home--feedback-history |
| Home | fb-box-home | L2 | Home--feedback-history |
| Home | "Generated 25 Oct" | L3 | Home--feedback-history |
| Home | "My Profile" | L2 | Home--profile |
| Home | my-goal | info | Home--profile |
| Home | my-target | L3 | Home--profile |
| Home | training-style | L3 | Home--profile |
| Home | "JC" | info | Home--profile |
| Home | fb-card-plan | L3 | Home--profile |
| Home | fb-box-plan | L2 | Home--profile |
| Home | daily-nutrition | info | Home--profile |
| Home | "Calories" | L3 | Home--profile |
| Home | "Protein" | L3 | Home--profile |
| Home | "Sat Fat" | L3 | Home--profile |
| Home | "Added Sugar" | L3 | Home--profile |
| Home | "Fibre" | L3 | Home--profile |
| Home | "Body Composition" | info | Home--profile |
| Home | "Target Weight" | L3 | Home--profile |
| Home | "Body Fat" | L3 | Home--profile |
| Home | "Waist" | L3 | Home--profile |
| Home | "Visceral Fat" | L3 | Home--profile |
| Home | privacy-box | info | Home--profile |
| Home | "😊" | L3 | Home--recent-entries |
| Home | "Send Feedback" | form | Home--send-feedback |
| Home | "My Body Stats" | L1 | Home--setup-tab-2 |
| Home | "Weight" | L2 | Home--setup-tab-2 |
| Home | "Weight" | L3 | Home--setup-tab-2 |
| Home | "Body Fat %" | L3 | Home--setup-tab-2 |
| Home | "Muscle Mass" | L3 | Home--setup-tab-2 |
| Home | "Muscle Rate %" | L3 | Home--setup-tab-2 |
| Home | "Subcut Fat %" | L3 | Home--setup-tab-2 |
| Home | "Body Water %" | L3 | Home--setup-tab-2 |
| Home | "Bone Mass" | L3 | Home--setup-tab-2 |
| Home | "BMR (kcal)" | L3 | Home--setup-tab-2 |
| Home | "Body Age" | L3 | Home--setup-tab-2 |
| Home | fb-card-body | L3 | Home--setup-tab-2 |
| Home | fb-box-body | L2 | Home--setup-tab-2 |
| Home | "Sunday" | L1 | Home--setup-tab-3 |
| Home | "~3 min" | L2 | Home--setup-tab-3 |
| Home | ex-session-feedback-card | L3 | Home--setup-tab-3 |
| Home | fb-box-session | L2 | Home--setup-tab-3 |
| Home | day-summary | L2 | Home--setup-tab-4 |
| Home | "Daily Eating Tracker" | L2 | Home--setup-tab-4 |
| Home | "🍽 Help Me with What to Eat" | info | Home--setup-tab-4 |
| Home | eat-day-feedback-card | L3 | Home--setup-tab-4 |
| Home | fb-box-eat-day | L2 | Home--setup-tab-4 |
| MyBody | "My Body Measurements" | L1 | MyBody--add-measurement |
| MyBody | "✎" | L2 | MyBody--add-measurement |
| MyBody | meas-row | L3 | MyBody--add-measurement |
| MyBody | "" | L2 | MyBody--add-measurement |
| MyBody | "Add Body Measurement" | form | MyBody--add-measurement |
| MyBody | fb-card-measure | L3 | MyBody--add-measurement |
| MyBody | fb-box-measure | L2 | MyBody--add-measurement |
| MyBody | meas-panel | L3 | MyBody--measurement-log |
| MyBody | "JC" | form | MyBody--measurement-log |
| MyBody | "My Body Stats" | L1 | MyBody--page |
| MyBody | "Weight" | L2 | MyBody--page |
| MyBody | "Weight" | L3 | MyBody--page |
| MyBody | "Body Fat %" | L3 | MyBody--page |
| MyBody | "Muscle Mass" | L3 | MyBody--page |
| MyBody | "Muscle Rate %" | L3 | MyBody--page |
| MyBody | "Visceral Fat" | L3 | MyBody--page |
| MyBody | "Subcut Fat %" | L3 | MyBody--page |
| MyBody | "Body Water %" | L3 | MyBody--page |
| MyBody | "Bone Mass" | L3 | MyBody--page |
| MyBody | "BMR (kcal)" | L3 | MyBody--page |
| MyBody | "Body Age" | L3 | MyBody--page |
| MyBody | fb-card-body | L3 | MyBody--page |
| MyBody | fb-box-body | L2 | MyBody--page |
| MyBody | "Body Composition" | L1 | MyBody--weigh-in-form |
| MyBody | "Body Composition" | form | MyBody--weigh-in-form |
| MyBody | body-metric-panel | L1 | MyBody--weight-progress |
| MyBody | "Weight (st)" | L3 | MyBody--weight-progress |
| MyEating | "Sunday" | L1 | MyEating--add-dinner-sheet |
| MyEating | day-summary | L2 | MyEating--add-dinner-sheet |
| MyEating | "Daily Eating Tracker" | L2 | MyEating--add-dinner-sheet |
| MyEating | "🍽 Help Me with What to Eat" | info | MyEating--add-dinner-sheet |
| MyEating | eat-day-feedback-card | L3 | MyEating--add-dinner-sheet |
| MyEating | fb-box-eat-day | L2 | MyEating--add-dinner-sheet |
| MyEating | "🍽️ My Eating Lists" | form | MyEating--adding-for |
| MyEating | update-lists | info | MyEating--adding-for |
| MyEating | return-to | L3 | MyEating--adding-for |
| MyEating | "Search your lists, common foods an" | L3 | MyEating--adding-for |
| MyEating | "Copy Sunday's selections to:" | form | MyEating--copy-day |
| MyEating | "My Week" | L1 | MyEating--copy-week |
| MyEating | week-summary | L2 | MyEating--copy-week |
| MyEating | "Copy this week's day selections to" | form | MyEating--copy-week |
| MyEating | "⏱ Quick Prep Days" | info | MyEating--copy-week |
| MyEating | "Set Defaults" | L2 | MyEating--copy-week |
| MyEating | fb-card-eat-week | L3 | MyEating--copy-week |
| MyEating | fb-box-eat-week | L2 | MyEating--copy-week |
| MyEating | "Sunday — Nutrition Overview (g)" | L2 | MyEating--day-breakdown |
| MyEating | "Generated 1 Nov for JC" | L3 | MyEating--show-feedback |
| MyEating | "Week — Nutrition Overview (g)" | L2 | MyEating--week-breakdown |
| MyEating | "Weekly Percentage of Recommendatio" | L3 | MyEating--week-breakdown |
| MyExercise | "Sunday" | L1 | MyExercise--add-exercise |
| MyExercise | "~3 min" | L2 | MyExercise--add-exercise |
| MyExercise | "Add Exercise" | L2 | MyExercise--add-exercise |
| MyExercise | ex-session-feedback-card | L3 | MyExercise--add-exercise |
| MyExercise | fb-box-session | L2 | MyExercise--add-exercise |
| MyExercise | "Friday" | L1 | MyExercise--day-fri |
| MyExercise | "✎" | L2 | MyExercise--day-fri |
| MyExercise | "Monday" | L1 | MyExercise--day-mon |
| MyExercise | "Saturday" | L1 | MyExercise--day-sat |
| MyExercise | "+ Add Exercise" | L2 | MyExercise--day-sat |
| MyExercise | "Thursday" | L1 | MyExercise--day-thu |
| MyExercise | "Tuesday" | L1 | MyExercise--day-tue |
| MyExercise | "Wednesday" | L1 | MyExercise--day-wed |
| MyExercise | ex-progress-panel | L3 | MyExercise--log-form-nofloat |
| MyExercise | "Logging for JC" | form | MyExercise--log-form-nofloat |
| MyExercise | log-target-box | info | MyExercise--log-form-nofloat |
| MyExercise | "📋 NOTES FROM LAST SESSION" | info | MyExercise--log-form-nofloat |
| MyExercise | session-quality | L2 | MyExercise--log-form-nofloat |
| MyExercise | "Leg Press Progress" | L3 | MyExercise--log-form-nofloat |
| MyExercise | "Leg Press Volume (kg lifted)" | L3 | MyExercise--log-form-nofloat |
| MyExercise | "Generated Sat 1 Nov for JC" | L1 | MyExercise--show-feedback |
| MyExercise | prog-open-form | form | MyExercise--viewed-entry-edit |
| MyExercise | prog-open-form | L3 | MyExercise--viewed-entry |
| MyHealth | gp | L1 | MyHealth--gp-prep |
| MyHealth | fb-card-health | L3 | MyHealth--gp-prep |
| MyHealth | fb-box-health | L2 | MyHealth--gp-prep |
| MyHealth | hrt | L1 | MyHealth--hrt |
| MyHealth | hrt-record-only | info | MyHealth--hrt |
| MyHealth | "My Medications" | L1 | MyHealth--med-edit |
| MyHealth | "Active Medications" | L2 | MyHealth--med-edit |
| MyHealth | med-edit-form | form | MyHealth--med-edit |
| MyHealth | "Stopped Medications" | L3 | MyHealth--med-edit |
| MyHealth | "Add Medication" | form | MyHealth--med-form |
| MyHealth | "My Health" | L1 | MyHealth--page |
| MyHealth | "My conditions" | L2 | MyHealth--page |
| MyHealth | symptoms | L1 | MyHealth--symptoms |
| MyHealth | symptoms-box | L2 | MyHealth--symptoms |
| MyHealth | "My Vital Observations" | L1 | MyHealth--tab-2 |
| MyHealth | "Record Vitals" | L2 | MyHealth--tab-2 |
| MyHealth | "My Bloods" | L1 | MyHealth--tab-4 |
| MyHealth | "Latest Results" | L2 | MyHealth--tab-4 |
| MyHealth | "2026-09-01" | L3 | MyHealth--tab-4 |
| MyShop | "My Shop" | L3 | MyShop--page |
| MyShop | "🛒 Choose My Supermarket" | L2 | MyShop--page |
| MyShop | "📷 Food Checker" | L2 | MyShop--page |
| MyShop | "My Shopping List" | L2 | MyShop--page |
| MyShop | "Weekly Defaults" | L3 | MyShop--weekly-defaults |
| Settings | "🎨 My Colour Theme" | L1 | Settings--page |
| Settings | connections | L1 | Settings--page |
| Settings | connections-web | info | Settings--page |
| Settings | go-live-switches | L1 | Settings--page |
| Settings | "🔑 API Keys" | L1 | Settings--page |
| Settings | "⚡ Companion Energy Level" | L1 | Settings--page |
| Settings | ai-usage | L1 | Settings--page |
| Settings | contact-email | L1 | Settings--page |
| Settings | debug-mode | L1 | Settings--page |
| Settings | data-links | L1 | Settings--page |
| Settings | firebase-info | L1 | Settings--page |
| Settings | github-info | L1 | Settings--page |
| Settings | tracker | L1 | Settings--page |
| Settings | docs-links | L1 | Settings--page |
| Settings | privacy-data-card | L1 | Settings--page |
| Settings | account-card | L1 | Settings--page |

## 2. In the code (every `data-layer` tag)

| File | Line | Container | Layer |
|---|---|---|---|

## 3. Not a layer (excluded on purpose)

| What | Where | Why |
|---|---|---|
| Header band, page tabs, person tabs | App.jsx header, tab bars | R4: the header and tabs do not change |
| Buttons, inputs, selects, segmented choices | everywhere | controls, not containers |
| Dialogs and bottom sheets | BottomSheet, ReviewItemOverlay, HelpPanel, ChatPanel, PrivacyPolicy, SetupGuide overlay | fixed overlays above the page; their own shadow (question for the Architect) |
| Toasts and status lines | UndoToast, Eating toasts, role=status/alert lines | messages, not containers |
| Dropdown lists | FoodSearch / pickers (overflowY auto) | attached to a field |
| Tinted strips inside a card | header strips < 40 px without border or shadow | part of their card |
| Sign-in, invite and onboarding pages | AuthGate, NativeSignIn, InviteScreen, Onboarding page background | full-page backgrounds; their cards are L3 |
