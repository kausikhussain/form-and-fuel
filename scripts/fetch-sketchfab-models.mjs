/**
 * Official Sketchfab Data API v3 downloader for BAYLINE's 5 verified CC BY 4.0 models.
 * Requires your personal Sketchfab API token in SKETCHFAB_TOKEN (never hardcoded, never bypassed).
 *
 * Usage (PowerShell):
 *   $env:SKETCHFAB_TOKEN="your_token_here"
 *   npm run models:fetch
 *
 * Paid exact matches (Porsche 911 Turbo S Cabriolet 992 & Maserati GT2 Stradale)
 * must be purchased directly and placed manually into source-models/ before running Blender prep.
 */
import fs from 'node:fs';
import path from 'node:path';

const TOKEN = process.env.SKETCHFAB_TOKEN || process.env.SKETCHFAB_API_TOKEN;
if (!TOKEN) {
  console.error(
    'BLOCKED: SKETCHFAB_TOKEN is not set.\n' +
      'Create a free token at https://sketchfab.com/settings/password and run:\n' +
      '  $env:SKETCHFAB_TOKEN="YOUR_TOKEN"; npm run models:fetch'
  );
  process.exit(1);
}

const VERIFIED_CC_BY = [
  { id: 'sf90', file: 'ferrari-sf90-stradale.glb', uid: 'ba49d8e0f52b4f5e8876b2981ced439c', author: 'WA7KVI' },
  { id: 'revuelto', file: 'lamborghini-revuelto.glb', uid: '099b60042519463ead19ce054d479724', author: 'AnatolianStudios' },
  { id: 'i8', file: 'bmw-i8-coupe.glb', uid: 'c884666736f049c296044992107e12a7', author: 'salza' },
  { id: 'm2', file: 'bmw-m2-f87.glb', uid: '394feedd0a0742c595917c7b0f6edcad', author: 'manuelcontento' },
  { id: 'chiron', file: 'bugatti-chiron.glb', uid: '25f6430079194e1cb0d845a5f7972128', author: 'geovanyalexander' },
];

const SRC_DIR = path.resolve('source-models');
const OUT_DIR = path.resolve('public/models');
fs.mkdirSync(SRC_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const item of VERIFIED_CC_BY) {
  console.log(`\n→ Requesting download metadata: ${item.id} (${item.author}, ${item.uid})`);
  const res = await fetch(`https://api.sketchfab.com/v3/models/${item.uid}/download`, {
    headers: { Authorization: `Token ${TOKEN}` },
  });
  if (!res.ok) {
    console.error(`  FAIL HTTP ${res.status}: ${await res.text()}`);
    continue;
  }
  const data = await res.json();
  const glbUrl = data.glb?.url;
  const gltfUrl = data.gltf?.url;
  if (glbUrl) {
    const dest = path.join(OUT_DIR, item.file);
    console.log(`  Downloading GLB → ${dest}`);
    const bin = await fetch(glbUrl);
    if (!bin.ok) throw new Error(`GLB download failed: ${bin.status}`);
    const buf = Buffer.from(await bin.arrayBuffer());
    fs.writeFileSync(dest, buf);
    console.log(`  OK: ${(buf.length / (1024 * 1024)).toFixed(2)} MB`);
  } else if (gltfUrl) {
    const dest = path.join(SRC_DIR, `${item.id}-gltf.zip`);
    console.log(`  Downloading glTF ZIP → ${dest} (extract and process via Blender)`);
    const bin = await fetch(gltfUrl);
    if (!bin.ok) throw new Error(`glTF download failed: ${bin.status}`);
    const buf = Buffer.from(await bin.arrayBuffer());
    fs.writeFileSync(dest, buf);
    console.log(`  OK: ${(buf.length / (1024 * 1024)).toFixed(2)} MB`);
  } else {
    console.warn(`  No GLB/glTF link returned for ${item.id}. Check available formats.`);
  }
}

console.log('\nDone. Next step: run Blender prep (scripts/blender-prepare-cars.py) then npm run models:check');
