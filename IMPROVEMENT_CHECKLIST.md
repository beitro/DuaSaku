# DuaSaku Improvement Checklist

Status: implementasi ringan fase 1; tanpa iklan dan tanpa integrasi OCR.

## Implemented locally

- [x] Native splash configuration uses the DuaSaku splash asset and cream background.
- [x] The Android window background uses `#FAF6F0` to reduce the white startup flash.
- [x] Registration and modal keyboard padding was reduced to prevent forms moving too far above the keyboard.
- [x] Camera permission denial shows a clear manual-entry fallback.
- [x] Successful camera capture no longer inserts a false OCR placeholder into the receipt text field.
- [x] Privacy Policy link handling includes an error state.
- [x] Camera permission is limited to the native camera use and is declared in Expo configuration.
- [x] No ad SDK or ad declaration is included in this release scope.

## Before the next build

- [ ] Commit all completed improvements before starting EAS.
- [ ] Run `npm run lint`.
- [ ] Run `npm run test:api`.
- [ ] Run `npm run test:vercel`.
- [ ] Run browser E2E tests without `--skip-browser`.
- [ ] Verify `npx expo config --type public --json`.
- [ ] Verify target SDK 36 and compile SDK 37 in the generated Android manifest.
- [ ] Verify no extra Android permissions beyond the app's required set.

## Real Android device checks

- [ ] Cold start shows the DuaSaku logo/splash without a visible white flash.
- [ ] Registration password field stays visible and scrollable above the keyboard.
- [ ] Login, reset-password, Quick Entry, recurring-bill, and settings modals stay above the keyboard.
- [ ] Small-screen Android devices can scroll every modal to its submit action.
- [ ] Camera permission prompt, denied state, and manual-text fallback are clear.
- [ ] Privacy Policy link opens successfully and has an error fallback.
- [ ] Exported `.xlsx` opens correctly in Android spreadsheet apps for populated and empty months.
- [ ] Account deletion UI explains scope and handles password/reset failure clearly.
- [ ] Splash, logo, loading indicator, and reduce-motion behavior are visually correct.

## E2E coverage to add

- [ ] Camera permission denied and manual receipt entry.
- [ ] Privacy Policy link failure/success behavior.
- [ ] Account deletion confirmation and successful or failed deletion.
- [ ] `.xlsx` export with and without transactions.
- [ ] Recurring-bill modal at small viewport and with keyboard open.
- [ ] Registration and password-reset fields with keyboard open.
- [ ] Cold-start splash and reduced-motion loading state.

## Google Play release gate

- [ ] Commit and build the production AAB.
- [ ] Upload AAB and complete Play App Signing.
- [ ] Complete Data Safety declarations.
- [ ] Complete content rating and target audience declarations.
- [ ] Prepare reviewer test account and access instructions.
- [ ] Create at least two real Android screenshots.
- [ ] Verify privacy, deletion, terms, and support contact URLs.
- [ ] Finish closed-test requirements when required by the developer account.

Deferred until a separate approved scope:

- [ ] OCR/ML Kit receipt scanning.
- [ ] Freemium subscription or soft paywall.
- [ ] Advertising SDK and ad declarations.
