# BAYLINE — Complete Asset Audit

**Audit Date:** 2026-12-21  
**Policy:** Absolute No-Dummy Policy — zero procedural fake cars, zero watermarked imagery, zero fake engine audio, zero unverified specs.

| Category | Required | Status | Active Asset Source | Notes |
|---|---:|---|---|---|
| Exterior & interior 3D architecture | 1 facility | **READY** | Original Three.js architectural geometry (`ShowroomScene.ts`) | Custom BAYLINE concept facility (original design). |
| Physics `BAYLINE` extruded letters | 7 letters | **READY** | Original extruded 3D geometry + `cannon-es` rigid bodies | Brushed silver faces, blue/red/pale-blue 3-stripe edges. |
| Vehicle 3D `.glb` models | 7 cars | **BLOCKED / PENDING** | None installed yet | Procedural fake meshes **removed** (`carSculpture.ts` deleted). Drop-in `GLTFLoader` ready in `src/engine/gltfDropIn.ts`. |
| Verified vehicle photographs | 7 cars | **READY (18 photos)** | Wikimedia Commons (CC0 / CC BY / CC BY-SA) | Inspected visually; zero watermarks; 992.1 / 992.2 generation clearly separated. |
| Sideways stunt photographs | 14 photos | **READY (14 photos)** | Wikimedia Commons (CC BY / CC BY-SA) | Resized into 4 variants (`card`, `phone`, `wide`, `tall`) with credits. |
| Automotive film clips | 7 clips | **READY (7 clips + sheet)** | Mixkit Stock Video Free License | Transcoded locally via ffmpeg: `10.0 s`, `24 fps`, muted H.264, `GOP=12`. |
| Baked CFD airflow fields | 4 tunnel cars | **BLOCKED / PENDING** | Procedural streamline illustration only | Explicitly labeled *"NOT CFD or measured aerodynamic test data."* |
| Vehicle engine audio recordings | 7 engines | **BLOCKED / PENDING** | Silent | Sawtooth synth **removed** per no-fake-audio policy. |
| Real booking API / reservation backend | 1 endpoint | **UNCONFIGURED** | Client-side Demo Pass only | Stamped `DEMO PASS — NOT A BOOKING`; zero network requests. |
| Typeface (`Archivo` Variable) | 1 family | **READY** | Google Fonts (`next/font/google`, `wdth` axis) | SIL Open Font License 1.1. |
