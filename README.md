<div align="center">

# BAYLINE — Interactive 3D Automotive Showroom

**A showroom you can walk into. Seven vehicles you can explore in real-time 3D.**

Built with **Next.js 16 (Static Export)**, **React 19**, **Three.js (WebGL2)**, **GSAP**, **Lenis**, and **cannon-es** — powered by one shared multi-viewport WebGL canvas and P0–P4 progressive Draco GLB streaming.

**[Live Demo → form-and-fuel-mu.vercel.app](https://form-and-fuel-mu.vercel.app)** &nbsp;·&nbsp; **[Credits & Licences](CREDITS.md)**

![BAYLINE exterior showroom at night with seven vehicles on a wet forecourt](docs/showcase/hero.jpg)

</div>

---

> **Disclaimer:** Bayline is an unofficial automotive design showcase built for portfolio demonstration. It is not affiliated with, sponsored by, or endorsed by Ferrari, Porsche, Lamborghini, BMW, Maserati, or Bugatti. Two showcase GLBs (`bmw-m2-g87` and `maserati-mc20`) carry **CC BY-NC-SA 4.0** non-commercial licences; see [CREDITS.md](CREDITS.md) and [docs/MEDIA_LICENSES.md](docs/MEDIA_LICENSES.md) for full vehicle, photography, video, and font attributions.

---

## Visual Tour

| Exhibition Corridor | Interactive Car Inspector |
|---|---|
| ![Nine-stop architectural exhibition corridor with glowing model display walls](docs/showcase/hall.jpg) | ![Porsche 911 Carrera S Cabriolet inspected in Shark Blue clearcoat](docs/showcase/inspector.jpg) |
| **0 to 100 Acceleration** | **Wind Tunnel Airflow & Pressure Illustration** |
| ![Seven vehicles on a daylight strip staggered by published 0 to 100 times](docs/showcase/race.jpg) | ![Porsche 911 wind tunnel particle streamlines and illustrative surface pressure view](docs/showcase/wind-tunnel.jpg) |
| **All Seven (Night Deck)** | **Take One Out (Demo Pass)** |
| ![Overhead parking deck view with headlights illuminated across seven bays](docs/showcase/all-seven.jpg) | ![Take one out interactive stage capturing a live snapshot onto a printable pass](docs/showcase/demo-pass.jpg) |

| Physics Finale (`cannon-es`) | Mobile View (`390×844`) |
|---|---|
| <img src="docs/showcase/physics-finale.jpg" alt="Maserati MC20 knocking down 3D extruded BAYLINE lettering" width="100%"> | <img src="docs/showcase/mobile.png" alt="Mobile responsive view of the BAYLINE showroom at 390 by 844" width="240"> |

---

## Experience Architecture

- **Preloader & Narrow Floating Header** — OffscreenCanvas Web Worker logo trace that parks smoothly into a centered responsive header with section progress indicator and slatted mobile drawer.
- **Showroom Exterior, Entrance & Hall** — Nighttime gabled steel facade, 22 animated steel door blades, wet forecourt reflections, and a 9-stop corridor with model-specific illuminated walls.
- **Single-Car Inspector** — 3-tier Draco GLB streaming (`far` → `light` → `full`) with zero-jump asynchronous shader prewarm, 5 camera views (`Three quarter`, `Front`, `Side`, `Rear`, `Top`), 34 paint finishes, light wall modes, and headlight switching.
- **0 to 100 & Wind Tunnel** — Manufacturer-timed acceleration simulation alongside an explicitly non-CFD illustrative particle streamline & pressure view.
- **Sideways, Films, All Seven, Book & Physics Finale** — 14 CC-licensed drift photographs along a curved road, 7 local Mixkit clips synchronized to an RPM dial, day-to-night overhead car deck, zero-server demo pass export, and an interactive `cannon-es` rigid-body 3D finale.

---

## Project Structure

```text
.
├── public/
│   ├── draco/             # Self-hosted Draco WASM/JS decoders
│   ├── images/            # Vehicle fallback photos, hero WebP previews, stunt cards
│   ├── models/            # 3-tier Draco GLBs (far, light, full) + installed.json
│   └── videos/            # 7 muted H.264 showcase clips (HD/SD/posters) + sprite sheet
├── scripts/
│   ├── check-models.mjs   # Validates 7/7 runtime GLBs -> public/models/installed.json
│   ├── optimize-cars.mjs  # 3-tier gltf-transform + Draco + Sharp pipeline
│   ├── render-previews.mjs# Offline hero WebP preview generator
│   └── fetch-sketchfab-models.mjs
├── src/
│   ├── app/               # Next.js App Router entry, metadata, font loading
│   ├── components/        # Lazy-loaded section UIs + shared DeferredSection boundaries
│   ├── data/              # Verified specs, paint definitions, film & stunt catalogs
│   ├── engine/            # Shared WebGL canvas, P0-P4 queue, loaders & 6 3D scenes
│   ├── lib/               # Scroll director & gated audio controller
│   ├── state/             # Lightweight selector-subscribed store
│   └── styles/            # Design tokens & global layout rules
├── tests/
│   └── qa.mjs             # Playwright multi-viewport, interaction & axe-core audit
├── docs/
│   ├── showcase/          # Showcase screenshots embedded in this README
│   └── MEDIA_LICENSES.md  # Detailed photography, video & typography licence ledger
├── CREDITS.md             # Third-party attribution & NC licence notice
├── next.config.ts         # Static export (output: 'export') configuration
└── vercel.json            # Next.js preset & immutable static asset caching headers
```

---

## Local Development & Verification

```bash
npm ci                 # Reproducible install from package-lock.json
npm run models:check   # Verify 7/7 local GLBs and regenerate installed.json
npm run dev            # Start local Next.js dev server (http://localhost:3000)
npm run typecheck      # Strict TypeScript check
npm run build          # Static production export -> out/
npm run qa             # Playwright E2E + 12 viewports + axe-core WCAG audit
```
