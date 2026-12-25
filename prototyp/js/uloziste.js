// Jestli postup v tomhle prohlížeči vydrží a kód postupu, kterým se dá přenést jinam.
import { zeStavu, doStavu, ocisti } from './postup.js';

/** Safari na Macu a každý prohlížeč na iPhonu a iPadu, i Chrome tam jede na jádru Safari. Chrome a Edge jinde hlásí 537.36, Firefox nic. */
const jadroSafari = ua => /AppleWebKit\/605/.test(ua);

/**
 * natrvalo   postup zůstane i po zavření
 * dozavreni  aplikace běží vložená v cizí stránce (třeba claude.ai) a Safari takové úložiště po zavření smaže
 * vubec      úložiště je zakázané nebo plné: anonymní okno, zakázané cookies třetích stran
 */
export function jakUklada(okno = window) {
  try {
    const zkouska = 'anatomie-zkouska';
    okno.localStorage.setItem(zkouska, '1');
    okno.localStorage.removeItem(zkouska);
  } catch { return 'vubec'; }
  return okno.parent !== okno && jadroSafari(okno.navigator.userAgent) ? 'dozavreni' : 'natrvalo';
}

const ZNACKA = 'ANATOMIE1.';
export const doKodu = stav => ZNACKA + btoa(JSON.stringify(zeStavu(stav))).replace(/=+$/, '').replaceAll('+', '-').replaceAll('/', '.');
/** Vrátí část stavu, nebo null, když to není celý kód. */
export function zKodu(kod, meze) {
  const k = kod.replace(/[^A-Za-z0-9.-]/g, '');
  if (!k.startsWith(ZNACKA)) return null;
  let d; try { d = ocisti(JSON.parse(atob(k.slice(ZNACKA.length).replaceAll('-', '+').replaceAll('.', '/'))), meze); } catch { return null; }
  if (!d?.l) return null;
  const { restart, ...stav } = doStavu(d, { testy: {} }); // kolikrátý je to začátek, patří k účtu, ne ke kódu
  return stav;
}

const PRENOS = '#postup=';
/** Odkaz na jinou adresu aplikace, který s sebou vezme i postup. Co je za #, prohlížeč serveru neposílá. */
export const doOdkazu = (adresa, stav) => stav.level ? adresa + PRENOS + doKodu(stav) : adresa;
/** Kód z takového odkazu, nebo null, když v adrese žádný není. */
export const zOdkazu = hash => hash.startsWith(PRENOS) ? hash.slice(PRENOS.length) : null;
