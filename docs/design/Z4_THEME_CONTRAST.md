# Z4 + Z4b: WCAG AA contrast for every theme (wip/z4-slate; `node scripts/theme-contrast.mjs --md`; AA = 4.5:1)

**Z4b as corrected by JC (Architect 25 Dec 10:20):** the theme drives the links, the Open/outline style, info banners, navy headings, selected states, the keyboard focus ring and the active-tab accent.
- **Fixed in every theme (today's values):** the blue gradient buttons (all "My Companion …" and the other primary buttons), the solid primary buttons, the chat bubble and the header.
- **Classic blue** sets no theme variables, so its screens are pixel-identical to today. Exact compare of the 8 visual-freeze screens: the only difference is the theme picker in Settings, which is Z4 itself.
- **Known exception, Classic blue only** (accepted by the Architect, 25 Dec 10:20): RAG green and amber text on its pale background #dbeafe are 4.11 and 4.12. This is as on prod today. Slate, the new default, passes.
- **Slate:** accent **#334155**, so the active tab differs from the inactive grey #475569. Links are slate (#334155) and underlined; outlines #94a3b8 on #f8fafc; banners #f1f5f9 / #cbd5e1 / #334155; headings #1e293b; focus ring #475569.
- The other themes derive their set from their own accent.
- **Never themed:** status colours (e.g. the STANDARD / HIGH / EXCELLENT ratings), Progress violet, Log green, the red delete buttons and chart series colours.
- The "white on primary, fixed" rows check today's gradient and solid primary, which every theme now keeps.

### Classic blue (`blue`, accent #1d4ed8, light #dbeafe)

| Pair | fg | bg | ratio | AA |
|---|---|---|---|---|
| accent text on white | #1d4ed8 | #ffffff | 6.7 | ✅ |
| accent text on page | #1d4ed8 | #f8fafc | 6.41 | ✅ |
| accent text on light | #1d4ed8 | #dbeafe | 5.49 | ✅ |
| accent text on btn93 | #1d4ed8 | #e0e7fb | 5.42 | ✅ |
| dark accent text on white | #0f2970 | #ffffff | 13.36 | ✅ |
| dark accent text on page | #0f2970 | #f8fafc | 12.77 | ✅ |
| dark accent text on light | #0f2970 | #dbeafe | 10.95 | ✅ |
| dark accent text on add | #0f2970 | #b7c8f5 | 8.01 | ✅ |
| dark accent text on btn93 | #0f2970 | #e0e7fb | 10.81 | ✅ |
| white on filled accent | #ffffff | #1d4ed8 | 6.7 | ✅ |
| Add button text on Add button | #0f2970 | #b7c8f5 | 8.01 | ✅ |
| grey button text on pale accent (93) | #475569 | #e0e7fb | 6.13 | ✅ |
| green on white | #15803d | #ffffff | 5.02 | ✅ |
| green on light | #15803d | #dbeafe | 4.11 | ⚠️ known (as today) |
| greenDark on white | #166534 | #ffffff | 7.13 | ✅ |
| greenDark on light | #166534 | #dbeafe | 5.84 | ✅ |
| amber on white | #92400e | #ffffff | 7.09 | ✅ |
| amber on light | #92400e | #dbeafe | 5.81 | ✅ |
| amberMid on white | #b45309 | #ffffff | 5.02 | ✅ |
| amberMid on light | #b45309 | #dbeafe | 4.12 | ⚠️ known (as today) |
| red on white | #b91c1c | #ffffff | 6.47 | ✅ |
| red on light | #b91c1c | #dbeafe | 5.3 | ✅ |
| redDark on white | #991b1b | #ffffff | 8.31 | ✅ |
| redDark on light | #991b1b | #dbeafe | 6.81 | ✅ |
| white on primary, fixed (dark end) | #ffffff | #1e3a5f | 11.5 | ✅ |
| white on primary, fixed (light end) | #ffffff | #2563eb | 5.17 | ✅ |
| white on solid primary, fixed | #ffffff | #1e3a5f | 11.5 | ✅ |
| link on white | #1d4ed8 | #ffffff | 6.7 | ✅ |
| link on page | #1d4ed8 | #f8fafc | 6.41 | ✅ |
| link on info banner | #1d4ed8 | #eff6ff | 6.16 | ✅ |
| Open text on Open bg | #2563eb | #eff6ff | 4.75 | ✅ |
| Open text on white | #2563eb | #ffffff | 5.17 | ✅ |
| banner text on banner | #1e40af | #eff6ff | 8.01 | ✅ |
| banner dark text on banner | #1e3a8a | #eff6ff | 9.52 | ✅ |
| heading on white | #1e3a5f | #ffffff | 11.5 | ✅ |
| heading on info banner | #1e3a5f | #eff6ff | 10.57 | ✅ |

### Purple (`purple`, accent #6d28d9, light #f7f5ff)

| Pair | fg | bg | ratio | AA |
|---|---|---|---|---|
| accent text on white | #6d28d9 | #ffffff | 7.1 | ✅ |
| accent text on page | #6d28d9 | #f8fafc | 6.79 | ✅ |
| accent text on light | #6d28d9 | #f7f5ff | 6.58 | ✅ |
| accent text on btn93 | #6d28d9 | #eae1fa | 5.63 | ✅ |
| dark accent text on white | #35136c | #ffffff | 14.37 | ✅ |
| dark accent text on page | #35136c | #f8fafc | 13.74 | ✅ |
| dark accent text on light | #35136c | #f7f5ff | 13.32 | ✅ |
| dark accent text on add | #35136c | #d0baf3 | 8.21 | ✅ |
| dark accent text on btn93 | #35136c | #eae1fa | 11.4 | ✅ |
| white on filled accent | #ffffff | #6d28d9 | 7.1 | ✅ |
| Add button text on Add button | #35136c | #d0baf3 | 8.21 | ✅ |
| grey button text on pale accent (93) | #475569 | #eae1fa | 6.01 | ✅ |
| green on white | #15803d | #ffffff | 5.02 | ✅ |
| green on light | #15803d | #f7f5ff | 4.65 | ✅ |
| greenDark on white | #166534 | #ffffff | 7.13 | ✅ |
| greenDark on light | #166534 | #f7f5ff | 6.61 | ✅ |
| amber on white | #92400e | #ffffff | 7.09 | ✅ |
| amber on light | #92400e | #f7f5ff | 6.57 | ✅ |
| amberMid on white | #b45309 | #ffffff | 5.02 | ✅ |
| amberMid on light | #b45309 | #f7f5ff | 4.65 | ✅ |
| red on white | #b91c1c | #ffffff | 6.47 | ✅ |
| red on light | #b91c1c | #f7f5ff | 6 | ✅ |
| redDark on white | #991b1b | #ffffff | 8.31 | ✅ |
| redDark on light | #991b1b | #f7f5ff | 7.7 | ✅ |
| white on primary, fixed (dark end) | #ffffff | #1e3a5f | 11.5 | ✅ |
| white on primary, fixed (light end) | #ffffff | #2563eb | 5.17 | ✅ |
| white on solid primary, fixed | #ffffff | #1e3a5f | 11.5 | ✅ |
| link on white | #35136c | #ffffff | 14.37 | ✅ |
| link on page | #35136c | #f8fafc | 13.74 | ✅ |
| link on info banner | #35136c | #f3eefc | 12.63 | ✅ |
| Open text on Open bg | #35136c | #f6f2fd | 13.03 | ✅ |
| Open text on white | #35136c | #ffffff | 14.37 | ✅ |
| banner text on banner | #35136c | #f3eefc | 12.63 | ✅ |
| banner dark text on banner | #2b0f57 | #f3eefc | 14.1 | ✅ |
| heading on white | #260e4e | #ffffff | 16.73 | ✅ |
| heading on info banner | #260e4e | #f3eefc | 14.7 | ✅ |

### Green (`green`, accent #047857, light #dafbea)

| Pair | fg | bg | ratio | AA |
|---|---|---|---|---|
| accent text on white | #047857 | #ffffff | 5.48 | ✅ |
| accent text on page | #047857 | #f8fafc | 5.24 | ✅ |
| accent text on light | #047857 | #dafbea | 4.95 | ✅ |
| accent text on btn93 | #047857 | #dcfef4 | 5.1 | ✅ |
| dark accent text on white | #047253 | #ffffff | 5.94 | ✅ |
| dark accent text on page | #047253 | #f8fafc | 5.67 | ✅ |
| dark accent text on light | #047253 | #dafbea | 5.36 | ✅ |
| dark accent text on add | #047253 | #b0fde7 | 5.1 | ✅ |
| dark accent text on btn93 | #047253 | #dcfef4 | 5.52 | ✅ |
| white on filled accent | #ffffff | #047857 | 5.48 | ✅ |
| Add button text on Add button | #047253 | #b0fde7 | 5.1 | ✅ |
| grey button text on pale accent (93) | #475569 | #dcfef4 | 7.05 | ✅ |
| green on white | #15803d | #ffffff | 5.02 | ✅ |
| green on light | #15803d | #dafbea | 4.53 | ✅ |
| greenDark on white | #166534 | #ffffff | 7.13 | ✅ |
| greenDark on light | #166534 | #dafbea | 6.44 | ✅ |
| amber on white | #92400e | #ffffff | 7.09 | ✅ |
| amber on light | #92400e | #dafbea | 6.4 | ✅ |
| amberMid on white | #b45309 | #ffffff | 5.02 | ✅ |
| amberMid on light | #b45309 | #dafbea | 4.54 | ✅ |
| red on white | #b91c1c | #ffffff | 6.47 | ✅ |
| red on light | #b91c1c | #dafbea | 5.84 | ✅ |
| redDark on white | #991b1b | #ffffff | 8.31 | ✅ |
| redDark on light | #991b1b | #dafbea | 7.51 | ✅ |
| white on primary, fixed (dark end) | #ffffff | #1e3a5f | 11.5 | ✅ |
| white on primary, fixed (light end) | #ffffff | #2563eb | 5.17 | ✅ |
| white on solid primary, fixed | #ffffff | #1e3a5f | 11.5 | ✅ |
| link on white | #047253 | #ffffff | 5.94 | ✅ |
| link on page | #047253 | #f8fafc | 5.67 | ✅ |
| link on info banner | #047253 | #ebfef9 | 5.68 | ✅ |
| Open text on Open bg | #047253 | #f0fffa | 5.76 | ✅ |
| Open text on white | #047253 | #ffffff | 5.94 | ✅ |
| banner text on banner | #047253 | #ebfef9 | 5.68 | ✅ |
| banner dark text on banner | #036348 | #ebfef9 | 6.97 | ✅ |
| heading on white | #035941 | #ffffff | 8.37 | ✅ |
| heading on info banner | #035941 | #ebfef9 | 8 | ✅ |

### Teal (`teal`, accent #0e7490, light #d2fafe)

| Pair | fg | bg | ratio | AA |
|---|---|---|---|---|
| accent text on white | #0e7490 | #ffffff | 5.36 | ✅ |
| accent text on page | #0e7490 | #f8fafc | 5.12 | ✅ |
| accent text on light | #0e7490 | #d2fafe | 4.81 | ✅ |
| accent text on btn93 | #0e7490 | #dff5fc | 4.75 | ✅ |
| dark accent text on white | #0b5d74 | #ffffff | 7.41 | ✅ |
| dark accent text on page | #0b5d74 | #f8fafc | 7.09 | ✅ |
| dark accent text on light | #0b5d74 | #d2fafe | 6.65 | ✅ |
| dark accent text on add | #0b5d74 | #b5e9f8 | 5.64 | ✅ |
| dark accent text on btn93 | #0b5d74 | #dff5fc | 6.57 | ✅ |
| white on filled accent | #ffffff | #0e7490 | 5.36 | ✅ |
| Add button text on Add button | #0b5d74 | #b5e9f8 | 5.64 | ✅ |
| grey button text on pale accent (93) | #475569 | #dff5fc | 6.71 | ✅ |
| green on white | #15803d | #ffffff | 5.02 | ✅ |
| green on light | #15803d | #d2fafe | 4.5 | ✅ |
| greenDark on white | #166534 | #ffffff | 7.13 | ✅ |
| greenDark on light | #166534 | #d2fafe | 6.4 | ✅ |
| amber on white | #92400e | #ffffff | 7.09 | ✅ |
| amber on light | #92400e | #d2fafe | 6.36 | ✅ |
| amberMid on white | #b45309 | #ffffff | 5.02 | ✅ |
| amberMid on light | #b45309 | #d2fafe | 4.51 | ✅ |
| red on white | #b91c1c | #ffffff | 6.47 | ✅ |
| red on light | #b91c1c | #d2fafe | 5.81 | ✅ |
| redDark on white | #991b1b | #ffffff | 8.31 | ✅ |
| redDark on light | #991b1b | #d2fafe | 7.46 | ✅ |
| white on primary, fixed (dark end) | #ffffff | #1e3a5f | 11.5 | ✅ |
| white on primary, fixed (light end) | #ffffff | #2563eb | 5.17 | ✅ |
| white on solid primary, fixed | #ffffff | #1e3a5f | 11.5 | ✅ |
| link on white | #0b5d74 | #ffffff | 7.41 | ✅ |
| link on page | #0b5d74 | #f8fafc | 7.09 | ✅ |
| link on info banner | #0b5d74 | #ecfafd | 6.94 | ✅ |
| Open text on Open bg | #0b5d74 | #f1fbfe | 7.05 | ✅ |
| Open text on white | #0b5d74 | #ffffff | 7.41 | ✅ |
| banner text on banner | #0b5d74 | #ecfafd | 6.94 | ✅ |
| banner dark text on banner | #094b5d | #ecfafd | 9.03 | ✅ |
| heading on white | #084354 | #ffffff | 10.82 | ✅ |
| heading on info banner | #084354 | #ecfafd | 10.13 | ✅ |

### Rose (`rose`, accent #be123c, light #fff0f1)

| Pair | fg | bg | ratio | AA |
|---|---|---|---|---|
| accent text on white | #be123c | #ffffff | 6.29 | ✅ |
| accent text on page | #be123c | #f8fafc | 6.01 | ✅ |
| accent text on light | #be123c | #fff0f1 | 5.68 | ✅ |
| accent text on btn93 | #be123c | #fcdee6 | 5.01 | ✅ |
| dark accent text on white | #750b25 | #ffffff | 11.47 | ✅ |
| dark accent text on page | #750b25 | #f8fafc | 10.96 | ✅ |
| dark accent text on light | #750b25 | #fff0f1 | 10.37 | ✅ |
| dark accent text on add | #750b25 | #f8b4c5 | 6.73 | ✅ |
| dark accent text on btn93 | #750b25 | #fcdee6 | 9.14 | ✅ |
| white on filled accent | #ffffff | #be123c | 6.29 | ✅ |
| Add button text on Add button | #750b25 | #f8b4c5 | 6.73 | ✅ |
| grey button text on pale accent (93) | #475569 | #fcdee6 | 6.04 | ✅ |
| green on white | #15803d | #ffffff | 5.02 | ✅ |
| green on light | #15803d | #fff0f1 | 4.53 | ✅ |
| greenDark on white | #166534 | #ffffff | 7.13 | ✅ |
| greenDark on light | #166534 | #fff0f1 | 6.45 | ✅ |
| amber on white | #92400e | #ffffff | 7.09 | ✅ |
| amber on light | #92400e | #fff0f1 | 6.41 | ✅ |
| amberMid on white | #b45309 | #ffffff | 5.02 | ✅ |
| amberMid on light | #b45309 | #fff0f1 | 4.54 | ✅ |
| red on white | #b91c1c | #ffffff | 6.47 | ✅ |
| red on light | #b91c1c | #fff0f1 | 5.85 | ✅ |
| redDark on white | #991b1b | #ffffff | 8.31 | ✅ |
| redDark on light | #991b1b | #fff0f1 | 7.51 | ✅ |
| white on primary, fixed (dark end) | #ffffff | #1e3a5f | 11.5 | ✅ |
| white on primary, fixed (light end) | #ffffff | #2563eb | 5.17 | ✅ |
| white on solid primary, fixed | #ffffff | #1e3a5f | 11.5 | ✅ |
| link on white | #750b25 | #ffffff | 11.47 | ✅ |
| link on page | #750b25 | #f8fafc | 10.96 | ✅ |
| link on info banner | #750b25 | #fdecf1 | 10.07 | ✅ |
| Open text on Open bg | #750b25 | #fef1f4 | 10.43 | ✅ |
| Open text on white | #750b25 | #ffffff | 11.47 | ✅ |
| banner text on banner | #750b25 | #fdecf1 | 10.07 | ✅ |
| banner dark text on banner | #5d091e | #fdecf1 | 12.11 | ✅ |
| heading on white | #54081b | #ffffff | 14.71 | ✅ |
| heading on info banner | #54081b | #fdecf1 | 12.92 | ✅ |

### Amber (`amber`, accent #a64b07, light #fef3c7)

| Pair | fg | bg | ratio | AA |
|---|---|---|---|---|
| accent text on white | #a64b07 | #ffffff | 5.78 | ✅ |
| accent text on page | #a64b07 | #f8fafc | 5.53 | ✅ |
| accent text on light | #a64b07 | #fef3c7 | 5.19 | ✅ |
| accent text on btn93 | #a64b07 | #feebdd | 5 | ✅ |
| dark accent text on white | #7a3805 | #ffffff | 8.77 | ✅ |
| dark accent text on page | #7a3805 | #f8fafc | 8.38 | ✅ |
| dark accent text on light | #7a3805 | #fef3c7 | 7.87 | ✅ |
| dark accent text on add | #7a3805 | #fcd1b1 | 6.22 | ✅ |
| dark accent text on btn93 | #7a3805 | #feebdd | 7.57 | ✅ |
| white on filled accent | #ffffff | #a64b07 | 5.78 | ✅ |
| Add button text on Add button | #7a3805 | #fcd1b1 | 6.22 | ✅ |
| grey button text on pale accent (93) | #475569 | #feebdd | 6.55 | ✅ |
| green on white | #15803d | #ffffff | 5.02 | ✅ |
| green on light | #15803d | #fef3c7 | 4.5 | ✅ |
| greenDark on white | #166534 | #ffffff | 7.13 | ✅ |
| greenDark on light | #166534 | #fef3c7 | 6.4 | ✅ |
| amber on white | #92400e | #ffffff | 7.09 | ✅ |
| amber on light | #92400e | #fef3c7 | 6.37 | ✅ |
| amberMid on white | #b45309 | #ffffff | 5.02 | ✅ |
| amberMid on light | #b45309 | #fef3c7 | 4.51 | ✅ |
| red on white | #b91c1c | #ffffff | 6.47 | ✅ |
| red on light | #b91c1c | #fef3c7 | 5.81 | ✅ |
| redDark on white | #991b1b | #ffffff | 8.31 | ✅ |
| redDark on light | #991b1b | #fef3c7 | 7.46 | ✅ |
| white on primary, fixed (dark end) | #ffffff | #1e3a5f | 11.5 | ✅ |
| white on primary, fixed (light end) | #ffffff | #2563eb | 5.17 | ✅ |
| white on solid primary, fixed | #ffffff | #1e3a5f | 11.5 | ✅ |
| link on white | #7a3805 | #ffffff | 8.77 | ✅ |
| link on page | #7a3805 | #f8fafc | 8.38 | ✅ |
| link on info banner | #7a3805 | #fef4eb | 8.08 | ✅ |
| Open text on Open bg | #7a3805 | #fef6f0 | 8.21 | ✅ |
| Open text on white | #7a3805 | #ffffff | 8.77 | ✅ |
| banner text on banner | #7a3805 | #fef4eb | 8.08 | ✅ |
| banner dark text on banner | #622d04 | #fef4eb | 10.21 | ✅ |
| heading on white | #582804 | #ffffff | 12.21 | ✅ |
| heading on info banner | #582804 | #fef4eb | 11.25 | ✅ |

### Indigo (`indigo`, accent #4338ca, light #f0f3ff)

| Pair | fg | bg | ratio | AA |
|---|---|---|---|---|
| accent text on white | #4338ca | #ffffff | 7.9 | ✅ |
| accent text on page | #4338ca | #f8fafc | 7.55 | ✅ |
| accent text on light | #4338ca | #f0f3ff | 7.14 | ✅ |
| accent text on btn93 | #4338ca | #e5e3f8 | 6.28 | ✅ |
| dark accent text on white | #211b65 | #ffffff | 14.9 | ✅ |
| dark accent text on page | #211b65 | #f8fafc | 14.24 | ✅ |
| dark accent text on light | #211b65 | #f0f3ff | 13.46 | ✅ |
| dark accent text on add | #211b65 | #c2bfee | 8.5 | ✅ |
| dark accent text on btn93 | #211b65 | #e5e3f8 | 11.83 | ✅ |
| white on filled accent | #ffffff | #4338ca | 7.9 | ✅ |
| Add button text on Add button | #211b65 | #c2bfee | 8.5 | ✅ |
| grey button text on pale accent (93) | #475569 | #e5e3f8 | 6.02 | ✅ |
| green on white | #15803d | #ffffff | 5.02 | ✅ |
| green on light | #15803d | #f0f3ff | 4.53 | ✅ |
| greenDark on white | #166534 | #ffffff | 7.13 | ✅ |
| greenDark on light | #166534 | #f0f3ff | 6.44 | ✅ |
| amber on white | #92400e | #ffffff | 7.09 | ✅ |
| amber on light | #92400e | #f0f3ff | 6.4 | ✅ |
| amberMid on white | #b45309 | #ffffff | 5.02 | ✅ |
| amberMid on light | #b45309 | #f0f3ff | 4.54 | ✅ |
| red on white | #b91c1c | #ffffff | 6.47 | ✅ |
| red on light | #b91c1c | #f0f3ff | 5.84 | ✅ |
| redDark on white | #991b1b | #ffffff | 8.31 | ✅ |
| redDark on light | #991b1b | #f0f3ff | 7.51 | ✅ |
| white on primary, fixed (dark end) | #ffffff | #1e3a5f | 11.5 | ✅ |
| white on primary, fixed (light end) | #ffffff | #2563eb | 5.17 | ✅ |
| white on solid primary, fixed | #ffffff | #1e3a5f | 11.5 | ✅ |
| link on white | #211b65 | #ffffff | 14.9 | ✅ |
| link on page | #211b65 | #f8fafc | 14.24 | ✅ |
| link on info banner | #211b65 | #f0effb | 13.09 | ✅ |
| Open text on Open bg | #211b65 | #f4f3fc | 13.53 | ✅ |
| Open text on white | #211b65 | #ffffff | 14.9 | ✅ |
| banner text on banner | #211b65 | #f0effb | 13.09 | ✅ |
| banner dark text on banner | #1a1551 | #f0effb | 14.52 | ✅ |
| heading on white | #181349 | #ffffff | 17.1 | ✅ |
| heading on info banner | #181349 | #f0effb | 15.02 | ✅ |

### Slate (`slate`, accent #334155, light #f1f5f9)

| Pair | fg | bg | ratio | AA |
|---|---|---|---|---|
| accent text on white | #334155 | #ffffff | 10.35 | ✅ |
| accent text on page | #334155 | #f8fafc | 9.9 | ✅ |
| accent text on light | #334155 | #f1f5f9 | 9.45 | ✅ |
| accent text on btn93 | #334155 | #e9ecf2 | 8.75 | ✅ |
| dark accent text on white | #303d50 | #ffffff | 11 | ✅ |
| dark accent text on page | #303d50 | #f8fafc | 10.51 | ✅ |
| dark accent text on light | #303d50 | #f1f5f9 | 10.04 | ✅ |
| dark accent text on add | #303d50 | #ccd4e0 | 7.37 | ✅ |
| dark accent text on btn93 | #303d50 | #e9ecf2 | 9.3 | ✅ |
| white on filled accent | #ffffff | #334155 | 10.35 | ✅ |
| Add button text on Add button | #303d50 | #ccd4e0 | 7.37 | ✅ |
| grey button text on pale accent (93) | #475569 | #e9ecf2 | 6.4 | ✅ |
| green on white | #15803d | #ffffff | 5.02 | ✅ |
| green on light | #15803d | #f1f5f9 | 4.58 | ✅ |
| greenDark on white | #166534 | #ffffff | 7.13 | ✅ |
| greenDark on light | #166534 | #f1f5f9 | 6.51 | ✅ |
| amber on white | #92400e | #ffffff | 7.09 | ✅ |
| amber on light | #92400e | #f1f5f9 | 6.47 | ✅ |
| amberMid on white | #b45309 | #ffffff | 5.02 | ✅ |
| amberMid on light | #b45309 | #f1f5f9 | 4.58 | ✅ |
| red on white | #b91c1c | #ffffff | 6.47 | ✅ |
| red on light | #b91c1c | #f1f5f9 | 5.91 | ✅ |
| redDark on white | #991b1b | #ffffff | 8.31 | ✅ |
| redDark on light | #991b1b | #f1f5f9 | 7.59 | ✅ |
| white on primary, fixed (dark end) | #ffffff | #1e3a5f | 11.5 | ✅ |
| white on primary, fixed (light end) | #ffffff | #2563eb | 5.17 | ✅ |
| white on solid primary, fixed | #ffffff | #1e3a5f | 11.5 | ✅ |
| link on white | #334155 | #ffffff | 10.35 | ✅ |
| link on page | #334155 | #f8fafc | 9.9 | ✅ |
| link on info banner | #334155 | #f1f5f9 | 9.45 | ✅ |
| Open text on Open bg | #334155 | #f8fafc | 9.9 | ✅ |
| Open text on white | #334155 | #ffffff | 10.35 | ✅ |
| banner text on banner | #334155 | #f1f5f9 | 9.45 | ✅ |
| banner dark text on banner | #1e293b | #f1f5f9 | 13.35 | ✅ |
| heading on white | #1e293b | #ffffff | 14.63 | ✅ |
| heading on info banner | #1e293b | #f1f5f9 | 13.35 | ✅ |
