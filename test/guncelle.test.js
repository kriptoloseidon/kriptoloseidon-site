import test from 'node:test';
import assert from 'node:assert/strict';
import { rssOku, videoOku, videoSuz, piyasaKur, duyguOku } from '../guncelle.mjs';
import { kac } from '../derle.mjs';
import '../kaynak/hesap.js';

const simdi = Date.parse('2026-12-29T12:00:00Z');
const item = (b, u, t) => `<item><title>${b}</title><link>${u}</link><pubDate>${t}</pubDate></item>`;
test('rss: CDATA ve kodlu karakterler çözülür, eski ve güvensiz kayıtlar elenir', () => {
  const x = '<rss>' + item('<![CDATA[Bitcoin&#8217;de düşüş & ETF]]>', 'https://a.com/1', 'Tue, 29 Dec 2026 09:00:00 +0300') + item('Eski', 'https://a.com/2', 'Tue, 01 Dec 2026 09:00:00 +0300') + item('Kötü', 'javascript:alert(1)', 'Tue, 29 Dec 2026 09:00:00 +0300') + '</rss>';
  assert.deepEqual(rssOku(x, 'A', simdi), [{ baslik: 'Bitcoin’de düşüş & ETF', url: 'https://a.com/1', site: 'A', tarih: '2026-12-29T06:00:00.000Z' }]);
});
test('youtube akışı okunur', () => {
  assert.deepEqual(videoOku('<feed><entry><yt:videoId>rzyMZEW03z0</yt:videoId><title>A &amp; B #kripto #shorts</title><published>2026-12-28T17:23:36+00:00</published><media:group><media:description>x</media:description></media:group></entry></feed>'), [{ id: 'rzyMZEW03z0', baslik: 'A & B', tarih: '2026-12-28', aciklama: 'x' }]);
});
test('yurt dışı borsa tanıtımı içeren video elenir', () => {
  const v = (id, baslik, aciklama = '') => ({ id, baslik, aciklama, tarih: '2026-12-28' });
  const l = [v('a', "MEXC'den 25 USDT"), v('b', 'Kampanya', 'Kayıt: https://www.alphax.com/int/x'), v('c', 'Gizli'), v('d', "Bybit TR'de bot", 'https://www.bybit.tr/')];
  assert.deepEqual(videoSuz(l, { idler: ['c'], kelimeler: ['mexc', 'alphax', 'bybit.com'] }), [{ id: 'd', baslik: "Bybit TR'de bot", tarih: '2026-12-28' }]);
});
const genel = { total_market_cap: { usd: 5 }, total_volume: { usd: 1 }, market_cap_percentage: { btc: 60 } };
test('piyasa: eksik veri siteye yazılmaz', () => {
  const c = Array.from({ length: 6 }, (_, i) => ({ id: 'c' + i, name: 'C' + i, symbol: 'c' + i, current_price: 1, price_change_percentage_24h: null, sparkline_in_7d: { price: Array.from({ length: 13 }, (_, n) => n) } }));
  assert.throws(() => piyasaKur([], genel, { try: 40, usd: 1 }));
  assert.throws(() => piyasaKur(c, {}, { try: 40, usd: 1 }));
  const v = piyasaKur(c, genel, { try: 40, usd: 1 });
  assert.equal(v.coinler[0].degisim, 0);
  assert.deepEqual(v.coinler[0].grafik, [0, 6, 12]);
});
test('korku ve açgözlülük endeksi okunur', () => {
  assert.deepEqual(duyguOku({ data: [{ value: '24', value_classification: 'Extreme Fear', timestamp: '1798502400' }] }), { deger: 24, ad: 'Aşırı korku', zaman: '2026-12-29T00:00:00.000Z' });
  assert.throws(() => duyguOku({ data: [] }));
});
test('pozisyon hesabı: stopta kayıp, seçilen riske eşit', () => {
  const l = hesap.pozisyon({ bakiye: 1000, risk: 1, giris: 100, stop: 95, kaldirac: 5 });
  assert.equal(l.yon, 'long'); assert.equal(l.zarar, 10); assert.ok(Math.abs(l.buyukluk - 200) < 1e-9); assert.ok(Math.abs(l.teminat - 40) < 1e-9); assert.ok(Math.abs(l.adet * 5 - 10) < 1e-9);
  assert.equal(hesap.pozisyon({ bakiye: 1000, risk: 1, giris: 100, stop: 105, kaldirac: 5 }).yon, 'short');
  assert.equal(l.erkenLikit, false);
  assert.equal(hesap.pozisyon({ bakiye: 1000, risk: 1, giris: 100, stop: 95, kaldirac: 25 }).erkenLikit, true);
  assert.equal(hesap.pozisyon({ bakiye: 1000, risk: 1, giris: 100, stop: 100, kaldirac: 5 }), null);
});
test('kâr zarar hesabı: yön, komisyon ve teminat sınırı', () => {
  const a = { giris: 100, cikis: 110, teminat: 100, kaldirac: 10, komisyon: 0 };
  assert.ok(Math.abs(hesap.karZarar({ ...a, yon: 'long' }).net - 100) < 1e-9);
  assert.equal(hesap.karZarar({ ...a, yon: 'short' }).net, -100);
  assert.equal(hesap.karZarar({ ...a, yon: 'short', cikis: 150 }).net, -100);
  assert.ok(Math.abs(hesap.karZarar({ ...a, yon: 'long', komisyon: 0.1 }).ucret - 2.1) < 1e-9);
  assert.equal(hesap.karZarar({ ...a, yon: 'long' }).likidasyon, 90);
  assert.ok(Math.abs(hesap.karZarar({ ...a, yon: 'short' }).likidasyon - 110) < 1e-9);
});
test('sayı okuma: Türkçe yazım', () => {
  for (const [y, n] of [['1.538', 1538], ['48.073,5', 48073.5], ['0,046241', 0.046241], ['0.046', 0.046], ['12.5', 12.5], ['48073', 48073], ['%1', 1]]) assert.equal(hesap.sayi(y), n, y);
  assert.ok(Number.isNaN(hesap.sayi(''))); assert.ok(Number.isNaN(hesap.sayi('abc')));
});
test('html kaçışı', () => assert.equal(kac('<img src=x onerror="a">'), '&lt;img src=x onerror=&quot;a&quot;&gt;'));
