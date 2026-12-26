# Capacitor 8.x patch updates: phone check for JC (wip/capacitor-8.7)

These are patch updates within the same major version. On this branch: `@capacitor/core`, `android`, `ios` and `cli` 8.5.3 → 8.7.2; `app` 8.1.3; `filesystem` 8.1.7; `share` 8.0.4; `text-zoom` 8.0.2; `@capgo/capacitor-health` 8.11.14 → 8.14.1; `@capgo/native-purchases` 8.9.17 → 8.11.2.
Already checked by the Coder: the full test gate, and an Android release bundle compiled locally (unsigned, not uploaded).
Not checked: anything on a real phone. That is this list.

**How:** once the Architect has put it on build, run "Android → Play internal testing" and update the app from Play on your phone. About 10 minutes.

| # | Check | What you should see | OK? |
|---|---|---|---|
| 1 | Open the app (first open after the update) | The usual start. The footer shows the new version. | |
| 2 | **Sign in**: sign out (Settings), then sign in with Google | Google's account picker, then your Home page | |
| 3 | **Health Connect**: Settings → Connections → Details | Steps line with today's time; no "not connected" | |
| 4 | My Body → Weigh In | Today's weigh-in from Health Connect, if your scales sent one | |
| 5 | **Purchases screen opens**: Settings → your plan card → Upgrade (only if switch 7 is on for you; otherwise skip) | Google Play's sheet opens. **Press back: do not buy.** | |
| 6 | **App lock**: Settings → turn on "Lock the app" | Your phone's fingerprint/PIN prompt; then it's on | |
| 7 | App lock: leave the app, open the app switcher | A plain screen, not the app (Android 13+) | |
| 8 | App lock: come back to the app | The lock prompt; after it, the page you left | |
| 9 | Share (only if My Health shows the GP summary; otherwise skip): **Share / PDF** | Android's share sheet | |
| 10 | Text size: your phone's font size bigger | The app's text follows | |

If any line is wrong: write the number and what you saw. The branch stays off build until all 10 are OK.
