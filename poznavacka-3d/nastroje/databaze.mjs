// Pro samostatnou poznávačku vybere z databáze (../databaze/anatomie.json) jen potřebná pole. Aplikace čte databázi přímo.
// Použití: node databaze.mjs <anatomie.json> <výstup>
import fs from 'node:fs';
import { vyberPole } from '../web/vyber.js';
const [, , VSTUP, VYSTUP] = process.argv, d = JSON.parse(fs.readFileSync(VSTUP)), items = vyberPole(d);
fs.writeFileSync(VYSTUP, `{"version":${JSON.stringify(d.meta.version)},"regions":${JSON.stringify(d.regions)},"items":[\n${items.map(i => JSON.stringify(i)).join(',\n')}\n]}\n`);
console.log(items.length, 'položek,', Math.round(fs.statSync(VYSTUP).size / 1000), 'kB');
