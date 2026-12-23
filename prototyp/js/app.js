import * as v from './vypocty.js';
import { nahoda, banka, otazkyLevelu, otazkyTestu, soutezKola } from './otazky.js';
import { PRAZDNE, dobre, delitelne, provazky } from './provazky.js';
import { nacti3D, umisti3D, autoriModelu } from './model3d.js';

const $ = (s, k = document) => k.querySelector(s);
const main = $('#obsah'), lista = $('#lista'), menu = $('#menu'), staty = $('#staty');
const KOREN = new URL('../../', import.meta.url); // soubory se načítají od kořene repozitáře
const KLIC = 'anatomie-prototyp-1', VERZE = 3;
const NOVY = () => ({ verze: VERZE, kolo: 1, level: 0, vstupni: null, hotove: {}, xp: 0, dny: [], posun: 0, soutez: null, kviz: null });

let L, O, Z, SOUTEZ, S, H, DB, B, stav, obrazovka = 'cesta', hodiny, levelKonec = null;
let bez3D = false, naModelu = null; // 3D nejde spustit; otázka, kterou model právě ukazuje

/* ---------- drobnosti ---------- */
const esc = t => String(t).replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
const text = t => esc(t).replace(/\b(mm?|n|nn)\. (?=\S)/g, '$1.\u00a0').replace(/\*([^*]+)\*/g, '<i lang="la">$1</i>'); // *latinsky*
const cislo = n => n.toLocaleString('cs-CZ');
const dnes = () => v.den(stav.posun);
const uloz = () => { try { localStorage.setItem(KLIC, JSON.stringify(stav)); } catch { /* soukromé okno: jen v paměti */ } };
function nacti() {
  let u; try { u = JSON.parse(localStorage.getItem(KLIC)); } catch { /* nic uloženého */ }
  if (u && u.verze !== VERZE) Object.assign(u, { verze: VERZE, soutez: null, kviz: u.verze === 2 && u.kviz?.druh !== 'soutez' ? u.kviz : null }); // verze 1 měla jiné otázky, verze 2 jiné soutěžní testy; postup zůstává
  const k = u?.kviz;
  if (k?.pary) { k.spoje = k.faze === 'zpetna' ? [0, 1, 2, 3] : PRAZDNE(); delete k.pary; } // rozdělané přiřazování ze starší verze
  return { ...NOVY(), ...u };
}
const aktivniDen = () => { if (!stav.dny.includes(dnes())) stav.dny.push(dnes()); };
const maxLevel = () => L.levely.length;
const volny = l => L.faze.find(f => f.id === l.faze).volne; // level otevřený od začátku, nečeká na předchozí
const nastavKolo = () => { S = soutezKola(SOUTEZ, stav.kolo); };

const PLAMEN = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M11 1c1 5 7 7 7 14a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 2 4 2-2 3-5 3-10Z" fill="#ffc53d" stroke="#0c2f34" stroke-width="1.5"/></svg>';
const FAJFKA = '<svg class="fajfka" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 6L20 6"/></svg>';

const avatar = poza => `<img src="${KOREN}prototyp/avatar/${poza}.svg" alt="" width="300" height="364">`;
function mluv(klic, co = {}, tridy = '') {
  const h = typeof klic === 'string' ? H[klic] : klic;
  return `<div class="mluvi ${tridy}">${avatar(h.poza)}<p class="bublina">${text(h.text.replace(/\{(\w+)\}/g, (_, k) => co[k] ?? ''))}</p></div>`;
}

function tyden() {
  const d = dnes(), pondeli = v.plusDny(d, -((v.datum(d).getDay() + 6) % 7));
  return `<div class="tyden">${['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map((n, i) => {
    const x = v.plusDny(pondeli, i), ano = stav.dny.includes(x);
    return `<div class="${ano ? 'ano' : ''} ${x === d ? 'dnes' : ''}">${n}<b title="${ano ? 'splněno' : 'nesplněno'}">${ano ? PLAMEN : ''}</b></div>`;
  }).join('')}</div>`;
}

/* ---------- navigace ---------- */
const ZALOZKY = { cesta: 'Levely', soutez: 'Soutěž', poznavacka: 'Poznávačka', profil: 'Profil' };

function vykresli(fokus = false) {
  clearInterval(hodiny);
  const faze = stav.kviz ? 'kviz' : levelKonec ? 'konec' : !stav.level ? 'vitej' : obrazovka;
  document.body.className = faze;
  lista.hidden = !ZALOZKY[faze];
  if (ZALOZKY[faze]) {
    menu.innerHTML = Object.entries(ZALOZKY).map(([k, n]) => `<button data-jdi="${k}" ${k === faze ? 'aria-current="page"' : ''}>${n}</button>`).join('');
    const s = v.streak(stav.dny, dnes());
    staty.innerHTML = `<span title="Streak: ${v.tvar(s, 'den', 'dny', 'dní')} v řadě">${PLAMEN}${s}</span><span title="Zkušenosti">${cislo(stav.xp)} XP</span>`;
  }
  ({ kviz: kresliKviz, konec: kresliKonec, vitej: kresliVitej, cesta: kresliCestu, soutez: kresliSoutez, poznavacka: kresliPoznavacku, profil: kresliProfil })[faze]();
  if (fokus) { main.focus({ preventScroll: true }); scrollTo(0, 0); }
}

/* ---------- první spuštění ---------- */
function kresliVitej() {
  main.innerHTML = `<section class="uvod">${mluv('vitej', {}, 'nad')}<div>
<h1>Kolik anatomie už umíš?</h1>
<ul class="fakta"><li>${v.tvar(O.filter(o => o.tema === 'vstupni').length, 'otázka', 'otázky', 'otázek')}, bez časového limitu</li><li>Výsledek určí, na kterém levelu začneš</li><li>Špatná odpověď ubírá bod, tlačítko Nevím ne</li></ul>
<button class="tl" data-akce="vstupni">Začít vstupní test</button>
<button class="odkaz" data-akce="odnuly">Začínám od nuly, chci level 1</button></div></section>`;
}

/* ---------- cesta levelů ---------- */
const OBRATEL = ['M80 30C60 23 42 27 24 19C12 14 2 21 5 30C8 40 24 38 36 41C52 45 64 47 80 47C96 47 108 45 124 41C136 38 152 40 155 30C158 21 148 14 136 19C118 27 100 23 80 30Z', // příčné výběžky
  'M50 18C46 2 52-2 58-2C65-2 69 3 67 18ZM110 18C114 2 108-2 102-2C95-2 91 3 93 18Z', // kloubní výběžky
  'M42 14C60 8 100 8 118 14C123 16 123 20 121 25C115 37 115 49 121 61C123 67 123 72 118 74C100 80 60 80 42 74C37 72 37 67 39 61C45 49 45 37 39 25C37 20 37 16 42 14Z'] // tělo
  .map(d => `<path d="${d}"/>`).join('');

function obratle(levely) {
  return `<ol>${levely.map(lev => {
    const { level: l, nazev } = lev;
    const x = n => Math.round(Math.sin(n * .72) * 46), r = n => Math.round(Math.cos(n * .72) * -9);
    const druh = l === stav.level ? 'ted' : stav.hotove[l] ? 'hotov' : l < stav.level ? 'preskocen' : volny(lev) ? 'volny' : 'zamek';
    const popis = { ted: 'aktuální', hotov: 'hotový', preskocen: 'přeskočený vstupním testem', volny: 'otevřený', zamek: 'zamčený' }[druh];
    return `<li class="${x(l) > 0 ? 'vlevo' : 'vpravo'}" style="--x:${x(l) / 16}rem;--r:${r(l)}deg;--x2:${(x(l) + x(l + 1)) / 32}rem;--r2:${r(l + .5)}deg"><button class="obratel ${druh}" ${druh === 'zamek' ? 'aria-disabled="true"' : `data-level="${l}"`} aria-label="Level ${l}, ${esc(nazev)}, ${popis}" title="${popis}"><svg viewBox="0 0 160 84" aria-hidden="true">${OBRATEL}</svg><span>${l}${druh === 'hotov' ? FAJFKA : ''}</span></button><p aria-hidden="true">${esc(nazev)}</p></li>`;
  }).join('')}</ol>`;
}
const usek = levely => L.faze.map(f => [f, levely.filter(l => l.faze === f.id)]).filter(([, l]) => l.length)
  .map(([f, l]) => { const c = L.levely.filter(x => x.faze === f.id); return `<h2 id="faze-${f.id}" tabindex="-1">${esc(f.nazev)}<small>levely ${c[0].level} až ${c.at(-1).level}${f.volne ? ', otevřené hned' : ''}</small></h2>${obratle(l)}`; }).join('');

function kresliCestu() {
  const konec = stav.level > maxLevel(), ted = L.levely[Math.min(stav.level, maxLevel()) - 1];
  const s = v.streak(stav.dny, dnes());
  const hlaska = konec ? 'doma_konec' : stav.dny.includes(dnes()) ? 'doma_hotovo' : !stav.dny.length ? 'doma_prvni' : s > 1 ? 'doma_ohrozeny' : 'doma_ceka';
  const volna = L.faze.find(f => f.volne && !volny(ted)); // odkaz dolů na levely, které nečekají na ostatní
  const pred = L.levely[ted.level - 2], od = pred?.faze === ted.faze ? pred.level : ted.level; // nad aktuálním levelem je vidět nejvýš ten předchozí
  main.innerHTML = `<div class="domov"><aside class="panel">
${mluv(hlaska, { nazev: ted.nazev, streak: v.tvar(s, 'den', 'dny', 'dní') }, 'nad')}
${konec ? '' : `<button class="tl" data-level="${stav.level}">Spustit level ${stav.level}</button>`}
${volna && !konec ? `<button class="odkaz" data-akce="volne" data-faze="${volna.id}">${esc(volna.nazev)}: otevřené hned</button>` : ''}
<div><h3>${s ? `Streak: ${v.tvar(s, 'den', 'dny', 'dní')} v řadě` : 'Streak začne prvním hotovým levelem'}</h3>${tyden()}</div></aside>
<section class="pater" aria-label="Cesta levelů">
${od > 1 ? `<details class="drive"><summary>${od === 2 ? 'Předchozí level 1' : `Předchozí levely 1 až ${od - 1}`}</summary>${usek(L.levely.slice(0, od - 1))}</details>` : ''}
${usek(L.levely.slice(od - 1))}</section></div>`;
}

/* ---------- kvíz: vstupní test, level i soutěž ---------- */
function spustKviz(druh, klic, otazky) {
  if (!bez3D && otazky.some(o => o.typ === 'model')) nacti3D(DB); // ať je model připravený, než na něj dojde
  stav.kviz = { druh, klic, otazky: Object.fromEntries(otazky.map(o => [o.id, o])), fronta: otazky.map(o => o.id), celkem: otazky.length, i: 0, odpovedi: [], faze: 'otazka', zacatek: Date.now() };
  levelKonec = null;
  pripravOtazku(); uloz(); vykresli(true);
}
const otazkaTed = () => stav.kviz.otazky[stav.kviz.fronta[stav.kviz.i]];
function pripravOtazku() {
  const k = stav.kviz, o = otazkaTed();
  k.faze = 'otazka'; k.zacatek = Date.now(); k.volba = null;
  k.michani = o.moznosti ? v.zamichej([0, 1, 2, 3]) : o.typ === 'pary' ? [v.zamichej([0, 1, 2, 3]), v.zamichej([0, 1, 2, 3])] : null;
  k.spoje = o.typ === 'pary' ? PRAZDNE() : null;
}
const spustLevel = l => spustKviz('level', l, otazkyLevelu(l, { osnova: L.osnova, nastaveni: L, banka: B, vlastni: O, r: Math.random, bez3D }));
const spustVstupni = () => spustKviz('vstupni', null, O.filter(o => o.tema === 'vstupni'));
const spustTest = id => spustKviz('soutez', id, otazkyTestu(S.testy.find(t => t.id === id), { banka: B, zkouska: Z, r: nahoda(`${S.nazev}/${stav.kolo}/${id}`) })); // v jednom kole mají všichni stejné otázky

function kresliKviz() {
  const k = stav.kviz, o = otazkaTed(), zpetna = k.faze === 'zpetna', posl = zpetna ? k.odpovedi.at(-1) : null;
  const splneno = k.druh === 'level' ? new Set(k.odpovedi.filter(x => x.ok).map(x => x.id)).size : k.i;
  let telo = '';
  if (o.typ === 'model') telo += '<div class="model"></div>';
  if (o.druh === 'najdi') telo += zpetna ? '' : '<button class="tl" data-akce="potvrdit" disabled>Klepni na model a potvrď</button>';
  else if (o.typ !== 'pary') {
    const vol = o.typ === 'anone' ? [['Pravda', o.pravda], ['Nepravda', !o.pravda]].map(([t, ok], i) => ({ t, ok, i })) : k.michani.map(i => ({ t: o.moznosti[i], ok: i === 0, i }));
    telo += `<div class="moznosti">${vol.map((m, n) => `<button data-volba="${m.i}" ${zpetna || o.typ === 'model' ? 'disabled' : ''} class="${!zpetna ? '' : m.ok ? 'ano' : k.volba === m.i ? 'ne' : 'mimo'}"><b aria-hidden="true">${'ABCD'[n]}</b><span>${text(delitelne(m.t, 17))}</span></button>`).join('')}</div>`;
  } else {
    const karta = (strana, i) => `<button data-strana="${strana}" data-i="${i}"><span>${text(delitelne(o.pary[i][strana]))}</span></button>`;
    telo += `<p class="rada">${!zpetna ? 'Klepni na pojem a pak na ten, ke kterému patří. Provázek můžeš i natáhnout.' : posl.ok ? 'Všechny provázky drží.' : 'Zelené provázky sedí, červené ne.'}</p>
<div class="pary"><svg class="lana" aria-hidden="true"></svg>${k.michani[0].map((i, n) => karta(0, i) + karta(1, k.michani[1][n])).join('')}</div>${zpetna ? '' : '<button class="tl" data-akce="vyhodnotit">Vyhodnotit</button>'}`;
  }
  const poza = zpetna ? k.hlaska.poza : o.typ === 'model' ? 'ukazuje' : k.i % 2 ? 'premysli' : 'uci';
  const limit = S.sekundNaOtazku * 1000;
  const hlava = k.druh === 'soutez'
    ? `<div class="kviz-hlava cas"><span>${k.i + 1} z ${k.celkem}</span><div class="prubeh"><i id="cas-pruh"></i></div><b id="cas-cislo" role="timer"></b></div>`
    : `<div class="kviz-hlava"><button data-akce="zavrit" aria-label="Ukončit">×</button><div class="prubeh" role="progressbar" aria-valuenow="${splneno}" aria-valuemax="${k.celkem}"><i style="width:${splneno / k.celkem * 100}%"></i></div><span>${k.druh === 'level' ? 'Level ' + k.klic : `${k.i + 1} z ${k.celkem}`}</span></div>`;
  main.innerHTML = `<div class="kviz-obal">${hlava}<section class="otazka o-${o.typ === 'model' || o.typ === 'pary' ? o.typ : 'volba'}"><div class="mluvi">${avatar(poza)}<div class="bublina"><h1>${text(delitelne(o.otazka, 17))}</h1></div></div>${telo}
${k.druh === 'vstupni' ? '<button class="odkaz nevim" data-akce="nevim">Nevím</button>' : ''}</section>
${zpetna ? `<div class="zpetna ${posl.ok ? 'ano' : 'ne'}" role="status"><div><div><strong>${text(k.hlaska.text)}</strong>${o.typ === 'pary' ? opravaPar(o, k.spoje) : ''}<p>${omyl(o, posl)}${text(o.vysvetleni || '')}</p></div><button class="tl" data-akce="dal">Pokračovat</button></div></div>` : '<div></div>'}</div>`;
  if (zpetna) $('[data-akce=dal]').focus({ preventScroll: true });
  if (o.typ === 'model') ukazModel(o, k, zpetna);
  if (o.typ === 'pary') {
    const hotovo = spoje => { const b = $('[data-akce=vyhodnotit]'); if (b) b.disabled = spoje.includes(null); };
    provazky($('.pary'), { spoje: k.spoje, hotovo: zpetna, zmena(spoje) { k.spoje = spoje; hotovo(spoje); uloz(); } });
    hotovo(k.spoje);
  }
  if (k.druh === 'soutez') {
    const tik = () => {
      const zb = Math.max(0, limit - (Date.now() - k.zacatek));
      $('#cas-pruh').style.width = zb / limit * 100 + '%';
      $('#cas-cislo').textContent = Math.ceil(zb / 1000);
      if (!zb) odpovez(false, null);
    };
    hodiny = setInterval(tik, 200); tik();
  }
}

/** Po vyhodnocení provázků řekne, kolik jich sedělo a kam patřily ty špatné. */
function opravaPar(o, spoje) {
  const ok = dobre(spoje), spatne = o.pary.filter((_, i) => !ok[i]);
  return spatne.length ? `<p>Správně ${ok.length - spatne.length} ze ${ok.length}. Patří k sobě:</p><ul>${spatne.map(([a, b]) => `<li>${text(a)}: ${text(b)}</li>`).join('')}</ul>` : '';
}
/** Po špatném klepnutí na model řekne, co to bylo. */
function omyl(o, odpoved) {
  const p = o.druh === 'najdi' && !odpoved.ok && B.podleId[odpoved.volba];
  return p ? `Tohle je ${text(`*${p.latin_short}*`)}, česky ${esc(p.czech)}. Hledaná část svítí zeleně: ` : '';
}
/** Ukáže v otázce 3D model. Když se nenačte, otázka se změní na výběr z názvů. */
async function ukazModel(o, k, zpetna) {
  const misto = $('.model'), klic = `${o.id}/${k.zacatek}`;
  umisti3D(misto);
  const p = await nacti3D(DB);
  if (!misto.isConnected) return; // mezitím se šlo dál
  if (!p) { bez3D = true; bezModelu(k); uloz(); return vykresli(); }
  main.querySelectorAll('.moznosti button').forEach(b => { b.disabled = zpetna; });
  if (naModelu !== klic) p.kviz({ typ: o.druh, id: o.polozka, okoli: B.okoli(o.polozka), pri(id) {
    const b = $('[data-akce=potvrdit]');
    b.disabled = false; b.textContent = 'Potvrdit výběr'; b.dataset.zvoleno = id;
  } });
  naModelu = klic;
  if (zpetna) p.vyhodnot(k.odpovedi.at(-1).ok, o.druh === 'najdi' ? k.volba : null);
}
function bezModelu(k) {
  for (const o of Object.values(k.otazky)) if (o.typ === 'model') Object.assign(o, { typ: 'volba', druh: 'latinsky', otazka: o.nahradni });
}

function odpovez(ok, volba) {
  const k = stav.kviz, o = otazkaTed();
  if (k.faze !== 'otazka') return;
  clearInterval(hodiny);
  const ms = Date.now() - k.zacatek;
  k.volba = volba;
  k.odpovedi.push({ id: o.id, ok, volba, ...(k.druh === 'soutez' ? { body: v.bodyZaOdpoved(S, ok, ms) } : {}) });
  if (k.druh === 'level') {
    if (!ok) k.fronta.push(o.id); // chyba se vrátí na konci levelu
    k.faze = 'zpetna';
    const h = ok ? H.spravne : H.spatne;
    k.hlaska = h[k.i % h.length];
    uloz(); vykresli();
  } else dalsi();
}

function dalsi() {
  const k = stav.kviz;
  const driv = k.druh === 'vstupni' && v.konciDriv(L.vstupni, k.odpovedi);
  if (++k.i < k.fronta.length && !driv) { pripravOtazku(); uloz(); vykresli(true); return; }
  stav.kviz = null;
  if (k.druh === 'vstupni') {
    const body = v.bodyTestu(L.vstupni, k.odpovedi), pocet = f => k.odpovedi.filter(f).length;
    stav.vstupni = { body, level: v.levelZBodu(L.pasma, body), spravne: pocet(x => x.ok), spatne: pocet(x => !x.ok && x.volba !== null), nevim: pocet(x => x.volba === null), driv };
    stav.level = stav.vstupni.level;
    levelKonec = { druh: 'vstupni' };
  } else if (k.druh === 'level') {
    const prvni = new Map();
    k.odpovedi.forEach(x => prvni.has(x.id) || prvni.set(x.id, x.ok));
    const napoprve = [...prvni.values()].filter(Boolean).length, xp = napoprve * L.xpZaOtazku;
    stav.xp += xp; stav.hotove[k.klic] = { chyby: k.celkem - napoprve };
    while (stav.hotove[stav.level] && stav.level <= maxLevel()) stav.level++; // přeskočí i volné levely hotové dřív
    aktivniDen();
    levelKonec = { druh: 'level', level: k.klic, xp, napoprve, celkem: k.celkem };
  } else {
    stav.soutez.vysledky[k.klic] = { body: k.odpovedi.reduce((a, x) => a + x.body, 0), odpovedi: k.odpovedi, otazky: k.otazky };
    aktivniDen(); obrazovka = 'soutez';
  }
  uloz(); vykresli(true);
}

/* ---------- výsledky testu a levelu ---------- */
function kresliKonec() {
  const k = levelKonec;
  if (k.druh === 'vstupni') {
    const { body, level } = stav.vstupni, pasmo = L.pasma.findLastIndex(p => body >= p.od);
    const hl = level === 1 ? 'vysledek_nizky' : pasmo === L.pasma.length - 1 ? 'vysledek_vysoky' : 'vysledek_stredni';
    main.innerHTML = `<section class="obal uzky vysledek"><h1 class="cislo">${body}<small> ze 100 bodů</small></h1>${mluv(hl, { body, level })}
<div class="pasma"><ol aria-label="Body a počáteční level">${L.pasma.map((p, i) => `<li class="${i === pasmo ? 'tady' : ''}" style="flex:${(L.pasma[i + 1]?.od ?? 101) - p.od} 1 0">${p.level}</li>`).join('')}</ol><p><span>0 bodů</span><span>čísla v pruhu jsou počáteční levely</span><span>100</span></p></div>
<dl class="trojice"><div><dt>správně, +${L.vstupni.spravne} body</dt><dd>${stav.vstupni.spravne}</dd></div><div><dt>špatně, −${-L.vstupni.spatne} bod</dt><dd>${stav.vstupni.spatne}</dd></div><div><dt>nevím, 0 bodů</dt><dd>${stav.vstupni.nevim}</dd></div></dl>
<p>${stav.vstupni.driv ? `Test skončil už po ${L.vstupni.konecPo} otázkách, další by byly jen těžší. ` : ''}${level > 1 ? 'Přeskočené levely zůstanou odemčené, kdykoli se k nim můžeš vrátit.' : 'Začínáš od základů, nic ti neuteče.'}</p>
<button class="tl" data-akce="domu">Přejít na levely</button></section>`;
  } else {
    const s = v.streak(stav.dny, dnes());
    main.innerHTML = `<section class="obal uzky vysledek"><h1>Level ${k.level} hotový</h1>${mluv(k.napoprve === k.celkem ? 'level_bez_chyby' : 'level_hotov', { level: k.level })}
<dl class="trojice"><div><dt>získané XP</dt><dd>${k.xp}</dd></div><div><dt>správně napoprvé</dt><dd>${k.napoprve} z ${k.celkem}</dd></div><div><dt>streak</dt><dd>${v.tvar(s, 'den', 'dny', 'dní')}</dd></div></dl>
<div style="width:100%">${tyden()}</div><button class="tl" data-akce="domu">Pokračovat</button></section>`;
  }
}

/* ---------- soutěž ---------- */
const denMesic = iso => v.datum(iso).toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
const DEMO = (tl, t) => `<div class="demo"><h3>Jen v prototypu</h3><p>${t}</p><div class="radek">${tl}</div></div>`;
const POSUN = '<button class="tl svetle mala" data-akce="posun">Posunout o den</button>';

function kresliSoutez() {
  const z = stav.soutez;
  if (!z) {
    main.innerHTML = `<section class="obal dve"><div class="sloupec"><h1>${esc(S.nazev)}</h1>${mluv('soutez_pred')}
<ul class="fakta"><li>${S.testy.length} testy po ${S.testy[0].otazek} otázkách: ${S.testy.map(t => esc(t.nazev.toLowerCase())).join(', ')}</li><li>Na každou otázku ${S.sekundNaOtazku} sekund, rychlejší správná odpověď má víc bodů</li><li>Každý test na jeden pokus, nesplněný test je za 0</li><li>Body všech se odhalí až na konci</li></ul>
<div><button class="tl" data-akce="prihlasit">Přidat se do soutěže</button></div></div>
<div class="sloupec"><h2>Soupeři v tomto kole</h2><ul class="lide">${S.souperi.map(h => `<li><span>${esc(h.jmeno)}</span></li>`).join('')}</ul><p><small>Soupeři jsou smyšlení. Skuteční spolužáci přibudou, až bude mít aplikace účty a server.</small></p></div></section>`;
    return;
  }
  const d = v.rozdil(z.start, dnes()) + 1, konec = v.plusDny(z.start, S.dni - 1);
  if (d > S.dni) return kresliVyhodnoceni();
  const hotovo = S.testy.filter(t => z.vysledky[t.id]).length, zbyva = S.dni - d;
  const tecky = (n) => `<span class="tecky" role="img" aria-label="hotovo ${n} z ${S.testy.length}">${S.testy.map((_, i) => `<i class="${i < n ? 'ano' : ''}"></i>`).join('')}</span>`;
  main.innerHTML = `<section class="obal dve"><div class="sloupec"><h1>${esc(S.nazev)}</h1>
<ol class="dny" aria-label="Dny kola">${Array.from({ length: S.dni }, (_, i) => { const x = v.datum(v.plusDny(z.start, i)); return `<li class="${i + 1 < d ? 'byl' : i + 1 === d ? 'ted' : ''}">${x.toLocaleDateString('cs-CZ', { weekday: 'short' })}<b>${x.getDate()}.</b></li>`; }).join('')}</ol>
<p>${zbyva ? `Končí ${denMesic(konec)} o půlnoci, po dnešku ${zbyva < 5 && zbyva > 1 ? 'zbývají' : 'zbývá'} ${v.tvar(zbyva, 'den', 'dny', 'dní')}.` : 'Dnes o půlnoci kolo končí.'}</p>
<ol class="testy">${S.testy.map(t => z.vysledky[t.id] ? `<li class="hotov"><div><h3>${esc(t.nazev)}</h3>Odevzdáno, body se odhalí na konci</div></li>` : `<li><div><h3>${esc(t.nazev)}</h3>${v.tvar(t.otazek, 'otázka', 'otázky', 'otázek')}, jeden pokus</div><button class="tl mala" data-test="${t.id}">Spustit</button></li>`).join('')}</ol>
${mluv(hotovo === S.testy.length ? 'soutez_ceka' : 'soutez_bezi')}</div>
<div class="sloupec"><div><h2>Kdo už má hotovo</h2><ul class="lide"><li class="ja"><span>Ty</span>${tecky(hotovo)}</li>${S.souperi.map(h => `<li><span>${esc(h.jmeno)}</span>${tecky(h.dny.filter(x => x && x <= d).length)}</li>`).join('')}</ul><p><small>Soupeři jsou smyšlení.</small></p></div>
${DEMO(POSUN + '<button class="tl svetle mala" data-akce="konec-kola">Skočit na vyhodnocení</button>', 'Ať nemusíš čekat pět dní, můžeš si čas posunout. Nesplněné testy se počítají za 0 a vynechané dny shodí streak.')}</div></section>`;
}

function kresliVyhodnoceni() {
  const z = stav.soutez, p = v.poradi(S, z.vysledky), ja = p.find(x => x.ja), tri = [p[1], p[0], p[2]];
  const hl = !Object.keys(z.vysledky).length ? 'soutez_bez' : ja.misto === 1 ? 'soutez_vyhra' : ja.misto <= 3 ? 'soutez_stupne' : 'soutez_konec';
  main.innerHTML = `<section class="obal"><div class="dve"><div class="sloupec"><h1>Vyhodnocení kola</h1>${mluv(hl, { misto: ja.misto })}
<ol class="stupne" aria-label="Stupně vítězů">${tri.map(h => `<li class="${h.ja ? 'ja' : ''}"><p>${esc(h.jmeno)}<br>${cislo(h.celkem)}</p><div>${h.misto}.</div></li>`).join('')}</ol></div>
<div class="sloupec"><div><h2>Celkové pořadí</h2><table><thead><tr><th></th><th>Jméno</th>${S.testy.map(t => `<th class="pod">${esc(t.nazev)}</th>`).join('')}<th>Celkem</th></tr></thead><tbody>
${p.map(h => `<tr class="${h.ja ? 'ja' : ''}"><td>${h.misto}.</td><td>${esc(h.jmeno)}</td>${h.body.map(b => `<td class="pod">${b === null ? '0' : cislo(b)}</td>`).join('')}<td>${cislo(h.celkem)}</td></tr>`).join('')}</tbody></table><p><small>Soupeři i jejich body jsou smyšlení.</small></p></div></div></div>
<div class="dve" style="margin-top:36px"><div class="rozbor"><h2>Tvoje odpovědi</h2>${S.testy.map(t => { const r = z.vysledky[t.id]; return !r ? `<p>${esc(t.nazev)}: test nemáš odevzdaný.</p>` : `<details><summary><span>${esc(t.nazev)}: ${r.odpovedi.filter(x => x.ok).length} z ${r.odpovedi.length}</span><span>${cislo(r.body)} bodů</span></summary><ul>${r.odpovedi.map(x => { const o = r.otazky[x.id]; return `<li><strong>${text(o.otazka)}</strong><br>${x.ok ? `Správně: ${text(o.moznosti[x.volba])}, ${cislo(x.body)} bodů.` : `${x.volba === null ? 'Čas vypršel.' : `Tvoje odpověď: ${text(o.moznosti[x.volba])}.`} Správně je ${text(o.moznosti[0])}.`} ${text(o.vysvetleni || '')}</li>`; }).join('')}</ul></details>`; }).join('')}</div>
${DEMO('<button class="tl svetle mala" data-akce="nove-kolo">Začít nové kolo</button>', 'Nové kolo bude mít jiná témata i otázky, soupeři zůstanou stejní.')}</div></section>`;
}

/* ---------- poznávačka ---------- */
function kresliPoznavacku() {
  main.innerHTML = ''; umisti3D(main); naModelu = null;
  nacti3D(DB).then(p => {
    if (p) p.volne();
    else if (document.body.className === 'poznavacka') main.innerHTML = `<section class="obal uzky sloupec"><h1>3D model se nenačetl</h1>${mluv('model_chybi')}<div><button class="tl" data-akce="domodelu">Zkusit znovu</button></div></section>`;
  });
}

/* ---------- profil ---------- */
const POZY = ['mava', 'ukazuje', 'premysli', 'uci', 'radost', 'trofej', 'smutek', 'spi'];
function kresliProfil() {
  const s = v.streak(stav.dny, dnes());
  main.innerHTML = `<section class="obal"><div class="dve"><div class="sloupec"><h1>Tvůj postup</h1>
<dl class="trojice"><div><dt>aktuální level</dt><dd>${Math.min(stav.level, maxLevel())}</dd></div><div><dt>streak</dt><dd>${v.tvar(s, 'den', 'dny', 'dní')}</dd></div><div><dt>zkušenosti</dt><dd>${cislo(stav.xp)} XP</dd></div></dl>
${tyden()}<p>${stav.vstupni ? `Vstupní test: ${stav.vstupni.body} ze 100 bodů, start na levelu ${stav.vstupni.level}.` : 'Vstupní test jsi vynechal/a, start na levelu 1.'} Hotové levely: ${Object.keys(stav.hotove).length}.</p>
${DEMO(POSUN + '<button class="tl svetle mala" data-akce="znovu">Začít úplně od začátku</button>', `Dnes je v aplikaci ${denMesic(dnes())}. Posunem o den si ověříš, jak roste nebo padá streak. Začátek smaže celý postup.`)}</div>
<div class="sloupec"><div><h2>Co je zatím jen ukázka</h2><ul class="odrazky"><li>Soupeři v soutěži a jejich body jsou smyšlení.</li><li>Otázky vznikají z databáze ${DB.items.length} kostí a svalů, dalších ${Z.length} vychází ze zkouškového testu. Nic z toho ještě nikdo odborně nezkontroloval.</li><li>Osnova ${maxLevel()} levelů, bodování testu i soutěže a pásma kromě levelů 1, 15 a 35 jsou návrh.</li><li>Postup se ukládá jen v tomto prohlížeči.</li></ul></div><div id="autori"><h2>Autoři 3D modelu</h2></div></div></div>
<div style="margin-top:36px" class="sloupec"><h2>Kosťa ve všech pózách</h2><div class="pozy">${POZY.map(avatar).join('')}</div></div></section>`;
  $('#autori').append(...autoriModelu());
}

/* ---------- ovládání ---------- */
const AKCE = {
  vstupni: spustVstupni,
  odnuly() { stav.level = 1; obrazovka = 'cesta'; },
  nevim: () => odpovez(false, null),
  dal: dalsi,
  domodelu() { bez3D = false; },
  potvrdit() { const o = otazkaTed(), id = $('[data-akce=potvrdit]').dataset.zvoleno; odpovez(B.odpovida(id, o.polozka), id); },
  vyhodnotit() { odpovez(dobre(stav.kviz.spoje).every(Boolean), null); },
  zavrit() { stav.kviz = null; },
  domu() { levelKonec = null; obrazovka = 'cesta'; },
  prihlasit() { stav.soutez = { start: dnes(), vysledky: {} }; },
  posun() { stav.posun++; },
  'konec-kola'() { stav.posun += S.dni - v.rozdil(stav.soutez.start, dnes()); },
  'nove-kolo'() { stav.soutez = null; stav.kolo++; nastavKolo(); },
  volne() { const h = $('#faze-' + $('[data-akce=volne]').dataset.faze); h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); },
  znovu() { stav = NOVY(); nastavKolo(); levelKonec = null; obrazovka = 'cesta'; history.replaceState(null, '', '#cesta'); }
};
const BEZ_PREKRESLENI = new Set(['vstupni', 'nevim', 'dal', 'potvrdit', 'vyhodnotit', 'volne']);

main.addEventListener('click', e => {
  const b = e.target.closest('[data-akce],[data-level],[data-volba],[data-test]');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.akce) { AKCE[d.akce](); if (!BEZ_PREKRESLENI.has(d.akce)) { uloz(); vykresli(d.akce !== 'posun'); } }
  else if (d.level) spustLevel(+d.level);
  else if (d.test) spustTest(d.test);
  else if (d.volba) { const o = otazkaTed(), i = +d.volba; odpovez(o.typ === 'anone' ? (i === 0) === o.pravda : i === 0, i); }
});
menu.addEventListener('click', e => { const k = e.target.closest('[data-jdi]')?.dataset.jdi; if (k) { if (location.hash === '#' + k) jdi(); else location.hash = k; } });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (stav?.kviz?.faze === 'otazka' && /^[1-4]$/.test(e.key)) main.querySelectorAll('.moznosti button')[e.key - 1]?.click();
});
function jdi() {
  const h = location.hash.slice(1);
  if (!ZALOZKY[h]) return;
  obrazovka = h;
  if (!stav.kviz && stav.level) { levelKonec = null; vykresli(true); }
}
addEventListener('hashchange', jdi);

/* ---------- start ---------- */
try {
  const json = async n => { const r = await fetch(new URL(n + '.json', KOREN)); if (!r.ok) throw new Error(n); return r.json(); };
  let nastaveni, osnova, ot, zk, pohledy;
  [nastaveni, osnova, ot, zk, SOUTEZ, H, DB, pohledy] = await Promise.all(['prototyp/data/nastaveni', 'osnova/osnova', 'prototyp/data/otazky', 'prototyp/data/otazky-zkouska', 'prototyp/data/soutez', 'prototyp/data/hlasky', 'databaze/anatomie', 'poznavacka-3d/web/data/pohledy'].map(json));
  const { bodovani, predcasny_konec: konec, pasma } = osnova.vstupni_test;
  L = { ...nastaveni, osnova, levely: osnova.levely, pasma, vstupni: { ...bodovani, konecPo: konec.po_otazce, konecPod: konec.pod_bodu } };
  Z = zk.otazky; O = [...ot.otazky, ...Z]; B = banka(DB, pohledy);
  stav = nacti(); nastavKolo();
  if (ZALOZKY[location.hash.slice(1)]) obrazovka = location.hash.slice(1);
  vykresli();
} catch (e) {
  console.error(e);
  main.innerHTML = '<p class="nacitam">Obsah se nepodařilo načíst. Zkus stránku obnovit.</p>';
}
