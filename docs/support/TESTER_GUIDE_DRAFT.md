# Lifecare Companion: tester guide (DRAFT, H7 — not for testers yet)

Draft by the Coder (night run 2, 24 Dec 2026), from the field log `TESTER_INSTALL_AND_HEALTH_CONNECT_LOG_2026-12-11.md`.
**GAP** marks what still needs a real phone rehearsal with JC (H7 needs JC). Screenshots: emulator + synthetic data only.

## 1. Install (Android, Google Play internal testing)
1. On your phone, sign in to Chrome with the Google account you gave us.
2. Open the **opt-in link** we send you (not the normal Play link — the app is invisible until you've opted in). Tap **Become a tester**.
3. Tap **Download it on Google Play** → **Install**.
   - "Something went wrong on our end": phone **Settings → Apps → Google Play Store → Storage → Clear cache**, then try again.
4. Open **Lifecare Companion** from your home screen.
- **GAP:** store listing (name, icon, short description) must be complete, or Play shows the package name and a blank icon.
- **GAP:** screenshot of the Play opt-in page (real phone only).

## 2. Sign in
1. The app opens on **Sign in or create your account**. Type your email and tap **Send link**.
2. Open the email on the **same phone** and tap the link. It should open the app and sign you in.
   - If the link opens in Chrome instead: **GAP** (App Links proof on a real phone, H3). Until then: long-press the link → Copy link address → paste it into the app's box.
3. Optional: **Settings → 🔐 Account → Lock the app** (fingerprint / face / PIN when it opens).
- Screenshot: sign-in screen (emulator). **GAP:** email-link tap on a phone.

## 3. Connect steps and weigh-ins (Health Connect)
In Lifecare: **Settings → Connections** → switch on steps (and weigh-ins) → allow the permissions Health Connect shows → **Apply**.
If it says no steps were shared, work down this list (Samsung phones):
1. Samsung Health installed, signed in, opened once.
2. Samsung Health → Settings → Privacy: **Consent to the processing of health and wellness data** ON.
3. Health Connect → App permissions → Samsung Health → write **Steps** (and Weight) ON.
4. Phone Settings → Apps → Samsung Health → Battery **Unrestricted**; not in Sleeping apps.
5. Health Connect → Data and access should show Steps. **The first share can take up to two days.**
6. Back in Lifecare → Settings → Connections → **Apply**.
Weigh-ins (smart scales): in the **scales app itself** (e.g. Fitdays) switch on its Health Connect sync and allow Weight and Body fat; use your own profile and weigh with your own phone nearby.
Stuck? **Settings → Connections → Having problems? Chat with your Companion.**
- **GAP:** Health Connect screenshots (real phone only); non-Samsung phones (Pixel, Google Fit) not yet rehearsed.

## 4. Your first week
- **Day 1:** finish the setup guide (profile, goal, colour). Home → **My Day** shows today's eating and exercise.
- **Each day:** log what you eat (My Eating), tick off exercise (My Exercise), weigh in when you like (My Body → Log, or automatically from your scales).
- **After a session:** add your comments and tap **My Companion Session Feedback**.
- **End of week:** look at My Body progress and the Home **Today** card (planned vs actual).
- **Tell us:** Home → **💬 Send Feedback** (it includes the screen and version; no health values are sent unless you type them).
- **GAP:** which plan testers get (Bronze/Silver/Gold) and what each can do — needs the Architect/JC.

## 5. What we need from you
- Problems: a screenshot + the version in the footer (e.g. v2.15x.x).
- Please don't send screenshots that show other people's information.
