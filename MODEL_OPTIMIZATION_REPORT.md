# BAYLINE — 3D Model Optimization Report

**Script:** [scripts/optimize-cars.mjs](scripts/optimize-cars.mjs)  
**Verification Script:** [scripts/check-models.mjs](scripts/check-models.mjs)  
**Source Originals Preserved:** `E:\BAYLINE\bayline-showcase\Cars\*.glb` (`100%` untouched)  
**Runtime Export Directory:** `E:\BAYLINE\bayline-showcase\public\models\`

---

## 1. Optimization Pipeline Applied per Model

1. **Semantic Material Tagging:** Suffixed real exterior painted panels (`__paint`), front headlamps (`__lamp_front`), rear taillamps (`__lamp_rear`), and glazing (`__glass`) while keeping interior cabin, carbon weave, alloy wheels, calipers, and badges untouched.
2. **Coordinate & Floor Normalization (`BAYLINE_ROOT`):** Rotated `lamborghini_revuelto.glb` and `2020_bugatti_chiron_sport.glb` by `+90°` around `+Y` so all 7 vehicles face `+Z` forward, scaled to verified OEM dimensions, and grounded at `y = 0`.
3. **Draw-Call Consolidation (`flatten()` + `join()`):** Collapsed up to `1,123` sub-meshes per raw Sketchfab model into clean per-material buckets.
4. **High-Detail (`full`) & Ensemble (`light`) Tiers:**
   - **`full` (`public/models/<slug>.glb`):** Used by `WindTunnelScene` and `BookingScene` close-up views; preserves up to `1024 px` WebP textures and fine OEM contours (`13.69 MB` across all 7 models, `1,460,484` total triangles).
   - **`light` (`public/models/<slug>-light.glb`):** Used when 7 vehicles render together (`ShowroomScene`, `RaceScene`, `AllSevenScene`, `FinaleScene`). For extremely dense split-normal tire/matte trim primitives (`> 20k` tris) in `chiron-light` and `revuelto-light` ONLY, non-paint/non-glass/non-lamp split normals were welded cleanly before `MeshoptSimplifier` and re-computed in-place as smooth indexed vertex normals prior to Draco edgebreaker compression — keeping body paint/glass/lamp crisp while shrinking `chiron-light` (`231,946 -> 69,039` tris, `-70.2%`) and `revuelto-light` (`121,986 -> 69,116` tris, `-43.3%`).
5. **Local Draco Decoder (`public/draco/`):** Packaged self-hosted `draco_decoder.js`, `draco_decoder.wasm`, and `draco_wasm_wrapper.js`.

---

## 2. Measured Input vs Exported Sizes & Triangle Counts

*(Verified directly from [public/models/optimization-report.json](public/models/optimization-report.json))*

| ID | Source File (`Cars/`) | Raw Size | Raw Tris | Full GLB (`public/models/`) | Full Size | Full Tris | Light Size | Light Tris | Final Bounds `[W, H, L] m` |
|---|---|---|---|---|---:|---:|---:|---:|---|
| `sf90` | `ferrari_sf90_stradale.glb` | 29.74 MB | 830,710 | `ferrari-sf90-stradale.glb` | **1.59 MB** | 291,355 | **0.58 MB** | 71,886 | `[2.075, 1.149, 4.710]` |
| `911` | `2019_porsche_911_carrera_s_cabriolet_992.glb` | 17.37 MB | 346,700 | `porsche-911-carrera-s-cabriolet-992.glb` | **2.37 MB** | 225,661 | **1.13 MB** | 49,466 | `[2.047, 1.301, 4.519]` |
| `revuelto` | `lamborghini_revuelto.glb` | 26.31 MB | 505,816 | `lamborghini-revuelto.glb` | **3.12 MB** | 239,711 | **0.88 MB** | 69,116 | `[2.265, 1.154, 4.947]` |
| `i8` | `bmw_i8_improved.glb` | 1.50 MB | 18,411 | `bmw-i8-coupe.glb` | **0.13 MB** | 18,411 | **0.13 MB** | 18,411 | `[2.162, 1.329, 4.689]` |
| `m2` | `2023_vorsteiner_bmw_g87_m2_project.glb` | 14.76 MB | 239,938 | `bmw-m2-g87.glb` | **2.26 MB** | 172,874 | **1.19 MB** | 49,173 | `[2.082, 1.422, 4.580]` |
| `gt2` | `2021_maserati_mc20.glb` | 18.88 MB | 275,605 | `maserati-mc20.glb` | **2.08 MB** | 198,629 | **0.89 MB** | 49,854 | `[2.178, 1.213, 4.669]` |
| `chiron` | `2020_bugatti_chiron_sport.glb` | 55.82 MB | 1,561,092 | `bugatti-chiron-sport.glb` | **2.15 MB** | 313,843 | **0.41 MB** | 69,039 | `[2.289, 1.274, 4.544]` |

- **Total Raw Input:** `164.38 MB` (`3,778,272` triangles).
- **Total Optimized Full Tier:** `13.69 MB` (`1,460,484` triangles — **`91.7%`** disk reduction).
- **Total Optimized Light Tier:** **`5.20 MB`** (`376,945` triangles — **`96.8%`** disk reduction, **`90.0%`** ensemble triangle reduction).
