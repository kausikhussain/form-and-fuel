import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';

const OUT_DIR = path.resolve('out');
const PREVIEW_DIR = path.resolve('public/images/previews');
fs.mkdirSync(PREVIEW_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
};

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

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  // Desktop 1440x900 GLB-rendered Exterior WebGL backdrop (exact camera & 7 cars, UI hidden)
  for (const [vw, vh, fname, q] of [
    [1440, 900, 'hero-showroom-preview.webp', 82],
    [390, 844, 'hero-showroom-mobile.webp', 80],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await page.waitForFunction(
      () => (window.__baylineEngine?.getStats?.()?.triangles || 0) > 750000,
      { timeout: 25000 }
    );
    await page.waitForTimeout(450);
    await page.addStyleTag({
      content: `
        .preloader, .bayline-header-wrap, .hero-overlay { visibility: hidden !important; opacity: 0 !important; }
      `,
    });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const pngBuf = await page.screenshot({ type: 'png' });
    const outPath = path.join(PREVIEW_DIR, fname);
    await sharp(pngBuf).webp({ quality: q, effort: 5 }).toFile(outPath);
    const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
    console.log(`[OK] Rendered genuine WebGL 7-car preview ${fname}: ${kb} KB (${vw}x${vh})`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
