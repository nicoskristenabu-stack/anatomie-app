// Kontroluje pravidla spojování dvojic provázky. Kreslení se zkouší v prohlížeči.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PRAZDNE, spoj, odpoj, klepnuti, dobre, delitelne } from '../js/provazky.js';

const V = 0, P = 1; // levá a pravá strana

test('na každém háčku visí nejvýš jeden provázek', () => {
  const s = spoj(spoj(PRAZDNE(), 0, 2), 1, 2);
  assert.deepEqual(s, [null, 2, null, null]);
  assert.deepEqual(spoj(s, 1, 3), [null, 3, null, null]);
});

test('odpojit jde z obou stran', () => {
  const s = [2, null, 0, null];
  assert.deepEqual(odpoj(s, V, 0), [null, null, 0, null]);
  assert.deepEqual(odpoj(s, P, 0), [2, null, null, null]);
  assert.deepEqual(odpoj(s, P, 3), s);
});

test('dvě klepnutí na opačných stranách spojí dvojici v libovolném pořadí', () => {
  let s = klepnuti({ spoje: PRAZDNE(), vybrano: null }, V, 1);
  assert.deepEqual(s, { spoje: PRAZDNE(), vybrano: [V, 1] });
  assert.deepEqual(klepnuti(s, P, 3), { spoje: [null, 3, null, null], vybrano: null });
  s = klepnuti({ spoje: PRAZDNE(), vybrano: null }, P, 0);
  assert.deepEqual(klepnuti(s, V, 2), { spoje: [null, null, 0, null], vybrano: null });
});

test('klepnutí na stejné straně výběr přesune, na totéž zruší', () => {
  const s = { spoje: PRAZDNE(), vybrano: [V, 1] };
  assert.deepEqual(klepnuti(s, V, 2).vybrano, [V, 2]);
  assert.equal(klepnuti(s, V, 1).vybrano, null);
});

test('spojenou dvojici jde přepojit jinam a dvěma klepnutími odpojit', () => {
  const s = { spoje: [2, null, null, null], vybrano: [V, 0] };
  assert.deepEqual(klepnuti(s, P, 1).spoje, [1, null, null, null]);
  assert.deepEqual(klepnuti(s, P, 2), { spoje: PRAZDNE(), vybrano: null });
});

test('spojení nic neprozradí o správnosti, tu zjistí až vyhodnocení', () => {
  assert.deepEqual(dobre([0, 2, 1, 3]), [true, false, false, true]);
  assert.deepEqual(dobre([0, null, 2, 3]), [true, false, true, true]);
});

test('vstupní stav se spojováním nemění', () => {
  const s = Object.freeze([null, null, null, null]);
  spoj(s, 0, 0); odpoj(s, V, 0); klepnuti({ spoje: s, vybrano: [V, 0] }, P, 0);
  assert.deepEqual(s, PRAZDNE());
});

test('dlouhá slova jdou rozdělit, krátká a značky zůstanou', () => {
  const m = '\u00ad';
  assert.ok(delitelne('*m. sternocleidomastoideus*').includes(m));
  assert.equal(delitelne('*m. sternocleidomastoideus*').replaceAll(m, ''), '*m. sternocleidomastoideus*');
  assert.equal(delitelne('hluboký sval pažní'), 'hluboký sval pažní');
  assert.ok(delitelne('*m. latissimus dorsi*').includes(m));
  for (const slovo of ['hrudojazylkový', 'spánkotemenní', 'stydkokonečníkový', 'latissimus', 'massetericus', 'subscapulares']) { // na kraji slova nezůstane jen písmeno nebo dvě
    const casti = delitelne(slovo).split(m);
    assert.ok(casti.length > 1 && casti[0].length >= 3 && casti.at(-1).length >= 3, casti.join('|'));
  }
});
