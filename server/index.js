// Vstup pro Cloudflare Workers. Soubory aplikace posílá Cloudflare sám, sem dojdou jen adresy /api/… (viz wrangler.jsonc).
import { DurableObject } from 'cloudflare:workers';
import { api } from './api.js';
import { Ucet } from './ucet.js';

const sPinem = env => env.PIN !== 'ne';

/** Jeden objekt = jeden účet, i s vlastním úložištěm. */
export class UcetObjekt extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ucet = new Ucet(ctx.storage, { sPinem: sPinem(env) }); }
  vstup(x) { return this.ucet.vstup(x); }
  postup(tajne) { return this.ucet.postup(tajne); }
  uloz(tajne, postup) { return this.ucet.uloz(tajne, postup); }
  odhlas(tajne) { return this.ucet.odhlas(tajne); }
  smaz(tajne) { return this.ucet.smaz(tajne); }
}

export default {
  fetch: (pozadavek, env) => new URL(pozadavek.url).pathname.startsWith('/api/')
    ? api(pozadavek, { sPinem: sPinem(env), ucet: klic => env.UCTY.get(env.UCTY.idFromName(klic)) })
    : new Response('Tahle stránka neexistuje.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })
};
