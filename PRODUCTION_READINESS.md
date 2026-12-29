# BAYLINE — Production Readiness Summary (2.0)

**Assessment Date:** 2026-12-21  
**Final Build & Verification Gates (`task-1571` & `task-1576`):**
- `node scripts/optimize-cars.mjs` + `npm run models:check`: **`7 / 7 READY`** (`1.36 MB` far / `5.20 MB` light / `13.69 MB` full across all 7 vehicles in [public/models/installed.json](file:///e:/BAYLINE/bayline-showcase/public/models/installed.json)).
- `npm run typecheck`: **`0`** TypeScript errors.
- `npm run build`: Next.js 16.5.3 Turbopack static export (`out/`) compiled cleanly (`Compiled successfully in 968ms`).
- `node scripts/perf-deep-profile.mjs docs/reports/deep-after.json`: Cold Hero **`59.6 FPS` (`16.77 ms` avg / `27.9 ms` max)** vs `2.4 FPS` (`418.97 ms` avg) before; Usable Exterior **`3,291 ms`** (`-51.6%` Cold) & **`4,681 ms`** (`-40.8%` Warm); FCP **`808 ms`** Cold / **`1,116 ms`** Throttled Fast-4G Mobile; Initial JS Heap **`25.44 MB`** (`-40.0%`); `CLS = 0`; **`dpr: 1.0`** sustained through `#the-end`.
- `npm run qa` (`tests/qa.mjs`): **`0` console errors, `0` page errors, `0` failed requests, `0` `axe-core` violations, `0 px` horizontal overflow across all 12 viewports**, and verified visual parity across `Before 2.0` vs `After 2.0` screenshots.

---

## Verdict: Ready for Portfolio / Non-Commercial Flagship; Owner Action Required Before Commercial Deployment

- **Technical Engineering Status (Complete):** Genuine 7-vehicle 3-tier Draco GLB streaming (`P0–P4`), real-GLB offline Hero preview WebP handover, shared clearcoat PBR shader key (`customProgramCacheKey`), deferred code-split below-fold landmarks (`CLS = 0`), single shared WebGL canvas with viewport/scissor sleeping, ref-counted cache trimming, real interactive Inspector / Race / Wind Tunnel / Stunts / Films / All Seven / Demo Pass / Physics Finale, and full keyboard/a11y/fallback support.
- **Remaining Non-Commercial Licensing / Variant Conditions (see [OWNER_ACTIONS.md](file:///e:/BAYLINE/bayline-showcase/OWNER_ACTIONS.md)):**
  1. `bmw-m2-g87.glb` and `maserati-mc20.glb` are **CC BY-NC-SA 4.0** (non-commercial) and must be swapped for commercial-licensed equivalents before commercial deployment.
  2. Porsche (`2019 911 Carrera S Cabriolet`) and Maserati (`2021 MC20`) remain honestly titled to match the exact downloaded geometry in `Cars/`.
  3. Audio remains cleanly muted pending licensed engine stems (`src/lib/audio.ts`), and wind tunnel flow remains explicitly labeled as non-CFD visualization.
