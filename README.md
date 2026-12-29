# KriptoLoseidon sitesi

Türkçe airdrop, borsa rehberi, kripto haberi ve piyasa sitesi.
Adres: https://kriptoloseidon.github.io/kriptoloseidon-site/

## İçerik nerede

| Dosya | Ne işe yarar |
|---|---|
| `icerik/airdroplar.json` | Airdrop kayıtları, son tarihler ve adımlar |
| `icerik/haberler.json` | Kendi haberlerin |
| `icerik/borsalar.json` | Borsa kartları ve referans linkleri |
| `icerik/videolar.json` | Elle eklenen videolar |
| `icerik/site.json` | Site adresi, sosyal hesaplar, kanal rakamları |
| `icerik/haber-kaynaklari.json` | Otomatik başlık alınan siteler |
| `icerik/gizli-videolar.json` | Siteye alınmayacak videolar: video kimliği veya başlık/açıklamada geçen kelime |

`main` dalına yapılan her değişiklik siteyi yeniden yayınlar. Site ayrıca 3 saatte bir fiyatları, haber başlıklarını ve yeni videoları çeker.

Airdrop tarihleri UTC yazılır: Türkiye saatinden 3 saat çıkar. Örnek: `2027-01-07T00:00:00Z`, Türkiye'de 7 Ocak 03.00.

## Bilgisayarda çalıştırma

Node.js 22 yeterli, kurulacak paket yok.

```
node guncelle.mjs   # fiyat, başlık ve videoları çeker
node derle.mjs      # siteyi site/ klasörüne üretir
node --test         # testler
```
