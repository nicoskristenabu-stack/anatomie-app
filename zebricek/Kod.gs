/**
 * Společný žebříček soutěže. Běží v tabulce Google: Rozšíření > Apps Script. Postup je v NAVOD.md.
 * Aplikace sem posílá přihlášení a výsledky testů, tabulka je jediné místo, kde jsou body všech.
 * @OnlyCurrentDoc
 */
const PASMO = 'Europe/Prague';
const DOPSANI = 10 * 60 * 1000; // kdo začal test před koncem kola, má deset minut na dopsání
const LISTY = {
  'Nastavení': ['Co', 'Hodnota', 'Vysvětlení'],
  'Hráči': ['Jméno', 'PIN (zašifrovaný)', 'Klíč', 'Přidal se'],
  'Výsledky': ['Kolo', 'Jméno', 'Test', 'Body', 'Správně', 'Čas (s)', 'Začátek', 'Odevzdáno', 'Pokus']
};

/** Spusť jednou z editoru. Založí listy, vymyslí kód skupiny a první kolo dá na nejbližší pondělí. Co už existuje, nechá být. */
function priprav() {
  const s = SpreadsheetApp.getActiveSpreadsheet();
  for (const [nazev, hlavicka] of Object.entries(LISTY)) {
    if (s.getSheetByName(nazev)) continue;
    const l = s.insertSheet(nazev);
    l.getRange(1, 1, 1, hlavicka.length).setValues([hlavicka]).setFontWeight('bold');
    l.setFrozenRows(1);
    if (nazev === 'Hráči') l.getRange('A:C').setNumberFormat('@'); // jméno a klíč nechat jako text
    if (nazev === 'Výsledky') l.getRange('B:B').setNumberFormat('@');
    if (nazev === 'Nastavení') {
      l.getRange('B:B').setNumberFormat('@');
      const dnes = dnes_(new Date()), doPondeli = (8 - new Date(dnes + 'T12:00:00Z').getUTCDay()) % 7;
      l.getRange(2, 1, 5, 3).setValues([
        ['Kód skupiny', nahodnyKod_(), 'Bez něj se nikdo nepřihlásí. Je v odkazu pro kamarády.'],
        ['Začátek prvního kola', plus_(dnes, doPondeli), 'Rok-měsíc-den, třeba 2027-01-04'],
        ['Počet dní', '5', 'Jak dlouho jde testy psát. Kolo končí poslední den o půlnoci.'],
        ['Nové kolo po dnech', '7', '7 = každý týden. Do začátku dalšího kola je vidět konečné pořadí.'],
        ['Nejvíc bodů za test', '50', 'Vyšší výsledek tabulka odmítne.']
      ]);
      l.autoResizeColumns(1, 3);
    }
  }
  SpreadsheetApp.flush();
  console.log('Hotovo. Kód skupiny: ' + nastaveni_().kod);
}

/** Otevření adresy v prohlížeči: rychlá kontrola, že žebříček běží. */
function doGet() {
  const k = kolo_(nastaveni_(), new Date());
  return ContentService.createTextOutput(`Žebříček běží. Kolo ${k.cislo}: ${k.zacatek} až ${k.konec}.`);
}

function doPost(e) {
  let o;
  try { o = vyrid_(JSON.parse(e.postData.contents)); } catch (x) { console.error(x); o = { chyba: 'server' }; }
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function vyrid_(p) {
  const n = nastaveni_();
  if (String(p.kod ?? '').trim().toUpperCase() !== n.kod.toUpperCase()) return { chyba: 'kod' };
  if (p.co === 'stav') return hrac_(p.klic) ? stav_(n) : { chyba: 'klic' };
  const zamek = LockService.getScriptLock();
  zamek.waitLock(20000); // dva zápisy najednou by se mohly přepsat
  try {
    return p.co === 'prihlas' ? prihlas_(n, p) : p.co === 'start' ? start_(n, p) : p.co === 'zapis' ? zapis_(n, p) : { chyba: 'server' };
  } finally {
    SpreadsheetApp.flush();
    zamek.releaseLock();
  }
}

/** Nové jméno založí, známé pustí se správným PINem (třeba z druhého zařízení). */
function prihlas_(n, p) {
  const jmeno = String(p.jmeno ?? '').trim().replace(/\s+/g, ' '), pin = String(p.pin ?? '');
  if (!/^\p{L}[\p{L}\p{N} ._-]{1,19}$/u.test(jmeno)) return { chyba: 'jmeno' }; // na začátku písmeno: tabulka by „=…“ spustila jako vzorec
  if (!/^\d{4}$/.test(pin)) return { chyba: 'pin_tvar' };
  const l = list_('Hráči'), i = radky_(l).findIndex(r => stejne_(r[0], jmeno));
  if (i < 0) {
    const klic = Utilities.getUuid();
    l.appendRow([jmeno, otisk_(klic, pin), klic, new Date()]);
    return { ...stav_(n), jmeno, klic };
  }
  const [zname, ulozeny, klic] = radky_(l)[i].map(String), pokusy = CacheService.getScriptCache(), k = 'pin:' + klic;
  if (!ulozeny) l.getRange(i + 2, 2).setValue(otisk_(klic, pin)); // vymazaná buňka = zapomenutý PIN, platí ten nový
  else {
    const spatne = Number(pokusy.get(k) ?? 0);
    if (spatne >= 5) return { chyba: 'moc' };
    if (ulozeny !== otisk_(klic, pin)) { pokusy.put(k, String(spatne + 1), 600); return { chyba: 'pin' }; }
  }
  return { ...stav_(n), jmeno: zname, klic };
}

/** Zapíše začátek testu. Druhý pokus odmítne, i kdyby byl z jiného zařízení. Stejný pokus smí zavolat znovu, když se odpověď ztratila. */
function start_(n, p) {
  const jmeno = hrac_(p.klic), k = kolo_(n, new Date());
  if (!jmeno) return { chyba: 'klic' };
  if (!Number.isInteger(p.test) || p.test < 1 || p.test > 9 || !/^[\w-]{8,40}$/.test(p.pokus)) return { chyba: 'server' };
  if (k.faze !== 'bezi' || k.cislo !== p.kolo) return { chyba: 'pozde' };
  const { l, i, r } = radekTestu_(jmeno, p);
  if (i >= 0) return r[3] === '' && String(r[8]) === p.pokus ? stav_(n) : { chyba: 'pokus' };
  l.appendRow([p.kolo, jmeno, p.test, '', '', '', new Date(), '', p.pokus]);
  return stav_(n);
}

/** Zapíše výsledek testu. Platí první odevzdání, opakované poslání nic nezmění. */
function zapis_(n, p) {
  const jmeno = hrac_(p.klic), ted = Date.now();
  if (!jmeno) return { chyba: 'klic' };
  const cele = (x, od, po) => Number.isInteger(x) && x >= od && x <= po;
  if (!cele(p.test, 1, 9) || !cele(p.body, 0, n.max) || !cele(p.spravne, 0, 99) || !cele(p.cas, 0, 3600)) return { chyba: 'server' };
  const { l, i, r } = radekTestu_(jmeno, p);
  if (i >= 0 && r[3] !== '') return stav_(n);
  const otevrene = [0, DOPSANI].some(zpet => { const k = kolo_(n, new Date(ted - zpet)); return k.faze === 'bezi' && k.cislo === p.kolo; });
  if (!otevrene) return { chyba: 'pozde' };
  if (i >= 0) {
    l.getRange(i + 2, 4, 1, 3).setValues([[p.body, p.spravne, p.cas]]);
    l.getRange(i + 2, 8).setValue(new Date());
  } else l.appendRow([p.kolo, jmeno, p.test, p.body, p.spravne, p.cas, '', new Date(), '']); // řádek se začátkem někdo mezitím smazal
  return stav_(n);
}

function radekTestu_(jmeno, p) {
  const l = list_('Výsledky'), radky = radky_(l), i = radky.findIndex(r => Number(r[0]) === p.kolo && stejne_(r[1], jmeno) && Number(r[2]) === p.test);
  return { l, i, r: radky[i] };
}

/** Všechno, co aplikace ukazuje: kolo, hráči a výsledky tohoto a minulého kola. body: null = test začal a není odevzdaný. */
function stav_(n) {
  const kolo = kolo_(n, new Date());
  return {
    kolo,
    hraci: radky_(list_('Hráči')).map(r => String(r[0])),
    vysledky: radky_(list_('Výsledky')).filter(r => Number(r[0]) === kolo.cislo || Number(r[0]) === kolo.cislo - 1)
      .map(r => ({ kolo: Number(r[0]), jmeno: String(r[1]), test: Number(r[2]), body: r[3] === '' ? null : Number(r[3]), spravne: Number(r[4]), cas: Number(r[5]) }))
  };
}

/** Které kolo je v daném okamžiku: pred = ještě nezačalo, bezi = píšou se testy, po = konečné pořadí. */
function kolo_(n, kdy) {
  const d = rozdil_(n.zacatek, dnes_(kdy)), cislo = Math.max(0, Math.floor(d / n.perioda)) + 1;
  const zacatek = plus_(n.zacatek, (cislo - 1) * n.perioda), den = rozdil_(zacatek, dnes_(kdy)) + 1;
  return { cislo, faze: den < 1 ? 'pred' : den <= n.dni ? 'bezi' : 'po', den, dni: n.dni, zacatek, konec: plus_(zacatek, n.dni - 1), dalsi: plus_(zacatek, n.perioda) };
}

function nastaveni_() {
  const s = SpreadsheetApp.getActiveSpreadsheet(), m = Object.fromEntries(radky_(list_('Nastavení')).map(r => [r[0], r[1]]));
  const den = x => x instanceof Date ? Utilities.formatDate(x, s.getSpreadsheetTimeZone(), 'yyyy-MM-dd') : String(x).trim();
  const zacatek = den(m['Začátek prvního kola']), dni = Number(m['Počet dní']);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(zacatek) || !(dni >= 1)) throw new Error('V listu Nastavení nesedí začátek kola nebo počet dní.');
  return { kod: String(m['Kód skupiny']).trim(), zacatek, dni, perioda: Math.max(dni, Number(m['Nové kolo po dnech']) || 7), max: Number(m['Nejvíc bodů za test']) || 50 };
}

const list_ = nazev => SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nazev);
const radky_ = l => l.getLastRow() < 2 ? [] : l.getRange(2, 1, l.getLastRow() - 1, l.getLastColumn()).getValues();
const hrac_ = klic => { const r = klic && radky_(list_('Hráči')).find(x => String(x[2]) === klic); return r ? String(r[0]) : null; };
const stejne_ = (a, b) => String(a).toLocaleLowerCase('cs') === String(b).toLocaleLowerCase('cs');
const otisk_ = (klic, pin) => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, klic + ':' + pin, Utilities.Charset.UTF_8));
const dnes_ = kdy => Utilities.formatDate(kdy, PASMO, 'yyyy-MM-dd');
const rozdil_ = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const plus_ = (den, n) => new Date(Date.parse(den + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const nahodnyKod_ = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPRSTUVXYZ'[Math.floor(Math.random() * 22)]).join('');
