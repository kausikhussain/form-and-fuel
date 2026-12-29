# BAYLINE — Project Audit

**Audit Date:** 2026-12-21  
**Project Root:** `E:\BAYLINE\bayline-showcase`  
**Stack:** Next.js `16.5.3` (`output: 'export'`), React `19.3.1`, TypeScript `5.8`, Three.js `0.187.0` (`GLTFLoader` + local `/draco/` `DRACOLoader`), GSAP `3.15.1` (`ScrollTrigger`), Lenis `1.3.32`, `cannon-es` `0.20.0`, Playwright + `axe-core`.

---

## 1. Existing Architecture & Structure

- **One Shared Fixed WebGL Canvas ([src/engine/engineCore.ts](src/engine/engineCore.ts)):** Renders all 3D panes (`ShowroomScene`, `RaceScene`, `WindTunnelScene`, `AllSevenScene`, `BookingScene`, `FinaleScene`) sequentially via batched `getBoundingClientRect()` measurements and `viewport` / `scissor` isolation.
- **Proximity-Gated Incremental Scene Build:** Builds `showroom` immediately and defers downstream scenes (`wind-tunnel`, `all-seven`, `book`, `the-end`) until within ~1.1–2.1 viewports of the viewport, preventing GPU boot stalls.
- **Unified Clock ([src/lib/scrollDirector.ts](src/lib/scrollDirector.ts)):** Coordinates GSAP `ScrollTrigger` and desktop wheel Lenis smoothing without competing RAF loops, preserving native momentum on touch devices and instant jump under `prefers-reduced-motion`.
- **Locked 14-Part Page Sequence ([src/components/BaylineApp.tsx](src/components/BaylineApp.tsx)):** Preloader -> Narrow Floating Header -> Exterior Showroom -> Entrance Opening -> 7-Bay Interior Corridor -> Single-Car Inspector -> `0 to 100` -> `Wind tunnel` -> `Sideways` -> `Films (Idle to redline)` -> `All seven` -> `Take one out` -> `The end` Physics Finale -> Footer Credits.

---

## 2. Implemented & Upgraded Systems (`Cars/` Integration)

- **Replaced Temporary Fallbacks with 7 Real Optimized GLBs:** Inspected all 11 downloaded `.glb` files in `Cars/`, selected the 7 highest-fidelity models, normalized orientation (`+Z` forward), floor contact (`y = 0`), and real-world metric dimensions, and exported joined + Draco-compressed `full` and `light` runtime tiers into `public/models/` without mutating `Cars/`.
- **Local Self-Contained Draco Decoders:** Copied Three.js `draco_decoder.js`, `draco_decoder.wasm`, and `draco_wasm_wrapper.js` into `public/draco/` so runtime decoding requires zero external CDN requests.
- **Semantic PBR Paint & Lighting Pipeline ([src/engine/gltfDropIn.ts](src/engine/gltfDropIn.ts), [src/engine/materialSystem.ts](src/engine/materialSystem.ts)):** Separated `__paint` materials onto a clean clearcoat `MeshPhysicalMaterial` (`realPaint`), preserved interior leather, woven carbon fiber, calipers, badges, and metallic trim untouched, converted `KHR_materials_transmission` glass cleanly so shared `setViewport`/`setScissor` passes suffer zero transmission FBO collisions, wired `__lamp_front`/`__lamp_rear` toggles with `emissiveMap` preservation, and grouped detached wheel sub-meshes into corner pivots.
- **Mirror Reflections Synced on Async Decode:** Added `onLoaded` callbacks in `ShowroomScene`, `WindTunnelScene`, and `BookingScene` to rebuild inverted wet-floor reflection proxies as soon as each Draco GLB finishes decoding.

---

## 3. Issues Discovered & Resolved During Build

1. **Draw-Call Explosion (`15,343` calls / `11.17M` tris -> `837` calls max in Hero / `71–420` downstream):** Raw Sketchfab exports split single cars into up to `1,123` individual meshes (`2021_maserati_mc20.glb`, `852` in `lamborghini_revuelto.glb`). Running `flatten()` + `join()` and `MeshoptSimplifier` (`-light` tier for 7-car ensembles) eliminated GPU timeouts and WebGL context loss (`consoleErrors: 0`).
2. **Transmission FBO Scissor Conflict:** `KHR_materials_transmission` triggered secondary offscreen FBO passes inside `WebGLRenderer`. Disabling `transmission > 0` in favor of tuned transparent PBR clearcoat glass resolved all shader validation errors (`0` console errors).
3. **100vh Boundary Overlap:** Tightened visibility check margins in `engineCore.ts` (`rect.bottom > 1 && rect.top < vh - 1`) so neighboring sections (`RaceScene` `#eceef1`) never overlap `ShowroomScene` at `y = 0`.
4. **Honest Variant & Media Disclosure:** Updated Porsche (`2019 911 Carrera S Cabriolet (992)`), BMW M2 (`2023 G87 Vorsteiner`), Maserati (`2021 MC20`), and Bugatti (`2020 Chiron Sport`) labels and verified specifications in [src/data/cars.ts](src/data/cars.ts) to match the exact geometry present inside `Cars/`.
5. **Remaining Non-Owned Assets / Scope Boundaries:**
   - Audio playback (`src/lib/audio.ts`) remains cleanly muted until genuine licensed automotive recordings are added (`OWNER_ACTIONS.md`).
   - Wind tunnel aerodynamics use an illustrative particle & surface flow shader explicitly labeled *"NOT CFD"* rather than fabricating solver data.
   - `bmw-m2-g87.glb` and `maserati-mc20.glb` carry `CC BY-NC-SA 4.0` non-commercial Sketchfab licenses (see `ASSET_MANIFEST.md` & `OWNER_ACTIONS.md`).
