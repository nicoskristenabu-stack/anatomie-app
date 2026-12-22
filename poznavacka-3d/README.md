# 3D poznávačka kostí a svalů

První klik na kost nebo sval ho přiblíží, druhý klik ukáže latinský a český název s poznámkami.

- `web/` je hotová stránka. Otevírá se přes webový server (`npx serve web`), dvojklik na soubor nestačí.
- `web/poznavacka.js` se dá vložit do aplikace: `spustPoznavacku(prvek, { zaklad: 'cesta/k/web/' })`. Vrací objekt s `vyber(id)`, `celeTelo()`, `stav` (`cele`, `priblizeno`, `nazev`) a `vybrany`.
- `web/model.glb`: uzel se jmenuje podle ID z databáze, u hlav svalů s částí a u párových částí se stranou, například `femur__l` nebo `m_biceps_brachii__caput_longum__r`.
- Zveřejněná stránka na claude.ai načítá tentýž model zabalený v `model.json` (base64), protože `.glb` se tam přes veřejný odkaz nedostane. Zapíná se volbou `{ model: 'model.json' }`.
- `web/data/dily.json` spojuje uzly modelu s položkami. `web/data/anatomie.json` je výběr polí z `databaze/anatomie.json`. `web/data/nazvy-zaklad.json` doplňuje chrupavky, zuby a vazivo, které v databázi nejsou.

## Nová verze databáze

Ve složce `poznavacka-3d`: `node nastroje/databaze.mjs ../databaze/anatomie.json web/data/anatomie.json`

## Nové sestavení modelu

Potřebuje `npm i meshoptimizer @gltf-transform/core @gltf-transform/extensions` a dva veřejné repozitáře: `Charleeh/ecorche` (commit 320805e) a `ashemag/human-atlas` (commit 1c38bf3, odtud díly BodyParts3D 4.0).

`node nastroje/model.mjs ecorche/model/ecorche.glb human-atlas/public/models web`

## Licence

Model: CC BY-SA 4.0. Écorché (github.com/Charleeh/ecorche), z BodyParts3D, © The Database Center for Life Science, CC BY 4.0, a Z-Anatomy, Gauthier Kervyn, CC BY-SA 4.0. Upraveno: výběr, doplnění, zjednodušení, drobné posuny břišních svalů, barvy vaziva, přejmenování. Upravený model se musí šířit pod stejnou licencí a s uvedením autorů. Uvedení autorů je v poznávačce pod tlačítkem O modelu.

three.js: MIT (`web/vendor/LICENSE.txt`). `GLTFLoader.js` má upravenou jednu cestu importu.
