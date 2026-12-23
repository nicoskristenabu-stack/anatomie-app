// Postup v podobě, ve které putuje kódem i na server: jen čísla, bez rozdělaného kvízu a bez rozboru odpovědí.
// Používá ho aplikace i server, proto tu není nic z prohlížeče.
//   r restarty, l level, x XP, p posun dnů, d dny od začátku roku 2026, v vstupní test, h chyby v hotových levelech, t výsledky testů [nejlepší, poslední, pokusů]
import { rozdil, plusDny } from './vypocty.js';

const OD = '2026-01-01';

export function zeStavu(s) {
  const o = s.vstupni;
  return ocisti({
    r: s.restart ?? 0, l: s.level, x: s.xp, p: s.posun, d: s.dny.map(d => rozdil(OD, d)),
    v: o && [o.body, o.level, o.spravne, o.spatne, o.nevim, +o.driv],
    h: Object.fromEntries(Object.entries(s.hotove).map(([l, x]) => [l, x.chyby])),
    t: Object.fromEntries(Object.entries(s.testy).map(([id, casti]) => [id, Array.from(casti, x => x ? [x.nej, x.body, x.pokusu] : null)]))
  });
}

/** Opačný převod. Rozbor odpovědí na serveru není, vezme se z postupu v tomhle zařízení, když jde o stejný výsledek. */
export function doStavu(d, stav) {
  const o = d.v, stejne = (stav.restart ?? 0) === d.r;
  return {
    restart: d.r, level: d.l, xp: d.x, posun: d.p, dny: d.d.map(n => plusDny(OD, n)),
    vstupni: o && { body: o[0], level: o[1], spravne: o[2], spatne: o[3], nevim: o[4], driv: !!o[5] },
    hotove: Object.fromEntries(Object.entries(d.h).map(([l, chyby]) => [l, { chyby }])),
    testy: Object.fromEntries(Object.entries(d.t).map(([id, casti]) => [id, casti.map((c, i) => {
      if (!c) return null;
      const [nej, body, pokusu] = c, tady = stejne && stav.testy[id]?.[i];
      return tady?.odpovedi && tady.body === body ? { ...tady, nej, pokusu } : { nej, body, pokusu };
    })]))
  };
}

const cele = (x, od, po) => Number.isInteger(x) && x >= od && x <= po;
const vMezich = (x, po) => Number.isInteger(x) ? Math.min(Math.max(x, 0), po) : 0;
const zaznamy = x => x && typeof x === 'object' && !Array.isArray(x) ? Object.entries(x).slice(0, 500) : [];
/** Propustí jen čísla v mezích, protože kód i to, co přijde na server, mohl kdokoli upravit. `meze` zná aplikace: počet levelů a { záložka: počet částí }. */
export function ocisti(d, { levelu = 500, zalozky } = {}) {
  if (!d || !cele(d.l, 0, levelu + 1)) return null;
  const h = {}, t = {}, v = d.v;
  for (const [l, chyby] of zaznamy(d.h)) if (cele(+l, 1, levelu) && Number.isInteger(chyby)) h[+l] = vMezich(chyby, 100);
  for (const [id, casti] of zaznamy(d.t).sort(([a], [b]) => a < b ? -1 : 1)) {
    const pocet = zalozky ? Object.hasOwn(zalozky, id) && zalozky[id] : /^[a-z][a-z0-9_]{0,39}$/.test(id) && 20;
    if (pocet && Array.isArray(casti)) t[id] = casti.slice(0, pocet).map(x => cele(x?.[0], 0, 1e6) ? [vMezich(x[0], 100), vMezich(x[1], 100), vMezich(x[2], 1e4)] : null);
  }
  return {
    r: vMezich(d.r, 1e6), l: d.l, x: vMezich(d.x, 1e7), p: vMezich(d.p, 3650),
    d: [...new Set(Array.isArray(d.d) ? d.d.filter(n => cele(n, 0, 36500)) : [])].sort((a, b) => a - b).slice(-3660),
    v: Array.isArray(v) && cele(v[0], 0, 100) && cele(v[1], 1, levelu) ? [v[0], v[1], vMezich(v[2], 100), vMezich(v[3], 100), vMezich(v[4], 100), v[5] ? 1 : 0] : null,
    h, t
  };
}

const vic = (a, b, klic) => !a ? b : !b ? a : klic(b) > klic(a) ? b : a;
/** Spojí postup ze dvou zařízení tak, aby se nic neztratilo. Na pořadí nezáleží. Kdo začal úplně od začátku později, má přednost. */
export function slouc(a, b) {
  if (!a || !b) return a || b;
  if (a.r !== b.r) return a.r > b.r ? a : b;
  const h = { ...a.h }, t = { ...a.t };
  for (const [l, chyby] of Object.entries(b.h)) h[l] = Math.min(chyby, h[l] ?? Infinity);
  for (const [id, casti] of Object.entries(b.t)) {
    const x = t[id] ?? [];
    t[id] = Array.from({ length: Math.max(x.length, casti.length) }, (_, i) => {
      const [p, q] = [x[i], casti[i]], posledni = vic(p, q, c => c[2] * 1e3 + c[1]);
      return posledni ? [Math.max(p?.[0] ?? 0, q?.[0] ?? 0), posledni[1], posledni[2]] : null;
    });
  }
  let l = Math.max(a.l, b.l);
  while (l && l in h) l++; // každé zařízení mohlo dokončit jiný level
  return ocisti({ r: a.r, l, x: Math.max(a.x, b.x), p: Math.max(a.p, b.p), d: [...a.d, ...b.d], v: vic(a.v, b.v, c => c[1] * 1e3 + c[0]), h, t });
}
/** Stejný zápis pro stejný postup, i když vznikl v jiném pořadí. */
export const otisk = d => JSON.stringify(d);
