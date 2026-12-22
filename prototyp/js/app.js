import * as v from './vypocty.js';

const $ = (s, k = document) => k.querySelector(s);
const main = $('#obsah'), lista = $('#lista'), menu = $('#menu'), staty = $('#staty');
const KLIC = 'anatomie-prototyp-1';
const NOVY = () => ({ level: 0, vstupni: null, hotove: {}, xp: 0, dny: [], posun: 0, soutez: null, kviz: null });

let L, O, S, H, LEBKA, podleId, stav, obrazovka = 'cesta', hodiny, vybranaKost = null, ukazKost = false, levelKonec = null;

/* ---------- drobnosti ---------- */
const esc = t => String(t).replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
const text = t => esc(t).replace(/\*([^*]+)\*/g, '<i lang="la">$1</i>'); // *latinsky*
const cislo = n => n.toLocaleString('cs-CZ');
const dnes = () => v.den(stav.posun);
const uloz = () => { try { localStorage.setItem(KLIC, JSON.stringify(stav)); } catch { /* soukromé okno: jen v paměti */ } };
const nacti = () => { try { return { ...NOVY(), ...JSON.parse(localStorage.getItem(KLIC)) }; } catch { return NOVY(); } };
const aktivniDen = () => { if (!stav.dny.includes(dnes())) stav.dny.push(dnes()); };
const maxLevel = () => L.levely.length;

const PLAMEN = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M11 1c1 5 7 7 7 14a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 2 4 2-2 3-5 3-10Z" fill="#ffc53d" stroke="#0c2f34" stroke-width="1.5"/></svg>';
const FAJFKA = '<svg class="fajfka" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 6L20 6"/></svg>';

const avatar = poza => `<img src="avatar/${poza}.svg" alt="" width="300" height="364">`;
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

function lebka({ klik = false, tridy = {}, vyrez, velka = false, nazvy = false } = {}) {
  const cesta = o => `<path class="kost" d="${o.d}" fill="${o.barva}"/>`;
  return `<div class="lebka ${velka ? 'velka' : ''}"><svg viewBox="${vyrez || LEBKA.viewBox}" role="group" aria-label="Lebka z levé strany">
${LEBKA.pozadi.map(cesta).join('')}${LEBKA.kosti.map((k, i) => `<g data-kost="${k.id}" class="${tridy[k.id] || ''}" ${klik ? `role="button" tabindex="0" aria-label="${nazvy ? esc(k.czech) : 'Kost ' + (i + 1)}"` : ''}>${cesta(k)}</g>`).join('')}
<g pointer-events="none">${LEBKA.detaily.map(cesta).join('')}${LEBKA.tecky.map(t => `<circle cx="${t.cx}" cy="${t.cy}" r="${t.r}" fill="#12363b"/>`).join('')}</g></svg></div>`;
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
  return `<ol>${levely.map(({ level: l, nazev }) => {
    const x = n => Math.round(Math.sin(n * .72) * 46), r = n => Math.round(Math.cos(n * .72) * -9);
    const druh = l === stav.level ? 'ted' : stav.hotove[l] ? 'hotov' : l < stav.level ? 'preskocen' : 'zamek';
    const popis = { ted: 'aktuální', hotov: 'hotový', preskocen: 'přeskočený vstupním testem', zamek: 'zamčený' }[druh];
    return `<li class="${x(l) > 0 ? 'vlevo' : 'vpravo'}" style="--x:${x(l)}px;--r:${r(l)}deg;--x2:${Math.round((x(l) + x(l + 1)) / 2)}px;--r2:${r(l + .5)}deg"><button class="obratel ${druh}" ${druh === 'zamek' ? 'aria-disabled="true"' : `data-level="${l}"`} aria-label="Level ${l}, ${esc(nazev)}, ${popis}" title="${popis}"><svg viewBox="0 0 160 84" aria-hidden="true">${OBRATEL}</svg><span>${l}${druh === 'hotov' ? FAJFKA : ''}</span></button><p aria-hidden="true">${esc(nazev)}</p></li>`;
  }).join('')}</ol>`;
}
const usek = levely => L.faze.map(f => [f, levely.filter(l => l.faze === f.id)]).filter(([, l]) => l.length)
  .map(([f, l]) => { const c = L.levely.filter(x => x.faze === f.id); return `<h2>${esc(f.nazev)}<small>levely ${c[0].level} až ${c.at(-1).level}</small></h2>${obratle(l)}`; }).join('');

function kresliCestu() {
  const konec = stav.level > maxLevel(), ted = L.levely[Math.min(stav.level, maxLevel()) - 1];
  const s = v.streak(stav.dny, dnes());
  const hlaska = konec ? 'doma_konec' : stav.dny.includes(dnes()) ? 'doma_hotovo' : !stav.dny.length ? 'doma_prvni' : s > 1 ? 'doma_ohrozeny' : 'doma_ceka';
  const pred = L.levely[ted.level - 2], od = pred?.faze === ted.faze ? pred.level : ted.level; // nad aktuálním levelem je vidět nejvýš ten předchozí
  main.innerHTML = `<div class="domov"><aside class="panel">
${mluv(hlaska, { nazev: ted.nazev, streak: v.tvar(s, 'den', 'dny', 'dní') }, 'nad')}
${konec ? '' : `<button class="tl" data-level="${stav.level}">Spustit level ${stav.level}</button>`}
<div><h3>${s ? `Streak: ${v.tvar(s, 'den', 'dny', 'dní')} v řadě` : 'Streak začne prvním hotovým levelem'}</h3>${tyden()}</div></aside>
<section class="pater" aria-label="Cesta levelů">
${od > 1 ? `<details class="drive"><summary>${od === 2 ? 'Předchozí level 1' : `Předchozí levely 1 až ${od - 1}`}</summary>${usek(L.levely.slice(0, od - 1))}</details>` : ''}
${usek(L.levely.slice(od - 1))}</section></div>`;
}

/* ---------- kvíz: vstupní test, level i soutěž ---------- */
function spustKviz(druh, klic, ids) {
  stav.kviz = { druh, klic, fronta: ids, celkem: ids.length, i: 0, odpovedi: [], faze: 'otazka', zacatek: Date.now() };
  levelKonec = null;
  pripravOtazku(); uloz(); vykresli(true);
}
function pripravOtazku() {
  const k = stav.kviz, o = podleId[k.fronta[k.i]];
  k.faze = 'otazka'; k.zacatek = Date.now(); k.volba = null;
  k.michani = o.typ === 'volba' ? v.zamichej([0, 1, 2, 3]) : o.typ === 'pary' ? [v.zamichej([0, 1, 2, 3]), v.zamichej([0, 1, 2, 3])] : null;
  k.pary = o.typ === 'pary' ? { hotove: [], chyby: 0, vybrano: null, spatne: null } : null;
}
const spustLevel = l => spustKviz('level', l, v.zamichej(L.levely[l - 1].otazky));
const spustVstupni = () => spustKviz('vstupni', null, O.filter(o => o.tema === 'vstupni').map(o => o.id));
const spustTest = id => spustKviz('soutez', id, v.zamichej(O.filter(o => o.tema === id).map(o => o.id)));

function kresliKviz() {
  const k = stav.kviz, o = podleId[k.fronta[k.i]], zpetna = k.faze === 'zpetna', posl = zpetna ? k.odpovedi.at(-1) : null;
  const splneno = k.druh === 'level' ? new Set(k.odpovedi.filter(x => x.ok).map(x => x.id)).size : k.i;
  let telo = '';
  if (o.obrazek && o.typ !== 'klik') telo += lebka({ tridy: { [o.zvyrazni]: 'zv' } });
  if (o.typ === 'volba' || o.typ === 'anone') {
    const vol = o.typ === 'anone' ? [['Pravda', o.pravda], ['Nepravda', !o.pravda]].map(([t, ok], i) => ({ t, ok, i })) : k.michani.map(i => ({ t: o.moznosti[i], ok: i === 0, i }));
    telo += `<div class="moznosti">${vol.map((m, n) => `<button data-volba="${m.i}" ${zpetna ? 'disabled' : ''} class="${!zpetna ? '' : m.ok ? 'ano' : k.volba === m.i ? 'ne' : 'mimo'}"><b aria-hidden="true">${'ABCD'[n]}</b><span>${text(m.t)}</span></button>`).join('')}</div>`;
  } else if (o.typ === 'klik') {
    telo += lebka({ klik: !zpetna, tridy: zpetna ? { [k.volba]: 'ne', [o.cil]: 'ano' } : {} });
  } else {
    const p = k.pary, tl = (sl, i) => `<button data-par="${sl}${i}" ${p.hotove.includes(i) ? 'disabled' : ''} class="${p.hotove.includes(i) ? 'ano' : p.vybrano === sl + i ? 'vybrano' : p.spatne?.includes(sl + i) ? 'ne' : ''}"><span>${text(o.pary[i][sl])}</span></button>`;
    telo += `<div class="pary">${k.michani[0].map((i, n) => tl(0, i) + tl(1, k.michani[1][n])).join('')}</div>`;
  }
  const poza = zpetna ? k.hlaska.poza : o.typ === 'klik' ? 'ukazuje' : k.i % 2 ? 'premysli' : 'uci';
  const limit = S.sekundNaOtazku * 1000;
  const hlava = k.druh === 'soutez'
    ? `<div class="kviz-hlava cas"><span>${k.i + 1} z ${k.celkem}</span><div class="prubeh"><i id="cas-pruh"></i></div><b id="cas-cislo" role="timer"></b></div>`
    : `<div class="kviz-hlava"><button data-akce="zavrit" aria-label="Ukončit">×</button><div class="prubeh" role="progressbar" aria-valuenow="${splneno}" aria-valuemax="${k.celkem}"><i style="width:${splneno / k.celkem * 100}%"></i></div><span>${k.druh === 'level' ? 'Level ' + k.klic : `${k.i + 1} z ${k.celkem}`}</span></div>`;
  main.innerHTML = `<div class="kviz-obal">${hlava}<section class="otazka"><div class="mluvi">${avatar(poza)}<div class="bublina"><h1>${text(o.otazka)}</h1></div></div>${telo}
${k.druh === 'vstupni' ? '<button class="odkaz nevim" data-akce="nevim">Nevím</button>' : ''}</section>
${zpetna ? `<div class="zpetna ${posl.ok ? 'ano' : 'ne'}" role="status"><div><div><strong>${text(k.hlaska.text)}</strong><p>${text(o.vysvetleni || '')}</p></div><button class="tl" data-akce="dal">Pokračovat</button></div></div>` : '<div></div>'}</div>`;
  if (zpetna) $('[data-akce=dal]').focus({ preventScroll: true });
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

function odpovez(ok, volba) {
  const k = stav.kviz, o = podleId[k.fronta[k.i]];
  if (k.faze !== 'otazka') return;
  clearInterval(hodiny);
  const ms = Date.now() - k.zacatek;
  k.volba = volba;
  k.odpovedi.push({ id: o.id, ok, volba, ...(k.druh === 'soutez' ? { body: v.bodyZaOdpoved(S, ok, ms) } : {}) });
  if (k.druh === 'level') {
    if (!ok && o.typ !== 'pary') k.fronta.push(o.id); // chyba se vrátí na konci levelu
    k.faze = 'zpetna';
    const h = ok ? H.spravne : H.spatne;
    k.hlaska = h[k.i % h.length];
    if (o.typ === 'pary') k.odpovedi.at(-1).ok = true, k.odpovedi.at(-1).chyba = !ok, k.hlaska = ok ? h[k.i % h.length] : { poza: 'premysli', text: 'Spojeno, ale ne napoprvé.' };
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
    k.odpovedi.forEach(x => prvni.has(x.id) || prvni.set(x.id, x.ok && !x.chyba));
    const napoprve = [...prvni.values()].filter(Boolean).length, xp = napoprve * L.xpZaOtazku;
    stav.xp += xp; stav.hotove[k.klic] = { chyby: k.celkem - napoprve };
    if (k.klic === stav.level) stav.level++;
    aktivniDen();
    levelKonec = { druh: 'level', level: k.klic, xp, napoprve, celkem: k.celkem };
  } else {
    stav.soutez.vysledky[k.klic] = { body: k.odpovedi.reduce((a, x) => a + x.body, 0), odpovedi: k.odpovedi };
    aktivniDen(); obrazovka = 'soutez';
  }
  uloz(); vykresli(true);
}

function klikPar(kod) {
  const k = stav.kviz, p = k.pary, sl = kod[0], i = +kod.slice(1);
  p.spatne = null;
  if (!p.vybrano || p.vybrano[0] === sl) p.vybrano = p.vybrano === kod ? null : kod;
  else {
    if (+p.vybrano.slice(1) === i) p.hotove.push(i); else { p.chyby++; p.spatne = [p.vybrano, kod]; }
    p.vybrano = null;
  }
  if (p.hotove.length === 4) return odpovez(!p.chyby, null);
  uloz(); vykresli();
  $(`[data-par="${kod}"]:not(:disabled)`)?.focus({ preventScroll: true });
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
<ul class="fakta"><li>${S.testy.length} testy po ${O.filter(o => o.tema === S.testy[0].id).length} otázkách: ${S.testy.map(t => esc(t.nazev.toLowerCase())).join(', ')}</li><li>Na každou otázku ${S.sekundNaOtazku} sekund, rychlejší správná odpověď má víc bodů</li><li>Každý test na jeden pokus, nesplněný test je za 0</li><li>Body všech se odhalí až na konci</li></ul>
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
<ol class="testy">${S.testy.map(t => z.vysledky[t.id] ? `<li class="hotov"><div><h3>${esc(t.nazev)}</h3>Odevzdáno, body se odhalí na konci</div></li>` : `<li><div><h3>${esc(t.nazev)}</h3>${v.tvar(O.filter(o => o.tema === t.id).length, 'otázka', 'otázky', 'otázek')}, jeden pokus</div><button class="tl mala" data-test="${t.id}">Spustit</button></li>`).join('')}</ol>
${mluv(hotovo === S.testy.length ? 'soutez_ceka' : 'soutez_bezi')}</div>
<div class="sloupec"><div><h2>Kdo už má hotovo</h2><ul class="lide"><li class="ja"><span>Ty</span>${tecky(hotovo)}</li>${S.souperi.map(h => `<li><span>${esc(h.jmeno)}</span>${tecky(h.dny.filter(x => x && x <= d).length)}</li>`).join('')}</ul><p><small>Soupeři jsou smyšlení.</small></p></div>
${DEMO(POSUN + '<button class="tl svetle mala" data-akce="konec-kola">Skočit na vyhodnocení</button>', 'Ať nemusíš čekat pět dní, můžeš si čas posunout. Nesplněné testy se počítají za 0 a vynechané dny shodí streak.')}</div></section>`;
}

function kresliVyhodnoceni() {
  const z = stav.soutez, p = v.poradi(S, z.vysledky), ja = p.find(x => x.ja), tri = [p[1], p[0], p[2]];
  const hl = !Object.keys(z.vysledky).length ? 'soutez_bez' : ja.misto === 1 ? 'soutez_vyhra' : ja.misto <= 3 ? 'soutez_stupne' : 'soutez_konec';
  const odp = (o, x) => o.typ === 'klik' ? LEBKA.kosti.find(k => k.id === x)?.czech : o.moznosti[x];
  main.innerHTML = `<section class="obal"><div class="dve"><div class="sloupec"><h1>Vyhodnocení kola</h1>${mluv(hl, { misto: ja.misto })}
<ol class="stupne" aria-label="Stupně vítězů">${tri.map(h => `<li class="${h.ja ? 'ja' : ''}"><p>${esc(h.jmeno)}<br>${cislo(h.celkem)}</p><div>${h.misto}.</div></li>`).join('')}</ol></div>
<div class="sloupec"><div><h2>Celkové pořadí</h2><table><thead><tr><th></th><th>Jméno</th>${S.testy.map(t => `<th class="pod">${esc(t.nazev)}</th>`).join('')}<th>Celkem</th></tr></thead><tbody>
${p.map(h => `<tr class="${h.ja ? 'ja' : ''}"><td>${h.misto}.</td><td>${esc(h.jmeno)}</td>${h.body.map(b => `<td class="pod">${b === null ? '0' : cislo(b)}</td>`).join('')}<td>${cislo(h.celkem)}</td></tr>`).join('')}</tbody></table><p><small>Soupeři i jejich body jsou smyšlení.</small></p></div></div></div>
<div class="dve" style="margin-top:36px"><div class="rozbor"><h2>Tvoje odpovědi</h2>${S.testy.map(t => { const r = z.vysledky[t.id]; return !r ? `<p>${esc(t.nazev)}: test nemáš odevzdaný.</p>` : `<details><summary><span>${esc(t.nazev)}: ${r.odpovedi.filter(x => x.ok).length} z ${r.odpovedi.length}</span><span>${cislo(r.body)} bodů</span></summary><ul>${r.odpovedi.map(x => { const o = podleId[x.id]; return `<li><strong>${text(o.otazka)}</strong><br>${x.ok ? `Správně: ${text(odp(o, x.volba))}, ${cislo(x.body)} bodů.` : `${x.volba === null ? 'Čas vypršel.' : `Tvoje odpověď: ${text(odp(o, x.volba) ?? '')}.`} Správně je ${text(o.typ === 'klik' ? odp(o, o.cil) : o.moznosti[0])}.`} ${text(o.vysvetleni || '')}</li>`; }).join('')}</ul></details>`; }).join('')}</div>
${DEMO('<button class="tl svetle mala" data-akce="nove-kolo">Začít nové kolo</button>', 'Kolo si můžeš zkusit znovu se stejnými otázkami a soupeři.')}</div></section>`;
}

/* ---------- poznávačka: 2D náhled, místo pro 3D model ---------- */
function kresliPoznavacku() {
  const k = LEBKA.kosti.find(x => x.id === vybranaKost);
  main.innerHTML = `<section class="obal dve"><div>${lebka({ klik: true, velka: true, nazvy: true, tridy: k ? { [k.id]: 'zv' } : {} })}</div>
<div class="sloupec"><h1>Poznávačka</h1>${k && ukazKost ? `<div class="karta" role="status"><h2><i lang="la">${esc(k.latin)}</i></h2><h3>${esc(k.czech)}</h3><p>${text(k.note)}</p></div>` : mluv(k ? { poza: 'premysli', text: 'Víš, co to je? Klepni na ni ještě jednou.' } : 'poznavacka')}
${k ? '<div><button class="tl svetle mala" data-akce="cela">Zpět na celou lebku</button></div>' : ''}
<p><small>Zatím 2D náhled na lebce. Sem přijde 3D model celé kostry a svalů, který vzniká zvlášť.</small></p></div></section>`;
  if (k) {
    const b = $(`[data-kost="${k.id}"]`).getBBox(), m = Math.max(b.width, b.height) * .45 + 24;
    $('.lebka svg').setAttribute('viewBox', [b.x - m, b.y - m, b.width + 2 * m, b.height + 2 * m].join(' '));
  }
}

/* ---------- profil ---------- */
const POZY = ['mava', 'ukazuje', 'premysli', 'uci', 'radost', 'trofej', 'smutek', 'spi'];
function kresliProfil() {
  const s = v.streak(stav.dny, dnes());
  main.innerHTML = `<section class="obal"><div class="dve"><div class="sloupec"><h1>Tvůj postup</h1>
<dl class="trojice"><div><dt>aktuální level</dt><dd>${Math.min(stav.level, maxLevel())}</dd></div><div><dt>streak</dt><dd>${v.tvar(s, 'den', 'dny', 'dní')}</dd></div><div><dt>zkušenosti</dt><dd>${cislo(stav.xp)} XP</dd></div></dl>
${tyden()}<p>${stav.vstupni ? `Vstupní test: ${stav.vstupni.body} ze 100 bodů, start na levelu ${stav.vstupni.level}.` : 'Vstupní test jsi vynechal/a, start na levelu 1.'} Hotové levely: ${Object.keys(stav.hotove).length}.</p>
${DEMO(POSUN + '<button class="tl svetle mala" data-akce="znovu">Začít úplně od začátku</button>', `Dnes je v aplikaci ${denMesic(dnes())}. Posunem o den si ověříš, jak roste nebo padá streak. Začátek smaže celý postup.`)}</div>
<div class="sloupec"><div><h2>Co je zatím jen ukázka</h2><ul class="odrazky"><li>Soupeři v soutěži a jejich body jsou smyšlení.</li><li>Otázky jsou ukázkové, v levelech se opakují a odborně je ještě nikdo nezkontroloval.</li><li>Osnova 45 levelů, bodování testu i soutěže a pásma kromě levelů 1, 15 a 35 jsou návrh.</li><li>Postup se ukládá jen v tomto prohlížeči.</li></ul></div></div></div>
<div style="margin-top:36px" class="sloupec"><h2>Kosťa ve všech pózách</h2><div class="pozy">${POZY.map(avatar).join('')}</div></div></section>`;
}

/* ---------- ovládání ---------- */
const AKCE = {
  vstupni: spustVstupni,
  odnuly() { stav.level = 1; obrazovka = 'cesta'; },
  nevim: () => odpovez(false, null),
  dal: dalsi,
  zavrit() { stav.kviz = null; },
  domu() { levelKonec = null; obrazovka = 'cesta'; },
  prihlasit() { stav.soutez = { start: dnes(), vysledky: {} }; },
  posun() { stav.posun++; },
  'konec-kola'() { stav.posun += S.dni - v.rozdil(stav.soutez.start, dnes()); },
  'nove-kolo'() { stav.soutez = null; },
  cela() { vybranaKost = null; ukazKost = false; },
  znovu() { stav = NOVY(); levelKonec = null; obrazovka = 'cesta'; history.replaceState(null, '', '#cesta'); }
};
const BEZ_PREKRESLENI = new Set(['vstupni', 'nevim', 'dal']);

function klikKost(id) {
  if (stav.kviz) return odpovez(id === podleId[stav.kviz.fronta[stav.kviz.i]].cil, id);
  if (vybranaKost === id) ukazKost = true; else { vybranaKost = id; ukazKost = false; }
  vykresli();
  $(`[data-kost="${id}"]`)?.focus({ preventScroll: true });
}

main.addEventListener('click', e => {
  const b = e.target.closest('[data-akce],[data-level],[data-volba],[data-par],[data-test],[data-kost][role=button]');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.akce) { AKCE[d.akce](); if (!BEZ_PREKRESLENI.has(d.akce)) { uloz(); vykresli(d.akce !== 'posun' && d.akce !== 'cela'); } }
  else if (d.level) spustLevel(+d.level);
  else if (d.test) spustTest(d.test);
  else if (d.par) klikPar(d.par);
  else if (d.kost) klikKost(d.kost);
  else if (d.volba) { const o = podleId[stav.kviz.fronta[stav.kviz.i]], i = +d.volba; odpovez(o.typ === 'anone' ? (i === 0) === o.pravda : i === 0, i); }
});
menu.addEventListener('click', e => { const k = e.target.closest('[data-jdi]')?.dataset.jdi; if (k) { if (location.hash === '#' + k) jdi(); else location.hash = k; } });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[role=button]')) { e.preventDefault(); klikKost(e.target.dataset.kost); }
  else if (stav?.kviz?.faze === 'otazka' && /^[1-4]$/.test(e.key)) main.querySelectorAll('.moznosti button')[e.key - 1]?.click();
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
  const json = async n => { const r = await fetch(`data/${n}.json`); if (!r.ok) throw new Error(n); return r.json(); };
  let ot;
  [L, ot, S, H, LEBKA] = await Promise.all(['levely', 'otazky', 'soutez', 'hlasky', 'lebka'].map(json));
  O = ot.otazky; podleId = Object.fromEntries(O.map(o => [o.id, o]));
  stav = nacti();
  if (stav.kviz && !stav.kviz.fronta.every(id => podleId[id])) stav.kviz = null; // otázky se mezitím vyměnily
  if (ZALOZKY[location.hash.slice(1)]) obrazovka = location.hash.slice(1);
  vykresli();
} catch (e) {
  console.error(e);
  main.innerHTML = '<p class="nacitam">Obsah se nepodařilo načíst. Zkus stránku obnovit.</p>';
}
