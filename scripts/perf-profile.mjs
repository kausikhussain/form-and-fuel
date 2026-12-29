import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT_DIR = path.resolve('out');
const REPORT_PATH = path.resolve('docs/reports/perf-before.json');
fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });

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
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function sampleFrames(page, durationMs = 1500) {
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
            const over20 = times.filter((t) => t > 20).length;
            const stats = window.__baylineEngine?.getStats?.() || {};
            resolve({
              frames: times.length,
              avgMs: Number(avg.toFixed(2)),
              fps: Number((1000 / Math.max(1, avg)).toFixed(1)),
              p95Ms: Number(p95.toFixed(2)),
              maxMs: Number(max.toFixed(2)),
              longFramesOver20ms: over20,
              engineStats: stats,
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

const outArg = process.argv[2] || 'docs/reports/perf-before.json';
const { server, url } = await startServer();
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const requests = [];
const consoleErrors = [];

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});
page.on('response', (res) => {
  const u = res.url();
  const ext = path.extname(u.split('?')[0]).toLowerCase();
  const lenHeader = Number(res.headers()['content-length'] || 0);
  requests.push({ path: new URL(u).pathname, ext, status: res.status(), bytes: lenHeader });
});

await page.addInitScript(() => {
  window.__longTasks = [];
  if (window.PerformanceObserver) {
    try {
      const obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          window.__longTasks.push({ name: e.name, start: Math.round(e.startTime), duration: Math.round(e.duration) });
        }
      });
      obs.observe({ entryTypes: ['longtask'] });
    } catch {}
  }
});

const t0 = Date.now();
await page.goto(url, { waitUntil: 'load', timeout: 45000 });
await page.waitForFunction(() => Boolean(window.__baylineEngine));

// Measure initial readiness (before clicking Skip)
await page.waitForFunction(
  () => document.querySelector('.preloader')?.classList.contains('is-folding') || !document.querySelector('.preloader'),
  { timeout: 15000 }
).catch(() => {});
const timeToShowroomInteractiveMs = Date.now() - t0;

const initialNav = await page.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const paints = performance.getEntriesByType('paint');
  const fcp = paints.find((p) => p.name === 'first-contentful-paint')?.startTime || 0;
  return {
    domInteractiveMs: Math.round(nav?.domInteractive || 0),
    loadEventEndMs: Math.round(nav?.loadEventEnd || 0),
    fcpMs: Math.round(fcp),
    longTasksCount: window.__longTasks?.length || 0,
    longTasksTotalMs: (window.__longTasks || []).reduce((s, x) => s + x.duration, 0),
    jsHeapUsedMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
  };
});

await page.waitForTimeout(400);
const initialReqCount = requests.length;
const initialGlbReqs = requests.filter((r) => r.ext === '.glb').length;
const initialImgReqs = requests.filter((r) => ['.jpg', '.png', '.webp'].includes(r.ext)).length;
const initialVideoReqs = requests.filter((r) => r.ext === '.mp4').length;

// 1. Exterior Hero
const hero = await sampleFrames(page, 1600);

// 2. Open showroom + Hall
await page.getByRole('button', { name: 'Open' }).first().click({ timeout: 5000 });
await page.waitForTimeout(450);
const openingAnim = await sampleFrames(page, 1600);
await page.getByRole('button', { name: 'Skip entrance' }).click({ timeout: 3000 }).catch(() => {});
await page.waitForTimeout(600);
const hall = await sampleFrames(page, 1600);

// 3. Bay + Inspector + Paint switch
await page.locator('.hall-dial-btn', { hasText: '911' }).click();
await page.waitForTimeout(700);
await page.getByRole('button', { name: 'Walk around it' }).click();
await page.waitForTimeout(600);
await page.getByRole('radio', { name: 'Shark Blue' }).click();
const inspectorPaint = await sampleFrames(page, 1500);
await page.getByRole('button', { name: /Back to the hall/i }).click();
await page.waitForTimeout(300);

// 4. 0 to 100
await page.evaluate(() => document.getElementById('race')?.scrollIntoView({ behavior: 'instant' }));
await page.waitForTimeout(2400);
const race = await sampleFrames(page, 1600);

// 5. Wind Tunnel
await page.evaluate(() => document.getElementById('wind-tunnel')?.scrollIntoView({ behavior: 'instant' }));
await page.waitForTimeout(800);
const windTunnel = await sampleFrames(page, 1600);

// 6. Sideways
await page.evaluate(() => document.getElementById('stunts')?.scrollIntoView({ behavior: 'instant' }));
await page.waitForTimeout(600);
const stunts = await sampleFrames(page, 1500);

// 7. Films
await page.evaluate(() => document.getElementById('films')?.scrollIntoView({ behavior: 'instant' }));
await page.waitForTimeout(600);
const films = await sampleFrames(page, 1500);

// 8. All Seven
await page.evaluate(() => document.getElementById('all-seven')?.scrollIntoView({ behavior: 'instant' }));
await page.waitForTimeout(700);
const allSeven = await sampleFrames(page, 1500);

// 9. Take One Out
await page.evaluate(() => document.getElementById('book')?.scrollIntoView({ behavior: 'instant' }));
await page.waitForTimeout(700);
const book = await sampleFrames(page, 1500);

// 10. Finale
await page.evaluate(() => document.getElementById('the-end')?.scrollIntoView({ behavior: 'instant' }));
await page.waitForTimeout(600);
await page.mouse.click(720, 420);
const finale = await sampleFrames(page, 1800);

const finalMem = await page.evaluate(() => ({
  jsHeapUsedMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
  longTasksCount: window.__longTasks?.length || 0,
  longTasksTotalMs: (window.__longTasks || []).reduce((s, x) => s + x.duration, 0),
}));

const out = {
  measuredAt: new Date().toISOString(),
  viewport: '1440x900',
  consoleErrors: consoleErrors.length,
  consoleErrorMessages: consoleErrors,
  timeToShowroomInteractiveMs,
  initialNav,
  initialRequests: {
    totalAtHero: initialReqCount,
    glbs: initialGlbReqs,
    images: initialImgReqs,
    videos: initialVideoReqs,
  },
  totalRequestsEnd: requests.length,
  finalMem,
  sections: {
    hero,
    openingAnim,
    hall,
    inspectorPaint,
    race,
    windTunnel,
    stunts,
    films,
    allSeven,
    book,
    finale,
  },
};

fs.writeFileSync(path.resolve(outArg), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));

await browser.close();
server.close();
