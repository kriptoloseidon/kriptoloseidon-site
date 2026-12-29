import test from 'node:test';
import assert from 'node:assert/strict';
import { rssOku, videoOku, videoSuz, piyasaKur } from '../guncelle.mjs';
import { kac } from '../derle.mjs';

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
test('piyasa: eksik veri siteye yazılmaz', () => {
  assert.throws(() => piyasaKur([], { try: 40, usd: 1 }));
  const c = Array.from({ length: 6 }, (_, i) => ({ name: 'C' + i, symbol: 'c' + i, current_price: 1, price_change_percentage_24h: null }));
  assert.equal(piyasaKur(c, { try: 40, usd: 1 }).coinler[0].degisim, 0);
});
test('html kaçışı', () => assert.equal(kac('<img src=x onerror="a">'), '&lt;img src=x onerror=&quot;a&quot;&gt;'));
