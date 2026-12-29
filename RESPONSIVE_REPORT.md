# BAYLINE — Responsive Layout & Throttled Mobile Report (2.0)

Verified across **12 desktop, laptop, tablet, and phone viewports** in [tests/qa.mjs](file:///e:/BAYLINE/bayline-showcase/tests/qa.mjs) (`task-1576`) plus throttled `Fast 4G + 4x CPU` mobile profiling in [scripts/perf-deep-profile.mjs](file:///e:/BAYLINE/bayline-showcase/scripts/perf-deep-profile.mjs):

## 1. 12-Viewport Layout Matrix (`tests/qa.mjs` — `task-1576`)

| Viewport | Horizontal Overflow | Key Layout & Controls Verified |
|---|---|---|
| `1920x1080` | `0 px` | Primary desktop layout & all section screenshots verified |
| `1536x864` | `0 px` | Clean alignment |
| `1440x900` | `0 px` | Deep perf (`deep-after.json`) & `axe-core` audit ran cleanly |
| `1366x768` | `0 px` | Inspector `Next car` CTA within viewport (`x: 1201.5, y: 708, 138.5x44`) |
| `1280x720` | `0 px` | Inspector `Next car` CTA within viewport (`x: 1115.5, y: 660, 138.5x44`) |
| `1024x768` | `0 px` | Landscape tablet layout clean |
| `844x390` | `0 px` | Mobile landscape viewport clean |
| `834x1194` | `0 px` | Tablet portrait layout clean |
| `768x1024` | `0 px` | Tablet portrait layout clean |
| `390x844` | `0 px` | [mobile-390x844.png](file:///e:/BAYLINE/bayline-showcase/docs/screenshots/mobile-390x844.png) verified; slatted drawer opened (`mobileMenuOpened: true`) |
| `375x812` | `0 px` | Mobile portrait layout clean |
| `320x568` | `0 px` | Compact mobile clean (`0 px` overflow) |

---

## 2. Throttled Mobile Benchmark (`390x844`, `Fast 4G + 4x CPU`, `deep-after.json`)

| Metric | Before (`deep-before.json`) | After (`deep-after.json`) | Improvement |
|---|---:|---:|---|
| **Mobile FCP / LCP** | `1,820 ms` / `1,820 ms` | **`1,116 ms` / `1,116 ms`** | **`1.63x` faster (`-38.7%`)** |
| **Time to First 3D Frame** | `10,248 ms` | **`8,241 ms`** | **`-2,007 ms` (`-19.6%`)** |
| **Time to Usable Exterior** | `15,730 ms` | **`9,908 ms`** | **`1.59x` faster (`-37.0%`)** |
| **Mobile Boot TBT** | `1,397 ms` | **`1,353 ms`** | Reduced initial bundle + hero WebP preview renders immediately under Preloader fold |
| **Mobile Quality Preset / DPR** | `balanced` / `dpr: 1` | `balanced` / `dpr: 1` (`avgMs: 21`, `drawCalls: 92`) | Bounded decode concurrency (`maxDecodeConcurrency` prevents 4G congestion) |
