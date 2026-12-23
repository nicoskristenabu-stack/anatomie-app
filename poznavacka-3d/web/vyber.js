// Z databáze kostí a svalů vybere jen pole, která poznávačka ukazuje.
const POLE = ['id', 'type', 'latin', 'czech', 'synonyms', 'region', 'parent', 'note', 'origin', 'insertion', 'function', 'innervation', 'landmarks'];
export const vyberPole = databaze => databaze.items.map(i => {
  const o = {}, v = i.verification ?? {};
  for (const k of POLE) if (i[k] != null && i[k].length) o[k] = i[k];
  if (v.czech_name === 'preklad') o.czechIsTranslation = true;
  if (v.differences?.length) o.differences = v.differences;
  return o;
});
