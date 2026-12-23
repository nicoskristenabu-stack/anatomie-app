# Jak spustit soutěž s kamarády

Body všech hráčů se ukládají do jedné tabulky na tvém Google účtu. Nastavuje se jednou, potom už všechno běží samo a počítač může být vypnutý. Tlačítka jsou v závorce i anglicky, protože editor skriptů bývá v angličtině.

## 1. Tabulka

1. Otevři [novou tabulku Google](https://sheets.new) a pojmenuj ji třeba `Soutěž anatomie`.
2. V nabídce tabulky zvol **Rozšíření > Apps Script**. Otevře se editor.
3. Otevři soubor [Kod.gs](Kod.gs) a vpravo nahoře klikni na ikonu kopírování (Copy raw file). V editoru smaž, co tam je, a vlož to místo toho. Ulož přes **Ctrl+S**.
4. Nahoře v liště vyber funkci **priprav** a klikni na **Spustit (Run)**.
5. Google se zeptá na oprávnění. Vyber svůj účet a povol přístup. Skript smí jen do téhle jedné tabulky. Když se objeví, že aplikace není ověřená, klikni na **Rozšířené (Advanced)** a **Přejít na… (Go to…)**. Je to tvůj vlastní skript, proto ho Google nezná.
6. V tabulce přibyly listy **Nastavení**, **Hráči** a **Výsledky**. V Nastavení je kód skupiny a den, kdy začne první kolo. Datum můžeš přepsat.

## 2. Adresa žebříčku

1. V editoru vpravo nahoře klikni na **Nasadit > Nové nasazení (Deploy > New deployment)**.
2. U ozubeného kolečka vyber **Webová aplikace (Web app)**.
3. **Spustit jako (Execute as): Já (Me)**. **Kdo má přístup (Who has access): Kdokoli (Anyone)**. Ne „Kdokoli s účtem Google“, to by se kamarádi museli přihlašovat.
4. Klikni na **Nasadit (Deploy)** a zkopíruj adresu, která končí na `/exec`.
5. Otevři ji v prohlížeči. Má se ukázat „Žebříček běží“.
6. Adresa patří do `prototyp/data/soutez.json`, pole `server`.

## 3. Web pro kamarády

1. Otevři [nastavení Pages](https://github.com/nicoskristenabu-stack/anatomie-app/settings/pages) v tomhle repozitáři.
2. U **Source** nech **Deploy from a branch**, u **Branch** vyber **main** a **/ (root)** a dej **Save**.
3. Za pár minut poběží aplikace na <https://nicoskristenabu-stack.github.io/anatomie-app/>. Soutěž funguje jen tam, stránka na claude.ai do tabulky zapisovat nesmí a ukazuje ukázku.
4. Přidej se v záložce Soutěž jako první. Dole je **Zkopírovat odkaz**, ten pošli kamarádům. Kód skupiny je v něm, stačí jim přezdívka a PIN, žádný účet nepotřebují.

## Jak soutěž běží

- Kolo má tři testy a trvá pět dní, od půlnoci do půlnoci. Nové začne každý týden samo a má jiné otázky. Mezitím je vidět konečné pořadí.
- Na test je pět minut, na otázku nejvýš 30 sekund. Čas běží i se zavřenou stránkou.
- Každý test má jeden pokus. Začátek se zapíše do tabulky, takže nepomůže smazat prohlížeč ani vzít jiný telefon.
- Správná odpověď do 10 sekund má 5 bodů, do 20 sekund 4 a do 30 sekund 3. Za test je nejvýš 50 bodů, za kolo 150. Při shodě rozhodne víc správných odpovědí, potom kratší čas.

## Když je potřeba něco opravit

| Co | Kde v tabulce |
| --- | --- |
| Posunout začátek nebo změnit délku kola | list Nastavení |
| Někdo zapomněl PIN | list Hráči: smaž jeho buňku s PINem, platí ten, který zadá příště |
| Někomu spadl telefon a má dostat nový pokus | list Výsledky: smaž celý jeho řádek |
| Někoho vyřadit | list Hráči: smaž celý jeho řádek |
| Pustit novou skupinu lidí | list Nastavení: změň kód skupiny, všichni ho pak musí zadat znovu |

Po změně v `Kod.gs` je potřeba vložit nový obsah do editoru a dát **Nasadit > Spravovat nasazení (Manage deployments)**, tužku a **Nová verze (New version)**. Adresa zůstane stejná.

## Co hlídat nejde

Aplikace i s odpověďmi je veřejná, takže kdo umí programovat, může si je najít nebo poslat vymyšlený výsledek. Mezi kamarády to stačí, o ceny bych takhle nesoutěžil.
