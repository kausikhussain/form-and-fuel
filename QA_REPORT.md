# BAYLINE — QA Summary Report

*(Consolidated summary; granular breakdowns live in [FUNCTIONAL_TEST_REPORT.md](FUNCTIONAL_TEST_REPORT.md), [VISUAL_QA_REPORT.md](VISUAL_QA_REPORT.md), [RESPONSIVE_REPORT.md](RESPONSIVE_REPORT.md), [ACCESSIBILITY_REPORT.md](ACCESSIBILITY_REPORT.md), [PERFORMANCE_BEFORE_AFTER.md](PERFORMANCE_BEFORE_AFTER.md), and [docs/reports/qa-results.json](docs/reports/qa-results.json).)*

- `npm run models:check`: **7 / 7 GLBs READY** (`Installed GLBs: 7 / 7`)
- `npm run typecheck`: **0 errors**
- `npm run build`: **Passed** (`out/` static export)
- `node tests/qa.mjs` (`task-1255`, post-optimization):
  - `consoleErrors`: **0**
  - `pageErrors`: **0**
  - `failedRequests`: **0**
  - `axeTotal`: **0** (`axeSerious: []`)
  - Viewports (`1920×1080`, `1536×864`, `1440×900`, `1366×768`, `1280×720`, `1024×768`, `844×390`, `834×1194`, `768×1024`, `390×844`, `375×812`, `320×568`): **`0 px` horizontal overflow on all 12**
  - Key interactions verified: `inspectorControlsOk: true`, `nextCarVisible` on `1366×768` & `1280×720`, `filmsChecks` (`3,000 -> 3,409` RPM, `largeModalVisible: true`), `passIssued: true`, `finaleDownBeforeReset: "1 of 7 down"` -> `"0 of 7 down"`, `mobileMenuOpened: true`, `reducedMotionStartedInside: true`, `noWebglFallbackVisible: true`.
