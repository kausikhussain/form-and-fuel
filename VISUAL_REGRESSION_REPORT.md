# BAYLINE — Visual Regression Report (Before 2.0 vs After 2.0)

**Comparison Archives:** [docs/screenshots/before/](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/before/01-hero.png) vs freshly generated [docs/screenshots/](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/01-hero.png) (`1920x1080` + `390x844`, `npm run qa` after final edit)

---

## 1. Visual Regression Catch & Fix During Audit

During mid-run visual comparison of the intermediate `far` GLB pass against `docs/screenshots/before/`, two real fidelity defects were caught and eliminated before final sign-off:

1. **Porsche 911 Hood/Trim Metallic Flattening in `01-hero` & `02-hall`:**
   - **Cause:** Stripping `metallicRoughnessTexture` inside `bakeAverageBaseColorsAndStripTextures()` without sampling its green (roughness) and blue (metalness) channels left secondary glTF trim/cavity materials at `metallicFactor = 1.0, roughnessFactor = 0.25`, plus aggressive `weld(0.0018)` / `farError(0.022)` pinched 911 body normals.
   - **Fix Applied ([scripts/optimize-cars.mjs](file:///e:/BAYLINE/bayline-showcase/scripts/optimize-cars.mjs)):** Added `sharp` 1x1 sampling of `metallicRoughnessTexture` channels (`G -> roughness`, `B -> metallic`), eased `911` `farSimplify` (`0.055 -> 0.11`, `39,141` tris) and `farError` (`0.007`), and reduced `far` `weld` tolerance (`0.00055`).
2. **Porsche 911 Soft-Top / Windshield Patch in `14-all-seven-night`:**
   - **Cause:** Overhead camera views exposed low-ratio decimated top-surface triangles on `911-far`.
   - **Fix Applied ([AllSevenScene.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/scenes/AllSevenScene.ts)):** Switched `All Seven` bay rigs from `'far'` to `'light'` (`49k–72k` tris, already cached in `gltfCache` after `#showroom`/`#race`, costing `0` extra network transfers).

---

## 2. Verified Final Screenshot Matrix (`before/` vs `after`)

| Scene Shot | Key Visual Elements Verified | Regression Status |
|---|---|---|
| [`01-hero.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/01-hero.png) | BAYLINE illuminated gable facade, wet mirror reflections across all 7 real GLB cars, clean crisp white Porsche 911 | **Match (Pass)** |
| [`02-hall.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/02-hall.png) | Illuminated architectural corridor, smooth 911 hood/trim speculars, readable model wall reflections (`Revuelto`, `i8`, `M2`, `Chiron`) | **Match (Pass)** |
| [`04-studio.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/04-studio.png) | High-detail `full` 911 Carrera S Cabriolet (`225,661` tris) in `Shark Blue` clearcoat, intact rims/carbon/glass | **Match (Pass)** |
| [`05-top-view.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/05-top-view.png) | Overhead clearcoat highlights, interior steering/cockpit detail through windshield, clean roof geometry | **Match (Pass)** |
| [`07-race.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/07-race.png) | 7 real vehicles staggered by manufacturer 0-100 timing (`2.4 s First` Chiron) | **Match (Pass)** |
| [`09-pressure.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/09-pressure.png) | Illustrative red nose / blue low-pressure aero gradient + streamline particles + floor reflection | **Match (Pass)** |
| [`14-all-seven-night.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/14-all-seven-night.png) | All 7 cars crisp from overhead (`light` tier), clean 911 soft top & windshield, night beam cones | **Match (Pass)** |
| [`16-pass.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/16-pass.png) | Slanted yellow stripe, glowing red tail streak, live captured canvas thumbnail on `"Alex Mercer"` DEMO PASS card | **Match (Pass)** |
| [`17-the-end.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/17-the-end.png) | `BAYLINE` rigid-body 3D block lettering with `I` toppled (`1 of 7 down`), crimson/blue racing ribbon intact | **Match (Pass)** |
| [`mobile-390x844.png`](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/mobile-390x844.png) | Narrow floating mobile header (`MENU`), clean bottom 5-slot dial bar, `0 px` overflow | **Match (Pass)** |
