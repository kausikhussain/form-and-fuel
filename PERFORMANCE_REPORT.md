# BAYLINE — Performance Report

**Hardware Measured:** `NVIDIA GeForce GTX 1650` (ANGLE D3D11 in headless Edge), production static export (`out/`), native `1.0` DPR maintained cleanly at full sharpness across all scenes (`QualityTier: "high"`).  
**Telemetry Sources:**
- `1920×1080` QA Run (`task-1255`): [docs/reports/qa-results.json](docs/reports/qa-results.json)
- `1440×900` Section Profiler (`task-1251`): [docs/reports/perf-after.json](docs/reports/perf-after.json)
- Before/After Analysis: [PERFORMANCE_BEFORE_AFTER.md](PERFORMANCE_BEFORE_AFTER.md)

| Scene | Resolution / Run | DPR | Avg Frame (ms) | p95 Frame (ms) | Draw Calls | Triangles |
|---|---|---:|---:|---:|---:|---:|
| Exterior Hero (`#showroom`) | `1920×1080` (`qa-results.json`) | `1.0` | **`20.37 ms`** (`48.91` before) | **`27.9 ms`** (`125.7` before) | **`557`** (`837` before) | **`817,161`** (`1,847,086` before) |
| Hall Corridor (`#showroom`) | `1920×1080` (`qa-results.json`) | `1.0` | **`19.21 ms`** (`37.08` before) | **`27.9 ms`** (`83.2` before) | **`477`** (`655` before) | **`816,281`** (`1,496,700` before) |
| `0 to 100` (`#race`) | `1440×900` / `1920×1080` | `1.0` | `12.40 ms` / `15.13 ms` | `21.0 ms` | `420` | **`784,452`** (`1,219,704` before) |
| `Wind tunnel` (`#wind-tunnel`) | `1440×900` / `1920×1080` | `1.0` | `13.74 ms` / `16.09 ms` | `20.7` / `27.5 ms` | `71` | `604,896` |
| `Stunts` & `Films` (HTML) | `1440×900` | `1.0` | **`6.94 ms`** / **`6.92 ms`** | `7.1` / `7.2 ms` | Skipped (`panesVisible: []`) | `0` rendered |
| `All seven` (`#all-seven`) | `1440×900` | `1.0` | `14.05 ms` | `21.0 ms` | `257` | `407,547` |
| `Book a drive` (`#book`) | `1440×900` | `1.0` | `11.22 ms` | `14.4 ms` | `68` | `437,104` |
| `The end` (`#the-end`) | `1440×900` / `1920×1080` | `1.0` | `11.40 ms` / `15.13 ms` | `20.8` / `21.0 ms` | `103` / `102` | `106,942` / `107,037` |
