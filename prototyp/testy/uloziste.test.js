// Kontroluje, kdy aplikace upozorní, že postup nevydrží, a že se kódem postupu nic neztratí. Spuštění z kořene repozitáře: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { jakUklada, doKodu, zKodu, doOdkazu, zOdkazu } from '../js/uloziste.js';

const APPLE = 'AppleWebKit/605.1.15 (KHTML, like Gecko)';
const SAFARI = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE} Version/26.0 Safari/605.1.15`;
const IPHONE = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Version/26.0 Mobile/15E148 Safari/604.1`;
const CHROME_IPHONE = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} CriOS/145.0.0.0 Mobile/15E148 Safari/604.1`;
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36';

function okno(ua, { vlozene = true, uloziste = 'jde' } = {}) {
  const data = new Map(), o = {
    navigator: { userAgent: ua },
    localStorage: {
      getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k),
      setItem(k, x) { if (uloziste === 'plne') throw new Error('QuotaExceededError'); data.set(k, x); }
    }
  };
  o.parent = vlozene ? {} : o;
  if (uloziste === 'zakazane') Object.defineProperty(o, 'localStorage', { get() { throw new Error('SecurityError'); } });
  return o;
}

test('na vlastní adrese postup vydrží v každém prohlížeči', () => {
  for (const ua of [SAFARI, IPHONE, CHROME_IPHONE, CHROME, ANDROID]) assert.equal(jakUklada(okno(ua, { vlozene: false })), 'natrvalo', ua);
});

test('uvnitř cizí stránky ho Safari a každý prohlížeč na iPhonu po zavření smaže', () => {
  for (const ua of [SAFARI, IPHONE, CHROME_IPHONE]) assert.equal(jakUklada(okno(ua)), 'dozavreni', ua);
  for (const ua of [CHROME, ANDROID]) assert.equal(jakUklada(okno(ua)), 'natrvalo', ua);
});

test('zakázané nebo plné úložiště se pozná', () => {
  assert.equal(jakUklada(okno(CHROME, { uloziste: 'zakazane' })), 'vubec');
  assert.equal(jakUklada(okno(IPHONE, { uloziste: 'zakazane' })), 'vubec');
  assert.equal(jakUklada(okno(CHROME, { vlozene: false, uloziste: 'plne' })), 'vubec');
});

const MEZE = { levelu: 53, zalozky: { z1_smery: 2, z1_kost: 1, z2_lebka: 3 } };
const STAV = {
  verze: 5, level: 17, vstupni: { body: 45, level: 15, spravne: 12, spatne: 3, nevim: 2, driv: false }, hotove: { 15: { chyby: 0 }, 16: { chyby: 3 }, 46: { chyby: 1 } }, xp: 1234,
  dny: ['2026-12-22', '2026-12-23', '2027-01-01'], posun: 2, videne: { vt_1: 3 }, kviz: { druh: 'level' },
  testy: { z1_smery: [{ nej: 40, body: 35, pokusu: 2, odpovedi: [{ id: 'a', ok: true }], otazky: { a: {} } }, null], z2_lebka: [null, { nej: 20, body: 20, pokusu: 1, odpovedi: [], otazky: {} }] }
};
const zabal = x => 'ANATOMIE1.' + btoa(JSON.stringify(x)).replaceAll('+', '-').replaceAll('/', '.');

test('kód postupu přenese všechno podstatné', () => {
  assert.deepEqual(zKodu(doKodu(STAV), MEZE), {
    level: 17, vstupni: STAV.vstupni, hotove: STAV.hotove, xp: 1234, dny: STAV.dny, posun: 2,
    testy: { z1_smery: [{ nej: 40, body: 35, pokusu: 2 }, null], z2_lebka: [null, { nej: 20, body: 20, pokusu: 1 }] }
  });
  assert.equal(zKodu(doKodu({ ...STAV, vstupni: null }), MEZE).vstupni, null);
});

test('kód přežije poslání přes chat', () => {
  const kod = doKodu(STAV);
  assert.match(kod, /^[A-Za-z0-9.-]+$/, 'znaky _ * ~ by Messenger nebo WhatsApp vzal jako formátování');
  assert.ok(zKodu(`  ${kod.slice(0, 40)}\n${kod.slice(40)} \u200b`, MEZE), 'zalomení a mezery nevadí');
  assert.ok(doKodu({ ...STAV, dny: Array.from({ length: 200 }, () => '2026-12-22') }).length < 2000);
});

test('neúplný nebo cizí kód neprojde', () => {
  for (const x of ['', 'ahoj', 'ANATOMIE1.', doKodu(STAV).slice(0, -5), zabal(null), zabal([]), zabal({ l: 0 }), zabal({ l: '5' }), zabal({ l: 999 })]) assert.equal(zKodu(x, MEZE), null, x);
});

test('z upraveného kódu se do aplikace dostanou jen čísla v mezích', () => {
  const zle = '<img src=x onerror=alert(1)>';
  assert.deepEqual(zKodu(zabal({ l: 3, x: zle, v: [zle, zle], h: { 1: zle, 99: 1, [zle]: 1 }, d: [zle, 1e99, 5], p: zle, t: { z1_smery: [[zle], [500, 5, 1], [1, 1, 1]], [zle]: [[1, 1, 1]], constructor: [[1, 1, 1]] } }), MEZE), {
    level: 3, vstupni: null, hotove: {}, xp: 0, dny: ['2026-01-06'], posun: 0, testy: { z1_smery: [null, { nej: 100, body: 5, pokusu: 1 }] }
  });
});

test('odkaz na novou adresu s sebou vezme postup', () => {
  const adresa = JSON.parse(readFileSync(new URL('../data/nastaveni.json', import.meta.url))).nova_adresa;
  assert.match(adresa, /^https:\/\/[^/?#]+\/$/, 'za adresu se připojuje kód');
  const stav = { level: 4, vstupni: null, hotove: { 3: { chyby: 1 } }, xp: 250, dny: ['2026-12-24'], posun: 0, testy: {} };
  const url = new URL(doOdkazu(adresa, stav));
  assert.equal(url.origin + url.pathname, adresa, 'postup je jen za #, na server nejde');
  const z = zKodu(zOdkazu(url.hash));
  assert.deepEqual([z.level, z.xp, z.dny, z.hotove], [4, 250, ['2026-12-24'], { 3: { chyby: 1 } }]);
  assert.equal(doOdkazu(adresa, { ...stav, level: 0 }), adresa, 'kdo ještě nezačal, nemá co přenášet');
  for (const h of ['', '#profil', '#testy/z1_lebka']) assert.equal(zOdkazu(h), null, h);
});
