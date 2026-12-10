# Lifecare Companion™ — Privacy Notice

> **Pilot version — 14 November 2026.** For the invited pilot. A solicitor-reviewed version will replace it, and you will be asked to accept it again.

Last updated: 9 December 2026 (draft 1, steps and calorie model added for v2.17.1; goals for v2.18.0; health/body photo checks and barcode lookups for v2.78–v2.80; 9 Dec 2026: Health Connect steps and weigh-ins, calories burned no longer read; 10 Dec 2026: feedback screenshots and device details)

This notice explains what personal data Lifecare Companion collects, why, and what rights you have. It is written for the UK GDPR and the Data Protection Act 2018.

## 1. Who we are
Lifecare Companion is made by **Jan-Christian Zaluski, trading as Companion Apps Studio**. He is the **data controller**.
To contact us about your data, use the contact address shown in the app (Settings → Privacy Policy, or 💬 Send Feedback).

## 2. What data we hold
- **Your account:** the email address of the Google account you sign in with. We do not receive your Google password.
- **Health and fitness data you enter:**
  - weight, body composition and body measurements;
  - exercise logs;
  - eating logs and food lists;
  - health notes, mood and journal entries;
  - the results of photo checks (values and scores only, see section 5);
  - your notes on weigh-ins and measurements (My Notes);
  - your **goal** (e.g. "Work towards a healthy body weight"), its timescale and optional **target weight**, and your **typical activity level**;
  - the **health conditions** you record in My Health (used for the "Support my health" goal and by the Companion).
- **From Health Connect (Android) or Apple Health (iPhone), only if you connect it in the phone app (Settings → Connections):** your **daily step total** and **one weigh-in a day (weight and body fat)**. Nothing else is read (no location, heart rate, sleep, exercise sessions or calories burned), and Lifecare never writes anything to Health Connect or Apple Health. We use these to keep your step count and weigh-ins up to date without typing, and to work out your daily calorie goal. Weigh-ins you type yourself always take priority. You can stop at any time by unticking in Settings → Connections, or by removing Lifecare Companion's access in Health Connect / Apple Health; when unticking you can also choose to delete what was imported.
- **Your age band from your app store, at sign-up only (Android and iPhone apps):** we ask Google Play or Apple whether your account is for someone 18 or over, so we can turn away under-18 accounts. The answer is used once, on your phone, and **not stored**. *(Added v2.35.0 — for legal review.)*
- **Worked out by the app from your data:** your estimated **BMR** (calories your body uses at rest), calorie goal and activity credit. These are calculated when shown and not stored separately.
- **AI usage counts:** how many AI requests were made and how many tokens they used, per day and feature. No content is kept in these counts.
- **Feedback:** what you send with 💬 Send Feedback, and the app owner's notes on it in the Tracker. This includes your account in masked form, the text, and device details added automatically: app version and build, web or Android app, phone model or browser, operating system version, screen size, the screen you were on, and the date and time. If you attach a screenshot, an AI-written description of it is saved (see section 5); the screenshot itself is not.

## 3. Health data and our lawful basis
Health data is **special category data**. We process it only with your **explicit consent** (UK GDPR Article 9(2)(a)), given when you start using the app. Our lawful basis for the rest of your data is also consent (Article 6(1)(a)).
You can withdraw consent at any time (see section 8). Withdrawing does not affect processing that happened before.

## 4. What we use it for
- To show you your own records, trends and plans.
- To work out your daily calorie goal from your goal, timescale, body composition, activity level, steps, calories burned and logged exercise, to check that the pace you choose is healthy, and to compare what you planned with what you did.
- To let the Companion frame its feedback around your goal and, for "Support my health", your health conditions (always alongside your GP's advice).
- To give you AI-generated feedback, answers and photo checks about your wellness, exercise and eating.
- To keep the app working, fix problems and improve it, using your feedback and usage counts.

We do not sell your data, use it for advertising, or share it with anyone except the processors below.

## 5. AI processing and photos
- **AI requests:** your Companion's feedback, answers and photo checks are produced by **Claude**, an AI model made by **Anthropic**. To generate them, the relevant data and your question are sent, through our server, to **Google Cloud's Vertex AI**, which runs Claude for us as our **processor**, under Google's terms.
- **Where:** AI requests for app users are processed in the **EU** (Google Cloud EU region). They are **not** sent to the United States; if the EU service is unavailable, AI features pause and tracking carries on.
- **Before the pilot:** while the only users were the founding household (JC and Becks), AI requests were sent to Anthropic directly, in the United States, under Anthropic's Data Processing Addendum. [Solicitor to review this section.]
- **Model training:** according to the provider's terms for its API, data sent through the API is not used to train its models.
- **Photos are analysed and then discarded:**
  - When you take or choose a photo (food, a product barcode, a menu, a scale or measurement screen, body photos, or a health item such as a medicine label, a blood-pressure reading or a test result), it is shrunk and sent for analysis, then discarded.
  - **You check before anything is saved:** the values read from a photo are shown to you first; nothing is saved until you confirm, and you can untick anything.
  - **Health photos are read, not advised on:** medicine details are recorded as printed. Your Companion never suggests starting, stopping or changing a medicine or dose.
  - **HRT records are never sent for AI analysis**, from a photo or otherwise.
  - **Barcodes:** a scanned barcode is read on your phone and looked up in **Open Food Facts**, a public food database; only the barcode number is sent, never a photo or anything about you.
  - **Feedback screenshots:** a screenshot you attach to 💬 Send Feedback is sent once for AI analysis to write a description of the problem it shows, then discarded. The description quotes what is on screen (including numbers such as calories or weights) but is told to leave out names, email addresses, phone numbers and account IDs. Only attach a screenshot showing what you are happy for the app owner to read about.
  - **Photos are never stored:** not in our database, not in backups. Only the result you keep (for example values or scores) is saved.

## 6. Where your data is stored
- **Database and sign-in:** Google Firebase. The database is in Google's **europe-west1 region (Belgium, EU)**; Firebase Authentication handles sign-in.
- **Backups:** encrypted copies of the database are kept in a **private GitHub repository**. They are encrypted before they leave the backup job.
- **App files:** served by GitHub Pages. They contain no personal data.

## 7. How long we keep it
| Data | How long we keep it |
|---|---|
| Your account and records | While your account is in use. If you ask us to delete your account, everything is deleted within **30 days**. |
| Inactive accounts | If an account hasn't been used for **18 months**, we warn you before deleting it. |
| AI feedback threads and chats | **12 months**, then deleted. |
| AI usage counts | **120 days**. |
| Feedback and Tracker entries | **2 years**. |
| Photos | **Not stored**: analysed and then discarded (section 5). |
| Health Connect / Apple Health daily steps and weigh-ins (if connected) | Steps: while you stay connected, then **12 months**. Imported weigh-ins: kept with your other body records unless you delete them (you can delete imported ones when disconnecting). |
| Your goal, timescale, target weight, activity level and health conditions | While your account is in use (like your other records); you can change them any time. |
| Derived figures (BMR, calorie goal, activity credit) | Not stored: worked out each time from the data above. |
| Encrypted backups | They age out: every backup is deleted within **12 months**. Deleted data disappears from backups as they age out. |

## 8. Your rights
You have the right to:
- **access** your data and get a copy;
- **rectify** data that is wrong (most of it you can edit in the app);
- **erase** your data;
- **export** your data in a portable format;
- **withdraw consent** at any time;
- **object to** or **restrict** some processing;
- **complain to the Information Commissioner's Office (ICO)**: ico.org.uk, 0303 123 1113.

To use these rights, contact us (section 1). We will reply within one month.
You can do two of these yourself in the app: **Download my data** and **Delete my account** (Settings ⚙ → Privacy & your data). How to delete your account, including without the app: https://jcbeck1976.github.io/Life-Care/delete-account.html

## 9. Security
Access to your data requires signing in with an approved Google account. Data is transferred over encrypted connections, and backups are encrypted. Only the app owner can administer the service. No system is perfectly secure: we review our safeguards regularly, and will tell you and the ICO about a serious breach as the law requires.

## 10. Changes to this notice
We will update this notice when the app or the law changes, and show the date above. Significant changes will be shown in the app before they apply.

## 11. Contact
Jan-Christian Zaluski, Companion Apps Studio. Use the contact address shown in the app (Settings → Privacy Policy).
