# Google Play Readiness — DuaSaku

## Current release snapshot

- Package: `com.duasaku.couplefinance`; app version `1.0.0` (`versionCode` 1).
- Expo SDK 58; configured Android target SDK 36 and compile SDK 37.
- Ads: none are configured or included in the app dependencies/source checks.
- Receipt camera capture is disabled pending OCR. Manual receipt-text entry/parsing remains.
- This worktree has uncommitted changes. No APK/AAB was rebuilt from them, and no store submission was made.

## Verified implementation and public pages

- [x] Privacy policy URL responds publicly: [duasaku-api.vercel.app/privacy](https://duasaku-api.vercel.app/privacy) (HTTP 200 checked during this task).
- [x] Account-deletion information responds publicly: [duasaku-api.vercel.app/delete-account](https://duasaku-api.vercel.app/delete-account) (HTTP 200 checked during this task).
- [x] Terms page responds publicly: [duasaku-api.vercel.app/terms](https://duasaku-api.vercel.app/terms) (HTTP 200 checked during this task).
- [x] Account deletion is implemented through backend endpoints, an in-app Settings action, and the public deletion page; API tests pass.
- [x] Cleartext-traffic configuration was removed from the Expo app configuration.
- [x] No ad SDK or placements are present; static release-contract checks pass.
- [x] Camera capture and `expo-camera` configuration/dependency are removed; manual receipt-text parsing remains.
- [x] Income actions use “Masukkan ke Saku” and summaries use “Masuk ke Saku”; records remain `income` and are counted in income totals.

These checks establish implementation or URL reachability, not legal adequacy, Play Console acceptance, or a store review outcome.

## Android permissions

- Explicit app configuration requests `INTERNET` and `ACCESS_NETWORK_STATE`.
- The resolved Expo prebuild configuration also lists `android.permission.READ_EXTERNAL_STORAGE` and `android.permission.WRITE_EXTERNAL_STORAGE`; review whether the installed Expo file-system module still needs these.
- `CAMERA` and `SYSTEM_ALERT_WINDOW` are absent from the resolved configuration.
- The prebuild configuration was inspected, but a generated Android manifest was not produced or inspected in this task. Do not treat this as manifest verification.

## Existing artifacts — stale for this worktree

- Preview APK: [download](https://expo.dev/artifacts/eas/du0TGv2y3L823HCCG8gsIYLo750plWWi6FPGYabPNSA.apk), built from commit `6589832c107e079fd524bbe7b7dbd98d6872eb66`. That commit is the current `HEAD`, but this artifact predates and does not contain the uncommitted worktree changes.
- Production AAB: [download](https://expo.dev/artifacts/eas/N_NWPG1e44rPKUnREQXF_REYSLqIOgx7_ohj-Q2VE0A.aab), built from commit `8504774da1e472104568cc1514d6d64e229cd103`; it also predates the current changes.
- Neither artifact should be used to validate the current implementation. A new build is still required after the changes are reviewed and committed.

## Owner and device checks — pending

- [ ] Confirm the release signing key and Play App Signing configuration in the owner’s Play Console.
- [ ] Complete the Play Console app-content declarations, including Data safety, content rating, target audience, and ads declaration.
- [ ] Review the privacy policy and terms for accuracy against the actual data collection, retention, and deletion behavior.
- [ ] Capture required phone/tablet screenshots and complete install, onboarding, transaction, account-deletion, and permission checks on real Android devices.
- [ ] Confirm whether the developer account must complete a closed-testing period before production access.
- [ ] Build and verify a new AAB from the reviewed, committed release source; then complete Play Console submission and review.

## Build commands (not run for this task)

- Preview APK: `eas build --profile preview --platform android`
- Production AAB: `eas build --profile production --platform android`
- Submit: `eas submit --profile production --platform android`
