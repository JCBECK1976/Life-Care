# Firebase Hosting: Android App Links proof (v2.109.0, A3)

This folder is published on the project's Firebase Hosting site, so that
`https://life-care-app-64d04.firebaseapp.com/.well-known/assetlinks.json` proves to Android that the app
(`com.companionappsstudio.lifecare`) may open the sign-in email's links. This README is not published (`firebase.hosting.json` → `hosting.ignore`). `lc-hosting.txt` marks the site as ours (v2.110.1).

1. Get the SHA-256 of every key the app is signed with: Play Console → Test and release → App integrity → App signing.
   Copy **both** app-signing key certificates (classical and quantum-ready) and the **upload key** certificate (SHA-256, not SHA-1).
2. `node scripts/make-assetlinks.mjs <SHA256-1> <SHA256-2> <SHA256-3>` writes `hosting/.well-known/assetlinks.json`. Commit it.
3. Deploy it from GitHub (v2.110.1; JC, from the GitHub app or Actions; no Firebase CLI; the Coder never deploys to Firebase):
   Actions → **Deploy hosting (assetlinks)** → Run workflow (branch main). Leave **Dry run** ticked first; approve it (production);
   it must be green. Then run it again with Dry run unticked. It deploys only `hosting/` (config `firebase.hosting.json`) and
   checks the live file afterwards. Rollback: Firebase console → Hosting → Release history → Roll back.
4. Check: https://life-care-app-64d04.firebaseapp.com/.well-known/assetlinks.json shows the JSON. Then, on the phone, reinstall or update the app. Android checks the file at install.
