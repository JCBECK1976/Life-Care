# Firebase Hosting: Android App Links proof (v2.109.0, A3)

This folder is published on the project's Firebase Hosting site, so that
`https://life-care-app-64d04.firebaseapp.com/.well-known/assetlinks.json` proves to Android that the app
(`com.companionappsstudio.lifecare`) may open the sign-in email's links. This README is not published (`firebase.json` → `hosting.ignore`).

1. Get the SHA-256 of every key the app is signed with: Play Console → Test and release → App integrity → App signing.
   Copy **both** app-signing key certificates (classical and quantum-ready) and the **upload key** certificate (SHA-256, not SHA-1).
2. `node scripts/make-assetlinks.mjs <SHA256-1> <SHA256-2> <SHA256-3>` writes `hosting/.well-known/assetlinks.json`. Commit it.
3. Deploy Hosting (JC or the Architect; the Coder never deploys to Firebase): `firebase deploy --only hosting`.
4. Check: https://life-care-app-64d04.firebaseapp.com/.well-known/assetlinks.json shows the JSON. Then, on the phone, reinstall or update the app. Android checks the file at install.
