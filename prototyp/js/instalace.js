// Přidání aplikace na plochu a hlášení nových verzí. Ukládání pro provoz bez internetu dělá sw.js v kořeni repozitáře.
const KOREN = new URL('../../', import.meta.url);
const HODINA = 36e5;

/** Podle čeho se vybírá návod: iphone (i iPad), android, mac (Safari), pocitac, vlozeny (prohlížeč uvnitř Messengeru apod.). */
export function zarizeni(ua, doteku) {
  if (/FBAN|FBAV|FB_IAB|Instagram|; wv\)/.test(ua)) return 'vlozeny';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && doteku > 1)) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  return /Macintosh/.test(ua) && /Version\/[\d.]+ Safari/.test(ua) ? 'mac' : 'pocitac';
}
const NAVOD = {
  iphone: ['Otevři tuhle stránku v Safari.', 'Klepni na *Sdílet* (čtvereček se šipkou nahoru). Když ho nevidíš, je pod třemi tečkami vedle adresy.', 'Sjeď dolů a zvol *Přidat na plochu*. Otevírání jako webová aplikace nech zapnuté.', 'Klepni na *Přidat* a spusť Anatomii z plochy.'],
  android: ['Otevři tuhle stránku v Chromu.', 'Klepni vpravo nahoře na tři tečky.', 'Zvol *Přidat na plochu* nebo *Nainstalovat aplikaci* a potvrď.'],
  mac: ['Nahoře v nabídce Safari klikni na *Soubor*.', 'Zvol *Přidat do Docku* a potvrď.'],
  pocitac: ['Otevři tuhle stránku v Chromu nebo Edgi.', 'Vpravo v adresním řádku klikni na ikonu *Instalovat* a potvrď.', 'Když tam ikona není, najdeš to v Chromu pod třemi tečkami v *Odeslat, uložit a sdílet*.'],
  vlozeny: ['Stránka je teď otevřená uvnitř jiné aplikace, třeba Messengeru, a ta ji na plochu přidat neumí.', 'V nabídce té aplikace zvol otevření v prohlížeči: na iPhonu v Safari, na Androidu v Chromu.', 'Tam klepni na přidání na plochu znovu.']
};

let vyzva = null, pridano = false, stazeno = false, nova = false;
const uvnitrStranky = () => window !== window.parent; // náhled vložený do jiné stránky
const naPlose = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const druh = () => zarizeni(navigator.userAgent, navigator.maxTouchPoints);

export const jeNovaVerze = () => nova;
export const jdePridat = () => !uvnitrStranky() && !naPlose() && !pridano;
/** Na iPhonu má aplikace na ploše vlastní úložiště, postup ze Safari se do ní nepřenese. */
export const nejdrivPridat = () => jdePridat() && ['iphone', 'vlozeny'].includes(druh());
export function popisStavu() {
  if (uvnitrStranky()) return '';
  return (naPlose() || pridano ? 'Máš ji na ploše.' : 'Přidej si ji na plochu, ať se otevírá jako každá jiná aplikace.')
    + (stazeno ? ' Celá je stažená, takže funguje i bez internetu, a nové verze si stahuje sama.' : '');
}

/** Nabídne instalaci přímo, a kde to prohlížeč neumí, ukáže návod. */
export function pridat() {
  if (vyzva) { vyzva.prompt(); vyzva = null; return; }
  const d = druh(), okno = document.createElement('dialog');
  okno.className = 'okno'; okno.setAttribute('aria-labelledby', 'plocha-nadpis');
  okno.innerHTML = `<h2 id="plocha-nadpis">Přidat na plochu</h2><ol class="kroky">${NAVOD[d].map(k => `<li>${k.replace(/\*([^*]+)\*/g, '<b>$1</b>')}</li>`).join('')}</ol>
${nejdrivPridat() ? '<p>Udělej to ještě před vstupním testem. Postup z prohlížeče se do aplikace na ploše nepřenese.</p>' : ''}
<form method="dialog"><button class="tl mala">Rozumím</button></form>`;
  okno.addEventListener('close', () => okno.remove());
  document.body.append(okno); okno.showModal();
}

/** Zapne provoz bez internetu a zavolá `zmena`, když se změní cokoli z toho, co se tu dá zjistit. */
export function hlidej(zmena) {
  if (uvnitrStranky()) return;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); vyzva = e; });
  addEventListener('appinstalled', () => { pridano = true; vyzva = null; zmena(); });
  if (naPlose()) navigator.storage?.persist?.(); // ať telefon postup nesmaže, když mu dochází místo
  const sw = navigator.serviceWorker;
  if (!sw || ['localhost', '127.0.0.1'].includes(location.hostname)) return; // při vývoji má být každá úprava vidět hned
  sw.addEventListener('message', e => { if (e.data === 'nova-verze') { nova = true; zmena(); } });
  sw.register(new URL('sw.js', KOREN)).catch(e => console.error(e));
  sw.ready.then(r => {
    stazeno = true; zmena();
    let naposled = Date.now();
    document.addEventListener('visibilitychange', () => { // aplikace na ploše se často jen probudí, znovu se nenačte
      if (document.hidden || Date.now() - naposled < HODINA) return;
      naposled = Date.now(); r.update().catch(() => {}); r.active?.postMessage('zkontroluj');
    });
  });
}
