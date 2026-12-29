# BAYLINE — Asset Acquisition Plan (Missing Critical Production Assets)

To promote BAYLINE from **Verified Photography Exhibition Mode** to full **OEM-Accurate Interactive 3D Configurator Mode**, acquire the following:

| Asset | Required Format | Quality & Prep Target | Licence Needed | Target Location |
|---|---|---|---|---|
| 7 OEM-accurate vehicle 3D models (`sf90`, `911`, `revuelto`, `i8`, `m2`, `gt2`, `chiron`) | `.glb` (Draco + KTX2) | Full `2.3–2.7 MB`, Light `~1 MB`, Far `~55 KB`; split into `__paint`, `__clear`, `__alloy`, `__rubber`, `__carbon`, `__interior`, `__lamp_front`, `__lamp_rear` with independent wheel/steering pivots + shading/alpha paint mask | CC BY 4.0 (e.g., Sketchfab `salza` i8 & `manuelcontento` M2), commercial royalty-free, or OEM press CAD licence | `public/models/{id}.glb`, `{id}-light.glb`, `{id}-far.glb`, `{id}-shadow.png`, `{id}-side.png` |
| Pre-baked CFD velocity & pressure grids (4 tunnel cars) | `.bin` / Float16 texture | Documented OpenFOAM or lattice-Boltzmann simulation on exact OEM meshes, 8 cm voxel cells | Original simulation derived from licensed mesh | `public/cfd/{id}.bin` |
| Authentic engine recordings | `.mp3` / `.ogg` (normalized) | Recorded per exact engine layout (V8 hybrid, flat-6 turbo, V12 NA, I3 hybrid, I6 turbo, Nettuno V6, W16 quad-turbo) | Royalty-free / CC BY / original recording | `public/audio/{id}-*.ogg` |
| Clean studio-backdrop front-3/4 photos for `sf90` & `911` (optional) | `.jpg` / `.webp` `>= 1600 px` | Manufacturer press-room approval if replacing Wikimedia outdoor shots | OEM press kit written permission or CC0/CC BY | `public/images/cars/{id}/` |
| Real booking / enquiry endpoint (optional) | HTTPS REST endpoint | Server-side validation, database persistence, email/CRM dispatch, rate limiting | First-party backend ownership | `NEXT_PUBLIC_ENQUIRY_URL` |
