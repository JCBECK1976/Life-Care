# Lifecare Companion™ design system (Z6)

Source: the Architect's 25 Dec 22:30 entry, with JC's answers at 22:58 and 23:02. Code: `src/constants/variants.js` (tokens),
`src/components/Button.jsx`, `src/components/FormCard.jsx`. Enforced by `tests/z6-design.spec.js`. Contrast report:
`node scripts/variant-contrast.mjs --md`.

## 1. Buttons: always `<Button variant="…">`

Every button in the app is a `<Button>`. The variant decides the colours. A `style` passed in may set size and layout only;
its colour, border and shadow keys are removed. Each button carries `data-variant` (and `data-on` for `select`).

| Variant | Use it for | Fill | Text | Border |
|---|---|---|---|---|
| `ai` | anything that uses the AI: every "My Companion …" button, food Check, Find best option / Help me choose, Regenerate Warm-Up & Cool-Down, the chat bubble. **Not** the header Help, **not** Snap | electric gradient `#1e3a5f → #2563eb` | `#ffffff` | none |
| `primary` | Add, Save, Confirm, Apply, Copy Day, "Log <exercise>", every "+ Add …" | electric gradient (same as `ai`) | `#ffffff` | none |
| `close` | every Close / ✕ (✕ Progress, ✕ Full Breakdown, ✕ Log, the open state of Update Eating Lists, Copy Day …) | `#3f3f46` | `#ffffff` | `#3f3f46` |
| `edit` | Edit, Change, Update Eating Lists (closed) | `#52525b` | `#ffffff` | `#52525b` |
| `secondary` | Update, Back, Edit Previous Entry, Undo, Try again, Retake | `#d4d4d8` | `#27272a` | `#a1a1aa` |
| `cancel` | Cancel, Not now, Later, Skip, No | `#f4f4f5` | `#52525b` | `#e4e4e7` |
| `select` (on / off) | option pickers: Single item / Build a meal / My own; st/lb or kg; portions ½ 1 1½ 2; Help-me meal chips; generator choices; result lists (the exercise search match is `primary`) | on: `var(--lc-select-on)`; off: `var(--lc-select-off)` (themed, table 2) | on `#ffffff`, off `#1e293b` | on = fill, off `var(--lc-select-off-border)` |
| `open` | Open, View | `#eff6ff` | `#1d4ed8` | `#93c5fd` |
| `log` | 📋 Log (opens a log form) | `#f1f5fb` | `#1e3a8a` | `#8da2c8` |
| `progress` | 👁 Progress, Full Breakdown | `#e0e7ff` | `#4338ca` | `#a5b4fc` |
| `danger` | Delete, Clear Week, Clear List | `#dc2626` | `#ffffff` | `#dc2626` |
| `danger-soft` | Remove, Del, Stop | `#fee2e2` | `#b91c1c` | `#fca5a5` |
| `outline` | Show / Hide Feedback, Feedback History, Show less / View more | transparent | `#475569` | `#e2e8f0` |
| `recheck` | Re-rate all lists, Re-check nutrition, Re-check (kept as they were) | `#f1f5f9` | `#475569` | `#e2e8f0` |
| `tile` | the white icon tiles (icon above label): Snap / Upload / Bar Code, the Add-meal sheet row, header-row actions (My Body "Log") | `#ffffff` | `#334155` | `#e2e8f0` |

The four greys (`close`, `edit`, `secondary`, `cancel`) are the same in every theme. The three view blues (`open`, `log`,
`progress`) differ from each other, from the electric blue and from every theme's pale background.

**Shadows** (A9), scaled to size: small buttons `0 1px 2px rgba(15,23,42,0.12)`; larger or full-width
`0 2px 6px rgba(15,23,42,0.16)`; the chat bubble and floating Save `0 4px 14px rgba(30,58,95,0.4)`. `outline` and
`recheck` have none.

**Header and title rows** (JC 23:02): no electric blue. An action in a title row is a `tile` (icon above the word, the
size of Snap/Upload). Cases still to decide are listed in the screenshot review (`docs/screens/z6/index.md`).

### Documented exceptions (`variant="keep" keep="…"`)

These keep their own style. Nothing else may use `keep`; the static test fails on any other name.

| Exception | Why |
|---|---|
| `keep:tabs` | section and day tab bars (excluded by A4) |
| `keep:person-switch` | the person switch (excluded by A4; must stay unchanged) |
| `keep:quality` | Session Quality toggles and the good / needs-work segments (excluded by A4; green/amber carry meaning) |
| `keep:decision` | Accept / Reject on a Companion recommendation (green/grey carry meaning) |
| `keep:help` | the header Help (not `ai`, 22:30) |
| `keep:header` | the header Settings gear (sits on the fixed header gradient) |
| `keep:accordion` | ▲/▼ section headers that open a panel (text rows, not buttons in look) |
| `keep:link` | text links styled as links (underlined text, e.g. "Settings → Connections") |
| `keep:week-nav` | the ‹ › week arrows |
| `keep:theme-picker` | colour-theme swatches (each shows its own theme) |
| `keep:rating-scale` | symptom 0–3 rating scale (colour carries the score) |
| `keep:warning-badge` | the amber "⚠ … — fix" badge on a history row |
| `keep:favourite-heart` | the ♥ / ♡ Favourites toggle (red heart carries meaning) |
| `keep:status-chip` | the additives chip (its green / amber / red colour is the result) |
| `keep:field` | the meal picker ("Add breakfast…"): it is a form field (white, 1px field border), not a button in look |

## 2. Themed tokens (`select` only)

Classic blue sets no variables, so the fallbacks apply. Other themes derive from their accent (`themes.js`).

| Theme | `--lc-select-on` | `--lc-select-off` | `--lc-select-off-border` |
|---|---|---|---|
| Classic blue | `#1e40af` | `#e8effc` | `#b9cdf5` |
| Slate | `#1e293b` | `#e2e8f0` | `#94a3b8` |
| Others | accent at 26% lightness | accent at 93% | accent at 80% |

## 3. Forms: always FormCard

`<FormCard>` (or `formCard(layout)` on an existing panel, which also gets `data-formcard="true"`): a very light grey card
`#f8fafc`, border `1px solid #e2e8f0`, radius 12, shadow `0 4px 14px rgba(15,23,42,0.12)`, white fields. It replaces the
thick 2px accent outline. Used by: exercise log, Confirm/Add exercise, body measurement log + add measurement, weigh-in
Body Composition, health medication and blood-results forms, the exercise generator, the Add breakfast/lunch/dinner/…
forms and the Update Lists add form.

Inside a form: info boxes use the My Profile info style; Session Quality keeps the theme background; exercise note pills
use a darker tint of the theme background (B3–B5: see the screenshot review for what is done and what is open).

## 4. Charts

No visible "As text": the numbers stay in a visually hidden list for screen readers. X-axis labels are vertical; the
granularity steps up when labels stop fitting: weeks → months → quarters (Q1 2027) → years (`axisLabels` in
`charts.jsx`, needs the week-1 date).

## 5. Contrast (WCAG AA 4.5:1, every variant in every theme)

| Variant | Classic blue | Purple | Green | Teal | Rose | Amber | Indigo | Slate |
|---|---|---|---|---|---|---|---|---|
| ai / primary (gradient start) | 11.50 (#ffffff on #1e3a5f) | 11.50 (#ffffff on #1e3a5f) | 11.50 (#ffffff on #1e3a5f) | 11.50 (#ffffff on #1e3a5f) | 11.50 (#ffffff on #1e3a5f) | 11.50 (#ffffff on #1e3a5f) | 11.50 (#ffffff on #1e3a5f) | 11.50 (#ffffff on #1e3a5f) |
| ai / primary (gradient end) | 5.17 (#ffffff on #2563eb) | 5.17 (#ffffff on #2563eb) | 5.17 (#ffffff on #2563eb) | 5.17 (#ffffff on #2563eb) | 5.17 (#ffffff on #2563eb) | 5.17 (#ffffff on #2563eb) | 5.17 (#ffffff on #2563eb) | 5.17 (#ffffff on #2563eb) |
| close | 10.44 (#ffffff on #3f3f46) | 10.44 (#ffffff on #3f3f46) | 10.44 (#ffffff on #3f3f46) | 10.44 (#ffffff on #3f3f46) | 10.44 (#ffffff on #3f3f46) | 10.44 (#ffffff on #3f3f46) | 10.44 (#ffffff on #3f3f46) | 10.44 (#ffffff on #3f3f46) |
| edit | 7.73 (#ffffff on #52525b) | 7.73 (#ffffff on #52525b) | 7.73 (#ffffff on #52525b) | 7.73 (#ffffff on #52525b) | 7.73 (#ffffff on #52525b) | 7.73 (#ffffff on #52525b) | 7.73 (#ffffff on #52525b) | 7.73 (#ffffff on #52525b) |
| secondary | 10.08 (#27272a on #d4d4d8) | 10.08 (#27272a on #d4d4d8) | 10.08 (#27272a on #d4d4d8) | 10.08 (#27272a on #d4d4d8) | 10.08 (#27272a on #d4d4d8) | 10.08 (#27272a on #d4d4d8) | 10.08 (#27272a on #d4d4d8) | 10.08 (#27272a on #d4d4d8) |
| cancel | 7.03 (#52525b on #f4f4f5) | 7.03 (#52525b on #f4f4f5) | 7.03 (#52525b on #f4f4f5) | 7.03 (#52525b on #f4f4f5) | 7.03 (#52525b on #f4f4f5) | 7.03 (#52525b on #f4f4f5) | 7.03 (#52525b on #f4f4f5) | 7.03 (#52525b on #f4f4f5) |
| select on | 8.72 (#ffffff on #1e40af) | 13.99 (#ffffff on #371471) | 4.88 (#ffffff on #04815d) | 7.00 (#ffffff on #0c6179) | 11.11 (#ffffff on #790b27) | 8.37 (#ffffff on #7f3a05) | 14.60 (#ffffff on #221c69) | 14.63 (#ffffff on #1e293b) |
| select off | 12.67 (#1e293b on #e8effc) | 11.60 (#1e293b on #eae1fa) | 13.60 (#1e293b on #dcfef4) | 12.96 (#1e293b on #dff5fc) | 11.65 (#1e293b on #fcdee6) | 12.64 (#1e293b on #feebdd) | 11.62 (#1e293b on #e5e3f8) | 11.87 (#1e293b on #e2e8f0) |
| open | 6.16 (#1d4ed8 on #eff6ff) | 6.16 (#1d4ed8 on #eff6ff) | 6.16 (#1d4ed8 on #eff6ff) | 6.16 (#1d4ed8 on #eff6ff) | 6.16 (#1d4ed8 on #eff6ff) | 6.16 (#1d4ed8 on #eff6ff) | 6.16 (#1d4ed8 on #eff6ff) | 6.16 (#1d4ed8 on #eff6ff) |
| log | 9.47 (#1e3a8a on #f1f5fb) | 9.47 (#1e3a8a on #f1f5fb) | 9.47 (#1e3a8a on #f1f5fb) | 9.47 (#1e3a8a on #f1f5fb) | 9.47 (#1e3a8a on #f1f5fb) | 9.47 (#1e3a8a on #f1f5fb) | 9.47 (#1e3a8a on #f1f5fb) | 9.47 (#1e3a8a on #f1f5fb) |
| progress | 6.41 (#4338ca on #e0e7ff) | 6.41 (#4338ca on #e0e7ff) | 6.41 (#4338ca on #e0e7ff) | 6.41 (#4338ca on #e0e7ff) | 6.41 (#4338ca on #e0e7ff) | 6.41 (#4338ca on #e0e7ff) | 6.41 (#4338ca on #e0e7ff) | 6.41 (#4338ca on #e0e7ff) |
| danger | 4.83 (#ffffff on #dc2626) | 4.83 (#ffffff on #dc2626) | 4.83 (#ffffff on #dc2626) | 4.83 (#ffffff on #dc2626) | 4.83 (#ffffff on #dc2626) | 4.83 (#ffffff on #dc2626) | 4.83 (#ffffff on #dc2626) | 4.83 (#ffffff on #dc2626) |
| danger-soft | 5.30 (#b91c1c on #fee2e2) | 5.30 (#b91c1c on #fee2e2) | 5.30 (#b91c1c on #fee2e2) | 5.30 (#b91c1c on #fee2e2) | 5.30 (#b91c1c on #fee2e2) | 5.30 (#b91c1c on #fee2e2) | 5.30 (#b91c1c on #fee2e2) | 5.30 (#b91c1c on #fee2e2) |
| outline (on white) | 7.58 (#475569 on #ffffff) | 7.58 (#475569 on #ffffff) | 7.58 (#475569 on #ffffff) | 7.58 (#475569 on #ffffff) | 7.58 (#475569 on #ffffff) | 7.58 (#475569 on #ffffff) | 7.58 (#475569 on #ffffff) | 7.58 (#475569 on #ffffff) |
| recheck | 6.92 (#475569 on #f1f5f9) | 6.92 (#475569 on #f1f5f9) | 6.92 (#475569 on #f1f5f9) | 6.92 (#475569 on #f1f5f9) | 6.92 (#475569 on #f1f5f9) | 6.92 (#475569 on #f1f5f9) | 6.92 (#475569 on #f1f5f9) | 6.92 (#475569 on #f1f5f9) |
| tile | 10.35 (#334155 on #ffffff) | 10.35 (#334155 on #ffffff) | 10.35 (#334155 on #ffffff) | 10.35 (#334155 on #ffffff) | 10.35 (#334155 on #ffffff) | 10.35 (#334155 on #ffffff) | 10.35 (#334155 on #ffffff) | 10.35 (#334155 on #ffffff) |

All variants pass WCAG AA 4.5:1 in all 8 themes.
