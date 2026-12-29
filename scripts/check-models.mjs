/**
 * Validates any GLB files present in public/models/ and writes public/models/installed.json.
 * The runtime car loader reads installed.json so:
 *  - ZERO 404 requests fire for missing GLBs.
 *  - Every car whose verified GLB is placed on disk AUTOMATICALLY loads in full 3D!
 */
import fs from 'node:fs';
import path from 'node:path';

const MODELS_DIR = path.resolve('public/models');
fs.mkdirSync(MODELS_DIR, { recursive: true });

const SLOTS = {
  sf90: 'ferrari-sf90-stradale.glb',
  '911': 'porsche-911-carrera-s-cabriolet-992.glb',
  revuelto: 'lamborghini-revuelto.glb',
  i8: 'bmw-i8-coupe.glb',
  m2: 'bmw-m2-g87.glb',
  gt2: 'maserati-mc20.glb',
  chiron: 'bugatti-chiron-sport.glb',
};

const installed = {};
const report = [];

for (const [id, fname] of Object.entries(SLOTS)) {
  const fullPath = path.join(MODELS_DIR, fname);
  if (!fs.existsSync(fullPath)) {
    report.push({ id, file: fname, status: 'MISSING (photo plinth fallback active)' });
    continue;
  }
  const fd = fs.openSync(fullPath, 'r');
  const header = Buffer.alloc(12);
  fs.readSync(fd, header, 0, 12, 0);
  fs.closeSync(fd);
  const magic = header.toString('ascii', 0, 4);
  const version = header.readUInt32LE(4);
  const bytes = fs.statSync(fullPath).size;
  if (magic !== 'glTF' || version !== 2) {
    report.push({ id, file: fname, status: `INVALID GLB (magic=${magic}, v=${version})` });
    continue;
  }
  installed[id] = {
    full: `/models/${fname}`,
    light: fs.existsSync(path.join(MODELS_DIR, fname.replace('.glb', '-light.glb')))
      ? `/models/${fname.replace('.glb', '-light.glb')}`
      : `/models/${fname}`,
    far: fs.existsSync(path.join(MODELS_DIR, fname.replace('.glb', '-far.glb')))
      ? `/models/${fname.replace('.glb', '-far.glb')}`
      : `/models/${fname}`,
    bytes,
  };
  report.push({
    id,
    file: fname,
    status: `READY (${(bytes / (1024 * 1024)).toFixed(2)} MB)`,
  });
}

const out = {
  checkedAt: new Date().toISOString(),
  installedCount: Object.keys(installed).length,
  installed,
};
fs.writeFileSync(path.join(MODELS_DIR, 'installed.json'), JSON.stringify(out, null, 2));

console.table(report);
console.log(`\nInstalled GLBs: ${out.installedCount} / 7 → public/models/installed.json`);
