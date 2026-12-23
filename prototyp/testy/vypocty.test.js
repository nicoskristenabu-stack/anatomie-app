// Kontroluje pravidla testů ke kapitolám. Spuštění z kořene repozitáře: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { kapitolaHotova, minutTestu, bodyZalozky } from '../js/vypocty.js';

const levely = (od, po) => Array.from({ length: po - od + 1 }, (_, i) => ({ level: od + i }));
const hotove = (od, po) => Object.fromEntries(levely(od, po).map(l => [l.level, { chyby: 0 }]));

test('testy se odemknou až po posledním levelu kapitoly', () => {
  assert.ok(!kapitolaHotova(levely(1, 14), { level: 14, hotove: hotove(1, 13) }));
  assert.ok(kapitolaHotova(levely(1, 14), { level: 15, hotove: hotove(1, 14) }));
  assert.ok(!kapitolaHotova(levely(15, 34), { level: 34, hotove: hotove(1, 33) }));
  assert.ok(kapitolaHotova(levely(15, 34), { level: 35, hotove: hotove(1, 34) }));
});

test('kapitola přeskočená vstupním testem se počítá jako hotová', () => {
  assert.ok(kapitolaHotova(levely(1, 14), { level: 15, hotove: {} }));
  assert.ok(!kapitolaHotova(levely(15, 34), { level: 15, hotove: {} }));
});

test('kapitola otevřená od začátku se odemkne i bez předchozích levelů', () => {
  assert.ok(!kapitolaHotova(levely(46, 53), { level: 3, hotove: hotove(46, 52) }));
  assert.ok(kapitolaHotova(levely(46, 53), { level: 3, hotove: hotove(46, 53) }));
});

test('body záložky jsou součet nejlepších výsledků a nenapsaný test je za 0', () => {
  assert.equal(bodyZalozky(undefined), 0);
  assert.equal(bodyZalozky([{ nej: 25 }, null, { nej: 30 }]), 55);
});

test('limit testu je na celé minuty nahoru', () => {
  assert.equal(minutTestu(6, 30), 3);
  assert.equal(minutTestu(6, 45), 5);
  assert.equal(minutTestu(20, 45), 15);
});
