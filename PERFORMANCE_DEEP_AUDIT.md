# BAYLINE — Deep Performance Audit (2.0 Baseline Before Deep Refactor)

**Measurement Date:** 2026-12-21T04:29:23.260Z  
**Target Build:** Static Next.js 16.5.3 export (`out/`) prior to BAYLINE 2.0 architecture changes  
**Test Environment:** Headless Microsoft Edge (Chromium ANGLE D3D11, `NVIDIA GeForce GTX 1650`) via [scripts/perf-deep-profile.mjs](scripts/perf-deep-profile.mjs)  
**Baseline Telemetry Archive:** [docs/reports/deep-before.json](docs/reports/deep-before.json)  
**Visual Regression Archive:** [docs/screenshots/before/](docs/screenshots/before/01-hero.png)

---

## 1. Summary of Deep Baseline Measurements (`deep-before.json`)

| Condition / Metric | Measured Baseline (`Before 2.0`) | Target / Bottleneck Assessment |
|---|---|---|
| **Desktop Cold (`1440×900`) — TTFB / DOM Interactive / Load End** | `20 ms` / `133 ms` / `438 ms` | Server & DOM parse are fast |
| **Desktop Cold — FCP / LCP / CLS** | `888 ms` / `888 ms` / `0.000` | Initial paint ok, **but Preloader blocks showroom until 6.8 s!** |
| **Desktop Cold — Time to First 3D Frame** | **`2,037 ms`** | Delayed by `1.56 MB` synchronous initial JS bundle (`1,020.2 KB` main chunk) |
| **Desktop Cold — Time to Usable Exterior** | **`6,804 ms` (6.8 s)** | **P0 Bottleneck:** Preloader & boot still wait on 5–7 `-light.glb` downloads + shaders |
| **Desktop Cold — First Hero Window FPS (`heroFrames`)** | **`2.4 FPS` (`418.97 ms` avg / `1,583.2 ms` max)** | **P0 Bottleneck:** Remaining Hero GLBs finish compiling *after* preloader lifts |
| **Desktop Cold — TBT & Boot Long Tasks** | **`5,355 ms` TBT** (`9` tasks, `5,805 ms`) | Shader compiles (`customProgramCacheKey` per car) + Draco init |
| **Desktop Warm Cache Reload — FCP / Usable Exterior / TBT** | `600 ms` / **`7,906 ms`** / **`5,656 ms`** | **CPU/Shader-bound even on 100% cache hit!** Caching alone cannot fix synchronous shader/GLB work |
| **Time to Enter Showroom / Inspect First Car** | `1,672 ms` / `826 ms` | Healthy once loaded |
| **Time to Prepare Remaining Sections (Walkthrough)** | `12,469 ms` (`20` cumulative LongTasks = `19,997 ms`) | On-scroll `-full.glb` + D3D11 compiles trigger section entry pauses |
| **Repeated Switching Memory (`cyclingHeapBefore -> After`)** | `57.57 MB -> 56.75 MB` (`107.1 MB` end) | Stable cycling memory (`-0.82 MB`), high end-heap when all 6 scenes built |
| **Mobile Throttled (`390×844`, Fast 4G + 4× CPU)** — FCP / First 3D / Usable | `1,820 ms` / **`10,248 ms`** / **`15,730 ms`** | **Critical Failure on 4G:** `15.7 s` preloader delay and only `2,003` tris (`0` cars ready!) after Preloader exits |

---

## 2. Root-Cause Breakdown Across Subsystems

### A. Initial JS Bundle (`out/_next/static` = `2,397.7 KB` JS + `38.7 KB` CSS)
- `BaylineApp.tsx` statically imports all 8 page sections (`ShowroomSection`, `RaceSection`, `WindTunnelSection`, `StuntsSection`, `FilmsSection`, `AllSevenSection`, `BookingSection`, `FinaleSection`), pulling `three` + all 6 `Scene` classes + **`cannon-es` rigid-body physics** + all static car/film/stunt catalogs into the main route JS (`1e1-_2cpa4ww9.js: 1,020.2 KB`; `jsBytes` loaded before Hero: **`1,564,087` bytes**).
- Under `4× CPU` slowdown on mobile (`390×844`), parsing and executing this monolithic initial JS delays the first 3D frame to **`10,248 ms`**.

### B. Seven-Model Boot Strategy & Redundant GLB Tier Mapping
- Look at [public/models/installed.json](public/models/installed.json) and [src/data/cars.ts](src/data/cars.ts): `farGlb` currently duplicates `lightGlb`/`fullGlb` instead of referencing a genuine ultra-light preview mesh tier!
- During exterior Hero boot, `ShowroomScene` loads all 7 `-light.glb` vehicles (`5.20 MB`, `376,945` tris, `135` distinct compressed textures) upfront:

| ID | Full Size / Tris | Light Size / Tris | Textures (Light) | Boot Download Window (`deep-before.json`) |
|---|---:|---:|---:|---|
| `sf90` | `1.59 MB` / `291,355` | `0.58 MB` / `71,886` | `7` | `2,129 ms` (`25 ms` net) |
| `911` | `2.37 MB` / `225,661` | `1.13 MB` / `49,466` | `31` | `2,131 ms` (`44 ms` net) |
| `revuelto` | `3.12 MB` / `239,711` | `0.88 MB` / `69,116` | `24` | `2,842 ms` (`25 ms` net) |
| `i8` | `0.13 MB` / `18,411` | `0.13 MB` / `18,411` | `0` | `5,396 ms` (`17 ms` net) |
| `m2` | `2.26 MB` / `172,874` | `1.19 MB` / `49,173` | `38` | `6,186 ms` (`27 ms` net) |
| `gt2` | `2.08 MB` / `198,629` | `0.89 MB` / `49,854` | `30` | Deferred beyond `6.8 s` preloader cut-off! |
| `chiron` | `2.15 MB` / `313,843` | `0.41 MB` / `69,039` | `5` | Deferred beyond `6.8 s` preloader cut-off! |

- Because the final 2 Hero cars (`gt2`, `chiron`) were still loading/compiling **after** `Preloader` timed out at `6.8 s`, Hero dropped to **`2.4 FPS` (`1,583 ms` hitch)** right when the user gained control, and throttled 4G mobile saw an **empty tarmac (`2,003` tris)**!
- Moreover, **Showroom Inspector** kept rendering the `-light.glb` mesh (`49k–72k` tris) rather than progressively upgrading the active `inspectorCarId` to `-full.glb` (`200k–313k` tris, `1024 px` textures).

### C. Per-Car `customProgramCacheKey` Bug (`materialSystem.ts`)
- In [src/engine/materialSystem.ts](src/engine/materialSystem.ts#L228-L272), both `paint.customProgramCacheKey` and `realPaint.customProgramCacheKey` return `` `bayline-real-paint-v1-${car.id}` `` — **embedding `${car.id}` into the WebGL cache key despite identical GLSL shader source across all 7 cars!**
- That single string prevented shader program sharing across the 7 vehicles, forcing D3D11/ANGLE to compile the heavy `MeshPhysicalMaterial` clearcoat program **7 times redundantly**, explaining why Warm Cache still hit `TBT: 5,656 ms`!

### D. Preloader & Image/Preview Strategy
- On slow connections (`Fast 4G`), no offline-rendered GLB preview plate or ultra-light `far.glb` tier backs the exterior slots while high-detail geometry streams in, and Preloader waits up to `5.2 s` (`~6.8–15.7 s` real wall time under CPU stalls) before revealing the viewport.

---

## 3. BAYLINE 2.0 Implementation Targets (Ranked P0 -> P9)

1. **P0 — Fast First Screen (`far` Ultra-Light 3D + Real-GLB Rendered Fallback Previews + <1.5 s Preloader):** Generate `7` genuine texture-free color-baked `-far.glb` silhouette/paint meshes (`~11–18k` tris each, `< 1.1 MB` combined, `3–4` shared materials) AND crisp offline GLB-rendered fallback plates (`public/images/previews/`), prewarm shared PBR shaders once, and unlock Exterior Hero early without waiting for `-light`/`-full`.
2. **P0 — Fix `customProgramCacheKey` Shader Sharing (`materialSystem.ts`):** Strip `-${car.id}` so all 7 vehicles share `1` clearcoat GLSL program.
3. **P1/P2 — Priority `P0–P4` Asset Streaming Manager & Seamless In-Place Upgrade (`assetQueue.ts`, `carLoader.ts`, `ShowroomScene.ts`):** Upgrade visible Hall bays from `far -> light` (`P3`) seamlessly when idle/approaching, and upgrade the active Inspector vehicle + next bay vehicle cleanly `-> full` (`P1/P2`) with reference counting & zero camera/paint jump.
4. **P3 — Code-Split All Below-Fold UI & Secondary 3D Scenes (`BaylineApp.tsx`):** Defer `RaceSection`, `WindTunnelSection`, `StuntsSection`, `FilmsSection`, `AllSevenSection`, `BookingSection`, and `FinaleSection` (`cannon-es`) out of the initial JS bundle via `next/dynamic(..., { ssr: false })` inside fixed-height placeholder landmarks (`CLS = 0`).
5. **P4–P9 — Media `srcSet`/Preloading, Inspector Photo Thumbnails, GPU Memory Cleanup & Full Benchmark Matrix (`deep-after.json`).**
