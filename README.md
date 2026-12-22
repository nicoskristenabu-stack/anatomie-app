# anatomie-app

Anatomie pro tělovýchovu: aplikace na učení anatomie pro vysoké školy. Má levely a streaky, soutěžní testy, které každý plní ve svém čase, a poznávačku kostí a svalů.

Stav k 22. 12. 2026: první verze všech částí. Obsah zatím neprošel odbornou kontrolou.

## Co kde je

| Složka | Obsah |
| --- | --- |
| `prototyp/` | Klikací prototyp: vstupní test, cesta levelů, soutěž, avatar Kosťa |
| `osnova/osnova.json` | Návrh 45 levelů, vstupní test a převod bodů na počáteční level |
| `databaze/anatomie.json` | 324 kostí a svalů latinsky a česky s poznámkami |
| `poznavacka-3d/` | 3D poznávačka: první klik přiblíží, druhý ukáže název a poznámky |

3D poznávačka zatím běží samostatně, v prototypu je místo ní 2D náhled lebky.

## Spuštění

Prototyp i poznávačka načítají data ze souborů, takže nestačí otevřít `index.html` dvojklikem. Spusť malý server, třeba pro prototyp:

```
cd prototyp
python3 -m http.server 8000
```

Pak otevři <http://localhost:8000>. Na Windows může být místo `python3` příkaz `py`. Stejně se spouští 3D poznávačka ze složky `poznavacka-3d/web` a přehled databáze ze složky `databaze/prehled`.

Postup se ukládá jen v prohlížeči. Soupeři v soutěži jsou smyšlení, skuteční budou potřebovat účty a server.

## Úpravy obsahu

- **Otázky a levely v aplikaci** jsou v `prototyp/data/`. V `otazky.json` je první možnost vždy ta správná, aplikace je při zobrazení zamíchá.
- **Databáze** se upravuje jen v `databaze/anatomie.json`. Potom ve složce `databaze` spusť `python3 kontrola.py`, zkontroluje data a znovu vytvoří `anatomie.csv` i podklady přehledu. Data pro 3D poznávačku obnoví příkaz v `poznavacka-3d/README.md`.
- **Identifikátory** jako `femur` nebo `m_biceps_brachii` neměň, odkazuje na ně osnova, prototyp i 3D model.
- **Pózy avatara** kreslí `prototyp/nastroje/kresli-avatara.mjs`.

## Co je potřeba ověřit

- Otázky a klinické poznámky má před zveřejněním projít vyučující.
- 62 českých názvů v databázi je vlastní překlad (`verification.czech_name` je `preklad`).
- U 21 položek se zdroje liší, rozdíly jsou v `verification.differences`.

## Obrázky z přednášek

Do repozitáře nepatří. Řada z nich má cizí autorská práva. Databáze na ně jen odkazuje názvem v poli `images`.

## Licence

3D model je pod licencí CC BY-SA 4.0 a při použití se musí uvést autoři. Podrobnosti jsou v [LICENCE.md](LICENCE.md).
