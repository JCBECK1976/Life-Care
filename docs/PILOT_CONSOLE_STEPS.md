# Pilot: JC's console steps for the server AI (G5) and App Check

Written by the Lifecare Companion Coder, 2 Jan 2027. Do these in order. Each step is a click or a paste: no code.
Project: **life-care-app-64d04**. Every link opens that project.

Already done (from the 30 Dec dry run): Cloud Build and Artifact Registry are on, the `functions-deployer` account exists, its key is in GitHub, and `production` needs your approval.

## 1. Billing (about 2 min)
1. Check the project is on the **Blaze** plan (needed for server functions): https://console.firebase.google.com/project/life-care-app-64d04/usage/details → if it says Spark, tap **Modify plan → Blaze**.
2. Google Cloud budget of **£20 a month**, with alerts at 50 %, 90 % and 100 %: https://console.cloud.google.com/billing/budgets?project=life-care-app-64d04 → **Create budget**.
3. Anthropic spending limit (the pilot's hard stop): https://console.anthropic.com/settings/limits → set a monthly limit (suggest **$50**) and an email alert at **$25**.

## 2. Turn the APIs on (1 click)
4. Open this link and tap **Enable**. It turns on all of them at once:
   https://console.cloud.google.com/flows/enableapi?apiid=cloudfunctions.googleapis.com,run.googleapis.com,eventarc.googleapis.com,pubsub.googleapis.com,cloudscheduler.googleapis.com,secretmanager.googleapis.com,aiplatform.googleapis.com,firebaseappcheck.googleapis.com,recaptchaenterprise.googleapis.com,playintegrity.googleapis.com&project=life-care-app-64d04
   (Cloud Functions, Cloud Run, Eventarc, Pub/Sub, Cloud Scheduler, Secret Manager, Vertex AI, App Check, reCAPTCHA Enterprise, Play Integrity.)

## 3. Claude on Vertex AI, EU (about 5 min)
5. Open https://console.cloud.google.com/vertex-ai/publishers/anthropic/model-garden/claude-sonnet-4-6?project=life-care-app-64d04 → **Enable** → accept the terms. Pick region **europe-west1**. If it offers another EU region only, tell me which one.
6. Quota: https://console.cloud.google.com/iam-admin/quotas?project=life-care-app-64d04 → search **"claude-sonnet-4-6"** → the europe-west1 row. If "requests per minute" is below 10, tap **Edit → 30 → Submit**. Google may take a day or more to approve.
   - **If the quota isn't approved by Monday 4 Jan,** tell me. The Architect decides whether the pilot starts on the direct Claude API instead (one setting, step 14).

## 4. Give the server the access it needs (about 5 min)
7. IAM page: https://console.cloud.google.com/iam-admin/iam?project=life-care-app-64d04
   - Find **Default compute service account** (`…-compute@developer.gserviceaccount.com`) → pencil → **Add role: Vertex AI User** → Save. This is the account the server functions run as.
   - Find **functions-deployer** → pencil → add these roles → Save:
     - **Cloud Run Admin**
     - **Secret Manager Admin** (it can then remove "Secret Manager Secret Accessor")
     - **Artifact Registry Administrator**
     - **Pub/Sub Editor**
     - **Project IAM Admin**. The first deploy needs this to give Google's own service accounts their roles. I'll tell you when to remove it.
   - It keeps what it already has (Firebase Admin, Cloud Functions Admin, Service Account User, Cloud Scheduler Admin).

## 5. Secrets (about 3 min): https://console.cloud.google.com/security/secret-manager?project=life-care-app-64d04
8. **Create secret** → name `ANTHROPIC_API_KEY` → value: a **new** Anthropic key just for the server (make it at https://console.anthropic.com/settings/keys, named "lifecare-server") → Create. Don't keep a copy anywhere else.
9. **Create secret** → name `APPLE_IAP_PRIVATE_KEY` → value: the word `unset` → Create. It's a placeholder until the iPhone app: the deploy fails if this secret is missing.

## 6. GitHub settings (about 2 min)
10. https://github.com/JCBECK1976/Life-Care/settings/environments → **production** → **Environment variables** → add each one:
    - `AI_BACKEND` = `vertex`
    - `AI_FALLBACK` = `direct`
    - `VERTEX_REGION` = `europe-west1`
    - `VERTEX_MODEL` = `claude-sonnet-4-6`
    - `ENFORCE_APP_CHECK` = `false`. I'll ask you to change it to `true` after the App Check proof.

## 7. App Check (about 5 min): https://console.firebase.google.com/project/life-care-app-64d04/appcheck/apps
11. **Web app** → **reCAPTCHA Enterprise** → create the key → add the domain `jcbeck1976.github.io` → Save → copy the **site key**. It's public, so you can paste it to me.
12. https://github.com/JCBECK1976/Life-Care/settings/variables/actions → **New repository variable** `APPCHECK_SITE_KEY` → paste the site key.
13. **Android app** (`com.companionappsstudio.lifecare`) → **Play Integrity** → Register. If Play Console asks, link the Firebase project under Test and release → App integrity. Don't press **Enforce** on anything yet.

## 8. Invite emails: Resend and DNS (about 15 min; added 2 Jan for items 11–12)
15. **Resend sign-up:** https://resend.com/signup. Sign up with the studio address.
    - Then go to **Domains** → **Add domain** → `companionapps.studio` → region **EU (Ireland)**.
    - Keep that page open. It lists the records to add. Copy the long **DKIM** value: the TXT record named `resend._domainkey`, starting `p=`. It's public, not a secret.
    - Check the MX record's host is `feedback-smtp.eu-west-1.amazonses.com`. If it's different, tell me before step 19.
    - In the domain's settings, turn **Open tracking** and **Click tracking** OFF.
16. **Resend key:** **API Keys** → **Create API key** → name `lifecare-invites` → permission **Sending access** → domain `companionapps.studio` → Create.
    - It's shown once. Put it straight into Secret Manager (as in step 8), as a new secret named `RESEND_API_KEY`.
    - Don't paste it anywhere else.
17. **Spaceship key:** in Spaceship, open the account menu → **API Manager** (https://www.spaceship.com/application/api-manager/) → **New API key** → name `dns-setup`.
    - Tick ONLY: **Domains: read**, **DNS records: read** and **DNS records: write**. Create.
    - Copy the key and the secret.
18. **Vault settings:**
    - a) https://github.com/JCBECK1976/vault/settings/secrets/actions → **New repository secret**: `SPACESHIP_API_KEY` (the key), then `SPACESHIP_API_SECRET` (the secret).
    - b) https://github.com/JCBECK1976/vault/settings/environments → **New environment** `dns` → tick **Required reviewers** → add yourself → **Save protection rules**. The real DNS run then waits for your approval.
19. **Add the email records:** vault → **Actions** → **DNS setup (manual, needs JC's approval)** → **Run workflow**. Set `records` to `companionapps.studio.json`, `dkim_value` to the value from step 15, and leave **Dry run** ticked.
    - The run lists each record as **ADD**, **SAME** or **CONFLICT**. Send the list to the Architect.
    - Then run it again with **Dry run** unticked, and approve it. It only adds records; it never deletes one.
    - Back in Resend, tap **Verify**. It can take up to an hour.
20. **(Optional) Replies to hello@:** in Spaceship → `companionapps.studio` → **Email forwarding**, forward `hello@` to your own inbox. Testers' replies and DMARC reports then reach you.

## Only if the Architect says so (instead of step 5–6)
14. Set `AI_BACKEND` = `direct` in step 10. The server then calls Claude with the key from step 8. The browser still never holds a key.

## When you've done 1–13
Tell me "console done". (Steps 15–20 are separate: tell me "email done" when Resend shows Verified.) I then run a dry run of "Deploy functions + rules" for you to approve, and after that the real one, each with your approval. Nothing is deployed until you approve it.
