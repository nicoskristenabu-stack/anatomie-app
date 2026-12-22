// Sestaví web/model.glb a web/data/dily.json: Écorché + chybějící části z BodyParts3D 4.0, zmenšeno pro telefon.
// Použití: node model.mjs <ecorche.glb> <složka human-atlas/public/models> <výstupní složka web>
import fs from 'node:fs'; import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { slovnik } from './nazvy.mjs';
const [, , ECO, ATL, OUT] = process.argv;
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const { S, I } = slovnik();
const src = await io.read(ECO);
const kusy = []; // {klic, strana, vrstva, pos(Float32 m), nor, col, idx, zdroj, fma}
const NEPAROVE = new Set(['m_orbicularis_oris']); // v modelu rozpůlené, ale je to jeden sval
const klic = n => n.replace(/ \(2\)$/, '').replace(/\b(left|right)\b/i, '*');
const VRSTVA = { skeleton: 'kosti', 'deep muscles': 'hluboke', 'superficial muscles': 'povrchove' };
for (const n of src.getRoot().listNodes()) {
  const m = n.getMesh(); if (!m) continue; const e = n.getExtras(), k = klic(e.name);
  if (!S.has(k)) { console.log('vynechávám', e.name); continue; }
  const p = m.listPrimitives()[0], P = p.getAttribute('POSITION').getArray(), N = p.getAttribute('NORMAL').getArray(), C = p.getAttribute('COLOR_0').getArray();
  const nv = P.length / 3, col = new Uint8Array(nv * 4), nor = Float32Array.from(N, v => v / 127);
  const cs = C.length / nv; for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) col[i * 4 + j] = C[i * cs + j]; col[i * 4 + 3] = 255; }
  kusy.push({ k, strana: { left: 'l', right: 'r', midline: '' }[e.side], vrstva: VRSTVA[e.layer], pos: Float32Array.from(P, v => v * 1e-4), nor, col, idx: Uint32Array.from(p.getIndices().getArray()), zdroj: e.source, fma: e.fma || null });
}
// střední barva svalů a kostí z modelu, pro doplněné části
const stred = v => { const s = [[], [], []]; for (const q of kusy) if (q.vrstva === v && q.zdroj === 'BodyParts3D') for (let i = 0; i < q.col.length; i += 4 * 40) for (let j = 0; j < 3; j++) s[j].push(q.col[i + j]); return s.map(a => a.sort((x, y) => x - y)[a.length >> 1]); };
const BARVA = { kosti: stred('kosti'), hluboke: stred('hluboke'), povrchove: stred('povrchove') }; console.log('barvy', BARVA);
// doplňky z BodyParts3D 4.0: [klíč, soubory, vrstva, zrcadlit na pravou stranu]
const DOPL = [
  ['Hyoid bone', ['FJ2772'], 'kosti', 0], ['Thyroid cartilage', ['FJ2808'], 'kosti', 0], ['Cricoid cartilage', ['FJ2440'], 'kosti', 0],
  ['* triquetral', ['Left triquetral'], 'kosti', 1], ['Intervertebral disk of twelfth thoracic vertebra', ['Intervertebral disk'], 'kosti', 0],
  ['* digastric venter anterior', ['FJ1555'], 'povrchove', 1], ['* digastric venter posterior', ['FJ1560', 'FJ1578'], 'povrchove', 1],
  ['* stylohyoid', ['FJ1576'], 'povrchove', 1], ['* mylohyoid', ['FJ1562'], 'povrchove', 1], ['* geniohyoid', ['FJ1559'], 'hluboke', 1],
  ['* longus capitis', ['FJ1561'], 'hluboke', 1], ['* longus colli obliqua inferior', ['FJ1557'], 'hluboke', 1], ['* longus colli obliqua superior', ['FJ1600'], 'hluboke', 1], ['* longus colli recta', ['FJ1601'], 'hluboke', 1],
  ['* rectus capitis anterior', ['FJ1566'], 'hluboke', 1], ['* rectus capitis lateralis', ['FJ1569'], 'hluboke', 1],
  ['* levatores costarum breves', ['FJ1462M'], 'hluboke', 1], ['* levatores costarum longi', ['FJ1463M'], 'hluboke', 1],
  ['* internal intercostal', ['FJ1455M'], 'hluboke', 1], ['* innermost intercostal', ['FJ1454M'], 'hluboke', 1], ['* transversus thoracis', ['FJ1461M'], 'hluboke', 1],
  ['Diaphragm', ['FJ3131'], 'hluboke', 0], ['* pubococcygeus', ['FJ1457M'], 'hluboke', 1], ['* iliococcygeus', ['FJ1453M'], 'hluboke', 1], ['* puborectalis', ['FJ1458M'], 'hluboke', 1], ['* coccygeus', ['FJ1449M'], 'hluboke', 1],
  ['* quadratus plantae', ['FJ1412M'], 'hluboke', 1],
];
const at = JSON.parse(fs.readFileSync(path.join(ATL, 'atlas.json'))), bin = at.chunks.map(c => fs.readFileSync(path.join(ATL, path.basename(c.url)))), DZ = 0.0207;
const cti = f => { const p = at.parts.find(q => q.id === f || q.name === f); if (!p) throw Error('není ' + f); const b = bin[p.chunk], o = b.byteOffset;
  const ab = b.buffer.slice(o, o + b.length); return { P: new Float32Array(ab, p.positions, p.vertexCount * 3), N: new Int16Array(ab, p.normals, p.vertexCount * 3), X: new Uint32Array(ab, p.indices, p.indexCount), p }; };
for (const [k, ff, vrstva, zrc] of DOPL) {
  const pos = [], nor = [], idx = []; let fma;
  for (const f of ff) { const { P, N, X, p } = cti(f), z = pos.length / 3; fma = p.conceptId; for (let i = 0; i < P.length; i += 3) { pos.push(P[i], P[i + 1], P[i + 2] + DZ); nor.push(N[i] / 32767, N[i + 1] / 32767, N[i + 2] / 32767); } for (const x of X) idx.push(x + z); }
  const col = new Uint8Array(pos.length / 3 * 4); const chr = /cartilage|disk/.test(k); for (let i = 0; i < col.length; i += 4) col.set(chr ? [...kusy.find(q => /costal cartilage/.test(q.k)).col.slice(0, 3), 255] : [...BARVA[vrstva], 255], i);
  const z = { k, vrstva, zdroj: 'BodyParts3D', fma, strana: zrc ? 'l' : '', pos: Float32Array.from(pos), nor: Float32Array.from(nor), col, idx: Uint32Array.from(idx) };
  kusy.push(z);
  if (zrc) kusy.push({ ...z, strana: 'r', fma: null, pos: z.pos.map((v, i) => i % 3 ? v : -v), nor: z.nor.map((v, i) => i % 3 ? v : -v), idx: z.idx.map((v, i) => z.idx[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]) });
}
// hlubší břišní svaly v předloze vpředu místy prorážely pochvu zevního šikmého svalu: přední část posuneme o pár milimetrů dozadu
const DOZADU = { '* rectus abdominis': .003, '* internal oblique': .005, '* transversus abdominis': .006 };
for (const q of kusy) if (DOZADU[q.k]) for (let i = 2; i < q.pos.length; i += 3) q.pos[i] -= DOZADU[q.k] * Math.min(1, Math.max(0, (q.pos[i] - .04) / .05));
// vazivo (bílá čára, kyčloholenní pruh...) má v předloze barvu svalu, dáme mu barvu šlachy
for (const q of kusy) if (I.get(S.get(q.k).item).type === 'connective') for (let i = 0; i < q.col.length; i += 4) if (q.col[i] > 2 * q.col[i + 2]) q.col.set([118, 107, 90], i);
{ let n0 = 0, otoc = 0; for (const q of kusy) { // normály proti ploše trojúhelníku dělají na povrchu tmavé tečky
  const g = new Float32Array(q.pos.length), P = q.pos, X = q.idx;
  for (let t = 0; t < X.length; t += 3) { const [a, b, c] = [X[t] * 3, X[t + 1] * 3, X[t + 2] * 3], u = [0, 1, 2].map(j => P[b + j] - P[a + j]), v = [0, 1, 2].map(j => P[c + j] - P[a + j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const o of [a, b, c]) for (let j = 0; j < 3; j++) g[o + j] += n[j]; }
  for (let i = 0; i < P.length; i += 3) { const L = Math.hypot(g[i], g[i + 1], g[i + 2]), N = Math.hypot(q.nor[i], q.nor[i + 1], q.nor[i + 2]); const d = q.nor[i] * g[i] + q.nor[i + 1] * g[i + 1] + q.nor[i + 2] * g[i + 2]; if (N < .5) n0++; if (L && (N < .5 || d < 0)) { otoc++; for (let j = 0; j < 3; j++) q.nor[i + j] = g[i + j] / L; } }
} console.log('normály: nulové', n0, 'opravené', otoc); }
// ---- zmenšení a zápis ----
const doc = new Document(); doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
doc.getRoot().getAsset().copyright = 'CC BY-SA 4.0. Ecorche (github.com/Charleeh/ecorche); BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0; Z-Anatomy, Gauthier Kervyn, CC BY-SA 4.0. Upraveno: vyber, doplneni, zjednoduseni, prejmenovani.';
const buf = doc.createBuffer(), scene = doc.createScene('Anatomie'), koren = doc.createNode('Anatomie').setScale([1e-4, 1e-4, 1e-4]); scene.addChild(koren);
const mat = doc.createMaterial('Povrch').setRoughnessFactor(.75).setMetallicFactor(0);
const dily = {}, jmena = new Set(); let t0 = 0, t1 = 0;
const casti = new Map();
for (const q of kusy) {
  const z = S.get(q.k), cast = z.latin ? z.latin.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') : '';
  let dil = z.item + (cast ? '__' + cast : ''); // femur, m_biceps_brachii__caput_longum
  let uzel = dil + (q.strana ? '__' + q.strana : ''); while (jmena.has(uzel)) uzel += '_b'; jmena.add(uzel);
  const presne = /rectus abdominis|external oblique/.test(q.k); // leží těsně na sobě, zjednodušením by se prorážely
  const tri = q.idx.length / 3, max = presne ? 1e9 : q.vrstva === 'kosti' ? 6000 : 7000; t0 += tri;
  const cil = presne ? tri : Math.min(max, Math.max(q.vrstva === 'kosti' ? 420 : 300, tri * (q.vrstva === 'kosti' ? .62 : .5)));
  // normály a barvy hlídáme také, jinak se na plochých svalech rozpije přechod do šlachy
  const at6 = new Float32Array(q.pos.length / 3 * 6); for (let i = 0; i < at6.length / 6; i++) for (let j = 0; j < 3; j++) { at6[i * 6 + j] = q.nor[i * 3 + j]; at6[i * 6 + 3 + j] = q.col[i * 4 + j] / 255; }
  const [idx] = tri > cil ? MeshoptSimplifier.simplifyWithAttributes(q.idx, q.pos, 3, at6, 6, [.25, .25, .25, .6, .6, .6], null, Math.floor(cil) * 3, q.vrstva === 'kosti' ? .0006 : .0008, ['ErrorAbsolute']) : [q.idx]; t1 += idx.length / 3;
  const idx2 = idx.slice(), [remap, nv] = MeshoptEncoder.reorderMesh(idx2, true, true); // přemapuje idx2 na místě
  const P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 4);
  for (let o = 0; o < remap.length; o++) { const n = remap[o]; if (n === 0xffffffff) continue; let L = Math.hypot(q.nor[o * 3], q.nor[o * 3 + 1], q.nor[o * 3 + 2]) || 1; for (let j = 0; j < 3; j++) { P[n * 3 + j] = Math.round(q.pos[o * 3 + j] * 1e4); N[n * 3 + j] = Math.round(q.nor[o * 3 + j] / L * 127); } C.set(q.col.subarray(o * 4, o * 4 + 4), n * 4); }
  const A = (t, a, nz) => doc.createAccessor().setType(t).setArray(a).setNormalized(nz).setBuffer(buf);
  const prim = doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', A('VEC3', P, false)).setAttribute('NORMAL', A('VEC3', N, true)).setAttribute('COLOR_0', A('VEC4', C, true)).setIndices(A('SCALAR', nv < 65535 ? Uint16Array.from(idx2) : idx2, false));
  koren.addChild(doc.createNode(uzel).setMesh(doc.createMesh(uzel).addPrimitive(prim)));
  const typ = I.get(z.item).type;
  dily[uzel] = { item: z.item, layer: q.vrstva, side: NEPAROVE.has(z.item) ? null : q.strana || null, ...(z.latin ? { partLatin: z.latin, partCzech: z.czech || null } : {}), source: q.zdroj, ...(q.fma ? { fma: q.fma } : {}) };
}
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
await io.write(path.join(OUT, 'model.glb'), doc);
const jeden = o => '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n';
fs.writeFileSync(path.join(OUT, 'data', 'dily.json'), jeden(dily));
fs.writeFileSync(path.join(OUT, 'data', 'nazvy-zaklad.json'), '{"items":[\n' + [...I.values()].filter(i => Object.values(dily).some(d => d.item === i.id)).map(i => JSON.stringify(i)).join(',\n') + '\n]}\n');
console.log({ uzlu: jmena.size, polozek: I.size, trojuhelniku: [t0, t1], MB: fs.statSync(path.join(OUT, 'model.glb')).size / 1e6 });
