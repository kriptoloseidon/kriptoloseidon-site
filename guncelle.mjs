// Fiyatları, haber başlıklarını ve son videoları çeker, veri/ klasörüne yazar.
// Bir kaynak cevap vermezse o kaynağın eski verisi korunur, site yine de derlenir.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const coz = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
const al = (x, e) => { const m = x.match(new RegExp(`<${e}(?:\\s[^>]*)?>([\\s\\S]*?)</${e}>`)); return m ? coz(m[1]) : ''; };

export function rssOku(xml, site, simdi = Date.now()) {
  return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].map(([x]) => ({ baslik: al(x, 'title'), url: al(x, 'link'), zaman: Date.parse(al(x, 'pubDate')), site }))
    .filter(h => h.baslik && /^https:\/\//.test(h.url) && h.zaman > simdi - 3 * 864e5 && h.zaman <= simdi + 36e5)
    .map(({ zaman, ...h }) => ({ ...h, tarih: new Date(zaman).toISOString() }));
}
export function videoOku(xml) {
  return [...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([x]) => ({ id: al(x, 'yt:videoId'), baslik: al(x, 'title').replace(/\s*#[^\s#]+/g, '').trim(), tarih: al(x, 'published').slice(0, 10), aciklama: al(x, 'media:description') }))
    .filter(v => /^[\w-]{11}$/.test(v.id) && v.baslik && /^\d{4}-\d\d-\d\d$/.test(v.tarih));
}
// Yurt dışı borsa tanıtımı içeren videolar siteye otomatik düşmesin
export function videoSuz(videolar, { idler, kelimeler }) {
  return videolar.filter(v => !idler.includes(v.id) && !kelimeler.some(k => (v.baslik + ' ' + v.aciklama).toLowerCase().includes(k)))
    .map(({ aciklama, ...v }) => v);
}
export function piyasaKur(coinler, tether, zaman = new Date().toISOString()) {
  const kur = tether.try / tether.usd;
  const liste = coinler.filter(c => Number.isFinite(c.current_price)).map(c => ({ ad: c.name, kod: c.symbol.toUpperCase(), usd: c.current_price, degisim: c.price_change_percentage_24h ?? 0 }));
  if (!(kur > 0) || liste.length < 6) throw new Error('piyasa verisi eksik');
  return { zaman, kur, coinler: liste };
}

const getir = async (u, tur = 'text') => {
  const r = await fetch(u, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (site-guncelleyici)' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r[tur]();
};

async function calistir() {
  const kok = new URL('.', import.meta.url).pathname, oku = f => JSON.parse(readFileSync(kok + f, 'utf8'));
  const yaz = (f, v) => writeFileSync(kok + 'veri/' + f, JSON.stringify(v, null, 1));
  const eski = (f, y) => existsSync(kok + 'veri/' + f) ? oku('veri/' + f) : y;
  mkdirSync(kok + 'veri', { recursive: true });
  const dene = async (ad, is) => { try { console.log('tamam:', ad, await is()); } catch (e) { console.log('alınamadı:', ad, e.message); } };
  const cg = 'https://api.coingecko.com/api/v3/';

  await dene('piyasa', async () => {
    const c = await getir(cg + 'coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1', 'json');
    const t = await getir(cg + 'simple/price?ids=tether&vs_currencies=try,usd', 'json');
    yaz('piyasa.json', piyasaKur(c, t.tether)); return c.length + ' coin';
  });

  const yeni = [], gelen = new Set();
  for (const k of oku('icerik/haber-kaynaklari.json')) await dene(k.ad, async () => { const h = rssOku(await getir(k.rss), k.ad).slice(0, 8); yeni.push(...h); gelen.add(k.ad); return h.length + ' başlık'; });
  const sinir = Date.now() - 3 * 864e5, gorulen = new Set();
  yaz('basliklar.json', [...yeni, ...eski('basliklar.json', []).filter(h => !gelen.has(h.site) && Date.parse(h.tarih) > sinir)]
    .filter(h => !gorulen.has(h.url) && gorulen.add(h.url)).sort((a, b) => b.tarih.localeCompare(a.tarih)));

  await dene('YouTube', async () => {
    const v = videoSuz(videoOku(await getir('https://www.youtube.com/feeds/videos.xml?channel_id=' + oku('icerik/site.json').youtubeKanalId)), oku('icerik/gizli-videolar.json'));
    yaz('videolar.json', v); return v.length + ' video';
  });
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await calistir();
