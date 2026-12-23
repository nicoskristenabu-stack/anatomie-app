// Spočítá, ze které strany je každá kost a sval na modelu nejlíp vidět a kolik cm² je z ní vidět.
// Aplikace podle toho natočí model a nenechá hledat, co je schované uvnitř.
// Použití z kořene repozitáře: node poznavacka-3d/nastroje/pohledy.mjs   (potřebuje Playwright s Chromiem)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const KOREN = fileURLToPath(new URL('../../', import.meta.url)), VYSTUP = path.join(KOREN, 'poznavacka-3d/web/data/pohledy.json');
const TYPY = { '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const STRANKA = '<!DOCTYPE html><script type="importmap">{"imports":{"three":"/poznavacka-3d/web/vendor/three.module.min.js"}}</script><body>';
const server = http.createServer((q, o) => {
  if (q.url === '/') { o.setHeader('content-type', 'text/html'); return o.end(STRANKA); }
  const s = path.join(KOREN, path.normalize(q.url));
  if (!fs.existsSync(s)) { o.statusCode = 404; return o.end(); }
  o.setHeader('content-type', TYPY[path.extname(s)] ?? 'text/plain'); fs.createReadStream(s).pipe(o);
}).listen(0);
const prohlizec = await chromium.launch(), stranka = await prohlizec.newPage();
stranka.on('pageerror', e => { throw e; });
await stranka.goto(`http://localhost:${server.address().port}/`);

const vysledek = await stranka.evaluate(async () => {
  const WEB = '/poznavacka-3d/web/';
  const THREE = await import('three'), { GLTFLoader } = await import(WEB + 'vendor/GLTFLoader.js'), { MeshoptDecoder } = await import(WEB + 'vendor/meshopt_decoder.module.js');
  const json = async u => (await fetch(u)).json();
  const [dily, databaze] = await Promise.all([json(WEB + 'data/dily.json'), json('/databaze/anatomie.json')]);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await (await fetch(WEB + 'model.glb')).arrayBuffer(), '');
  const S = 900, V = 1900, MM = 1e-3; // 1 bod = 1 mm
  const kreslic = new THREE.WebGLRenderer({ antialias: false }), cil = new THREE.WebGLRenderTarget(S, V), body = new Uint8Array(S * V * 4);
  const scena = new THREE.Scene(), kamera = new THREE.OrthographicCamera(-S / 2 * MM, S / 2 * MM, V / 2 * MM, -V / 2 * MM, .1, 6);
  scena.add(gltf.scene); kreslic.setClearColor(0, 1);
  const site = []; gltf.scene.traverse(o => { if (o.isMesh && dily[o.name]) site.push(o); else if (o.isMesh) o.visible = false; });
  site.forEach((s, i) => { const n = i + 1; s.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Vector3((n & 255) / 255, (n >> 8) / 255, 0) } },
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}' }); });

  const rodic = Object.fromEntries(databaze.items.map(i => [i.id, i.parent])), VRSTVY = ['kosti', 'hluboke', 'povrchove'];
  const predci = id => { const v = []; for (; id; id = rodic[id]) v.push(id); return v; };
  const jednaStrana = s => dily[s.name].side !== 'r'; // párové části se měří jen na jedné straně
  const vrstva = {}; for (const s of site) for (const p of predci(dily[s.name].item)) vrstva[p] = Math.max(vrstva[p] ?? 0, VRSTVY.indexOf(dily[s.name].layer));

  const SMERY = []; for (const y of [.12, 1, -1]) for (let a = 0; a < 8; a++) SMERY.push([Math.sin(a * Math.PI / 4), y, Math.cos(a * Math.PI / 4)]);
  const rovne = {}, sikmo = {}; // nejlepší pohled zhruba vodorovně a nejlepší pohled shora nebo zdola
  for (let v = 0; v < 3; v++) for (const smer of SMERY) {
    for (const s of site) s.visible = VRSTVY.indexOf(dily[s.name].layer) <= v;
    kamera.position.set(...smer).setLength(3).add(new THREE.Vector3(0, .87, 0)); kamera.lookAt(0, .87, 0);
    kreslic.setRenderTarget(cil); kreslic.render(scena, kamera); kreslic.readRenderTargetPixels(cil, 0, 0, S, V, body);
    const pocet = {};
    for (let i = 0; i < body.length; i += 4) { const n = body[i] + body[i + 1] * 256; if (n && jednaStrana(site[n - 1])) for (const p of predci(dily[site[n - 1].name].item)) pocet[p] = (pocet[p] ?? 0) + 1; }
    const nej = smer[1] === .12 ? rovne : sikmo;
    for (const [p, n] of Object.entries(pocet)) if (vrstva[p] === v && n > (nej[p]?.n ?? 0)) nej[p] = { n, smer };
  }
  return databaze.items.filter(i => vrstva[i.id] !== undefined).map(i => {
    const r = rovne[i.id] ?? { n: 0, smer: SMERY[0] }, s = sikmo[i.id] ?? { n: 0 }, p = s.n > r.n * 2.5 ? s : r; // šikmo jen když je to o hodně lepší
    return [i.id, { smer: p.smer.map(x => +x.toFixed(2)), plocha: +(p.n / 100).toFixed(1) }];
  });
});
await prohlizec.close(); server.close();
fs.writeFileSync(VYSTUP, `{\n${vysledek.map(([id, p]) => `${JSON.stringify(id)}: ${JSON.stringify(p)}`).join(',\n')}\n}\n`);
console.log(vysledek.length, 'položek');
