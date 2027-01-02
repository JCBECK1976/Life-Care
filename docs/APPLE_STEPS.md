# Pilot: JC's Apple steps for the iPhone app (TestFlight)

Written by the Lifecare Companion Coder, 2 Jan 2027 (pilot item 7). Do these in order. Each step is a click or a paste: no code, no Mac.
App: **Lifecare Companion**, bundle ID **com.companionappsstudio.lifecare**. Firebase project: **life-care-app-64d04**.

Already done (in the repo): the iPhone project (`ios/`) with Sign in with Apple, HealthKit (read only), App Attest, the privacy manifest, the camera, photos and Face ID texts, the app icon and launch screen, and the hidden app-switcher preview when "Lock the app" is on. The GitHub workflow **iOS → TestFlight (manual)** builds, signs and uploads the app on GitHub's Mac.

**Automatic, so you don't do it:** certificates, provisioning profiles and code signing. The workflow's API key (step 7) lets Xcode create and renew them itself. You never download or install a certificate.

## 1. Join the Apple Developer Program (10 min, then Apple's wait)
1. Use an Apple Account with two-factor authentication on. Check it here: https://account.apple.com → Sign-In and Security.
2. Enrol: https://developer.apple.com/programs/enroll/. The fee is £79 a year (99 USD). Choose one type:
   - **Individual:** fastest, usually within 48 hours. The App Store shows **your own name** as the seller.
   - **Organisation:** the App Store shows **Companion Apps Studio**. It needs a registered legal entity, a website and a free **D-U-N-S number**. Look one up or request one here: https://developer.apple.com/enroll/duns-lookup/. A new D-U-N-S number can take up to 2 weeks, and Apple may phone you to check.
   - Pick the same type as the Google Play developer account, so both stores show the same seller name. You can move from Individual to Organisation later, but it takes another check from Apple.
3. Wait for the email "Welcome to the Apple Developer Program".

## 2. Team ID (1 min)
4. https://developer.apple.com/account → **Membership details** → copy the **Team ID** (10 letters and numbers). You'll paste it in step 12.

## 3. The App ID with Sign in with Apple (3 min)
5. https://developer.apple.com/account/resources/identifiers/add/bundleId → **App IDs** → Continue → **App** → Continue.
   - Description: `Lifecare Companion`
   - Bundle ID: **Explicit** → `com.companionappsstudio.lifecare`
   - Capabilities, tick: **Sign in with Apple** (Enable as a primary App ID), **HealthKit**, **App Attest**. In-App Purchase is already on.
   - Continue → Register.

## 4. The App Store Connect app record (3 min)
6. https://appstoreconnect.apple.com/apps → **+** → **New App**:
   - Platforms: **iOS**
   - Name: `Lifecare Companion`. If Apple says the name is taken, tell me before you choose another.
   - Primary language: **English (U.K.)**
   - Bundle ID: pick **com.companionappsstudio.lifecare** (from step 5)
   - SKU: `lifecare-ios`
   - User access: **Full Access** → Create.
   - Then **App Information** → Privacy Policy URL: `https://jcbeck1976.github.io/Life-Care/privacy-policy.html` → Save.

## 5. The App Store Connect API key, used by the workflow (3 min)
7. https://appstoreconnect.apple.com/access/integrations/api → **Team Keys**. The first time only, tap **Request Access** and accept the terms. Then tap **Generate API Key** (or **+**):
   - Name: `github-testflight`
   - Access: **Admin**. App Manager can upload builds, but signing on GitHub's Mac (cloud-managed certificates) may fail with App Manager. Admin avoids that.
   - Generate.
8. On the same page, copy the **Issuer ID** (above the list) and the key's **Key ID**.
9. Tap **Download** next to the key. The `.p8` file **downloads only once**. Keep it somewhere private until step 12, then delete your copy. If you lose it, revoke the key and make a new one.

## 6. Firebase: add the iPhone app (5 min)
10. https://console.firebase.google.com/project/life-care-app-64d04/settings/general → **Add app** → the **iOS** (Apple) icon:
    - Apple bundle ID: `com.companionappsstudio.lifecare`
    - App nickname: `Lifecare iOS`. Leave App Store ID empty.
    - **Register app** → **Download GoogleService-Info.plist** → skip the remaining steps (Next, Next, Continue to console).
11. Sign in with Apple: https://console.firebase.google.com/project/life-care-app-64d04/authentication/providers → **Add new provider** → **Apple** → **Enable** → Save.
    - For the iPhone app, that's all. Leave the Services ID and the key empty.
    - Apple sign-in on the **website** or **Android** would also need a Services ID and a key. It isn't needed for the iPhone pilot; ask me if the Architect wants it.
    - App Check for the iPhone: https://console.firebase.google.com/project/life-care-app-64d04/appcheck/apps → **Lifecare iOS** → **App Attest** → Save. Don't press **Enforce**.

## 7. GitHub: the secrets and variables (5 min)
12. https://github.com/JCBECK1976/Life-Care/settings/secrets/actions → **New repository secret**, once for each:
    - `APPLE_TEAM_ID`: the Team ID from step 4
    - `APPSTORE_API_KEY_ID`: the Key ID from step 8
    - `APPSTORE_API_ISSUER_ID`: the Issuer ID from step 8
    - `APPSTORE_API_PRIVATE_KEY`: open the `.p8` file from step 9 in a text editor and paste **all** of it, including the BEGIN and END lines
    - `GOOGLE_SERVICE_INFO_PLIST`: open `GoogleService-Info.plist` from step 10 in a text editor and paste **all** of it
    - Don't paste any of these to me or anywhere else.
13. https://github.com/JCBECK1976/Life-Care/settings/variables/actions → **New repository variable**. These are public IDs, not secrets, and both come from `GoogleService-Info.plist`:
    - `GOOGLE_IOS_CLIENT_ID`: the value after `<key>CLIENT_ID</key>` (ends in `.apps.googleusercontent.com`)
    - `GOOGLE_IOS_REVERSED_CLIENT_ID`: the value after `<key>REVERSED_CLIENT_ID</key>` (starts with `com.googleusercontent.apps.`)
    - If the file has no CLIENT_ID, tell me. Google sign-in on the iPhone needs it.
    - `GOOGLE_WEB_CLIENT_ID` is already set for Android.

## 8. The first build (I run it, or you press one button)
14. https://github.com/JCBECK1976/Life-Care/actions/workflows/ios-testflight.yml → **Run workflow** → branch or tag `main` → Run. It takes about 20–40 minutes, then Apple processes the build for 5–30 minutes.
    - The version comes from the app (for example 2.157.0) and the build number is the run number. Nothing to type.
    - Encryption: the app already tells Apple it uses no special encryption, so TestFlight won't ask.

## 9. TestFlight testers (5 min)
15. https://appstoreconnect.apple.com/apps → **Lifecare Companion** → **TestFlight**.
    - **Internal testing** (you, Becks; up to 100 people who are members of your App Store Connect team): first add each person at https://appstoreconnect.apple.com/access/users → **+** → role **Developer** (or Marketing) → Invite. Then TestFlight → **Internal Testing → +** → group `Household` → add them → tick the build. There is no Apple review for internal testers.
    - **External testing** (pilot testers, by email or a public link): TestFlight → **External Testing → +** → group `Pilot` → add the build. Fill in **Test Information**: a feedback email, a short "what to test" and the privacy policy URL. The first build goes through **Beta App Review** (usually within a day). Then add testers by email, or turn on a **public link**.
16. Each tester installs **TestFlight** from the App Store, opens the invite on their iPhone, and taps **Install**.

## Not needed for the TestFlight pilot (later, before the App Store)
- In-app purchases (the StoreKit product IDs), the Paid Apps agreement and bank/tax details, App Store Server Notifications (the `appleNotify` URL), and the `APPLE_IAP_*` server secrets. Pilot testers get their plan from the admin settings, so nothing is bought.
- The App Store listing: screenshots, description, age rating, and the App Privacy answers (they must match `ios/App/App/PrivacyInfo.xcprivacy`).

## When you've done 1–13
Tell me "Apple done". I then start the first TestFlight build (step 14) and tell you when it's ready to install.
