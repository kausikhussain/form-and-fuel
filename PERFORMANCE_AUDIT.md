# BAYLINE — Performance Audit (Baseline Before Optimization)

**Measurement Date:** 2026-12-21T03:43:23.058Z  
**Production Target:** Static Next.js export (`out/`) tested via local HTTP server on `127.0.0.1`  
**Browser / GPU:** Microsoft Edge (Playwright Chromium) · `NVIDIA GeForce GTX 1650` (ANGLE D3D11)  
**Primary Telemetry Files:**
- Automated before-run profile (`1440×900`): [docs/reports/perf-before.json](docs/reports/perf-before.json) via [scripts/perf-profile.mjs](scripts/perf-profile.mjs)
- Full functional + stress QA (`1920×1080`): [docs/reports/qa-results.json](docs/reports/qa-results.json) & [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) via [tests/qa.mjs](tests/qa.mjs)

---

## 1. Executive Summary of Measured Baseline Bottlenecks

Although the existing BAYLINE implementation preserves authentic GLB geometry, clearcoat PBR paint materials, mirror reflections, and all 14 continuous sections, baseline profiling revealed **severe startup main-thread congestion, simultaneous network storms, redundant GPU draw calls/lights, and continuously ticking React/WebGL background loops**:

| Baseline Metric | Measured Value (`1440×900` Before) | High-Res Stress (`1920×1080`) | Primary Bottleneck |
|---|---|---|---|
| **Time to Showroom Interactive** | **`10,305 ms` (10.3 s)** | — | Preloader blocks until all initial proximity GLBs finish loading simultaneously |
| **Main-Thread Long Tasks (>50 ms)** | **`17` at boot (`15,035 ms` total)**, `18` (`15,271 ms` end) | — | Concurrent decoding of 11 GLBs + 14 stunt images + videos + synchronous scene/shader compilation |
| **Initial Requests at Hero (`y=0`)** | **`252` HTTP requests** (`11` GLBs, `14` images, `2` videos) | — | Closed showroom height (`100svh = 900px`) puts `#race` & `#wind-tunnel` within `vh * 2.1`, causing 3 full 3D scenes + eager cards/videos to fetch at `y=0` |
| **FCP / DOM Interactive / Load End** | `1,728 ms` / `327 ms` / `4,673 ms` | — | Unbounded initial decode starvation on CPU & WebGL thread |
| **JS Heap Used (Boot → End)** | `126.26 MB → 190.84 MB` | — | Multiple full-scene GPU/CPU clones + unpooled vectors/geometries + un-disposed offscreen state |
| **Hero / Hall Draw Calls & Triangles** | **`837` draw calls · `1,847,086` tris** | **`48.91 ms` avg (`p95 125.7 ms`, DPR `0.82`)** | Un-instanced architecture beams/blades (~`84+` draw calls), dense `chiron-light` (`231,946` tris) & `revuelto-light` (`121,986` tris), mirror full-mesh clones, 7 bay `PointLight`s + continuous `shadowMap` redraw |
| **Frame Spikes During Transitions** | Opening `34.6 ms`, Inspector `27.7 ms`, Book `34.8 ms` | Hero `125.7 ms`, Hall `83.2 ms` | Synchronous `2x2` shader compile stalls, eager full-tier swaps, React RAF/store cascades |
| **Static Bundle (`out/_next/static`)** | **`2,428.0 KB`** (`15` JS + `2` CSS chunks) | — | Three.js + GSAP + Lenis + `cannon-es` (`1f2qs22jxsh58.js: 1,011.7 KB`) + local Draco WASM/JS (`702.5 KB`) |
| **Console Errors (Before)** | **`3`** | `0` (with `/favicon.ico` ignored) | Missing `/favicon.ico` + asset/console edge warnings |

---

## 2. Detailed Investigation Across Categories

### A. Initial Loading & Asset Queue Starvation
1. Because `.showroom-track.is-closed` collapses `#showroom` to `100svh` (`900 px`), both `#race` (top `900 px`) and `#wind-tunnel` (top `1,800 px`) immediately satisfy `top < vh * 2.1` (`1,890 px`) on initial boot at `y = 0`.
2. Consequently, `buildNextQueuedPane` queues **Showroom + Race + Wind Tunnel** during the preloader phase (`panesBuilt: ["showroom", "race", "wind-tunnel"]`), triggering **11+ GLB network/decode operations simultaneously** alongside **14 eager stunt images** and **`2` `.mp4` videos**.
3. Concurrent Draco decompression and GPU upload cause **17 main-thread Long Tasks totaling `15,035 ms`**, inflating time-to-interactive to **`10.305 s`**.

### B. Rendering, Geometry, Lighting & Reflection Performance
1. **Ensemble Polygon Density:** In `Hero`, `ShowroomScene`, and `Hall`, all 7 vehicles render on screen with full mirrored floor proxy clones, driving **`1,847,086` triangles** across **`837` draw calls**. Specifically:
   - `bugatti-chiron-sport-light.glb`: **`231,946` tris** (almost as heavy as `full` at `313,551` tris!)
   - `lamborghini-revuelto-light.glb`: **`121,986` tris**
2. **Continuous Shadow Map Re-Rendering:** `keyDir` (`2048×2048` depth shadow map) re-renders the entire Hero/Hall vehicle ensemble every single animation frame (`autoUpdate = true`), even when cars are stationary during Hall browsing or Inspector orbit.
3. **Excessive Active Point Lights:** All `7` bay `PointLight`s (`bayLight`) evaluate across every standard PBR material in the hall regardless of distance or visibility.
4. **Un-Instanced Architecture Geometry:** Repeating hall ceiling structural beams (`~18 × 2`), bay light frames, vertical posts, and facade blades (`22`) submit individual draw calls rather than `THREE.InstancedMesh`.
5. **Synchronous Shader Stalls:** First-time pane activation performs a synchronous `2x2` render prewarm instead of non-blocking `renderer.compileAsync()`, producing `27.7–34.8 ms` frame spikes on `openingAnim`, `inspectorPaint`, and `book`.

### C. Animation, React RAF Loops & Global Store Re-Render Storms
1. **`StuntsSection.tsx` Continuous RAF:** Runs an unconditional `requestAnimationFrame` loop from mount that invokes `setPos(posRef.current)` and `setVel(velRef.current)` every frame—even when `#stunts` is offscreen at `y = 0` or completely settled at rest!
2. **`FilmsSection.tsx` Continuous RAF + Global Broadcast:** Reads `getBoundingClientRect()` continuously and executes `setRpmDisplay(rpm)` + `setState({ revRpm: rpm })` on every frame inside `#films`, waking every global store subscriber while scrolling.
3. **Global Store Broadcasts (`src/state/store.ts`):** `subscribe()` triggers every subscribed component (`Header`, `Preloader`, `ShowroomSection`, `WindTunnelSection`, `RaceSection`, `BookingSection`, `FinaleSection`) on any unrelated state patch (e.g., `loadProgress`, `openingProgress`, `activeSectionProgress`, `lettersDown`, `revRpm`), causing wasted React virtual-DOM diffs.
4. **Unbounded WebGL Idle & Physics Loops:** `engineCore.ts` runs its full `requestAnimationFrame` + `renderFrame` pipeline continuously at monitor refresh even when scrolled cleanly idle, and `FinaleScene` (`cannon-es`) / `WindTunnelScene` particles never sleep when completely out of view or stationary.

### D. Section-by-Section Baseline Breakdown (`perf-before.json` @ `1440×900`)

| Section | Frames | Avg (ms) | p95 (ms) | Max (ms) | >20 ms Spikes | Panes Built |
|---|---:|---:|---:|---:|---:|---|
| Exterior Hero (`#showroom`) | 232 | 6.92 | 7.1 | 7.3 | 0 | `showroom`, `race`, `wind-tunnel` |
| Opening Animation | 227 | 7.06 | 7.1 | **34.6** | 1 | `showroom`, `race`, `wind-tunnel` |
| Interior Hall (`#showroom`) | 231 | 6.93 | 7.1 | 7.2 | 0 | `showroom`, `race`, `wind-tunnel` |
| Inspector Paint Switch | 214 | 7.01 | 7.1 | **27.7** | 1 | `showroom`, `race`, `wind-tunnel` |
| `0 to 100` (`#race`) | 231 | 6.93 | 7.1 | 7.1 | 0 | `showroom`, `race`, `wind-tunnel` |
| Wind Tunnel (`#wind-tunnel`) | 231 | 6.93 | 7.1 | 7.2 | 0 | `showroom`, `race`, `wind-tunnel` |
| Sideways Stunts (`#stunts`) | 217 | 6.94 | 7.1 | 7.3 | 0 | `showroom`, `race`, `wind-tunnel` |
| Films (`#films`) | 217 | 6.93 | 7.1 | 7.2 | 0 | `showroom`, `race`, `wind-tunnel` |
| All Seven (`#all-seven`) | 217 | 6.94 | 7.1 | 7.3 | 0 | `+ all-seven` |
| Book a Drive (`#book`) | 210 | **7.17** | 7.1 (`engine 14.0`) | **34.8** | **2** | `+ book`, `+ the-end` |
| Physics Finale (`#the-end`) | 260 | 6.94 | 7.1 | 7.2 | 0 | all 6 3D panes |

---

## 3. Prioritized Optimization Plan

1. **P0 — Staged Boot & Concurrency-Bounded Asset Queue:** Build **only `#showroom`** on initial load, preloader dismisses cleanly once Exterior Hero (`showroom`) is loaded & compiled (`renderer.compileAsync`), cap simultaneous GLB fetches/Draco decodes to `2`, defer `#race` / `#wind-tunnel` / `#all-seven` / `#book` / `#the-end` until scrolled near or cleanly staggered after Hero idle, and lazy-load Stunt cards & Film videos on approach.
2. **P0 — Eliminate Continuous React RAF & Global Store Cascades:** Add `subscribeSelector` in `src/state/store.ts`, convert `StuntsSection.tsx` and `FilmsSection.tsx` to visibility-aware + settled-sleep RAF loops that fire React state updates only on real integer/threshold changes.
3. **P1 — Optimize Ensemble Light GLBs & Floor Mirror Meshes:** Bring `chiron-light` (`231.9k` -> `~55k` tris) and `revuelto-light` (`121.9k` -> `~55k` tris) down for multi-car scenes while keeping `-full.glb` crisp (`200k–313k` tris) for close-up inspection/Wind Tunnel/Booking, and lazily upgrade the active inspected vehicle cleanly.
4. **P1 — Instanced Showroom Architecture, Dynamic Light Culling & Cached Shadow Maps:** Convert repeating hall ceiling beams, bay uprights, and exterior facade blades to `THREE.InstancedMesh`, clamp active hall `PointLight`s to nearest 2 bays, and set `shadowMap.autoUpdate = false` (updating depth shadows on demand when vehicles or doors animate).
5. **P2 — Async Shader Prewarming, Adaptive Quality Tiers (`High` / `Balanced` / `Efficient`) & Section Sleeping:** Replace blocking `2x2` compile stalls with `renderer.compileAsync()`, add explicit adaptive quality selection, and pause offscreen WebGL physics / particle ticks + idle static rendering when settled.
