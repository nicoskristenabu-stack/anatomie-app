// 3D poznávačka kostí a svalů.
// První klik přiblíží, druhý klik na totéž ukáže název a poznámky.
// V otázkách aplikace: kviz({ typ: 'poznej' | 'najdi', id, pri }) a potom vyhodnot(správně, zvolené id); volne() vrátí běžné prohlížení.
// Data: data/dily.json (uzel modelu -> položka), data/pohledy.json (odkud je položka vidět), data/nazvy-zaklad.json (názvy) a databáze projektu,
// kterou předá aplikace volbou databaze, jinak její výběr data/anatomie.json. Databáze má přednost.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';
import { vyberPole } from './vyber.js';
import { autoriModelu } from './licence.js';

const VRSTVY = [['kosti', 'Kosti'], ['hluboke', 'Hluboké svaly'], ['povrchove', 'Povrchové svaly']];
const TYP = { bone: 'Kost', muscle: 'Sval', cartilage: 'Chrupavka', tooth: 'Zub', connective: 'Vazivo' };
const SAMOSTATNE = new Set(['disci_intervertebrales']); // díly jedné položky, které se vybírají po jednom
const bez = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const el = (tag, props = {}, ...deti) => { const e = Object.assign(document.createElement(tag), props); e.append(...deti.filter(d => d != null)); return e; };

async function nactiJson(url, nutne) {
  try { const r = await fetch(url); if (!r.ok) throw Error(r.status); return await r.json(); }
  catch (e) { if (nutne) throw e; return null; }
}
async function nactiModel(url, hlas) {
  let r = await fetch(url).catch(() => null);
  if ((!r?.ok || /html/.test(r.headers.get('content-type'))) && url.endsWith('.glb')) r = await fetch(url = url.replace(/\.glb$/, '.json')); // server .glb neposílá, zkusí se model zabalený v JSON
  if (!r?.ok) throw Error('model ' + r?.status);
  if (!r.body) return r.arrayBuffer();
  const c = r.body.getReader(), kusy = []; let n = 0;
  for (;;) { const { done, value } = await c.read(); if (done) break; kusy.push(value); n += value.length; hlas(n); }
  const b = new Blob(kusy); if (!url.endsWith('.json')) return b.arrayBuffer();
  const t = atob(JSON.parse(await b.text()).glb), o = new Uint8Array(t.length); for (let i = 0; i < o.length; i++) o[i] = t.charCodeAt(i);
  return o.buffer;
}

export async function spustPoznavacku(koren, { zaklad = './', model = 'model.glb', velikostModelu = 5.25e6, databaze: celaDatabaze = null, mluvci = null } = {}) {
  koren.classList.add('pz');
  // ---------- rozhraní ----------
  const platno = el('canvas', { tabIndex: 0 }); platno.setAttribute('aria-label', '3D model kostry a svalů. Tažením otáčíš, klikem vybíráš.');
  const pole = el('input', { id: 'pz-hledani', type: 'search', placeholder: 'Najít kost nebo sval', autocomplete: 'off' }); pole.setAttribute('aria-label', 'Najít kost nebo sval');
  const vysledky = el('ul', { hidden: true });
  const napoveda = el('p', { className: 'pz-napoveda' }); napoveda.setAttribute('role', 'status');
  const bZpet = el('button', { type: 'button', textContent: 'Celé tělo' }), bSkryt = el('button', { type: 'button', textContent: 'Skrýt' });
  const bVratit = el('button', { type: 'button' }), bOtocit = el('button', { type: 'button', textContent: 'Zezadu' }), bModel = el('button', { type: 'button', textContent: 'O modelu' });
  const bVrstvy = VRSTVY.map(([id, t]) => { const b = el('button', { type: 'button', textContent: t }); b.dataset.vrstva = id; b.setAttribute('aria-pressed', 'true'); return b; });
  const karta = el('section', { className: 'pz-karta', hidden: true }); karta.setAttribute('aria-live', 'polite');
  const pruh = el('progress', { max: 1, value: 0 }), stav = el('p', { textContent: 'Načítám 3D model…' }); stav.style.margin = 0;
  const nacitani = el('div', { className: 'pz-nacitani' }, stav, pruh);
  const oModelu = el('dialog', {},
    el('h2', { textContent: 'O modelu' }),
    ...autoriModelu(),
    el('p', { textContent: 'Model ukazuje jedno dospělé mužské tělo a slouží jen k výuce. Chybí v něm kostrč, sluchové kůstky a několik drobných svalů.' }),
    el('form', { method: 'dialog' }, el('button', { textContent: 'Zavřít' })));
  bSkryt.title = 'Skrýt vybranou část, aby bylo vidět pod ni';
  const rec = el('div', { className: 'pz-rec' }, mluvci && el('img', { src: mluvci, alt: '' }), napoveda); // kdo nápovědu říká, třeba avatar aplikace
  const dole = el('div', { className: 'pz-dole' }, rec, el('div', { className: 'pz-rada' }, bZpet, bSkryt, bVratit, bOtocit, bModel), el('div', { className: 'pz-rada' }, ...bVrstvy));
  const hlava = el('header', { className: 'pz-hlava' }, el('h1', { textContent: 'Kosti a svaly' }), el('div', { className: 'pz-hledat' }, pole, vysledky));
  koren.replaceChildren(platno, hlava,
    dole, karta, nacitani, oModelu);

  // ---------- scéna ----------
  let kreslic;
  try { kreslic = new THREE.WebGLRenderer({ canvas: platno, antialias: true, powerPreference: 'high-performance' }); }
  catch { stav.textContent = 'Tento prohlížeč nebo zařízení neumí zobrazit 3D (WebGL). Zkus jiný prohlížeč.'; pruh.hidden = true; return null; }
  kreslic.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); kreslic.autoClear = false;
  const scena = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(30, 1, .02, 20);
  const svetlo = new THREE.DirectionalLight(0xfff4e6, 3.1), protisvetlo = new THREE.DirectionalLight(0x9fe0e0, 1.1);
  svetlo.position.set(-.5, .8, 1); protisvetlo.position.set(.9, .3, -.8); kamera.add(svetlo, svetlo.target, protisvetlo, protisvetlo.target);
  svetlo.target.position.set(0, 0, -1); protisvetlo.target.position.set(0, 0, -1);
  const obloha = new THREE.HemisphereLight(0xe9f5f2, 0x3a5a58, 1.7); for (const s of [svetlo, protisvetlo, obloha]) s.layers.enableAll();
  scena.add(kamera, obloha);
  const podstava = new THREE.Mesh(new THREE.CircleGeometry(.42, 64), new THREE.MeshBasicMaterial()); podstava.rotation.x = -Math.PI / 2; podstava.position.y = -.004; scena.add(podstava);
  const ovl = new OrbitControls(kamera, platno); Object.assign(ovl, { enableDamping: true, dampingFactor: .12, rotateSpeed: .8, minDistance: .06, maxDistance: 6, zoomToCursor: true });

  const [buf, dily, pohledy, zakladni, zeSouboru] = await Promise.all([
    nactiModel(zaklad + model, n => { pruh.value = Math.min(1, n / velikostModelu); stav.textContent = `Načítám 3D model… ${(n / 1e6).toFixed(1).replace('.', ',')} MB`; }),
    nactiJson(zaklad + 'data/dily.json', true), nactiJson(zaklad + 'data/pohledy.json', true), nactiJson(zaklad + 'data/nazvy-zaklad.json', true), celaDatabaze ? null : nactiJson(zaklad + 'data/anatomie.json', false),
  ]).catch(e => { stav.textContent = 'Model se nepodařilo načíst. Zkus stránku obnovit.'; pruh.hidden = true; throw e; });
  const databaze = celaDatabaze ? { regions: celaDatabaze.regions, items: vyberPole(celaDatabaze) } : zeSouboru;
  const polozky = new Map(zakladni.items.map(i => [i.id, i]));
  for (const i of databaze?.items ?? []) polozky.set(i.id, { ...polozky.get(i.id), ...i, zDatabaze: true });
  const oblast = r => (databaze?.regions?.[r] ?? r)?.toLowerCase();
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf, '');

  // ---------- díly a celky ----------
  const M = {
    kost: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), sval: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58 }),
    vybrana: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: 0x3a2a12, emissiveIntensity: .8 }),
    // okolí vybrané části: nejdřív jen hloubka, pak jedna průsvitná vrstva, takže se svaly přes sebe nesčítají do mlhy
    hloubka: new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    zvolena: new THREE.MeshStandardMaterial({ color: 0xffc53d, roughness: .5, emissive: 0x4a3000 }), spravna: new THREE.MeshStandardMaterial({ color: 0x48c79f, roughness: .5, emissive: 0x0b4a36 }), spatna: new THREE.MeshStandardMaterial({ color: 0xf0695f, roughness: .5, emissive: 0x4d120d }),
    duch: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xeef6f4, roughness: 1, transparent: true, opacity: .4, depthWrite: false }),
  };
  const site = [], celky = new Map(); // klíč celku -> {klic, item, strana, site[]}
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return; const d = dily[o.name]; if (!d) { o.visible = false; return; }
    const klic = (SAMOSTATNE.has(d.item) ? o.name : d.item + (d.side ? '__' + d.side : ''));
    o.userData = { ...d, klic }; o.matrixAutoUpdate = false; site.push(o);
    if (!celky.has(klic)) celky.set(klic, { klic, item: d.item, strana: d.side, site: [] }); celky.get(klic).site.push(o);
  });
  scena.add(gltf.scene);

  // ---------- stav ----------
  const zapnuto = new Set(VRSTVY.map(v => v[0])), skryte = new Set();
  let vybrany = null, cast = null, odhaleno = false;
  let otazka = null; // { typ, id, cil, okoli, pri, volba, spravne, hotovo }: běží otázka z aplikace
  const videt = s => otazka ? otazka.vrstvy.has(s.userData.layer) : zapnuto.has(s.userData.layer) && !skryte.has(s.userData.klic);
  const viditelneSite = c => c.site.filter(videt);

  /** Které díly jsou zvýrazněné, jakým materiálem, a jestli je zbytek průsvitný. */
  let pruhledne = false;
  function zvyraznene() {
    const m = new Map(), pridej = (c, material) => c?.site.forEach(s => m.set(s, material));
    pruhledne = otazka ? otazka.typ === 'poznej' || otazka.hotovo : !!vybrany;
    if (!otazka) pridej(vybrany, M.vybrana);
    else if (otazka.hotovo) { if (otazka.volba && !otazka.spravne) pridej(dilyPolozky(otazka.volba, otazka.stranaVolby), M.spatna); pridej(otazka.cil, M.spravna); }
    else if (otazka.typ === 'poznej') pridej(otazka.cil, M.vybrana);
    else if (otazka.volba) pridej(dilyPolozky(otazka.volba, otazka.stranaVolby), M.zvolena);
    return m;
  }
  function barvy() { // určuje je CSS, aplikace je může změnit
    if (!koren.isConnected) return;
    kreslic.setClearColor(new THREE.Color(getComputedStyle(koren).backgroundColor)); podstava.material.color.setStyle(getComputedStyle(bModel).backgroundColor);
  }
  function obnov() {
    const z = zvyraznene(); barvy();
    for (const s of site) {
      s.visible = videt(s) || z.has(s) && !!otazka;
      s.material = z.get(s) ?? (pruhledne ? M.duch : s.userData.layer === 'kosti' ? M.kost : M.sval);
      s.layers.set(pruhledne && z.has(s) ? 1 : 0);
    }
    if (otazka) { koren.dataset.stav = 'otazka'; karta.hidden = bZpet.hidden = bSkryt.hidden = bVratit.hidden = true; kresli(); return; }
    bVrstvy.forEach(b => b.setAttribute('aria-pressed', String(zapnuto.has(b.dataset.vrstva))));
    napoveda.textContent = !vybrany ? (zapnuto.size ? 'Klikni na kost nebo sval a přiblíží se.' : 'Zapni aspoň jednu vrstvu.') : 'Víš, co to je? Klikni znovu a ukáže se název.';
    rec.hidden = odhaleno; bZpet.hidden = bSkryt.hidden = !vybrany;
    bVratit.hidden = !skryte.size; bVratit.textContent = `Vrátit skryté (${skryte.size})`;
    karta.hidden = !odhaleno; koren.dataset.stav = odhaleno ? 'nazev' : vybrany ? 'priblizeno' : 'cele';
    if (odhaleno) vyplnKartu();
    kresli();
  }

  function vyplnKartu() {
    const p = polozky.get(vybrany.item) ?? { latin: vybrany.item, czech: '' }, d = cast?.userData ?? {};
    const strana = { l: 'vlevo', r: 'vpravo' }[vybrany.strana];
    const zavrit = el('button', { type: 'button', className: 'zavrit', textContent: '×', onclick: zpet }); zavrit.setAttribute('aria-label', 'Zavřít kartu');
    const kde = [TYP[p.type], oblast(p.region), strana].filter(Boolean).join(', ');
    const celek = polozky.get(p.parent), casti = [d.partLatin && `Kliknutá část: ${d.partLatin}${d.partCzech ? ` (${d.partCzech})` : ''}`, celek && `Patří k: ${celek.latin} (${celek.czech})`].filter(Boolean);
    const radky = [['Začátek', p.origin], ['Úpon', p.insertion], ['Funkce', p.function], ['Inervace', p.innervation], ['Důležité útvary', p.landmarks?.join(', ')]].filter(r => r[1]);
    const drobne = [p.czechIsTranslation && 'Český název je překlad, ve zdrojích nebyl nalezen.', ...(p.differences ?? []), p.zDatabaze ? 'Poznámky čekají na kontrolu vyučujícím.' : 'Text je první návrh a čeká na kontrolu.'].filter(Boolean).join(' ');
    karta.replaceChildren(zavrit, el('h2', { textContent: p.latin, lang: 'la' }), el('p', { textContent: p.czech }), el('p', { className: 'kde', textContent: kde }),
      ...casti.map(t => el('p', { className: 'kde', textContent: t })), ...(p.note ? [el('p', { className: 'pozn', textContent: p.note })] : []),
      ...(radky.length ? [el('dl', {}, ...radky.map(([t, v]) => el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: v }))))] : []),
      ...(!p.note && !radky.length ? [el('p', { className: 'pozn', textContent: 'Poznámky k této části zatím chybí.' })] : []),
      el('small', { textContent: drobne }));
    karta.scrollTop = 0;
  }

  // ---------- kamera ----------
  const pomaly = matchMedia('(prefers-reduced-motion: reduce)');
  let prelet = null, posun = [0, 0], zaber = () => naTelo(); // zaber = co má být v obraze, zopakuje se po změně velikosti
  const cely = { stred: new THREE.Vector3(0, .87, 0), smer: new THREE.Vector3(0, .04, 1) };
  function volno() { // střed volné plochy obrazovky vůči celé, v pixelech, a její rozměr
    const w = koren.clientWidth, h = koren.clientHeight; let l = 0, r = w, t = otazka ? 10 : hlava.offsetHeight + 8, b = h - dole.offsetHeight - 6;
    if (odhaleno) { if (karta.offsetWidth >= w) b = Math.min(b, h - karta.offsetHeight - 8); else r = w - karta.offsetWidth - 20; } // karta je dole přes celou šířku, nebo vpravo
    return { dx: w / 2 - (l + r) / 2, dy: h / 2 - (t + b) / 2, w: r - l, h: Math.max(120, b - t) };
  }
  function vzdalenost(rozmer, smer) { // aby se kvádr vešel do volné plochy
    const v = volno(), H = koren.clientHeight, tg = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
    const s = smer.clone().normalize(), vodor = Math.abs(rozmer.x * s.z) + Math.abs(rozmer.z * s.x), svis = rozmer.y + (Math.abs(rozmer.x * s.x) + Math.abs(rozmer.z * s.z)) * Math.abs(s.y), hl = Math.abs(rozmer.x * s.x) + Math.abs(rozmer.z * s.z);
    return Math.max(svis / 2 / (tg * v.h / H), vodor / 2 / (tg * v.w / H)) + hl / 2;
  }
  function preletNa(stred, smer, vzd) {
    const v = volno(), cil = { t: stred.clone(), p: stred.clone().addScaledVector(smer.clone().normalize(), vzd), o: [v.dx, v.dy] };
    if (pomaly.matches) { ovl.target.copy(cil.t); kamera.position.copy(cil.p); posun = cil.o; prelet = null; }
    else { const a = kamera.position.clone().sub(ovl.target), b = cil.p.clone().sub(cil.t); prelet = { od: performance.now(), t0: ovl.target.clone(), t1: cil.t, s0: new THREE.Spherical().setFromVector3(a), s1: new THREE.Spherical().setFromVector3(b), o0: [...posun], o1: cil.o };
      let d = prelet.s1.theta - prelet.s0.theta; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; prelet.s1.theta = prelet.s0.theta + d; }
    kresli();
  }
  const smerTed = () => kamera.position.clone().sub(ovl.target).normalize();
  const maMisto = () => koren.clientWidth > 0 && koren.clientHeight > 0; // model se může načítat i mimo obrazovku
  function naCelek(c, smer = smerTed()) {
    zaber = () => naCelek(c); if (!maMisto()) { zaber = () => naCelek(c, smer); return; }
    const k = new THREE.Box3(); for (const s of viditelneSite(c)) k.expandByObject(s); if (k.isEmpty()) return;
    const r = k.getSize(new THREE.Vector3()); preletNa(k.getCenter(new THREE.Vector3()), smer, Math.max(.2, vzdalenost(r, smer) * (c.okraj ?? 1.25)));
  }
  function naTelo(smer = new THREE.Vector3(smerTed().x, .04, smerTed().z)) {
    zaber = maMisto() ? () => naTelo() : () => naTelo(smer); if (!maMisto()) return;
    preletNa(cely.stred, smer, vzdalenost(new THREE.Vector3(.72, 1.76, .3), smer) * 1.04);
  }

  let bezi = false;
  function kresli() { if (!bezi) { bezi = true; requestAnimationFrame(snimek); } }
  function snimek(ted) {
    bezi = false; let dal = false;
    if (prelet) {
      const u = Math.min(1, Math.max(0, (ted - prelet.od) / 700)), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, L = THREE.MathUtils.lerp;
      ovl.target.lerpVectors(prelet.t0, prelet.t1, e);
      kamera.position.setFromSpherical(new THREE.Spherical(Math.exp(L(Math.log(prelet.s0.radius), Math.log(prelet.s1.radius), e)), L(prelet.s0.phi, prelet.s1.phi, e), L(prelet.s0.theta, prelet.s1.theta, e))).add(ovl.target);
      posun = [L(prelet.o0[0], prelet.o1[0], e), L(prelet.o0[1], prelet.o1[1], e)]; kamera.lookAt(ovl.target);
      if (u >= 1) prelet = null; dal = true;
    } else dal = ovl.update();
    const w = koren.clientWidth, h = koren.clientHeight; kamera.setViewOffset(w, h, posun[0], posun[1], w, h);
    kreslic.clear(); kamera.layers.set(0);
    if (pruhledne) { scena.overrideMaterial = M.hloubka; kreslic.render(scena, kamera); scena.overrideMaterial = null; }
    kreslic.render(scena, kamera);
    if (pruhledne) { kreslic.clearDepth(); kamera.layers.set(1); kreslic.render(scena, kamera); }
    if (dal) kresli();
  }
  ovl.addEventListener('change', kresli); ovl.addEventListener('start', () => { prelet = null; kresli(); });
  function velikost() { const w = koren.clientWidth, h = koren.clientHeight; if (!w || !h) return; barvy(); kreslic.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); zaber(); }
  const hlidac = new ResizeObserver(velikost);

  // ---------- výběr ----------
  const paprsek = new THREE.Raycaster(); paprsek.layers.enableAll(); const bod = new THREE.Vector2();
  function zasah(x, y) {
    const r = platno.getBoundingClientRect(); bod.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); paprsek.setFromCamera(bod, kamera);
    const z = paprsek.intersectObjects(site.filter(s => s.visible && (!otazka || polozky.get(s.userData.item)?.zDatabaze)), false); if (!z.length) return null; // v otázce chrupavky, zuby a vazivo nepřekážejí
    return (vybrany && z.find(q => q.object.userData.klic === vybrany.klic) || z[0]).object; // vybraná část je vidět skrz ostatní, proto má přednost
  }
  function zasahPrstem(x, y, dotyk) { // malé kosti: když prst mine, zkus okolí
    let z = zasah(x, y); if (z || !dotyk) return z;
    for (const r of [8, 16]) for (let a = 0; a < 8; a++) if (z = zasah(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4))) return z;
    return null;
  }
  function vyber(c, s, smer) { vybrany = c; cast = s; odhaleno = false; obnov(); naCelek(c, smer); }
  function odhal(s) { if (s) cast = s; if (odhaleno) { vyplnKartu(); return; } odhaleno = true; obnov(); naCelek(vybrany); }
  function zpet() { if (odhaleno) { odhaleno = false; obnov(); naCelek(vybrany); } else if (vybrany) celeTelo(); }
  function celeTelo() { vybrany = cast = null; odhaleno = false; obnov(); naTelo(); }
  let posledni = { t: -1e9, x: 0, y: 0 };
  function klik(x, y, dotyk, ted) {
    if (otazka) { const s = otazka.typ === 'najdi' && !otazka.hotovo && zasahPrstem(x, y, dotyk); if (s) { otazka.volba = s.userData.item; otazka.stranaVolby = s.userData.side; obnov(); otazka.pri(otazka.volba); } return; }
    // ted = čas doteku z události, ne čas zpracování: na pomalém telefonu se liší
    const dvojklik = vybrany && !odhaleno && ted - posledni.t < 500 && Math.hypot(x - posledni.x, y - posledni.y) < 24;
    posledni = { t: ted, x, y };
    if (dvojklik) return odhal(); // rychlý druhý klik během přibližování platí pro stejnou část
    const s = zasahPrstem(x, y, dotyk); if (!s) return zpet();
    if (vybrany && s.userData.klic === vybrany.klic) odhal(s); else vyber(celky.get(s.userData.klic), s);
  }
  const prsty = new Map(); let vic = false;
  platno.addEventListener('pointerdown', e => { if (e.button) return; if (!prsty.size) vic = false; prsty.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); if (prsty.size > 1) vic = true; });
  addEventListener('pointerup', e => { const p = prsty.get(e.pointerId); prsty.delete(e.pointerId); if (!p || vic) return; if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < (e.pointerType === 'mouse' ? 5 : 12) && e.timeStamp - p.t < 700) klik(e.clientX, e.clientY, e.pointerType !== 'mouse', e.timeStamp); });
  addEventListener('pointercancel', e => prsty.delete(e.pointerId));
  let cekaPohyb = null;
  platno.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; if (!cekaPohyb) requestAnimationFrame(() => { platno.classList.toggle('nad', !!zasah(cekaPohyb.clientX, cekaPohyb.clientY)); cekaPohyb = null; }); cekaPohyb = e; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !oModelu.open && !otazka && maMisto()) { if (!vysledky.hidden) { vysledky.hidden = true; pole.value = ''; } else zpet(); } });

  // ---------- ovládání ----------
  bZpet.onclick = celeTelo;
  bSkryt.onclick = () => { skryte.add(vybrany.klic); celeTelo(); };
  bVratit.onclick = () => { skryte.clear(); obnov(); if (!vybrany) naTelo(); };
  bVrstvy.forEach(b => b.onclick = () => { const v = b.dataset.vrstva; zapnuto.has(v) ? zapnuto.delete(v) : zapnuto.add(v); if (vybrany && !viditelneSite(vybrany).length) celeTelo(); else obnov(); });
  bOtocit.onclick = () => { const d = smerTed(); d.x *= -1; d.z *= -1; otazka ? naCelek(otazka.okoli, d) : vybrany ? naCelek(vybrany, d) : naTelo(new THREE.Vector3(0, .04, zepredu() ? -1 : 1)); };
  const zepredu = () => smerTed().z >= 0; ovl.addEventListener('change', () => { bOtocit.textContent = zepredu() ? 'Zezadu' : 'Zepředu'; });
  bModel.onclick = () => oModelu.showModal();
  const rejstrik = [...polozky.values()].filter(p => [...celky.values()].some(c => c.item === p.id)).map(p => ({ p, h: bez([p, polozky.get(p.parent)].filter(Boolean).flatMap(q => [q.latin, q.czech, ...(q.synonyms ?? [])]).join(' ')) }));
  function hledej() {
    const q = bez(pole.value.trim()); vysledky.hidden = q.length < 2; if (q.length < 2) return;
    const n = rejstrik.filter(r => q.split(/\s+/).every(s => r.h.includes(s))).sort((a, b) => a.h.indexOf(q) - b.h.indexOf(q)).slice(0, 12);
    vysledky.replaceChildren(...(n.length ? n.map(({ p }) => el('li', {}, el('button', { type: 'button', onclick: () => najdi(p.id) }, el('b', { textContent: p.czech }), p.latin))) : [el('li', {}, el('p', { textContent: 'Nic takového v modelu není.' }))]));
  }
  function najdi(id) {
    const c = celky.get(id) ?? celky.get(id + '__l') ?? [...celky.values()].find(q => q.item === id); vysledky.hidden = true; pole.value = ''; pole.blur();
    skryte.delete(c.klic); for (const s of c.site) zapnuto.add(s.userData.layer);
    const st = new THREE.Box3(); for (const s of c.site) st.expandByObject(s); const m = st.getCenter(new THREE.Vector3());
    const smer = new THREE.Vector3(m.x * 3, .1, m.z < -.01 ? -.35 : .35); vyber(c, c.site.length === 1 ? c.site[0] : null, smer); odhaleno = true; obnov(); naCelek(c, smer);
  }
  pole.addEventListener('input', hledej); pole.addEventListener('keydown', e => { if (e.key === 'Enter') vysledky.querySelector('button')?.click(); });
  platno.addEventListener('pointerdown', () => { vysledky.hidden = true; });

  // ---------- otázky z aplikace ----------
  const predci = id => { const v = []; for (let p = polozky.get(id); p; p = polozky.get(p.parent)) v.push(p.id); return v; };
  /** Díly položky i jejích částí, u párových jen na jedné straně. Bez strany bere levou. */
  const dilyPolozky = (id, strana) => ({ site: site.filter(s => (!s.userData.side || s.userData.side === (strana || 'l')) && predci(s.userData.item).includes(id)) });
  function kviz({ typ, id, okoli = [id], pri = () => {} }) {
    vybrany = cast = null; odhaleno = false;
    const cil = dilyPolozky(id), poradi = VRSTVY.map(v => v[0]), nejvys = Math.max(...cil.site.map(s => poradi.indexOf(s.userData.layer)));
    otazka = { typ, id, cil, pri, volba: null, hotovo: false, vrstvy: new Set(poradi.slice(0, nejvys + 1)) }; // svaly nad hledaným se schovají
    otazka.okoli = typ === 'najdi' ? { site: okoli.flatMap(x => dilyPolozky(x).site), okraj: 1.06 } : cil;
    koren.dataset.rezim = 'otazka'; obnov(); naCelek(otazka.okoli, new THREE.Vector3(...(pohledy[id]?.smer ?? [0, .12, 1])));
  }
  function vyhodnot(spravne, volba = null) { if (!otazka) return; Object.assign(otazka, { hotovo: true, spravne, volba }); obnov(); }
  function volne() { if (!otazka) return; otazka = null; delete koren.dataset.rezim; celeTelo(); }

  // ---------- start ----------
  kamera.position.set(-1.6, 1.1, 4); ovl.target.copy(cely.stred); obnov(); velikost(); if (prelet) { prelet.od -= 1e4; }
  naTelo(new THREE.Vector3(-.35, .05, 1)); hlidac.observe(koren); nacitani.remove();
  return { celky, polozky, vyber: id => najdi(id), celeTelo, kviz, vyhodnot, volne, kamera, get stav() { return koren.dataset.stav; }, get vybrany() { return vybrany?.klic ?? null; }, zasah };
}
