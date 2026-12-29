# BAYLINE — Implementation Plan & Current Completion State

1. **Completed:**
   - Locked 14-part homepage sequence matching `screenshots/01`–`17` (`Preloader`, `Header`, `Showroom` exterior + `7.2 s` entrance + 9-stop hall + inspector, `0 to 100`, `Wind Tunnel`, `Sideways` 14 real CC photos, `Films` 7 real Mixkit clips + `2×4` sprite sheet, `All Seven` day-to-night, `Book a Drive` demo pass, `The End` `cannon-es` physics letters + footer credits).
   - Single shared fixed WebGL canvas + named engine manager exports (`src/engine/managers.ts`).
   - Verified Sketchfab Data API v3 metadata & licence audit across all 18 candidate UIDs (`VEHICLE_ASSET_AUDIT.md`, `public/models/manifest.json`).
   - Executable official Sketchfab fetcher (`scripts/fetch-sketchfab-models.mjs` via `npm run models:fetch`).
   - Executable headless Blender preparation script (`scripts/blender-prepare-cars.py`: OEM scale normalization, floor alignment, semantic material-suffix tagging, Draco Full/Light/Far GLB export).
   - Executable GLB header validator (`scripts/check-models.mjs` via `npm run models:check`), generating `public/models/installed.json`.
   - Auto-detecting runtime GLB loader (`src/engine/carLoader.ts` + `src/engine/gltfDropIn.ts`): automatically upgrades any car present in `public/models/installed.json` to full real 3D with zero code changes and zero 404s.
   - Verified `0` console/page/404 errors, `0 px` overflow on 9 viewports (`320 px`–`1920 px`), clean `tsc --noEmit` & static export (`out/`).
2. **Remaining Owner Actions (Credentials / Purchase / Local Blender Only):**
   - Run `$env:SKETCHFAB_TOKEN="<your_token>"; npm run models:fetch` to pull the **5 free CC BY 4.0 Sketchfab models** (`sf90`, `revuelto`, `i8`, `m2` F87, `chiron`).
   - Purchase & place **Porsche 911 Turbo S Cabriolet (992)** (`$149` CGTrader) and **Maserati GT2 Stradale** (CGTrader / `$79` RenderHub) into `source-models/`.
   - Install Blender and run `blender --background --python scripts/blender-prepare-cars.py -- --input source-models/ --output public/models/`.
   - Run `npm run models:check; npm run build; npm run qa` — all 7 cars will automatically swap from verified CC photographs to real 3D GLBs.
