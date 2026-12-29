# KriptoLoseidon sitesi

Türkçe airdrop, kripto haberi, piyasa, trade aracı ve partner sitesi.
Adres: https://kriptoloseidon.github.io/kriptoloseidon-site/

## İçerik nerede

| Dosya | Ne işe yarar |
|---|---|
| `icerik/airdroplar.json` | Airdrop kayıtları, son tarihler ve adımlar |
| `icerik/haberler.json` | Kendi haberlerin |
| `icerik/partnerler.json` | Partner kartları ve kayıt linkleri |
| `icerik/cekilisler.json` | Çekilişler. İlk kayıtla birlikte sayfa ve menü kendiliğinden açılır |
| `icerik/trade-kanallari.json` | Trade sayfasındaki kanallar. Boşken bölüm görünmez |
| `icerik/videolar.json` | Elle eklenen videolar |
| `icerik/site.json` | Site adresi, sosyal hesaplar, kanal rakamları |
| `icerik/haber-kaynaklari.json` | Otomatik başlık alınan siteler |
| `icerik/gizli-videolar.json` | Siteye alınmayacak videolar: video kimliği veya başlık/açıklamada geçen kelime |

`main` dalına yapılan her değişiklik siteyi yeniden yayınlar. Site ayrıca 3 saatte bir fiyatları, haber başlıklarını ve yeni videoları çeker.

Airdrop tarihleri UTC yazılır: Türkiye saatinden 3 saat çıkar. Örnek: `2027-01-07T00:00:00Z`, Türkiye'de 7 Ocak 03.00.

## Kayıt örnekleri

Çekiliş (`izin` alanı kartın altında görünür):

```json
{ "slug": "ocak-cekilisi", "ad": "Ocak çekilişi", "odul": "Ödülün adı", "bitis": "2027-01-31T20:59:00Z",
  "sartlar": ["Birinci şart"], "link": "https://...", "izin": "İzin bilgisi", "sonuc": null }
```

Trade kanalı:

```json
{ "ad": "Kanal adı", "ozet": "Ne paylaşılıyor", "maddeler": ["Birinci madde"], "link": "https://t.me/...", "dugme": "Kanala katıl", "bildirim": "Yatırım tavsiyesi değildir." }
```

## Bilgisayarda çalıştırma

Node.js 22 yeterli, kurulacak paket yok.

```
node guncelle.mjs   # fiyat, başlık ve videoları çeker
node derle.mjs      # siteyi site/ klasörüne üretir
node --test         # testler
```
