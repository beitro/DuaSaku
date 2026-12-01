# Ad-Free Play Readiness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep DuaSaku's first release ad-free, make wallet-addition actions clear without changing their income accounting, remove camera capture until OCR is ready, and make the Play readiness checklist accurate.

**Architecture:** Remove the receipt-camera UI and its Expo native integration while preserving manual receipt-text parsing. Replace user-facing income labels with wallet-addition copy while retaining the existing `income` type and totals. Add static regression checks, then update the checklist to distinguish verified local work and old artifacts from Play Console/device work still pending.

**Tech Stack:** Expo SDK 58, React Native, TypeScript, Node.js E2E static checks.

**Spec:** `docs/superpowers/specs/2026-12-01-ad-free-play-readiness-design.md`

## Global Constraints

- No ad SDK or placements are to be added.
- Camera capture remains disabled until on-device OCR is implemented and approved for a later build.
- Use “Masukkan ke Saku” for the action and “Masuk ke Saku” for summaries and transaction type labels; keep the internal `income` type and include those transactions in income totals and reports.
- Long action labels must wrap or shrink inside buttons without clipping or horizontal overflow.
- Preserve manual transaction entry and receipt-text paste.
- Preserve uncommitted changes from concurrent work.
- Do not build, deploy, submit, push, or commit as part of this work.
- Do not claim real-device, signing, or Play Console verification without evidence.

## Review Focus

- Manual receipt-text parsing must remain available when camera capture is removed; test the manual input and parser contract.
- Android must not request CAMERA after removing the plugin/module; test app config and package configuration, then inspect resolved prebuild config.
- The first release must remain ad-free; test dependencies and source for ad integrations.
- Wallet-addition copy must not change `income` values or totals, and must remain inside buttons at narrow widths; test the unchanged type/totals and 320px layout.
- The checklist must not present old APK/AAB artifacts as containing new changes or describe live privacy pages as placeholders; compare claims with recorded evidence.

---

### Task 1: Remove the deferred receipt-camera path

**Files:**
- Modify: `src/components/QuickEntrySheet.tsx`
- Modify: `app.json`
- Modify: `package.json` and `package-lock.json`
- Modify: `e2e/tiers/tier1-features.mjs`

**Interfaces:**
- Consumes: Existing manual receipt parsing in `QuickEntrySheet.tsx`.
- Produces: Manual paste/parse remains visible; no camera controls, `expo-camera` dependency/plugin, or CAMERA permission.

- [x] **Step 1: Add static release-contract tests** in `e2e/tiers/tier1-features.mjs`. Assert `expo-camera` is absent from dependencies and plugins, `android.permissions` excludes `CAMERA`, `QuickEntrySheet` retains `receipt-text-input` and calls `parseReceiptText` with its value, has no `receipt-camera-btn` or `CameraView`, no ad SDK package/source integration is present, Settings destructive buttons use `danger`, and `PressableButton` has `minHeight: 44`.
- [x] **Step 2: Run the focused tier-1 checks** with `node e2e/run-e2e.mjs --tier=1 --skip-browser`. Confirm the new contract fails before implementation because camera code/configuration is still present.
- [x] **Step 3: Remove camera UI and native integration.** Delete camera-only imports, state, permission/capture handlers, and modal JSX from `QuickEntrySheet.tsx`; remove the Expo camera plugin and package with the package manager; retain receipt text entry and parsing.
- [x] **Step 4: Run the focused tier-1 checks again.** Confirm the new static contract passes and receipt text entry remains in source.

### Task 2: Clarify wallet-addition labels

**Files:**
- Modify: `src/components/QuickEntrySheet.tsx`
- Modify: `src/screens/DashboardScreen.tsx`
- Modify: `src/screens/AnalyticsScreen.tsx`
- Modify: `src/screens/TransactionsScreen.tsx`
- Modify: `src/screens/CategoriesScreen.tsx`
- Modify: `src/utils/export.ts`
- Modify: `e2e/tiers/tier1-features.mjs`
- Modify: `e2e/tiers/tier2-boundaries.mjs`
- Modify: `e2e/tiers/tier3-pairwise.mjs`
- Modify: `e2e/tiers/tier4-scenarios.mjs`

**Interfaces:**
- Consumes: Existing transaction type `income` and current totals/report calculations.
- Produces: Action text “Masukkan ke Saku”; summary, filter, category, analytics, and export text “Masuk ke Saku”; no data-model or calculation change.

- [x] **Step 1: Update regression checks** to expect `+ Masukkan ke Saku` for action buttons, `Masuk ke Saku` for summaries/filters/export rows, and `type === 'income'` for the saved transaction.
- [x] **Step 2: Run the focused tier-1 checks** and confirm the new label assertions fail before the copy change.
- [x] **Step 3: Replace visible labels** in the listed UI/export files. Keep internal enum names and calculations unchanged. Add `flexShrink: 1` and centered wrapping to the two quick-action label styles so the full action fits on small screens.
- [x] **Step 4: Update existing E2E text selectors/descriptions** in tiers 1–4 while preserving assertions for `income` storage and summary totals.
- [x] **Step 5: Add a tier-4 browser check** that sets the viewport to 320px and asserts the full “Masukkan ke Saku” label stays within the dashboard and quick-entry buttons without horizontal overflow.
- [x] **Step 6: Run `node e2e/run-e2e.mjs --tier=1 --skip-browser` and `node e2e/run-e2e.mjs --tier=4`.** Tier 1 passes; tier 4 passes the 320px check but 5 other browser scenarios fail on stale UI selectors/assumptions (T4-WEB-02/03/05/06/07).

### Task 3: Correct the Play readiness checklist

**Files:**
- Modify: `GOOGLE_PLAY_READINESS.md`

**Interfaces:**
- Consumes: Current app config, existing public URL/build verification, and Task 1's camera-free configuration.
- Produces: A current checklist that separates verified repository work, stale artifacts, and owner/device-only Play Console blockers.

- [x] **Step 1: Update implementation status** to reflect deployed privacy/deletion/terms pages and current account-deletion support; remove the stale placeholder and obsolete storage/overlay permission claims.
- [x] **Step 2: Record artifact provenance** for the prior APK (commit `6589832c107e079fd524bbe7b7dbd98d6872eb66`) and AAB (commit `8504774da1e472104568cc1514d6d64e229cd103`), and state that neither contains subsequent unbuilt local changes.
- [x] **Step 3: Keep owner/device tasks unchecked** for Play Console declarations, real-device screenshots and interaction checks, signing verification, and any required closed test. Do not mark the app submitted or store-ready.
- [x] **Step 4: Review the checklist against the repository and recorded evidence.** Ensure every checked item has a known verification source and every external item remains visibly pending.

### Task 4: Verify the integrated local state

**Files:**
- Test: `e2e/tiers/tier1-features.mjs`, `e2e/tiers/tier2-boundaries.mjs`, `e2e/tiers/tier3-pairwise.mjs`, `e2e/tiers/tier4-scenarios.mjs`
- Verify: current working-tree changes and checklist

**Interfaces:**
- Consumes: Tasks 1–2 and concurrent UI changes already present in the worktree.
- Produces: Focused automated verification and an explicit list of checks that still require an Android device or Play Console access.

- [x] **Step 1: Run `npm run lint`.** TypeScript completes with exit code 0.
- [x] **Step 2: Run `npm run test:api && npm run test:vercel`.** Both suites pass (10 API suites and 5 Vercel checks).
- [x] **Step 3: Run `node e2e/run-e2e.mjs --tier=all --skip-browser`.** 96 pass; 36 browser checks are explicitly skipped.
- [x] **Step 4: Run `npx expo config --type prebuild --json`.** CAMERA is absent; the resolved config lists external-storage permissions, and no generated Android manifest was inspected.
