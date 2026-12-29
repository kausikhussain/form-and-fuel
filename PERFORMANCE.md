# BAYLINE — WebGL Performance Summary

*(Measured on `NVIDIA GeForce GTX 1650` via ANGLE D3D11 in [tests/qa.mjs](tests/qa.mjs) (`task-1255`, `1920×1080`) and [scripts/perf-profile.mjs](scripts/perf-profile.mjs) (`task-1251`, `1440×900`). Full comparison in [PERFORMANCE_BEFORE_AFTER.md](PERFORMANCE_BEFORE_AFTER.md).)*

- **Exterior Hero (`#showroom`):** `20.37 ms` avg @ `1920×1080` (`17.15 ms` / `58.3 FPS` @ `1440×900`), `557` draw calls, `817,161` tris, full native **`1.0` DPR** (`48.91 ms` / `125.7 ms` p95 / `0.82` DPR before).
- **Hall Corridor (`#showroom`):** `19.21 ms` avg @ `1920×1080` (`11.89 ms` / `84.1 FPS` @ `1440×900`), `477` draw calls, `816,281` tris (`37.08 ms` / `83.2 ms` p95 / `1,496,700` tris before).
- **0 to 100 (`#race`):** `12.40 ms` avg (`80.7 FPS` @ `1440×900`) / `15.13 ms` @ `1920×1080`, `420` draw calls, `784,452` tris.
- **Wind Tunnel (`#wind-tunnel`):** `13.74 ms` avg (`72.8 FPS` @ `1440×900`) / `16.09 ms` @ `1920×1080`, `71` draw calls, `604,896` tris.
- **Sideways Stunts & Films (`panesVisible: []`):** `6.94 ms` (`144.1 FPS`) / `6.92 ms` (`144.6 FPS`), `0` frames `> 20 ms`.
- **Physics Finale (`#the-end`):** `11.40 ms` avg (`87.7 FPS` @ `1440×900`) / `15.13 ms` @ `1920×1080`, `102–103` draw calls, `107k` tris.
- **Heap & Network Wins (`1440×900`):** Boot `loadEventEndMs` dropped `4,673 ms -> 333 ms` (`14×` faster), initial HTTP requests dropped `252 -> 169` (`0` eager videos), and end-of-session JS Heap dropped `190.84 MB -> 86.31 MB` (`-54.8%`).
