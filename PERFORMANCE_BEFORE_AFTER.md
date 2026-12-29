# BAYLINE — Deep Performance Before vs After Report (2.0)

All measurements were collected in headless Microsoft Edge (Playwright Chromium, ANGLE D3D11 on `NVIDIA GeForce GTX 1650`) serving the static Next.js 16.5.3 export (`out/`) via [scripts/perf-deep-profile.mjs](file:///e:/BAYLINE/bayline-showcase/scripts/perf-deep-profile.mjs) and [tests/qa.mjs](file:///e:/BAYLINE/bayline-showcase/tests/qa.mjs).

- **Before (`2.0 Baseline`):** [docs/reports/deep-before.json](file:///e:/BAYLINE/bayline-showcase/docs/reports/deep-before.json) (`2026-12-21T04:29:23.260Z`)
- **After (`2.0 Final`):** [docs/reports/deep-after.json](file:///e:/BAYLINE/bayline-showcase/docs/reports/deep-after.json) (`2026-12-21T04:46:33.368Z`) & `npm run qa` (`1920x1080`, `task-1576`)

---

## 1. Executive Comparison (`1440x900` Desktop & `390x844` Throttled 4G Mobile)

| Scenario & Metric | Before (`deep-before.json`) | After (`deep-after.json`) | Improvement / Change |
|---|---:|---:|---|
| **Cold Desktop — TTFB** | `20 ms` | `15 ms` | `-25.0%` |
| **Cold Desktop — DOM Interactive** | `133 ms` | `118 ms` | `-11.3%` |
| **Cold Desktop — FCP / LCP** | `888 ms` / `888 ms` | **`808 ms` / `808 ms`** | **`-9.0%`** |
| **Cold Desktop — CLS** | `0` | **`0`** | Zero layout shift maintained |
| **Cold Desktop — Time to First 3D Frame** | `2,037 ms` | **`1,780 ms`** | **`-257 ms` (`-12.6%`)** |
| **Cold Desktop — Time to Usable Exterior** | `6,804 ms` | **`3,291 ms`** | **`2.07x` faster (`-51.6%`)** |
| **Cold Desktop — Boot TBT (`>50 ms` block)** | `5,355 ms` | **`2,288 ms`** | **`2.34x` lower (`-57.3%`)** |
| **Cold Desktop — Boot LongTasks Total** | `9` tasks (`5,805 ms`) | `11` tasks (`2,838 ms`) | **`-51.1%` total block time** |
| **Cold Desktop — Initial JS Transferred** | `1,564,087 B` (`1.49 MB`) | **`1,473,682 B` (`1.41 MB`)** | **`-90.4 KB` (`-5.8%`)** |
| **Cold Desktop — Largest App JS Chunk** | `1,020.2 KB` (`1e1-_2cpa4ww9.js`) | **`686.8 KB` (`27y8scy1m3j-l.js`)`** | **`-32.7%` initial app chunk** |
| **Cold Desktop — Initial CSS Bytes** | `39,679 B` | **`29,423 B`** | **`-25.8%` CSS at Hero** |
| **Cold Desktop — Initial Hero JS Heap** | `42.39 MB` | **`25.44 MB`** | **`-40.0%` initial heap** |
| **Cold Desktop — Initial Video Requests** | `0` | **`0`** | Deferred until approaching `#films` |
| **Cold Desktop — Hero Frame Pacing (`heroFrames`)** | `2.4 FPS` (`418.97 ms` avg / `1,583.2 ms` max) | **`59.6 FPS` (`16.77 ms` avg / `27.9 ms` max)** | **`24.8x` Hero FPS / `-98.2%` max hitch** |
| **Cold Desktop — Hero Engine Avg / p95 / Tris** | `43.24 ms` / `83.7 ms` (`564,873` tris) | **`17.27 ms` / `27.9 ms` (`431,807` tris)** | **`-60.1%` render avg / `-23.6%` tris** |
| **Cold Desktop — Time to Enter Showroom** | `1,672 ms` | **`467 ms`** | **`3.58x` faster (`-72.1%`)** |
| **Cold Desktop — End DPR at `#the-end`** | `0.82` (dropped quality) | **`1.00` (native sharpness preserved)** | **Eliminated forced DPR drop** |
| **Warm Reload — Warm Usable Exterior** | `7,906 ms` | **`4,681 ms`** | **`1.69x` faster (`-40.8%`)** |
| **Warm Reload — Warm TBT** | `5,656 ms` | **`2,326 ms`** | **`2.43x` lower (`-58.9%`)** |
| **Mobile Throttled (`Fast 4G + 4x CPU`) — FCP / LCP** | `1,820 ms` / `1,820 ms` | **`1,116 ms` / `1,116 ms`** | **`1.63x` faster (`-38.7%`)** |
| **Mobile Throttled — First 3D Frame** | `10,248 ms` | **`8,241 ms`** | **`-2,007 ms` (`-19.6%`)** |
| **Mobile Throttled — Usable Exterior** | `15,730 ms` | **`9,908 ms`** | **`1.59x` faster (`-37.0%`)** |
| **Mobile Throttled — Initial JS Heap / Engine Avg** | `6.95 ms` (`2,003` tris — empty stage) | `21.00 ms` (`balanced`, `dpr: 1`, queue active) | Smooth bounded mobile rendering |

---

## 2. Full-HD Per-Section Telemetry (`1920x1080`, `npm run qa` After)

| Section (`1920x1080`) | Quality Tier | DPR | Engine Avg (`ms`) | p95 (`ms`) | Draw Calls | Triangles | Visible Panes |
|---|---|---:|---:|---:|---:|---:|---|
| **Exterior Hero (`#showroom`)** | `high` | `1.0` | `19.62 ms` | `28.2 ms` | `546` | `431,807` | `["showroom"]` |
| **Exhibition Hall (`#showroom`)** | `high` | `1.0` | `20.37 ms` | `35.1 ms` | `466` | `491,133` | `["showroom"]` |
| **`0 to 100` (`#race`)** | `high` | `1.0` | `14.76 ms` | `20.9 ms` | `420` | `784,452` | `["race"]` |
| **`Wind tunnel` (`#wind-tunnel`)** | `high` | `1.0` | `16.55 ms` | `21.1 ms` | `71` | `604,896` | `["wind-tunnel"]` |
| **`The end` (`#the-end`)** | `high` | `1.0` | `14.44 ms` | `20.8 ms` | `102` | `107,025` | `["the-end"]` |
