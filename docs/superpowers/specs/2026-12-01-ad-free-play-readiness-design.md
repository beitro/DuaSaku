# Ad-Free Play Readiness Design

## Intent

Prepare DuaSaku's local app and release checklist for an ad-free first release. Receipt OCR is deferred; the user chose to disable camera capture until OCR is ready.

## Goals

- Keep the core app free of advertising SDKs and ad placements.
- Remove the receipt-camera path and its Android permission until OCR can produce useful results.
- Preserve manual transaction entry and receipt-text paste as fallbacks.
- Replace user-facing “Pemasukan” labels with an explicit wallet-addition label: action buttons use “Masukkan ke Saku”; summaries and transaction types use “Masuk ke Saku”. Keep the internal `income` type and continue counting these transactions in income totals and reports, as requested.
- Keep the longer action label inside its button at narrow widths by allowing it to wrap or shrink without clipping or overflowing.
- Finish the previously identified local release improvements: clear action labels, distinguish destructive actions from safe actions, and keep forms usable with the keyboard open.
- Make the readiness checklist accurately distinguish verified repository work from tasks requiring the Play Console owner.

## Non-goals

- Implement OCR, ads, subscriptions, analytics, or other new monetization.
- Submit an AAB/APK or change Play Console declarations.
- Claim real-device, signing, or Play Console verification without evidence.
- Change account-deletion scope or perform deletion against production data.

## Approaches

1. **Release-focused local fixes (recommended):** complete only the agreed ad-free UX, defer camera/OCR, verify the Android manifest and automated checks, and keep owner-only Console tasks clearly pending. This removes misleading functionality and avoids unnecessary sensitive permissions without expanding the release.
2. **Add OCR or ads now:** would add native dependencies, permissions/data disclosures, and another build/test cycle; this conflicts with deferring OCR and the decision to launch without ads.
3. **Update documentation only:** has lower risk but leaves the camera placeholder and usability issues unresolved.

## Constraints and calls

- No ad SDK or placements are to be added.
- Camera capture remains disabled until on-device OCR is implemented and approved for a later build.
- Wallet-addition labels change only the displayed copy; transaction storage and income calculations remain unchanged.
- Existing uncommitted changes belong to concurrent work and must be preserved; integrate with them rather than reverting or replacing them.
- Do not build, deploy, submit, push, or commit as part of this work.
- Play Console declarations, real-device screenshots, and real-device interaction checks remain owner/device tasks unless separately authorized and available.

## Implementation outline

- Align the receipt UI, Expo configuration, and generated Android manifest so no camera permission is requested while OCR is deferred.
- Update dashboard, entry, analytics, transaction-filter, category, and Excel-export labels while preserving `income` calculation behavior.
- Complete approved local UX fixes without changing unrelated behavior.
- Correct the Play-readiness checklist to reflect the actual verified configuration and list external blockers separately.
- Run the focused typecheck and repository tests; report any verification that requires a real Android device or owner access.
