# BAYLINE — 3-Tier GLB Vehicle Optimization Report

**Pipeline Script:** [scripts/optimize-cars.mjs](file:///e:/BAYLINE/bayline-showcase/scripts/optimize-cars.mjs)  
**Machine-Readable Inventory:** [public/models/optimization-report.json](file:///e:/BAYLINE/bayline-showcase/public/models/optimization-report.json)  
**Validation Gate:** `npm run models:check` -> `Installed GLBs: 7 / 7 READY`  
**Source Originals:** Untouched inside `E:\BAYLINE\bayline-showcase\Cars\`

---

## 1. 3-Tier Vehicle Architecture (`far` -> `light` -> `full`)

Each of the 7 real GLB vehicles is compiled into three runtime quality tiers with semantic material suffixes (`__paint`, `__glass`, `__lamp_front`, `__lamp_rear`), uniform forward alignment (`+Z` after `rotYDeg`), verified real-world length (`targetLengthM`), grounded `y = 0` tires, and Draco geometry compression (`@gltf-transform/functions`):

1. **`far` Tier (`-far.glb`, 7 files = `1.36 MB`, `175,621` tris total, `0` textures):**
   - Built via `bakeAverageBaseColorsAndStripTextures()` using `sharp` 1x1 sampling of both `baseColorTexture` and glTF `metallicRoughnessTexture` (green = roughness, blue = metalness) so soft tops, satin rubber, chrome grilles, and painted body panels retain physically plausible PBR appearance with **zero GPU texture uploads**.
   - Used for instant initial Exterior Forecourt boot (`P0`) and Showroom reflection mirror silhouettes (`mirrorRigs`).
2. **`light` Tier (`-light.glb`, 7 files = `5.20 MB`, `376,945` tris total, `512 px` WebP textures):**
   - Preserves UV maps, WebP textures (`quality: 78`, capped `512x512`), smooth body paint normals, glass transparency, and emissive lamp materials.
   - Used once Showroom opens (`P3` bay upgrades), inside `0 to 100` (`RaceScene`), and in `All seven` (`AllSevenScene`).
3. **`full` Tier (`.glb`, 7 files = `13.69 MB`, `1,274,663` tris total, `1024 px` WebP textures):**
   - High-detail close-up inspection geometry with `1024x1024` WebP textures (`quality: 88`).
   - Streamed selectively (`P1` / `240 ms` debounce) for active Showroom Inspector, active `Wind tunnel` car, and active `Take one out` stage car.

---

## 2. Compression Codec Comparison (`Draco` vs `EXT_meshopt_compression`)

Before selecting the final `far` wire encoding, all 7 `-far.glb` silhouettes were benchmarked under Draco vs Meshopt on static HTTP distribution (`out/`):

- **Draco (`edgebreaker`, encodeSpeed `5`, decodeSpeed `6`):** **`1,282.3 KB`** initial 7-car benchmark (`1.36 MB` after easing `911-far` simplification to preserve smooth body curves).
- **EXT_meshopt_compression:** **`3,491.0 KB`** un-gzipped (`2.7x` larger wire payload on static local/4G transfers).
- **Decision:** Keep Draco for all tiers so initial Fast 4G boot minimizes transfer bytes (`155 KB` SF90, `251 KB` Revuelto, `99 KB` i8) while bounding WASM decode concurrency cleanly via `assetQueue.ts`.

---

## 3. Per-Vehicle Optimization Matrix (From `public/models/optimization-report.json`)

| ID | Source File (`Cars/`) | Raw Size / Tris | `full` Output | `light` Output | `far` Output | Final Bounds (`W x H x L m`) |
|---|---|---:|---:|---:|---:|---|
| **`sf90`** | `ferrari_sf90_stradale.glb` | `29.74 MB` / `830,710` | `1.59 MB` / `291,355` tris (`7` tex) | `0.58 MB` / `71,886` tris (`7` tex) | **`0.15 MB` / `22,821` tris (`0` tex)** | `[2.075, 1.149, 4.71]` |
| **`911`** | `2019_porsche_911_carrera_s_cabriolet_992.glb` | `17.37 MB` / `346,700` | `2.37 MB` / `225,661` tris (`31` tex) | `1.13 MB` / `49,466` tris (`31` tex) | **`0.24 MB` / `39,141` tris (`0` tex)** | `[2.047, 1.301, 4.519]` |
| **`revuelto`** | `lamborghini_revuelto.glb` | `26.31 MB` / `505,816` | `3.12 MB` / `239,711` tris (`24` tex) | `0.88 MB` / `69,116` tris (`24` tex) | **`0.24 MB` / `37,714` tris (`0` tex)** | `[2.265, 1.154, 4.947]` |
| **`i8`** | `bmw_i8_improved.glb` | `1.50 MB` / `18,411` | `0.13 MB` / `18,411` tris (`0` tex) | `0.13 MB` / `18,411` tris (`0` tex) | **`0.09 MB` / `10,206` tris (`0` tex)** | `[2.162, 1.329, 4.689]` |
| **`m2`** | `2023_vorsteiner_bmw_g87_m2_project.glb` | `14.76 MB` / `239,938` | `2.26 MB` / `172,874` tris (`38` tex) | `1.19 MB` / `49,173` tris (`38` tex) | **`0.20 MB` / `24,423` tris (`0` tex)** | `[2.082, 1.422, 4.58]` |
| **`gt2`** | `2021_maserati_mc20.glb` | `18.88 MB` / `275,605` | `2.08 MB` / `198,629` tris (`30` tex) | `0.89 MB` / `49,854` tris (`30` tex) | **`0.21 MB` / `21,784` tris (`0` tex)** | `[2.178, 1.213, 4.669]` |
| **`chiron`** | `2020_bugatti_chiron_sport.glb` | `55.82 MB` / `1,561,092` | `2.15 MB` / `313,843` tris (`5` tex) | `0.41 MB` / `69,039` tris (`5` tex) | **`0.23 MB` / `41,039` tris (`0` tex)** | `[2.289, 1.274, 4.544]` |
