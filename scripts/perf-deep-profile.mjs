import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT_DIR = path.resolve('out');
const OUT_FILE = path.resolve(process.argv[2] || 'docs/reports/deep-before.json');
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let fp = path.join(OUT_DIR, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
      if (!fs.existsSync(fp)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fp).toLowerCase();
      const cacheControl =
        urlPath.startsWith('/_next/static/') ||
        urlPath.startsWith('/models/') ||
        urlPath.startsWith('/images/') ||
        urlPath.startsWith('/videos/')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=0, must-revalidate';
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': cacheControl,
      });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

function attachObserversScript() {
  return () => {
    window.__lt = [];
    window.__lcp = 0;
    window.__cls = 0;
    if (window.PerformanceObserver) {
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            window.__lt.push({ start: Math.round(e.startTime), duration: Math.round(e.duration) });
          }
        }).observe({ entryTypes: ['longtask'] });
      } catch {}
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            window.__lcp = Math.max(window.__lcp, Math.round(e.startTime));
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      } catch {}
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (!e.hadRecentInput) window.__cls += e.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      } catch {}
    }
  };
}

async function sampleFrames(page, durationMs = 1400) {
  return page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const times = [];
        let last = performance.now();
        const start = last;
        const step = (now) => {
          times.push(now - last);
          last = now;
          if (now - start >= ms) {
            const sorted = [...times].sort((a, b) => a - b);
            const avg = times.reduce((a, b) => a + b, 0) / Math.max(1, times.length);
            const p95 = sorted[Math.floor(sorted.length * 0.95)] || avg;
            const max = sorted[sorted.length - 1] || avg;
            resolve({
              frames: times.length,
              avgMs: Number(avg.toFixed(2)),
              fps: Number((1000 / Math.max(1, avg)).toFixed(1)),
              p95Ms: Number(p95.toFixed(2)),
              maxMs: Number(max.toFixed(2)),
              longFramesOver20ms: times.filter((t) => t > 20).length,
              engineStats: window.__baylineEngine?.getStats?.() || {},
            });
          } else {
            requestAnimationFrame(step);
          }
        };
        requestAnimationFrame(step);
      }),
    durationMs
  );
}

async function runColdAndWarm(browser, url) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript(attachObserversScript());

  const reqs = [];
  const errs = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  page.on('response', async (res) => {
    const u = res.url();
    const pName = new URL(u).pathname;
    const ext = path.extname(pName).toLowerCase();
    const cl = Number(res.headers()['content-length'] || 0);
    reqs.push({ path: pName, ext, status: res.status(), bytes: cl, fromCache: false });
  });

  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForFunction(() => Boolean(window.__baylineEngine), { timeout: 20000 });
  const timeToFirst3DFrameMs = Date.now() - t0;

  await page.waitForFunction(
    () => document.querySelector('.preloader')?.classList.contains('is-folding') || !document.querySelector('.preloader'),
    { timeout: 25000 }
  );
  const timeToUsableExteriorMs = Date.now() - t0;

  // Wait up to 8s or until all 7 Showroom hero cars are rendered cleanly
  await page.waitForFunction(
    () => (window.__baylineEngine?.getStats?.()?.triangles || 0) > 100000,
    { timeout: 8000 }
  ).catch(() => {});
  await page.waitForTimeout(400);

  const heroPerf = await page.evaluate(async () => {
    await document.fonts.ready;
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByType('paint').find((x) => x.name === 'first-contentful-paint')?.startTime || 0;
    const resources = performance.getEntriesByType('resource').map((r) => ({
      name: new URL(r.name).pathname,
      ext: r.name.split('.').pop()?.split('?')[0]?.toLowerCase() || '',
      startMs: Math.round(r.startTime),
      durMs: Math.round(r.duration),
      transferBytes: r.transferSize || 0,
      encodedBytes: r.encodedBodySize || 0,
    }));
    const tbt = (window.__lt || []).reduce((s, x) => s + Math.max(0, x.duration - 50), 0);
    return {
      ttfbMs: Math.round((nav?.responseStart || 0) - (nav?.requestStart || 0)),
      domInteractiveMs: Math.round(nav?.domInteractive || 0),
      loadEventEndMs: Math.round(nav?.loadEventEnd || 0),
      fcpMs: Math.round(fcp),
      lcpMs: window.__lcp || 0,
      cls: Number((window.__cls || 0).toFixed(4)),
      tbtMs: tbt,
      longTasksCount: (window.__lt || []).length,
      longTasksTotalMs: (window.__lt || []).reduce((s, x) => s + x.duration, 0),
      jsHeapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
      glbs: resources.filter((r) => r.ext === 'glb'),
      jsBytes: resources.filter((r) => r.ext === 'js').reduce((s, r) => s + (r.encodedBytes || r.transferBytes), 0),
      cssBytes: resources.filter((r) => r.ext === 'css').reduce((s, r) => s + (r.encodedBytes || r.transferBytes), 0),
      fontReqs: resources.filter((r) => r.ext === 'woff2').length,
      imgReqs: resources.filter((r) => ['jpg', 'png', 'webp'].includes(r.ext)).length,
      videoReqs: resources.filter((r) => r.ext === 'mp4').length,
      totalResources: resources.length,
    };
  });

  const heroFrames = await sampleFrames(page, 1400);

  // Measure entering showroom + inspecting first vehicle
  const tOpenStart = Date.now();
  await page.getByRole('button', { name: 'Open' }).first().click({ timeout: 10000 });
  await page.getByRole('button', { name: 'Skip entrance' }).click({ timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => Boolean(document.querySelector('.hall-dial')), { timeout: 8000 });
  const timeToEnterShowroomMs = Date.now() - tOpenStart;

  const tInspectStart = Date.now();
  await page.locator('.hall-dial-btn', { hasText: '911' }).click();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: 'Walk around it' }).click();
  await page.waitForFunction(() => Boolean(document.querySelector('.inspector-panel')), { timeout: 5000 });
  const timeToInspectFirstCarMs = Date.now() - tInspectStart;

  // Memory & stability test: repeated paint switches + Next car cycling across all 7 cars
  const memBeforeCycling = await page.evaluate(() =>
    performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null
  );
  for (let i = 0; i < 7; i++) {
    await page.getByRole('button', { name: 'Next car' }).click();
    await page.waitForTimeout(220);
  }
  await page.getByRole('button', { name: /Back to the hall/i }).click();
  const memAfterCycling = await page.evaluate(() =>
    performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null
  );

  // Prepare & visit remaining sections (race -> wind tunnel -> stunts -> films -> all seven -> book -> finale)
  const tRestStart = Date.now();
  for (const id of ['race', 'wind-tunnel', 'stunts', 'films', 'all-seven', 'book', 'the-end']) {
    await page.evaluate((sid) => document.getElementById(sid)?.scrollIntoView({ behavior: 'instant' }), id);
    await page.waitForTimeout(450);
  }
  const timeToPrepareRemainingMs = Date.now() - tRestStart;
  const endStats = await page.evaluate(() => ({
    jsHeapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
    longTasksCount: (window.__lt || []).length,
    longTasksTotalMs: (window.__lt || []).reduce((s, x) => s + x.duration, 0),
    stats: window.__baylineEngine?.getStats?.() || {},
  }));

  // Warm cache reload in the SAME BrowserContext (tests HTTP disk/memory cache hit rate!)
  await page.evaluate(() => window.scrollTo(0, 0));
  const tWarm0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__baylineEngine), { timeout: 15000 });
  const warmFirst3DMs = Date.now() - tWarm0;
  await page.waitForFunction(
    () => document.querySelector('.preloader')?.classList.contains('is-folding') || !document.querySelector('.preloader'),
    { timeout: 20000 }
  );
  const warmUsableExteriorMs = Date.now() - tWarm0;
  const warmPerf = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByType('paint').find((x) => x.name === 'first-contentful-paint')?.startTime || 0;
    const tbt = (window.__lt || []).reduce((s, x) => s + Math.max(0, x.duration - 50), 0);
    return {
      fcpMs: Math.round(fcp),
      lcpMs: window.__lcp || 0,
      tbtMs: tbt,
      domInteractiveMs: Math.round(nav?.domInteractive || 0),
      loadEventEndMs: Math.round(nav?.loadEventEnd || 0),
    };
  });

  await ctx.close();
  return {
    cold: {
      consoleErrors: errs.length,
      consoleErrorMessages: errs,
      timeToFirst3DFrameMs,
      timeToUsableExteriorMs,
      timeToEnterShowroomMs,
      timeToInspectFirstCarMs,
      timeToPrepareRemainingMs,
      ...heroPerf,
      heroFrames,
      cyclingHeapBeforeMB: memBeforeCycling,
      cyclingHeapAfterMB: memAfterCycling,
      endStats,
    },
    warm: {
      warmFirst3DMs,
      warmUsableExteriorMs,
      ...warmPerf,
    },
  };
}

async function runMobileThrottled(browser, url) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8, // 1.6 Mbps Fast 4G
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(attachObserversScript());

  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => Boolean(window.__baylineEngine), { timeout: 30000 });
  const first3DMs = Date.now() - t0;
  await page.waitForFunction(
    () => document.querySelector('.preloader')?.classList.contains('is-folding') || !document.querySelector('.preloader'),
    { timeout: 35000 }
  ).catch(() => {});
  const usableMs = Date.now() - t0;
  await page.waitForTimeout(500);
  const metrics = await page.evaluate(() => {
    const fcp = performance.getEntriesByType('paint').find((x) => x.name === 'first-contentful-paint')?.startTime || 0;
    const tbt = (window.__lt || []).reduce((s, x) => s + Math.max(0, x.duration - 50), 0);
    return {
      fcpMs: Math.round(fcp),
      lcpMs: window.__lcp || 0,
      tbtMs: tbt,
      stats: window.__baylineEngine?.getStats?.() || {},
    };
  });
  await ctx.close();
  return { viewport: '390x844 (Fast 4G + 4x CPU)', first3DMs, usableMs, ...metrics };
}

const { server, url } = await startServer();
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  const desktop = await runColdAndWarm(browser, url);
  const mobileThrottled = await runMobileThrottled(browser, url);
  const bundleStats = (() => {
    let js = 0;
    let css = 0;
    const chunks = [];
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith('.js')) {
          const kb = fs.statSync(p).size / 1024;
          js += kb;
          if (kb > 20) chunks.push({ file: e.name, kb: Number(kb.toFixed(1)) });
        } else if (e.name.endsWith('.css')) {
          css += fs.statSync(p).size / 1024;
        }
      }
    };
    walk(path.join(OUT_DIR, '_next', 'static'));
    chunks.sort((a, b) => b.kb - a.kb);
    return { totalJsKB: Number(js.toFixed(1)), totalCssKB: Number(css.toFixed(1)), topChunks: chunks };
  })();

  const result = {
    measuredAt: new Date().toISOString(),
    environment: 'Headless Edge (Chromium ANGLE D3D11) serving static out/',
    bundleStats,
    desktop,
    mobileThrottled,
  };
  fs.writeFileSync(OUT_FILE, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
  server.close();
}
