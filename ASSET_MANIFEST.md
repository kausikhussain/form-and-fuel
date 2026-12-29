# BAYLINE — Asset Manifest & Licence Compliance

Bayline is an unofficial automotive digital showcase concept created for portfolio demonstration. It is not affiliated with, endorsed by, or sponsored by Ferrari S.p.A., Porsche AG, Automobili Lamborghini S.p.A., BMW AG, Maserati S.p.A., or Bugatti Automobiles S.A.S. All manufacturer names, badges, and model designations remain the property of their respective trademark holders.

---

## 1. Runtime 3D Vehicle Models (`public/models/` — `7 / 7` Ready)

*(Source records extracted directly from embedded glTF `asset.extras` inside `E:\BAYLINE\bayline-showcase\Cars\*.glb`)*

| ID | Model Designation | Creator | Source URL | Licence | Commercial / Redistribution Notes | Required Attribution | Runtime Asset Paths | Status |
|---|---|---|---|---|---|---|---|---|
| `sf90` | Ferrari SF90 Stradale | Es-star kings | https://sketchfab.com/3d-models/ferrari-sf90-stradale-cbc8440a180a4017be775ad1891bb52d | **CC BY 4.0** | Commercial reuse permitted with attribution; car includes aftermarket rear wing geometry. | `"Ferrari Sf90 Stradale" by Es-star kings, CC BY 4.0` | `/models/ferrari-sf90-stradale.glb` + `-light.glb` | Optimized & Verified |
| `911` | Porsche 911 Carrera S Cabriolet (992) | Ddiaz Design | https://sketchfab.com/3d-models/2019-porsche-911-carrera-s-cabriolet-992-7d3b9ae0f8014d58a9e8547b5c29aef9 | **CC BY 4.0** | Commercial reuse permitted with attribution; labeled honestly as Carrera S Cabriolet (not Turbo S). | `"2019 Porsche 911 Carrera S Cabriolet (992)" by Ddiaz Design, CC BY 4.0` | `/models/porsche-911-carrera-s-cabriolet-992.glb` + `-light.glb` | Optimized & Verified |
| `revuelto` | Lamborghini Revuelto | check it | https://sketchfab.com/3d-models/lamborghini-revuelto-18db2e4db4c2425686500cb26489ffed | **CC BY 4.0** | Commercial reuse permitted with attribution. | `"Lamborghini Revuelto" by check it, CC BY 4.0` | `/models/lamborghini-revuelto.glb` + `-light.glb` | Optimized & Verified |
| `i8` | BMW i8 Coupé (I12) | WolfGames36 | https://sketchfab.com/3d-models/bmw-i8-improved-7a02e74bccec47909208f52b2c727cfe | **CC BY 4.0** | Commercial reuse permitted with attribution. | `"BMW i8" by WolfGames36, CC BY 4.0` | `/models/bmw-i8-coupe.glb` + `-light.glb` | Optimized & Verified |
| `m2` | BMW M2 Coupé (G87 Vorsteiner) | Ddiaz Design | https://sketchfab.com/3d-models/2023-vorsteiner-bmw-g87-m2-project-240189ac7c794b76b99c479c266618fc | **CC BY-NC-SA 4.0** | **RESTRICTED — NON-COMMERCIAL + SHARE-ALIKE.** Do NOT deploy commercially without replacing with a commercial-licensed asset or obtaining direct creator permission. | `"2023 Vorsteiner BMW G87 M2 Project" by Ddiaz Design, CC BY-NC-SA 4.0` | `/models/bmw-m2-g87.glb` + `-light.glb` | Optimized Locally (NC Restricted) |
| `gt2` | Maserati MC20 Coupé (2021) | Ddiaz Design | https://sketchfab.com/3d-models/2021-maserati-mc20-6811b291cda74d468fab04298029135f | **CC BY-NC-SA 4.0** | **RESTRICTED — NON-COMMERCIAL + SHARE-ALIKE.** Distinct from GT2 Stradale; replace before any commercial deployment. | `"2021 Maserati MC20" by Ddiaz Design, CC BY-NC-SA 4.0` | `/models/maserati-mc20.glb` + `-light.glb` | Optimized Locally (NC Restricted) |
| `chiron` | Bugatti Chiron Sport (2020) | Res1n | https://sketchfab.com/3d-models/2020-bugatti-chiron-sport-991b66dc000547c4a7e8a94f41a3a592 | **CC BY 4.0** | Commercial reuse permitted with attribution. | `"2020 Bugatti Chiron Sport" by Res1n, CC BY 4.0` | `/models/bugatti-chiron-sport.glb` + `-light.glb` | Optimized & Verified |

---

## 2. Photography, Video, Fonts & Audio

- **Stunt Photography (14 / 14):** Wikimedia Commons CC BY / CC BY-SA (`public/images/stunts/`), indexed in [src/data/stunts.ts](src/data/stunts.ts) and [MEDIA_LICENSES.md](MEDIA_LICENSES.md).
- **Vehicle Fallback Photography (18 / 18):** Wikimedia Commons CC0 / CC BY / CC BY-SA (`public/images/cars/`), retained for non-WebGL / thumbnail fallbacks.
- **Automotive Films (7 / 7):** Mixkit Stock Video Free License (`public/videos/`), transcoded locally to `10.0 s @ 24 fps`.
- **Fonts:** `Archivo` Variable (SIL Open Font License 1.1).
- **Audio:** Intentionally silent (`src/lib/audio.ts`) pending genuine licensed vehicle recordings.
