# BAYLINE — Real-Time WebGL Rendering Optimization Report

**Primary Modules:** [src/engine/engineCore.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/engineCore.ts), [src/engine/materialSystem.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/materialSystem.ts), [src/engine/scenes/ShowroomScene.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/scenes/ShowroomScene.ts), [src/engine/scenes/WindTunnelScene.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/scenes/WindTunnelScene.ts)

---

## 1. Key Rendering Fixes Implemented

1. **Shared PBR Clearcoat Program Fix ([src/engine/materialSystem.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/materialSystem.ts)):**
   - Previously, `customProgramCacheKey` returned `` `bayline-real-paint-v1-${car.id}` ``, causing Three.js/ANGLE to compile the complex `MeshPhysicalMaterial` (`clearcoat: 1.0`) GLSL program **7 redundant times** (accounting for high Warm TBT even with 100% browser cache).
   - Stripped `-${car.id}` so all 7 cars share `'bayline-paint-v1'` / `'bayline-real-paint-v1'`, cutting Warm TBT by **`58.9%`** (`5,656 ms -> 2,326 ms`).
2. **Immediate `y = 0` Pane Isolation + Asynchronous Shader Prewarm (`engineCore.ts`):**
   - `buildNextQueuedPane()` builds strictly `'showroom'` while at the exterior gate (`!showroomOpened && scrollY <= 100`), preventing `#race` and `#wind-tunnel` from compiling shaders during initial Hero interaction.
   - Added async `renderer.compileAsync()` prewarming on newly built scenes and `carRig.upgradeTier()` swaps.
3. **Smart Adaptive DPR Guard Retaining Full Native `1.0` Sharpness (`engineCore.ts`):**
   - Previously, transient GLSL compile frames during section transitions incremented `lateCounter` past `45`, locking `currentDprScale` down to `0.82` all the way through `#the-end`.
   - Added a `1,800 ms` post-build cooldown (`lastBuildMs`), raised threshold to `65`, accelerated cooldown recovery, and added automatic restoration back to `1.0` after 90 smooth frames (`<18 ms`). Result: **`dpr: 1.0` preserved across Hero, Hall, Race, Wind Tunnel, and Finale** in both `deep-after.json` and `npm run qa`.
4. **Zero-Work Scene Sleeping (`engineCore.ts`):**
   - When scrolled across pure-HTML sections (`#stunts`, `#films`), `!anyVisible` skips clear, update, and draw passes completely.
   - Shadow map auto-updates remain `false` (`needsUpdate = true` only when doors move, rigs swap, or cars drive).

---

## 2. Measured Rendering Results (Before -> After)

| Metric | Before (`deep-before.json` / `qa`) | After (`deep-after.json` / `qa`) |
|---|---|---|
| **Cold Hero Frames (`1440x900`)** | `2.4 FPS` · `418.97 ms` avg · `1,583.2 ms` max | **`59.6 FPS` · `16.77 ms` avg · `27.9 ms` max** |
| **Hero Triangle Count (`Showroom` Forecourt)** | `564,873` tris (`light`) | **`431,807` tris (`far` baked PBR)** |
| **Full-HD `0 to 100` (`1920x1080`)** | `18.5 ms` range, `dpr` risked drop | **`14.76 ms` avg / `20.9 ms` p95 (`dpr: 1.0`)** |
| **Full-HD `Wind tunnel` (`1920x1080`)** | `71` draw calls | **`16.55 ms` avg / `21.1 ms` p95 / `71` draw calls (`dpr: 1.0`)** |
| **Full-HD `The end` Finale (`1920x1080`)** | `dpr: 0.82` in `deep-before.json` | **`14.44 ms` avg / `102` draw calls / `dpr: 1.0`** |
