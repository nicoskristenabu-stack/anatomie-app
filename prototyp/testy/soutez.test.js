// Bodování, pořadí a společný žebříček (zebricek/Kod.gs spuštěný v napodobenině tabulky Google).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as v from '../js/vypocty.js';
import { spojeni, hraciKola, hraciUkazky } from '../js/zebricek.js';
import { soutezKola } from '../js/otazky.js';
import { spust, naslouchej } from '../../zebricek/napodobenina.mjs';

const soutez = JSON.parse(fs.readFileSync(new URL('../data/soutez.json', import.meta.url))), S = soutezKola(soutez, 1);
/** Tabulka s prvním kolem 4. až 8. ledna 2027 (pondělí až pátek), čas jde posouvat přes hodiny.ted. */
function tabulka(ted = '2027-01-04T10:00:00+01:00') {
  const hodiny = { ted }, z = spust({ ted: () => Date.parse(hodiny.ted) });
  z.nastav('Začátek prvního kola', '2027-01-04');
  const prihlas = (jmeno, pin = '1234', kod = z.kod) => z.posli({ co: 'prihlas', kod, jmeno, pin });
  const zapis = (klic, test, body, dalsi = {}) => z.posli({ co: 'zapis', kod: z.kod, klic, kolo: 1, test, body, spravne: Math.ceil(body / 5), cas: 100, ...dalsi });
  return { ...z, hodiny, prihlas, zapis };
}

test('každý test je nejvýš za 50 bodů, celé kolo za 150', () => {
  for (const k of soutez.kola) assert.deepEqual(k.testy.map(t => v.maxBodu(soutez, t)), [50, 50, 50], k.nazev);
});

test('rychlejší správná odpověď má víc bodů, špatná žádné', () => {
  assert.deepEqual([0, 10000, 10001, 20000, 20001, 30000, 30150].map(ms => v.bodyZaOdpoved(S, true, ms)), [5, 5, 4, 4, 3, 3, 3]);
  assert.equal(v.bodyZaOdpoved(S, false, 100), 0);
});

test('při shodě bodů rozhodnou správné odpovědi, pak čas; úplná shoda je společné místo', () => {
  const h = (jmeno, ...testy) => ({ jmeno, testy: testy.map(t => t && { body: t[0], spravne: t[1], cas: t[2] }) });
  const p = v.poradi(S, [h('A', [40, 9, 90], [10, 2, 50], null), h('B', [40, 10, 200], [10, 3, 90], null), h('C', [40, 9, 80], [10, 2, 50], null), h('D', [40, 9, 80], [10, 2, 50], null), h('E', null, null, null), h('F', [50, 10, 50], [1, 1, 200], null)]);
  assert.deepEqual(p.map(x => [x.misto, x.jmeno]), [[1, 'F'], [2, 'B'], [3, 'C'], [3, 'D'], [5, 'A'], [6, 'E']]);
});

test('ukázka odhaluje soupeře postupně podle dne', () => {
  const testu = den => hraciUkazky(S, {}, den).flatMap(h => h.testy).filter(Boolean).length;
  assert.ok(testu(1) < testu(3) && testu(3) < testu(5));
});

test('30 hráčů: všechny výsledky jsou v tabulce a pořadí sedí', () => {
  const t = tabulka(), cekam = [];
  for (let i = 0; i < 30; i++) {
    const { klic } = t.prihlas(`Hráč ${i + 1}`), body = [(i * 7) % 51, (i * 13) % 51, (i * 29) % 51];
    body.forEach((b, j) => assert.equal(t.zapis(klic, j + 1, b).chyba, undefined));
    cekam.push([`Hráč ${i + 1}`, body[0] + body[1] + body[2]]);
  }
  const data = t.prihlas('Hráč 1'), p = v.poradi(S, hraciKola(data, 1, 3, 'Hráč 1'));
  assert.equal(p.length, 30);
  assert.equal(p.filter(h => h.ja).length, 1);
  assert.deepEqual(Object.fromEntries(p.map(h => [h.jmeno, h.celkem])), Object.fromEntries(cekam));
  assert.ok(p.every((h, i) => !i || p[i - 1].celkem >= h.celkem));
});

test('jeden pokus: druhý začátek neprojde, ztracená odpověď ho nevezme', () => {
  const t = tabulka(), { klic } = t.prihlas('Jana'), start = (pokus, test = 1, kolo = 1) => t.posli({ co: 'start', kod: t.kod, klic, kolo, test, pokus });
  assert.deepEqual(start('pokus-aaaa').vysledky.map(x => [x.test, x.body]), [[1, null]]);
  assert.equal(start('pokus-aaaa').chyba, undefined, 'stejný pokus znovu');
  assert.equal(start('pokus-bbbb').chyba, 'pokus', 'jiné zařízení nebo smazaný prohlížeč');
  const [jana] = hraciKola(t.zapis(klic, 2, 10), 1, 3, 'Jana');
  assert.deepEqual([jana.testy.map(x => x?.body ?? null), !!jana.zacate[0]], [[null, 10, null], true]);
  assert.equal(t.zapis(klic, 1, 40).vysledky.length, 2, 'výsledek doplní řádek se začátkem');
  assert.equal(start('pokus-aaaa').chyba, 'pokus', 'po odevzdání už ne');
  assert.equal(start('pokus-cccc', 3, 2).chyba, 'pozde');
  t.hodiny.ted = '2027-01-09T00:01:00+01:00';
  assert.equal(start('pokus-cccc', 3).chyba, 'pozde', 'po půlnoci už test začít nejde');
});

test('limit na test stačí na všechny otázky a vejde se do deseti minut na dopsání', () => {
  for (const t of soutez.kola.flatMap(k => k.testy)) assert.ok(soutez.minutNaTest * 60 >= t.otazek * soutez.sekundNaOtazku && soutez.minutNaTest < 10, t.id);
});

test('platí první odevzdání, opakované poslání nic nezmění', () => {
  const t = tabulka(), { klic } = t.prihlas('Jana');
  t.zapis(klic, 1, 30);
  assert.deepEqual(t.zapis(klic, 1, 50).vysledky.map(x => x.body), [30]);
});

test('přihlášení: kód, PIN a jméno', () => {
  const t = tabulka(), a = t.prihlas('Jana');
  assert.equal(t.prihlas('Petr', '1234', 'SPATNE').chyba, 'kod');
  assert.equal(t.prihlas('jana', '9999').chyba, 'pin');
  assert.equal(t.prihlas(' JANA ').klic, a.klic, 'stejný hráč z druhého zařízení');
  assert.equal(t.prihlas('Petr', '12').chyba, 'pin_tvar');
  for (const x of ['=1+1', 'A', '12', '+420', 'x'.repeat(21), '<b>', '']) assert.equal(t.prihlas(x).chyba, 'jmeno', x);
  for (let i = 0; i < 5; i++) t.prihlas('Jana', '0000');
  assert.equal(t.prihlas('Jana').chyba, 'moc');
  assert.equal(t.posli({ co: 'stav', kod: t.kod, klic: 'cizi' }).chyba, 'klic');
  assert.ok(!JSON.stringify(t.posli({ co: 'stav', kod: t.kod, klic: a.klic })).includes(a.klic), 'klíče ostatních se neposílají');
});

test('zapomenutý PIN: po vymazání buňky platí nový', () => {
  const t = tabulka(), a = t.prihlas('Jana');
  t.listy['Hráči'].data[1][1] = '';
  assert.equal(t.prihlas('Jana', '5678').klic, a.klic);
  assert.equal(t.prihlas('Jana', '1234').chyba, 'pin');
});

test('body nad maximum a nesmysly tabulka odmítne', () => {
  const t = tabulka(), { klic } = t.prihlas('Jana');
  for (const [i, b] of [[1, 51], [1, -1], [1, 1.5], [1, '50'], [0, 10]]) assert.equal(t.zapis(klic, i, b).chyba, 'server');
  assert.equal(t.posli('tohle není JSON').chyba, 'server');
});

test('kolo jde od pondělí do pátku do půlnoci, pak je konečné pořadí a v pondělí začne další', () => {
  const t = tabulka('2027-01-03T23:59:00+01:00'), { klic, kolo } = t.prihlas('Jana');
  assert.deepEqual([kolo.faze, kolo.cislo, kolo.zacatek], ['pred', 1, '2027-01-04']);
  assert.equal(t.zapis(klic, 1, 10).chyba, 'pozde');
  const kdy = x => { t.hodiny.ted = x; const { kolo: k } = t.posli({ co: 'stav', kod: t.kod, klic }); return [k.cislo, k.faze, k.den]; };
  assert.deepEqual(kdy('2027-01-04T00:00:01+01:00'), [1, 'bezi', 1]);
  assert.deepEqual(kdy('2027-01-08T23:59:59+01:00'), [1, 'bezi', 5]);
  assert.deepEqual(kdy('2027-01-09T00:05:00+01:00'), [1, 'po', 6]);
  assert.equal(t.zapis(klic, 1, 10).chyba, undefined, 'deset minut na dopsání');
  t.hodiny.ted = '2027-01-09T00:10:01+01:00';
  assert.equal(t.zapis(klic, 2, 10).chyba, 'pozde');
  assert.deepEqual(kdy('2027-01-10T23:59:59+01:00'), [1, 'po', 7]);
  assert.deepEqual(kdy('2027-01-11T00:00:01+01:00'), [2, 'bezi', 1]);
  assert.equal(t.posli({ co: 'stav', kod: t.kod, klic }).vysledky.length, 1, 'minulé kolo je ještě vidět');
  assert.deepEqual(kdy('2027-03-29T12:00:00+02:00'), [13, 'bezi', 1], 'změna času kolo neposune');
});

test('aplikace mluví s tabulkou přes HTTP a výpadek pozná', async () => {
  const t = tabulka(), server = await naslouchej(t), adresa = `http://localhost:${server.address().port}`, z = spojeni(adresa);
  const hrac = { kod: t.kod, ...await z.prihlas(t.kod, 'Jana', '1234') };
  await z.zapis(hrac, 1, 2, { body: 44, spravne: 10, cas: 120, otazky: {} });
  assert.deepEqual((await z.stav(hrac)).vysledky, [{ kolo: 1, jmeno: 'Jana', test: 2, body: 44, spravne: 10, cas: 120 }]);
  await assert.rejects(z.prihlas('X', 'Jana', '1234'), { kod: 'kod' });
  await new Promise(r => { server.closeAllConnections(); server.close(r); });
  await assert.rejects(z.stav(hrac), { kod: 'spojeni' });
});
