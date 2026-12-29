# BAYLINE — Asset Loading & P0–P4 Streaming Report

**Core Modules:** [src/engine/assetQueue.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/assetQueue.ts), [src/engine/gltfDropIn.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/gltfDropIn.ts), [src/engine/carLoader.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/carLoader.ts), [src/components/layout/Preloader.tsx](file:///e:/BAYLINE/bayline-showcase/src/components/layout/Preloader.tsx)

---

## 1. P0–P4 Streaming Priority Queue (`assetQueue.ts`)

| Priority | Usage | Scheduling Behavior |
|---|---|---|
| **`0` (`P0`)** | Initial Exterior Hero preview GLBs (`sf90-far`, `911-far`, center-out) | Dispatched first up to `maxDecodeConcurrency` (`2` desktop, `1` touch/`<=4 GB` RAM) |
| **`1` (`P1`)** | Active Showroom Inspector `-full.glb` (after `240 ms` settle debounce), active Wind Tunnel / Booking car | Preempts lower-priority queued downloads via `bumpAssetPriority` |
| **`2` (`P2`)** | Next-car `-full.glb` prefetch in Showroom Inspector (`prefetchCarGlb`), approaching corridor scenes | Loads silently behind `P1` without stalling active interaction |
| **`3` (`P3`)** | Hall bay upgrades (`far -> light` in `ShowroomScene` / `RaceScene`) | Upgrades nearby corridor cars one at a time cleanly after door opens |
| **`4` (`P4`)** | Background corridor upgrades before entry | Yields whenever `activeCount > 0` and wakes via `requestIdleCallback(..., { timeout: 240 })` |

---

## 2. Seamless Progressive Handover (`carLoader.ts` & `ShowroomScene.ts`)

1. **Preloader & Hero Preview Handover:**
   - [ShowroomSection.tsx](file:///e:/BAYLINE/bayline-showcase/src/components/showroom/ShowroomSection.tsx) renders an offline real-GLB WebP hero backdrop (`hero-showroom-preview.webp` / `hero-showroom-mobile.webp`) underneath `<canvas>` so initial FCP (`808 ms` Cold / `1,116 ms` 4G Mobile) paints crisp visuals immediately, fading out `320 ms` after all 7 `-far.glb` models finish.
   - [Preloader.tsx](file:///e:/BAYLINE/bayline-showcase/src/components/layout/Preloader.tsx) auto-unlocks once `loadProgress >= 1` (`500 ms` minimum logo beat) or hits an `850 ms` hard timeout (`timeToUsableExteriorMs` cut from `6,804 ms` to `3,291 ms` Cold, and `15,730 ms` to `9,908 ms` on Fast 4G Mobile).
2. **Zero-Jump `far -> light -> full` Upgrades (`carRig.upgradeTier`):**
   - Forecourt boots all 7 bays using `-far.glb` (`155 KB` to `251 KB` each, center-out order: `sf90`, `911`, `revuelto`, `i8`, `m2`, `gt2`, `chiron`).
   - `mirrorRigs` stay on the ultra-light `far` tier so floor reflections do not duplicate `light`/`full` geometry.
   - When the user enters a bay or opens Inspector and settles for `240 ms` (`inspectorUpgradeTimer`), `rig.upgradeTier('full', 1, prewarmCtx)` downloads/decodes the `full` GLB, asynchronously pre-compiles its shaders (`renderer.compileAsync`), and swaps the active rig cleanly in one frame. Rapidly clicking `Next car` skips unnecessary intermediate `full` downloads!
3. **Deduplication & Lower-Page Media Gating:**
   - `enqueueAssetTask()` coalesces concurrent requests onto shared promises (`gltfCache`).
   - `FilmsSection` keeps `<video>` tags un-sourced with `preload="none"` until inside a `280 px` viewport margin; initial hero `videoReqs = 0`.
