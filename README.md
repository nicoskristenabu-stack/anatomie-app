# anatomie-app

Anatomie pro tělovýchovu: aplikace na učení anatomie pro vysoké školy. Má levely a streaky, soutěžní testy, které každý plní ve svém čase, a poznávačku kostí a svalů.

Stav k 23. 12. 2026: první verze všech částí. Obsah zatím neprošel odbornou kontrolou.

## Co kde je

| Složka | Obsah |
| --- | --- |
| `index.html` | Vstup do aplikace |
| `prototyp/` | Aplikace: vstupní test, cesta levelů, soutěž, avatar Kosťa |
| `osnova/osnova.json` | Návrh 53 levelů, vstupní test a převod bodů na počáteční level |
| `databaze/anatomie.json` | 324 kostí a svalů latinsky a česky s poznámkami |
| `zebricek/` | Společný žebříček soutěže v tabulce Google, [návod na spuštění](zebricek/NAVOD.md) |
| `poznavacka-3d/` | 3D model a poznávačka: první klik přiblíží, druhý ukáže název a poznámky |

Všechno je propojené. Aplikace si při spuštění přečte osnovu a databázi, otázky do levelů a soutěže z nich sama složí a 3D model používá v záložce Poznávačka i v otázkách.

## Spuštění

Aplikace načítá data ze souborů, takže nestačí otevřít `index.html` dvojklikem. Spusť malý server v hlavní složce repozitáře, ne v `prototyp`:

```
python3 -m http.server 8000
```

Pak otevři <http://localhost:8000>. Na Windows může být místo `python3` příkaz `py`. Samotná poznávačka je na <http://localhost:8000/poznavacka-3d/web/>, přehled databáze na <http://localhost:8000/databaze/prehled/>.

Testy otázek, bodování a žebříčku spustí `npm test` (potřebuje Node 22, nic se neinstaluje).

Postup v levelech se ukládá jen v prohlížeči. Body ze soutěže jdou do tabulky Google, jejíž adresa je v `prototyp/data/soutez.json`, pole `server`. Dokud je prázdná, ukazuje se ukázka se smyšlenými soupeři. Bez Googlu jde žebříček zkoušet s `node zebricek/napodobenina.mjs`, postup je na začátku toho souboru.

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
- **Ručně psané otázky** jsou v `prototyp/data/otazky.json`: vstupní test a to, co z databáze vytvořit nejde. První možnost je vždy ta správná, aplikace je při zobrazení zamíchá. Pole `levely` říká, kam otázka patří.
- **Otázky ze zkouškového testu** jsou v `prototyp/data/otazky-zkouska.json`, mají stejný tvar a navíc číslo otázky v původním testu (`cislo`) a téma (`tema`). Jsou v levelech 1 až 45 podle učiva, levely 46 až 53 (orgány a soustavy) stojí jen na nich a jsou otevřené od začátku.
- **Soutěž** je v `prototyp/data/soutez.json`. Střídají se v ní tři kola, každé má jiná témata. U testu je počet otázek ze zkouškového testu a jejich témata, zbytek se bere z databáze podle oblasti těla, obtížnosti a druhu. V jednom kole mají všichni stejné otázky. Je tam i bodování a časový limit. Začátek kola, počet dní a kód skupiny se mění v tabulce, v listu Nastavení.
- **Databáze** se upravuje jen v `databaze/anatomie.json`. Potom ve složce `databaze` spusť `python3 kontrola.py`, zkontroluje data a znovu vytvoří `anatomie.csv` i podklady přehledu. Aplikace změnu uvidí hned, data samostatné poznávačky obnoví příkaz v `poznavacka-3d/README.md`.
- **Identifikátory** jako `femur` nebo `m_biceps_brachii` neměň, odkazuje na ně osnova, aplikace i 3D model.
- **Pózy avatara** kreslí `prototyp/nastroje/kresli-avatara.mjs`.

## Co je potřeba ověřit

- Otázky a klinické poznámky má před zveřejněním projít vyučující.
- Zkouškový test měl 233 otázek, na snímcích jich 60 chybí nebo jsou useknuté (celé strany 4, 6, 10, 16, 18, 22, 24 a část 26). Chybné a sporné odpovědi z předlohy jsou v aplikaci opravené.
- 62 českých názvů v databázi je vlastní překlad (`verification.czech_name` je `preklad`).
- U 21 položek se zdroje liší, rozdíly jsou v `verification.differences`. Na sporný údaj se aplikace neptá, stejně jako na přeložené české názvy.

## Obrázky z přednášek

Do repozitáře nepatří. Řada z nich má cizí autorská práva. Databáze na ně jen odkazuje názvem v poli `images`.

## Licence

3D model je pod licencí CC BY-SA 4.0 a při použití se musí uvést autoři. Podrobnosti jsou v [LICENCE.md](LICENCE.md).
