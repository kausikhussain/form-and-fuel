# BAYLINE — Reference Match Report

**Inspection Date:** 2026-12-21  
**Viewport Primary Comparison:** `1920×1080` Desktop + `390×844` Mobile  
**Capture Script:** [tests/qa.mjs](tests/qa.mjs) (`docs/screenshots/`)

| # | Reference (`screenshots/` & `docs/reference/screenshots/`) | Actual Capture (`docs/screenshots/`) | Comparison Findings & Visual Verification | Correction Status |
|---|---|---|---|---|
| 01 | `01-hero.jpg` | `01-hero.png` | Midnight steel gabled facade, white `BAYLINE` sign, wing glass bays, 7 real 3D GLBs aligned on wet reflective forecourt (`MC20`, `i8`, `911`, `SF90`, `Revuelto`, `M2`, `Chiron Sport`), floating header, bottom-left `"The car collection"`, bottom-right `"Open the showroom"` + center `Open`. | **Matched (3D Real GLBs)** |
| 02 | `02-hall.jpg` | `02-hall.png` | Repeating chevron V-ceiling strips, hanging softboxes, alternating backlit walls (`SF90`, `911`, `Revuelto`, `i8`, `M2`, `MC20`, `Chiron`), floor mirror reflections, bottom radio model dial. | **Matched (3D Real GLBs)** |
| 03 | `03-bay.jpg` | `03-bay.png` | Active vehicle bay with hinged backlit yellow `911` wall, floor reflection, right-side floating spec card with rolling `0450 PS` counter, `3.7 s` Sport Chrono time, and `Walk around it` button. | **Matched (3D Real GLBs)** |
| 04 | `04-studio.jpg` | `04-studio.png` | Real 3D Shark Blue 992 Carrera S Cabriolet on left stage (`__paint` clearcoat only; black soft-top & cabin untouched), dark right configurator panel, 5 bottom-left camera buttons (`Three quarter`, `Front`, `Side`, `Rear`, `Top`), `Next car` unclipped. | **Matched (3D Real GLBs)** |
| 05 | `05-top-view.jpg` | `05-top-view.png` | True overhead camera (`Top` preset) showing Carrara White 992 Cabriolet from directly above with upper ceiling elements automatically hidden. | **Matched (3D Real GLBs)** |
| 06 | `06-next-car.jpg` | `06-next-car.png` | `Next car` step cycles smoothly into BMW i8 Coupé (`Crystal White`) while maintaining camera framing and right-hand specification updates. | **Matched (3D Real GLBs)** |
| 07 | `07-race.jpg` | `07-race.png` | Paper `#eceef1` ground, `"0 to 100"`, live race clock (`2.9 s`), 5 red start lamps, 7 genuine 3D vehicles racing toward `+Z` ahead of colored ribbons, verified manufacturer timing scoreboard (`Chiron 2.4 s First`, `SF90 2.5 s 2nd`, etc.), and `Race again`. | **Matched (3D Real GLBs)** |
| 08 | `08-wind-tunnel.jpg` | `08-wind-tunnel.png` | Dark navy wind tunnel, 420 blue/red streamlines flowing left-to-right over real 3D Ferrari SF90 profile + rear wing, mirror reflection, giant `390` figure, bottom 4-car switcher (`MC20`, `SF90`, `911`, `i8`), explicit `NOT CFD` illustration notice. | **Matched (3D Real GLBs)** |
| 09 | `09-pressure.jpg` | `09-pressure.png` | Real 3D 992 Cabriolet shaded with signed push/pull GLSL shader alongside `"Air pulls | Illustrative | Air pushes"` legend. | **Matched (3D Real GLBs)** |
| 10 | `10-stunts.jpg` | `10-stunts.png` | Purple/violet stage, giant `Sideways` display title, curved kerb track, tilted CC-licensed drift photography cards with attribution & arrow controls. | **Matched** |
| 11 | `11-stunt-open.jpg` | `11-stunt-open.png` | Fullscreen editorial lightbox showing high-resolution Drift photo (`MrWalkr`, `CC BY-SA 4.0`), caption, prev/next & Escape close. | **Matched** |
| 12 | `12-films.jpg` | `12-films.png` | Semicircular rev dial (`1k–7k r/min`) landing on `Tunnel` (`3,000 r/min`) with Mixkit H.264 stream & sprite-sheet slice previews, `Watch it large`, and `Pause`. | **Matched** |
| 13 | `13-all-seven.jpg` | `13-all-seven.png` | Top-down overhead parking bay row displaying all 7 genuine 3D GLB roofs/bonnets aligned inside bay lines over `#eceef1` daylight ground with vehicle labels & mega `"All seven"` typography. | **Matched (3D Real GLBs)** |
| 14 | `14-all-seven-night.jpg` | `14-all-seven-night.png` | Night transition on `#090d14` background with sequential headlight cones shining down onto painted bay names & rear red glow behind all 7 real 3D cars. | **Matched (3D Real GLBs)** |
| 15 | `15-book.jpg` | `15-book.png` | `Take one out` slanted Giallo Genio wall slash behind real 3D yellow Maserati MC20 profile, 7-car bottom strip, notched paper pass with live 3D car preview thumbnail & swatches. | **Matched (3D Real GLBs)** |
| 16 | `16-pass.jpg` | `16-pass.png` | After submitting `Alex Mercer`: MC20 launches rightward leaving red streak, giant `Alex Mercer` stage typography appears, torn paper pass renders live WebGL snapshot & `"DEMO PASS — NOT A BOOKING"` stamp. | **Matched (3D Real GLBs)** |
| 17 | `17-the-end.jpg` | `17-the-end.png` | Real 3D MC20 driving along 3-stripe blue/red/pale-blue floor ribbon into 7 loose `cannon-es` brushed-silver `BAYLINE` rigid letters, toppling `I` (`1 of 7 down`), with `Stand them up`, `Back to the top`, 7-car switcher & portfolio disclaimer. | **Matched (3D Real GLBs)** |
| 18 | Mobile (`390×844`) | `mobile-390x844.png` | Portrait hall perspective, centered BAYLINE header + `MENU` toggle, zero text overlap, `0 px` horizontal overflow. | **Matched** |

---

## Remaining Documented Model-Source Discrepancies

1. **Porsche 911 (`911`):** `Cars/` provided `2019_porsche_911_carrera_s_cabriolet_992.glb` (`450 PS`, `3.7 s`) and a lower-detail `porsche_911_turbo_s_992.glb` Coupé without glass transparency. Selected the photorealistic 992 Cabriolet and updated its badge/specs honestly to **2019 Porsche 911 Carrera S Cabriolet (992)**.
2. **Maserati (`gt2`):** `Cars/` provided `2021_maserati_mc20.glb` (`MC20 Coupé`, `630 PS`, `2.9 s`, `Cd 0.38`) rather than `GT2 Stradale`. Updated the UI model label and specs honestly to **Maserati MC20 Coupé (2021)**.
3. **BMW M2 (`m2`):** `Cars/` provided `2023_vorsteiner_bmw_g87_m2_project.glb` (2023 G87 with aftermarket Vorsteiner carbon aero kit). Clearly disclosed aftermarket bodywork vs factory G87 figures (`460 PS`, `4.1 s`).
4. **Ferrari SF90 (`sf90`):** Downloaded `ferrari_sf90_stradale.glb` includes an extra rear wing mesh; noted transparently.
5. **Bugatti Chiron (`chiron`):** `Cars/` provided `2020_bugatti_chiron_sport.glb` (`2.4 s`, `420 km/h`, `1,977 kg`) and an untextured flat-white `bugatti_chiron.glb`. Selected the detailed carbon-weave **2020 Chiron Sport**.
