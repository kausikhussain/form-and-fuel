# BAYLINE — Vehicle Asset Audit (`E:\BAYLINE\bayline-showcase\Cars`)

**Audit Date:** 2026-12-21  
**Source Directory Inspected:** `E:\BAYLINE\bayline-showcase\Cars` (recursive scan: 11 `.glb` binaries, 0 nested subdirectories).

Every `.glb` in `Cars/` was parsed at binary glTF header/buffer level (`scripts/inspect-glbs.mjs`), analyzed node-by-node for PBR materials/textures/skins (`scripts/inspect-cars.mjs`), and visually rendered from 3/4, side, and overhead angles in WebGL (`scripts/render-cars-preview.mjs`).

---

## Complete Inventory of All 11 Downloaded Assets

| Actual Filename (`Cars/`) | Represented Identity | Exact Variant | Format | File Size | Triangle Count | Max Texture | Materials | Meshes | License Metadata (`asset.extras`) | Selected Runtime Model | Status & Verification Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `ferrari_sf90_stradale.glb` | Ferrari SF90 Stradale | F173 w/ rear track wing | GLB | 29.74 MB | 830,710 | 2048 px | 29 | 57 | **CC-BY-4.0** (Es-star kings) | **`/models/ferrari-sf90-stradale.glb`** | **Approximate variant detail** — High-detail 29-material mesh with separated paint (`material`), carbon, calipers & lights; carries a fixed rear wing rather than standard ducktail Gurney flap. |
| `ferrari_sf90_stradale_-_red.glb` | Ferrari SF90 Stradale | Mesh scan / baked single mat | GLB | 4.30 MB | 50,000 | 2048 px | 1 | 1 | **CC-BY-4.0** (WA7KVI) | Not selected | Rejected — Single fused mesh & baked noise texture; cannot separate paint cleanly from wheels/glass. |
| `2019_porsche_911_carrera_s_cabriolet_992.glb` | Porsche 911 Carrera S Cabriolet | 992 Cabriolet (2019) | GLB | 17.37 MB | 346,700 | 1024 px | 28 | 111 | **CC-BY-4.0** (Ddiaz Design) | **`/models/porsche-911-carrera-s-cabriolet-992.glb`** | **Variant discrepancy vs Turbo S Cabriolet** — Photorealistic 992 Cabriolet with soft top, clear glass & exterior paint isolated on `SMI_1228010001_002`. Labeled honestly as **2019 Porsche 911 Carrera S Cabriolet (992)** with true `450 PS` / `3.7 s` specs. |
| `porsche_911_turbo_s_992.glb` | Porsche 911 Turbo S Coupé | 992 Coupé (unlit low-poly) | GLB | 1.68 MB | 21,304 | 128 px | 17 | 100 | **CC-BY-4.0** (S.K. / Streetsraker) | Not selected | Rejected — Coupé body (not Cabriolet), opaque black glass, `KHR_materials_unlit`, distorted width ratio (`2.752 m` wide per `4.6 m` length). |
| `lamborghini_revuelto.glb` | Lamborghini Revuelto | LB744 (2023–present) | GLB | 26.31 MB | 505,816 | 4096 px | 35 | 852 | **CC-BY-4.0** (check it) | **`/models/lamborghini-revuelto.glb`** | **Verified** — Crisp exterior (`MAT_CarpaintMain`), glass V12 deck, dual hex exhaust, detailed cockpit; rotated `+90°` Y during optimization so nose faces `+Z`. |
| `bmw_i8_improved.glb` | BMW i8 Coupé | I12 (2014–2018) | GLB | 1.50 MB | 18,411 | 0 px (PBR) | 25 | 537 | **CC-BY-4.0** (WolfGames36) | **`/models/bmw-i8-coupe.glb`** | **Verified** — Properly aligned (`+Z`), clear glass & separated body paint (`Material.001`) + blue sill trim & turbine wheels. |
| `bmw_i8.glb` | BMW i8 Coupé | Low-poly diagonal game mesh | GLB | 0.58 MB | 4,340 | 512 px | 9 | 44 | **CC-BY-4.0** (creator ref) | Not selected | Rejected — Low-poly 4.3k tri game asset parked diagonally (`~45°`) with coarse proportions. |
| `2023_vorsteiner_bmw_g87_m2_project.glb` | BMW M2 Coupé (G87 Vorsteiner) | G87 w/ Vorsteiner aero kit | GLB | 14.76 MB | 239,938 | 1024 px | 26 | 58 | **CC-BY-NC-SA-4.0** (Ddiaz Design) | **`/models/bmw-m2-g87.glb`** | **Aftermarket kit & NC license** — Crisp G87 with aftermarket Vorsteiner carbon aero; clearly labeled aftermarket & `CC BY-NC-SA 4.0` (non-commercial) with factory 2023 G87 base specs. |
| `2021_maserati_mc20.glb` | Maserati MC20 Coupé | M240 MC20 (2021) | GLB | 18.88 MB | 275,605 | 1024 px | 27 | 1,123 | **CC-BY-NC-SA-4.0** (Ddiaz Design) | **`/models/maserati-mc20.glb`** | **Variant discrepancy vs GT2 Stradale** — Exact `2021 Maserati MC20` mesh (`CC BY-NC-SA 4.0`). Relabeled honestly as **Maserati MC20 Coupé (2021)** (`630 PS`, `730 Nm`, `2.9 s`, `Cd 0.38`) rather than claiming GT2 Stradale. |
| `2020_bugatti_chiron_sport.glb` | Bugatti Chiron Sport | Chiron Sport (2020) | GLB | 55.82 MB | 1,561,092 | 2048 px | 19 | 249 | **CC-BY-4.0** (Res1n) | **`/models/bugatti-chiron-sport.glb`** | **Verified (Chiron Sport)** — Detailed carbon weave + interior + quad exhaust; rotated `+90°` Y during optimization and labeled honestly as **Bugatti Chiron Sport (2020)** (`2.4 s`, `420 km/h`, `1,977 kg`). |
| `bugatti_chiron.glb` | Bugatti Chiron | Untextured clay/white mesh | GLB | 2.10 MB | 48,722 | 0 px (all white) | 17 | 18 | **CC-BY-4.0** (geovanyalexander09) | Not selected | Rejected — Renders completely blank flat white (`#ffffff`) across all surfaces in visual render audit. |
