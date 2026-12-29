# BAYLINE — Asset Credits, Licences & Provenance

Bayline is an unofficial automotive digital experience concept created for portfolio demonstration. It is not affiliated with, sponsored by, or endorsed by Ferrari, Porsche, Lamborghini, BMW, Maserati, or Bugatti. All vehicle names and trademarks belong to their respective owners.

---

## 1. 3D Vehicle Models (`7 / 7` Active in `public/models/` from `Cars/`)

| ID | Vehicle Displayed | Runtime Path | Creator | Source Listing | Licence |
|---|---|---|---|---|---|
| `sf90` | Ferrari SF90 Stradale (with wing mesh) | `/models/ferrari-sf90-stradale.glb` | Es-star kings | [Sketchfab](https://sketchfab.com/3d-models/ferrari-sf90-stradale-cbc8440a180a4017be775ad1891bb52d) | **CC BY 4.0** |
| `911` | 2019 Porsche 911 Carrera S Cabriolet (992) | `/models/porsche-911-carrera-s-cabriolet-992.glb` | Ddiaz Design | [Sketchfab](https://sketchfab.com/3d-models/2019-porsche-911-carrera-s-cabriolet-992-7d3b9ae0f8014d58a9e8547b5c29aef9) | **CC BY 4.0** |
| `revuelto` | Lamborghini Revuelto | `/models/lamborghini-revuelto.glb` | check it | [Sketchfab](https://sketchfab.com/3d-models/lamborghini-revuelto-18db2e4db4c2425686500cb26489ffed) | **CC BY 4.0** |
| `i8` | BMW i8 Coupé (I12) | `/models/bmw-i8-coupe.glb` | WolfGames36 | [Sketchfab](https://sketchfab.com/3d-models/bmw-i8-improved-7a02e74bccec47909208f52b2c727cfe) | **CC BY 4.0** |
| `m2` | 2023 BMW M2 G87 (Vorsteiner kit) | `/models/bmw-m2-g87.glb` | Ddiaz Design | [Sketchfab](https://sketchfab.com/3d-models/2023-vorsteiner-bmw-g87-m2-project-240189ac7c794b76b99c479c266618fc) | **CC BY-NC-SA 4.0** (Non-Commercial) |
| `gt2` | 2021 Maserati MC20 Coupé | `/models/maserati-mc20.glb` | Ddiaz Design | [Sketchfab](https://sketchfab.com/3d-models/2021-maserati-mc20-6811b291cda74d468fab04298029135f) | **CC BY-NC-SA 4.0** (Non-Commercial) |
| `chiron` | 2020 Bugatti Chiron Sport | `/models/bugatti-chiron-sport.glb` | Res1n | [Sketchfab](https://sketchfab.com/3d-models/2020-bugatti-chiron-sport-991b66dc000547c4a7e8a94f41a3a592) | **CC BY 4.0** |

---

## 2. Airflow Visualization & Audio Policy

- **Wind Tunnel:** 420 animated particle ribbons + GLSL surface flow shader, explicitly labeled *"Illustrative airflow visualization — NOT CFD or measured aerodynamic test data."*
- **Audio (`src/lib/audio.ts`):** Intentionally muted until genuine licensed automotive recordings are supplied. Zero synthetic engine sawtooth waveforms are played.

---

## 3. Stunt Photos, Films & Fallback Imagery

- **Stunt Photography (14 / 14):** Wikimedia Commons CC BY / CC BY-SA creators (MrWalkr, user:AngMoKio, calflier001, Rowan Harrison, Isiwal, Dmcdrift1989, Lewis Collard, Toglenn, cole24_, RB30DE, Nicolas Serre, Chris Valle, Raimond Spekking) — full attributions in [docs/MEDIA_LICENSES.md](docs/MEDIA_LICENSES.md).
- **Films (7 / 7):** Mixkit Stock Video Free License (IDs `72`, `50`, `4067`, `35540`, `50134`, `52427`, `35576`).
- **Typography & Packages:** `Archivo` Variable (SIL Open Font License 1.1), `next@16.5.3`, `react@19.3.1`, `three@0.187.0`, `gsap@3.15.1`, `lenis@1.3.32`, `cannon-es@0.20.0`.
