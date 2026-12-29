// Siteyi üretir: node derle.mjs → site/
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = dirname(fileURLToPath(import.meta.url)) + '/', cikti = kok + 'site/';
const oku = f => readFileSync(kok + f, 'utf8');
const json = (f, yoksa) => existsSync(kok + f) ? JSON.parse(oku(f)) : yoksa;

export const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const guvenliUrl = u => { if (!/^https:\/\//.test(u)) throw new Error('Link https ile başlamalı: ' + u); return kac(u); };

const site = json('icerik/site.json');
const airdroplar = json('icerik/airdroplar.json').sort((a, b) => a.bitis.localeCompare(b.bitis));
const partnerler = json('icerik/partnerler.json').filter(b => b.yayinda);
const cekilisler = json('icerik/cekilisler.json').sort((a, b) => a.bitis.localeCompare(b.bitis));
const kanallar = json('icerik/trade-kanallari.json');
const haberler = json('icerik/haberler.json').sort((a, b) => b.tarih.localeCompare(a.tarih));
const elVideo = json('icerik/videolar.json'), otoVideo = json('veri/videolar.json', []);
const videolar = [...otoVideo.map(o => ({ ...o, ...elVideo.find(v => v.id === o.id) })), ...elVideo.filter(v => !otoVideo.some(o => o.id === v.id))].sort((a, b) => b.tarih.localeCompare(a.tarih));
const uzunlar = videolar.filter(v => !v.kisa), kisalar = videolar.filter(v => v.kisa);
const basliklar = json('veri/basliklar.json', []);
const piyasa = json('veri/piyasa.json', null), duygu = json('veri/duygu.json', null);

for (const [ad, liste] of [['airdroplar', airdroplar], ['haberler', haberler], ['partnerler', partnerler], ['cekilisler', cekilisler]]) {
  const s = liste.map(x => x.slug);
  for (const x of s) if (!/^[a-z0-9-]+$/.test(x)) throw new Error(`${ad}: slug yalnızca küçük harf, rakam ve tire olabilir: ${x}`);
  if (new Set(s).size !== s.length) throw new Error(`${ad}: aynı slug iki kez kullanılmış`);
}

const tarih = (t, yil = true) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(yil && { year: 'numeric' }), timeZone: 'Europe/Istanbul' });
const son = a => a.gecKayit && new Date(a.bitis) < new Date() ? a.gecKayit : a.bitis;
const acikMi = a => new Date(son(a)) > new Date();

// Sayılar (aynı biçim kaynak/site.js içinde de var)
const para = (n, b = 'USD') => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: b, currencyDisplay: 'narrowSymbol', ...(n >= 1 ? { maximumFractionDigits: n >= 1000 ? 0 : 2 } : { maximumSignificantDigits: 4 }) }).format(n);
const oran = n => (n > 0 ? '+' : n < 0 ? '−' : '') + '%' + Math.abs(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const yon = n => n >= 0 ? 'art' : 'eks';
const buyuk = n => { const [b, ad] = n >= 1e12 ? [1e12, 'trilyon'] : n >= 1e9 ? [1e9, 'milyar'] : [1e6, 'milyon']; return `$${(n / b).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ${ad}`; };
const saat = t => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

let derinlik = 0;
const yol = y => ('../'.repeat(derinlik) || './') + y;
const dosya = f => '../'.repeat(derinlik) + f;
const dis = (url, metin, sinif = '', rel = 'noopener') => `<a href="${guvenliUrl(url)}" target="_blank" rel="${rel}"${sinif && ` class="${sinif}"`}>${metin}</a>`;
const ikon = ad => oku(`kaynak/ikon/${ad}.svg`).replace(/<title>.*?<\/title>/, '').replace('<svg role="img"', '<svg aria-hidden="true" class="ikon"');

const menu = [['airdroplar/', 'Airdrop'], ['haberler/', 'Haberler'], ['piyasa/', 'Piyasa'], ['partnerler/', 'Partnerler'], ['trade/', 'Trade'], ...(cekilisler.length ? [['cekilisler/', 'Çekilişler']] : []), ['videolar/', 'Videolar'], ['reklam/', 'Reklam']];
const marka = () => `<a class="marka" href="${yol('')}"><img src="${dosya('img/mizrak.webp')}" alt="" width="150" height="200">KriptoLoseidon</a>`;
const SERIT = ['bitcoin', 'ethereum', 'binancecoin', 'ripple', 'solana', 'dogecoin', 'tron', 'cardano'];
const bul = id => piyasa?.coinler.find(c => c.id === id);
const serit = () => piyasa ? `<div class="serit" role="region" aria-label="Fiyatlar" tabindex="0"><ul>${SERIT.map(bul).filter(Boolean).map(c => `<li data-coin="${kac(c.id)}"><span>${kac(c.kod)}</span> <b data-usd>${para(c.usd)}</b> <i class="${yon(c.degisim)}" data-degisim>${oran(c.degisim)}</i></li>`).join('')}</ul></div>` : '';
const ust = simdi => `<header class="ust">${serit()}<div class="ic">${marka()}<button class="menu" type="button" aria-expanded="false" aria-controls="menu">Menü</button><nav id="menu" aria-label="Ana menü">${menu.map(([y, a]) => `<a href="${yol(y)}"${simdi === y ? ' aria-current="page"' : ''}>${a}</a>`).join('')}${dis(site.telegram, ikon('telegram') + "Telegram'a katıl", 'dugme')}</nav></div></header>`;

const HESAPLAR = [
  ['telegram', 'Telegram grubu', site.telegram, 'Airdrop, kampanya ve duyurular ilk burada', 'Gruba katıl'],
  ['youtube', 'YouTube', site.youtube, `${site.rakamlar.abone} abone, ${site.rakamlar.video} video`, 'Abone ol'],
  ['x', 'X', site.x, 'Günün kripto gündemi ve kısa yorumlar', 'Takip et'],
  ['linkedin', 'LinkedIn', site.linkedin, 'Marka ve proje iş birlikleri', 'Bağlantı kur'],
];
const hesaplar = () => `<ul class="hesaplar">${HESAPLAR.map(([i, ad, url, m, d]) => `<li><a href="${guvenliUrl(url)}" target="_blank" rel="noopener">${ikon(i)}<span><b>${ad}</b><small>${kac(m)}</small></span><em>${d}</em></a></li>`).join('')}</ul>`;
const alt = () => `<footer class="alt"><div class="ic"><div class="alt-marka"><img src="${dosya('img/logo.webp')}" alt="KriptoLoseidon" width="1100" height="871" loading="lazy"><div class="ikonlar">${HESAPLAR.map(([i, ad, url]) => `<a href="${guvenliUrl(url)}" target="_blank" rel="noopener" aria-label="${ad}">${ikon(i)}</a>`).join('')}</div></div>
<div><h2>Keşfet</h2><ul>${[['airdroplar/', "Açık airdrop'lar"], ['haberler/', 'Kripto haberleri'], ['piyasa/', 'Canlı fiyatlar'], ['videolar/', 'Videolar']].map(([y, a]) => `<li><a href="${yol(y)}">${a}</a></li>`).join('')}</ul></div>
<div><h2>Araçlar</h2><ul>${[['trade/#pozisyon', 'Pozisyon hesaplayıcı'], ['trade/#kar', 'Kâr zarar hesaplayıcı'], ['trade/#cevirici', 'Coin çevirici']].map(([y, a]) => `<li><a href="${yol(y)}">${a}</a></li>`).join('')}</ul></div>
<div><h2>KriptoLoseidon</h2><ul>${[['partnerler/', 'Partnerler'], ['reklam/', 'Reklam ve iş birliği'], ['baglantilar/', 'Tüm bağlantılar'], ['yasal/', 'Yasal uyarı ve gizlilik']].map(([y, a]) => `<li><a href="${yol(y)}">${a}</a></li>`).join('')}</ul></div>
<p class="son">Bu sitedeki içerikler yatırım tavsiyesi değildir. Kripto varlıklarda paranın tamamını kaybedebilirsin. Bazı bağlantılar referans bağlantısıdır ve yanında belirtilir.</p></div></footer>`;

const sayac = a => `<time datetime="${kac(son(a))}"><b>${acikMi(a) ? tarih(son(a), false) : 'Bitti'}</b><small>${acikMi(a) ? 'son: ' : ''}${tarih(son(a))}</small></time>`;
const sureli = a => ` data-bitis="${kac(a.bitis)}"${a.gecKayit ? ` data-gec="${kac(a.gecKayit)}"` : ''}`;
const firsat = a => `<li class="firsat"${sureli(a)}>${sayac(a)}<div><h3><a href="${yol(`airdroplar/${a.slug}/`)}">${kac(a.ad)}</a>${a.referans ? ' <span class="etiket">Reklam</span>' : ''}</h3><p>${kac(a.ozet)}</p></div><dl><dt>Ödül</dt><dd>${kac(a.odul)}</dd></dl><span class="git" aria-hidden="true">Adımları gör</span></li>`;
const acikListe = l => `<ul class="liste" data-acik>${l.map(firsat).join('')}</ul><p class="bos"${l.length ? ' hidden' : ''}>Şu an açık kayıt yok. Yenisi çıkınca Telegram grubunda duyuruyorum.</p>`;

const haber = h => `<article class="haber"><span class="tarih">${tarih(h.tarih)}, ${kac(h.konu)}</span><h3><a href="${yol(`haberler/${h.slug}/`)}">${kac(h.baslik)}</a></h3><p>${kac(h.ozet)}</p></article>`;
const manset = h => `<article class="manset"><span class="tarih">${tarih(h.tarih)}, ${kac(h.konu)}</span><h3><a href="${yol(`haberler/${h.slug}/`)}">${kac(h.baslik)}</a></h3><p>${kac(h.ozet)}</p></article>`;
const dakika = n => `<ul class="dakika">${basliklar.slice(0, n).map(b => `<li>${dis(b.url, kac(b.baslik), '', 'noopener nofollow')}<span class="tarih"><time datetime="${kac(b.tarih)}" data-once>${tarih(b.tarih)}</time>, ${kac(b.site)}</span></li>`).join('')}</ul>`;

const video = v => {
  const yerel = existsSync(kok + `kaynak/img/${v.id}.jpg`);
  return `<li><a class="video${v.kisa ? ' kisa' : ''}" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener"><span class="kapak"><img src="${yerel ? dosya(`img/${v.id}.jpg`) : `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/${kac(v.kapak ?? 'hqdefault')}.jpg`}" alt="" ${v.kisa ? 'width="360" height="640"' : 'width="640" height="360"'} loading="lazy">${v.sure ? `<small>${kac(v.sure)}</small>` : ''}</span><b>${kac(v.baslik)}</b><span class="tarih">${tarih(v.tarih)}</span></a></li>`;
};
const videoSatiri = (l, sinif) => l.length ? `<ul class="${sinif}">${l.map(video).join('')}</ul>` : '';

const partner = b => `<article class="partner" id="${b.slug}"><h3>${kac(b.ad)}</h3><p>${kac(b.ozet)}</p><ul>${b.maddeler.map(m => `<li>${kac(m)}</li>`).join('')}</ul>${dis(b.link, kac(b.dugme ?? `${b.ad} hesabı aç`), 'dugme', 'sponsored noopener')}<p class="not"><span class="etiket">${kac(b.etiket ?? 'Referans linki')}</span> ${kac(b.bildirim ?? 'Bu bağlantıdan kayıt olursan komisyon kazanabilirim.')}</p>${b.videolar.length ? `<p class="not anlatim">Videolu anlatım: ${b.videolar.map(id => { const v = videolar.find(x => x.id === id); return dis('https://www.youtube.com/watch?v=' + id, kac(v ? v.baslik : 'YouTube videosu')); }).join('<br>')}</p>` : ''}</article>`;

const paylas = (y, baslik) => {
  const u = encodeURIComponent(site.adres + '/' + y), m = encodeURIComponent(baslik);
  return `<div class="paylas"><span>Paylaş</span>${[['telegram', 'Telegram', `https://t.me/share/url?url=${u}&text=${m}`], ['whatsapp', 'WhatsApp', `https://wa.me/?text=${m}%20${u}`], ['x', 'X', `https://x.com/intent/post?text=${m}&url=${u}`]].map(([i, ad, url]) => `<a href="${kac(url)}" target="_blank" rel="noopener" aria-label="${ad} ile paylaş">${ikon(i)}</a>`).join('')}<button type="button" data-kopya="${kac(site.adres + '/' + y)}">Linki kopyala</button></div>`;
};

const baslik = (h, y, m, p = '') => `<div class="baslik"><h2>${h}</h2>${y ? `<a href="${yol(y)}">${m}</a>` : ''}${p && `<p>${p}</p>`}</div>`;
const sayfaBasi = (h, p, ek = '') => `<section class="sayfa"><div class="ic"><h1>${h}</h1><p>${p}</p>${ek}</div></section>`;
const telegram = () => `<section class="cagri"><div class="ic"><div><h2>Duyuruları kaçırma</h2><p>Yeni airdrop'lar, kampanyalar ve videolar Telegram grubunda paylaşılıyor.</p></div>${dis(site.telegram, ikon('telegram') + 'Telegram grubuna katıl', 'dugme koyu')}</div></section>`;
const rakamlar = () => `<dl class="rakam">${[['YouTube abonesi', 'abone'], ['yayınlanan video', 'video'], ['toplam izlenme', 'izlenme']].map(([a, k]) => `<div><dt>${a}</dt><dd>${kac(site.rakamlar[k])}</dd></div>`).join('')}</dl>`;

// Piyasa parçaları
const grafik = (d, w = 104, h = 32) => {
  if (!d || d.length < 2) return '';
  const a = Math.min(...d), k = Math.max(...d) - a || 1;
  return `<svg class="grafik" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="M${d.map((n, i) => `${(i / (d.length - 1) * (w - 4) + 2).toFixed(1)} ${(h - 3 - (n - a) / k * (h - 6)).toFixed(1)}`).join('L')}"/></svg>`;
};
const satir = (c, tam) => `<tr data-coin="${kac(c.id)}" data-ara="${kac((c.ad + ' ' + c.kod).toLocaleLowerCase('tr').replace(/ı/g, 'i'))}"><th scope="row">${kac(c.ad)}<small>${kac(c.kod)}</small></th><td data-usd>${para(c.usd)}</td>${tam ? `<td class="gizle-tel" data-try>${para(c.usd * piyasa.kur, 'TRY')}</td>` : ''}<td class="${yon(c.degisim)}" data-degisim>${oran(c.degisim)}</td>${tam ? `<td class="gizle-tel ${yon(c.hafta)}">${oran(c.hafta)}</td><td class="gizle-tel">${buyuk(c.deger)}</td>` : ''}<td class="${tam ? '' : 'gizle-dar '}${yon(c.hafta)}">${grafik(c.grafik)}</td></tr>`;
const DUYGULAR = ['Aşırı korku', 'Korku', 'Nötr', 'Açgözlülük', 'Aşırı açgözlülük'];
const nabiz = () => piyasa ? `<dl class="nabiz">
<div><dt>Toplam piyasa değeri</dt><dd>${buyuk(piyasa.genel.deger)}</dd><dd class="${yon(piyasa.genel.degisim)}">${oran(piyasa.genel.degisim)} <span>24 saatte</span></dd></div>
<div><dt>Bitcoin'in payı</dt><dd>%${piyasa.genel.btc.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}</dd><dd><span>24 saatlik hacim ${buyuk(piyasa.genel.hacim)}</span></dd></div>
${duygu ? `<div class="duygu"><dt>Korku ve açgözlülük endeksi</dt><dd>${duygu.deger}<span>/100</span> <b>${kac(duygu.ad)}</b></dd><dd class="olcek" aria-hidden="true">${DUYGULAR.map(d => `<i${d === duygu.ad ? ' class="simdi"' : ''}></i>`).join('')}</dd><dd><span>${dis('https://alternative.me/crypto/fear-and-greed-index/', 'alternative.me')}, ${tarih(duygu.zaman, false)}</span></dd></div>` : ''}</dl>` : '';

// Hesaplayıcılar
const btc = bul('bitcoin')?.usd ?? 50000, yaz = n => Math.round(n).toLocaleString('tr-TR');
const alan = (id, ad, v, ek = '') => `<label for="${id}">${ad}${ek && ` <small>${ek}</small>`}<input id="${id}" name="${id.split('-')[1]}" inputmode="decimal" autocomplete="off" value="${v}"></label>`;
const pozisyon = () => `<form class="hesap" data-hesap="pozisyon"><div class="alanlar">${alan('p-bakiye', 'Bakiye', '1.000', '$')}${alan('p-risk', 'İşlem başına risk', '1', '%')}${alan('p-giris', 'Giriş fiyatı', yaz(btc), '$')}${alan('p-stop', 'Stop fiyatı', yaz(btc * .97), '$')}${alan('p-kaldirac', 'Kaldıraç', '5', 'x')}</div><output aria-live="polite"></output></form>`;
const karZarar = () => `<form class="hesap" data-hesap="kar"><div class="alanlar"><fieldset><legend>Yön</legend><label><input type="radio" name="yon" value="long" checked>Long</label><label><input type="radio" name="yon" value="short">Short</label></fieldset>${alan('k-giris', 'Giriş fiyatı', yaz(btc), '$')}${alan('k-cikis', 'Çıkış fiyatı', yaz(btc * 1.05), '$')}${alan('k-teminat', 'Teminat', '100', '$')}${alan('k-kaldirac', 'Kaldıraç', '5', 'x')}${alan('k-komisyon', 'Komisyon', '0,05', '% her işlem')}</div><output aria-live="polite"></output></form>`;
const cevirici = () => piyasa ? `<form class="hesap" data-hesap="cevir" data-kur="${piyasa.kur}"><div class="alanlar">${alan('c-miktar', 'Miktar', '1')}<label for="c-coin">Coin<select id="c-coin" name="coin">${piyasa.coinler.map(c => `<option value="${kac(c.id)}" data-usd="${c.usd}">${kac(c.ad)} (${kac(c.kod)})</option>`).join('')}</select></label></div><output aria-live="polite"></output></form>` : '';

const sayfalar = [];
const ekle = (y, ad, aciklama, govde, ek = {}) => sayfalar.push({ y, baslik: ad, aciklama, govde, ...ek });

ekle('', site.baslik, site.aciklama, () => `
<section class="kahraman"><div class="ic"><div><h1>Kripto gündemi, airdrop'lar ve trade araçları</h1><p>Son tarihi yaklaşan airdrop'ları, piyasayı ve günün haberlerini Türkçe takip et.</p><div class="dugmeler"><a class="dugme" href="${yol('airdroplar/')}">Açık airdrop'lara bak</a><a class="dugme ikinci" href="${yol('trade/')}">Trade araçları</a></div></div><img src="${dosya('img/logo.webp')}" alt="KriptoLoseidon logosu" width="1100" height="871" fetchpriority="high"></div></section>
${piyasa ? `<section class="bant pano"><div class="ic">${nabiz()}<div class="pano-iki"><div>${baslik('Piyasa', 'piyasa/', 'İlk 50 coin')}<table><thead><tr><th>Coin</th><th>Fiyat</th><th>24 saat</th><th class="gizle-dar">7 gün</th></tr></thead><tbody>${SERIT.map(bul).filter(Boolean).map(c => satir(c)).join('')}</tbody></table><p class="not">CoinGecko, <span data-saat>${saat(piyasa.zaman)}</span></p></div>${basliklar.length ? `<div>${baslik('Son dakika', 'haberler/', 'Tüm haberler')}${dakika(6)}</div>` : ''}</div></div></section>` : ''}
<section class="bant"><div class="ic">${baslik('Süresi dolmadan bak', 'airdroplar/', "Tüm airdrop'lar")}${acikListe(airdroplar.filter(acikMi).slice(0, 4))}</div></section>
<section class="bant teal"><div class="ic">${baslik('Partnerler', 'partnerler/', 'Kayıt olmadan önce oku')}<div class="partnerler">${partnerler.slice(0, 6).map(partner).join('')}</div></div></section>
<section class="bant"><div class="ic">${baslik('Kripto haberleri', 'haberler/', 'Tüm haberler')}<div class="haberler">${manset(haberler[0])}<div>${haberler.slice(1, 4).map(haber).join('')}</div></div></div></section>
<section class="bant yuzey"><div class="ic araclar"><div><h2>İşleme girmeden önce hesapla</h2><p>Stop olursan ne kadar kaybedeceğini baştan bil. Bakiyeni ve riskini yaz, pozisyon büyüklüğünü gör.</p><a class="dugme ikinci" href="${yol('trade/')}">Diğer trade araçları</a></div>${pozisyon()}</div></section>
<section class="bant"><div class="ic">${baslik('Son videolar', 'videolar/', 'Tüm videolar')}${videoSatiri(uzunlar.slice(0, 3), 'izgara')}${videoSatiri(kisalar.slice(0, 6), 'dikey')}</div></section>
<section class="bant yuzey"><div class="ic">${baslik('Beni takip et')}${hesaplar()}</div></section>
<section class="cagri"><div class="ic"><div><h2>Markanı Türkçe kripto kitlesine anlat</h2><p>YouTube videosu, X paylaşımı ve Telegram duyurusu için iş birliğine açığım.</p></div><a class="dugme koyu" href="${yol('reklam/')}">Reklam ve iş birliği</a></div></section>`, { arac: true });

ekle('airdroplar/', "Açık airdrop'lar ve son tarihler", 'Güncel kripto airdrop listesi: kimler katılabilir, son tarih ne zaman, adım adım nasıl talep edilir.', () => {
  const acik = airdroplar.filter(acikMi), biten = airdroplar.filter(a => !acikMi(a)).reverse();
  return sayfaBasi("Açık airdrop'lar", 'Son tarihi en yakın olan en üstte. Her kaydın içinde kimlerin katılabileceği, adımlar ve kaynak var.') + `
<section class="bant"><div class="ic">${acikListe(acik)}<div data-biten-kutu${biten.length ? '' : ' hidden'}><h2 class="ara-baslik">Biten kayıtlar</h2><ul class="liste" data-biten>${biten.map(firsat).join('')}</ul></div></div></section>
<section class="bant yuzey"><div class="ic iki"><div><h2>Cüzdanını bağlamadan önce</h2><p>Sahte airdrop siteleri, gerçek projelerin birebir kopyası gibi görünüyor. Şu dört kural çoğunu eler.</p></div><ul class="is"><li><b>Adresi elle yaz</b><span>Reklamlardan, DM'lerden ve yorumlardan gelen linkle cüzdan bağlama.</span></li><li><b>Kurtarma kelimelerini kimseye verme</b><span>12 veya 24 kelimeyi isteyen her site dolandırıcıdır.</span></li><li><b>Ayrı cüzdan kullan</b><span>Asıl birikimin airdrop cüzdanında durmasın.</span></li><li><b>İmzaladığını oku</b><span>Sınırsız harcama izni isteyen işlemi reddet.</span></li></ul></div></section>` + telegram();
});

for (const a of airdroplar) ekle(`airdroplar/${a.slug}/`, `${a.ad} airdrop: son tarih ve adımlar`, `${a.ozet} Kimler katılabilir, adımlar ve kaynak.`, () => sayfaBasi(kac(a.ad), kac(a.ozet)) + `
<section class="bant"><div class="ic detay"><div class="yazi"><h2>Adımlar</h2><p class="not">Yaptıkça işaretle. İşaretler yalnızca bu tarayıcıda saklanır.</p><ol class="adimlar" data-adimlar="${a.slug}">${a.adimlar.map((x, i) => `<li><label><input type="checkbox" value="${i}"><span>${kac(x)}</span></label></li>`).join('')}</ol>
<p class="uyari"><b>Dikkat:</b> ${kac(a.dikkat)}</p>
<p class="not">${a.referans ? 'Bağlantı referans linkidir, komisyon kazanabilirim. ' : 'Bu sayfada referans linki yok. '}Kaynak: ${dis(a.kaynak.url, kac(a.kaynak.ad))}. Son kontrol: ${tarih(a.guncelleme)}. Şartlar değişebilir, işlem yapmadan önce projenin kendi sayfasından doğrula.</p></div>
<aside class="kutu"><div class="kalan"${sureli(a)}>${sayac(a)}</div><dl><dt>Son tarih</dt><dd>${tarih(a.bitis)}. ${kac(a.bitisNotu)}</dd><dt>Ödül</dt><dd>${kac(a.odul)}</dd><dt>Kimler için</dt><dd>${kac(a.kimler)}</dd></dl>${a.resmi ? dis(a.resmi.url, kac(a.resmi.ad) + ' adresini aç', 'dugme', a.referans ? 'sponsored noopener' : 'noopener') : ''}${acikMi(a) ? '<a class="dugme ikinci" href="hatirlatma.ics" download>Takvime hatırlatma ekle</a>' : ''}${paylas(`airdroplar/${a.slug}/`, `${a.ad} airdrop: son tarih ${tarih(son(a), false)}`)}</aside></div></section>` + telegram(), { tur: 'yazi', gun: a.guncelleme, ics: acikMi(a) && a });

ekle('haberler/', 'Kripto haberleri', "Bitcoin, altcoin ve Türkiye'deki kripto düzenlemelerinden kısa ve kaynaklı haberler.", () => sayfaBasi('Kripto haberleri', 'Kısa, kaynaklı ve sade. Her haberin altında hangi kaynaktan aldığım yazıyor.') + `
<section class="bant"><div class="ic haberler">${manset(haberler[0])}<div>${haberler.slice(1).map(haber).join('')}</div></div></section>
${basliklar.length ? `<section class="bant yuzey"><div class="ic">${baslik('Son dakika', '', '', 'Başlıklar otomatik gelir, bağlantılar haberin kendi sitesine gider.')}${dakika(18)}</div></section>` : ''}` + telegram());

for (const h of haberler) ekle(`haberler/${h.slug}/`, h.baslik, h.ozet, () => sayfaBasi(kac(h.baslik), `${tarih(h.tarih)}, ${kac(h.konu)}`) + `
<section class="bant"><div class="ic detay"><div class="yazi">${h.metin.map(p => `<p>${kac(p)}</p>`).join('')}<p class="not">Kaynak: ${h.kaynaklar.map(k => dis(k.url, kac(k.ad))).join(', ')}. Yatırım tavsiyesi değildir.</p>${paylas(`haberler/${h.slug}/`, h.baslik)}</div><aside class="kutu"><h2>Diğer haberler</h2>${haberler.filter(x => x !== h).slice(0, 3).map(x => `<article class="haber"><span class="tarih">${tarih(x.tarih)}</span><h3><a href="${yol(`haberler/${x.slug}/`)}">${kac(x.baslik)}</a></h3></article>`).join('')}</aside></div></section>` + telegram(), { tur: 'haber', gun: h.tarih });

ekle('piyasa/', 'Kripto para fiyatları', 'En büyük 50 kripto paranın dolar ve TL fiyatı, 24 saatlik ve 7 günlük değişimi.', () => sayfaBasi('Kripto para fiyatları', 'Piyasa değerine göre ilk 50 kripto para, dolar ve TL karşılığıyla.') + `
<section class="bant"><div class="ic">${piyasa ? `${nabiz()}<div class="ara"><label for="coin-ara">Coin ara</label><input id="coin-ara" type="search" placeholder="Bitcoin veya BTC" autocomplete="off"></div><table><thead><tr><th>Coin</th><th>Dolar</th><th class="gizle-tel">TL</th><th>24 saat</th><th class="gizle-tel">7 gün</th><th class="gizle-tel">Piyasa değeri</th><th>Haftalık</th></tr></thead><tbody>${piyasa.coinler.map(c => satir(c, true)).join('')}</tbody></table><p class="bos" data-ara-bos hidden>Bu isimde bir coin ilk 50'de yok.</p><p class="not">Veri: CoinGecko, <span data-saat>${saat(piyasa.zaman)}</span>. Fiyatlar bilgi amaçlıdır.</p>` : '<p class="bos">Fiyatlar şu an alınamadı. Birazdan tekrar bak.</p>'}</div></section>` + telegram());

ekle('partnerler/', 'Partner borsalar ve kayıt bağlantıları', 'KriptoLoseidon partnerleri: Türkçe anlatımlar, kayıt bağlantıları ve kayıttan önce bilmen gerekenler.', () => sayfaBasi('Partnerler', 'Birlikte çalıştığım platformlar, bağlantıları ve videolu anlatımları.') + `
<section class="bant"><div class="ic partnerler">${partnerler.map(partner).join('')}</div></section>
<section class="bant yuzey"><div class="ic iki"><div><h2>Kayıt olmadan önce bak</h2><p>Borsanın adını SPK'nın faaliyette bulunanlar listesinde kendin kontrol et. SPK'ya göre bu geçici listede bulunmak, faaliyet izni verildiği anlamına gelmiyor.</p>${dis('https://spk.gov.tr/kurumlar/kripto-varlik-hizmet-saglayicilar/faaliyette-bulunanlar-listesi', 'SPK listesini aç', 'dugme ikinci')}</div><ul class="is"><li><b>Küçük tutarla dene</b><span>İlk yatırma ve çekme işlemini az parayla yap.</span></li><li><b>Doğru ağı seç</b><span>Yanlış ağa giden transfer geri gelmeyebilir. Memo veya tag isteniyorsa atlama.</span></li><li><b>İki adımlı doğrulamayı aç</b><span>SMS yerine doğrulama uygulaması kullan.</span></li><li><b>Kampanya şartını oku</b><span>Bonusların çoğu nakit değil, işlem şartına bağlı.</span></li></ul></div></section>`);

ekle('trade/', 'Trade araçları: pozisyon, kâr zarar ve coin çevirici', 'Ücretsiz kripto trade hesaplayıcıları: pozisyon büyüklüğü, kâr zarar, likidasyon fiyatı ve dolar TL çevirici.', () => sayfaBasi('Trade araçları', 'İşleme girmeden önce riskini, hedefini ve likidasyon fiyatını hesapla. Ücretsiz, üyelik yok.', '<nav class="atlamalar" aria-label="Araçlar"><a href="#pozisyon">Pozisyon büyüklüğü</a><a href="#kar">Kâr zarar</a><a href="#cevirici">Coin çevirici</a></nav>') + `
${kanallar.length ? `<section class="bant teal"><div class="ic">${baslik('Trade kanalları')}<div class="partnerler">${kanallar.map(k => `<article class="partner"><h3>${kac(k.ad)}</h3><p>${kac(k.ozet)}</p><ul>${k.maddeler.map(m => `<li>${kac(m)}</li>`).join('')}</ul>${dis(k.link, kac(k.dugme ?? 'Kanala katıl'), 'dugme')}<p class="not">${kac(k.bildirim)}</p></article>`).join('')}</div></div></section>` : ''}
<section class="bant" id="pozisyon"><div class="ic araclar"><div><h2>Pozisyon büyüklüğü</h2><p>Bakiyenin yüzde kaçını riske atacağını seç. Stop fiyatına göre ne kadarlık pozisyon açman gerektiğini gösterir.</p><p class="not">Pozisyon büyüklüğü aynıysa kaldıraç yalnızca ayırdığın teminatı değiştirir. Çok yüksek seçersen stop fiyatına gelmeden likit olabilirsin.</p></div>${pozisyon()}</div></section>
<section class="bant yuzey" id="kar"><div class="ic araclar"><div><h2>Kâr zarar ve likidasyon</h2><p>Hedefe ulaşırsan eline ne geçeceğini ve yaklaşık likidasyon fiyatını gör.</p><p class="not">Likidasyon yaklaşıktır. Borsalar bakım teminatı ve komisyon eklediği için gerçek seviye giriş fiyatına daha yakındır.</p></div>${karZarar()}</div></section>
<section class="bant" id="cevirici"><div class="ic araclar"><div><h2>Coin çevirici</h2><p>İlk 50 coinin dolar ve TL karşılığı.</p>${piyasa ? `<p class="not">CoinGecko fiyatı, <span data-saat>${saat(piyasa.zaman)}</span>. Borsandaki fiyat biraz farklı olabilir.</p>` : ''}</div>${cevirici()}</div></section>
<section class="bant yuzey"><div class="ic araclar"><div><h2>Kaldıraç ne kadar yer bırakır?</h2><p>Kaldıraç arttıkça fiyatın sana karşı gidebileceği mesafe kısalır. Tablodaki oran, teminatın tamamının bittiği yaklaşık harekettir.</p></div><table><thead><tr><th>Kaldıraç</th><th>Ters hareket</th></tr></thead><tbody>${[2, 5, 10, 20, 50].map(k => `<tr><th scope="row">${k}x</th><td>%${(100 / k).toLocaleString('tr-TR')}</td></tr>`).join('')}</tbody></table></div></section>`, { arac: true });

if (cekilisler.length) ekle('cekilisler/', 'Çekilişler ve ödüller', 'KriptoLoseidon çekilişleri: ödül, katılım şartları ve son tarih.', () => sayfaBasi('Çekilişler ve ödüller', 'Açık çekilişler, katılım şartları ve sonuçlar.') + `
<section class="bant"><div class="ic partnerler">${[...cekilisler.filter(acikMi), ...cekilisler.filter(c => !acikMi(c)).reverse()].map(c => `<article class="partner"${sureli(c)}><div class="kalan">${sayac(c)}</div><h3>${kac(c.ad)}</h3><p>${kac(c.odul)}</p><ul>${c.sartlar.map(m => `<li>${kac(m)}</li>`).join('')}</ul>${acikMi(c) ? dis(c.link, 'Çekilişe katıl', 'dugme') : `<p><b>Sonuç:</b> ${kac(c.sonuc ?? 'Yakında açıklanacak.')}</p>`}<p class="not">${kac(c.izin)}</p></article>`).join('')}</div></section>
<section class="bant yuzey"><div class="ic iki"><div><h2>Sahte çekilişe dikkat</h2><p>Kazananlardan hiçbir zaman ücret, cüzdan şifresi veya kurtarma kelimesi istemem.</p></div><ul class="is"><li><b>Hesap adını kontrol et</b><span>Telegram hesabım @${kac(site.telegramKisisel.split('/').pop())}. Benzer adlarla yazanlar ben değilim.</span></li><li><b>Önce para isteyen dolandırıcıdır</b><span>“Ödülü göndermek için ücret yatır” diyen mesajı bildir ve engelle.</span></li></ul></div></section>` + telegram());

ekle('videolar/', 'Kripto ve internetten kazanç videoları', 'KriptoLoseidon YouTube kanalından borsa rehberleri, X para kazanma ve YouTube videoları.', () => sayfaBasi('Videolar', 'YouTube kanalımdaki rehberler ve kısa videolar.', dis(site.youtube, ikon('youtube') + 'YouTube kanalını aç', 'dugme')) + `
<section class="bant"><div class="ic">${kisalar.length ? baslik('Rehberler ve uzun videolar') : ''}${videoSatiri(uzunlar.slice(0, 12), 'izgara')}${kisalar.length ? `<h2 class="ara-baslik">Shorts</h2>${videoSatiri(kisalar.slice(0, 12), 'dikey')}` : ''}</div></section>`);

ekle('reklam/', 'Reklam ve iş birliği', "KriptoLoseidon ile YouTube, X ve Telegram'da Türkçe kripto reklamı ve iş birliği.", () => sayfaBasi('Reklam ve iş birliği', "Kripto projeni YouTube, X ve Telegram'da Türkçe anlatırım.", rakamlar() + `<p class="not">YouTube kanal verisi, ${tarih(site.rakamlar.tarih)}.</p>`) + `
<section class="bant"><div class="ic iki"><div><h2>Neler yapıyorum</h2><ul class="is"><li><b>YouTube videosu</b><span>Tamamı ürününe özel video ya da video içinde 60–90 saniyelik bölüm.</span></li><li><b>X içeriği</b><span>X'e özel kısa video veya yazılı paylaşım.</span></li><li><b>Telegram duyurusu</b><span>Grubumda tanıtım ve kampanya duyurusu.</span></li><li><b>Site tanıtımı</b><span>Airdrop listesinde veya partnerler sayfasında “Reklam” etiketli yer.</span></li><li><b>Topluluk yönetimi</b><span>Türkçe Telegram grubu yönetimi, etkinlik ve airdrop organizasyonu.</span></li></ul></div>
<div><h2>Çalıştığım projeler</h2><ul class="is"><li><b>Bybit TR ve OKX TR</b><span>Partner, düzenli video ve paylaşım</span></li><li><b>CEX.IO Powertap Türkiye</b><span>Yaklaşık 10 bin üyeli Telegram topluluğunda yönetici</span></li><li><b>GRVT</b><span>Türkiye topluluk yöneticisi ve marka elçisi</span></li><li><b>Supra Oracles</b><span>Discord marka elçisi</span></li><li><b>Bethel Blockchain</b><span>5.000 başvurudan seçilen 50 elçiden biri</span></li></ul></div></div></section>
<section class="cagri"><div class="ic"><div><h2>Teklif için yaz</h2><p>Projeni, bütçeni ve istediğin tarihi yaz. Ücretli içeriklerin hepsi reklam olarak belirtilir.</p><p><b>${kac(site.eposta)}</b><br>Telegram: <b>@${kac(site.telegramKisisel.split('/').pop())}</b></p></div><div class="dugmeler"><a class="dugme koyu" href="mailto:${kac(site.eposta)}?subject=${encodeURIComponent('Reklam ve iş birliği')}">E-posta gönder</a>${dis(site.telegramKisisel, "Telegram'dan yaz", 'dugme koyu')}</div></div></section>`);

ekle('baglantilar/', 'Tüm bağlantılar', "KriptoLoseidon'un Telegram, YouTube ve X hesapları, partner bağlantıları ve açık airdrop'lar.", () => `
<section class="sayfa baglanti"><div class="ic"><img src="${dosya('img/logo.webp')}" alt="" width="1100" height="871"><h1>KriptoLoseidon</h1><p>Hesaplarım ve bağlantılarım tek sayfada.</p>${hesaplar()}<ul class="hesaplar duz">${partnerler.map(b => `<li><a href="${guvenliUrl(b.link)}" target="_blank" rel="sponsored noopener"><span><b>${kac(b.ad)}</b><small>${kac(b.etiket ?? 'Referans linki')}</small></span><em>${kac(b.kisaDugme ?? 'Hesap aç')}</em></a></li>`).join('')}<li><a href="${yol('airdroplar/')}"><span><b>Açık airdrop'lar</b><small>Son tarihler ve adımlar</small></span><em>Listeye bak</em></a></li><li><a href="${yol('reklam/')}"><span><b>Reklam ve iş birliği</b><small>${kac(site.eposta)}</small></span><em>Teklif gönder</em></a></li></ul></div></section>`);

ekle('yasal/', 'Yasal uyarı ve gizlilik', 'Risk uyarısı, referans bağlantısı bildirimi ve gizlilik bilgisi.', () => sayfaBasi('Yasal uyarı ve gizlilik', 'Sitede ne yazdığını ve nasıl para kazandığımı bilmen için.') + `
<section class="bant"><div class="ic"><div class="yazi"><h2>Yatırım tavsiyesi değildir</h2><p>Buradaki içerikler genel bilgilendirme amacıyla hazırlanır, yatırım danışmanlığı kapsamında değildir. Kripto varlıkların fiyatı sert değişebilir ve paranın tamamını kaybedebilirsin. Karar ve sorumluluk sana aittir.</p>
<h2>Trade araçları</h2><p>Hesaplayıcılar yazdığın sayılarla basit matematik yapar. Al ya da sat önerisi vermez. Borsanın komisyonu, fonlama ücreti ve likidasyon kuralı sonucu değiştirebilir.</p>
<h2>Referans bağlantıları ve reklam</h2><p>Yanında “Referans linki” yazan bağlantılardan kayıt olursan komisyon kazanabilirim. “İş birliği” yazan bağlantılar partneri olduğum markalara aittir. Ücretli içeriklerde “Reklam” etiketi bulunur. Etiketi olmayan airdrop kayıtlarında referans bağlantısı yoktur.</p>
<h2>Airdrop bilgileri</h2><p>Tarih ve şartlar projeler tarafından değiştirilebilir. Her kayıtta kaynak ve son kontrol tarihi yazar. İşlem yapmadan önce projenin resmi sayfasından doğrula.</p>
<h2>Gizlilik</h2><p>Sitede üyelik, reklam çerezi veya ziyaretçi takip kodu yok. Hesaplayıcılara yazdıkların hiçbir yere gönderilmez. Airdrop adımlarındaki işaretlerin ve son çekilen fiyatlar yalnızca senin tarayıcında saklanır.</p><p>Fiyatlar CoinGecko'dan, bazı video kapakları YouTube'dan yüklenir. Bu sırada tarayıcın bu servislere bağlanır ve IP adresin onlar tarafından görülebilir. Sitenin barındırıldığı servis de güvenlik için erişim kaydı tutabilir.</p>
<p>E-posta gönderirsen adresin ve mesajın yalnızca sana cevap vermek için kullanılır. Silinmesini istersen <b>${kac(site.eposta)}</b> adresine yazman yeterli.</p></div></div></section>`);

const kafa = s => {
  const url = site.adres + '/' + s.y, tam = s.y ? `${s.baslik} | KriptoLoseidon` : s.baslik;
  const ld = s.tur === 'haber'
    ? { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: s.baslik, description: s.aciklama, datePublished: s.gun, inLanguage: 'tr', mainEntityOfPage: url, image: site.adres + '/img/paylasim.png', author: { '@type': 'Organization', name: site.ad, url: site.adres }, publisher: { '@type': 'Organization', name: site.ad } }
    : s.y === '' ? { '@context': 'https://schema.org', '@type': 'WebSite', name: site.ad, url: site.adres, inLanguage: 'tr', publisher: { '@type': 'Organization', name: site.ad, url: site.adres, logo: site.adres + '/img/logo-kare.jpg', sameAs: [site.youtube, site.telegram, site.x] } } : null;
  return `<meta charset="utf-8"><title>${kac(tam)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${kac(s.aciklama)}"><link rel="canonical" href="${kac(url)}"><meta property="og:type" content="${s.tur ? 'article' : 'website'}"><meta property="og:locale" content="tr_TR"><meta property="og:site_name" content="${kac(site.ad)}"><meta property="og:title" content="${kac(tam)}"><meta property="og:description" content="${kac(s.aciklama)}"><meta property="og:url" content="${kac(url)}"><meta property="og:image" content="${kac(site.adres)}/img/paylasim.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@${kac(site.x.split('/').pop())}"><meta name="theme-color" content="#131112"><link rel="icon" href="${dosya('img/ikon-64.png')}" type="image/png"><link rel="apple-touch-icon" href="${dosya('img/ikon-180.png')}"><link rel="preload" href="${dosya('font/archivo-latin.woff2')}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${dosya('stil.css')}">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}`;
};
const ics = (a, url) => {
  const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), k = s => s.replace(/[\\;,]/g, '\\$&');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KriptoLoseidon//TR', 'BEGIN:VEVENT', `UID:${a.slug}@kriptoloseidon`, `DTSTAMP:${z(a.guncelleme)}`, `DTSTART:${z(son(a))}`, `DTEND:${z(son(a))}`, `SUMMARY:${k(a.ad)} airdrop son tarih`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${k(a.ad)} için son 24 saat`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
};

rmSync(cikti, { recursive: true, force: true }); mkdirSync(cikti, { recursive: true });
for (const f of ['font', 'img', 'stil.css', 'site.js', 'hesap.js', 'yuzey.svg']) cpSync(kok + 'kaynak/' + f, cikti + f, { recursive: true });
for (const s of sayfalar) {
  derinlik = s.y.split('/').length - 1;
  mkdirSync(cikti + s.y, { recursive: true });
  writeFileSync(cikti + s.y + 'index.html', `<!DOCTYPE html><html lang="tr"><head>${kafa(s)}</head><body><a class="atla" href="#icerik">İçeriğe geç</a>${ust(s.y.split('/')[0] + (s.y ? '/' : ''))}<main id="icerik">${s.govde()}</main>${alt()}${s.arac ? `<script src="${dosya('hesap.js')}"></script>` : ''}<script src="${dosya('site.js')}"></script></body></html>`);
  if (s.ics) writeFileSync(cikti + s.y + 'hatirlatma.ics', ics(s.ics, site.adres + '/' + s.y));
}
const k = new URL(site.adres).pathname.replace(/\/$/, '') + '/';
writeFileSync(cikti + '404.html', `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Sayfa bulunamadı | KriptoLoseidon</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><link rel="stylesheet" href="${k}stil.css"></head><body><main><section class="sayfa"><div class="ic"><h1>Bu sayfa bulunamadı</h1><p>Adres değişmiş veya kayıt kaldırılmış olabilir.</p><a class="dugme" href="${k}">Ana sayfaya dön</a></div></section></main></body></html>`);
// Eski adres: /borsalar/ → /partnerler/
mkdirSync(cikti + 'borsalar', { recursive: true });
writeFileSync(cikti + 'borsalar/index.html', `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Partnerler</title><link rel="canonical" href="${kac(site.adres)}/partnerler/"><meta http-equiv="refresh" content="0;url=../partnerler/"></head><body><a href="../partnerler/">Partnerler sayfasına git</a></body></html>`);
writeFileSync(cikti + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sayfalar.map(s => `<url><loc>${kac(site.adres + '/' + s.y)}</loc>${s.gun ? `<lastmod>${s.gun}</lastmod>` : ''}</url>`).join('')}</urlset>\n`);
writeFileSync(cikti + 'robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.adres}/sitemap.xml\n`);
console.log(`${sayfalar.length} sayfa hazır: ${cikti}`);
