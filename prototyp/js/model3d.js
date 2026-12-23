// Jedna 3D poznávačka pro celou aplikaci. Načte se, až když je potřeba, a přesouvá se mezi záložkou a otázkami.
const KOREN = new URL('../../', import.meta.url), WEB = new URL('poznavacka-3d/web/', KOREN).href;
const prvek = document.createElement('div');
let slib = null;

/** Načte model (asi 5 MB). Když to nejde, třeba bez WebGL, vrátí null a další volání to zkusí znovu. */
export function nacti3D(databaze) {
  slib ??= import(WEB + 'poznavacka.js')
    .then(m => m.spustPoznavacku(prvek, { zaklad: WEB, databaze, mluvci: new URL('prototyp/avatar/ukazuje.svg', KOREN).href }))
    .catch(e => { console.error(e); return null; })
    .then(p => { if (!p) slib = null; return p; });
  return slib;
}
/** Ukáže poznávačku v daném místě stránky. */
export const umisti3D = misto => misto.append(prvek);
export { autoriModelu } from '../../poznavacka-3d/web/licence.js';
