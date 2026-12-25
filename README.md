# anatomie-app

Anatomie pro tělovýchovu: aplikace na učení anatomie pro vysoké školy. Má levely a streaky, testy na body, které se odemknou po každé kapitole, a poznávačku kostí a svalů.

Stav k 23. 12. 2026: první verze všech částí. Obsah zatím neprošel odbornou kontrolou.

## Co kde je

| Složka | Obsah |
| --- | --- |
| `index.html` | Vstup do aplikace |
| `sw.js`, `manifest.webmanifest` | Provoz bez internetu, aktualizace a přidání na plochu |
| `prototyp/` | Aplikace: vstupní test, cesta levelů, testy, avatar Kosťa |
| `server/`, `wrangler.jsonc` | Účty a ukládání postupu na Cloudflare |
| `osnova/osnova.json` | Návrh 53 levelů, vstupní test a převod bodů na počáteční level |
| `databaze/anatomie.json` | 324 kostí a svalů latinsky a česky s poznámkami |
| `poznavacka-3d/` | 3D model a poznávačka: první klik přiblíží, druhý ukáže název a poznámky |

Všechno je propojené. Aplikace si při spuštění přečte osnovu a databázi, otázky do levelů a testů z nich sama složí a 3D model používá v záložce Poznávačka i v otázkách.

## Spuštění

Aplikace načítá data ze souborů, takže nestačí otevřít `index.html` dvojklikem. Spusť malý server v hlavní složce repozitáře, ne v `prototyp`:

```
python3 -m http.server 8000
```

Pak otevři <http://localhost:8000>. Na Windows může být místo `python3` příkaz `py`. Samotná poznávačka je na <http://localhost:8000/poznavacka-3d/web/>, přehled databáze na <http://localhost:8000/databaze/prehled/>.

Kontrolu tvorby otázek, pravidel testů, ukládání postupu, účtů a provozu bez internetu spustí `npm test` (potřebuje Node 22, nic se neinstaluje).

Postup i výsledky testů se ukládají v prohlížeči, do `localStorage`, a kdo se přihlásí, má je i na serveru. V prohlížeči vydrží jen tam, kde aplikace běží na vlastní adrese. Když je vložená v cizí stránce, jako na claude.ai, Safari a každý prohlížeč na iPhonu postup po zavření smaže a Chrome se zakázanými cookies třetích stran ho neuloží vůbec. Aplikace to pozná, upozorní na to žlutou lištou a nabídne kód postupu, kterým se dá pokračovat příště nebo jinde. Rozhoduje o tom `prototyp/js/uloziste.js`.

Kdo má aplikaci otevřenou na claude.ai, vidí nahoře lištu s odkazem na novou adresu. Odkaz s sebou vezme i postup: je v něm za `#`, takže nejde na server, a nová adresa ho po otevření uloží, nebo spojí s tím, co už tam je. Adresa se mění v `prototyp/data/nastaveni.json` (`nova_adresa`).

## Účty

Na vlastní adrese se jde přihlásit jménem a PINem. Postup se pak ukládá i na server a na jiném zařízení se po přihlášení načte. E-mail ani nic dalšího se nechce.

- Hlavní kopie postupu je pořád v zařízení, takže aplikace jede i bez internetu a změny se nahrají po připojení. Postup ze dvou zařízení se spojí, nic se nepřepíše (`prototyp/js/postup.js`).
- Na server jdou jen čísla: levely, XP, dny a body z testů. Rozdělaný kvíz a rozbor odpovědí zůstávají v zařízení.
- PIN se ukládá jen jako otisk. Po pěti špatných pokusech se přihlašování k účtu zamkne na 15 minut, pak pokaždé na dvojnásobek. Zapomenutý PIN nejde obnovit, ale kdo je někde ještě přihlášený, přenese postup do nového účtu kódem.
- PIN se vypíná v `wrangler.jsonc`: `"PIN": "ne"`. Pak stačí jméno a kdo ho zná, dostane se k postupu.
- Server je ve složce `server/`, pravidla účtu v `ucet.js`, adresy v `api.js`. Kde server není (claude.ai, `python3 -m http.server`), aplikace přihlášení nenabízí.
- Vyzkoušení i s účty: `npx wrangler dev` a <http://localhost:8787>.

## Web a přidání na plochu

Web i účty běží na Cloudflare Workers, zdarma. Nastavení je ve `wrangler.jsonc`, co se na web nedává, v `.assetsignore`. Propojí se jednou v Cloudflare: **Workers & Pages → Create application → GitHub →** repozitář `anatomie-app` **→ Save and Deploy**, název nechat `anatomie-app`. Od té doby se do pár minut nasadí všechno, co se dostane do `main`. Každý pull request dostane vlastní náhled s oddělenými účty (oddíl `previews`).

- **Přidání na plochu** nabízí aplikace na úvodní obrazovce a v profilu. Návody pro jednotlivá zařízení jsou v `prototyp/js/instalace.js`, název a ikona v `manifest.webmanifest`.
- **Bez internetu** funguje celá, i s 3D modelem. Při první návštěvě se stáhne asi 6 MB.
- **Aktualizace** se hledají při každém otevření. Změněné soubory se stáhnou na pozadí a aplikace nabídne tlačítko Načíst, jinak začnou platit s dalším otevřením. Číslo verze se nikde nepíše.
- **Nový soubor** aplikace dopiš do seznamu na začátku `sw.js`. Když se na to zapomene, upozorní na to `npm test`.
- Na `localhost` se nic neukládá, aby při vývoji byla každá úprava vidět hned.
- Na iPhonu má aplikace na ploše vlastní úložiště, postup ze Safari se do ní přenese jen přihlášením nebo kódem postupu.

## Velikosti obrazovky

Aplikace má čtyři rozložení. O přepnutí rozhoduje velikost okna, takže zareaguje i na otočení telefonu.

| Rozložení | Kdy | Co je jinak |
| --- | --- | --- |
| Mobil na výšku | šířka do 700 px | záložky dole, vše pod sebou |
| Mobil naležato | výška do 500 px | záložky v pruhu vlevo, otázka vedle odpovědí |
| Tablet | šířka od 701 px | záložky nahoře, větší písmo |
| Počítač | okno na šířku od 760 px | 3D model vedle odpovědí, na velkém monitoru všechno větší |

Rozměry v `prototyp/css/app.css` a `poznavacka-3d/web/poznavacka.css` jsou v `rem`. Celou aplikaci zvětší nebo zmenší `font-size` u `html` na začátku `app.css`. Poznávačka se řídí velikostí svého rámečku, ne okna, protože se ukazuje i uvnitř otázek.

## Úpravy obsahu

- **Levely** se upravují v `osnova/osnova.json`. Seznam `polozky` určuje, z čeho se level zkouší.
- **Otázky z databáze** tvoří `prototyp/js/otazky.js`. Umí deset druhů: latinský a český název, poznání a hledání na 3D modelu, útvary na kosti, začátek, úpon, funkci a inervaci svalu a spojování dvojic. Které druhy se v které fázi objeví, je v `prototyp/data/nastaveni.json`. Provázky u spojování dvojic kreslí `prototyp/js/provazky.js`.
- **Ručně psané otázky** jsou v `prototyp/data/otazky.json`: vstupní test a to, co z databáze vytvořit nejde. Berou je levely i testy. První možnost je vždy ta správná, aplikace je při zobrazení zamíchá. Pole `levely` říká, kam otázka patří.
- **Otázky ze zkouškového testu** jsou v `prototyp/data/otazky-zkouska.json`, mají stejný tvar a navíc číslo otázky v původním testu (`cislo`) a téma (`tema`). Jsou v levelech 1 až 45 podle učiva, levely 46 až 53 (orgány a soustavy) stojí na nich a na ručně psaných a jsou otevřené od začátku.
- **Testy** jsou v `prototyp/data/testy.json`: čtyři kapitoly po deseti záložkách. Pravidla jsou níž.
- **Databáze** se upravuje jen v `databaze/anatomie.json`. Potom ve složce `databaze` spusť `python3 kontrola.py`, zkontroluje data a znovu vytvoří `anatomie.csv` i podklady přehledu. Aplikace změnu uvidí hned, data samostatné poznávačky obnoví příkaz v `poznavacka-3d/README.md`.
- **Identifikátory** jako `femur` nebo `m_biceps_brachii` neměň, odkazuje na ně osnova, aplikace i 3D model.
- **Pózy avatara a ikonu aplikace** kreslí `prototyp/nastroje/kresli-avatara.mjs`.

## Testy ke kapitolám

- Kapitola je jedna fáze levelů: 1 až 14, 15 až 34, 35 až 45 a 46 až 53. Její testy se odemknou, když jsou všechny její levely hotové. Levely přeskočené vstupním testem se počítají jako hotové.
- Každá záložka má dohromady 100 bodů, buď v jednom testu, nebo rozdělených do dvou či tří kratších (`casti`). Na projití stačí 51 (`hranice`).
- Otázka je za 5 bodů, test za 30 bodů jich má tedy 6. Limit platí na celý test: 30 sekund na otázku v první a čtvrté kapitole, 45 sekund ve druhé a třetí, zaokrouhleno na celé minuty nahoru.
- Čas běží i se zavřenou stránkou. Stojí jen tehdy, když se načítá 3D model.
- Test jde opakovat a počítá se nejlepší výsledek. Přednost mají otázky, které v testech ještě nebyly. Kdo píše testy kapitoly popořadě, nedostane napoprvé žádnou otázku dvakrát.
- Správné odpovědi se ukážou až po odevzdání.

## Co je potřeba ověřit

- Otázky a klinické poznámky má před zveřejněním projít vyučující. Platí to i pro 307 otázek s `id` začínajícím na `n`, které přibyly 23. 12. 2026 kvůli testům.
- Zkouškový test měl 233 otázek, na snímcích jich 60 chybí nebo jsou useknuté (celé strany 4, 6, 10, 16, 18, 22, 24 a část 26). Chybné a sporné odpovědi z předlohy jsou v aplikaci opravené.
- 62 českých názvů v databázi je vlastní překlad (`verification.czech_name` je `preklad`).
- U 21 položek se zdroje liší, rozdíly jsou v `verification.differences`. Na sporný údaj se aplikace neptá, stejně jako na přeložené české názvy.

## Obrázky z přednášek

Do repozitáře nepatří. Řada z nich má cizí autorská práva. Databáze na ně jen odkazuje názvem v poli `images`.

## Licence

3D model je pod licencí CC BY-SA 4.0 a při použití se musí uvést autoři. Podrobnosti jsou v [LICENCE.md](LICENCE.md).
