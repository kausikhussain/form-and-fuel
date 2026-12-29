# BAYLINE — Functional Test Report (2.0 Final Verification)

**Execution Command:** `npm run qa` ([tests/qa.mjs](file:///e:/BAYLINE/bayline-showcase/tests/qa.mjs)) against production static bundle (`out/` built via `next build`)  
**Browser Engine:** Microsoft Edge (Chromium ANGLE D3D11)  
**Latest Verified Result (`task-1576`):** Exited `0` — `consoleErrors: 0`, `pageErrors: 0`, `failedRequests: 0`

| Automated Gate / Interaction Check | Result | Verified Observed Output (`task-1576`) |
|---|---|---|
| Asset Pipeline (`npm run models:check`) | Passed | `7 / 7` Draco GLBs verified in [public/models/installed.json](file:///e:/BAYLINE/bayline-showcase/public/models/installed.json) (`1.36 MB` far / `5.20 MB` light / `13.69 MB` full) |
| TypeScript (`npm run typecheck`) | Passed | `0` compiler errors (`tsc --noEmit`) |
| Static Next.js Build (`npm run build`) | Passed | `Compiled successfully`, routes `/`, `/_not-found`, `/icon.svg` built cleanly into `out/` |
| Preloader + 7-GLB `far` Forecourt & Hero Preview | Passed | `01-hero.png` rendered all 7 3D cars on wet forecourt (`dpr: 1.0`, `heroFrames: 59.6 FPS` in `deep-after.json`) |
| Showroom Opening (`Open` -> `Skip entrance`) & Hall | Passed | `timeToEnterShowroomMs: 467 ms`, `02-hall.png` & bay `911` (`03-bay.png`) |
| Inspector Paint, Light Wall, Headlights & Camera | Passed | `inspectorControlsOk: true` (`Shark Blue`, `Carrara White`, `White`/`Stripes`/`To match`, headlights toggle, `Top` camera view + `full` GLB stream) |
| `Previous` / `Next car` Stepping + Viewport Bounds | Passed | `nextCarVisible_1366x768.ok: true`, `nextCarVisible_1280x720.ok: true` |
| `0 to 100` Acceleration Simulation | Passed | Countdown + launch rendered 7 real 3D vehicles (`07-race.png`, `14.76 ms` avg) |
| Wind Tunnel & Pressure Visualization | Passed | Switched `SF90` -> `911` (`0.30`), toggled pressure illustration (`09-pressure.png`, `16.55 ms` avg, `71` draw calls) |
| Sideways Stunt Gallery & Lightbox | Passed | Opened drift photo fullscreen and closed cleanly on `Escape` |
| Films (`Idle to redline`) & Modal | Passed | `initialRpm: "3,000"`, `scrolledRpm: "3,330"`, `largeModalVisible: true`, `Pause`/`Play` toggled |
| All Seven Day -> Night Transition | Passed | Overhead bay renders (`14-all-seven-night.png`) using crisp cached `'light'` rigs |
| Take One Out (`DEMO PASS — NOT A BOOKING`) | Passed | Live canvas stage thumbnail + `"Alex Mercer"` pass generated (`passIssued: true`, `16-pass.png`) |
| Physics Finale (`BAYLINE` Rigid-Body Letters) | Passed | Car steered into letters (`finaleDownBeforeReset: "1 of 7 down"`), `Stand them up` reset to `"0 of 7 down"` |
| Mobile Slatted Drawer (`390x844`) | Passed | `mobileMenuOpened: true`, closed cleanly |
| `prefers-reduced-motion: reduce` | Passed | `reducedMotionStartedInside: true` |
| `--disable-webgl` Graceful Fallback | Passed | `noWebglFallbackVisible: true` |
