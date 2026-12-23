// Díky tomuhle souboru aplikace funguje bez internetu a sama se aktualizuje. Běží v prohlížeči na pozadí.
// Uložená je vždycky jedna celá verze aplikace. Při spuštění se na pozadí porovná se serverem, a když se něco změnilo,
// připraví se vedle ní nová. Platit začne až s dalším otevřením, aby se nikdy nemíchaly soubory z obou.
// Po přidání souboru do aplikace ho dopiš i sem, `npm test` pohlídá, jestli něco nechybí.
const SOUBORY = [
  '', // index.html
  'manifest.webmanifest',
  'databaze/anatomie.json',
  'osnova/osnova.json',
  ...['data/dily.json', 'data/nazvy-zaklad.json', 'data/pohledy.json', 'licence.js', 'model.glb', 'poznavacka.css', 'poznavacka.js', 'vyber.js',
    'vendor/BufferGeometryUtils.js', 'vendor/GLTFLoader.js', 'vendor/OrbitControls.js', 'vendor/meshopt_decoder.module.js', 'vendor/three.module.min.js'].map(s => 'poznavacka-3d/web/' + s),
  ...['mava', 'premysli', 'radost', 'smutek', 'spi', 'trofej', 'uci', 'ukazuje'].map(s => `prototyp/avatar/${s}.svg`),
  ...['app', 'pisma'].map(s => `prototyp/css/${s}.css`),
  ...['hlasky', 'nastaveni', 'otazky', 'otazky-zkouska', 'testy'].map(s => `prototyp/data/${s}.json`),
  ...['app', 'instalace', 'model3d', 'otazky', 'postup', 'provazky', 'ucet', 'uloziste', 'vypocty'].map(s => `prototyp/js/${s}.js`),
  ...['gabarito-latin', 'gabarito-latin-ext', 'literata-latin', 'literata-latin-ext'].map(s => `prototyp/pisma/${s}.woff2`)
];

const UVOD = self.registration.scope; // adresa aplikace, třeba https://…github.io/anatomie-app/
const VERZE = 'anatomie-app:', PREHLED = VERZE + 'prehled'; // v přehledu je napsané, která verze platí a která čeká
const cista = url => url.split(/[?#]/)[0].replace(/index\.html$/, '');

async function ukazatel(jmeno, hodnota) {
  const p = await self.caches.open(PREHLED), klic = UVOD + jmeno;
  if (hodnota !== undefined) return p.put(klic, new Response(hodnota));
  return (await p.match(klic))?.text();
}
/** Uložená verze, na kterou ukazuje „plati“ nebo „ceka“. Když ji prohlížeč mezitím smazal, vrátí undefined. */
async function verze(jmeno) {
  const nazev = await ukazatel(jmeno);
  if (!nazev || !await self.caches.has(nazev)) return;
  const c = await self.caches.open(nazev);
  return await c.match(UVOD) && c;
}

/* ---------- aktualizace ---------- */
const VELKE = /\.glb$/; // 3D model má 5 MB, nestahuje se znovu, dokud má na serveru stejnou velikost
async function stejneVelky(url, mam) {
  const r = await self.fetch(url, { method: 'HEAD', cache: 'no-cache' }), n = r.headers.get('content-length');
  return r.ok && !!n && n === mam.headers.get('content-length');
}
async function stejny(a, b) {
  const znacka = a.headers.get('etag');
  if (znacka && znacka === b.headers.get('etag')) return true;
  const [x, y] = (await Promise.all([a.clone().arrayBuffer(), b.clone().arrayBuffer()])).map(t => new Uint8Array(t));
  return x.length === y.length && x.every((n, i) => n === y[i]);
}

let bezi = null;
/** Stáhne, co se změnilo. Když se něco nepovede, skončí chybou a dál platí, co už je uložené. */
const aktualizuj = () => bezi ??= pripravVerzi().finally(() => { bezi = null; });
async function pripravVerzi() {
  const mame = await verze('ceka') ?? await verze('plati'), prvni = !await verze('plati');
  const adresy = new Set(SOUBORY.map(s => UVOD + s));
  for (const k of await mame?.keys() ?? []) adresy.add(k.url);
  let zmena = !mame;
  const soubory = await Promise.all([...adresy].map(async url => {
    const mam = await mame?.match(url);
    if (mam && VELKE.test(url) && await stejneVelky(url, mam)) return [url, mam];
    const r = await self.fetch(url, { cache: 'no-cache' });
    if (r.status === 404 && url !== UVOD) { if (mam) zmena = true; return null; } // soubor už v aplikaci není
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    if (!mam || !await stejny(mam, r)) zmena = true;
    return [url, r];
  }));
  if (!zmena) return;
  const nazev = VERZE + Date.now() + Math.random().toString(36).slice(2, 6), c = await self.caches.open(nazev);
  await Promise.all(soubory.filter(Boolean).map(([url, r]) => c.put(url, r)));
  await ukazatel(prvni ? 'plati' : 'ceka', nazev);
  if (!prvni) for (const okno of await self.clients.matchAll({ includeUncontrolled: true })) if (cista(okno.url) === UVOD) okno.postMessage('nova-verze');
}
/** Při otevření aplikace začne platit verze, která čeká, a starší se smažou. */
async function prepni() {
  if (!await verze('ceka')) return;
  const nazev = await ukazatel('ceka');
  await ukazatel('plati', nazev); await ukazatel('ceka', '');
  for (const n of await self.caches.keys()) if (n.startsWith(VERZE) && n !== nazev && n !== PREHLED) await self.caches.delete(n);
}

/* ---------- události ---------- */
self.addEventListener('install', e => e.waitUntil(aktualizuj().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const zkus = () => aktualizuj().catch(() => { /* bez připojení, zkusí se to příště */ });
self.addEventListener('message', e => { if (e.data === 'zkontroluj') e.waitUntil(zkus()); });
self.addEventListener('fetch', e => {
  const { url, method, mode } = e.request;
  if (method !== 'GET' || !url.startsWith(UVOD) || url.startsWith(UVOD + 'api/')) return; // účty se nikdy neukládají, vždycky jen ze serveru
  if (mode !== 'navigate') return e.respondWith(soubor(e));
  if (cista(url) !== UVOD) return;
  const hotovo = prepni();
  e.respondWith(hotovo.then(() => soubor(e)));
  e.waitUntil(hotovo.then(zkus)); // spouští ji sw.js, ne stránka: jinak by se rozbitá verze aplikace neměla jak opravit
});
async function soubor(e) {
  const otevira = e.request.mode === 'navigate', url = cista(e.request.url);
  const okno = !otevira && e.clientId && await self.clients.get(e.clientId);
  if (!otevira && (!okno || cista(okno.url) !== UVOD)) return self.fetch(e.request); // jiná stránka repozitáře, třeba přehled databáze
  const c = await verze('plati'), mam = await c?.match(url);
  if (mam) return mam;
  const r = await self.fetch(e.request);
  if (c && r.ok) e.waitUntil(c.put(url, r.clone())); // soubor, který v seznamu nahoře chybí
  return r;
}
