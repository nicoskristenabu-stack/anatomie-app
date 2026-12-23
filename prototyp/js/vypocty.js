// Pravidla aplikace bez vazby na obrazovku: dny, streak, vstupní test, levely, soutěž.

export const den = (posun = 0, ted = new Date()) => {
  const d = new Date(ted.getFullYear(), ted.getMonth(), ted.getDate() + posun, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const datum = iso => { const [r, m, d] = iso.split('-').map(Number); return new Date(r, m - 1, d, 12); };
export const plusDny = (iso, n) => den(n, datum(iso));
export const rozdil = (a, b) => Math.round((datum(b) - datum(a)) / 864e5);

// Streak = počet po sobě jdoucích aktivních dnů. Dnešek ještě nemusí být splněný.
export function streak(dny, dnes) {
  const s = new Set(dny);
  let d = s.has(dnes) ? dnes : plusDny(dnes, -1), n = 0;
  while (s.has(d)) { n++; d = plusDny(d, -1); }
  return n;
}

export const levelZBodu = (pasma, body) => pasma.filter(p => body >= p.od).at(-1).level;

// Vstupní test: správně +4, špatně -1, Nevím 0 (hodnoty jsou v levely.json), nejméně 0 bodů.
export const bodyTestu = (p, odpovedi) => Math.max(0, odpovedi.reduce((a, x) => a + (x.ok ? p.spravne : x.volba === null ? 0 : p.spatne), 0));
export const konciDriv = (p, odpovedi) => odpovedi.length === p.konecPo && bodyTestu(p, odpovedi) < p.konecPod;

// Soutěž: správná odpověď má body podle rychlosti (stupně jsou v soutez.json), špatná nebo žádná 0.
export const bodyZaOdpoved = (s, spravne, ms) => spravne ? (s.body.find(b => ms <= b.doSekund * 1000) ?? s.body.at(-1)).body : 0;
export const maxBodu = (s, t) => t.otazek * s.body[0].body;
export const vysledekTestu = odpovedi => ({
  body: odpovedi.reduce((a, x) => a + x.body, 0),
  spravne: odpovedi.filter(x => x.ok).length,
  cas: Math.round(odpovedi.reduce((a, x) => a + x.ms, 0) / 1000)
});

/** Pořadí hráčů: součet bodů, při shodě víc správných odpovědí, pak kratší čas. Nenapsaný test je za 0 a plný čas. */
export function poradi(s, hraci) {
  const soucet = (h, f) => h.testy.reduce((a, x, i) => a + f(x, s.testy[i]), 0);
  const klic = h => [h.celkem, h.spravne, -h.cas];
  const porovnej = (a, b) => { const x = klic(a), y = klic(b), i = x.findIndex((c, j) => c !== y[j]); return i < 0 ? 0 : y[i] - x[i]; };
  return hraci.map(h => ({
    ...h,
    hotovo: h.testy.filter(Boolean).length,
    celkem: soucet(h, x => x?.body ?? 0),
    spravne: soucet(h, x => x?.spravne ?? 0),
    cas: soucet(h, (x, t) => x?.cas ?? t.otazek * s.sekundNaOtazku)
  })).sort((a, b) => porovnej(a, b) || a.jmeno.localeCompare(b.jmeno, 'cs'))
    .map((h, i, v) => ({ ...h, misto: v.findIndex(x => !porovnej(x, h)) + 1 }));
}

export const zamichej = pole => {
  const p = [...pole];
  for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return p;
};

// české tvary: 1 den, 2 dny, 5 dní
export const tvar = (n, a, b, c) => `${n} ${n === 1 ? a : n > 1 && n < 5 ? b : c}`;
