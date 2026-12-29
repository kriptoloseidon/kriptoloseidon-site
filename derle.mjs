// Siteyi üretir:  node derle.mjs            → site/     (yayına giden çok sayfalı site)
//                 node derle.mjs --onizleme → onizleme/ (tek dosyalık önizleme)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = dirname(fileURLToPath(import.meta.url)) + '/';
const onizleme = process.argv.includes('--onizleme');
const cikti = kok + (onizleme ? 'onizleme/' : 'site/');
const oku = f => readFileSync(kok + f, 'utf8');
const json = (f, yoksa) => existsSync(kok + f) ? JSON.parse(oku(f)) : yoksa;

export const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const guvenliUrl = u => { if (!/^https:\/\//.test(u)) throw new Error('Link https ile başlamalı: ' + u); return kac(u); };

const site = json('icerik/site.json');
const airdroplar = json('icerik/airdroplar.json').sort((a, b) => a.bitis.localeCompare(b.bitis));
const borsalar = json('icerik/borsalar.json').filter(b => b.yayinda);
const haberler = json('icerik/haberler.json').sort((a, b) => b.tarih.localeCompare(a.tarih));
const otoVideo = json('veri/videolar.json', []);
const elVideo = json('icerik/videolar.json');
const videolar = [...otoVideo.filter(o => !elVideo.some(v => v.id === o.id)), ...elVideo].sort((a, b) => b.tarih.localeCompare(a.tarih));
const basliklar = json('veri/basliklar.json', []);
const piyasa = json('veri/piyasa.json', null);

for (const [ad, liste] of [['airdroplar', airdroplar], ['haberler', haberler]]) {
  const s = liste.map(x => x.slug);
  for (const x of s) if (!/^[a-z0-9-]+$/.test(x)) throw new Error(`${ad}: slug yalnızca küçük harf, rakam ve tire olabilir: ${x}`);
  if (new Set(s).size !== s.length) throw new Error(`${ad}: aynı slug iki kez kullanılmış`);
}

const tarih = (t, yil = true) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(yil && { year: 'numeric' }), timeZone: 'Europe/Istanbul' });
const son = a => a.gecKayit && new Date(a.bitis) < new Date() ? a.gecKayit : a.bitis;
const acikMi = a => new Date(son(a)) > new Date();

// Bağlantılar: çok sayfalı sitede göreli yol, önizlemede #ad
let derinlik = 0;
const yol = y => {
  if (onizleme) return '#' + (y.replace(/\/$/, '').replaceAll('/', '-') || 'anasayfa');
  return ('../'.repeat(derinlik) || './') + y;
};
const dosya = f => (onizleme ? '' : '../'.repeat(derinlik)) + f;
const dis = (url, metin, sinif = '', rel = 'noopener') => `<a href="${guvenliUrl(url)}" target="_blank" rel="${rel}"${sinif && ` class="${sinif}"`}>${metin}</a>`;

const logo = oku('kaynak/logo.svg').replace('<svg ', '<svg aria-hidden="true" ');
const menu = [['airdroplar/', 'Airdrop'], ['haberler/', 'Haberler'], ['piyasa/', 'Piyasa'], ['borsalar/', 'Borsalar'], ['videolar/', 'Videolar'], ['reklam/', 'Reklam']];
const ust = simdi => `<header class="ust"><div class="ic"><a class="marka" href="${yol('')}">${logo}KriptoLoseidon</a><button class="menu" type="button" aria-expanded="false" aria-controls="menu">Menü</button><nav id="menu" aria-label="Ana menü">${menu.map(([y, a]) => `<a href="${yol(y)}"${simdi === y ? ' aria-current="page"' : ''}>${a}</a>`).join('')}</nav></div></header>`;
const alt = () => `<footer class="alt bant"><div class="ic"><div><a class="marka" href="${yol('')}">${logo}KriptoLoseidon</a><p>Türkçe airdrop rehberleri, kripto haberleri ve borsa anlatımları.</p></div><div><h2>Takip et</h2><ul><li>${dis(site.telegram, 'Telegram grubu')}</li><li>${dis(site.youtube, 'YouTube')}</li><li>${dis(site.x, 'X')}</li></ul></div><div><h2>Bilgi</h2><ul><li><a href="${yol('reklam/')}">Reklam ve iş birliği</a></li><li><a href="${yol('yasal/')}">Yasal uyarı ve gizlilik</a></li></ul></div><p class="son">Bu sitedeki içerikler yatırım tavsiyesi değildir. Kripto varlıklarda paranın tamamını kaybedebilirsin. Bazı bağlantılar referans bağlantısıdır ve yanında belirtilir.</p></div></footer>`;

const firsat = a => `<li class="firsat" data-bitis="${kac(a.bitis)}"${a.gecKayit ? ` data-gec="${kac(a.gecKayit)}"` : ''}><time datetime="${kac(son(a))}"><b>${acikMi(a) ? tarih(son(a), false) : 'Bitti'}</b><small>${acikMi(a) ? 'son: ' : ''}${tarih(son(a))}</small></time><div><h3><a href="${yol('airdroplar/' + a.slug + '/')}">${kac(a.ad)}</a>${a.referans ? ' <span class="etiket reklam">Reklam</span>' : ''}</h3><p>${kac(a.ozet)}</p></div><a class="dugme koyu" href="${yol('airdroplar/' + a.slug + '/')}" aria-label="${kac(a.ad)} adımlarını gör">Adımları gör</a></li>`;
const haber = h => `<article class="haber"><span class="tarih">${tarih(h.tarih)}, ${kac(h.konu)}</span><h3><a href="${yol('haberler/' + h.slug + '/')}">${kac(h.baslik)}</a></h3><p>${kac(h.ozet)}</p></article>`;
const manset = h => `<a class="manset" href="${yol('haberler/' + h.slug + '/')}">${oku('kaynak/manset.svg')}<div><span class="tarih">${tarih(h.tarih)}, ${kac(h.konu)}</span><h3>${kac(h.baslik)}</h3><p>${kac(h.ozet)}</p></div></a>`;
const video = v => {
  const yerel = existsSync(kok + `kaynak/img/${v.id}.jpg`);
  return `<li><a class="video" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener"><img src="${yerel ? dosya(`img/${v.id}.jpg`) : `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg`}" alt="" width="640" height="360" loading="lazy"><b>${kac(v.baslik)}</b><span class="tarih">${tarih(v.tarih)}${v.sure ? ', ' + kac(v.sure) : ''}</span></a></li>`;
};
const borsa = b => `<article class="borsa"><h3>${kac(b.ad)}</h3><p>${kac(b.ozet)}</p><ul>${b.maddeler.map(m => `<li>${kac(m)}</li>`).join('')}</ul>${dis(b.link, kac(b.dugme ?? b.ad + ' sayfasına git'), 'dugme', 'sponsored noopener')}<p class="not"><span class="etiket reklam">${kac(b.etiket ?? 'Referans linki')}</span> ${kac(b.bildirim ?? 'Bu bağlantıdan kayıt olursan komisyon kazanabilirim.')}</p>${b.videolar.length ? `<p class="not">Videolu anlatım: ${b.videolar.map(id => { const v = videolar.find(x => x.id === id); return dis('https://www.youtube.com/watch?v=' + id, kac(v ? v.baslik : 'YouTube videosu')); }).join('<br>')}</p>` : ''}</article>`;
const telegram = () => `<section class="altin bant"><div class="ic"><div><h2>Duyuruları Telegram'dan takip et</h2><p>Yeni airdrop'lar, kampanyalar ve videolar grupta paylaşılıyor.</p></div>${dis(site.telegram, "Telegram'a katıl", 'dugme koyu')}</div></section>`;
const sayfaBasi = (h, p) => `<section class="sayfa bant"><div class="ic"><h1>${h}</h1><p>${p}</p></div></section>`;
const acikListe = l => `<ul class="liste" data-acik>${l.map(firsat).join('')}</ul><p class="bos"${l.length ? ' hidden' : ''}>Şu an açık kayıt yok. Yenisi çıkınca Telegram grubunda duyuruyorum.</p>`;

const sayfalar = [];
const ekle = (y, baslik, aciklama, govde, ek = {}) => sayfalar.push({ y, baslik, aciklama, govde, ...ek });

ekle('', site.baslik, site.aciklama, () => `
<section class="kahraman"><div class="resim">${oku('kaynak/deniz.svg')}</div><div class="soz"><div><h1>Airdrop, borsa ve kripto gündemi</h1><p>YouTube ve Telegram'da anlattığım airdrop'lar, borsa rehberleri ve günün kripto haberleri burada.</p><div class="dugmeler"><a class="dugme" href="${yol('airdroplar/')}">Açık airdrop'lar</a>${dis(site.telegram, "Telegram'a katıl", 'dugme ikinci')}</div></div></div></section>
<section class="fiyat" aria-label="Fiyatlar"${piyasa ? '' : ' hidden'}><div class="ic" data-fiyat></div></section>
<section class="bant"><div class="ic"><div class="baslik"><h2>Süresi dolmadan bak</h2><a href="${yol('airdroplar/')}">Tüm airdrop'lar</a></div>${acikListe(airdroplar.filter(acikMi).slice(0, 4))}</div></section>
<section class="bant acik"><div class="ic"><div class="baslik"><h2>Kripto haberleri</h2><a href="${yol('haberler/')}">Tüm haberler</a></div><div class="haberler">${manset(haberler[0])}<div>${haberler.slice(1, 4).map(haber).join('')}</div></div></div></section>
<section class="bant"><div class="ic"><div class="baslik"><h2>Son videolar</h2><a href="${yol('videolar/')}">Tüm videolar</a></div><ul class="serit" tabindex="0" aria-label="Videolar, yana kaydır">${videolar.slice(0, 8).map(video).join('')}</ul></div></section>
<section class="bant koyu-bant"><div class="ic yigin"><div class="baslik" style="margin:0"><h2>Anlattığım borsalar</h2><a href="${yol('borsalar/')}">Borsa seçmeden önce oku</a></div><div class="borsalar">${borsalar.map(borsa).join('')}</div></div></section>
${telegram()}
<section class="bant"><div class="ic iki"><div class="yigin"><h2>Markanı Türkçe kripto kitlesine anlat</h2><p>Video, X paylaşımı ve Telegram duyurusu için iş birliğine açığım.</p><div class="dugmeler"><a class="dugme koyu" href="${yol('reklam/')}">Reklam ve iş birliği</a></div></div>${rakamlar()}</div></section>`);

const rakamlar = () => `<div class="yigin"><dl class="rakam"><div><dt>YouTube abonesi</dt><dd>${kac(site.rakamlar.abone)}</dd></div><div><dt>yayınlanan video</dt><dd>${kac(site.rakamlar.video)}</dd></div><div><dt>toplam izlenme</dt><dd>${kac(site.rakamlar.izlenme)}</dd></div></dl><p class="not" style="color:inherit">YouTube kanal verisi, ${tarih(site.rakamlar.tarih)}.</p></div>`;

ekle('airdroplar/', "Açık airdrop'lar ve son tarihler", "Güncel kripto airdrop listesi: kimler katılabilir, son tarih ne zaman, adım adım nasıl talep edilir.", () => {
  const acik = airdroplar.filter(acikMi), biten = airdroplar.filter(a => !acikMi(a)).reverse();
  return sayfaBasi("Açık airdrop'lar", 'Son tarihi en yakın olan en üstte. Her kaydın içinde kimlerin katılabileceği, adımlar ve kaynak var.') + `
<section class="bant"><div class="ic yigin"><div>${acikListe(acik)}</div><div data-biten-kutu${biten.length ? '' : ' hidden'}><h2 style="margin:28px 0 20px">Biten kayıtlar</h2><ul class="liste" data-biten>${biten.map(firsat).join('')}</ul></div></div></section>
<section class="bant acik"><div class="ic iki"><div class="yigin"><h2>Cüzdanını bağlamadan önce</h2><p>Sahte airdrop siteleri, gerçek projelerin birebir kopyası gibi görünüyor. Şu dört kural çoğunu eler.</p></div><ul class="is"><li><b>Adresi elle yaz</b><span>Reklamlardan, DM'lerden ve yorumlardan gelen linkle cüzdan bağlama.</span></li><li><b>Kurtarma kelimelerini kimseye verme</b><span>12 veya 24 kelimeyi isteyen her site dolandırıcıdır.</span></li><li><b>Ayrı cüzdan kullan</b><span>Asıl birikimin airdrop cüzdanında durmasın.</span></li><li><b>İmzaladığını oku</b><span>Sınırsız harcama izni isteyen işlemi reddet.</span></li></ul></div></section>` + telegram();
});

for (const a of airdroplar) ekle(`airdroplar/${a.slug}/`, `${a.ad} airdrop: son tarih ve adımlar`, `${a.ozet} Kimler katılabilir, adımlar ve kaynak.`, () => sayfaBasi(kac(a.ad), kac(a.ozet)) + `
<section class="bant"><div class="yazi"><dl class="kutu"><div><dt>Son tarih</dt><dd>${tarih(a.bitis)}. ${kac(a.bitisNotu)}</dd></div><div><dt>Ödül</dt><dd>${kac(a.odul)}</dd></div><div><dt>Kimler için</dt><dd>${kac(a.kimler)}</dd></div></dl>
<h2>Adımlar</h2><ol>${a.adimlar.map(x => `<li>${kac(x)}</li>`).join('')}</ol>
<p class="uyari"><b>Dikkat:</b> ${kac(a.dikkat)}</p>
<div class="dugmeler">${a.resmi ? dis(a.resmi.url, kac(a.resmi.ad) + ' adresini aç', 'dugme', a.referans ? 'sponsored noopener' : 'noopener') : ''}<a class="dugme ikinci" href="${yol('airdroplar/')}">Tüm airdrop'lar</a></div>
<p class="not">${a.referans ? 'Bağlantı referans linkidir, komisyon kazanabilirim. ' : 'Bu sayfada referans linki yok. '}Kaynak: ${dis(a.kaynak.url, kac(a.kaynak.ad))}. Son kontrol: ${tarih(a.guncelleme)}. Şartlar değişebilir, işlem yapmadan önce projenin kendi sayfasından doğrula.</p></div></section>`, { tur: 'yazi', gun: a.guncelleme });

ekle('haberler/', 'Kripto haberleri', "Bitcoin, altcoin ve Türkiye'deki kripto düzenlemelerinden kısa ve kaynaklı haberler.", () => sayfaBasi('Kripto haberleri', 'Kısa, kaynaklı ve sade. Her haberin altında hangi kaynaktan aldığım yazıyor.') + `
<section class="bant"><div class="ic haberler">${manset(haberler[0])}<div>${haberler.slice(1).map(haber).join('')}</div></div></section>
${basliklar.length ? `<section class="bant acik"><div class="ic"><div class="baslik"><h2>Diğer sitelerden başlıklar</h2><p>Otomatik gelir, bağlantılar haberin kendi sitesine gider.</p></div>${basliklar.slice(0, 15).map(b => `<article class="haber"><span class="tarih">${tarih(b.tarih)}, ${kac(b.site)}</span><h3>${dis(b.url, kac(b.baslik), '', 'noopener nofollow')}</h3></article>`).join('')}</div></section>` : ''}` + telegram());

for (const h of haberler) ekle(`haberler/${h.slug}/`, h.baslik, h.ozet, () => sayfaBasi(kac(h.baslik), `${tarih(h.tarih)}, ${kac(h.konu)}`) + `
<section class="bant"><div class="yazi">${h.metin.map(p => `<p>${kac(p)}</p>`).join('')}<p class="not">Kaynak: ${h.kaynaklar.map(k => dis(k.url, kac(k.ad))).join(', ')}. Yatırım tavsiyesi değildir.</p><div class="dugmeler"><a class="dugme koyu" href="${yol('haberler/')}">Diğer haberler</a></div></div></section>` + telegram(), { tur: 'haber', gun: h.tarih });

ekle('piyasa/', 'Kripto para fiyatları', 'En büyük 50 kripto paranın dolar ve TL fiyatı ile 24 saatlik değişimi.', () => sayfaBasi('Kripto para fiyatları', 'Piyasa değerine göre ilk 50 kripto para, dolar ve TL karşılığıyla.') + `
<section class="bant"><div class="ic"><div data-piyasa-kutu${piyasa ? '' : ' hidden'}><div class="ara"><label for="coin-ara">Coin ara</label><input id="coin-ara" type="search" placeholder="Bitcoin veya BTC" autocomplete="off"></div><table><thead><tr><th>Coin</th><th>Dolar</th><th class="gizle-tel">TL</th><th>24 saat</th></tr></thead><tbody data-piyasa></tbody></table><p class="not" style="margin-top:14px" data-piyasa-saat></p></div><p class="bos" data-piyasa-bos${piyasa ? ' hidden' : ''}>${onizleme ? 'Canlı fiyat tablosu site yayına girince burada görünecek.' : 'Fiyatlar şu an alınamadı. Birazdan sayfayı yenile.'}</p></div></section>` + telegram());

ekle('borsalar/', 'Bybit TR ve OKX TR rehberi', 'Kanalda anlattığım Türkiye borsaları, videolu rehberler ve bağlantılar.', () => sayfaBasi('Anlattığım borsalar', 'Kullanımını videolarda gösterdiğim, Türkiye kullanıcılarına yönelik platformlar.') + `
<section class="bant acik"><div class="ic borsalar">${borsalar.map(borsa).join('')}</div></section>
<section class="bant"><div class="ic iki"><div class="yigin"><h2>Kayıt olmadan önce bak</h2><p>Borsanın adını SPK'nın faaliyette bulunanlar listesinde kendin kontrol et. SPK'ya göre bu geçici listede bulunmak, faaliyet izni verildiği anlamına gelmiyor.</p><div class="dugmeler">${dis('https://spk.gov.tr/kurumlar/kripto-varlik-hizmet-saglayicilar/faaliyette-bulunanlar-listesi', 'SPK listesini aç', 'dugme koyu')}</div></div><ul class="is"><li><b>Küçük tutarla dene</b><span>İlk yatırma ve çekme işlemini az parayla yap.</span></li><li><b>Doğru ağı seç</b><span>Yanlış ağa giden transfer geri gelmeyebilir. Memo veya tag isteniyorsa atlama.</span></li><li><b>İki adımlı doğrulamayı aç</b><span>SMS yerine doğrulama uygulaması kullan.</span></li><li><b>Kampanya şartını oku</b><span>Bonusların çoğu nakit değil, işlem şartına bağlı.</span></li></ul></div></section>`);

ekle('videolar/', 'Kripto ve internetten kazanç videoları', 'KriptoLoseidon YouTube kanalından borsa rehberleri, X para kazanma ve YouTube videoları.', () => sayfaBasi('Videolar', "YouTube kanalımdaki rehberler. Yeni video çıkınca haber almak için kanala abone olabilirsin.") + `
<section class="bant"><div class="ic yigin"><ul class="izgara">${videolar.slice(0, 24).map(video).join('')}</ul><div class="dugmeler">${dis(site.youtube, 'YouTube kanalını aç', 'dugme koyu')}</div></div></section>`);

ekle('reklam/', 'Reklam ve iş birliği', "KriptoLoseidon ile YouTube, X ve Telegram'da Türkçe kripto reklamı ve iş birliği.", () => sayfaBasi('Reklam ve iş birliği', "Kripto projeni YouTube, X ve Telegram'da Türkçe anlatırım.") + `
<section class="bant koyu-bant" style="padding-top:0"><div class="ic">${rakamlar()}</div></section>
<section class="bant"><div class="ic iki"><div class="yigin"><h2>Neler yapıyorum</h2><ul class="is"><li><b>YouTube videosu</b><span>Tamamı ürününe özel video ya da video içinde 60–90 saniyelik bölüm.</span></li><li><b>X içeriği</b><span>X'e özel kısa video veya yazılı paylaşım.</span></li><li><b>Telegram duyurusu</b><span>Grubumda tanıtım ve kampanya duyurusu.</span></li><li><b>Topluluk yönetimi</b><span>Türkçe Telegram grubu yönetimi, etkinlik ve airdrop organizasyonu.</span></li></ul></div>
<div class="yigin"><h2>Çalıştığım projeler</h2><ul class="is"><li><b>Bybit TR ve OKX TR</b><span>Partner, düzenli video ve paylaşım</span></li><li><b>CEX.IO Powertap Türkiye</b><span>Yaklaşık 10 bin üyeli Telegram topluluğunda yönetici</span></li><li><b>GRVT</b><span>Türkiye topluluk yöneticisi ve marka elçisi</span></li><li><b>Supra Oracles</b><span>Discord marka elçisi</span></li><li><b>Bethel Blockchain</b><span>5.000 başvurudan seçilen 50 elçiden biri</span></li></ul></div></div></section>
<section class="altin bant"><div class="ic"><div><h2>Teklif için yaz</h2><p>Projeni, bütçeni ve istediğin tarihi yaz. Ücretli içeriklerin hepsi reklam olarak belirtilir.</p><p><b>${kac(site.eposta)}</b><br>Telegram: <b>@${kac(site.telegramKisisel.split('/').pop())}</b></p></div><div class="dugmeler"><a class="dugme koyu" href="mailto:${kac(site.eposta)}?subject=${encodeURIComponent('Reklam ve iş birliği')}">E-posta gönder</a>${dis(site.telegramKisisel, "Telegram'dan yaz", 'dugme ikinci')}${dis(site.x, "X'ten yaz", 'dugme ikinci')}${dis(site.linkedin, 'LinkedIn', 'dugme ikinci')}</div></div></section>`);

ekle('yasal/', 'Yasal uyarı ve gizlilik', 'Risk uyarısı, referans bağlantısı bildirimi ve gizlilik bilgisi.', () => sayfaBasi('Yasal uyarı ve gizlilik', 'Sitede ne yazdığını ve nasıl para kazandığımı bilmen için.') + `
<section class="bant"><div class="yazi"><h2>Yatırım tavsiyesi değildir</h2><p>Buradaki içerikler genel bilgilendirme amacıyla hazırlanır, yatırım danışmanlığı kapsamında değildir. Kripto varlıkların fiyatı sert değişebilir ve paranın tamamını kaybedebilirsin. Karar ve sorumluluk sana aittir.</p>
<h2>Referans bağlantıları ve reklam</h2><p>Yanında “Referans linki” yazan bağlantılardan kayıt olursan komisyon kazanabilirim. “İş birliği” yazan bağlantılar partneri olduğum markalara aittir. Ücretli içeriklerde “Reklam” etiketi bulunur. Etiketi olmayan airdrop kayıtlarında referans bağlantısı yoktur.</p>
<h2>Airdrop bilgileri</h2><p>Tarih ve şartlar projeler tarafından değiştirilebilir. Her kayıtta kaynak ve son kontrol tarihi yazar. İşlem yapmadan önce projenin resmi sayfasından doğrula.</p>
<h2>Gizlilik</h2><p>Sitede üyelik, form, reklam çerezi veya ziyaretçi takip kodu yok. Fiyatlar CoinGecko'dan, bazı video kapakları YouTube'dan yüklenir. Bu sırada tarayıcın bu servislere bağlanır ve IP adresin onlar tarafından görülebilir. Sitenin barındırıldığı servis de güvenlik için erişim kaydı tutabilir.</p>
<p>E-posta gönderirsen adresin ve mesajın yalnızca sana cevap vermek için kullanılır. Silinmesini istersen <b>${kac(site.eposta)}</b> adresine yazman yeterli.</p></div></section>`);

const kayitEtiketi = piyasa ? `<script type="application/json" id="piyasa-kayit">${JSON.stringify(piyasa).replace(/</g, '\\u003c')}</script>` : '';
const kafa = s => {
  const url = site.adres + '/' + s.y, tam = s.y ? `${s.baslik} | KriptoLoseidon` : s.baslik;
  const ld = s.tur === 'haber'
    ? { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: s.baslik, description: s.aciklama, datePublished: s.gun, inLanguage: 'tr', mainEntityOfPage: url, image: site.adres + '/img/paylasim.png', author: { '@type': 'Organization', name: site.ad, url: site.adres }, publisher: { '@type': 'Organization', name: site.ad } }
    : s.y === '' ? { '@context': 'https://schema.org', '@type': 'WebSite', name: site.ad, url: site.adres, inLanguage: 'tr', publisher: { '@type': 'Organization', name: site.ad, url: site.adres, logo: site.adres + '/img/logo-kare.jpg', sameAs: [site.youtube, site.telegram, site.x] } } : null;
  return `<meta charset="utf-8"><title>${kac(tam)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${kac(s.aciklama)}"><link rel="canonical" href="${kac(url)}"><meta property="og:type" content="${s.tur ? 'article' : 'website'}"><meta property="og:locale" content="tr_TR"><meta property="og:site_name" content="${kac(site.ad)}"><meta property="og:title" content="${kac(tam)}"><meta property="og:description" content="${kac(s.aciklama)}"><meta property="og:url" content="${kac(url)}"><meta property="og:image" content="${kac(site.adres)}/img/paylasim.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@${kac(site.x.split('/').pop())}"><meta name="theme-color" content="#062a26"><link rel="icon" href="${dosya('logo.svg')}" type="image/svg+xml"><link rel="stylesheet" href="${dosya('stil.css')}">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}`;
};

rmSync(cikti, { recursive: true, force: true }); mkdirSync(cikti + 'img', { recursive: true });
cpSync(kok + 'kaynak/font', cikti + 'font', { recursive: true });
cpSync(kok + 'kaynak/img', cikti + 'img', { recursive: true });
for (const f of ['stil.css', 'site.js', 'logo.svg']) cpSync(kok + 'kaynak/' + f, cikti + f);

if (onizleme) {
  const bolum = sayfalar.map(s => `<section data-gorunum="${yol(s.y).slice(1)}"${s.y ? ' hidden' : ''}>${s.govde()}</section>`).join('\n');
  writeFileSync(cikti + 'index.html', `<!DOCTYPE html><html lang="tr" data-canli="0"><head><meta charset="utf-8"><title>KriptoLoseidon sitesi</title><meta name="claude:search" content="Türkçe kripto sitesi önizlemesi. Açık airdrop'lar ve son tarihleri, kripto haberleri, fiyat tablosu, borsa rehberleri, YouTube videoları ve reklam sayfası var. Koyu deniz yeşili zemin üzerinde altın renkli üç dişli mızrak çizimi."><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="stil.css"></head><body>${ust('')}<main id="icerik">${bolum}</main>${alt()}${kayitEtiketi}<script src="site.js"></script></body></html>`);
} else {
  for (const s of sayfalar) {
    derinlik = s.y.split('/').length - 1;
    mkdirSync(cikti + s.y, { recursive: true });
    const g = s.govde();
    writeFileSync(cikti + s.y + 'index.html', `<!DOCTYPE html><html lang="tr" data-canli="1"><head>${kafa(s)}</head><body><a class="atla" href="#icerik">İçeriğe geç</a>${ust(s.y.split('/')[0] + (s.y ? '/' : ''))}<main id="icerik">${g}</main>${alt()}${/data-fiyat|data-piyasa/.test(g) ? kayitEtiketi : ''}<script src="${dosya('site.js')}"></script></body></html>`);
  }
  const k = new URL(site.adres).pathname.replace(/\/$/, '') + '/';
  writeFileSync(cikti + '404.html', `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Sayfa bulunamadı | KriptoLoseidon</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><link rel="stylesheet" href="${k}stil.css"></head><body><main><section class="sayfa bant"><div class="ic"><h1>Bu sayfa bulunamadı</h1><p>Adres değişmiş veya kayıt kaldırılmış olabilir.</p><div class="dugmeler"><a class="dugme" href="${k}">Ana sayfaya dön</a></div></div></section></main></body></html>`);
  writeFileSync(cikti + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sayfalar.map(s => `<url><loc>${kac(site.adres + '/' + s.y)}</loc>${s.gun ? `<lastmod>${s.gun}</lastmod>` : ''}</url>`).join('')}</urlset>\n`);
  writeFileSync(cikti + 'robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.adres}/sitemap.xml\n`);
}
console.log(`${sayfalar.length} sayfa hazır: ${cikti}`);
