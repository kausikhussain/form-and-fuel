# BAYLINE — Media Licences & Attribution Ledger

All raster photography and video files bundled in `public/images/` and `public/videos/` were verified locally, checked for clean unwatermarked pixels, and stored with creator, source URL, and licence metadata inside `src/data/cars.ts`, `src/data/stunts.ts`, `src/data/films.ts`, and local `manifest.json` files.

---

## 1. Vehicle Photography (`public/images/cars/` — 18 CC-Licensed Wikimedia Commons Photos)

| Car ID | Role | Local Path | Creator | Licence | Source URL |
|---|---|---|---|---|---|
| `sf90` | `hero`, `alt1`, `rear` | `public/images/cars/sf90/*.jpg` | Giftzwerg 88 / NutzerAusBerlin / Matti Blume | CC BY-SA 3.0 / CC0 / CC BY-SA 4.0 | Wikimedia Commons (`Ferrari_SF90_Stradale...`) |
| `911` | `hero`, `rear` | `public/images/cars/911/*.jpg` | Alexander Migl | CC BY-SA 4.0 | Wikimedia Commons (`Porsche_992_Turbo_S_Cabriolet_IAA_2021...`) |
| `revuelto` | `hero`, `rear`, `alt1` | `public/images/cars/revuelto/*.jpg` | Alexander Migl / Matti Blume /Calreyn88 | CC BY-SA 4.0 | Wikimedia Commons (`Lamborghini_Revuelto...`) |
| `i8` | `hero`, `rear`, `alt1` | `public/images/cars/i8/*.jpg` | Vauxford / Tokumeigakarinoaoshima | CC BY-SA 4.0 / CC0 | Wikimedia Commons (`BMW_i8...`) |
| `m2` | `hero`, `rear` | `public/images/cars/m2/*.jpg` | Alexander-93 | CC BY-SA 4.0 | Wikimedia Commons (`BMW_M2_F87...`) |
| `gt2` | `hero`, `rear`, `alt1` | `public/images/cars/gt2/*.jpg` | Calreyn88 / Alexander Migl / MrWalkr | CC BY-SA 4.0 | Wikimedia Commons (`Maserati_GT2_Stradale...`) |
| `chiron` | `hero`, `rear`, `alt1` | `public/images/cars/chiron/*.jpg` | Mr.choppers / MrWalkr | CC BY-SA 3.0 / CC BY-SA 4.0 | Wikimedia Commons (`2021_Bugatti_Chiron_Pur_Sport...`) |

*(Complete per-file URIs and checksums live in `public/images/cars/manifest.json`.)*

---

## 2. Sideways Stunt Photography (`public/images/stunts/` — 14 CC-Licensed Wikimedia Commons Photos)

All 14 photos (`stunt-01` through `stunt-14`) are stored locally in 4 responsive JPEG cuts (`card`, `phone`, `wide`, `tall`) with ambient colour values indexed in `public/images/stunts/manifest.json`. Licences: CC BY 2.0, CC BY 3.0, CC BY-SA 2.0, CC BY-SA 2.5, CC BY-SA 3.0, CC BY-SA 4.0. Creators: MrWalkr, user:AngMoKio, calflier001, Rowan Harrison, Isiwal, Dmcdrift1989, Lewis Collard, Toglenn, cole24_, RB30DE, Nicolas Serre, Chris Valle, Raimond Spekking.

---

## 3. Automotive Films (`public/videos/` — 7 Mixkit Stock Video Free License Clips)

Transcoded via local bundled FFmpeg to exact `10.0 s`, `24 fps`, muted H.264, `GOP=12` (`film-01-hd.mp4`..`film-07-hd.mp4`, `*-sd.mp4`, `*-poster.jpg`, plus `films-sheet.mp4`). All governed by the [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree). Full clip IDs (`72`, `50`, `4067`, `35540`, `50134`, `52427`, `35576`) are recorded in `public/videos/manifest.json` and `CREDITS.md`.

---

## 4. Typography & Libraries

- **Typeface:** `Archivo` Variable (`axes: ['wdth']`) via Google Fonts (`next/font/google`), SIL Open Font License 1.1.
- **Audio:** Intentionally muted (`src/lib/audio.ts`) until properly licensed real vehicle and mechanical recordings are added; zero artificial engine waves are emitted.
- **OSS Runtime Dependencies:** `next@16.5.3` (MIT), `react@19.3.1` (MIT), `three@0.187.0` (MIT), `gsap@3.15.1` (Standard GreenSock No-Charge License), `lenis@1.3.32` (MIT), `cannon-es@0.20.0` (MIT).
