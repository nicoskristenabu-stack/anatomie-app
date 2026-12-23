// Spojování dvojic provázky: na kartách jsou háčky a mezi nimi se natahuje lano, klepnutím nebo tažením.
// spoje[levá] = pravá nebo null. Strana 0 je levá, 1 pravá. Co je správně, se ukáže až po vyhodnocení.

export const PRAZDNE = () => [null, null, null, null];
export const odpoj = (spoje, strana, i) => spoje.map((p, l) => (strana ? p : l) === i ? null : p);
export const spoj = (spoje, levy, pravy) => odpoj(spoje, 1, pravy).with(levy, pravy);
/** Které levé pojmy jsou spojené správně: v zadání patří k sobě ty se stejným číslem. */
export const dobre = spoje => spoje.map((p, l) => p === l);

/** Klepnutí na kartu: první vybere, druhé na opačné straně spojí. Stejná dvojice podruhé se odpojí. */
export function klepnuti({ spoje, vybrano }, strana, i) {
  if (!vybrano || vybrano[0] === strana) return { spoje, vybrano: vybrano?.[1] === i ? null : [strana, i] };
  const [l, p] = strana ? [vybrano[1], i] : [i, vybrano[1]];
  return { spoje: spoje[l] === p ? odpoj(spoje, 0, l) : spoj(spoje, l, p), vybrano: null };
}

/** Vloží do slov od dané délky měkká rozdělovníková znaménka (la|tis|si|mus), aby se vešla na úzkou kartu nebo do bubliny. */
const SAM = 'aeiouyáéěíóúůý', SLABIKA = new RegExp(`(?<=\\p{L}{2}[${SAM}])(?=[^${SAM}][lrhř]?[${SAM}]\\p{L})|(?<=\\p{L}[${SAM}][^${SAM}])(?=[^${SAM}lrhř][${SAM}]\\p{L})`, 'giu');
export const delitelne = (t, od = 9) => t.replace(/\p{L}+/gu, slovo => slovo.length < od ? slovo : slovo.replace(SLABIKA, '\u00ad'));

/* ---------- kreslení a ovládání ---------- */
const BARVY = ['#ffc53d', '#4fc4cc', '#b79bf2', '#f79a56'], DOBRE = '#2fbf8f', SPATNE = '#e5483d', INK = '#0c2f34';
const PRAH = 8; // o kolik pixelů se musí prst pohnout, aby to bylo tažení a ne klepnutí
const klid = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

const krivka = (a, b, pruves) => { const dx = (b.x - a.x) * .32; return `M${a.x} ${a.y}C${a.x + dx} ${a.y + pruves} ${b.x - dx} ${b.y + pruves} ${b.x} ${b.y}`; };
const lano = (d, barva) => `<path d="${d}" stroke="${INK}" stroke-width="10"/><path d="${d}" stroke="${barva}" stroke-width="6"/><path d="${d}" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="butt" stroke-dasharray="2.5 6"/>`;
const ocko = ({ x, y }, barva) => `<circle cx="${x}" cy="${y}" r="6" stroke="${INK}" stroke-width="8"/><circle cx="${x}" cy="${y}" r="6" stroke="${barva}" stroke-width="4"/>`;
const znacka = ({ x, y }, ok) => `<circle cx="${x}" cy="${y}" r="11" fill="${ok ? '#0b7a5c' : '#c22a22'}" stroke="${INK}" stroke-width="2.5"/><path d="${ok ? `M${x - 5} ${y}l4 4 6-7` : `M${x - 4} ${y - 4}l8 8m0-8l-8 8`}" stroke="#fff" stroke-width="3"/>`;

/**
 * Oživí spojování v prvku .pary, kde už jsou karty button[data-strana][data-i] a svg.lana.
 * zmena(spoje) se zavolá po každém spojení i odpojení. S hotovo = true jen ukáže výsledek.
 */
export function provazky(prvek, { spoje, hotovo = false, zmena = () => {} }) {
  const svg = prvek.querySelector('.lana'), karty = [...prvek.querySelectorAll('[data-strana]')];
  const karta = (strana, i) => karty.find(k => +k.dataset.strana === strana && +k.dataset.i === i);
  const kod = k => [+k.dataset.strana, +k.dataset.i];
  const barva = l => BARVY[karty.filter(k => k.dataset.strana === '0').indexOf(karta(0, l))]; // podle řádku, ať barva nic neprozradí
  const nazvy = new Map(karty.map(k => [k, k.textContent.replaceAll('\u00ad', '')]));
  const kmity = new Map(); // spoj -> kdy vznikl, chvíli se po něm houpe
  let vybrano = null, tah = null, mys = null, cil = null, ceka = false, poTahu = false;

  function hacek(strana, i) { // kde na háčku karty visí očko
    const r = karta(strana, i).getBoundingClientRect(), c = prvek.getBoundingClientRect();
    return { x: (strana ? r.left - 11 : r.right + 11) - c.left, y: r.top + r.height / 2 - c.top };
  }
  function tvarHacku(strana, i) {
    const { x, y } = hacek(strana, i), s = strana ? -1 : 1, d = `M${x - 15 * s} ${y}h${8 * s}c${10 * s} 0 ${15 * s} -2 ${15 * s} -12`;
    return `<path d="${d}" stroke="${INK}" stroke-width="8"/><path d="${d}" stroke="#dfe9e8" stroke-width="3.5"/>`;
  }
  function pruves(a, b, klic, ted) {
    const zaklad = Math.min(34, 8 + Math.hypot(b.x - a.x, b.y - a.y) * .1), t = (ted - (kmity.get(klic) ?? -1e9)) / 1000;
    if (klid?.matches || t > .9) { kmity.delete(klic); return zaklad; }
    return zaklad * (1 + 1.5 * Math.exp(-5 * t) * Math.cos(20 * t));
  }
  function kresli(ted = performance.now()) {
    if (!prvek.isConnected) return;
    const drzi = tah?.jede ? tah.odkud : vybrano, ok = dobre(spoje);
    let t = karty.map(k => tvarHacku(...kod(k))).join('');
    spoje.forEach((p, l) => {
      if (p === null || (tah?.jede && (tah.odkud[0] ? p : l) === tah.odkud[1])) return; // tažený provázek se kreslí níž
      const a = hacek(0, l), b = hacek(1, p), c = hotovo ? ok[l] ? DOBRE : SPATNE : barva(l);
      t += lano(krivka(a, b, pruves(a, b, `${l}-${p}`, ted)), c) + (hotovo ? znacka(a, ok[l]) + znacka(b, ok[l]) : ocko(a, c) + ocko(b, c));
    });
    if (drzi) { // volný konec: jde za prstem nebo myší, jinak visí z háčku
      const a = hacek(...drzi), s = drzi[0] ? -1 : 1, levy = drzi[0] ? cil : drzi, c = levy ? barva(levy[1]) : '#fff6e0'; // barvu určuje levá strana, bez ní je lano bílé
      const b = cil ? hacek(...cil) : tah?.jede ?? mys ?? { x: a.x + 12 * s, y: a.y + 30 };
      t += lano(krivka(a, b, tah?.jede || mys ? 12 : 16), c) + ocko(a, c) + ocko(b, c);
    }
    svg.innerHTML = t;
    if (kmity.size) znovu();
  }
  function znovu() { if (!ceka) { ceka = true; requestAnimationFrame(ted => { ceka = false; kresli(ted); }); } }

  function obnov() {
    const ok = dobre(spoje), drzi = tah?.jede ? tah.odkud : vybrano;
    for (const k of karty) {
      const [s, i] = kod(k), l = s ? spoje.indexOf(i) : i, druhy = l < 0 || spoje[l] === null ? null : karta(1 - s, s ? l : spoje[l]);
      k.classList.toggle('vybrano', drzi?.[0] === s && drzi[1] === i);
      k.classList.toggle('cil', cil?.[0] === s && cil[1] === i);
      if (hotovo) { k.disabled = true; k.classList.add(druhy && ok[l] ? 'ano' : 'ne'); }
      k.setAttribute('aria-pressed', String(drzi?.[0] === s && drzi[1] === i));
      k.setAttribute('aria-label', nazvy.get(k) + (druhy ? `, spojeno s: ${nazvy.get(druhy)}${hotovo ? ok[l] ? ', správně' : ', špatně' : ''}` : ''));
    }
    znovu();
  }
  function nastav(nove) {
    if (nove.some((p, l) => p !== spoje[l])) {
      nove.forEach((p, l) => { if (p !== null && p !== spoje[l]) kmity.set(`${l}-${p}`, performance.now()); });
      spoje = nove; zmena(spoje);
    }
    obnov();
  }

  const bod = e => { const c = prvek.getBoundingClientRect(); return { x: e.clientX - c.left, y: e.clientY - c.top }; };
  function podPrstem(e, strana) { // karta na dané straně, i kousek před háčkem, ať se dá trefit prstem
    const k = karty.find(q => { const r = q.getBoundingClientRect(); return +q.dataset.strana === strana && e.clientX > r.left - (strana ? 34 : 6) && e.clientX < r.right + (strana ? 6 : 34) && e.clientY > r.top - 7 && e.clientY < r.bottom + 7; });
    return k ? kod(k) : null;
  }
  function pustTah() { tah = cil = null; }

  if (!hotovo) {
    prvek.addEventListener('click', e => {
      const k = e.target.closest('[data-strana]');
      if (!k || poTahu) return;
      const n = klepnuti({ spoje, vybrano }, ...kod(k)); vybrano = n.vybrano; mys = null; nastav(n.spoje);
    });
    prvek.addEventListener('pointerdown', e => {
      const k = e.target.closest('[data-strana]'); poTahu = false;
      if (k && e.isPrimary && e.button === 0) tah = { odkud: kod(k), id: e.pointerId, x: e.clientX, y: e.clientY, jede: null };
    });
    prvek.addEventListener('pointermove', e => {
      if (tah && e.pointerId === tah.id) {
        if (!tah.jede) {
          if (Math.hypot(e.clientX - tah.x, e.clientY - tah.y) < PRAH) return;
          prvek.setPointerCapture(e.pointerId); vybrano = null;
        }
        tah.jede = bod(e); cil = podPrstem(e, 1 - tah.odkud[0]); obnov();
      } else if (vybrano && e.pointerType === 'mouse') { mys = bod(e); cil = podPrstem(e, 1 - vybrano[0]); obnov(); }
    });
    prvek.addEventListener('pointerup', e => {
      if (!tah || e.pointerId !== tah.id) return;
      const { odkud, jede } = tah, kam = cil; pustTah();
      if (!jede) return; // bylo to klepnutí, vyřídí ho click
      poTahu = true; setTimeout(() => { poTahu = false; }); mys = null;
      nastav(!kam ? odpoj(spoje, ...odkud) : odkud[0] ? spoj(spoje, kam[1], odkud[1]) : spoj(spoje, odkud[1], kam[1]));
    });
    prvek.addEventListener('pointercancel', () => { pustTah(); obnov(); });
    prvek.addEventListener('pointerleave', () => { if (!tah) { mys = cil = null; obnov(); } });
  }
  new ResizeObserver(() => {
    prvek.classList.toggle('posuvne', document.documentElement.scrollHeight > innerHeight + 1); // když se stránka posouvá, svislý tah z karty patří posunu a provázek se tahá za háček
    kresli();
  }).observe(prvek);
  obnov();
}
