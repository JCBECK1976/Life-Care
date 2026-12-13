# Tester install, sign-in and Health Connect: field log (11 Dec 2026)

First real install on a second household phone (Samsung Galaxy S21, Android, Samsung Health), done the way a tester would. Everything below actually happened; this is the evidence for the fixes in HANDOVER (Architect 11 Dec 23:15, batch H1–H7).

## 1. Install from Play (internal testing)
| Step | What happened | Cause | Fix |
|---|---|---|---|
| Opened the normal Play link | App not available | Internal testing only shows to accounts on the tester list that have accepted the invite | Tester guide must start with the **opt-in link** (Play Console → Internal testing → Testers → Copy link), opened in Chrome on the tester's Google account |
| Accepted invite, tapped Install | "Something went wrong on our end" | Google Play side; cleared by **Settings → Apps → Google Play Store → Storage → Clear cache** | Put in the tester guide as the first remedy |
| Play page | Showed package name "com.companionappsstudio.lifecare (unreviewed)" and a blank Android icon | Store listing not completed | Complete the main store listing (name, icon, short description) before any tester |

## 2. Sign-in (email link)
| Step | What happened | Cause | Fix |
|---|---|---|---|
| Entered tester's own Gmail | "This account isn't your household account" | Prod runs the single household account; screen didn't say which email to use | Sign-in screen must say which account to use (until individual accounts are switched on) |
| Tapped the link in the email | Opened in **Chrome** and signed in the website, not the app | Android App Links not verified (assetlinks.json / SHA-256 fingerprints not published) | H3: publish assetlinks, prove tap-to-open on a real phone |
| Workaround | Copy link address → paste into the app | Works but unacceptable for testers | Must not be needed after H3 |

## 3. Health Connect steps
| Check | Result |
|---|---|
| Lifecare permissions | Granted (steps, weight, body fat); read ran; "apps with steps today: none"; 0 days read |
| Health Connect → Data and access | "No data" |
| Health Connect → Data sources (Activity) | Samsung Health (1), the phone (2) listed, but no data |
| Samsung Health | Counting normally (3,379 steps today; weekly averages present) |
| Samsung Health → Health Connect | "Access allowed"; write permission for Steps ON |
| Samsung Health consent "processing of health and wellness data" | Was **OFF** (turned on during the session) |
| Tried | Clear/allow permissions again, force stop + reopen Samsung Health, battery Unrestricted / remove from sleeping apps, re-Apply in Lifecare |
| Outcome | Still "No data" in Health Connect at 23:01. Samsung Health had not shared anything with Health Connect. Not a Lifecare fault (Lifecare reads Health Connect correctly; on the other household phone it works). Possibly a Samsung Health delay before first sync; unresolved on the night. |

**Lesson:** a non-technical user will give up after one failure. The app must detect each of these states and tell the user exactly what to do, and offer help from the Companion.

## 4. Known Samsung / Health Connect checklist (for the Companion and the tester guide)
1. Samsung Health installed and signed in.
2. Samsung Health → Settings → Privacy: **Consent to the processing of health and wellness data** ON.
3. Health Connect → App permissions → Samsung Health → **write Steps** (and Weight) ON.
4. Phone Settings → Apps → Samsung Health → Battery **Unrestricted**; not in Sleeping / Deep sleeping apps.
5. Open Samsung Health once; Health Connect → Data and access should then show Steps. First share can be delayed.
6. Health Connect → Data and access → Steps → Data sources and priority: preferred source at the top.
7. Lifecare → Settings → Connections → Apply.

## 5. Follow-up 13 Dec (second phone)
- **Steps:** Samsung Health started sharing with Health Connect on its own about two days after its consent switch was turned on. Lifecare then read them with one Apply. Lesson: the first share can take a long time; say so plainly.
- **Weigh-ins:** Fitdays had Health Connect access ("Allowed") but had never written anything: Health Connect → Data and access showed no Weight at all. Fix: **in the Fitdays app itself**, switch on its Health Connect sync (Fitdays → Me/Settings → Health Connect / third-party sync, allow Weight and Body fat). Access in Health Connect alone is not enough.
- **Shared scales:** the scales send each reading to whichever phone has the scales app open nearby. In a household, a reading can land on the wrong person's phone (and so in the wrong person's Health Connect). Each person needs their own profile in the scales app, and should weigh with their own phone nearby.

## 6. Weigh-in checklist (for the Companion and the tester guide)
1. Scales app (e.g. Fitdays) installed on **your** phone, signed in to **your** profile.
2. In the scales app: switch on its **Health Connect** sync and allow **Weight** (and Body fat).
3. Health Connect → App permissions → the scales app: write Weight / Body fat ON.
4. Weigh with your own phone nearby and the scales app open; check the reading is in the scales app.
5. Health Connect → Data and access → Weight should now show it.
6. Lifecare → Settings → Connections → Apply.
