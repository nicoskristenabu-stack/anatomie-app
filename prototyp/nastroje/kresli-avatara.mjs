// Kreslí Kosťu, původního avatara aplikace, ve všech pózách do složky avatar/ a jeho hlavu jako ikonu do ikony/ikona.svg.
// Obrázky PNG v ikony/ jsou z ní převedené (512, 192 a 180 bodů), po změně ikony je převeď znovu.
// Spuštění: node nastroje/kresli-avatara.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const INK = '#0c2f34', KOST = '#fff6e0', STIN = '#ead9b0', CERVENA = '#e5433a', TMAVA = '#b92d2b', ZLUTA = '#ffc53d', ZLUTA_T = '#e09a12';
const LEBKA = 'M150 20C92 20 58 56 58 104c0 26 10 42 26 50 6 4 8 10 9 18 2 18 19 26 57 26s55-8 57-26c1-8 3-14 9-18 16-8 26-24 26-50 0-48-34-84-92-84Z';
const TRUP = 'M114 202c-13 1-20 9-21 21l6 61c22 9 80 9 102 0l6-61c-1-12-8-20-21-21Z';

const cara = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

function prsty(x, y, uhel, typ) {
  const paprsky = typ === 'otevrena' ? [[-62, 17], [-24, 22], [2, 24], [27, 22]] : typ === 'ukazuje' ? [[0, 30]] : [];
  const body = paprsky.map(([u, r]) => {
    const a = (uhel + u) * Math.PI / 180;
    return `M${x} ${y}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  }).join('');
  let s = body ? cara(body, 14, INK) : '';
  s += `<circle cx="${x}" cy="${y}" r="15" fill="${INK}"/>`;
  if (body) s += cara(body, 6, KOST);
  s += `<circle cx="${x}" cy="${y}" r="10.5" fill="${KOST}"/>`;
  if (typ !== 'otevrena') {
    const a = uhel * Math.PI / 180, nx = -Math.sin(a), ny = Math.cos(a);
    s += cara([-4, 1, 6].map(k => `M${(x + nx * k + Math.cos(a) * 3).toFixed(1)} ${(y + ny * k + Math.sin(a) * 3).toFixed(1)}l${(Math.cos(a) * 6).toFixed(1)} ${(Math.sin(a) * 6).toFixed(1)}`).join(''), 2.2, INK);
  }
  return s;
}

// ruka: [loket x, loket y, dlaň x, dlaň y, typ dlaně]
function ruka(strana, [lx, ly, dx, dy, typ = 'pest']) {
  const rx = strana === 'L' ? 108 : 192, ry = 218;
  const uhel = Math.atan2(dy - ly, dx - lx) * 180 / Math.PI;
  const sx = rx + (lx - rx) * .5, sy = ry + (ly - ry) * .5;
  const d = `M${rx} ${ry}L${lx} ${ly}`, d2 = `M${lx} ${ly}L${dx} ${dy}`, rukav = `M${rx} ${ry}L${sx} ${sy}`;
  return cara(d, 20, INK) + cara(d, 10, KOST) + cara(rukav, 36, INK) + cara(rukav, 26, CERVENA)
    + cara(d2, 20, INK) + `<circle cx="${lx}" cy="${ly}" r="13" fill="${INK}"/>` + cara(d2, 10, KOST) + `<circle cx="${lx}" cy="${ly}" r="8.5" fill="${KOST}"/>`
    + prsty(dx, dy, uhel, typ);
}

function oci(typ, [gx, gy] = [0, 0]) {
  const dvakrat = f => f(114, -1) + f(186, 1);
  if (typ === 'radost') return dvakrat(x => `<ellipse cx="${x}" cy="112" rx="26" ry="28" fill="${INK}"/>` + cara(`M${x - 14} 117q14-20 28 0`, 7, KOST));
  if (typ === 'spi') return dvakrat(x => `<ellipse cx="${x}" cy="112" rx="26" ry="28" fill="${INK}"/>` + cara(`M${x - 14} 111q14 13 28 0`, 6, KOST));
  return dvakrat(x => `<ellipse cx="${x}" cy="112" rx="26" ry="28" fill="${INK}"/><circle cx="${x + gx}" cy="${112 + gy}" r="12" fill="#fff"/><circle cx="${x + gx * 1.25}" cy="${113 + gy * 1.25}" r="6" fill="${INK}"/><circle cx="${x + gx * 1.25 - 3}" cy="${110 + gy * 1.25}" r="2.4" fill="#fff"/>`);
}
const OBOCI = {
  klid: 'M94 74q18-10 36-3M206 74q-18-10-36-3',
  smutne: 'M92 82q16-3 32-14M208 82q-16-3-32-14',
  zvedle: 'M94 76q18-6 36-1M206 62q-18-12-36-3',
  zadne: ''
};
const PUSA = {
  usmev: `<path d="M112 163q38 26 76 0q-3 21-38 21t-38-21Z" fill="${INK}"/><path d="M119 168q31 16 62 0l-2 5q-29 14-58 0Z" fill="#fff"/>`,
  smich: `<path d="M108 160q42 12 84 0q-2 32-42 32t-42-32Z" fill="${INK}"/><path d="M114 164q36 9 72 0l-2 9q-34 8-68 0Z" fill="#fff"/><path d="M130 187q20-10 40 0q-20 7-40 0Z" fill="${CERVENA}"/>`,
  smutek: cara('M124 181q26-18 52 0', 6, INK),
  rovna: cara('M126 174q22 5 44-4', 6, INK),
  spi: `<ellipse cx="150" cy="175" rx="9" ry="8" fill="${INK}"/>`
};

function postava({ L, P, oko = 'normal', pohled, oboci = 'klid', pusa = 'usmev', naklon = 0, predtim = '', potom = '', rukyVpredu = true }) {
  const hlava = `<g transform="rotate(${naklon} 150 192)">
<path d="${LEBKA}" fill="${STIN}"/><g clip-path="url(#l)"><path d="${LEBKA}" fill="${KOST}" transform="translate(-13 -9)"/></g>
<circle cx="84" cy="146" r="11" fill="${CERVENA}" opacity=".28"/><circle cx="216" cy="146" r="11" fill="${CERVENA}" opacity=".28"/>
${cara('M106 45l9 7 8-9 9 9 9-10 9 10 9-10 9 10 9-9 8 9 9-7', 3.4, '#b99c62')}
<path d="${LEBKA}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
${oci(oko, pohled)}<path d="M150 134c-8 7-12 12-8 16 3 3 7 1 8-2 1 3 5 5 8 2 4-4 0-9-8-16Z" fill="${INK}"/>
${OBOCI[oboci] ? cara(OBOCI[oboci], 6, INK) : ''}${PUSA[pusa]}</g>`;
  const nohy = cara('M130 282v54M170 282v54', 20, INK) + cara('M130 282v54M170 282v54', 10, KOST)
    + cara('M129 284v22M171 284v22', 40, INK) + cara('M129 284v22M171 284v22', 29, TMAVA)
    + [[-1, 124], [1, 176]].map(([s, x]) => `<path d="M${x - s * 14} 350v-13q${s * 2}-9 ${s * 14}-8q${s * 22} 2 ${s * 26} 21Z" fill="${ZLUTA}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`).join('');
  const trup = `<path d="${TRUP}" fill="${CERVENA}"/><g clip-path="url(#t)"><path d="M168 196h50v100h-76q30-40 26-100Z" fill="${TMAVA}" opacity=".55"/></g>
<path d="M128 200l22 34 22-34Z" fill="${INK}"/><path d="M141 201h18v7h-18zM143 211h14v6h-14z" fill="${KOST}"/>
<path d="${TRUP}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="M166 246h24v18q-12 6-24 0Z" fill="${CERVENA}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${cara('M173 250v-13M182 250v-10', 5, ZLUTA)}`;
  const ruce = (L ? ruka('L', L) : '') + (P ? ruka('P', P) : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 364" role="img"><defs><clipPath id="l"><path d="${LEBKA}"/></clipPath><clipPath id="t"><path d="${TRUP}"/></clipPath></defs>
<ellipse cx="150" cy="352" rx="82" ry="9" fill="${INK}" opacity=".22"/>
${predtim}${nohy}${rukyVpredu ? '' : ruce}${trup}${hlava}${rukyVpredu ? ruce : ''}${potom}</svg>`;
}

const kniha = `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M150 236q-28-16-64-9v56q36-7 64 9Z" fill="#fff"/><path d="M150 236q28-16 64-9v56q-36-7-64 9Z" fill="#e8eef0"/></g>`
  + cara('M98 243q22-3 40 5M98 257q22-3 40 5M202 243q-22-3-40 5M202 257q-22-3-40 5', 3.5, '#7fa3a6');
const pohar = `<g transform="translate(238 34)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M-24-20q-20-2-18 14t24 16M24-20q20-2 18 14t-24 16" fill="none"/><path d="M-27-28h54q0 46-27 50q-27-4-27-50Z" fill="${ZLUTA}"/><path d="M-6 20h12v14h-12z" fill="${ZLUTA_T}"/><path d="M-19 34h38v11h-38z" fill="${ZLUTA}"/></g>` + cara('M226 14q0 18 8 26', 5, '#fff3c4');
const zzz = cara('M250 44h20l-20 22h20', 7, KOST) + cara('M276 12h14l-14 16h14', 6, KOST);

const POZY = {
  mava: { L: [72, 262, 92, 296], P: [240, 196, 258, 142, 'otevrena'], pohled: [2, 0] },
  ukazuje: { L: [70, 258, 104, 284], P: [240, 226, 268, 184, 'ukazuje'], pohled: [6, -2], oboci: 'zvedle' },
  premysli: { L: [84, 268, 142, 272], P: [226, 256, 186, 206], pohled: [6, -9], oboci: 'zvedle', pusa: 'rovna', naklon: 5 },
  radost: { L: [54, 194, 38, 134, 'otevrena'], P: [246, 194, 262, 134, 'otevrena'], oko: 'radost', oboci: 'zadne', pusa: 'smich' },
  smutek: { L: [84, 262, 86, 304], P: [216, 262, 214, 304], pohled: [-3, 8], oboci: 'smutne', pusa: 'smutek', naklon: -5 },
  uci: { L: [70, 262, 92, 272], P: [230, 262, 208, 272], pohled: [0, 9], predtim: '', potom: '', kniha: true },
  trofej: { L: [66, 250, 100, 272], P: [246, 170, 238, 92], oko: 'radost', oboci: 'zadne', pusa: 'smich', potom: pohar, naklon: -4 },
  spi: { L: [88, 264, 130, 280], P: [212, 264, 170, 280], oko: 'spi', oboci: 'zadne', pusa: 'spi', naklon: 7, potom: zzz }
};

const cil = fileURLToPath(new URL('../avatar/', import.meta.url));
for (const [nazev, p] of Object.entries(POZY)) {
  let svg = postava(p);
  if (p.kniha) svg = svg.replace('</g>' + ruka('L', p.L), '</g>' + kniha + ruka('L', p.L));
  writeFileSync(cil + nazev + '.svg', svg);
}
const ikona = postava({ pohled: [0, 2], pusa: 'smich' })
  .replace('viewBox="0 0 300 364"', 'viewBox="0 -38 300 300"')
  .replace('</defs>', '</defs>\n<path d="M0-38h300v300H0Z" fill="#0d6b70"/><circle cx="150" cy="112" r="134" fill="#2b8a8e"/>');
writeFileSync(fileURLToPath(new URL('../ikony/ikona.svg', import.meta.url)), ikona);
console.log(Object.keys(POZY).join(', '), 'a ikona');
