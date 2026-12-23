// Kontroluje otázky tvořené z databáze. Spuštění z kořene repozitáře: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { nahoda, banka, otazkyLevelu, otazkyTestu, DRUHY } from '../js/otazky.js';

const json = cesta => JSON.parse(fs.readFileSync(new URL('../../' + cesta, import.meta.url)));
const databaze = json('databaze/anatomie.json'), osnova = json('osnova/osnova.json');
const nastaveni = json('prototyp/data/nastaveni.json'), testy = json('prototyp/data/testy.json');
const zkouska = json('prototyp/data/otazky-zkouska.json').otazky, vlastni = [...json('prototyp/data/otazky.json').otazky, ...zkouska], pohledy = json('poznavacka-3d/web/data/pohledy.json');

const b = banka(databaze, pohledy);
const polozka = Object.fromEntries(databaze.items.map(i => [i.id, i]));
const bezHvezd = t => t.replace(/\*/g, '');
const predci = id => { const v = []; for (let p = polozka[id]; p; p = polozka[p.parent]) v.push(p.id); return v; };
const celekACast = (x, y) => predci(x).includes(y) || predci(y).includes(x);

/** Všechny otázky, které banka umí vytvořit, z několika semínek, aby se vystřídaly špatné možnosti. */
const vsechny = ['a', 'b', 'c', 'd', 'e'].flatMap(s => {
  const r = nahoda(s);
  return databaze.items.flatMap(i => DRUHY.map(d => b.otazka(i.id, d, r, { nejmensiPlocha: nastaveni.nejmensiPlocha3D })).filter(Boolean));
});
const druhu = d => vsechny.filter(o => o.druh === d);
const level = (cislo, seminko = 'x', bez3D = false) => otazkyLevelu(cislo, { osnova, nastaveni, banka: b, vlastni, r: nahoda(seminko), bez3D });

test('stejné semínko dá stejná náhodná čísla, jiné jiná', () => {
  const rada = s => { const r = nahoda(s); return [r(), r(), r()]; };
  assert.deepEqual(rada('kolo 1'), rada('kolo 1'));
  assert.notDeepEqual(rada('kolo 1'), rada('kolo 2'));
});

test('každý druh otázky jde z databáze vytvořit', () => {
  for (const d of DRUHY) assert.ok(druhu(d).length > 50, `${d}: jen ${druhu(d).length}`);
});

test('otázka s možnostmi má čtyři různé možnosti', () => {
  for (const o of vsechny) assert.equal(new Set(o.moznosti).size, 4, `${o.id}: ${o.moznosti}`);
});

test('první možnost je správná odpověď z databáze', () => {
  const pole = { latinsky: 'latin_short', cesky: 'czech', utvar: 'czech', zacatek: 'origin', upon: 'insertion', funkce: 'latin_short', inervace: 'innervation', poznej: 'latin_short', najdi: 'latin_short' };
  for (const o of vsechny) assert.equal(bezHvezd(o.moznosti[0]), polozka[o.polozka][pole[o.druh]], o.id);
});

test('ptá se jen na položky vhodné ke zkoušení', () => {
  for (const o of vsechny) assert.ok(polozka[o.polozka].quiz, o.id);
});

test('špatná možnost je stejného typu a není celek ani část správné', () => {
  for (const o of vsechny) for (const s of o.spatne) {
    assert.equal(polozka[s].type, polozka[o.polozka].type, o.id);
    assert.ok(!celekACast(s, o.polozka), `${o.id}: ${s}`);
  }
});

test('neptá se na údaj, ve kterém se zdroje liší', () => {
  const sporne = { zacatek: ['m_zygomaticus_major', 'mm_intercostales_interni', 'm_rectus_abdominis', 'm_quadratus_lumborum', 'm_rhomboideus_major', 'm_rhomboideus_minor'],
    upon: ['mm_intercostales_interni', 'm_rectus_abdominis', 'm_quadratus_lumborum', 'm_serratus_posterior_superior'],
    funkce: ['m_obliquus_capitis_superior', 'm_adductor_longus', 'm_adductor_brevis'],
    inervace: ['m_procerus', 'm_scalenus_anterior', 'm_levator_ani', 'm_extensor_carpi_radialis_longus', 'm_flexor_pollicis_brevis', 'm_iliopsoas', 'm_psoas_major', 'm_psoas_minor', 'm_flexor_hallucis_brevis', 'mm_lumbricales_pedis'] };
  for (const [d, ids] of Object.entries(sporne)) for (const o of druhu(d)) {
    assert.ok(!ids.includes(o.polozka), o.id);
    assert.ok(!o.spatne.some(s => ids.includes(s)), `${o.id}: sporný údaj mezi možnostmi`);
  }
  assert.ok(druhu('funkce').some(o => o.polozka === 'm_rectus_abdominis'), 'na ostatní údaje se ptát má');
});

test('na český název, který je jen překlad, se neptá', () => {
  for (const o of druhu('cesky')) assert.equal(polozka[o.polozka].verification.czech_name, 'zdroj', o.id);
});

test('útvar, který má víc kostí, se nezkouší', () => {
  const nejasne = /condylus (medialis|lateralis)|processus (styloideus|frontalis|zygomaticus|spinosus)|lamina perpendicularis|facies auricularis/;
  for (const o of druhu('utvar')) assert.doesNotMatch(o.otazka, new RegExp(`\\*(${nejasne.source})\\*`), o.id);
  assert.ok(druhu('utvar').some(o => o.polozka === 'femur' && /trochanter|linea aspera|caput femoris|collum femoris|fossa intercondylaris/.test(o.otazka)));
});

test('špatná možnost neplatí pro správnou položku ani zčásti', () => {
  const spolu = (d, x, y) => vsechny.some(o => o.druh === d && o.polozka === x && o.spatne.includes(y));
  assert.ok(!spolu('inervace', 'm_biceps_femoris', 'm_fibularis_longus'), 'n. fibularis communis a superficialis');
  assert.ok(!spolu('inervace', 'm_soleus', 'm_abductor_hallucis'), 'n. tibialis a n. plantaris medialis');
  assert.ok(!spolu('upon', 'm_supraspinatus', 'm_subscapularis'), 'oba na hrbolech kosti pažní');
  assert.ok(!spolu('upon', 'm_erector_spinae', 'm_splenius_capitis'), 'oba i na lebku');
  assert.ok(!spolu('funkce', 'm_gluteus_medius', 'm_gluteus_minimus'), 'oba unožují');
  assert.ok(!spolu('funkce', 'm_brachialis', 'm_biceps_brachii'), 'oba ohýbají loket');
});

test('ve 3D se hledá jen to, co je na modelu vidět', () => {
  for (const o of druhu('najdi')) assert.ok(pohledy[o.polozka].plocha >= nastaveni.nejmensiPlocha3D, o.id);
  for (const o of druhu('poznej')) assert.ok(pohledy[o.polozka], o.id);
});

test('na modelu platí i klepnutí na část hledaného celku', () => {
  assert.ok(b.odpovida('m_vastus_medialis', 'm_quadriceps_femoris'));
  assert.ok(b.odpovida('costa_4', 'costae'));
  assert.ok(!b.odpovida('m_vastus_medialis', 'm_rectus_femoris'));
  assert.ok(!b.odpovida('tibia', 'fibula'));
});

test('hledaná část není v obraze sama', () => {
  for (const o of druhu('najdi')) { const ok = b.okoli(o.polozka); assert.ok(ok.includes(o.polozka) && ok.length >= 3, `${o.id}: ${ok}`); }
});

test('záběr u hledání zůstane u stejné části těla', () => {
  assert.ok(!b.okoli('ossa_metacarpi').includes('humerus'));
  assert.ok(b.okoli('ossa_metacarpi').includes('os_capitatum'));
  assert.ok(!b.okoli('talus').includes('femur'));
  assert.ok(b.okoli('m_biceps_femoris').includes('m_vastus_lateralis'));
  assert.ok(!b.okoli('m_biceps_femoris').includes('m_iliopsoas'));
});

test('každý level má dost otázek a žádná se neopakuje', () => {
  for (const l of osnova.levely) for (const bez3D of [false, true]) for (const s of ['1', '2', '3']) {
    const o = level(l.level, s, bez3D);
    assert.equal(new Set(o.map(x => x.id)).size, o.length, `level ${l.level}: opakování`);
    assert.ok(o.length >= 5 && o.length <= l.postup.otazek, `level ${l.level}: ${o.length} otázek`);
  }
});

test('level s konkrétními kostmi a svaly má plný počet otázek podle osnovy', () => {
  for (const l of osnova.levely.filter(x => x.polozky.length > 3 || x.tema === 'souhrn')) assert.equal(level(l.level).length, l.postup.otazek, `level ${l.level}`);
});

test('levely orgánů a soustav mají plný počet otázek a jen ručně psané', () => {
  const faze = nastaveni.faze.find(f => f.volne), levely = osnova.levely.filter(l => l.faze === faze.id);
  assert.ok(levely.length);
  for (const l of levely) for (const s of ['1', '2', '3']) {
    const o = level(l.level, s);
    assert.equal(o.length, l.postup.otazek, `level ${l.level}`);
    assert.ok(o.every(x => vlastni.some(y => y.id === x.id)), `level ${l.level}`);
  }
});

test('v levelu se tatáž otázka nesejde z databáze i ze zkouškového testu', () => {
  for (const s of ['1', '2', '3', '4', '5', '6']) for (const l of osnova.levely) {
    const klice = level(l.level, s).filter(o => o.polozka).map(o => `${o.polozka}.${o.id.startsWith('zk_') || !o.id.includes('.utvar') ? o.druh : o.id}`);
    assert.equal(new Set(klice).size, klice.length, `level ${l.level}: ${klice}`);
  }
});

test('level se ptá jen na své učivo', () => {
  for (const l of osnova.levely.filter(x => x.polozky.length)) {
    const okruh = new Set(l.oblasti ? osnova.levely.filter(x => x.level < l.level).flatMap(x => x.polozky).concat(l.polozky) : l.polozky);
    for (const o of level(l.level)) for (const p of o.typ === 'pary' ? o.polozky ?? [] : [o.polozka].filter(Boolean)) assert.ok(okruh.has(p), `level ${l.level}: ${p}`);
  }
});

test('základní levely nezkoušejí úpony ani inervaci', () => {
  for (const l of osnova.levely.filter(x => x.faze === 1)) for (const o of level(l.level)) assert.ok(!['zacatek', 'upon', 'inervace'].includes(o.druh), `level ${l.level}: ${o.id}`);
});

test('bez 3D nejsou v levelu 3D otázky a s 3D nejsou hned první dvě', () => {
  for (const l of osnova.levely) {
    assert.ok(!level(l.level, 'y', true).some(o => o.typ === 'model'));
    assert.ok(!level(l.level, 'y').slice(0, 2).some(o => o.typ === 'model'));
  }
  assert.ok(level(5).some(o => o.typ === 'model'));
});

test('dvojice v přiřazování jsou navzájem zaměnitelné jen jedním způsobem', () => {
  let n = 0;
  for (const l of osnova.levely) for (const s of ['1', '2', '3']) for (const o of level(l.level, s).filter(x => x.typ === 'pary')) {
    n++;
    assert.equal(o.pary.length, 4, o.id);
    for (const sl of [0, 1]) assert.equal(new Set(o.pary.map(p => p[sl])).size, 4, o.id);
  }
  assert.ok(n > 20, `jen ${n}`);
});

/** Testy v pořadí, jak jdou za sebou, i s učivem a počtem otázek. */
const castiKapitoly = k => k.zalozky.flatMap(z => z.casti.map((c, i) => ({ klic: `${z.id}/${i}`, zaver: !(c.levely ?? z.levely), levely: c.levely ?? z.levely ?? osnova.levely.filter(l => l.faze === k.faze).map(l => l.level), otazek: c.bodu / testy.bodyZaOtazku })));
const slozTest = (c, { seminko = '1', videne = {}, bez3D = false } = {}) => otazkyTestu(c.levely, c.otazek, { osnova, nastaveni, banka: b, vlastni, r: nahoda(`${c.klic}/${seminko}`), videne, bez3D });
const kazdyTest = testy.kapitoly.flatMap(castiKapitoly);

test('každá kapitola má 10 záložek a každá záložka 100 bodů', () => {
  assert.deepEqual(testy.kapitoly.map(k => k.faze), nastaveni.faze.map(f => f.id));
  const ids = testy.kapitoly.flatMap(k => k.zalozky.map(z => z.id));
  assert.equal(new Set(ids).size, 40);
  for (const k of testy.kapitoly) {
    assert.equal(k.zalozky.length, 10);
    for (const z of k.zalozky) {
      assert.equal(z.casti.reduce((a, c) => a + c.bodu, 0), 100, z.id);
      for (const c of z.casti) assert.equal(c.bodu % testy.bodyZaOtazku, 0, z.id);
    }
  }
});

test('testy kapitoly zkoušejí všechny její levely a žádné jiné', () => {
  for (const k of testy.kapitoly) {
    const casti = castiKapitoly(k), levely = osnova.levely.filter(l => l.faze === k.faze).map(l => l.level), souhrny = osnova.levely.filter(l => l.tema === 'souhrn').map(l => l.level);
    assert.deepEqual([...new Set(casti.flatMap(c => c.levely))].sort((x, y) => x - y), levely);
    const bezZaveru = casti.filter(c => !c.zaver).flatMap(c => c.levely);
    for (const l of levely) assert.ok(bezZaveru.includes(l) || souhrny.includes(l), `level ${l} zkouší jen závěrečný test`);
  }
});

test('test má plný počet otázek, nejde u něj hádat a otázky si nenapovídají', () => {
  for (const c of kazdyTest) for (const bez3D of [false, true]) for (const seminko of ['1', '2', '3']) {
    const o = slozTest(c, { seminko, bez3D }), modelu = o.filter(x => x.typ === 'model');
    assert.equal(o.length, c.otazek, c.klic);
    assert.equal(new Set(o.map(x => x.id)).size, c.otazek, c.klic);
    for (const x of o) { assert.ok(['volba', 'model'].includes(x.typ), x.id); assert.equal(x.moznosti.length, 4, x.id); }
    assert.ok(modelu.length <= (bez3D ? 0 : c.otazek / 3), `${c.klic}: ${modelu.length} otázek na modelu`);
    assert.ok(!o.slice(0, 2).some(x => x.typ === 'model'), `${c.klic}: model hned na začátku`);
    const nazvy = o.filter(x => x.polozka && ['latinsky', 'cesky'].includes(x.druh)).map(x => x.polozka);
    if (!bez3D) assert.equal(new Set(nazvy).size, nazvy.length, `${c.klic}: tentýž název latinsky i česky`);
  }
});

test('když se testy kapitoly píšou popořadě, žádná otázka se neopakuje', () => {
  for (const k of testy.kapitoly) {
    const videne = {};
    for (const c of castiKapitoly(k)) for (const o of slozTest(c, { videne })) {
      assert.ok(!videne[o.id], `${c.klic}: ${o.id}`);
      videne[o.id] = 1;
    }
  }
});

test('opakovaný test bere nejdřív otázky, které ještě nebyly', () => {
  for (const c of kazdyTest) {
    const prvni = slozTest(c), videne = Object.fromEntries(prvni.map(o => [o.id, 1])), druhy = slozTest(c, { seminko: '2', videne });
    assert.ok(druhy.filter(o => !videne[o.id]).length >= Math.min(5, c.otazek), c.klic);
  }
});

test('ručně psané otázky mají platný level a správný tvar', () => {
  const cisla = new Set(osnova.levely.map(l => l.level)), ids = new Set();
  for (const o of vlastni) {
    assert.ok(!ids.has(o.id), o.id); ids.add(o.id);
    assert.ok(['volba', 'anone', 'pary'].includes(o.typ), o.id);
    if (o.typ === 'volba') assert.equal(new Set(o.moznosti).size, 4, o.id);
    if (o.typ === 'anone') assert.equal(typeof o.pravda, 'boolean', o.id);
    if (o.polozka) assert.ok(polozka[o.polozka] && DRUHY.includes(o.druh), o.id);
    if (o.tema !== 'vstupni') { assert.ok(o.levely.length, `${o.id} nemá level`); assert.ok(o.levely.every(l => cisla.has(l)), o.id); }
  }
});

test('vstupní test v aplikaci odpovídá osnově', () => {
  const v = vlastni.filter(o => o.tema === 'vstupni');
  assert.equal(v.length, osnova.vstupni_test.otazky.length);
  v.forEach((o, i) => {
    const z = osnova.vstupni_test.otazky[i];
    assert.equal(bezHvezd(o.otazka), z.otazka);
    assert.equal(bezHvezd(o.moznosti[0]), z.moznosti[z.spravna]);
  });
});
