"""Zkontroluje anatomie.json a znovu vytvoří anatomie.csv (pro Excel) a data stránky prehled/.

Použití: python3 kontrola.py
Po každé ruční úpravě anatomie.json spusťte tento skript.
"""
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

SLOZKA = Path(__file__).resolve().parent
POVINNA = ["id", "type", "latin", "czech", "region", "group", "difficulty", "role", "note", "sources"]
POVINNA_SVAL = ["origin", "insertion", "function", "innervation"]
SLOUPCE = ["id", "type", "latin", "czech", "synonyms", "region", "group", "difficulty", "role", "parent",
           "origin", "insertion", "function", "innervation", "landmarks", "note", "lectures", "status", "czech_name",
           "differences"]
SLOUPCE_PREHLED = ["id", "type", "latin", "czech", "synonyms", "region", "group", "difficulty", "note",
                   "origin", "insertion", "function", "innervation", "landmarks"]


def zkontroluj(data):
    chyby = []
    polozky = data["items"]
    podle_id = {p["id"]: p for p in polozky}

    for pole in ("id", "latin", "czech"):
        for hodnota, pocet in Counter(p[pole] for p in polozky).items():
            if pocet > 1:
                chyby.append(f"{pole} se opakuje: {hodnota}")

    for p in polozky:
        povinna = POVINNA + (POVINNA_SVAL if p["type"] == "muscle" else [])
        chyby += [f"{p['id']}: chybí {pole}" for pole in povinna if not p.get(pole)]
        if not re.fullmatch(r"[a-z0-9_]+", p["id"]):
            chyby.append(f"{p['id']}: nepovolený znak v id")
        if p["type"] not in ("bone", "muscle"):
            chyby.append(f"{p['id']}: neznámý typ {p['type']}")
        if p["region"] not in data["regions"]:
            chyby.append(f"{p['id']}: neznámá oblast {p['region']}")
        if p["difficulty"] not in (1, 2, 3):
            chyby.append(f"{p['id']}: obtížnost mimo 1 až 3")
        if p["role"] == "part" and not p["parent"]:
            chyby.append(f"{p['id']}: část bez souhrnné položky")
        if p["parent"] and p["parent"] not in podle_id:
            chyby.append(f"{p['id']}: neexistující parent {p['parent']}")
        chyby += [f"{p['id']}: neznámý zdroj {z}" for z in p["sources"] if z not in data["sources"]]

    kosti = sum(p.get("count_in_body", 0) for p in polozky)
    if kosti != 206:
        chyby.append(f"součet kostí v těle je {kosti}, má být 206")
    return chyby


def zapis_csv(data, cesta):
    with open(cesta, "w", encoding="utf-8-sig", newline="") as soubor:
        zapis = csv.writer(soubor, delimiter=";")
        zapis.writerow(SLOUPCE)
        for p in data["items"]:
            radek = {**p, **p["verification"]}
            zapis.writerow(["; ".join(v) if isinstance(v := radek.get(s, ""), list) else ("" if v is None else v)
                            for s in SLOUPCE])


def zapis_prehled(data, slozka):
    """Data pro stránku prehled/index.html: jen zobrazené sloupce, seřazené podle oblasti a skupiny."""
    poradi, radky = {}, []
    for p in data["items"]:
        poradi.setdefault((p["region"], p["group"]), len(poradi))
        radky.append({**{s: p[s] for s in SLOUPCE_PREHLED if s in p},
                      "differences": p["verification"]["differences"], "cz": p["verification"]["czech_name"]})
    radky.sort(key=lambda r: poradi[(r["region"], r["group"])])
    for nazev, pole in (("polozky.json", radky), ("zdroje.json", list(data["sources"].values()))):
        obsah = ",\n".join(json.dumps(x, ensure_ascii=False) for x in pole)
        (slozka / nazev).write_text(f"[\n{obsah}\n]\n", encoding="utf-8")


if __name__ == "__main__":
    data = json.loads((SLOZKA / "anatomie.json").read_text(encoding="utf-8"))
    chyby = zkontroluj(data)
    if chyby:
        print("\n".join(chyby))
        sys.exit(1)
    zapis_csv(data, SLOZKA / "anatomie.csv")
    zapis_prehled(data, SLOZKA / "prehled")
    print(f"V pořádku: {len(data['items'])} položek. Zapsáno anatomie.csv a data pro prehled/.")
