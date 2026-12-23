// Adresy /api/… a kontrola toho, co na ně přijde. `ucet(klic)` vrátí účet, na Cloudflare ho dodá index.js, v testech paměť.
const NEJVIC = 64 * 1024; // celý postup má pár kB
const odpoved = (data, stav = 200) => Response.json(data, { status: stav, headers: { 'cache-control': 'no-store' } });
const chyba = (kod, stav) => odpoved({ chyba: kod }, stav);

/** Jméno, jak se ukazuje, a klíč, podle kterého se hledá: na velikosti písmen a mezerách nezáleží. */
export function jmenoAKlic(vstup) {
  const jmeno = typeof vstup === 'string' ? vstup.normalize('NFKC').trim().replace(/\s+/g, ' ') : '';
  return /^[\p{L}\p{M}\p{N} ._-]{2,20}$/u.test(jmeno) && /[\p{L}\p{N}]/u.test(jmeno) ? { jmeno, klic: jmeno.toLocaleLowerCase('cs') } : null;
}
export const dobryPin = pin => typeof pin === 'string' && /^\d{4,8}$/.test(pin);

/** Přihlášené zařízení posílá klíč účtu a tajné číslo, které dostalo při přihlášení. */
const doTokenu = (klic, tajne) => `${encodeURIComponent(klic)}:${tajne}`;
function zTokenu(pozadavek) {
  const m = /^Bearer ([^\s:]{1,300}):([0-9a-f]{64})$/.exec(pozadavek.headers.get('authorization') ?? '');
  try { return m && { klic: decodeURIComponent(m[1]), tajne: m[2] }; } catch { return null; }
}
async function telo(pozadavek) {
  if (Number(pozadavek.headers.get('content-length')) > NEJVIC) return null;
  const t = await pozadavek.text();
  if (t.length > NEJVIC) return null;
  try { return JSON.parse(t); } catch { return null; }
}

export async function api(pozadavek, { ucet, sPinem }) {
  const { pathname } = new URL(pozadavek.url), metoda = pozadavek.method;
  if (pathname === '/api/prihlaseni' && metoda === 'GET') return odpoved({ pin: sPinem });
  if (pathname === '/api/prihlaseni' && metoda === 'POST') {
    const d = await telo(pozadavek), j = jmenoAKlic(d?.jmeno);
    if (!j) return chyba('jmeno', 400);
    if (sPinem && !dobryPin(d.pin)) return chyba('format-pinu', 400);
    const { tajne, stav, ...v } = await ucet(j.klic).vstup({ jmeno: j.jmeno, pin: d.pin, novy: d.novy === true });
    return odpoved(tajne ? { ...v, token: doTokenu(j.klic, tajne) } : v, stav);
  }
  const cesta = `${metoda} ${pathname}`, u = zTokenu(pozadavek);
  if (!['GET /api/postup', 'PUT /api/postup', 'DELETE /api/prihlaseni', 'DELETE /api/ucet'].includes(cesta)) return chyba('neexistuje', 404);
  if (!u) return chyba('odhlaseno', 401);
  const co = ucet(u.klic);
  const { stav, ...v } = cesta === 'GET /api/postup' ? await co.postup(u.tajne)
    : cesta === 'PUT /api/postup' ? await co.uloz(u.tajne, await telo(pozadavek))
    : cesta === 'DELETE /api/prihlaseni' ? await co.odhlas(u.tajne) : await co.smaz(u.tajne);
  return odpoved(v, stav);
}
