// Jeden účet: jméno, otisk PINu, přihlášená zařízení a postup. Každý účet běží samostatně, takže se dva zápisy nikdy nepotkají.
// Nic z Cloudflare tu není, úložiště dostane zvenku. Díky tomu ho jde zkoušet v `npm test`.
import { ocisti, slouc } from '../prototyp/js/postup.js';

const POKUSU = 5, ZAMEK = 15 * 60e3, NEJDELSI_ZAMEK = 24 * 36e5; // po každých pěti špatných PINech se čeká, pokaždé dvakrát déle
const ZARIZENI = 20, OBNOVA = 20_000; // kolik zařízení může být přihlášených; kolikrát se PIN prožene otiskem

const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const nahodne = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const text = t => new TextEncoder().encode(t);
const otisk = async t => hex(await crypto.subtle.digest('SHA-256', text(t)));
async function otiskPinu(pin, sul) {
  const klic = await crypto.subtle.importKey('raw', text(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text(sul), iterations: OBNOVA }, klic, 256));
}
/** Porovnání, které trvá stejně dlouho, ať se liší kterýkoli znak. */
const shodne = (a, b) => { let r = a.length ^ b.length; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };

export class Ucet {
  constructor(uloziste, { sPinem = true, ted = Date.now } = {}) { Object.assign(this, { uloziste, sPinem, ted, fronta: Promise.resolve() }); }
  cti() { return this.uloziste.get('ucet'); }
  zapis(u) { return this.uloziste.put('ucet', u); }
  /** Požadavky na jeden účet jdou po jednom. Jinak by se dvě založení stejného jména přepsala a zámek by šel obejít desítkami PINů najednou. */
  poJednom(co) { return this.fronta = this.fronta.catch(() => {}).then(co); }

  /** S PINem je založení a přihlášení každé zvlášť, aby nikdo omylem nevlezl do cizího účtu. Bez PINu stačí jméno. */
  vstup({ jmeno, pin, novy }) {
    return this.poJednom(async () => {
      let u = await this.cti();
      if (this.sPinem && novy && u) return { chyba: 'obsazeno', stav: 409 };
      if (this.sPinem && !novy && !u) return { chyba: 'neznam', stav: 404 };
      u ??= { jmeno, postup: null, zarizeni: [], spatne: 0, zamceno: 0 };
      if (this.sPinem) {
        const zbyva = u.zamceno - this.ted();
        if (zbyva > 0) return { chyba: 'zamceno', minut: Math.ceil(zbyva / 60e3), stav: 429 };
        if (!u.pin) { const sul = nahodne(16); u = { ...u, sul, pin: await otiskPinu(pin, sul) }; } // nový účet, nebo účet z doby bez PINu
        else if (!shodne(await otiskPinu(pin, u.sul), u.pin)) {
          const spatne = u.spatne + 1, zamek = spatne % POKUSU ? 0 : Math.min(ZAMEK * 2 ** (spatne / POKUSU - 1), NEJDELSI_ZAMEK);
          await this.zapis({ ...u, spatne, zamceno: zamek && this.ted() + zamek });
          return zamek ? { chyba: 'zamceno', minut: Math.ceil(zamek / 60e3), stav: 429 } : { chyba: 'pin', stav: 401 };
        }
      }
      const tajne = nahodne(32);
      await this.zapis({ ...u, spatne: 0, zamceno: 0, zarizeni: [...u.zarizeni, await otisk(tajne)].slice(-ZARIZENI) });
      return { jmeno: u.jmeno, tajne, postup: u.postup };
    });
  }

  /** Zavolá `co` s účtem, jen když se zařízení prokáže tím, co dostalo při přihlášení. */
  prihlaseny(tajne, co) {
    return this.poJednom(async () => {
      const u = await this.cti(), h = await otisk(tajne);
      return u?.zarizeni.includes(h) ? co(u, h) : { chyba: 'odhlaseno', stav: 401 };
    });
  }
  postup(tajne) { return this.prihlaseny(tajne, u => ({ postup: u.postup })); }
  uloz(tajne, prisel) {
    return this.prihlaseny(tajne, async u => {
      const novy = ocisti(prisel);
      if (!novy) return { chyba: 'postup', stav: 400 };
      const postup = slouc(u.postup, novy);
      if (JSON.stringify(postup) !== JSON.stringify(u.postup)) await this.zapis({ ...u, postup });
      return { postup };
    });
  }
  odhlas(tajne) { return this.prihlaseny(tajne, async (u, h) => { await this.zapis({ ...u, zarizeni: u.zarizeni.filter(x => x !== h) }); return {}; }); }
  smaz(tajne) { return this.prihlaseny(tajne, async () => { await this.uloziste.deleteAll(); return {}; }); }
}
