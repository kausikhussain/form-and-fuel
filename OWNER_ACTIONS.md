# BAYLINE — Owner Actions Required Before Commercial Deployment

No engineering blockers remain for local execution or portfolio showcase demonstration (`7 / 7` 3D GLBs active and verified). Only the following **licensing and optional asset upgrades** require explicit owner authorization/action:

1. **Replace Non-Commercial (`CC BY-NC-SA 4.0`) Models for Any Commercial Deployment:**
   - **`m2` (`bmw-m2-g87.glb`):** Current file (`2023_vorsteiner_bmw_g87_m2_project.glb`) is `CC BY-NC-SA 4.0` (Ddiaz Design) and wears an aftermarket Vorsteiner body kit.
   - **`gt2` (`maserati-mc20.glb`):** Current file (`2021_maserati_mc20.glb`) is `CC BY-NC-SA 4.0` (Ddiaz Design) and depicts an `MC20` Coupé rather than `Maserati GT2 Stradale`.
   - *Action:* Acquire commercial royalty-free models (e.g. `2026 Porsche 911 Turbo S Cabriolet`, `Maserati GT2 Stradale`, commercial `BMW M2`) if exact trims and commercial distribution rights are required, drop originals into `Cars/` or `public/models/`, and re-run `npm run optimize` / `npm run models:check`.
2. **Optional Real Engine / Mechanical Audio Recordings (`src/lib/audio.ts`):**
   - Audio playback stays cleanly muted rather than generating artificial oscillator tones. Supply licensed `.mp3`/`.ogg` stems for startup, bay pass-by, start lamps, tyre scrub, blade movement, and RPM sweeps if audio is desired.
3. **Optional Offline CFD Datasets:**
   - Current wind tunnel (`WindTunnelScene.ts`) uses an explicitly labeled artistic flow & pressure shader (`NOT CFD`). Supply baked solver grids per vehicle if measured CFD data is needed.
4. **Git Commit / Publish:**
   - Per project rules, all workspace modifications remain uncommitted in the local working tree. Review `git status` and commit/push only when ready (excluding `CC BY-NC-SA 4.0` binaries from public commercial repos if restricted).
