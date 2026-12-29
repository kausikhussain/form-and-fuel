# BAYLINE — Interactive 3D Car Showroom Concept

An unofficial portfolio concept built as a single-page, scroll-driven 3D automotive showroom. One shared WebGL canvas sits behind the HTML document and draws every visible 3D room through batched viewport/scissor regions.

> **Disclaimer:** Bayline is an unofficial design concept made for a portfolio. It is not connected to or approved by Ferrari, Porsche, Lamborghini, BMW, Maserati, or Bugatti. The names and badges belong to the companies that make the cars. Figures are those published for each car when new; check with the maker before relying on them.

---

## What is included

- **Preloader & Header** — Shared one-line car logo (`src/data/logoPoints.ts`) driven by a Web Worker `OffscreenCanvas`, parking directly onto the slanted header bar with active gable progress outline and slatted mobile menu.
- **Exterior & Opening** — Nighttime gabled steel shed, glowing `BAYLINE` facade, 22 animated steel entrance blades, wet reflective forecourt, 7-car lineup, and coordinated `7.2 s` opening sequence (with Skip and reduced-motion shortcuts).
- **Hall & Car Inspector** — Nine-stop corridor (`entrance` + 7 backlit bays + `far end`), rolling horsepower counter, bottom radio dial, drag-to-orbit inspector, 5 camera views (`Three quarter`, `Front`, `Side`, `Rear`, `Top`), 34 paint swatches via shading-map GLSL multiplier shader, light wall modes (`To match`, `White`, `Stripes`), headlights toggle, and `Previous` / `Next car`.
- **0 to 100** — Daylight paper drag strip with 5 red start lamps, shared acceleration curve stretched to each maker's published 0–100 time, scoreboard, and `Race again`.
- **Wind Tunnel** — Dark navy tunnel with 420 streamlines (240 on touch), pointer plume deflection, toggleable signed-pressure shader (`Air pulls` / `Air pushes`), and honest illustration disclaimer.
- **Sideways** — 14 real CC-licensed Wikimedia Commons drifting/burnout photos along an endless curved road with momentum drag, tail swing, kerb ribbon, and fullscreen viewer.
- **Films** — Semicircular rev counter featuring 7 real Mixkit `10.0 s` automotive clips (`1600×900` HD / `960×540` SD + `2×4` sprite sheet), scroll-spring needle, Web Audio engine pitch (`rpm / 20`), and fullscreen player.
- **All Seven** — Top-down day-to-night parking deck transitioning headlights and ground cones across scroll.
- **Book a Drive (Demo)** — Interactive color-slashed stage, embedded live WebGL snapshot, notched stub tear animation, `DEMO PASS — NOT A BOOKING` stamp, and client-side PNG download. Zero server requests.
- **The End** — Seven extruded brushed-silver 3D `BAYLINE` letters with blue/red/pale-blue 3-stripe edges simulated via `cannon-es` rigid-body physics. Click/tap anywhere to steer the chosen car into the letters.

---

## Development & Static Build

```bash
npm install
npm run dev        # local dev server with Turbopack
npm run typecheck  # strict TypeScript check (tsc --noEmit)
npm run build      # static export into out/
npm run qa         # Playwright GPU QA sweep across 9 viewports + axe-core
```

### Static Hosting

Deploy the generated `out/` directory to any static host (Vercel static, Netlify, Cloudflare Pages, GitHub Pages, S3/CDN). Recommended cache headers:

- `/models/*`, `/videos/*`, `/images/*`: `Cache-Control: public, max-age=604800, immutable`
- `/index.html`: `Cache-Control: public, max-age=0, must-revalidate`

---

## Reference & Reports

- [DECISIONS.md](DECISIONS.md) — Architectural & data decisions
- [CREDITS.md](CREDITS.md) — Full attribution and licences for all 7 3D GLBs, 14 photos, 7 films, and fonts
- [QA_REPORT.md](QA_REPORT.md) — Automated Playwright & visual comparison report
- [PERFORMANCE.md](PERFORMANCE.md) — Real GPU frame timings & media sizes
- [public/models/README.md](public/models/README.md) — Drop-in specification for real Blender-prepared GLB models
- Original brief docs preserved intact: [prompts.md](prompts.md), [pseudocode.md](pseudocode.md), [how-we-made.md](how-we-made.md), [screenshots/](screenshots/)
