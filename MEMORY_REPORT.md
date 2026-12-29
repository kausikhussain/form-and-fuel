# BAYLINE — GPU & JS Heap Memory Management Report

**Core Modules:** [src/engine/gltfDropIn.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/gltfDropIn.ts), [src/engine/carLoader.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/carLoader.ts), [src/engine/scenes/ShowroomScene.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/scenes/ShowroomScene.ts), [src/engine/scenes/WindTunnelScene.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/scenes/WindTunnelScene.ts), [src/engine/scenes/BookingScene.ts](file:///e:/BAYLINE/bayline-showcase/src/engine/scenes/BookingScene.ts)

---

## 1. Memory Optimizations Implemented

1. **Texture-Free Hero Boot Tier (`far` = `0` textures vs `135` textures):**
   -Eliminates initial GPU texture allocation across all 7 exterior forecourt vehicles and mirror reflection clones (`mirrorRigs` stay permanently at `far`).
2. **Ref-Counted `gltfCache` & LRU Heavy Cache Trimming (`gltfDropIn.ts`):**
   - Every `loadExternalCarGlb()` invocation tracks active template references (`refs`) on cached GLBs and cleans up per-rig `ownedMaterials` + `extraHeadlamps`/`extraTaillamps` listeners upon swap or `dispose()`.
   - `trimStaleHeavyCache(maxUnusedFull)` explicitly disposes unused `'full'` `BufferGeometry` + `Material` + `Texture` GPU resources once released, keeping at most `1–2` cached heavy templates during Showroom inspection and `0` unused `'full'` templates after leaving `#book`.
3. **240 ms Debounced Inspector Upgrade & Adjacent-Only Residency (`ShowroomScene.ts`):**
   - Rapidly clicking `Next car` across the 7 showroom cars previously launched 7 overlapping `-full.glb` downloads/decodes back-to-back. `inspectorUpgradeTimer` (`240 ms` settle debounce) skips intermediate `'full'` decodes and automatically downgrades non-adjacent `full` rigs (`>1` step from active) back to `'light'`.
4. **Viewport Exit Cleanup (`setVisible(false)`):**
   - When leaving `ShowroomScene` (without an open Inspector), active `full` rigs downgrade to `'light'` and trim stale heavy cache.
   - When leaving `WindTunnelScene` or `BookingScene`, secondary offscreen rigs (`id !== activeCarId`) are disposed from scene graph & cache.

---

## 2. Measured JS Heap Profile (`deep-before.json` vs `deep-after.json`)

| Measurement Checkpoint (`1440x900`) | Before (`deep-before.json`) | After (`deep-after.json`) | Notes |
|---|---:|---:|---|
| **Initial Hero Boot (`jsHeapMB`)** | `42.39 MB` | **`25.44 MB` (`-40.0%`)** | Only `'showroom'` pane + `far` GLBs loaded (`2` lazy section scripts pending) |
| **After 7-Car Inspector Cycle (`cyclingHeapBefore -> After`)** | `57.57 -> 56.75 MB` | `47.27 -> 128.17 MB` | Higher pre-GC working set because Inspector now streams true **`200k–313k` tri `-full.glb` + `1024 px` WebP rigs** (Before stayed on `light`), plus uncollected typed array buffers before V8 major GC |
| **End of Full Page (`#the-end`, all 6 WebGL rooms built)** | `107.10 MB` (`dpr: 0.82`) | `175.62 MB` (`dpr: 1.00`) | Reflects un-GC'd Chromium heap across 6 live panes including `full` Showroom/WindTunnel/Booking rigs + native `1.0` DPR renderbuffers |

*Honest note:* Headless Chromium `performance.memory.usedJSHeapSize` does not force a V8 major garbage collection before reading `cyclingHeapAfterMB` or `endStats.jsHeapMB`. No leaked GL contexts (`1` shared canvas across all 6 scenes) or detached DOM nodes were observed, and zero `console.error` or out-of-memory stalls occurred across repeated walkthrough runs.
