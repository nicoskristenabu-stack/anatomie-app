import * as v from './vypocty.js';
import { banka, otazkyLevelu, otazkyTestu } from './otazky.js';
import { PRAZDNE, dobre, delitelne, provazky } from './provazky.js';
import { nacti3D, umisti3D, autoriModelu } from './model3d.js';
import { hlidej, pridat, jdePridat, nejdrivPridat, popisStavu, jeNovaVerze } from './instalace.js';
import { jakUklada, doKodu, zKodu, doOdkazu, zOdkazu } from './uloziste.js';
import { zeStavu, doStavu, slouc, otisk } from './postup.js';
import * as ucet from './ucet.js';

const $ = (s, k = document) => k.querySelector(s);
const main = $('#obsah'), lista = $('#lista'), menu = $('#menu'), staty = $('#staty');
const KOREN = new URL('../../', import.meta.url); // soubory se načítají od kořene repozitáře
const KLIC = 'anatomie-prototyp-1', VERZE = 5;
const NOVY = () => ({ verze: VERZE, level: 0, vstupni: null, hotove: {}, xp: 0, dny: [], posun: 0, testy: {}, videne: {}, kviz: null, restart: 0 }); // testy = výsledky podle id záložky, videne = kolikrát už byla která otázka v testu, restart = kolikrát se začalo úplně od začátku

let L, O, Z, T, H, DB, B, stav, obrazovka = 'cesta', hodiny, levelKonec = null;
let otevrena = null, stojiOd = null; // otevřená záložka testů; od kdy čas testu stojí, protože se načítá 3D model
let uklada = jakUklada(); // natrvalo, dozavreni nebo vubec
let bezUctu = false; // klepl na Pokračovat bez účtu
let bez3D = false, naModelu = null; // 3D nejde spustit; otázka, kterou model právě ukazuje

/* ---------- drobnosti ---------- */
const esc = t => String(t).replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
const text = t => esc(t).replace(/\b(mm?|n|nn)\. (?=\S)/g, '$1.\u00a0').replace(/\*([^*]+)\*/g, '<i lang="la">$1</i>'); // *latinsky*
const cislo = n => n.toLocaleString('cs-CZ');
const ze = n => `${/^([2-467]|1[3467]|[3467]\d|1\d\d)$/.test(n) ? 'ze' : 'z'} ${n}`; // z 8, ze 100
const dnes = () => v.den(stav.posun);
const uloz = () => { try { localStorage.setItem(KLIC, JSON.stringify(stav)); } catch { uklada = 'vubec'; } ucet.zmenilSeStav(); }; // postup zůstane jen v paměti a aplikace na to upozorní
function nacti() {
  let u; try { u = JSON.parse(localStorage.getItem(KLIC)); } catch { /* nic uloženého */ }
  if (u && u.verze !== VERZE) { // verze 1 měla jiné otázky, do verze 4 byla místo testů soutěž; postup zůstává
    if (u.verze === 1 || u.kviz?.druh === 'soutez') u.kviz = null;
    for (const stare of ['soutez', 'kolo', 'kola', 'hrac', 'tabule', 'pokus']) delete u[stare];
    u.verze = VERZE;
  }
  const k = u?.kviz;
  if (k?.pary) { k.spoje = k.faze === 'zpetna' ? [0, 1, 2, 3] : PRAZDNE(); delete k.pary; } // rozdělané přiřazování ze starší verze
  return { ...NOVY(), ...u };
}
const aktivniDen = () => { if (!stav.dny.includes(dnes())) stav.dny.push(dnes()); };
const maxLevel = () => L.levely.length;
const volny = l => L.faze.find(f => f.id === l.faze).volne; // level otevřený od začátku, nečeká na předchozí
const levelyFaze = faze => L.levely.filter(l => l.faze === faze);
const odemcena = faze => v.kapitolaHotova(levelyFaze(faze), stav);
const najdiZalozku = id => { for (const k of T.kapitoly) { const z = k.zalozky.find(x => x.id === id); if (z) return { k, z }; } return null; };
const bodyZ = z => v.bodyZalozky(stav.testy[z.id]);
const splnenych = k => k.zalozky.filter(z => bodyZ(z) >= T.hranice).length;

const PLAMEN = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M11 1c1 5 7 7 7 14a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 2 4 2-2 3-5 3-10Z" fill="#ffc53d" stroke="#0c2f34" stroke-width="1.5"/></svg>';
const ZAMEK = '<svg class="zamecek" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="4" y="11" width="16" height="11" rx="3" fill="currentColor"/></svg>';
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
const ZALOZKY = { cesta: 'Levely', testy: 'Testy', poznavacka: 'Poznávačka', profil: 'Profil' };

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
  ({ kviz: kresliKviz, konec: kresliKonec, vitej: kresliVitej, cesta: kresliCestu, testy: kresliTesty, poznavacka: kresliPoznavacku, profil: kresliProfil })[faze]();
  ukazListy();
  if (fokus) { main.focus({ preventScroll: true }); scrollTo(0, 0); }
}
/** Adresa, na kterou se má přejít, když aplikace běží vložená v cizí stránce (claude.ai). Jinde null. */
const novaAdresa = () => window !== window.parent && L.nova_adresa || null;
/** Lišty nahoře: aplikace se přestěhovala, postup tu nevydrží, je tu nová verze. V kvízu ne, aby nikoho nevyrušily, a u 3D modelu na ně není místo. */
function ukazListy() {
  const kde = document.body.className, lista = (trida, co, akce, tlacitko) => main.insertAdjacentHTML('afterbegin', `<p class="oznameni ${trida}" role="status"><span>${co}</span><button class="tl svetle mala" data-akce="${akce}">${tlacitko}</button></p>`);
  if (ucet.majitel() && !ucet.prihlaseny() && !$('.odhlaseny') && ['cesta', 'testy', 'profil'].includes(kde)) lista('odhlaseny', 'Přihlášení skončilo, postup se teď ukládá jen tady.', 'prihlasit', 'Přihlásit se');
  if (novaAdresa()) {
    if (!$('.nova-adresa') && ['vitej', 'cesta', 'testy', 'profil'].includes(kde)) main.insertAdjacentHTML('afterbegin', `<p class="oznameni nova-adresa"><span>Anatomie se přestěhovala. Na nové adrese postup nezmizí a nové verze přibývají samy.</span><a class="tl svetle mala" href="${esc(doOdkazu(novaAdresa(), stav))}" target="_blank" rel="noopener">${stav.level ? 'Přejít i s postupem' : 'Přejít tam'}</a></p>`);
  } else if (uklada !== 'natrvalo' && !ucet.prihlaseny() && !$('.neuklada') && ['cesta', 'testy', 'profil'].includes(kde)) lista('neuklada', NEUKLADA[uklada], 'kod', 'Kód postupu');
  if (jeNovaVerze() && !$('.nova-verze') && ['cesta', 'testy', 'profil'].includes(kde)) lista('nova-verze', 'Je tu nová verze aplikace.', 'nacist', 'Načíst');
}
const NEUKLADA = {
  dozavreni: 'Tady postup zmizí, jakmile prohlížeč zavřeš. Ulož si kód postupu.',
  vubec: 'Prohlížeč tu nedovolí ukládat, postup po zavření zmizí. Ulož si kód postupu.'
};

/* ---------- přenos postupu kódem ---------- */
function dialog(nadpis, obsah) {
  const okno = document.createElement('dialog');
  okno.className = 'okno'; okno.setAttribute('aria-labelledby', 'okno-nadpis');
  okno.innerHTML = `<h2 id="okno-nadpis">${nadpis}</h2>${obsah}`;
  okno.addEventListener('close', () => okno.remove());
  okno.addEventListener('click', e => { if (e.target.closest('[data-zavri]')) okno.close(); });
  document.body.append(okno); okno.showModal();
  return okno;
}
function ukazKod() {
  const okno = dialog('Kód postupu', `<p>Zkopíruj si ho třeba do poznámek. Příště ho vlož přes „Mám kód postupu“ a budeš pokračovat odsud, i na jiném telefonu nebo počítači.</p>
<textarea class="kod" readonly rows="4" aria-label="Kód postupu">${doKodu(stav)}</textarea><p class="hlaska" role="status"></p>
<div class="radek"><button class="tl mala" data-kopiruj>Zkopírovat</button><button class="tl svetle mala" data-zavri>Zavřít</button></div>`);
  const pole = $('textarea', okno), hlaska = $('.hlaska', okno);
  $('[data-kopiruj]', okno).addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(pole.value); hlaska.textContent = 'Zkopírováno. Kód platí pro dnešní postup, po dalším učení si vezmi nový.'; }
    catch { pole.focus(); pole.select(); hlaska.textContent = 'Zkopírovat se nepodařilo. Kód je označený, zkopíruj ho ručně.'; }
  });
}
const meze = () => ({ levelu: maxLevel(), zalozky: Object.fromEntries(T.kapitoly.flatMap(k => k.zalozky.map(x => [x.id, x.casti.length]))) });
function vlozKod() {
  const okno = dialog('Mám kód postupu', `<p>Vlož kód, který máš uložený.${stav.level ? ` Nahradí postup, který tu máš teď (level ${Math.min(stav.level, maxLevel())}, ${cislo(stav.xp)} XP).` : ''}</p>
<textarea class="kod" rows="4" aria-label="Kód postupu" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="ANATOMIE1."></textarea><p class="hlaska" role="alert"></p>
<div class="radek"><button class="tl mala" data-obnov>Obnovit postup</button><button class="tl svetle mala" data-zavri>Zrušit</button></div>`);
  $('[data-obnov]', okno).addEventListener('click', () => {
    const z = zKodu($('textarea', okno).value, meze());
    if (!z) { $('.hlaska', okno).textContent = 'Tohle není celý kód. Zkopíruj ho znovu od „ANATOMIE1.“ až do konce.'; return; }
    stav = { ...NOVY(), ...z, restart: stav.restart + 1 }; levelKonec = null; obrazovka = 'cesta'; otevrena = null;
    uloz(); okno.close(); vykresli(true);
  });
}
/** Postup z odkazu na staré stránce. Kde ještě žádný není, vezme se rovnou, jinak se nejdřív zeptá. Spojením se nic neztratí. */
function prevezmi(kod) {
  const z = zKodu(kod, meze());
  if (!z) return dialog('Postup se nepřenesl', '<p>V odkazu není celý. Na staré stránce si v profilu zkopíruj Kód postupu a tady ho vlož přes „Mám kód postupu“.</p><button class="tl mala" data-zavri>Rozumím</button>');
  const tady = zeStavu(stav), spolu = slouc(tady, { ...zeStavu({ ...NOVY(), ...z }), r: tady.r });
  if (otisk(spolu) === otisk(tady)) return; // na odkaz se kliklo podruhé
  const vezmi = () => {
    if (!stav.level) stav.kviz = null; // rozdělaný vstupní test už není potřeba
    nastavPostup(spolu, true); levelKonec = null; obrazovka = 'cesta'; otevrena = null;
    uloz(); vykresli(true);
    const ucty = ucet.jePrihlaseni() && !ucet.prihlaseny();
    const okno = dialog('Postup je tady', `<p>Máš level ${Math.min(stav.level, maxLevel())} a ${cislo(stav.xp)} XP. Odteď používej tuhle adresu.${ucty ? ' Ještě si založ účet, ať postup najdeš i na jiném zařízení a&nbsp;v&nbsp;aplikaci na ploše.' : ''}</p>
<div class="radek">${ucty ? '<button class="tl mala" data-ucet>Založit účet</button><button class="tl svetle mala" data-zavri>Teď ne</button>' : '<button class="tl mala" data-zavri>Pokračovat</button>'}</div>`);
    $('[data-ucet]', okno)?.addEventListener('click', () => { okno.close(); oknoPrihlaseni(); });
  };
  if (!stav.level) return vezmi();
  const okno = dialog('Přidat postup ze staré stránky?', `<p>Je v něm level ${Math.min(z.level, maxLevel())} a ${cislo(z.xp)} XP. Spojí se s tím, co tu máš, nic se nesmaže.</p>
<div class="radek"><button class="tl mala" data-pridat>Přidat</button><button class="tl svetle mala" data-zavri>Nepřidávat</button></div>`);
  $('[data-pridat]', okno).addEventListener('click', () => { okno.close(); vezmi(); });
}
/** Kód se z adresy hned smaže, aby nezůstal v historii ani v záložce. */
function kodZAdresy() {
  const kod = zOdkazu(location.hash);
  if (kod !== null) history.replaceState(null, '', location.pathname + location.search);
  return kod;
}

/* ---------- účet ---------- */
const CHYBY = {
  jmeno: 'Jméno má mít 2 až 20 znaků: písmena, číslice, mezery, tečky nebo pomlčky.',
  'format-pinu': 'PIN má mít 4 až 8 číslic.',
  neznam: 'Účet s tímhle jménem tu není. Zkontroluj překlep, nebo klepni na Založit účet.',
  obsazeno: 'Tohle jméno už někdo má. Jestli jsi to ty, klepni na Přihlásit se, jinak si vyber jiné.',
  pin: 'PIN nesedí. Po pěti špatných pokusech se přihlašování na chvíli zamkne.',
  zamceno: 'Bylo tu moc špatných pokusů. Zkus to znovu za {minut}.',
  spojeni: 'Server neodpovídá. Zkontroluj připojení a zkus to znovu.'
};
function formular() {
  const pin = ucet.sPinem();
  return `<form class="prihlaseni" novalidate>
<label>Jméno<input name="jmeno" maxlength="20" autocomplete="username" spellcheck="false" value="${esc(ucet.majitel() ?? '')}"></label>
${pin ? '<label>PIN, 4 až 8 číslic<input name="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password"></label>' : ''}
<p class="hlaska" role="alert"></p>
<div class="radek">${pin ? '<button class="tl" value="prihlasit">Přihlásit se</button><button class="tl svetle" value="zalozit">Založit účet</button>' : '<button class="tl" value="prihlasit">Pokračovat</button>'}</div>
<p class="drobne">${pin ? 'Jméno nemusí být skutečné. Zapomenutý PIN nejde obnovit. Nedávej stejný jako k telefonu nebo ke kartě.' : 'Jméno nemusí být skutečné. Kdo ho zná, dostane se k tvému postupu.'}</p></form>`;
}
function ozivFormular(f, hotovo) {
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const hlaska = $('.hlaska', f), tlacitka = f.querySelectorAll('button'), novy = e.submitter?.value === 'zalozit';
    hlaska.textContent = novy ? 'Zakládám účet…' : 'Přihlašuju…'; tlacitka.forEach(b => { b.disabled = true; });
    const d = await ucet.vstup({ jmeno: f.elements.jmeno.value, pin: f.elements.pin?.value ?? '', novy });
    tlacitka.forEach(b => { b.disabled = false; });
    if (d.chyba) { hlaska.textContent = (CHYBY[d.chyba] ?? CHYBY.spojeni).replace('{minut}', v.tvar(d.minut, 'minutu', 'minuty', 'minut')); return; }
    hotovo(); vstoupil(d);
  });
}
/** Po přihlášení se potká postup v zařízení s postupem na serveru. Cizí se do účtu nepřidá bez zeptání. */
function vstoupil(d) {
  const klic = x => x?.toLocaleLowerCase('cs'), muj = !ucet.majitel() ? null : klic(ucet.majitel()) === klic(d.jmeno);
  const dokonci = spojit => {
    if (d.postup) nastavPostup(spojit ? slouc(muj ? zeStavu(stav) : { ...zeStavu(stav), r: d.postup.r }, d.postup) : d.postup, spojit);
    else if (!spojit) stav = NOVY();
    ucet.pouzij(d); bezUctu = false; levelKonec = null; obrazovka = 'cesta'; otevrena = null;
    uloz(); vykresli(true);
  };
  if (!stav.level || muj) return dokonci(true);
  if (!d.postup && muj === null) return dokonci(true); // nový účet převezme, co v zařízení bylo před založením
  const okno = dialog('Přidat i postup z tohohle zařízení?', `<p>Je tu uložený level ${Math.min(stav.level, maxLevel())} a ${cislo(stav.xp)} XP${muj === false ? ` z účtu ${esc(ucet.majitel())}` : ' bez účtu'}. Když je tvůj, přidám ho k účtu ${esc(d.jmeno)}. Když není, v tomhle zařízení se smaže.</p>
<div class="radek"><button class="tl mala" data-pridat>Přidat, je můj</button><button class="tl svetle mala" data-nepridat>Nepřidávat</button></div>`);
  okno.addEventListener('cancel', e => e.preventDefault()); // bez odpovědi se nedá pokračovat
  $('[data-pridat]', okno).addEventListener('click', () => { okno.close(); dokonci(true); });
  $('[data-nepridat]', okno).addEventListener('click', () => { okno.close(); dokonci(false); });
}
function nastavPostup(d, ponechat) {
  const zaklad = ponechat && d.r === stav.restart ? stav : NOVY();
  stav = { ...zaklad, ...doStavu(d, zaklad) };
}
/** Ze serveru přišlo něco z jiného zařízení. Rozdělaný kvíz se nepřeruší, ledaže se jinde začalo úplně od začátku. */
function prislo(d) {
  const odZacatku = d.r !== stav.restart;
  nastavPostup(d, true); uloz();
  if (odZacatku) { levelKonec = null; vykresli(); }
  else if (['cesta', 'testy', 'profil', 'vitej'].includes(document.body.className) && !$('dialog[open]')) vykresli();
}
function oknoPrihlaseni() {
  const okno = dialog('Přihlášení', formular() + '<button class="odkaz" data-zavri>Zrušit</button>');
  ozivFormular($('form', okno), () => okno.close());
}
const potvrd = (nadpis, co, tlacitko, ano) => {
  const okno = dialog(nadpis, `<p>${co}</p><div class="radek"><button class="tl mala" data-ano>${tlacitko}</button><button class="tl svetle mala" data-zavri>Zrušit</button></div><p class="hlaska" role="alert"></p>`);
  $('[data-ano]', okno).addEventListener('click', async e => { e.target.disabled = true; const chyba = await ano(); if (chyba) { $('.hlaska', okno).textContent = chyba; e.target.disabled = false; } else okno.close(); });
};
const odZnovu = restart => { stav = { ...NOVY(), restart }; otevrena = null; levelKonec = null; bezUctu = false; obrazovka = 'cesta'; history.replaceState(null, '', '#cesta'); uloz(); vykresli(true); };
async function odhlasit() {
  if (await ucet.odhlas()) return odZnovu(0);
  potvrd('Odhlásit i tak?', 'Poslední změny se ještě nenahrály, nejspíš chybí internet. Když se teď odhlásíš, ztratí se.', 'Odhlásit', async () => { await ucet.odhlas(true); odZnovu(0); });
}
function kresliUcet() {
  const kde = $('#ucet'), jmeno = ucet.prihlaseny();
  if (!kde || !ucet.jePrihlaseni()) return;
  kde.innerHTML = jmeno ? `<h2>Účet ${esc(jmeno)}</h2><p role="status">${ucet.nahrano() ? 'Postup je uložený na serveru. Najdeš ho na každém zařízení, kde se přihlásíš.' : ucet.maChybu() ? 'Poslední změny čekají na připojení. V tomhle zařízení uložené jsou.' : 'Ukládám postup na server…'}</p>
<div class="radek"><button class="tl svetle mala" data-akce="odhlasit">Odhlásit se</button><button class="odkaz" data-akce="smazatucet">Smazat účet</button></div>`
    : `<h2>Účet</h2><p>S účtem najdeš svůj postup na každém zařízení.</p><button class="tl svetle mala" data-akce="prihlasit">Přihlásit se nebo založit účet</button>`;
}

/* ---------- první spuštění ---------- */
function kresliVitej() {
  const jmeno = ucet.prihlaseny();
  if (ucet.jePrihlaseni() && !jmeno && !bezUctu) {
    main.innerHTML = `<section class="uvod">${mluv('prihlaseni', {}, 'nad')}<div>${formular()}<button class="odkaz" data-akce="bezuctu">Pokračovat bez účtu</button></div></section>`;
    return ozivFormular($('form', main), () => {});
  }
  main.innerHTML = `<section class="uvod">${mluv(jmeno ? 'prihlasen' : 'vitej', { jmeno }, 'nad')}<div>
<h1>Kolik anatomie už umíš?</h1>
<ul class="fakta"><li>${v.tvar(O.filter(o => o.tema === 'vstupni').length, 'otázka', 'otázky', 'otázek')}, bez časového limitu</li><li>Výsledek určí, na kterém levelu začneš</li><li>Špatná odpověď ubírá bod, tlačítko Nevím ne</li></ul>
${nejdrivPridat() ? '<button class="tl svetle mala" data-akce="naplochu">Nejdřív přidat na plochu</button>' : ''}
<button class="tl" data-akce="vstupni">Začít vstupní test</button>
<button class="odkaz" data-akce="odnuly">Začínám od nuly, chci level 1</button>
<button class="odkaz" data-akce="vlozkod">Mám kód postupu</button>
${ucet.jePrihlaseni() && !jmeno ? '<button class="odkaz" data-akce="prihlasit">Přihlásit se nebo založit účet</button>' : ''}
${jdePridat() && !nejdrivPridat() ? '<button class="odkaz" data-akce="naplochu">Přidat aplikaci na plochu</button>' : ''}</div></section>`;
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
/** Za posledním levelem kapitoly: vstup k jejím testům. */
function brana(f) {
  const ok = odemcena(f.id), k = T.kapitoly.find(x => x.faze === f.id);
  return `<button class="brana${ok ? '' : ' zamek'}" data-jdi="testy">${ok ? '' : ZAMEK}<span>Testy: ${esc(f.nazev)}<small>${ok ? `splněno ${splnenych(k)} ${ze(k.zalozky.length)}` : 'odemknou se po dokončení kapitoly'}</small></span></button>`;
}
const usek = levely => L.faze.map(f => [f, levely.filter(l => l.faze === f.id)]).filter(([, l]) => l.length)
  .map(([f, l]) => { const c = levelyFaze(f.id); return `<h2 id="faze-${f.id}" tabindex="-1">${esc(f.nazev)}<small>levely ${c[0].level} až ${c.at(-1).level}${f.volne ? ', otevřené hned' : ''}</small></h2>${obratle(l)}${l.at(-1) === c.at(-1) ? brana(f) : ''}`; }).join('');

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
<div><h3>${s ? `Streak: ${v.tvar(s, 'den', 'dny', 'dní')} v řadě` : 'Streak začne prvním hotovým levelem nebo testem'}</h3>${tyden()}</div></aside>
<section class="pater" aria-label="Cesta levelů">
${od > 1 ? `<details class="drive"><summary>${od === 2 ? 'Předchozí level 1' : `Předchozí levely 1 až ${od - 1}`}</summary>${usek(L.levely.slice(0, od - 1))}</details>` : ''}
${usek(L.levely.slice(od - 1))}</section></div>`;
}

/* ---------- kvíz: vstupní test, level i test kapitoly ---------- */
function spustKviz(druh, klic, otazky, navic = {}) {
  if (!bez3D && otazky.some(o => o.typ === 'model')) nacti3D(DB); // ať je model připravený, než na něj dojde
  stav.kviz = { druh, klic, otazky: Object.fromEntries(otazky.map(o => [o.id, o])), fronta: otazky.map(o => o.id), celkem: otazky.length, i: 0, odpovedi: [], faze: 'otazka', zacatek: Date.now(), ...navic };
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
function spustTest(id, cast) {
  const { k, z } = najdiZalozku(id), c = z.casti[cast], pocet = c.bodu / T.bodyZaOtazku;
  const otazky = otazkyTestu(c.levely ?? z.levely ?? levelyFaze(k.faze).map(l => l.level), pocet, { osnova: L.osnova, nastaveni: L, banka: B, vlastni: O, r: Math.random, videne: stav.videne, bez3D });
  for (const o of otazky) stav.videne[o.id] = (stav.videne[o.id] ?? 0) + 1;
  const limit = v.minutTestu(pocet, k.sekundNaOtazku) * 60000;
  spustKviz('test', id, otazky, { cast, limit, konec: Date.now() + limit });
}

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
  const hlava = k.druh === 'test'
    ? `<div class="kviz-hlava cas"><button data-akce="ukoncit" aria-label="Ukončit test">×</button><span>${k.i + 1} ${ze(k.celkem)}</span><div class="prubeh"><i id="cas-pruh"></i></div><b id="cas-cislo" role="timer" aria-label="Zbývající čas"></b></div>
<dialog class="okno" aria-labelledby="okno-nadpis"><h2 id="okno-nadpis">Ukončit test?</h2><p>Rozepsaný test se nezapočítá. Kdykoli můžeš začít nový.</p><div class="radek"><button class="tl mala" data-akce="nechat">Psát dál</button><button class="tl svetle mala" data-akce="zavrit">Ukončit</button></div></dialog>`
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
  if (k.druh === 'test') {
    if (o.typ !== 'model') stojiOd = null;
    const tik = () => {
      const zb = Math.max(0, k.konec - (stojiOd ?? Date.now())), s = Math.ceil(zb / 1000);
      $('#cas-pruh').style.width = zb / k.limit * 100 + '%';
      $('#cas-cislo').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      $('.cas').classList.toggle('malo', s <= 30);
      if (!zb) vyprselTest();
    };
    hodiny = setInterval(tik, 250); tik();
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
  if (k.druh === 'test') stojiOd = Date.now(); // načítání modelu se do času testu nepočítá
  const p = await nacti3D(DB);
  if (!misto.isConnected) return; // mezitím se šlo dál
  if (stojiOd) { k.konec += Date.now() - stojiOd; stojiOd = null; uloz(); }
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
  k.volba = volba;
  k.odpovedi.push({ id: o.id, ok, volba });
  if (k.druh === 'level') {
    if (!ok) k.fronta.push(o.id); // chyba se vrátí na konci levelu
    k.faze = 'zpetna';
    const h = ok ? H.spravne : H.spatne;
    k.hlaska = h[k.i % h.length];
    uloz(); vykresli();
  } else dalsi();
}

/** Čas běží i se zavřenou stránkou. Co do konce není zodpovězené, je za 0 a test se odevzdá. */
function vyprselTest() {
  const k = stav.kviz;
  clearInterval(hodiny);
  for (; k.i < k.fronta.length; k.i++) k.odpovedi.push({ id: k.fronta[k.i], ok: false, volba: null });
  k.vyprsel = true;
  dalsi();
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
    const prvni = new Map(), faze = L.levely[k.klic - 1].faze, zamceno = !odemcena(faze);
    k.odpovedi.forEach(x => prvni.has(x.id) || prvni.set(x.id, x.ok));
    const napoprve = [...prvni.values()].filter(Boolean).length, xp = napoprve * L.xpZaOtazku;
    stav.xp += xp; stav.hotove[k.klic] = { chyby: k.celkem - napoprve };
    while (stav.hotove[stav.level] && stav.level <= maxLevel()) stav.level++; // přeskočí i volné levely hotové dřív
    aktivniDen();
    levelKonec = { druh: 'level', level: k.klic, xp, napoprve, celkem: k.celkem, odemklo: zamceno && odemcena(faze) ? faze : null };
  } else {
    const r = stav.testy[k.klic] ??= [], driv = r[k.cast], spravne = k.odpovedi.filter(x => x.ok).length, body = spravne * T.bodyZaOtazku;
    const xp = Math.max(0, body - (driv?.nej ?? 0)); // bod je za 1 XP, opakování přidá jen to, o co je lepší
    r[k.cast] = { nej: Math.max(body, driv?.nej ?? 0), body, pokusu: (driv?.pokusu ?? 0) + 1, odpovedi: k.odpovedi, otazky: k.otazky };
    stav.xp += xp; aktivniDen();
    levelKonec = { druh: 'test', zalozka: k.klic, cast: k.cast, body, xp, spravne, celkem: k.celkem, vyprsel: !!k.vyprsel };
  }
  uloz(); vykresli(true);
}

/* ---------- výsledky vstupního testu a levelu ---------- */
function kresliKonec() {
  const k = levelKonec;
  if (k.druh === 'test') kresliVysledekTestu(k);
  else if (k.druh === 'vstupni') {
    const { body, level } = stav.vstupni, pasmo = L.pasma.findLastIndex(p => body >= p.od);
    const hl = level === 1 ? 'vysledek_nizky' : pasmo === L.pasma.length - 1 ? 'vysledek_vysoky' : 'vysledek_stredni';
    main.innerHTML = `<section class="obal uzky vysledek"><h1 class="cislo">${body}<small> ze 100 bodů</small></h1>${mluv(hl, { body, level })}
<div class="pasma"><ol aria-label="Body a počáteční level">${L.pasma.map((p, i) => `<li class="${i === pasmo ? 'tady' : ''}" style="flex:${(L.pasma[i + 1]?.od ?? 101) - p.od} 1 0">${p.level}</li>`).join('')}</ol><p><span>0 bodů</span><span>čísla v pruhu jsou počáteční levely</span><span>100</span></p></div>
<dl class="trojice"><div><dt>správně, +${L.vstupni.spravne} body</dt><dd>${stav.vstupni.spravne}</dd></div><div><dt>špatně, −${-L.vstupni.spatne} bod</dt><dd>${stav.vstupni.spatne}</dd></div><div><dt>nevím, 0 bodů</dt><dd>${stav.vstupni.nevim}</dd></div></dl>
<p>${stav.vstupni.driv ? `Test skončil už po ${L.vstupni.konecPo} otázkách, další by byly jen těžší. ` : ''}${level > 1 ? 'Přeskočené levely zůstanou odemčené, kdykoli se k nim můžeš vrátit.' : 'Začínáš od základů, nic ti neuteče.'}</p>
<button class="tl" data-akce="domu">Přejít na levely</button></section>`;
  } else {
    const s = v.streak(stav.dny, dnes());
    main.innerHTML = `<section class="obal uzky vysledek"><h1>Level ${k.level} hotový</h1>${mluv(k.odemklo ? 'kapitola_hotova' : k.napoprve === k.celkem ? 'level_bez_chyby' : 'level_hotov', { level: k.level, kapitola: L.faze.find(f => f.id === k.odemklo)?.nazev })}
<dl class="trojice"><div><dt>získané XP</dt><dd>${k.xp}</dd></div><div><dt>správně napoprvé</dt><dd>${k.napoprve} z ${k.celkem}</dd></div><div><dt>streak</dt><dd>${v.tvar(s, 'den', 'dny', 'dní')}</dd></div></dl>
<div style="width:100%">${tyden()}</div>${k.odemklo ? '<div class="radek"><button class="tl" data-jdi="testy">Přejít na testy</button><button class="odkaz" data-akce="domu">Zpátky na levely</button></div>' : '<button class="tl" data-akce="domu">Pokračovat</button>'}</section>`;
  }
}

/* ---------- testy ke kapitolám ---------- */
const nazevCasti = (z, i) => z.casti[i].nazev ?? (z.casti.length > 1 ? `${i + 1}. část` : 'Celý test');
const chybi = z => T.hranice - bodyZ(z);
/** Pruh do 100 bodů s ryskou na hranici, od které je záložka splněná. */
const stupnice = z => { const b = bodyZ(z); return `<div class="stupnice${b >= T.hranice ? ' splneno' : ''}" role="img" aria-label="${b} ze 100 bodů, na projití je potřeba ${T.hranice}"><i style="width:${b}%"></i><b style="left:${T.hranice}%"></b></div>`; };

function kresliTesty() {
  const cil = otevrena && najdiZalozku(otevrena);
  if (cil && odemcena(cil.k.faze)) return kresliZalozku(cil.k, cil.z);
  const otevrene = T.kapitoly.filter(k => odemcena(k.faze)), vse = T.kapitoly.flatMap(k => k.zalozky);
  const hl = !otevrene.length ? 'testy_zamcene' : vse.every(z => bodyZ(z) >= T.hranice) ? 'testy_vse' : 'testy_otevrene';
  main.innerHTML = `<section class="obal testy-obal"><div class="dve"><div class="sloupec"><h1>Testy</h1>${mluv(hl)}</div>
<ul class="fakta"><li>Každá záložka má 100 bodů, na projití potřebuješ ${T.hranice}</li><li>Můžeš je psát kdykoli a v libovolném pořadí</li><li>Každý test má časový limit</li><li>Test jde opakovat, počítá se nejlepší výsledek</li></ul></div>
${T.kapitoly.map(kapitola).join('')}</section>`;
}
function kapitola(k) {
  const levely = levelyFaze(k.faze), nazev = `<h2>${esc(L.faze.find(f => f.id === k.faze).nazev)}<small>levely ${levely[0].level} až ${levely.at(-1).level}</small></h2>`;
  if (!odemcena(k.faze)) {
    const hotovo = levely.filter(l => v.levelHotov(l, stav)).length;
    return `<section class="kapitola zamcena">${nazev}<p>${ZAMEK}<span>Odemkne se, až dokončíš levely ${levely[0].level} až ${levely.at(-1).level}. Hotovo máš ${hotovo} ${ze(levely.length)}.</span></p>
<details><summary>Co v ní bude</summary><ol>${k.zalozky.map((z, i) => `<li>${i + 1}. ${esc(z.nazev)}</li>`).join('')}</ol></details></section>`;
  }
  return `<section class="kapitola">${nazev}<p>Splněno ${splnenych(k)} ${ze(k.zalozky.length)}</p><ol class="zalozky">${k.zalozky.map((z, i) => {
    const psano = stav.testy[z.id]?.some(Boolean), b = bodyZ(z), n = z.casti.length;
    const popis = !psano ? n === 1 ? '1 test za 100 bodů' : `${v.tvar(n, 'test', 'testy', 'testů')}: ${z.casti.map(c => c.bodu).join(' + ')} bodů` : `${b} ze 100, ${b >= T.hranice ? 'splněno' : `potřebuješ ${T.hranice}`}`;
    return `<li><button class="zalozka${b >= T.hranice ? ' splneno' : ''}" data-jdi="testy/${z.id}"><b aria-hidden="true">${b >= T.hranice ? FAJFKA : i + 1}</b><span>${esc(z.nazev)}<small>${popis}</small></span>${stupnice(z)}</button></li>`;
  }).join('')}</ol></section>`;
}

function kresliZalozku(k, z) {
  const vysledky = stav.testy[z.id] ?? [], b = bodyZ(z), psano = vysledky.some(Boolean);
  const rozbor = z.casti.map((c, i) => vysledky[i]?.odpovedi ? rozborTestu(nazevCasti(z, i), c, vysledky[i]) : '').join('');
  main.innerHTML = `<section class="obal"><button class="odkaz zpet" data-jdi="testy">← Všechny testy</button>
<div class="dve"><div class="sloupec"><h1>${esc(z.nazev)}</h1>
<div><p class="soucet"><b>${b}</b> ze 100 bodů</p>${stupnice(z)}<p>${b >= T.hranice ? `Splněno, na projití stačí ${T.hranice}.` : `Na projití potřebuješ ${T.hranice}${psano ? `, chybí ti ${chybi(z)}` : ''}.`}</p></div>
<ol class="casti">${z.casti.map((c, i) => {
    const x = vysledky[i], pocet = c.bodu / T.bodyZaOtazku;
    return `<li><div><h3>${esc(nazevCasti(z, i))}</h3>${v.tvar(pocet, 'otázka', 'otázky', 'otázek')}, ${v.tvar(v.minutTestu(pocet, k.sekundNaOtazku), 'minuta', 'minuty', 'minut')}<br>${x ? `<strong>${x.nej} ${ze(c.bodu)} bodů</strong>` : `nejvýš ${c.bodu} bodů`}</div><button class="tl mala${x ? ' svetle' : ''}" data-test="${z.id}" data-cast="${i}">${x ? 'Znovu' : 'Spustit'}</button></li>`;
  }).join('')}</ol></div>
<div class="sloupec">${rozbor ? `<div class="rozbor"><h2>Tvoje poslední odpovědi</h2>${rozbor}</div>` : mluv(z.casti.length > 1 ? 'zalozka_casti' : 'zalozka_cela')}</div></div></section>`;
}
/** Co je v odpovědi: text možnosti, u hledání na modelu název kosti nebo svalu, na který se klepnulo. */
const odpoved = (o, volba) => o.moznosti[volba] ?? (B.podleId[volba] ? `*${B.podleId[volba].latin_short}*` : '');
function rozborTestu(nazev, c, x) {
  return `<details><summary><span>${esc(nazev)}: ${x.odpovedi.filter(o => o.ok).length} ${ze(x.odpovedi.length)} správně</span><span>${x.body} ${ze(c.bodu)} b.</span></summary><ul>${x.odpovedi.map(a => {
    const o = x.otazky[a.id];
    return `<li class="${a.ok ? 'ano' : 'ne'}"><strong>${text(o.otazka)}</strong><br>${a.ok ? `Správně: ${text(o.moznosti[0])}.` : `${a.volba === null ? 'Na tuhle už nezbyl čas.' : `Tvoje odpověď: ${text(odpoved(o, a.volba))}.`} Správně je ${text(o.moznosti[0])}.`} ${text(o.vysvetleni || '')}</li>`;
  }).join('')}</ul></details>`;
}

function kresliVysledekTestu(k) {
  const { z } = najdiZalozku(k.zalozka), c = z.casti[k.cast], b = bodyZ(z), zbyva = z.casti.some((_, i) => !stav.testy[z.id][i]), s = v.streak(stav.dny, dnes());
  const hl = b === 100 ? 'test_sto' : b >= T.hranice ? 'test_splneno' : zbyva ? 'test_cast' : 'test_malo';
  main.innerHTML = `<section class="obal uzky vysledek"><h1 class="cislo">${k.body}<small> ${ze(c.bodu)} bodů</small></h1>${mluv(hl, { body: b, hranice: T.hranice, chybi: chybi(z) })}
<div class="celkem"><p><strong>${esc(z.nazev)}: ${b} ze 100 bodů</strong></p>${stupnice(z)}<p>Na projití je potřeba ${T.hranice} bodů. ${b >= T.hranice ? 'Máš splněno.' : `Chybí ti ${chybi(z)}.`}${k.vyprsel ? ' Čas vypršel, nezodpovězené otázky jsou za 0.' : ''}</p></div>
<dl class="trojice"><div><dt>správně</dt><dd>${k.spravne} ${ze(k.celkem)}</dd></div><div><dt>získané XP</dt><dd>${k.xp}</dd></div><div><dt>streak</dt><dd>${v.tvar(s, 'den', 'dny', 'dní')}</dd></div></dl>
<div class="radek"><button class="tl" data-jdi="testy/${z.id}">${zbyva ? 'Další část a odpovědi' : 'Projít odpovědi'}</button><button class="odkaz" data-jdi="testy">Všechny testy</button></div></section>`;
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
const denMesic = iso => v.datum(iso).toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
const DEMO = (tl, t) => `<div class="demo"><h3>Jen v prototypu</h3><p>${t}</p><div class="radek">${tl}</div></div>`;
const POSUN = '<button class="tl svetle mala" data-akce="posun">Posunout o den</button>';
const POZY = ['mava', 'ukazuje', 'premysli', 'uci', 'radost', 'trofej', 'smutek', 'spi'];
function kresliProfil() {
  const s = v.streak(stav.dny, dnes());
  main.innerHTML = `<section class="obal"><div class="dve"><div class="sloupec"><h1>Tvůj postup</h1>
<dl class="trojice"><div><dt>aktuální level</dt><dd>${Math.min(stav.level, maxLevel())}</dd></div><div><dt>streak</dt><dd>${v.tvar(s, 'den', 'dny', 'dní')}</dd></div><div><dt>zkušenosti</dt><dd>${cislo(stav.xp)} XP</dd></div></dl>
${tyden()}<p>${stav.vstupni ? `Vstupní test: ${stav.vstupni.body} ze 100 bodů, start na levelu ${stav.vstupni.level}.` : 'Vstupní test jsi vynechal/a, start na levelu 1.'} Hotové levely: ${Object.keys(stav.hotove).length}. Splněné záložky testů: ${T.kapitoly.reduce((a, k) => a + splnenych(k), 0)} ${ze(T.kapitoly.reduce((a, k) => a + k.zalozky.length, 0))}.</p>
${DEMO(POSUN + '<button class="tl svetle mala" data-akce="znovu">Začít úplně od začátku</button>', `Dnes je v aplikaci ${denMesic(dnes())}. Posunem o den si ověříš, jak roste nebo padá streak. Začátek smaže celý postup.`)}</div>
<div class="sloupec"><div id="ucet" class="prenos" ${ucet.jePrihlaseni() ? '' : 'hidden'}></div>${popisStavu() ? `<div class="na-plose"><h2>Aplikace na ploše</h2><p>${popisStavu()}</p>${jdePridat() ? '<button class="tl svetle mala" data-akce="naplochu">Přidat na plochu</button>' : ''}</div>` : ''}
<div><h2>Co je zatím jen ukázka</h2><ul class="odrazky"><li>Otázky vznikají z databáze ${DB.items.length} kostí a svalů, dalších ${Z.length} vychází ze zkouškového testu. Nic z toho ještě nikdo odborně nezkontroloval.</li><li>Osnova ${maxLevel()} levelů, bodování, časy testů a pásma kromě levelů 1, 15 a 35 jsou návrh.</li></ul></div>
<div class="prenos"><h2>Přenos postupu</h2><p>${ucet.prihlaseny() ? 'Postup máš v účtu.' : { natrvalo: 'Postup se ukládá jen v tomhle prohlížeči.', dozavreni: 'Aplikace je tu vložená v jiné stránce a prohlížeč její postup po zavření smaže.', vubec: 'Prohlížeč tu ukládání nedovolí. Bývá to v anonymním okně nebo se zakázanými cookies třetích stran.' }[uklada]} Kódem ho přeneseš na jiné zařízení nebo na jinou adresu, i bez účtu.${novaAdresa() ? ` Nová adresa je ${esc(new URL(novaAdresa()).host)}.` : ''}</p>
<div class="radek"><button class="tl svetle mala" data-akce="kod">Kód postupu</button><button class="tl svetle mala" data-akce="vlozkod">Mám kód postupu</button></div></div><div id="autori"><h2>Autoři 3D modelu</h2></div></div></div>
<div style="margin-top:36px" class="sloupec"><h2>Kosťa ve všech pózách</h2><div class="pozy">${POZY.map(avatar).join('')}</div></div></section>`;
  $('#autori').append(...autoriModelu()); kresliUcet();
}

/* ---------- ovládání ---------- */
const AKCE = {
  vstupni: spustVstupni,
  odnuly() { stav.level = 1; obrazovka = 'cesta'; },
  naplochu: pridat,
  kod: ukazKod,
  vlozkod: vlozKod,
  nacist: () => location.reload(),
  nevim: () => odpovez(false, null),
  dal: dalsi,
  domodelu() { bez3D = false; },
  potvrdit() { const o = otazkaTed(), id = $('[data-akce=potvrdit]').dataset.zvoleno; odpovez(B.odpovida(id, o.polozka), id); },
  vyhodnotit() { odpovez(dobre(stav.kviz.spoje).every(Boolean), null); },
  zavrit() { stav.kviz = null; },
  ukoncit() { $('.okno').showModal(); },
  nechat() { $('.okno').close(); },
  domu() { levelKonec = null; obrazovka = 'cesta'; },
  posun() { stav.posun++; },
  volne() { const h = $('#faze-' + $('[data-akce=volne]').dataset.faze); h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); },
  prihlasit: oknoPrihlaseni,
  bezuctu() { bezUctu = true; },
  odhlasit,
  smazatucet: () => potvrd('Smazat účet?', 'Smaže se jméno, PIN i celý postup. Vrátit to nejde.', 'Smazat účet', async () => { if (!await ucet.smaz()) return CHYBY.spojeni; odZnovu(0); }),
  znovu: () => potvrd('Začít úplně od začátku?', ucet.prihlaseny() ? 'Smaže se celý postup v účtu, na všech zařízeních.' : 'Smaže se celý postup.', 'Smazat postup', async () => odZnovu(stav.restart + 1))
};
const BEZ_PREKRESLENI = new Set(['vstupni', 'naplochu', 'kod', 'vlozkod', 'prihlasit', 'odhlasit', 'smazatucet', 'znovu', 'nacist', 'nevim', 'dal', 'potvrdit', 'vyhodnotit', 'volne', 'ukoncit', 'nechat']);

main.addEventListener('click', e => {
  const b = e.target.closest('[data-akce],[data-level],[data-volba],[data-test],[data-jdi]');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.akce) { AKCE[d.akce](); if (!BEZ_PREKRESLENI.has(d.akce)) { uloz(); vykresli(d.akce !== 'posun'); } }
  else if (d.level) spustLevel(+d.level);
  else if (d.jdi) jdiNa(d.jdi);
  else if (d.test) spustTest(d.test, +d.cast);
  else if (d.volba) { const o = otazkaTed(), i = +d.volba; odpovez(o.typ === 'anone' ? (i === 0) === o.pravda : i === 0, i); }
});
const jdiNa = k => { if (location.hash === '#' + k) jdi(); else location.hash = k; };
menu.addEventListener('click', e => { const k = e.target.closest('[data-jdi]')?.dataset.jdi; if (k) jdiNa(k); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (stav?.kviz?.faze === 'otazka' && /^[1-4]$/.test(e.key)) main.querySelectorAll('.moznosti button')[e.key - 1]?.click();
});
/** Adresa za # je záložka, u testů i s otevřenou záložkou testů: #testy/z1_lebka. */
function zHashe() {
  const [h, id] = location.hash.slice(1).split('/');
  if (!ZALOZKY[h]) return false;
  obrazovka = h; otevrena = h === 'testy' && id || null;
  return true;
}
function jdi() {
  const kod = kodZAdresy();
  if (kod !== null) return prevezmi(kod);
  if (!zHashe()) return;
  if (!stav.kviz && stav.level) { levelKonec = null; vykresli(true); }
}
addEventListener('hashchange', jdi);

/* ---------- start ---------- */
hlidej(() => {
  if (!stav) return; // ještě se načítá
  if (['vitej', 'profil'].includes(document.body.className) && !$('.prihlaseni')) vykresli(); else ukazListy();
});
try {
  const json = async n => { const r = await fetch(new URL(n + '.json', KOREN)); if (!r.ok) throw new Error(n); return r.json(); };
  let nastaveni, osnova, ot, zk, pohledy;
  [nastaveni, osnova, ot, zk, T, H, DB, pohledy] = await Promise.all(['prototyp/data/nastaveni', 'osnova/osnova', 'prototyp/data/otazky', 'prototyp/data/otazky-zkouska', 'prototyp/data/testy', 'prototyp/data/hlasky', 'databaze/anatomie', 'poznavacka-3d/web/data/pohledy'].map(json));
  const { bodovani, predcasny_konec: konec, pasma } = osnova.vstupni_test;
  L = { ...nastaveni, osnova, levely: osnova.levely, pasma, vstupni: { ...bodovani, konecPo: konec.po_otazce, konecPod: konec.pod_bodu } };
  Z = zk.otazky; O = [...ot.otazky, ...Z]; B = banka(DB, pohledy);
  const kod = kodZAdresy();
  stav = nacti(); zHashe();
  let kresleno = false;
  const pripojeno = ucet.spust({ cti: () => stav, pri: prislo, pohyb() {
    if (!kresleno) return;
    if (document.body.className === 'vitej') { if (!$('.prihlaseni') && !bezUctu && !$('dialog[open]')) vykresli(); }
    else { kresliUcet(); ukazListy(); }
  } });
  if (!stav.level && !stav.kviz) await Promise.race([pripojeno, new Promise(r => setTimeout(r, 1500))]); // ať úvod neproblikne, než se zjistí, jestli tu je přihlášení
  kresleno = true; vykresli();
  if (kod !== null) prevezmi(kod);
} catch (e) {
  console.error(e);
  main.innerHTML = '<p class="nacitam">Obsah se nepodařilo načíst. Zkus stránku obnovit.</p>';
}
