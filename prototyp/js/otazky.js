// Tvorba otázek z databáze kostí a svalů. Bez vazby na obrazovku; stejné semínko dá stejné otázky.
// Otázka: { id, polozka, druh, typ: 'volba' | 'model' | 'pary', otazka, moznosti: [správná, …], spatne: [id položek], vysvetleni }

/** Náhodná čísla 0 až 1 ze semínka, aby šly otázky při zkoušení zopakovat (mulberry32). */
export function nahoda(seminko) {
  let h = 2166136261;
  for (const z of String(seminko)) h = Math.imul(h ^ z.codePointAt(0), 16777619);
  return () => {
    h = h + 0x6D2B79F5 | 0;
    let t = Math.imul(h ^ h >>> 15, 1 | h);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const zamichej = (pole, r) => {
  const p = [...pole];
  for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return p;
};

/* ---------- co by mohlo platit zároveň ----------
   Každý údaj dostane štítky podle toho, čeho se týká. Dvě možnosti se společným štítkem se v jedné otázce nesejdou,
   protože by mohly platit obě, například „n. tibialis“ a „n. plantaris medialis“, který je jeho větví.
   Vzory se hledají v textu bez háčků a čárek. Údaj bez štítku se nezkouší. */
const MISTA = {
  lebka: /lebka|tyln|occip|nuchal|spankov|temporal|mastoid|klinov|pterygo|patrov|styloideus kosti|celni|jugularis/, celist: /celist|mandib|maxil/, oblicej: /koutek|koutku|\bret|\brtu|nosu|nosni|oboci|brad|kuze|modiol|galea|boltc|ocni|palpebr|zygom|masseter/,
  jazylka: /jazyl|hyoid|stitn/, obratle: /obratl|trnov|pricn|nuchae|\b(c|th|l)\d|thoracolumb|\baxis|atlas|pater/, zebra: /zeber|zebr|costae|costarum|costal/, hrudnik: /hrudni kost|stern|xiphoid|pectoral/,
  klicek: /klicn|clavic|subclav/, lopatka: /lopat|scapul|acromion|coracoid|glenoid/, pazni: /pazni|humer|epicondyl|tubercul[a-z]* (majus|minus|majoris|minoris)|deltoid/,
  loketni: /loketni|predloket|ulnae|olecran|processus coronoideus/, vretenni: /vreten|predloket|radii/, ruka: /zaprst|pisiform|hamat|scaphoid|trapez|capitat|retinacul|palmar|dlan/, prsty: /\bprst|palc|malik|clanek|clanku/,
  panev: /stydk|pubi|ischi|kycel|iliac|acetab|obturat|spon[auyo]|sacrotub|inguin|perine|konecnik|moc[oe]|penis|kostrc|anococ|\brit/, krizova: /krizov|sacr|kostrc/, stehenni: /stehen|femor|trochanter|asper|pectinea|adductorium|iliotib/,
  berec: /holen|tibia|lytk|fibul|berc|anserin|solei/, ceska: /cesku|patell/, chodidlo: /patni|calcan|nartni|metatars|navicul|cuneiform|cuboid|plantar/, bricho: /linea alba|centrum tend|iliolumb|varlet/, slachy: /slachy m\.|slacha m\./
};
const NERVY = {
  facialis: /facialis/, mandibularis: /mandibularis|mylohyoideus/, accessorius: /accessorius/, hypoglossus: /hypoglossus/, phrenicus: /phrenicus/,
  krcni: /cervicalis|krcnich|c\d vedena|c3 az c|vetev c1/, zadni: /zadni vetve|suboccipitalis/, axillaris: /axillaris/, radialis: /radialis/, medianus: /medianus/, ulnaris: /ulnaris/, musculocutaneus: /musculocutaneus/,
  suprascapularis: /suprascapularis/, subscapularis: /subscapular/, thoracodorsalis: /thoracodorsalis/, thoracicus: /thoracicus longus/, dorsalis: /dorsalis scapulae/, pectoralis: /pectoralis/, subclavius: /subclavius/,
  hrudni: /intercostales|subcostalis|iliohypogastricus|ilioinguinalis|vetve th/, bederni: /vet(ve|ev) l\d/, genitofemoralis: /genitofemoralis/, femoralis: /n\. femoralis/, obturatorius: /n\. obturatorius/, sacralis: /plexus sacralis|vetve s\d/,
  gluteusSup: /gluteus superior/, gluteusInf: /gluteus inferior/, pudendus: /pudendus/, tibialis: /tibialis|plantaris/, fibularisProf: /fibularis (profundus|communis)/, fibularisSup: /fibularis (superficialis|communis)/
};
const POHYBY = {
  oboci: /oboc|celo\b|vrask|korene nosu|koreni nosu/, oko: /ocni|mrkan|slz/, nos: /nosni/, usta: /koutek|\bret\b|rty|rtem|\btvar|brad/, boltec: /boltec/, celist: /celist|usta\b|ust\b|svira a naspuluje/, jazylka: /jazyl|hrtan|polyk/,
  dychani: /zebr|nadech|vydech|hrudni dutin/, bricho: /nitrobris|brisni|bris|linea alba|varle/, pater: /pater|trup|hlav[uy]\b|krk|obratl/, lopatka: /lopat/, klicek: /klicni/,
  rameno: /\bpazi|\bpaze|upaz|predpaz|zapaz|ramenn/, loket: /loket|lokt/, predlokti: /predlokt/, zapesti: /zapest|\bruku/, prsty: /prst|palec|malik|ukazov|dlan/, 
  kycel: /kycel|kycle|stehn|stehenn|unoz|zanoz|noze\b/, koleno: /kolen|berec|cesk/, noha: /spick|chodidl|nohy|klenb|stoj/, dno: /panev|panvi|hraz|konecnik|kostrc|moc|penis|topor|poses|rit/
};
const bezHacku = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const stitky = (text, vzory) => { const t = bezHacku(text); return Object.keys(vzory).filter(k => vzory[k].test(t)); };

/** Útvary, které má i jiná kost, než u které jsou v databázi, nebo jejichž název sám nic neurčuje. */
const NEJASNE_UTVARY = new Set(['corpus', 'caput', 'basis', 'corpus vertebrae', 'sulcus lacrimalis', 'processus maxillaris', 'linea temporalis superior', 'linea temporalis inferior', 'facies orbitalis', 'sulci arteriosi', 'margo anterior', 'epicondylus medialis', 'epicondylus lateralis', 'tuberculum anterius', 'tuberculum posterius', 'promontorium']);
const BLIZKE = [['hlava', 'krk'], ['pater', 'hrudnik'], ['hrudnik', 'bricho'], ['zada', 'hrudnik', 'horni_koncetina'], ['panev', 'dolni_koncetina'], ['krk', 'zada', 'hrudnik']];
const KOSTRA_RUKY = ['kosti zápěstní: horní řada', 'kosti zápěstní: dolní řada', 'kosti ruky', 'kosti záprstní', 'články prstů ruky'];
const KOSTRA_NOHY = ['kosti zánártní', 'kosti nohy', 'kosti nártní', 'články prstů nohy'];
/** Širší celek než skupina: ruka, noha nebo společný začátek názvu („svaly stehna: zadní skupina“ → svaly stehna). */
const celek = p => KOSTRA_RUKY.includes(p.group) ? 'ruka' : KOSTRA_NOHY.includes(p.group) ? 'noha' : p.group.split(':')[0];
const POLE = { zacatek: 'origin', upon: 'insertion', funkce: 'function', inervace: 'innervation' };
const VZORY = { zacatek: MISTA, upon: MISTA, funkce: POHYBY, inervace: NERVY };
const NEJDELSI = 120; // delší text se do tlačítka na mobilu nevejde
/** Který údaj zpochybňuje poznámka o rozdílu mezi zdroji. Když to nejde poznat, neptáme se na žádný. */
const SPOR = { zacatek: /začát/i, upon: /úpon/i, funkce: /otáč/i, inervace: /inerv|segment|zásob|jen n\./i };

export const DRUHY = ['latinsky', 'cesky', 'poznej', 'najdi', 'utvar', 'zacatek', 'upon', 'funkce', 'inervace'];

const i_ = t => `*${t}*`;
const mnozne = p => /^(mm\.|ossa|vertebrae|costae|phalanges)/.test(p.latin_short);
const prvniVeta = t => t.match(/^.*?[^.\s]{3,}\.(?=\s|$)/)?.[0] ?? t;

export function banka(databaze, pohledy = {}) {
  const podleId = Object.fromEntries(databaze.items.map(i => [i.id, i]));
  const predci = id => { const v = []; for (let p = podleId[id]; p; p = podleId[p.parent]) v.push(p.id); return v; };
  const celekACast = (a, b) => predci(a.id).includes(b.id) || predci(b.id).includes(a.id);
  const zkouset = databaze.items.filter(i => i.quiz);
  const overenyNazev = p => p.verification.czech_name === 'zdroj';

  const sporne = (p, druh) => {
    const rozdily = p.verification.differences.join(' ');
    if (p.verification.status !== 'rozdil_zdroju') return false;
    return SPOR[druh].test(rozdily) || !Object.values(SPOR).some(v => v.test(rozdily));
  };
  /** Údaj, na který se dá ptát, i se štítky; jinak null. */
  const udaj = (p, druh) => {
    const text = p[POLE[druh]];
    if (!text || text.length > NEJDELSI || sporne(p, druh)) return null;
    const s = stitky(text, VZORY[druh]);
    return s.length ? { text, stitky: s } : null;
  };
  const utvary = p => (p.landmarks ?? []).filter(u => !NEJASNE_UTVARY.has(u) && !u.startsWith('facies articularis') &&
    !databaze.items.some(q => q.type === 'bone' && !celekACast(p, q) && q.landmarks?.some(v => (v + ' ').startsWith(u + ' ') || (u + ' ').startsWith(v + ' '))));

  /** Špatné možnosti: nejdřív ze stejné skupiny, pak oblasti, sousedních oblastí a nakonec odkudkoli. */
  function spatne(p, r, vhodna, pocet = 3) {
    const blizko = new Set(BLIZKE.filter(b => b.includes(p.region)).flat());
    const krok = q => q.region !== p.region ? (blizko.has(q.region) ? 2 : 3) : q.group === p.group ? 0 : 1;
    const vybrane = [];
    for (const q of zamichej(zkouset, r).map(q => [krok(q), q]).sort((a, b) => a[0] - b[0]).map(x => x[1])) {
      if (q.type !== p.type || q.id === p.id || celekACast(p, q) || !vhodna(q, vybrane)) continue;
      vybrane.push(q);
      if (vybrane.length === pocet) return vybrane;
    }
    return null;
  }
  const bezShody = (a, b) => !a.some(x => b.includes(x));

  const nazvy = p => `${i_(p.latin_short)}, česky ${p.czech}.`;
  const poznamka = p => `${nazvy(p)} ${prvniVeta(p.note)}`;

  const tvorba = {
    latinsky: (p, r) => slozNazev(p, r, { otazka: `Jak se latinsky řekne „${p.czech}“?` }),
    cesky(p, r) {
      if (!overenyNazev(p)) return null;
      const s = spatne(p, r, overenyNazev);
      return s && { otazka: `Jak se česky řekne ${i_(p.latin_short)}?`, moznosti: [p, ...s].map(q => q.czech), spatne: s, vysvetleni: poznamka(p) };
    },
    poznej(p, r) {
      const co = p.type === 'bone' ? ['zvýrazněná kost', 'zvýrazněné kosti'] : ['zvýrazněný sval', 'zvýrazněné svaly'];
      return pohledy[p.id] ? slozNazev(p, r, { typ: 'model', otazka: mnozne(p) ? `Jak se jmenují ${co[1]}?` : `Jak se jmenuje ${co[0]}?` }, q => mnozne(q) === mnozne(p)) : null;
    },
    najdi(p, r, { nejmensiPlocha = 0 }) {
      if (!pohledy[p.id] || pohledy[p.id].plocha < nejmensiPlocha || p.difficulty > 2) return null;
      return slozNazev(p, r, { typ: 'model', otazka: `Najdi na modelu: ${overenyNazev(p) && r() < .5 ? p.czech : i_(p.latin_short)}` });
    },
    utvar(p, r) {
      const u = utvary(p); if (!u.length) return null;
      const n = Math.floor(r() * u.length), s = spatne(p, r, () => true), dalsi = p.landmarks.filter(x => x !== u[n]).slice(0, 3);
      return s && { cast: n, otazka: `Která kost má útvar ${i_(u[n])}?`, moznosti: [p, ...s].map(q => q.czech), spatne: s, vysvetleni: `${nazvy(p)}${dalsi.length ? ` Další útvary: ${dalsi.map(i_).join(', ')}.` : ''}` };
    },
    zacatek: (p, r) => slozUdaj(p, r, 'zacatek', mnozne(p) ? 'Kde začínají' : 'Kde začíná'),
    upon: (p, r) => slozUdaj(p, r, 'upon', mnozne(p) ? 'Kam se upínají' : 'Kam se upíná'),
    inervace: (p, r) => slozUdaj(p, r, 'inervace', mnozne(p) ? 'Čím jsou inervované' : p.latin_short.startsWith('m. ') ? 'Čím je inervovaný' : 'Čím je inervovaný sval'),
    funkce(p, r) {
      const u = udaj(p, 'funkce'); if (!u || mnozne(p)) return null; // množné číslo by prozradilo odpověď
      const s = spatne(p, r, q => { const v = udaj(q, 'funkce'); return v && !mnozne(q) && bezShody(u.stitky, v.stitky); });
      return s && { otazka: `Který sval to dělá? „${u.text}“`, moznosti: [p, ...s].map(q => i_(q.latin_short)), spatne: s, vysvetleni: `${nazvy(p)}${sporne(p, 'inervace') ? '' : ` Inervace: ${p.innervation}.`}` };
    }
  };
  function slozNazev(p, r, otazka, vhodna = () => true) {
    const s = spatne(p, r, vhodna);
    return s && { ...otazka, moznosti: [p, ...s].map(q => i_(q.latin_short)), spatne: s, vysvetleni: poznamka(p), nahradni: `Jak se latinsky řekne „${p.czech}“?` };
  }
  function slozUdaj(p, r, druh, zacatek) {
    const u = udaj(p, druh); if (!u) return null;
    const s = spatne(p, r, (q, uz) => { const v = udaj(q, druh); return v && [u, ...uz.map(x => udaj(x, druh))].every(x => bezShody(x.stitky, v.stitky)); });
    return s && { otazka: `${zacatek} ${i_(p.latin_short)}?`, moznosti: [p, ...s].map(q => q[POLE[druh]]), spatne: s, vysvetleni: `${nazvy(p)}${druh !== 'funkce' && !sporne(p, 'funkce') ? ` ${p.function}` : ''}` };
  }

  return {
    podleId,
    /** Platí klepnutí na díl modelu jako odpověď? Stačí i část hledaného celku, třeba jedna hlava svalu. */
    odpovida: (zvolene, hledane) => celekACast(podleId[zvolene], podleId[hledane]),
    /** Co má být na modelu v obraze, když se hledá daná položka: její skupina, u malé skupiny celá oblast nebo i ta sousední. */
    okoli(id) {
      const p = podleId[id], blizko = BLIZKE.find(b => b.includes(p.region)) ?? [p.region];
      const vyber = podminka => databaze.items.filter(q => q.type === p.type && podminka(q)).map(q => q.id);
      return [q => q.group === p.group, q => celek(q) === celek(p), q => q.region === p.region, q => blizko.includes(q.region)].map(vyber).find(ids => ids.length >= 4);
    },
    /** Jedna otázka daného druhu, nebo null, když ji z databáze poctivě vytvořit nejde. */
    otazka(id, druh, r, moznosti = {}) {
      const p = podleId[id]; if (!p?.quiz || (POLE[druh] && p.type !== 'muscle') || (druh === 'utvar' && p.type !== 'bone')) return null;
      const o = tvorba[druh](p, r, moznosti); if (!o) return null;
      const { cast, ...zbytek } = o;
      return { id: `${id}.${druh}${cast === undefined ? '' : '.' + cast}`, polozka: id, druh, typ: 'volba', ...zbytek, spatne: o.spatne.map(q => q.id) };
    },
    /** Přiřazování čtyř dvojic: 'cesky' = latinský a český název, 'inervace' = sval a nerv. */
    dvojice(ids, druh, r) {
      const vybrane = [];
      for (const p of zamichej(ids, r).map(id => podleId[id])) {
        if (!p.quiz || vybrane.some(q => celekACast(p, q))) continue;
        if (druh === 'cesky' ? !overenyNazev(p) : p.type !== 'muscle' || !(udaj(p, druh)?.text.length <= 60) || vybrane.some(q => !bezShody(udaj(p, druh).stitky, udaj(q, druh).stitky))) continue;
        vybrane.push(p);
        if (vybrane.length === 4) return {
          id: `pary.${druh}.${vybrane.map(q => q.id).sort().join('+')}`, polozky: vybrane.map(q => q.id), druh: 'pary', typ: 'pary',
          otazka: druh === 'cesky' ? 'Spoj latinský název s českým.' : 'Spoj sval s jeho inervací.', pary: vybrane.map(q => [i_(q.latin_short), druh === 'cesky' ? q.czech : q.innervation])
        };
      }
      return null;
    }
  };
}

/** Učivo levelu: jeho položky z osnovy, u souhrnů všechno z předchozích levelů, u inervace předchozí svaly z daných oblastí. */
function polozkyLevelu(l, osnova, b) {
  const predchozi = osnova.levely.filter(x => x.level < l.level).flatMap(x => x.polozky);
  const ids = l.tema === 'souhrn' ? predchozi : l.oblasti ? [...l.polozky, ...predchozi.filter(id => b.podleId[id].type === 'muscle' && l.oblasti.includes(b.podleId[id].region))] : l.polozky;
  return [...new Set(ids)].filter(id => b.podleId[id].quiz);
}

export function otazkyLevelu(cislo, { osnova, nastaveni, banka: b, vlastni, r, bez3D = false }) {
  const l = osnova.levely.find(x => x.level === cislo), faze = nastaveni.faze.find(f => f.id === l.faze);
  const druhy = (l.druhy ?? faze.druhy).filter(d => !bez3D || !['poznej', 'najdi'].includes(d)), n = l.postup.otazek;
  const rucni = zamichej(vlastni.filter(o => o.levely?.includes(cislo)), r), ids = zamichej(polozkyLevelu(l, osnova, b), r);
  const vybrane = [], pouzito = Object.fromEntries(druhy.map(d => [d, 0]));
  const mist = () => n - vybrane.length;

  if (ids.length) vybrane.push(...rucni.splice(0, Math.floor(n * nastaveni.podilVlastnich)));
  for (let i = 0; ids.length >= 4 && i < Math.floor(n / 10); i++) { const o = b.dvojice(ids, l.pary ?? faze.pary, r); if (o && !vybrane.some(x => x.id === o.id)) vybrane.push(o); }
  // po kolech: v každém kole nejvýš jedna otázka ke každé položce, druhy se střídají
  for (let kolo = 0; kolo < nastaveni.nejvicNaPolozku && mist(); kolo++) for (const id of ids) {
    if (!mist()) break;
    for (const d of zamichej(druhy, r).sort((x, y) => pouzito[x] - pouzito[y])) {
      if (vybrane.some(o => o.polozka === id && o.druh === d)) continue;
      const o = b.otazka(id, d, r, { nejmensiPlocha: nastaveni.nejmensiPlocha3D });
      if (o) { vybrane.push(o); pouzito[d]++; break; }
    }
  }
  vybrane.push(...rucni.slice(0, mist()));
  return seradit(vybrane, r);
}

/** Promíchá otázky tak, aby 3D nebylo hned na začátku (model se mezitím načte) a dvě po sobě nebyly o tomtéž. */
function seradit(otazky, r) {
  const zbyva = zamichej(otazky, r), rada = [];
  while (zbyva.length) {
    const vhodna = o => !(rada.length < 2 && o.typ === 'model') && !(o.polozka && o.polozka === rada.at(-1)?.polozka);
    const i = zbyva.findIndex(vhodna), j = i >= 0 ? i : zbyva.findIndex(o => rada.length >= 2 || o.typ !== 'model');
    rada.push(...zbyva.splice(Math.max(0, j), 1));
  }
  return rada;
}

const TRI_D = ['poznej', 'najdi'], NAZEV = ['latinsky', 'cesky'];
/** Dvě otázky, které by si v jednom testu napovídaly: stejné znění, stejný údaj, název tam a zpátky, dvakrát tatáž část na modelu. */
const napovida = (a, b) => a.otazka === b.otazka && a.typ !== 'model' || !!a.polozka && a.polozka === b.polozka &&
  ([NAZEV, TRI_D].some(d => d.includes(a.druh) && d.includes(b.druh)) || a.druh === b.druh && (a.druh !== 'utvar' || a.id.startsWith('zk_') || b.id.startsWith('zk_')));

/** Test: daný počet otázek z učiva daných levelů, vždy se čtyřmi možnostmi nebo na 3D modelu, aby hádání nestačilo.
    videne = kolikrát už otázka v testech byla; přednost mají ty nové, takže se testy ani opakované pokusy neopakují, dokud je z čeho brát. */
export function otazkyTestu(levely, pocet, { osnova, nastaveni, banka: b, vlastni, r, videne = {}, bez3D = false }) {
  const kandidati = new Map();
  const pridej = (o, druh) => { if (o && !kandidati.has(o.id)) kandidati.set(o.id, { o, druh, los: r() }); };
  for (const o of vlastni) if (o.typ === 'volba' && o.levely?.some(l => levely.includes(l))) pridej(o, 'rucni');
  for (const l of osnova.levely.filter(x => levely.includes(x.level))) {
    const druhy = (l.druhy ?? nastaveni.faze.find(f => f.id === l.faze).druhy).filter(d => !bez3D || !TRI_D.includes(d));
    for (const id of polozkyLevelu(l, osnova, b)) for (const d of druhy) {
      if (kandidati.has(`${id}.${d}`)) continue;
      for (let i = 0; i < (d === 'utvar' ? 3 : 1); i++) pridej(b.otazka(id, d, r, { nejmensiPlocha: nastaveni.nejmensiPlocha3D }), d); // útvarů má kost víc
    }
  }
  const zbyva = [...kandidati.values()], vybrane = [], polozek = {}, druhu = {};
  while (vybrane.length < pocet) {
    const model = vybrane.filter(o => o.typ === 'model').length < Math.floor(pocet / 3); // nejvýš třetina na modelu, ať test nestojí na rychlosti telefonu
    let nej = null, skore;
    for (const k of zbyva) {
      if (k.o.typ === 'model' && !model) continue;
      const s = [vybrane.some(o => napovida(o, k.o)) ? 1 : 0, videne[k.o.id] ?? 0, polozek[k.o.polozka] ?? 0, druhu[k.druh] ?? 0, k.los];
      const i = nej ? s.findIndex((x, n) => x !== skore[n]) : 0;
      if (!nej || s[i] < skore[i]) { nej = k; skore = s; }
    }
    if (!nej) break;
    zbyva.splice(zbyva.indexOf(nej), 1);
    vybrane.push(nej.o);
    if (nej.o.polozka) polozek[nej.o.polozka] = (polozek[nej.o.polozka] ?? 0) + 1;
    druhu[nej.druh] = (druhu[nej.druh] ?? 0) + 1;
  }
  return seradit(vybrane, r);
}
