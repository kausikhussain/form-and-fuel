# 3D Vehicle Models — Drop-In Slot Directory

This directory receives the seven prepared runtime GLB models once exported from Blender using the BAYLINE material-suffix convention (`body__paint`, `glass__clear`, `wheel__alloy`, `tyre__rubber`, `lamp__emissive`, `trim__carbon`, `interior__dark`).

Expected filenames per vehicle ID (`sf90`, `911`, `revuelto`, `i8`, `m2`, `gt2`, `chiron`):

- `{id}.glb` — full inspection model (target 2.3–2.7 MB)
- `{id}-light.glb` — showroom / race / hall model (~1 MB)
- `{id}-far.glb` — distance / reflection model (~55 KB)
- `{id}-shadow.png` — baked soft contact shadow
- `{id}-side.png` — clean transparent side profile render (dual black/white backdrop matte)

Until authentic licensed GLB files are placed here, the engine cleanly falls back to its bespoke multi-station sculpted concept silhouette generator (`src/engine/carSculpture.ts`), which uses the exact same material-suffix binding, steering/spin wheel pivots, and shading-map paint multiplier shader. Each vehicle slot is honestly marked `PENDING` in `CREDITS.md` and `ASSET_MANIFEST.md`.
