# BAYLINE — Technical Architecture

## 1. Single-Canvas Multi-Pane WebGL Engine

All 3D sections share one fixed `<canvas>` behind `<main>`, managed by `baylineEngine` in [src/engine/engineCore.ts](src/engine/engineCore.ts) and exposed via unified manager facades in [src/engine/managers.ts](src/engine/managers.ts):

- `RendererManager`: Initializes the single `THREE.WebGLRenderer` (`ACESFilmicToneMapping`, exposure `1.12`, `SRGBColorSpace`, `PCFSoftShadowMap`, `setScissorTest(true)`, `preserveDrawingBuffer: true` for client-side demo pass capture), or degrades gracefully via `webglAvailable: false`.
- `SceneManager`: Registers every `ScenePaneHandle` (`showroom`, `race`, `wind-tunnel`, `all-seven`, `book`, `the-end`) with explicit priority so incremental background builds happen progressively instead of stalling first paint, followed by a `2×2` offscreen shader prewarm pass.
- `FrameScheduler`: Coordinates GSAP, ScrollTrigger, and desktop Lenis mouse-wheel smoothing under one shared animation clock ([src/lib/scrollDirector.ts](src/lib/scrollDirector.ts)). Native momentum scrolling is preserved on touch devices (`pointer: coarse`), and interpolation disables cleanly under `prefers-reduced-motion`.
- `VisibilityManager`: Performs one batched DOM rect measurement pass per frame and executes WebGL `setViewport` / `setScissor` only for panes intersecting the viewport.
- `QualityManager`: Tracks frame durations (`__baylineEngine.getStats()`) and steps DPR scale down cleanly (`1.0 -> 0.82`) on sustained frame budget overruns while exposing telemetry for automated hardware QA.
- `CameraManager`, `AssetManager`, `MaterialManager`, `LifecycleManager`: Provide unified routing (`scrollToId`/`scrollToY`), factory instantiation (`createCarRig` + `loadExternalCarGlb`), material suffix wiring (`__paint`, `__clear`, `__alloy`, `__rubber`, `__carbon`, `__interior`, `__lamp_front`, `__lamp_rear`, `__caliper`), and disposal hooks.

---

## 2. Zero-Dummy Auto-Upgrading Vehicle Pipeline

Instead of procedural toy geometry:
1. Build-time script `scripts/check-models.mjs` (`npm run models:check`) inspects `public/models/` and writes `public/models/installed.json`.
2. At runtime, [src/engine/carLoader.ts](src/engine/carLoader.ts) reads `installed.json` and calls `buildPhotoPlinth()` ([src/engine/photoPlinth.ts](src/engine/photoPlinth.ts)) to display the exact vehicle's verified CC-licensed Wikimedia photograph with contact shadows, paint-synced accent trim, and floor mirror reflection.
3. Whenever a real Draco-compressed OEM `.glb` exists for a car in `public/models/`, `createCarRig()` asynchronously loads it through `loadExternalCarGlb()` ([src/engine/gltfDropIn.ts](src/engine/gltfDropIn.ts)) and swaps it directly into the plinth's `bodyGroup` with zero code changes.

---

## 3. Section-Specific Engineering Highlights

- **Preloader (`src/components/layout/Preloader.tsx`):** Inline Blob Web Worker driving `OffscreenCanvas` with exact vector point data from `src/data/logoPoints.ts`, measuring `#bayline-header-logo` bounds before parking.
- **Corridor & Inspector (`src/engine/scenes/ShowroomScene.ts`):** 22 blade doors rotating/sliding outward by click distance; 9 corridor stops; bay wall hinge fold with hysteresis (`dist < 14.5 m` open, `dist > 19.5 m` close); 5 camera presets including overhead `Top` view (which hides upper ceiling geometry so views stay unobstructed).
- **0 to 100 (`src/engine/scenes/RaceScene.ts`):** Normalized curve `1 - (1 - t)^2.25` stretched exactly per car using manufacturer `zeroToHundredSec`.
- **Wind Tunnel (`src/engine/scenes/WindTunnelScene.ts`):** 420 particle streamline segments (240 on touch) with vertical pointer deflection and honest illustration labeling.
- **Sideways (`src/components/stunts/StuntsSection.tsx`):** Drag-throw carousel with exponential velocity damping, nearest-card spring rest, curved Y/Z road depth transform, and ambient background matching.
- **Films (`src/components/films/FilmsSection.tsx`):** Sticky `220svh` track driving stiff-spring RPM needle (`1,000–7,000 r/min`), `2×4` sprite-sheet `<canvas>` rendering inside closed fan sectors, and max 2 video decoders active at once.
- **Physics Finale (`src/engine/scenes/FinaleScene.ts`):** `cannon-es` rigid-body simulation over 7 solid extruded `BAYLINE` letters, kinematic car steering/braking/reverse controller scaled by vehicle acceleration, and dynamic 3-stripe motorsport floor ribbon meshes (`#1c69d4`, `#d92626`, `#6fa8ff`).
