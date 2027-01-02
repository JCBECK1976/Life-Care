# Pilot invite emails — DRAFT for JC to approve (item 11)

From: **Lifecare Companion · Companion Apps Studio** <hello@companionapps.studio>
Reply-to: hello@companionapps.studio (so "reply to your invite email" reaches JC)
Words in [brackets] are filled in per tester. The logo sits at the top of both emails.

---

## A. Android version

**Subject:** You're invited to try Lifecare Companion

Hi [first name],

You're one of a small group invited to try **Lifecare Companion** before anyone else. It brings your eating, exercise, body and health records together, with a Companion that gives you feedback on them.

**Three steps on your Android phone:**

1. **Join the test:** [button: Join the Android test]
   Tap **Become a tester**, then **Download it on Google Play** and **Install**.
2. **Open Lifecare Companion** and tap **Continue with Google**, using **[invited email]**.
3. **Confirm your invite:** [button: Confirm my invite]
   Tap it on the same phone, after you've installed the app. It links your invite to your account.

This invite is just for **[invited email]** and works until **[date, 14 days on]**.

**New to the app?** Our one-page guide: [link: Getting started]
**Tell us what you think:** tap **💬 Send Feedback** at the bottom of the app, or just reply to this email.

Thank you for helping us make it better.
JC, Companion Apps Studio

*You're getting this because JC invited you to the Lifecare Companion pilot. If it wasn't meant for you, ignore it and nothing happens.*

---

## B. iPhone version

**Subject:** You're invited to try Lifecare Companion

Hi [first name],

You're one of a small group invited to try **Lifecare Companion** before anyone else. It brings your eating, exercise, body and health records together, with a Companion that gives you feedback on them.

**On your iPhone, in Safari:**

1. **Open your invite:** [button: Open Lifecare Companion]
   If it opens in another app, copy the link into **Safari**.
2. Tap **Continue with Google**, using **[invited email]**. Then confirm you're 18 or over and choose your privacy settings.
3. **Put it on your Home Screen:** tap **Share** (the square with an arrow), then **Add to Home Screen**, then **Add**. From then on, open Lifecare from that icon. It opens full screen, like an app.

This invite is just for **[invited email]** and works until **[date, 14 days on]**.

**New to the app?** Our one-page guide: [link: Getting started]
**Tell us what you think:** tap **💬 Send Feedback** at the bottom of the app, or just reply to this email.

Thank you for helping us make it better.
JC, Companion Apps Studio

*You're getting this because JC invited you to the Lifecare Companion pilot. If it wasn't meant for you, ignore it and nothing happens.*

---

## Notes for the Architect

- **Each personal link** carries a one-time invite code. Only a sign-in with the invited email can use it (the server checks), and it stops working after 14 days. **Resend invite** in admin makes a new code, and the old one stops working.
- **Android has two links** because the Play opt-in page can't carry our code. The invite list is by email anyway (item 9), so a tester who signs in with the invited email gets in without tapping "Confirm my invite". That link only applies the invite at once.
- **No health wording and no tracking pixels.** The emails have no open or click tracking (turned off in Resend).
