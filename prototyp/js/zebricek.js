// Společný žebříček: spojení s tabulkou (zebricek/Kod.gs) a převod na to, co aplikace kreslí. Bez vazby na obrazovku.

/** Volání žebříčku. Chyba má v poli kod důvod z tabulky, nebo „spojeni“, když se odpověď nedočká. */
export function spojeni(adresa, nacti = (...a) => fetch(...a)) {
  const posli = async p => {
    let o;
    try { o = await (await nacti(adresa, { method: 'POST', body: JSON.stringify(p), keepalive: true, signal: AbortSignal.timeout(30000) })).json(); } // tělo jako prostý text, jinak by Google dotaz odmítl (CORS); keepalive: výsledek odejde, i když se stránka hned zavře
    catch (e) { throw Object.assign(new Error('spojeni', { cause: e }), { kod: 'spojeni' }); }
    if (o.chyba) throw Object.assign(new Error(o.chyba), { kod: o.chyba });
    return o;
  };
  return {
    prihlas: (kod, jmeno, pin) => posli({ co: 'prihlas', kod, jmeno, pin }),
    stav: ({ kod, klic }) => posli({ co: 'stav', kod, klic }),
    start: ({ kod, klic }, kolo, test, pokus) => posli({ co: 'start', kod, klic, kolo, test, pokus }),
    zapis: ({ kod, klic }, kolo, test, { body, spravne, cas }) => posli({ co: 'zapis', kod, klic, kolo, test, body, spravne, cas })
  };
}

/** Hráči jednoho kola z odpovědi tabulky. testy[i] = výsledek i-tého testu, nebo null; zacate[i] = pokus začal a není odevzdaný. */
export function hraciKola(data, kolo, testu, ja) {
  const podle = new Map(data.hraci.map(jmeno => [jmeno, { jmeno, ja: jmeno === ja, testy: Array(testu).fill(null), zacate: [] }]));
  for (const { kolo: k, jmeno, test, body, spravne, cas } of data.vysledky) {
    const h = podle.get(jmeno);
    if (!h || k !== kolo || test > testu) continue;
    if (body === null) h.zacate[test - 1] = true;
    else h.testy[test - 1] = { body, spravne, cas };
  }
  return [...podle.values()];
}

/** Totéž pro ukázku bez tabulky: smyšlení soupeři podle dne kola a výsledky z tohoto zařízení. */
export const hraciUkazky = (s, vysledky, den) => [
  ...s.souperi.map(h => ({ jmeno: h.jmeno, ja: false, zacate: [], testy: h.body.map((body, i) => body === null || h.dny[i] > den ? null : { body, spravne: Math.ceil(body / 5), cas: 300 - 4 * body }) })),
  { jmeno: 'Ty', ja: true, zacate: [], testy: s.testy.map(t => vysledky[t.id] ?? null) }
];
