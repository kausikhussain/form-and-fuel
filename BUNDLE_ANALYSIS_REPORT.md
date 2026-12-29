# BAYLINE — Bundle Analysis & Code-Splitting Report

**Build Tool:** Next.js 16.5.3 Turbopack Static Export (`output: 'export'`)  
**Lazy Boundary Component:** [src/components/layout/DeferredSection.tsx](file:///e:/BAYLINE/bayline-showcase/src/components/layout/DeferredSection.tsx)  
**Telemetry Sources:** [docs/reports/deep-before.json](file:///e:/BAYLINE/bayline-showcase/docs/reports/deep-before.json) & [docs/reports/deep-after.json](file:///e:/BAYLINE/bayline-showcase/docs/reports/deep-after.json)

---

## 1. Initial Chunk Breakdown (Before vs After Code-Splitting)

| Metric / Chunk Role | Before (`deep-before.json`) | After (`deep-after.json`) | Delta |
|---|---:|---:|---|
| **Largest App Chunk (Main Route)** | `1e1-_2cpa4ww9.js` — **`1,020.2 KB`** | **`27y8scy1m3j-l.js` — `686.8 KB`** | **`-333.4 KB` (`-32.7%`)** |
| **Draco Decoder WASM Worker (on-demand `/draco/`)** | `702.5 KB` (`draco_decoder.*.js`) | `702.5 KB` | On-demand worker only when GLBs decode |
| **Initial JS Downloaded at `y = 0` (`jsBytes`)** | `1,564,087 B` | **`1,473,682 B`** | **`-90,405 B` (`-5.8%`)** |
| **Initial CSS Downloaded at `y = 0` (`cssBytes`)** | `39,679 B` | **`29,423 B`** | **`-10,256 B` (`-25.8%`)** |
| **Lazy Section Chunks Split Out of Boot** | Bundled into `1,020.2 KB` main | `136.4 KB`, `92.4 KB`, `52.2 KB`, `24.8 KB` (`Race`, `WindTunnel`, `Stunts`, `Films`, `AllSeven`, `Booking`, `Finale` + `cannon-es`) | Loaded only on scroll / nav jump / idle warmup |
| **Boot Total Blocking Time (`tbtMs`)** | `5,355 ms` | **`2,288 ms`** | **`-3,067 ms` (`-57.3%`)** |
| **Cumulative Layout Shift (`CLS`)** | `0` | **`0`** | Fixed `<section>` / `<footer>` `min-height` preserves `#race`..`#the-end` scroll offsets |

---

## 2. How `DeferredSection` Works Without Breaking Scroll/Anchors

- [BaylineApp.tsx](file:///e:/BAYLINE/bayline-showcase/src/components/BaylineApp.tsx) retains synchronous imports only for `<Preloader>`, `<Header>`, and `<ShowroomSection>`, and yields one `requestAnimationFrame` + `setTimeout(0)` before calling `baylineEngine.init()` so initial FCP (`808 ms`) renders immediately.
- All 7 below-fold landmarks (`#race`, `#wind-tunnel`, `#stunts`, `#films`, `#all-seven`, `#book`, `#the-end`) render inside `<DeferredSection>` with their exact ground theme (`data-ground="light" | "dark"`), semantic ID, `aria-label`, and `minHeight`.
- Each chunk hydrates cleanly from three non-blocking triggers:
  1. `IntersectionObserver` (`rootMargin: '2000px 0px'`) ahead of scroll entry.
  2. Immediate `bayline:prefetch-section` custom event dispatched by [Header.tsx](file:///e:/BAYLINE/bayline-showcase/src/components/navigation/Header.tsx) on nav click.
  3. Post-Hero idle staggered warmup via `requestIdleCallback` (`1500 + order * 650 ms`), automatically skipped when `navigator.connection.saveData` or `2g`/`3g` is detected.
