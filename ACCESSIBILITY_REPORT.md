# BAYLINE — Accessibility Report (2.0)

**Audit Tool:** `axe-core` (`wcag2a`, `wcag2aa` ruleset) in [tests/qa.mjs](file:///e:/BAYLINE/bayline-showcase/tests/qa.mjs) (`1440x900`, `task-1576`) plus reduced-motion, no-WebGL, and keyboard navigation gates:

- **WCAG 2A / 2AA Violations:** **`0`** (`axeTotal: 0`, `axeSerious: []`, `0` console/page errors).
- **Zero-CLS Deferred Placeholders ([DeferredSection.tsx](file:///e:/BAYLINE/bayline-showcase/src/components/layout/DeferredSection.tsx)):** Below-fold sections retain semantic landmark tags (`<section>` / `<footer>`), matching `id`, `aria-label`, and fixed `minHeight` prior to hydration so screen-reader landmarks and hash navigation work even before lazy JS chunks resolve.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Verified `reducedMotionStartedInside: true` — bypasses opening entrance motion cleanly inside the exhibition hall, disables particle turbulence sweep, and avoids layout transitions.
- **No-WebGL Fallback (`--disable-webgl`):** Verified `noWebglFallbackVisible: true` — displays structured 7-car specification cards and authentic car imagery inside Showroom & Inspector when WebGL is unavailable.
- **Keyboard & Focus Control:** Skip-to-content / navigation controls work cleanly via keyboard; `ArrowLeft`/`ArrowRight` navigate showroom bays; `Escape` dismisses Inspector, Mobile Drawer, Stunt Lightbox, and Film Modal cleanly; Physics Finale accepts `Enter`/`Space`/`ArrowLeft`/`ArrowRight` driving input.
