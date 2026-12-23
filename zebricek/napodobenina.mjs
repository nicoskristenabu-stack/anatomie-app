// Napodobenina tabulky Google: spustí Kod.gs v Node, aby šel žebříček zkoušet bez Googlu.
// V testech: spust(). Na počítači: node zebricek/napodobenina.mjs a do prototyp/data/soutez.json dočasně dát "server": "http://localhost:8001".
import fs from 'node:fs';
import http from 'node:http';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

export function spust({ ted = () => Date.now() } = {}) {
  const listy = {}, cache = {};
  class Datum extends Date { constructor(...a) { super(...(a.length ? a : [ted()])); } static now() { return ted(); } }
  const sloupec = p => p.charCodeAt(0) - 64;
  const rozsah = (l, r, s, v, d) => ({
    getValues: () => Array.from({ length: v }, (_, i) => Array.from({ length: d }, (_, j) => l.data[r - 1 + i]?.[s - 1 + j] ?? '')),
    setValues(h) { h.forEach((x, i) => x.forEach((y, j) => { (l.data[r - 1 + i] ??= [])[s - 1 + j] = y; })); return this; },
    setValue(x) { return this.setValues([[x]]); },
    setFontWeight() { return this; }, setNumberFormat() { return this; }
  });
  const list = nazev => {
    const l = { data: [] };
    return Object.assign(l, {
      getRange: (r, s, v = 1, d = 1) => typeof r === 'string' ? rozsah(l, 1, sloupec(r), 0, 0) : rozsah(l, r, s, v, d),
      getLastRow: () => l.data.length, getLastColumn: () => Math.max(0, ...l.data.map(x => x.length)),
      appendRow: x => l.data.push([...x]), setFrozenRows() {}, autoResizeColumns() {}
    });
  };
  const tabulka = { getSheetByName: n => listy[n] ?? null, insertSheet: n => (listy[n] = list(n)), getSpreadsheetTimeZone: () => 'Europe/Prague' };
  const kontext = vm.createContext({
    console: { log() {}, error: console.error }, Date: Datum,
    SpreadsheetApp: { getActiveSpreadsheet: () => tabulka, flush() {} },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, x) => { cache[k] = x; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, getUuid: () => crypto.randomUUID(),
      computeDigest: (a, t) => crypto.createHash(a).update(t, 'utf8').digest(), base64Encode: b => Buffer.from(b).toString('base64'),
      formatDate: (d, pasmo) => new Intl.DateTimeFormat('sv-SE', { timeZone: pasmo }).format(d)
    }
  });
  vm.runInContext(fs.readFileSync(new URL('Kod.gs', import.meta.url), 'utf8'), kontext);
  kontext.priprav();
  const nastav = (co, hodnota) => { listy['Nastavení'].data.find(r => r[0] === co)[1] = hodnota; };
  return { listy, nastav, kod: listy['Nastavení'].data[1][1], posli: p => JSON.parse(kontext.doPost({ postData: { contents: typeof p === 'string' ? p : JSON.stringify(p) } }).t), get: () => kontext.doGet().t };
}

/** HTTP server nad napodobeninou. */
export const naslouchej = (z, port = 0) => new Promise(hotovo => {
  const s = http.createServer((q, o) => {
    let telo = ''; q.on('data', d => { telo += d; }).on('end', () => {
      o.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'application/json' });
      o.end(q.method === 'POST' ? JSON.stringify(z.posli(telo)) : z.get());
    });
  }).listen(port, () => hotovo(s));
});

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const z = spust();
  z.nastav('Začátek prvního kola', new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(new Date()));
  await naslouchej(z, 8001);
  console.log(`Žebříček na http://localhost:8001, kód skupiny ${z.kod}, první kolo začalo dnes. Po vypnutí se vše smaže.`);
}
