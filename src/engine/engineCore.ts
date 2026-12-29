import * as THREE from 'three';
import { createStudioEnvMap } from '@/engine/materialSystem';
import { getAssetQueueMetrics } from '@/engine/assetQueue';
import { detectInitialQualityTier, getActiveQualityPreset, setQualityTier } from '@/engine/quality';
import { getState, setState, type QualityTier } from '@/state/store';

/**
 * BAYLINE Single-Canvas Shared WebGL Engine.
 * Implements pseudocode #1 (one canvas, many rooms with viewport/scissor),
 * #2 (incremental background build queue + 2x2 prewarm corner),
 * and #3 (adaptive sharpness stepping down to 82% on late frames and restoring if unhelpful).
 */

export interface ScenePaneHandle {
  id: string;
  priority: number; // lower = builds earlier
  element: HTMLElement | null;
  trackElement?: HTMLElement | null;
  isBuilt: boolean;
  isVisible: boolean;
  progress: number; // 0..1 through scroll track
  build: (ctx: EngineContext) => void;
  update: (dt: number, progress: number, rect: DOMRect, ctx: EngineContext) => void;
  render: (renderer: THREE.WebGLRenderer, width: number, height: number) => void;
  setVisible?: (visible: boolean) => void;
  dispose: () => void;
  /** Optional scene to prewarm into 2x2 corner right after building */
  getPrewarmTarget?: () => { scene: THREE.Scene; camera: THREE.Camera } | null;
  /** Optional extra hook to capture a frame cleanly (e.g. Booking pass snapshot) */
  wantsFrameEvenIfIdle?: boolean;
}

export interface EngineContext {
  renderer: THREE.WebGLRenderer;
  envMap: THREE.Texture;
  isTouch: boolean;
  reducedMotion: boolean;
}

class BaylineEngine {
  private renderer: THREE.WebGLRenderer | null = null;
  private envMap: THREE.Texture | null = null;
  private panes = new Map<string, ScenePaneHandle>();
  private rafId: number | null = null;
  private lastTime = 0;
  private isTouch = false;
  private reducedMotion = false;
  private fullDpr = 1;
  private currentDprScale = 1.0;

  // Adaptive pixel ratio state (pseudocode #3)
  private lateCounter = 0;
  private smoothCounter = 0;
  private lastBuildMs = 0;
  private testingDownscale = false;
  private testFrames: number[] = [];
  private baselineFrameMs = 16.7;
  private failedDownscaleAttempts = 0;
  private lastAvgMs = 16.7;
  private viewportW = 1920;
  private viewportH = 1080;

  // Telemetry exposed on window for QA measurement
  private frameTimes: number[] = [];

  public init(canvas: HTMLCanvasElement, reducedMotion: boolean): boolean {
    if (this.renderer) return true;
    this.reducedMotion = reducedMotion;
    this.isTouch = window.matchMedia('(pointer: coarse)').matches;
    const initTier = detectInitialQualityTier();
    setQualityTier(initTier);
    const preset = getActiveQualityPreset();
    this.fullDpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !this.isTouch,
        powerPreference: 'high-performance',
        alpha: false,
        stencil: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      setState({ webglAvailable: false });
      return false;
    }

    this.renderer.setClearColor('#05070a', 1);
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = preset.shadowMapEnabled;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.autoClear = false;
    this.renderer.setScissorTest(true);

    this.envMap = createStudioEnvMap(this.renderer);
    this.resize();
    window.addEventListener('resize', this.resize);
    this.lastTime = performance.now();
    this.startLoop();

    // Expose live metrics for QA script
    (window as unknown as Record<string, unknown>).__baylineEngine = {
      getStats: () => {
        const sorted = [...this.frameTimes].sort((a, b) => a - b);
        const avg = sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0;
        const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0;
        return {
          quality: getState().qualityTier,
          dpr: this.fullDpr * this.currentDprScale,
          avgMs: Number(avg.toFixed(2)),
          p95Ms: Number(p95.toFixed(2)),
          drawCalls: this.renderer?.info.render.calls ?? 0,
          triangles: this.renderer?.info.render.triangles ?? 0,
          panesBuilt: [...this.panes.values()].filter((p) => p.isBuilt).map((p) => p.id),
          panesVisible: [...this.panes.values()].filter((p) => p.isVisible).map((p) => p.id),
          assetQueue: getAssetQueueMetrics(),
        };
      },
      resetStats: () => {
        this.frameTimes = [];
      },
      setQualityTier: (tier: QualityTier) => this.setQualityTier(tier),
    };

    return true;
  }

  public setQualityTier(tier: QualityTier): void {
    setQualityTier(tier);
    const preset = getActiveQualityPreset();
    this.fullDpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);
    this.currentDprScale = 1.0;
    if (this.renderer) {
      this.renderer.shadowMap.enabled = preset.shadowMapEnabled;
      this.renderer.shadowMap.needsUpdate = true;
      this.resize();
    }
  }

  public getContext(): EngineContext | null {
    if (!this.renderer || !this.envMap) return null;
    return {
      renderer: this.renderer,
      envMap: this.envMap,
      isTouch: this.isTouch,
      reducedMotion: this.reducedMotion,
    };
  }

  public registerPane(pane: ScenePaneHandle): void {
    this.panes.set(pane.id, pane);
  }

  public unregisterPane(id: string): void {
    const p = this.panes.get(id);
    if (p) {
      p.dispose();
      this.panes.delete(id);
    }
  }

  public getPane(id: string): ScenePaneHandle | undefined {
    return this.panes.get(id);
  }

  private resize = (): void => {
    if (!this.renderer) return;
    this.viewportW = window.innerWidth;
    this.viewportH = window.innerHeight;
    this.renderer.setPixelRatio(this.fullDpr * this.currentDprScale);
    this.renderer.setSize(this.viewportW, this.viewportH, false);
  };

  private startLoop(): void {
    if (this.rafId !== null) return;
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = (now - this.lastTime) / 1000;
      const frameMs = now - this.lastTime;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.recordAndAdaptQuality(frameMs);
      this.renderFrame(dt);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private recordAndAdaptQuality(frameMs: number): void {
    // Exclude loading/shader-compile outlier stalls or immediate post-build cooldown so sharp rendering persists
    const inBuildCooldown = performance.now() - this.lastBuildMs < 1800;
    if (frameMs > 0 && frameMs < 85) {
      this.frameTimes.push(frameMs);
      if (this.frameTimes.length > 240) this.frameTimes.shift();
      this.lastAvgMs = this.lastAvgMs * 0.9 + frameMs * 0.1;
    }

    if (
      this.failedDownscaleAttempts >= 3 ||
      this.isTouch ||
      getState().loadedCarsCount < 7 ||
      frameMs > 85 ||
      inBuildCooldown
    ) {
      return;
    }

    if (this.testingDownscale) {
      this.testFrames.push(frameMs);
      if (this.testFrames.length >= 24) {
        const avg = this.testFrames.reduce((a, b) => a + b, 0) / this.testFrames.length;
        this.testingDownscale = false;
        this.testFrames = [];
        // Restore full sharpness if pixel count wasn't the bottleneck
        if (avg > this.baselineFrameMs * 0.9) {
          this.currentDprScale = 1.0;
          this.failedDownscaleAttempts += 1;
          this.resize();
        }
      }
      return;
    }

    if (this.currentDprScale < 1.0) {
      if (frameMs < 18) {
        this.smoothCounter += 1;
        if (this.smoothCounter >= 90) {
          this.smoothCounter = 0;
          this.currentDprScale = 1.0;
          this.resize();
        }
      } else {
        this.smoothCounter = 0;
      }
    }

    if (frameMs > 28) {
      this.lateCounter += 2;
    } else if (frameMs < 19) {
      this.lateCounter = Math.max(0, this.lateCounter - 2);
    }

    if (this.lateCounter > 65 && this.currentDprScale > 0.85) {
      this.lateCounter = 0;
      this.smoothCounter = 0;
      this.baselineFrameMs = this.lastAvgMs;
      this.currentDprScale = 0.82;
      this.testingDownscale = true;
      this.testFrames = [];
      this.resize();
    }
  }

  private buildNextQueuedPane(ctx: EngineContext, nearIds: Set<string>): void {
    // Priority 1 (Boot & Exterior Hero): build only Showroom while closed at top of page
    // so distant scenes (Race, Wind Tunnel) never compete with initial Hero interaction.
    const { preloaderDone, showroomOpened } = getState();
    const scrolledDown = typeof window !== 'undefined' && window.scrollY > 100;
    const allowBackground = preloaderDone && (showroomOpened || scrolledDown);
    const unbuilt = [...this.panes.values()].filter(
      (p) => !p.isBuilt && (p.id === 'showroom' || (allowBackground && nearIds.has(p.id)))
    );
    if (unbuilt.length === 0) return;

    unbuilt.sort((a, b) => a.priority - b.priority);

    const target = unbuilt[0];
    this.lastBuildMs = performance.now();
    this.lateCounter = 0;
    target.build(ctx);
    target.isBuilt = true;

    // Prewarm into a 2x2 pixel corner to prevent first-view shader stutter
    const pre = target.getPrewarmTarget?.();
    if (pre) {
      const r = ctx.renderer as THREE.WebGLRenderer & {
        compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown>;
      };
      if (typeof r.compileAsync === 'function') {
        void r.compileAsync(pre.scene, pre.camera).catch(() => {});
      } else {
        r.setScissorTest(true);
        r.setViewport(0, 0, 2, 2);
        r.setScissor(0, 0, 2, 2);
        r.render(pre.scene, pre.camera);
      }
    }
  }

  private lastAnyVisible = true;

  private renderFrame(dt: number): void {
    const renderer = this.renderer;
    const ctx = this.getContext();
    if (!renderer || !ctx) return;

    const vw = this.viewportW;
    const vh = this.viewportH;

    // Step 1: Single batched layout read across all registered panes
    const measurements: { pane: ScenePaneHandle; rect: DOMRect; visible: boolean; near: boolean; progress: number }[] = [];
    const nearIds = new Set<string>();
    let anyVisible = false;

    for (const pane of this.panes.values()) {
      if (!pane.element) {
        measurements.push({ pane, rect: new DOMRect(), visible: false, near: false, progress: 0 });
        continue;
      }
      const rect = pane.element.getBoundingClientRect();
      const visible = rect.bottom > 1 && rect.top < vh - 1 && rect.width > 1 && rect.height > 1;
      const near = rect.bottom > -vh * 0.7 && rect.top < vh * 1.6;
      if (near) nearIds.add(pane.id);
      if (visible && pane.isBuilt) anyVisible = true;

      let progress = 0;
      const track = pane.trackElement ?? pane.element;
      const tRect = track === pane.element ? rect : track.getBoundingClientRect();
      const scrollable = Math.max(1, tRect.height - vh);
      progress = Math.max(0, Math.min(1, -tRect.top / scrollable));

      measurements.push({ pane, rect, visible, near, progress });
    }

    // Step 2: Incrementally build at most one unbuilt room per frame while browsing
    this.buildNextQueuedPane(ctx, nearIds);

    // Step 3: Skip full-viewport clear & GPU passes when scrolled entirely over non-3D HTML sections
    if (!anyVisible) {
      for (const m of measurements) {
        if (m.pane.isVisible) {
          m.pane.isVisible = false;
          m.pane.setVisible?.(false);
        }
      }
      if (this.lastAnyVisible) {
        this.lastAnyVisible = false;
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, vw, vh);
        renderer.setClearColor('#05070a', 1);
        renderer.clear(true, true, false);
      }
      return;
    }
    this.lastAnyVisible = true;

    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, vw, vh);
    renderer.setClearColor('#05070a', 1);
    renderer.clear(true, true, false);
    renderer.setScissorTest(true);

    // Step 4: Render only visible built panes into their exact screen box
    for (const m of measurements) {
      const { pane, rect, visible, progress } = m;
      const wasVisible = pane.isVisible;
      if (pane.isVisible !== visible) {
        pane.isVisible = visible;
        pane.setVisible?.(visible);
      }
      pane.progress = progress;
      if (!visible || !pane.isBuilt) continue;

      const x = Math.max(0, Math.floor(rect.left));
      const w = Math.min(vw - x, Math.ceil(rect.right) - x);
      const yTop = Math.max(0, Math.floor(rect.top));
      const yBottom = Math.min(vh, Math.ceil(rect.bottom));
      const h = yBottom - yTop;
      if (w <= 0 || h <= 0) continue;

      const glBottom = vh - yBottom;
      if (!wasVisible) {
        renderer.shadowMap.needsUpdate = true;
        this.lateCounter = 0;
      }
      pane.update(dt, progress, rect, ctx);

      renderer.setViewport(rect.left, vh - rect.bottom, rect.width, rect.height);
      renderer.setScissor(x, glBottom, w, h);
      renderer.clearDepth();
      pane.render(renderer, rect.width, rect.height);
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.resize);
    for (const p of this.panes.values()) {
      p.dispose();
    }
    this.panes.clear();
    this.envMap?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }
}

export const baylineEngine = new BaylineEngine();
