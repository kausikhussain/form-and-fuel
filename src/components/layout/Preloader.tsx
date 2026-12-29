'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LOGO_CAR_ROOFLINE_POINTS,
  LOGO_UNDER_LINE_POINTS,
  LOGO_WINDOW_ARC_POINTS,
} from '@/data/logoPoints';
import { getState, setState, subscribeSelector } from '@/state/store';
import './Preloader.css';

function buildWorkerSource(): string {
  const roof = JSON.stringify(LOGO_CAR_ROOFLINE_POINTS);
  const under = JSON.stringify(LOGO_UNDER_LINE_POINTS);
  const win = JSON.stringify(LOGO_WINDOW_ARC_POINTS);

  return `
    const ROOF = ${roof};
    const UNDER = ${under};
    const WIN = ${win};

    let ctx = null;
    let width = 1280;
    let height = 720;
    let dpr = 1;
    let startTime = performance.now();
    let realProgress = 0;
    let shownProgress = 0;
    let parking = false;
    let parkStart = 0;
    let targetRect = { x: 400, y: 20, w: 96, h: 28 };
    let done = false;

    self.onmessage = (e) => {
      const msg = e.data;
      if (msg.type === 'init') {
        width = msg.width;
        height = msg.height;
        dpr = msg.dpr || 1;
        msg.canvas.width = Math.round(width * dpr);
        msg.canvas.height = Math.round(height * dpr);
        ctx = msg.canvas.getContext('2d');
        startTime = performance.now();
        requestAnimationFrame(loop);
      } else if (msg.type === 'resize') {
        width = msg.width;
        height = msg.height;
        dpr = msg.dpr || 1;
        if (ctx) {
          ctx.canvas.width = Math.round(width * dpr);
          ctx.canvas.height = Math.round(height * dpr);
        }
      } else if (msg.type === 'progress') {
        realProgress = Math.max(realProgress, Math.min(1, msg.value));
      } else if (msg.type === 'park') {
        targetRect = msg.rect;
        if (!parking) {
          parking = true;
          parkStart = performance.now();
          realProgress = 1;
        }
      } else if (msg.type === 'stop') {
        done = true;
      }
    };

    function drawPoly(pts, limit, cx, cy, scale, rotX, tiltY) {
      if (pts.length < 2) return;
      const n = pts.length;
      const maxSeg = limit * (n - 1);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        if (i > Math.ceil(maxSeg)) break;
        let x = pts[i][0] - 100;
        let y = pts[i][1] - 28;
        if (i === Math.ceil(maxSeg) && i > 0 && maxSeg < n - 1) {
          const frac = maxSeg - Math.floor(maxSeg);
          const px = pts[i - 1][0] - 100;
          const py = pts[i - 1][1] - 28;
          x = px + (x - px) * frac;
          y = py + (y - py) * frac;
        }
        // Subtle 3D pitch rise into the flat logo
        const sx = cx + x * scale * Math.cos(tiltY);
        const sy = cy + y * scale * Math.cos(rotX) - Math.sin(rotX) * 6 * (1 - Math.abs(x) / 100);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    function loop(now) {
      if (done || !ctx) return;
      const t = (now - startTime) / 1000;

      // Creep slightly while waiting for new assets, never stalling visually
      const target = Math.min(1, Math.max(realProgress, parking ? 1 : Math.min(0.92, shownProgress + 0.0025)));
      shownProgress += (target - shownProgress) * 0.14;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Center logo position
      const baseScale = Math.min(1.5, Math.max(0.95, width / 950));
      let cx = width * 0.5;
      let cy = height * 0.5;
      let sc = baseScale;

      let lineDraw = Math.min(1, t / 0.65);
      let rotX = t < 0.7 ? (1 - t / 0.7) * 0.9 : 0;
      let tiltY = t < 0.55 ? (1 - t / 0.55) * 0.55 : 0;

      if (parking) {
        const pt = Math.min(1, (now - parkStart) / 560);
        // Spring overshoot ease
        const s = 1 - Math.pow(1 - pt, 3);
        const overshoot = pt < 1 ? Math.sin(pt * Math.PI) * 0.045 : 0;
        const tx = targetRect.x + targetRect.w * 0.5;
        const ty = targetRect.y + targetRect.h * 0.5;
        const ts = targetRect.w / 200;
        cx = cx + (tx - cx) * (s + overshoot * 0.35);
        cy = cy + (ty - cy) * (s - overshoot * 0.18);
        sc = baseScale + (ts - baseScale) * s;
        lineDraw = 1;
        rotX = 0;
        tiltY = 0;
        if (pt >= 1) {
          self.postMessage({ type: 'parked' });
          done = true;
        }
      }

      ctx.strokeStyle = '#f3f5f7';
      ctx.lineWidth = Math.max(1.8, 2.8 * (sc / baseScale));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      drawPoly(ROOF, lineDraw, cx, cy, sc, rotX, tiltY);
      if (t > 0.25) {
        drawPoly(WIN, Math.min(1, (t - 0.25) / 0.45), cx, cy, sc, rotX, tiltY);
      }
      if (t > 0.18) {
        drawPoly(UNDER, Math.min(1, (t - 0.18) / 0.5), cx, cy, sc, rotX, tiltY);
      }

      // Draw BAYLINE lettering filling left-to-right with real loading progress
      if (t > 0.42) {
        const alpha = Math.min(1, (t - 0.42) / 0.28);
        ctx.save();
        ctx.translate(cx, cy + 21 * sc);
        ctx.transform(1, 0, -0.19, 1, 0, 0);
        ctx.font = '800 ' + (19.5 * sc) + 'px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = 'rgba(243,245,247,' + (0.18 * alpha) + ')';
        ctx.fillText('BAYLINE', 0, 0);

        const fillW = 110 * sc * shownProgress;
        ctx.beginPath();
        ctx.rect(-55 * sc, -24 * sc, fillW, 32 * sc);
        ctx.clip();
        ctx.fillStyle = 'rgba(243,245,247,' + alpha + ')';
        ctx.fillText('BAYLINE', 0, 0);
        ctx.restore();
      }

      ctx.restore();
      requestAnimationFrame(loop);
    }
  `;
}

export function Preloader() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [folding, setFolding] = useState(false);
  const [pct, setPct] = useState(0);
  const [reduced, setReduced] = useState(false);
  const dismissedRef = useRef(false);

  const finishNow = (isReduced: boolean) => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    const logoEl = document.getElementById('bayline-header-logo');
    if (isReduced || !workerRef.current || !logoEl) {
      setFolding(true);
      setState({ preloaderDone: true });
      setTimeout(() => setHidden(true), isReduced ? 220 : 620);
      return;
    }
    const rect = logoEl.getBoundingClientRect();
    workerRef.current.postMessage({
      type: 'park',
      rect: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
    });
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReduced(prefersReduced);
    setState({ reducedMotion: prefersReduced });

    if (prefersReduced) {
      const t = setTimeout(() => finishNow(true), 220);
      return () => clearTimeout(t);
    }

    const canvas = canvasRef.current;
    let usingWorker = false;
    if (canvas && typeof canvas.transferControlToOffscreen === 'function' && typeof Worker !== 'undefined') {
      try {
        const offscreen = canvas.transferControlToOffscreen();
        const blob = new Blob([buildWorkerSource()], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        const worker = new Worker(url);
        workerRef.current = worker;
        worker.onmessage = (e) => {
          if (e.data?.type === 'parked') {
            setFolding(true);
            setState({ preloaderDone: true });
            setTimeout(() => setHidden(true), 640);
          }
        };
        worker.postMessage(
          { type: 'init', canvas: offscreen, width: window.innerWidth, height: window.innerHeight, dpr: Math.min(window.devicePixelRatio || 1, 2) },
          [offscreen]
        );
        usingWorker = true;
      } catch {
        usingWorker = false;
      }
    }

    const onResize = () => {
      workerRef.current?.postMessage({
        type: 'resize',
        width: window.innerWidth,
        height: window.innerHeight,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      });
    };
    window.addEventListener('resize', onResize);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finishNow(false);
    };
    window.addEventListener('keydown', onKey);

    const unsub = subscribeSelector(
      (s) => Math.round(s.loadProgress * 100),
      (nextPct) => {
        setPct(nextPct);
        workerRef.current?.postMessage({ type: 'progress', value: nextPct / 100 });
      }
    );

    // Stage 1: Dismiss Preloader quickly once light preview models or first interactive frame are ready
    const minLogoMs = Date.now();
    const autoCheck = setInterval(() => {
      const s = getState();
      if (s.loadProgress >= 1 && Date.now() - minLogoMs >= 500) {
        clearInterval(autoCheck);
        finishNow(!usingWorker);
      }
    }, 90);
    const maxTimer = setTimeout(() => {
      clearInterval(autoCheck);
      finishNow(!usingWorker);
    }, 850);

    return () => {
      clearInterval(autoCheck);
      clearTimeout(maxTimer);
      unsub();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      workerRef.current?.postMessage({ type: 'stop' });
      workerRef.current?.terminate();
      workerRef.current = null;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (hidden) return null;

  return (
    <div
      className={`preloader ${folding ? (reduced ? 'is-reduced-out' : 'is-folding') : ''}`}
      role="status"
      aria-label="Loading BAYLINE showroom"
    >
      <canvas ref={canvasRef} className="preloader-canvas" />
      <span className="preloader-status tabular">Loading {pct}%</span>
      <button
        type="button"
        className="preloader-skip"
        onClick={() => finishNow(reduced)}
      >
        Skip
      </button>
    </div>
  );
}
