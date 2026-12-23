// Přihlášení a ukládání postupu na server. Postup se dál ukládá hlavně v zařízení, server drží jeho kopii,
// takže aplikace jede i bez internetu a nahraje se, až se připojí. Kde server není (claude.ai, vývoj), nic z toho se neukáže.
import { zeStavu, slouc, otisk } from './postup.js';

const KLIC = 'anatomie-ucet', PRODLEVA = 1500, ZNOVU = 30e3; // po změně se chvíli čeká, ať se nahraje jen jednou; po výpadku se to zkusí znovu
const KOREN = new URL('../../', import.meta.url);

let ucet = null;       // { jmeno, token, ulozeno: otisk postupu, který je na serveru }; token null = přihlášení skončilo
let server = null;     // { pin } když tu přihlášení je
let stav, prijmi, zmena, casovac, bezi = null, chyba = false;
let posledni = 0;

const zapis = () => { try { ucet ? localStorage.setItem(KLIC, JSON.stringify(ucet)) : localStorage.removeItem(KLIC); } catch { /* přihlášení vydrží do zavření */ } };
async function volej(metoda, cesta, telo, naposled = false) {
  const r = await fetch(new URL('api/' + cesta, KOREN), {
    method: metoda, cache: 'no-store', keepalive: naposled, signal: AbortSignal.timeout?.(15e3),
    headers: ucet?.token ? { authorization: 'Bearer ' + ucet.token } : {}, body: telo && JSON.stringify(telo)
  });
  const d = await r.json();
  if (r.status >= 500) throw new Error(`api/${cesta}: ${r.status}`);
  return d;
}

export const jePrihlaseni = () => !!server;
export const sPinem = () => server?.pin !== false;
export const prihlaseny = () => ucet?.token ? ucet.jmeno : null;
/** Komu patří postup v zařízení, i když mu přihlášení mezitím skončilo. */
export const majitel = () => ucet?.jmeno ?? null;
export const nahrano = () => !!ucet?.token && ucet.ulozeno === otisk(zeStavu(stav()));
export const maChybu = () => chyba;

/**
 * Zjistí, jestli tu server je, a začne hlídat změny.
 * `cti` vrátí stav aplikace, `pri` dostane postup, ve kterém je něco nového z jiného zařízení, `pohyb` se zavolá, když se změní přihlášení nebo uložení.
 */
export async function spust({ cti, pri, pohyb }) {
  [stav, prijmi, zmena] = [cti, pri, pohyb];
  if (window !== window.parent) return; // stránka vložená jinde server nemá
  try { ucet = JSON.parse(localStorage.getItem(KLIC)); } catch { /* bez účtu */ }
  if (ucet) server = { pin: true }; // bez internetu se server nezeptá, ale účet tu je
  addEventListener('online', () => sladit());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (casovac) sladit(true); } // telefon může aplikaci na pozadí kdykoli ukončit
    else if (Date.now() - posledni > ZNOVU) sladit();
  });
  try {
    const d = await volej('GET', 'prihlaseni');
    if (typeof d.pin === 'boolean') server = { pin: d.pin };
  } catch { /* bez internetu, nebo tu server není */ }
  if (server) { zmena(); sladit(); }
}

/** Volá se po každé změně stavu. Nahrává se, jen když se změnil postup, ne po každé otázce. */
export function zmenilSeStav() {
  if (!ucet?.token || nahrano()) return;
  clearTimeout(casovac); casovac = setTimeout(sladit, PRODLEVA);
}

/** Nahraje postup, server ho spojí se svým a vrátí výsledek. Když už je nahrano, jen se zeptá, co je nového. */
export async function sladit(naposled = false) {
  clearTimeout(casovac); casovac = null;
  if (!ucet?.token || bezi) { if (bezi) casovac = setTimeout(sladit, PRODLEVA); return; }
  const kdo = ucet, tady = zeStavu(stav());
  bezi = nahrano() ? volej('GET', 'postup') : volej('PUT', 'postup', tady, naposled === true);
  try {
    const d = await bezi;
    if (ucet !== kdo) return; // mezitím se odhlásil
    posledni = Date.now(); chyba = false;
    if (d.chyba === 'odhlaseno') ucet.token = null;
    else if (d.postup) {
      ucet.ulozeno = otisk(d.postup);
      const ted = zeStavu(stav()), spolu = slouc(ted, d.postup);
      if (otisk(spolu) !== otisk(ted)) prijmi(spolu);
    } else if (!d.chyba) ucet.ulozeno = null; // na serveru ještě nic není
    else chyba = true;
    zapis(); zmena();
  } catch {
    if (ucet !== kdo) return;
    chyba = true; zmena();
    casovac = setTimeout(sladit, ZNOVU);
  } finally { bezi = null; if (ucet === kdo && ucet?.token && !chyba && !nahrano() && !casovac) casovac = setTimeout(sladit, PRODLEVA); }
}

/** Zeptá se serveru na účet, nebo ho založí. Vrátí { chyba, minut }, nebo { jmeno, token, postup }. Platit to začne až s `pouzij`, protože aplikace nejdřív rozhodne, co s postupem v zařízení. */
export async function vstup({ jmeno, pin, novy }) {
  try { const d = await volej('POST', 'prihlaseni', { jmeno, pin, novy }); return d.token || d.chyba ? d : { chyba: 'spojeni' }; } catch { return { chyba: 'spojeni' }; }
}
export function pouzij({ jmeno, token, postup }) {
  ucet = { jmeno, token, ulozeno: postup && otisk(postup) }; chyba = false; zapis();
  return sladit();
}

/** Před odhlášením se postup ještě nahraje. Vrátí false, když to nejde a odhlášením by se něco ztratilo. */
export async function odhlas(i = false) {
  if (ucet?.token && !nahrano()) { await bezi?.catch(() => {}); await sladit(); if (ucet?.token && !nahrano() && !i) return false; }
  if (ucet?.token) volej('DELETE', 'prihlaseni', undefined, true).catch(() => {});
  ucet = null; clearTimeout(casovac); casovac = null; zapis();
  return true;
}
export async function smaz() {
  try { const d = await volej('DELETE', 'ucet'); if (d.chyba) return false; } catch { return false; }
  ucet = null; clearTimeout(casovac); casovac = null; zapis();
  return true;
}
