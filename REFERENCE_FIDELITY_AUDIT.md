# BAYLINE — Reference Fidelity Audit

**Audit Date:** 2026-12-21  
**Baseline:** All 17 supplied screenshots in `screenshots/01-hero.jpg` – `screenshots/17-the-end.jpg` plus `prompts.md`, `pseudocode.md`, and `how-we-made.md`.

## 1. Locked 14-Part Structure Verification

| Order | Locked Section | Implementation File | Status |
|---:|---|---|---|
| 01 | Animated logo preloader | `src/components/layout/Preloader.tsx` | **LOCKED & MATCHED** (inline Web Worker `OffscreenCanvas`, shared `logoPoints.ts`) |
| 02 | Narrow floating BAYLINE navigation | `src/components/navigation/Header.tsx` | **LOCKED & MATCHED** (slanted dark/light adaptive bar, gable active outline, Book button, sound icon, slatted mobile menu) |
| 03 | Exterior architectural showroom | `src/engine/scenes/ShowroomScene.ts` | **LOCKED & MATCHED** (central gable neon outline, BAYLINE facade, 7-car forecourt, wet floor reflection) |
| 04 | Showroom entrance opening animation | `src/engine/scenes/ShowroomScene.ts` | **LOCKED & MATCHED** (22 rotating blades, 7.2 s deterministic timeline, skip & reduced-motion) |
| 05 | Interior seven-car exhibition corridor | `src/engine/scenes/ShowroomScene.ts` | **LOCKED & MATCHED** (V-beams, hanging lamps, 9 scroll stops, alternating colored walls, bottom dial) |
| 06 | Individual vehicle walk-around & inspector | `src/components/showroom/ShowroomSection.tsx` | **LOCKED** (3D wall & right panel preserved; verified photo display replaces fake procedural mesh until GLBs arrive) |
| 07 | 0–100 acceleration simulation | `src/engine/scenes/RaceScene.ts` / `RaceSection.tsx` | **LOCKED & MATCHED** (paper ground, clock, 5 start lamps, 7 lanes, painted lane names, exact board) |
| 08 | Wind tunnel experience | `src/engine/scenes/WindTunnelScene.ts` | **LOCKED** (dark navy tunnel, giant figure, 420 illustrative smoke lines, roster switcher; real CFD PENDING) |
| 09 | Sideways stunt photography gallery | `src/components/stunts/StuntsSection.tsx` | **LOCKED & MATCHED** (violet ground, 14 CC-licensed drift/burnout photos, curved kerb ribbon, fullscreen viewer) |
| 10 | Interactive automotive films | `src/components/films/FilmsSection.tsx` | **LOCKED & MATCHED** (semicircular rev counter, 7 real Mixkit `10.0 s` clips + `2×4` sprite sheet, needle spring) |
| 11 | All Seven aerial car park | `src/engine/scenes/AllSevenScene.ts` | **LOCKED & MATCHED** (top-down bay lines, day→dusk→night scroll, sequential headlights) |
| 12 | Book a Drive demonstration experience | `src/engine/scenes/BookingScene.ts` / `BookingSection.tsx` | **LOCKED & MATCHED** (slanted color wall, car selector, live snapshot pass, torn stub, `DEMO PASS — NOT A BOOKING`) |
| 13 | Interactive 3D physics finale | `src/engine/scenes/FinaleScene.ts` | **LOCKED & MATCHED** (7 extruded 3-stripe `BAYLINE` letters, overhead lamps, parking outline, `cannon-es` physics, live down count) |
| 14 | Footer & credits | `src/components/finale/FinaleSection.tsx` | **LOCKED & MATCHED** (7-car picker, disclaimer, attribution) |

## 2. Candidate 3D Model Acquisition Checklist (Supplied by Owner)

All candidate URLs, prices, polygon counts, licenses, and exact generation/market warnings are recorded machine-readably in [public/models/manifest.json](public/models/manifest.json).

| # | Car | Variant Warning | Primary Candidate |
|---:|---|---|---|
| 1 | **Ferrari SF90 Stradale** | Standard SF90 Stradale (NOT SF90 XX) | CGTrader `$25` (`b8d505ef-...`, ~230k tris, 92.5 MB glTF/GLB — verify Stradale trim) |
| 2 | **Porsche 911 Turbo S Cabriolet (992)** | Lock `992.1` (650 PS / 2.8 s / 330 km/h / Cd 0.33) vs `992.2` (711 PS / 2.6 s / 322 km/h) | CGTrader `$149` (no AI use) or HKV Studios RenderHub (~438k polys, 4.3 GB, IP-restricted) |
| 3 | **Lamborghini Revuelto** | Base Revuelto coupé (NOT Revuelto SV) | Sketchfab Anatolian Studios (free, ~548k tris — verify license) or CGTrader `$39.99` |
| 4 | **BMW i8 Coupé** | Coupé I12 (NOT Roadster) | Sketchfab `salza` (CC BY 4.0, 382k faces) or 3DCadBrowser |
| 5 | **BMW M2** | **CRITICAL:** `07-race.jpg` = `4.5 s` (**F87 6MT** `manuelcontento`, CC BY 4.0). Do NOT pair **G87 2023** (`BlackSnow02`, ~377k tris, tagged BeamNG.drive) with F87 `4.5 s` specs! | Sketchfab `manuelcontento` F87 (CC BY 4.0, 678k faces) |
| 6 | **Maserati GT2 Stradale** | Road car (NOT MC20 GT2 racecar). **Market specs:** EU = `640 PS / 324 km/h / 2.8 s`; US = `631 hp / >201 mph / <2.8 s`. Project uses **EU figures** explicitly. | RenderHub `3dacuvision` `$79` (check IP-restricted terms); TurboSquid low-poly for far LOD only |
| 7 | **Bugatti Chiron** | **CRITICAL:** `07-race.jpg` = `2.3 s` (**Pur Sport**). If buying base **2016 Chiron** (`$29.99` / `$2.99` CGTrader), update specs to `2.4 s / 420 km/h / 1,995 kg`. Never use Chiron Profilée. | CGTrader `$29.99` (~1M polys, no textures) or `$2.99` (8.25 MB GLB — verify quality) |

## 3. Structural Recoveries Applied in This Pass
1. Restored **unobstructed giant glowing wall visibility** inside `02-hall`, `03-bay`, `04-studio`, and `06-next-car` by slimming monolith bezels (`photoPlinth.ts`), pulling hall plates lower (`0.68–0.74` scale), and dropping the boxed inspector frame so the real 3D blue `911` / `i8` wall shows cleanly behind the car.
2. Restored **painted lane labels** across the `07-race` asphalt start line.
3. Restored **7 overhead downlight bars & floor parking outline rectangle** around the extruded `BAYLINE` letters in `17-the-end`.
4. Lifted `"GT2"` stage wordmark cleanly above the car in `15-book`.
5. Wired `DRACOLoader` into [src/engine/gltfDropIn.ts](src/engine/gltfDropIn.ts) for instant drop-in replacement once purchased/downloaded `.glb` models are placed in `public/models/`.
