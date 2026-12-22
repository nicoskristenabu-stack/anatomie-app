// Z databáze (../databaze/anatomie.json) vybere jen pole, která poznávačka ukazuje.
// Použití: node databaze.mjs <anatomie.json> <výstup>
import fs from 'node:fs';
const [, , VSTUP, VYSTUP] = process.argv, d = JSON.parse(fs.readFileSync(VSTUP));
const POLE = ['id', 'type', 'latin', 'czech', 'synonyms', 'region', 'parent', 'note', 'origin', 'insertion', 'function', 'innervation', 'landmarks'];
const items = d.items.map(i => { const o = {}; for (const k of POLE) if (i[k] != null && i[k].length) o[k] = i[k]; const v = i.verification ?? {}; if (v.czech_name === 'preklad') o.czechIsTranslation = true; if (v.differences?.length) o.differences = v.differences; return o; });
fs.writeFileSync(VYSTUP, `{"version":${JSON.stringify(d.meta.version)},"regions":${JSON.stringify(d.regions)},"items":[\n${items.map(i => JSON.stringify(i)).join(',\n')}\n]}\n`);
console.log(items.length, 'položek,', Math.round(fs.statSync(VYSTUP).size / 1000), 'kB');
