# Play requirement P1: release DEX size and R8 (night run 20–21 Dec 2026, Coder)

Deadline: 15 Feb 2027. Play's new limit is 10 MB of DEX in the release bundle.

## Measured (local release build of `build` @ 2309e8b, v2.149.0; unsigned, never uploaded)

| | Before (no R8) | After (R8 + resource shrinking) |
|---|---|---|
| DEX | **16.15 MB** (classes.dex 7.75 MB + classes2.dex 8.40 MB) | **5.25 MB** (one classes.dex) |
| Whole AAB | 9.5 MB | 7.5 MB |

So the app was over the limit, and R8 brings it well under.

## The change (v2.150.2, on `build`)
- `android/app/build.gradle`, release: `minifyEnabled true`, `shrinkResources true`, `proguard-android-optimize.txt`.
- `android/app/proguard-rules.pro` keeps these whole: Capacitor core, our own plugins (age signals, App Check, app info, app lock, share) and MainActivity, the official plugins (app / app links, filesystem, share, text zoom), Health Connect (@capgo/capacitor-health + the Health Connect client), Play Billing (@capgo/native-purchases + billingclient), Google sign-in (@capgo/capacitor-social-login + androidx.credentials + googleid), Play Age Signals, App Check, biometric.
- Checked in the built DEX: all 13 plugin classes are present under their original names.
- R8 printed warnings that the plugins' Kotlin is newer than this R8 (AGP 8.13.0) can read. Their packages are kept whole, so this is low risk, but it's why the phone check below matters.

## What JC must check on the phone after the next internal upload (R8 can break things only at run time)
**Uploaded 22 Dec 2026: versionCode 1021 (v2.151.3), run 51060152567, AAB 7.44 MB.**

**Result (JC, 22 Dec, Architect 13:20): PASSED on 1021.** Items 1–3, 5, 6, 8–10 OK. Item 4 (app lock) and item 7 (share) not applicable on that build: app lock is build-only, and JC looked for share on the shopping list, which has none. **Play P1 (DEX rule, 15 Feb 2027) is done.** Still unproven at run time: app lock with R8 (`androidx.biometric` is kept), and the outgoing share sheet (`@capacitor/share`, used only by the pilot GP summary). Check both on the first Play build with those switches on.
1. The app opens, and the footer shows the new version.
2. **Sign in with Google** works (sign out first, then sign back in).
3. The **sign-in email link** opens the app (App Links).
4. **App lock** (only on a build with app lock switched on; it is build-only today, flag `useAppLock`): lock, then unlock with fingerprint or PIN.
5. **Health Connect**: Settings → Connections → Details shows steps and weigh-ins; tap **Sync now**.
6. **My Plan**: the plan list and prices load. Don't buy anything; just open it.
7. **Share** (only on a build with pilot features on: My Health → GP prep → share the PDF opens the Android share sheet; prod has no outgoing share). On prod instead: share a photo from the Gallery **into** Lifecare and check the app picks it up.
8. **Text size**: the app follows the phone's font size.
9. Press the Back button on a few screens, and close and reopen the app.
10. Send Feedback with a screenshot.

If anything fails: tell the Coder which step. The quick fallback is `minifyEnabled false` (one line), and the next upload is back to today's build.
