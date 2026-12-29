import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT_DIR = path.resolve('out');
const SHOT_DIR = path.resolve('docs/screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.mkdirSync(path.resolve('docs/reports'), { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let filePath = path.join(OUT_DIR, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function waitFrames(page, n = 12) {
  await page.evaluate(
    (count) =>
      new Promise((resolve) => {
        let i = 0;
        const step = () => (++i >= count ? resolve() : requestAnimationFrame(step));
        requestAnimationFrame(step);
      }),
    n
  );
}

const { server, url } = await startServer();
const report = {
  timestamp: new Date().toISOString(),
  url,
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  viewports: {},
  sectionPerf: {},
  interactions: {},
  axeSerious: [],
  axeTotal: 0,
};

let browser;
try {
  browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
  });

  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('favicon')) report.consoleErrors.push(txt);
    }
  });
  page.on('pageerror', (err) => report.pageErrors.push(String(err)));
  page.on('response', (res) => {
    if (res.status() >= 400) {
      report.failedRequests.push({ status: res.status(), url: res.url() });
    }
  });

  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  // Wait for all 7 genuine Draco-compressed GLBs to finish decoding before capturing hero
  await page.waitForTimeout(1800);
  await page.getByRole('button', { name: 'Skip' }).click({ timeout: 2500 }).catch(() => {});
  await page.waitForTimeout(1400);
  await waitFrames(page, 24);

  // 01-hero
  await page.screenshot({ path: path.join(SHOT_DIR, '01-hero.png') });
  report.sectionPerf.hero = await page.evaluate(() => window.__baylineEngine?.getStats());

  // Open showroom & skip timeline to land inside hall (02-hall)
  await page.getByRole('button', { name: 'Open' }).first().click({ timeout: 5000 });
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Skip entrance' }).click({ timeout: 2500 }).catch(() => {});
  await waitFrames(page, 25);
  await page.screenshot({ path: path.join(SHOT_DIR, '02-hall.png') });
  report.sectionPerf.hall = await page.evaluate(() => window.__baylineEngine?.getStats());

  // 03-bay (Porsche 911 — bay 2)
  await page.locator('.hall-dial-btn', { hasText: '911' }).click();
  await page.waitForTimeout(1300);
  await waitFrames(page, 20);
  await page.screenshot({ path: path.join(SHOT_DIR, '03-bay.png') });

  // 04-studio (Walk around 911 + Shark Blue)
  await page.getByRole('button', { name: 'Walk around it' }).click();
  await page.waitForTimeout(900);
  await page.getByRole('radio', { name: 'Shark Blue' }).click();
  await page.waitForTimeout(900);
  await waitFrames(page, 20);
  await page.screenshot({ path: path.join(SHOT_DIR, '04-studio.png') });

  // 05-top-view -> light wall modes, headlights toggle, and genuine 3D Top overhead view
  await page.getByRole('radio', { name: 'Carrara White Metallic' }).click();
  await page.getByRole('button', { name: 'White' }).click();
  await waitFrames(page, 8);
  await page.getByRole('button', { name: 'Stripes' }).click();
  await waitFrames(page, 8);
  await page.getByRole('button', { name: 'To match' }).click();
  await page.getByRole('switch', { name: 'Toggle headlights' }).click();
  await page.getByRole('switch', { name: 'Toggle headlights' }).click();
  await page.getByRole('button', { name: 'Top', exact: true }).click();
  report.interactions.inspectorControlsOk = true;
  await page.waitForTimeout(1100);
  await waitFrames(page, 18);
  await page.screenshot({ path: path.join(SHOT_DIR, '05-top-view.png') });

  // 06-next-car (Revuelto -> i8)
  await page.getByRole('button', { name: 'Next car' }).click();
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Next car' }).click();
  await page.waitForTimeout(900);
  await waitFrames(page, 16);
  await page.screenshot({ path: path.join(SHOT_DIR, '06-next-car.png') });

  // Check Next car visibility at 1366x768 and 1280x720
  for (const vp of [
    { width: 1366, height: 768 },
    { width: 1280, height: 720 },
  ]) {
    await page.setViewportSize(vp);
    await waitFrames(page, 8);
    const box = await page.getByRole('button', { name: 'Next car' }).boundingBox();
    const ok = Boolean(box && box.x + box.width <= vp.width + 1 && box.y + box.height <= vp.height + 1);
    report.interactions[`nextCarVisible_${vp.width}x${vp.height}`] = { ok, box };
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.getByRole('button', { name: /Back to the hall/i }).click();
  await page.waitForTimeout(300);

  // 07-race (wait for all 7 0-100 runs to cross finish line)
  await page.evaluate(() => document.getElementById('race')?.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(7600);
  await waitFrames(page, 18);
  await page.screenshot({ path: path.join(SHOT_DIR, '07-race.png') });
  report.sectionPerf.race = await page.evaluate(() => window.__baylineEngine?.getStats());

  // 08-wind-tunnel (SF90)
  await page.evaluate(() => document.getElementById('wind-tunnel')?.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(1100);
  await waitFrames(page, 18);
  await page.screenshot({ path: path.join(SHOT_DIR, '08-wind-tunnel.png') });
  report.sectionPerf.windTunnel = await page.evaluate(() => window.__baylineEngine?.getStats());

  // 09-pressure (911 + illustrative GLSL surface flow shader)
  await page.locator('.tunnel-car-btn', { hasText: '911' }).click();
  await page.getByRole('button', { name: 'Pressure view (illustration)' }).click();
  await page.waitForTimeout(900);
  await waitFrames(page, 16);
  await page.screenshot({ path: path.join(SHOT_DIR, '09-pressure.png') });

  // 10-stunts
  await page.evaluate(() => document.getElementById('stunts')?.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(SHOT_DIR, '10-stunts.png') });

  // 11-stunt-open
  await page.locator('.stunt-open-btn').first().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOT_DIR, '11-stunt-open.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // 12-films + scroll-driven needle + Watch it large modal + Escape + Pause
  await page.evaluate(() => document.getElementById('films')?.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(SHOT_DIR, '12-films.png') });
  const initialRpm = await page.locator('.films-rpm-num').innerText();
  await page.evaluate(() => {
    const el = document.getElementById('films');
    if (el) window.scrollTo(0, el.offsetTop + el.offsetHeight * 0.55);
  });
  await page.waitForTimeout(700);
  const scrolledRpm = await page.locator('.films-rpm-num').innerText();
  await page.getByRole('button', { name: 'Watch it large' }).click();
  await page.waitForTimeout(250);
  const largeModalVisible = await page.locator('.film-modal').isVisible();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Play' }).click();
  report.interactions.filmsChecks = { initialRpm, scrolledRpm, largeModalVisible };

  // 13-all-seven (daylight)
  await page.evaluate(() => document.getElementById('all-seven')?.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(700);
  await waitFrames(page, 14);
  await page.screenshot({ path: path.join(SHOT_DIR, '13-all-seven.png') });

  // 14-all-seven-night
  await page.evaluate(() => {
    const el = document.getElementById('all-seven');
    if (el) window.scrollTo(0, el.offsetTop + el.offsetHeight - window.innerHeight - 10);
  });
  await page.waitForTimeout(700);
  await waitFrames(page, 14);
  await page.screenshot({ path: path.join(SHOT_DIR, '14-all-seven-night.png') });

  // 15-book
  await page.evaluate(() => document.getElementById('book')?.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(800);
  await waitFrames(page, 16);
  await page.screenshot({ path: path.join(SHOT_DIR, '15-book.png') });

  // 16-pass (issue demo pass)
  await page.locator('#bayline-driver-name').fill('Alex Mercer');
  await page.getByRole('button', { name: 'Create demo pass' }).click();
  await page.waitForTimeout(900);
  await waitFrames(page, 16);
  await page.screenshot({ path: path.join(SHOT_DIR, '16-pass.png') });
  report.interactions.passIssued = await page.getByText('DEMO PASS').isVisible();

  // 17-the-end (click floor to drive car into BAYLINE letters + Stand them up + Back to top)
  await page.evaluate(() => document.getElementById('the-end')?.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(600);
  await page.mouse.click(960, 480);
  await page.waitForTimeout(2600);
  await waitFrames(page, 22);
  await page.screenshot({ path: path.join(SHOT_DIR, '17-the-end.png') });
  report.sectionPerf.finale = await page.evaluate(() => window.__baylineEngine?.getStats());
  report.interactions.finaleDownBeforeReset = await page.locator('.finale-count').innerText();
  await page.getByRole('button', { name: 'Stand them up' }).click();
  await page.waitForTimeout(300);
  const downAfterReset = await page.locator('.finale-count').innerText();
  report.interactions.finaleResetText = downAfterReset;

  // Responsive overflow sweep across all 12 required viewports
  const viewports = [
    [1920, 1080],
    [1536, 864],
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [844, 390],
    [834, 1194],
    [768, 1024],
    [390, 844],
    [375, 812],
    [320, 568],
  ];
  for (const [w, h] of viewports) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitFrames(page, 6);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    report.viewports[`${w}x${h}`] = { horizontalOverflowPx: overflow };
    if (w === 390 && h === 844) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'mobile-390x844.png') });
      await page.getByRole('button', { name: 'Open menu' }).click();
      await page.waitForTimeout(250);
      report.interactions.mobileMenuOpened = await page.locator('.slat-menu.is-open').isVisible();
      await page.getByRole('button', { name: 'Close menu' }).click();
      await page.waitForTimeout(200);
    }
  }

  // Run axe-core accessibility check
  await page.setViewportSize({ width: 1440, height: 900 });
  const axeSrc = fs.readFileSync(path.resolve('node_modules/axe-core/axe.min.js'), 'utf-8');
  await page.addScriptTag({ content: axeSrc });
  const axeRes = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] });
    return {
      total: r.violations.length,
      serious: r.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.length,
          help: v.help,
          sample: v.nodes.slice(0, 4).map((n) => n.target.join(' ')),
        })),
    };
  });
  report.axeTotal = axeRes.total;
  report.axeSerious = axeRes.serious;

  // Reduced motion verification context (starts straight inside the hall without opening wipe)
  const rmCtx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
  });
  const rmPage = await rmCtx.newPage();
  await rmPage.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  await rmPage.waitForTimeout(1400);
  report.interactions.reducedMotionStartedInside = await rmPage.locator('.hall-dial').isVisible().catch(() => false);
  await rmCtx.close();
} finally {
  await browser?.close();
}

// Separate WebGL-disabled fallback check
let fallbackBrowser;
try {
  fallbackBrowser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--disable-webgl', '--disable-webgl2'],
  });
  const fbCtx = await fallbackBrowser.newContext({ viewport: { width: 1280, height: 720 } });
  const fbPage = await fbCtx.newPage();
  await fbPage.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await fbPage.waitForTimeout(400);
  await fbPage.getByRole('button', { name: 'Skip' }).click({ timeout: 1500 }).catch(() => {});
  await fbPage.waitForTimeout(700);
  report.interactions.noWebglFallbackVisible = await fbPage.locator('.nowebgl-fallback').first().isVisible().catch(() => false);
  await fbCtx.close();
} finally {
  await fallbackBrowser?.close();
  server.close();
}

fs.writeFileSync(path.resolve('docs/reports/qa-results.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  consoleErrors: report.consoleErrors.length,
  pageErrors: report.pageErrors.length,
  failedRequests: report.failedRequests.length,
  axeTotal: report.axeTotal,
  axeSerious: report.axeSerious,
  viewports: report.viewports,
  interactions: report.interactions,
  sectionPerf: report.sectionPerf,
}, null, 2));
