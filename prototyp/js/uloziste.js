// Jestli postup v tomhle prohlížeči vydrží a kód postupu, kterým se dá přenést jinam.
import { rozdil, plusDny } from './vypocty.js';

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

/* ---------- kód postupu ---------- */
const ZNACKA = 'ANATOMIE1.', OD = '2026-01-01'; // dny se v kódu počítají od začátku roku 2026, ať je krátký

/** Rozdělaný kvíz, odpovědi z testů a to, které otázky už v testech byly, se nepřenáší. */
export function doKodu(s) {
  const o = s.vstupni, data = {
    l: s.level, x: s.xp, p: s.posun, d: [...new Set(s.dny)].map(d => rozdil(OD, d)),
    v: o && [o.body, o.level, o.spravne, o.spatne, o.nevim, +o.driv],
    h: Object.fromEntries(Object.entries(s.hotove).map(([l, x]) => [l, x.chyby])),
    t: Object.fromEntries(Object.entries(s.testy).map(([id, casti]) => [id, Array.from(casti, x => x ? [x.nej, x.body, x.pokusu] : null)]))
  };
  return ZNACKA + btoa(JSON.stringify(data)).replace(/=+$/, '').replaceAll('+', '-').replaceAll('/', '.');
}

const cele = (x, od, po) => Number.isInteger(x) && x >= od && x <= po;
const vMezich = (x, po) => Number.isInteger(x) ? Math.min(Math.max(x, 0), po) : 0;
/** Vrátí část stavu, nebo null, když to není celý kód. Kód mohl kdokoli upravit, proto z něj projdou jen čísla v mezích a známé záložky. */
export function zKodu(kod, { levelu, zalozky }) {
  const k = kod.replace(/[^A-Za-z0-9.-]/g, '');
  if (!k.startsWith(ZNACKA)) return null;
  let d; try { d = JSON.parse(atob(k.slice(ZNACKA.length).replaceAll('-', '+').replaceAll('.', '/'))); } catch { return null; }
  if (!cele(d?.l, 1, levelu + 1)) return null;
  const hotove = {}, testy = {};
  for (const [l, chyby] of Object.entries(d.h ?? {})) if (cele(+l, 1, levelu) && Number.isInteger(chyby)) hotove[+l] = { chyby: vMezich(chyby, 100) };
  for (const [id, casti] of Object.entries(zalozky)) {
    const c = d.t?.[id];
    if (Array.isArray(c)) testy[id] = c.slice(0, casti).map(x => cele(x?.[0], 0, Infinity) ? { nej: vMezich(x[0], 100), body: vMezich(x[1], 100), pokusu: vMezich(x[2], 1e4) } : null);
  }
  const v = d.v, vstupni = Array.isArray(v) && cele(v[0], 0, 100) && cele(v[1], 1, levelu)
    ? { body: v[0], level: v[1], spravne: vMezich(v[2], 100), spatne: vMezich(v[3], 100), nevim: vMezich(v[4], 100), driv: !!v[5] } : null;
  const dny = (Array.isArray(d.d) ? d.d : []).filter(n => cele(n, 0, 36500)).map(n => plusDny(OD, n));
  return { level: d.l, vstupni, hotove, xp: vMezich(d.x, 1e7), dny, posun: vMezich(d.p, 3650), testy };
}
