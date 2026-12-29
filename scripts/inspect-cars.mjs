import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const SELECTED = [
  'ferrari_sf90_stradale.glb',
  '2019_porsche_911_carrera_s_cabriolet_992.glb',
  'lamborghini_revuelto.glb',
  'bmw_i8_improved.glb',
  '2023_vorsteiner_bmw_g87_m2_project.glb',
  '2021_maserati_mc20.glb',
  '2020_bugatti_chiron_sport.glb',
];

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

for (const file of SELECTED) {
  const doc = await io.read(path.join('Cars', file));
  const root = doc.getRoot();
  const matStats = new Map();

  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    for (const prim of mesh.listPrimitives()) {
      const mat = prim.getMaterial();
      const name = mat ? mat.getName() || '(unnamed)' : '(none)';
      const idx = prim.getIndices();
      const pos = prim.getAttribute('POSITION');
      const tris = idx ? idx.getCount() / 3 : pos ? pos.getCount() / 3 : 0;
      const entry = matStats.get(name) || {
        name,
        prims: 0,
        tris: 0,
        color: mat ? mat.getBaseColorFactor().map((n) => Number(n.toFixed(3))) : null,
        hasTex: Boolean(mat && mat.getBaseColorTexture()),
        texSize: mat?.getBaseColorTexture()?.getSize?.() || null,
        metal: mat ? Number(mat.getMetallicFactor().toFixed(2)) : null,
        rough: mat ? Number(mat.getRoughnessFactor().toFixed(2)) : null,
        alpha: mat ? mat.getAlphaMode() : null,
        emissive: mat ? mat.getEmissiveFactor().map((n) => Number(n.toFixed(2))) : null,
        sampleMeshes: [],
      };
      entry.prims += 1;
      entry.tris += Math.round(tris);
      if (entry.sampleMeshes.length < 3) entry.sampleMeshes.push(node.getName() || mesh.getName() || '?');
      matStats.set(name, entry);
    }
  }

  console.log('\n================================================');
  console.log('MODEL:', file, '| nodes:', root.listNodes().length);
  const sorted = [...matStats.values()].sort((a, b) => b.tris - a.tris);
  for (const m of sorted) {
    console.log(
      `  [${String(m.tris).padStart(7)} tris | ${String(m.prims).padStart(3)}p] ${m.name.padEnd(44)} col=${JSON.stringify(m.color)} M=${m.metal} R=${m.rough} A=${m.alpha} E=${JSON.stringify(m.emissive)} tex=${m.hasTex ? JSON.stringify(m.texSize) : 'no'} nodes=${m.sampleMeshes.join(',')}`
    );
  }
}
