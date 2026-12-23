// Kontroluje, jaký návod na přidání na plochu kdo uvidí. Spuštění z kořene repozitáře: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { zarizeni } from '../js/instalace.js';

const APPLE = 'AppleWebKit/605.1.15 (KHTML, like Gecko)';
const UA = {
  iphone: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Version/26.0 Mobile/15E148 Safari/604.1`,
  mac: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE} Version/26.0 Safari/605.1.15`,
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
  instagramIphone: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Mobile/22H20 Instagram 410.0.0.26.70`,
  messengerIphone: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Mobile/22H20 [FBAN/MessengerForiOS;FBAV/530.0]`,
  messengerAndroid: 'Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/145.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/530.0]'
};

test('telefony a počítače dostanou každý svůj návod', () => {
  assert.equal(zarizeni(UA.iphone, 5), 'iphone');
  assert.equal(zarizeni(UA.android, 5), 'android');
  assert.equal(zarizeni(UA.windows, 0), 'pocitac');
  assert.equal(zarizeni(UA.windows, 10), 'pocitac', 'notebook s dotykovým displejem');
  assert.equal(zarizeni(UA.mac, 0), 'mac');
  assert.equal(zarizeni(UA.macChrome, 0), 'pocitac');
});

test('iPad se hlásí jako Mac, pozná se podle dotyku', () => assert.equal(zarizeni(UA.mac, 5), 'iphone'));

test('prohlížeč uvnitř Messengeru nebo Instagramu na plochu přidávat neumí', () => {
  for (const x of ['instagramIphone', 'messengerIphone', 'messengerAndroid']) assert.equal(zarizeni(UA[x], 5), 'vlozeny', x);
});
