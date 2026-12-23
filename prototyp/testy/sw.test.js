// Zkouší sw.js nanečisto: server, mezipaměť i okna aplikace jsou tu jen v paměti.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const KOREN = new URL('../../', import.meta.url).pathname;
const WEB = 'https://priklad.test/anatomie-app/';
const KOD = fs.readFileSync(KOREN + 'sw.js', 'utf8');
const MODEL = 'poznavacka-3d/web/model.glb';

function mezipamet() {
  const vse = new Map();
  const adresa = k => new URL(k.url ?? k, WEB).href;
  const otevri = () => {
    const m = new Map();
    return {
      put: async (k, r) => { m.set(adresa(k), { telo: await r.arrayBuffer(), hlavicky: [...r.headers] }); },
      match: async k => { const z = m.get(adresa(k)); return z && new Response(z.telo, { headers: z.hlavicky }); },
      keys: async () => [...m.keys()].map(url => ({ url }))
    };
  };
  return {
    open: async n => { if (!vse.has(n)) vse.set(n, otevri()); return vse.get(n); },
    has: async n => vse.has(n), keys: async () => [...vse.keys()], delete: async n => vse.delete(n)
  };
}

/** Telefon s nainstalovaným sw.js a server, na kterém jdou měnit soubory. */
function telefon() {
  let nahrani = 0;
  const server = new Map(), stazeno = [], zpravy = [], posluchace = {};
  let sit = true, cteni = 0;
  const okno = { id: 'okno', url: WEB + '#cesta', postMessage: z => zpravy.push(z) };
  const nastroj = { id: 'nastroj', url: WEB + 'databaze/prehled/', postMessage() {} };
  const self = {
    URL, Response, Promise, Set, Map, Uint8Array, console,
    location: new URL('sw.js', WEB), registration: { scope: WEB }, caches: mezipamet(),
    addEventListener: (n, f) => { posluchace[n] = f; }, skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => [okno, nastroj], get: async id => [okno, nastroj].find(o => o.id === id) },
    fetch: async (co, { method = 'GET' } = {}) => {
      const cesta = (co.url ?? co).replace(WEB, '').split(/[?#]/)[0];
      if (!sit || (sit === 'pada' && ++cteni > 5)) throw new TypeError('Failed to fetch');
      if (method === 'GET') stazeno.push(cesta);
      const s = server.get(cesta);
      if (!s) return new Response('nenalezeno', { status: 404 });
      return new Response(method === 'HEAD' ? null : s.telo, { status: s.status ?? 200, headers: { etag: s.etag, 'content-length': String(s.telo.length) } });
    }
  };
  self.self = self;
  vm.runInNewContext(KOD + ';self.SOUBORY = SOUBORY;', self);
  const nahraj = (cesta, telo) => server.set(cesta, { telo, etag: `"${++nahrani}"` }); // GitHub mění etag při každém nahrání
  for (const c of self.SOUBORY) nahraj(c, 'v1 ' + c);

  const udalost = async (jmeno, data = {}) => {
    const ceka = []; let odpoved;
    posluchace[jmeno]({ ...data, waitUntil: p => ceka.push(p), respondWith: p => { odpoved = p; } });
    const r = await odpoved; await Promise.all(ceka); return r;
  };
  const pozadavek = async (cesta, { mode = 'cors', clientId = 'okno' } = {}) => {
    const r = await udalost('fetch', { clientId: mode === 'navigate' ? '' : clientId, request: { url: WEB + cesta, method: 'GET', mode } });
    return r && { stav: r.status, text: await r.text() };
  };
  return {
    self, server, stazeno, zpravy, nahraj, pozadavek,
    instaluj: async () => { await udalost('install'); await udalost('activate'); },
    zkontroluj: () => udalost('message', { data: 'zkontroluj' }),
    otevri: (adresa = '') => pozadavek(adresa, { mode: 'navigate' }),
    set sit(x) { sit = x; cteni = 0; }
  };
}
const nainstalovany = async () => { const t = telefon(); await t.instaluj(); t.stazeno.length = 0; return t; };

test('seznam v sw.js obsahuje právě ty soubory, ze kterých se aplikace skládá', () => {
  const projdi = d => fs.readdirSync(KOREN + d, { withFileTypes: true }).flatMap(s => s.isDirectory() ? projdi(d + s.name + '/') : [d + s.name]);
  const neniAplikace = /^prototyp\/(nastroje|testy|ikony)\/|\.txt$|^poznavacka-3d\/web\/(index\.html|data\/anatomie\.json)$/;
  const maji = ['', 'manifest.webmanifest', 'osnova/osnova.json', 'databaze/anatomie.json', ...projdi('prototyp/'), ...projdi('poznavacka-3d/web/')].filter(c => !neniAplikace.test(c));
  assert.deepEqual([...telefon().self.SOUBORY].sort(), maji.sort());
  for (const c of maji) assert.ok(fs.existsSync(path.join(KOREN, c || 'index.html')), c);
});

test('po instalaci funguje všechno bez internetu', async () => {
  const t = await nainstalovany(); t.sit = false;
  assert.equal((await t.otevri()).text, 'v1 ');
  assert.equal((await t.otevri('?utm_source=messenger')).text, 'v1 ');
  for (const c of t.self.SOUBORY) assert.equal((await t.pozadavek(c)).text, 'v1 ' + c);
});

test('nedokončené stažení se nevydává za nainstalované', async () => {
  const t = telefon(); t.sit = 'pada';
  await assert.rejects(t.instaluj());
  t.sit = true;
  assert.equal((await t.pozadavek('osnova/osnova.json')).text, 'v1 osnova/osnova.json');
});

test('nová verze se stáhne na pozadí a začne platit celá až s dalším otevřením', async () => {
  const t = await nainstalovany();
  t.nahraj('prototyp/js/app.js', 'v2 app'); t.nahraj('osnova/osnova.json', 'v2 osnova');
  await t.zkontroluj();
  assert.deepEqual(t.zpravy, ['nova-verze']);
  assert.equal((await t.pozadavek('osnova/osnova.json')).text, 'v1 osnova/osnova.json', 'otevřená aplikace dál běží na staré verzi');
  t.sit = false;
  await t.otevri();
  assert.equal((await t.pozadavek('osnova/osnova.json')).text, 'v2 osnova');
  assert.equal((await t.pozadavek('prototyp/js/app.js')).text, 'v2 app');
  assert.equal((await t.pozadavek('prototyp/css/app.css')).text, 'v1 prototyp/css/app.css');
});

test('aktualizaci spustí už otevření aplikace, takže se z rozbité verze dostane i bez pomoci stránky', async () => {
  const t = await nainstalovany();
  t.nahraj('prototyp/js/app.js', 'opraveno');
  await t.otevri();
  assert.deepEqual(t.zpravy, ['nova-verze']);
  await t.otevri();
  assert.equal((await t.pozadavek('prototyp/js/app.js')).text, 'opraveno');
});

test('když se nic nezměnilo, nic se nehlásí, i kdyby server všechno označil za nové', async () => {
  const t = await nainstalovany();
  for (const c of t.self.SOUBORY) t.nahraj(c, 'v1 ' + c);
  await t.zkontroluj();
  assert.deepEqual(t.zpravy, []);
});

test('stejnou novou verzi ohlásí jen jednou', async () => {
  const t = await nainstalovany();
  t.nahraj('prototyp/js/app.js', 'v2 app');
  await t.zkontroluj(); await t.zkontroluj();
  assert.deepEqual(t.zpravy, ['nova-verze']);
});

test('když aktualizace spadne v půlce, zůstane celá stará verze', async () => {
  const t = await nainstalovany();
  t.nahraj('prototyp/js/app.js', 'v2 app');
  t.sit = 'pada'; await t.zkontroluj();
  t.sit = false; await t.otevri();
  assert.deepEqual(t.zpravy, []);
  assert.equal((await t.pozadavek('prototyp/js/app.js')).text, 'v1 prototyp/js/app.js');
});

test('3D model se znovu stahuje, jen když se opravdu změnil', async () => {
  const t = await nainstalovany();
  t.nahraj(MODEL, 'v1 ' + MODEL); t.nahraj('prototyp/js/app.js', 'v2 app');
  await t.zkontroluj();
  assert.ok(!t.stazeno.includes(MODEL));
  await t.otevri();
  assert.equal((await t.pozadavek(MODEL)).text, 'v1 ' + MODEL);
  t.nahraj(MODEL, 'v2 s dalším svalem');
  await t.zkontroluj(); await t.otevri();
  assert.equal((await t.pozadavek(MODEL)).text, 'v2 s dalším svalem');
});

test('soubor, který v seznamu chybí, se uloží při prvním použití a dál se aktualizuje', async () => {
  const t = await nainstalovany();
  t.nahraj('prototyp/data/nove.json', 'n1');
  assert.equal((await t.pozadavek('prototyp/data/nove.json')).text, 'n1');
  t.sit = false; assert.equal((await t.pozadavek('prototyp/data/nove.json')).text, 'n1');
  t.sit = true; t.nahraj('prototyp/data/nove.json', 'n2');
  await t.zkontroluj(); t.sit = false; await t.otevri();
  assert.equal((await t.pozadavek('prototyp/data/nove.json')).text, 'n2');
});

test('smazaný soubor aktualizaci nezablokuje, vypnutý web ano', async () => {
  const t = await nainstalovany();
  t.server.delete('prototyp/avatar/spi.svg'); t.nahraj('prototyp/js/app.js', 'v2 app');
  await t.zkontroluj(); await t.otevri();
  assert.equal((await t.pozadavek('prototyp/js/app.js')).text, 'v2 app');
  t.server.clear();
  await t.zkontroluj(); await t.otevri();
  assert.equal((await t.pozadavek('prototyp/js/app.js')).text, 'v2 app');
});

test('když telefon uložené soubory smaže, aplikace se stáhne znovu', async () => {
  const t = await nainstalovany();
  for (const n of await t.self.caches.keys()) await t.self.caches.delete(n);
  assert.equal((await t.otevri()).text, 'v1 ');
  await t.zkontroluj(); t.sit = false;
  assert.equal((await t.otevri()).text, 'v1 ');
});

test('staré verze nezabírají místo', async () => {
  const t = await nainstalovany(), pocet = (await t.self.caches.keys()).length;
  for (const x of ['v2', 'v3', 'v4']) { t.nahraj('prototyp/js/app.js', x); await t.zkontroluj(); await t.otevri(); }
  assert.equal((await t.self.caches.keys()).length, pocet);
});

test('ostatní stránky repozitáře jdou vždycky ze sítě', async () => {
  const t = await nainstalovany();
  assert.equal(await t.pozadavek('databaze/prehled/', { mode: 'navigate' }), undefined);
  t.nahraj('databaze/anatomie.json', 'v2 databáze');
  assert.equal((await t.pozadavek('databaze/anatomie.json', { clientId: 'nastroj' })).text, 'v2 databáze');
});

test('odpovědi o účtech se nikdy neukládají', async () => {
  const t = await nainstalovany(); t.nahraj('api/postup', 'tajne');
  assert.equal(await t.pozadavek('api/postup'), undefined, 'sw.js se do nich neplete, vyřídí je prohlížeč');
});
