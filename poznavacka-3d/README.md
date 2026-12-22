# 3D poznávačka kostí a svalů

První klik na kost nebo sval ho přiblíží, druhý klik ukáže latinský a český název s poznámkami.

- `web/` je hotová stránka. Otevírá se přes webový server (`npx serve web`), dvojklik na soubor nestačí.
- `web/poznavacka.js` se dá vložit do aplikace: `spustPoznavacku(prvek, { zaklad: 'cesta/k/web/' })`. Vrací objekt s `vyber(id)`, `celeTelo()`, `stav` (`cele`, `priblizeno`, `nazev`) a `vybrany`. Další volby: `databaze` (už načtená databáze, jinak se čte `web/data/anatomie.json`) a `mluvci` (obrázek postavy k nápovědě). Barvy se berou z CSS.
- Otázky v aplikaci: `kviz({ typ, id, okoli, pri })` zvýrazní díl (`poznej`) nebo čeká na klepnutí (`najdi`), `vyhodnot(spravne, zvolene)` ukáže výsledek a `volne()` vrátí běžné prohlížení. V aplikaci ho obsluhuje `prototyp/js/model3d.js`.
- `web/model.glb`: uzel se jmenuje podle ID z databáze, u hlav svalů s částí a u párových částí se stranou, například `femur__l` nebo `m_biceps_brachii__caput_longum__r`.
- Zveřejněná stránka na claude.ai načítá tentýž model zabalený v `model.json` (base64), protože `.glb` se tam přes veřejný odkaz nedostane. Když se `.glb` nenačte, zkusí se `model.json` ve stejné složce. V repozitáři není, je to jen jinak zabalená kopie.
- `web/data/dily.json` spojuje uzly modelu s položkami. `web/data/anatomie.json` je výběr polí z `databaze/anatomie.json`. `web/data/nazvy-zaklad.json` doplňuje chrupavky, zuby a vazivo, které v databázi nejsou.

## Nová verze databáze

Ve složce `poznavacka-3d`: `node nastroje/databaze.mjs ../databaze/anatomie.json web/data/anatomie.json`

## Odkud je co vidět

`web/data/pohledy.json` říká, ze které strany se má položka v otázce ukázat a jak velká plocha je odtud vidět (cm²). Podle plochy aplikace pozná, co se dá na modelu rozumně hledat. Po změně modelu soubor obnov, postup je na začátku `nastroje/pohledy.mjs`.

## Nové sestavení modelu

Potřebuje `npm i meshoptimizer @gltf-transform/core @gltf-transform/extensions` a dva veřejné repozitáře: `Charleeh/ecorche` (commit 320805e) a `ashemag/human-atlas` (commit 1c38bf3, odtud díly BodyParts3D 4.0).

`node nastroje/model.mjs ecorche/model/ecorche.glb human-atlas/public/models web`

## Licence

Model: CC BY-SA 4.0. Écorché (github.com/Charleeh/ecorche), z BodyParts3D, © The Database Center for Life Science, CC BY 4.0, a Z-Anatomy, Gauthier Kervyn, CC BY-SA 4.0. Upraveno: výběr, doplnění, zjednodušení, drobné posuny břišních svalů, barvy vaziva, přejmenování. Upravený model se musí šířit pod stejnou licencí a s uvedením autorů. Uvedení autorů je v poznávačce pod tlačítkem O modelu.

three.js: MIT (`web/vendor/LICENSE.txt`). `GLTFLoader.js` má upravenou jednu cestu importu.
