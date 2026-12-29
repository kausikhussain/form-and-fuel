# BAYLINE — CFD & Wind Tunnel Methodology

**Current Status:** `CFD_DATA_PENDING` — **Zero measured or simulated CFD data is currently loaded.**

- **What is currently displayed:** 420 animated streamline line segments on desktop (240 on touch) generated procedurally in Three.js (`src/engine/scenes/WindTunnelScene.ts`) around a bounding envelope scaled to each vehicle's verified millimeter dimensions, with pointer-reactive wave deflection.
- **Honest labeling in UI:** The wind tunnel section displays *"Illustrative airflow visualization — NOT CFD or measured aerodynamic test data. Figures above are the makers' own published specs."* The pressure toggle displays *"CFD pressure field PENDING"* instead of faking pressure maps onto photographs.
- **Target real CFD pipeline (once licensed OEM GLB meshes are supplied):**
  1. Watertight exterior mesh preparation in Blender (closing wheel wells, vents, underbody).
  2. External wind-tunnel domain (`12.4 m × 4.5 m × 3.5 m`, ground moving belt boundary condition matching freestream speed).
  3. Solver execution (OpenFOAM RANS k-ω SST or validated GPU lattice-Boltzmann).
  4. Convergence check on `Cd` / `Cl` against published OEM values (`SF90: 390 kg @ 250 km/h`, `911 992.1: Cd 0.33`, `GT2 Stradale: 500 kg @ 280 km/h`, `i8: Cd 0.26`).
  5. Export velocity/pressure voxel grid (`~150–190 KB`) for Web Worker streamline tracing and shader surface pressure mapping.
