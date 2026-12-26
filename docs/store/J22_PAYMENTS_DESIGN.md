# J22 payments: design note (Coder, 26 Dec 2026, night run 4)

This is a note only, with no code. It maps what exists against what go-live needs. It builds on `PAYMENTS_READINESS.md` (20 Dec), which covers the console steps.
**Switch 7** = `showBuyEnergy` ("Buying", row 7 on the Go-live switches card). It is off today, so nobody can reach a purchase.

## What exists (build v2.154.7)

1. **App** (`src/lib/billing.js`, `@capgo/native-purchases`):
   - `buyPlan` (subscriptions, monthly/yearly base plans) and `buyTopUp` (`energy_5`, one-time, consumable).
   - Each purchase carries `obfuscatedExternalAccountId` = a hash of the account, so a token can't be replayed on another account.
   - `autoAcknowledgePurchases: false`: the server acknowledges.
   - On the web it shows "bought in the app".
2. **Server** (`functions/src/play.js`):
   - `playVerify` re-reads the purchase from Google (never trusts the app). It checks the account hash and binds the token to one account (`purchases/<sha>`).
   - Subscriptions go to `applySubscription`: entitlement + `account.tier`, and one Energy allowance per order ID (renewals included). It then acknowledges.
   - Top-ups: credit once per order ID, then consume.
   - Admin grants are never touched by the store.
3. **Renewals/cancellations:**
   - `playNotify` (RTDN over Pub/Sub) re-reads the subscription from Google and applies it again.
   - Active = `ACTIVE` or `IN_GRACE_PERIOD`.
   - A cancelled plan runs to the end of the paid period. Expired, revoked or on hold → Bronze (data kept).
4. **Tests:** `functions/test/play.test.mjs` (6 cases, mocked Google API).
5. **Not live yet:** functions not deployed, `play-rtdn` topic not created, Play products not created, switch 7 off.

## Go-live needs → status → gap

| Need | Status | Gap (small item, effort) |
|---|---|---|
| **Test purchases** | Code ready; Play side not set up | **P1** JC adds licence testers in Play Console (JC, 10 min). **P2** a test run on the internal track: buy Silver monthly → renews every 5 min in test → cancel → back to Bronze. A checklist for JC's phone (Coder, S). |
| **Refunds / cancellation (subscriptions)** | Done. A refund revokes the plan; RTDN → expired → Bronze | None, apart from the P2 check. |
| **Refunds (top-ups)** | **Gap.** `playNotify` ignores `voidedPurchaseNotification`, so a refunded £5 top-up keeps its Energy | **P3** handle voided purchases: debit the same order's credit (no lower than 0) and record it in the wallet history. Server + test (Coder, S). *Decision for JC/Architect:* debit down to 0, or allow a negative balance? |
| **Grace period / account hold** | Grace = still active; hold = Bronze | **P4** a plain banner when the state is `IN_GRACE_PERIOD` or `ON_HOLD`: "Google Play couldn't take your payment — fix it in Play" with the Manage link (Coder, S). Turn **pause** off in Play Console (it would show as Bronze) (JC, 2 min). |
| **Restore purchases / a purchase that never reached the server** | **Gap.** No restore. If the app closes between paying and `playVerify`, the purchase is never acknowledged, so **Google refunds it after 3 days** and the person's plan never starts. RTDN can't help ("unknown token"), because the token is bound only by `playVerify` | **P5** on start (native, switch 7 on): `getPurchases` → `playVerify` for any purchase that isn't acknowledged or bound yet (Coder, S–M). **P6** a "Restore purchases" link on the plans screen running the same check (Coder, S). |
| **Tier change (up/downgrade)** | **Gap, and a real risk.** `buyPlan` starts a *new* subscription; no `oldPurchaseToken`/replacement mode is passed. The person can be **billed for both** Silver and Gold. Later the old plan's expiry RTDN runs `applySubscription` and **sets them to Bronze although Gold is active** (entitlement is last-writer-wins, not per token) | **P7** pass the current token + replacement mode (upgrade: charge prorated now; downgrade: at the next renewal), if the plugin supports it; otherwise use Play's own "change plan" link (Coder, M). **P8** server: work out the tier from **all** active tokens of the account (the highest active wins); never let an expiring old token lower a newer plan; add a test (Coder, S–M). *Do P8 before switch 7, whatever P7 ends up as.* |
| **Receipts in the privacy notice** | **Gap.** The notice mentions the store only for the age band | **P9** a paragraph: what we keep (a hash of the purchase token, order ID, product, plan dates, Energy credits), why (to give you the plan you paid for; legal obligation for financial records), how long, and that Google handles payment details as an independent controller. Draft by the Coder, legal review by JC/the Architect (S). |
| **Play products script** | **Gap.** Only `play-upload.mjs` exists; the products are created by hand | **P10** `scripts/play-products.mjs` + a `workflow_dispatch` workflow in the `production` environment. It creates or updates Silver/Gold/Platinum (monthly + yearly base plans) and `energy_5` from one JSON file, prices in GBP, with a dry run first that prints the diff (Coder, M; needs the upload robot's "Manage store presence / monetisation" permission, JC). |
| **RTDN wiring** | Code ready | **P11** create the `play-rtdn` topic + grant Play's publisher in the functions deploy (proposed 20 Dec; Coder, S), then JC sets the topic in Play Console and sends a test notification (JC, 5 min). |
| **Monitoring** | None | **P12** a log line + a daily count of `playVerify` failures by reason in the admin Data viewer (Coder, S). Optional before launch. |

## Suggested order
1. Do these before switch 7 can go on: P8 → P5 → P3 → P7 → P4 → P6.
2. After that, and in any order: P9 (legal review), P10 + P11 (console), then P1 → P2 on JC's phone.
3. Total Coder effort is about 4–6 short sessions. JC's console work is about 30 minutes.

## Open questions
1. A refunded top-up: debit down to 0, or allow a negative balance? (P3)
2. Downgrades: take effect at the next renewal (Play's usual), or straight away with a prorated credit? (P7)
3. iOS mirrors all of this in `functions/src/apple.js`. Apple refunds are already handled there (REFUND → Bronze). P5/P7/P8 apply to iOS too. Should they go in the same version?
