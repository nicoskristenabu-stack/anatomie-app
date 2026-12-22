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

// Správná odpověď: hned bodyMax, na konci limitu bodyMin. Špatná nebo žádná: 0.
export function bodyZaOdpoved(s, spravne, ms) {
  if (!spravne) return 0;
  const zbyva = Math.max(0, 1 - ms / (s.sekundNaOtazku * 1000));
  return Math.round((s.bodyMin + (s.bodyMax - s.bodyMin) * zbyva) / 10) * 10;
}

export function poradi(s, vysledky, ja = 'Ty') {
  const moje = s.testy.map(t => vysledky[t.id]?.body ?? null);
  const soucet = b => b.reduce((a, x) => a + (x ?? 0), 0);
  return [...s.souperi.map(h => ({ jmeno: h.jmeno, body: h.body })), { jmeno: ja, body: moje, ja: true }]
    .map(h => ({ ...h, celkem: soucet(h.body) }))
    .sort((a, b) => b.celkem - a.celkem)
    .map((h, i, v) => ({ ...h, misto: v.findIndex(x => x.celkem === h.celkem) + 1 }));
}

export const zamichej = pole => {
  const p = [...pole];
  for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return p;
};

// české tvary: 1 den, 2 dny, 5 dní
export const tvar = (n, a, b, c) => `${n} ${n === 1 ? a : n > 1 && n < 5 ? b : c}`;
