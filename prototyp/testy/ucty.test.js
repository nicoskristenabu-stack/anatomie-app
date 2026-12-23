// Zkouší účty na serveru nanečisto: místo Cloudflare je tu úložiště v paměti. Spuštění z kořene repozitáře: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Ucet } from '../../server/ucet.js';
import { api, jmenoAKlic } from '../../server/api.js';
import { ocisti, slouc } from '../js/postup.js';

function server({ sPinem = true } = {}) {
  const s = { ted: 1e12, sPinem, ucty: new Map() }, data = new Map();
  s.data = data;
  const ucet = klic => {
    if (!s.ucty.has(klic)) s.ucty.set(klic, new Ucet({
      get: async () => structuredClone(data.get(klic)), put: async (_, x) => { data.set(klic, structuredClone(x)); }, deleteAll: async () => { data.delete(klic); }
    }, { sPinem: s.sPinem, ted: () => s.ted }));
    return s.ucty.get(klic);
  };
  s.volej = async (metoda, cesta, telo, token) => {
    const r = await api(new Request('https://priklad.test/api/' + cesta, { method: metoda, body: telo === undefined ? undefined : typeof telo === 'string' ? telo : JSON.stringify(telo), headers: token ? { authorization: 'Bearer ' + token } : {} }), { ucet, sPinem: s.sPinem });
    return [r.status, await r.json()];
  };
  s.vstup = (jmeno, pin, novy = false) => s.volej('POST', 'prihlaseni', { jmeno, pin, novy });
  s.zmenPin = x => { s.sPinem = x; s.ucty.clear(); }; // jako nové nasazení s jiným nastavením
  return s;
}
const P = (x = {}) => ocisti({ r: 0, l: 3, x: 200, p: 0, d: [355], v: null, h: { 1: 0, 2: 1 }, t: {}, ...x });

test('účet založený na jednom zařízení má na druhém stejný postup', async () => {
  const s = server(), [stav, a] = await s.vstup('Kosťa', '1234', true);
  assert.equal(stav, 200);
  assert.deepEqual(await s.volej('PUT', 'postup', P(), a.token), [200, { postup: P() }]);
  const [, b] = await s.vstup('  KOSŤA ', '1234');
  assert.equal(b.jmeno, 'Kosťa'); assert.deepEqual(b.postup, P()); assert.notEqual(a.token, b.token);
  await s.volej('PUT', 'postup', P({ l: 4, h: { 1: 0, 2: 1, 3: 0 } }), b.token);
  assert.equal((await s.volej('GET', 'postup', undefined, a.token))[1].postup.l, 4);
});

test('obsazené jméno, neznámé jméno a špatný PIN se poznají', async () => {
  const s = server(); await s.vstup('Kosťa', '1234', true);
  assert.deepEqual(await s.vstup('kosťa', '9999', true), [409, { chyba: 'obsazeno' }]);
  assert.deepEqual(await s.vstup('Nikdo', '1234'), [404, { chyba: 'neznam' }]);
  assert.equal(s.data.size, 1, 'neznámé jméno se nikam nezapíše');
  assert.deepEqual(await s.vstup('Kosťa', '9999'), [401, { chyba: 'pin' }]);
  for (const x of ['', 'a', 'x'.repeat(21), '...', '<b>Ahoj</b>', 'a\u202eb', null, 5]) assert.equal((await s.vstup(x, '1234', true))[1].chyba, 'jmeno', String(x));
  for (const x of ['', '123', '123456789', 'abcd', 1234, null]) assert.equal((await s.vstup('Nova', x, true))[1].chyba, 'format-pinu', String(x));
});

test('hádání PINu se po pěti pokusech zamkne, i když přijdou všechny najednou', async () => {
  const s = server(), [, a] = await s.vstup('Kosťa', '1234', true);
  const r = await Promise.all(Array.from({ length: 12 }, (_, i) => s.vstup('Kosťa', String(5000 + i))));
  assert.equal(r.filter(([x]) => x === 401).length, 4);
  assert.deepEqual(await s.vstup('Kosťa', '1234'), [429, { chyba: 'zamceno', minut: 15 }], 'zamčené je i pro správný PIN');
  assert.equal((await s.volej('GET', 'postup', undefined, a.token))[0], 200, 'přihlášené zařízení jede dál');
  s.ted += 15 * 60e3;
  for (let i = 0; i < 5; i++) await s.vstup('Kosťa', '0000');
  assert.equal((await s.vstup('Kosťa', '1234'))[1].minut, 30, 'podruhé dvakrát déle');
  s.ted += 30 * 60e3;
  assert.equal((await s.vstup('Kosťa', '1234'))[0], 200);
  assert.equal((await s.vstup('Kosťa', '9999'))[0], 401, 'po úspěchu se počítá znovu od začátku');
});

test('dvě založení stejného jména naráz: vyhraje jen jedno', async () => {
  const s = server(), r = await Promise.all([s.vstup('Kosťa', '1111', true), s.vstup('Kosťa', '2222', true)]);
  assert.deepEqual(r.map(([x]) => x).sort(), [200, 409]);
});

test('PIN ani přihlašovací číslo nejsou uložené čitelně', async () => {
  const s = server(), [, a] = await s.vstup('Kosťa', '48151623', true), ulozeno = JSON.stringify([...s.data]);
  assert.ok(!ulozeno.includes('48151623')); assert.ok(!ulozeno.includes(a.token.split(':')[1]));
});

test('bez platného přihlášení se k postupu nikdo nedostane', async () => {
  const s = server(), [, a] = await s.vstup('Kosťa', '1234', true), [, b] = await s.vstup('Jiná', '1234', true);
  const podvrh = a.token.split(':')[0] + ':' + b.token.split(':')[1];
  for (const t of [undefined, 'nesmysl', '%E0%A4%A:' + 'a'.repeat(64), podvrh]) for (const m of ['GET', 'PUT']) assert.equal((await s.volej(m, 'postup', m === 'PUT' ? P() : undefined, t))[0], 401, t);
  assert.equal((await s.volej('GET', 'cokoli', undefined, a.token))[0], 404);
});

test('odhlášení platí pro jedno zařízení, smazání účtu pro všechna', async () => {
  const s = server(), [, a] = await s.vstup('Kosťa', '1234', true), [, b] = await s.vstup('Kosťa', '1234');
  await s.volej('DELETE', 'prihlaseni', undefined, a.token);
  assert.equal((await s.volej('GET', 'postup', undefined, a.token))[0], 401);
  assert.equal((await s.volej('DELETE', 'ucet', undefined, b.token))[0], 200);
  assert.equal(s.data.size, 0);
  assert.equal((await s.vstup('Kosťa', '4321', true))[0], 200, 'jméno je zase volné');
});

test('nesmyslný nebo obří postup se neuloží', async () => {
  const s = server(), [, a] = await s.vstup('Kosťa', '1234', true); await s.volej('PUT', 'postup', P(), a.token);
  for (const x of ['', '{', 'null', '[]', '{"l":"5"}', JSON.stringify({ l: 1, x: 'a'.repeat(70000) })]) assert.equal((await s.volej('PUT', 'postup', x, a.token))[0], 400, x.slice(0, 20));
  assert.deepEqual((await s.volej('GET', 'postup', undefined, a.token))[1].postup, P());
});

test('PIN jde vypnout i zapnout, aniž by někdo přišel o postup', async () => {
  const s = server({ sPinem: false }), [, a] = await s.vstup('Kosťa');
  await s.volej('PUT', 'postup', P(), a.token);
  assert.deepEqual((await s.vstup('kosťa'))[1].postup, P());
  s.zmenPin(true);
  assert.deepEqual((await s.vstup('Kosťa', '1234'))[1].postup, P(), 'první PIN si účet zapamatuje');
  assert.equal((await s.vstup('Kosťa', '9999'))[0], 401);
  s.zmenPin(false);
  assert.equal((await s.vstup('Kosťa'))[0], 200);
});

test('na velikosti písmen a mezerách ve jménu nezáleží, na háčcích ano', () => {
  assert.equal(jmenoAKlic(' Jan  Novák ').klic, 'jan novák');
  assert.equal(jmenoAKlic('kosťa'.normalize('NFD')).klic, jmenoAKlic('KOSŤA').klic, 'háček může přijít jako zvláštní znak');
  assert.notEqual(jmenoAKlic('Kosta').klic, jmenoAKlic('Kosťa').klic);
});

test('spojení postupu ze dvou zařízení nic neztratí a nezáleží na pořadí', () => {
  const a = P({ l: 3, x: 300, d: [355, 356], h: { 1: 2, 2: 0 }, v: [10, 1, 5, 3, 2, 0], t: { z1_smery: [[40, 40, 1], null] } });
  const b = P({ l: 2, x: 250, d: [357, 355], h: { 1: 0, 3: 1, 46: 0 }, t: { z1_smery: [[45, 30, 3], [10, 10, 1]], z1_kost: [[50, 50, 1]] } });
  const c = slouc(a, b);
  assert.deepEqual(c, P({ l: 4, x: 300, d: [355, 356, 357], h: { 1: 0, 2: 0, 3: 1, 46: 0 }, v: [10, 1, 5, 3, 2, 0], t: { z1_smery: [[45, 30, 3], [10, 10, 1]], z1_kost: [[50, 50, 1]] } }));
  assert.equal(JSON.stringify(c), JSON.stringify(slouc(b, a)));
  assert.equal(JSON.stringify(c), JSON.stringify(slouc(c, b)), 'opakované uložení nic nezmění');
  assert.deepEqual(slouc(null, b), b);
});

test('začátek úplně od nuly přebije starý postup i na jiném zařízení', () => {
  const stary = P({ l: 20 }), znovu = P({ r: 1, l: 1, h: {} });
  assert.deepEqual(slouc(stary, znovu), znovu); assert.deepEqual(slouc(znovu, stary), znovu);
});
