{
  const sec = (s, k = document) => [...k.querySelectorAll(s)];
  const sakla = (alan, k, v) => { try { return v === undefined ? alan().getItem(k) : alan().setItem(k, v); } catch { return null; } };

  // Telefon menüsü
  const dugme = document.querySelector('.menu'), nav = document.getElementById('menu');
  const menu = ac => { nav.classList.toggle('ac', ac); dugme.setAttribute('aria-expanded', ac); dugme.textContent = ac ? 'Kapat' : 'Menü'; };
  dugme.addEventListener('click', () => menu(!nav.classList.contains('ac')));

  // Geri sayım: süresi dolan airdrop "biten" listesine geçer
  const say = () => sec('[data-bitis]').forEach(k => {
    let fark = new Date(k.dataset.bitis) - Date.now(), gec = false;
    if (fark <= 0 && k.dataset.gec) { fark = new Date(k.dataset.gec) - Date.now(); gec = true; }
    const gun = Math.floor(fark / 864e5), saat = Math.floor(fark / 36e5), t = k.querySelector('time b');
    k.classList.toggle('yakin', fark > 0 && gun < 3);
    t.textContent = fark <= 0 ? 'Bitti' : gun >= 1 ? gun + ' gün' : saat >= 1 ? saat + ' saat' : 'Son saat';
    if (gec && fark > 0) k.querySelector('time small').textContent = 'geç kayıt için';
    if (fark <= 0 && k.closest('[data-acik]')) {
      const biten = document.querySelector('[data-biten]');
      if (biten) { biten.append(k); biten.closest('[data-biten-kutu]').hidden = false; } else k.remove();
    }
  });
  say(); setInterval(say, 6e4);
  sec('[data-acik]').forEach(ul => { if (!ul.children.length) ul.nextElementSibling.hidden = false; });

  // "3 saat önce"
  const once = new Intl.RelativeTimeFormat('tr', { numeric: 'auto' });
  sec('[data-once]').forEach(t => { const dk = Math.round((new Date(t.dateTime) - Date.now()) / 6e4); if (dk > 0) return; t.textContent = dk > -60 ? once.format(dk, 'minute') : dk > -1440 ? once.format(Math.round(dk / 60), 'hour') : once.format(Math.round(dk / 1440), 'day'); });

  // Airdrop adımları
  sec('[data-adimlar]').forEach(ol => {
    const ad = 'adim-' + ol.dataset.adimlar, kutular = sec('input', ol), eski = (sakla(() => localStorage, ad) || '').split(',');
    kutular.forEach(k => k.checked = eski.includes(k.value));
    ol.addEventListener('change', () => sakla(() => localStorage, ad, kutular.filter(k => k.checked).map(k => k.value).join(',')));
  });
  sec('[data-kopya]').forEach(d => d.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(d.dataset.kopya); d.textContent = 'Kopyalandı'; } catch { d.textContent = 'Kopyalanamadı'; }
    setTimeout(() => d.textContent = 'Linki kopyala', 2000);
  }));

  // Sayılar (aynı biçim derle.mjs içinde de var)
  const para = (n, b = 'USD') => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: b, currencyDisplay: 'narrowSymbol', ...(n >= 1 ? { maximumFractionDigits: n >= 1000 ? 0 : 2 } : { maximumSignificantDigits: 4 }) }).format(n);
  const kurus = (n, b = 'USD') => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: b, currencyDisplay: 'narrowSymbol' }).format(n).replace('-', '−');
  const oran = n => (n > 0 ? '+' : n < 0 ? '−' : '') + '%' + Math.abs(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Coin arama
  const sade = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i');
  const ara = document.getElementById('coin-ara');
  ara?.addEventListener('input', () => {
    const q = sade(ara.value.trim()); let var_ = 0;
    sec('tr[data-ara]').forEach(r => { r.hidden = !r.dataset.ara.includes(q); var_ += !r.hidden; });
    document.querySelector('[data-ara-bos]').hidden = var_ > 0;
  });

  // Hesaplayıcılar
  const satirlar = (o, l) => o.replaceChildren(...l.map(([ad, deger, sinif]) => { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = ad; b.textContent = deger; if (sinif) d.className = sinif; d.append(a, b); return d; }));
  const hesapla = f => {
    const o = f.querySelector('output'), v = ad => hesap.sayi(f.elements[ad].value), adet = n => n.toLocaleString('tr-TR', { maximumSignificantDigits: 6 });
    if (f.dataset.hesap === 'cevir') {
      const usd = v('miktar') * f.elements.coin.selectedOptions[0].dataset.usd;
      return usd >= 0 ? satirlar(o, [['Dolar', para(usd), 'ana'], ['Türk lirası', para(usd * f.dataset.kur, 'TRY')]]) : satirlar(o, [['Miktarı sayı olarak yaz', '']]);
    }
    if (f.dataset.hesap === 'pozisyon') {
      const s = hesap.pozisyon({ bakiye: v('bakiye'), risk: v('risk'), giris: v('giris'), stop: v('stop'), kaldirac: v('kaldirac') });
      return satirlar(o, s ? [['Pozisyon büyüklüğü', kurus(s.buyukluk), 'ana'], ['Yön', s.yon === 'long' ? 'Long' : 'Short'], ['Adet', adet(s.adet)], ['Ayrılacak teminat', kurus(s.teminat)], ['Stop olursan kayıp', kurus(s.zarar), 'eks'], ...(s.erkenLikit ? [["Stop'tan önce likit olursun", 'Kaldıracı düşür', 'eks']] : []), ...(s.yeter ? [] : [['Teminat bakiyeni aşıyor', 'Kaldıracı veya riski değiştir', 'eks']])] : [['Alanları kontrol et', 'Giriş ve stop farklı olmalı']]);
    }
    const s = hesap.karZarar({ yon: f.elements.yon.value, giris: v('giris'), cikis: v('cikis'), teminat: v('teminat'), kaldirac: v('kaldirac'), komisyon: v('komisyon') });
    satirlar(o, s ? [[s.net >= 0 ? 'Net kâr' : 'Net zarar', kurus(s.net), 'ana ' + (s.net >= 0 ? 'art' : 'eks')], ['Teminata göre', oran(s.oran)], ['Toplam komisyon', kurus(s.ucret)], ['Yaklaşık likidasyon', s.likidasyon > 0 ? para(s.likidasyon) : 'Yok']] : [['Alanları kontrol et', 'Hepsi sayı olmalı']]);
  };
  const formlar = sec('[data-hesap]');
  formlar.forEach(f => { f.addEventListener('input', () => hesapla(f)); f.addEventListener('submit', e => e.preventDefault()); hesapla(f); });

  // Canlı fiyat: sayfadaki değerleri yerinde günceller, veri gelmezse son kayıt kalır
  const isle = v => {
    for (const c of v.coinler) sec(`[data-coin="${CSS.escape(c.id)}"]`).forEach(k => {
      k.querySelector('[data-usd]').textContent = para(c.usd);
      const t = k.querySelector('[data-try]'), d = k.querySelector('[data-degisim]');
      if (t) t.textContent = para(c.usd * v.kur, 'TRY');
      d.textContent = oran(c.degisim); d.classList.toggle('art', c.degisim >= 0); d.classList.toggle('eks', c.degisim < 0);
    });
    const saat = new Date(v.zaman).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
    sec('[data-saat]').forEach(k => k.textContent = saat);
    formlar.filter(f => f.dataset.hesap === 'cevir').forEach(f => { f.dataset.kur = v.kur; for (const c of v.coinler) { const o = f.querySelector(`option[value="${CSS.escape(c.id)}"]`); if (o) o.dataset.usd = c.usd; } hesapla(f); });
  };
  const cek = async () => {
    const son = JSON.parse(sakla(() => sessionStorage, 'fiyat') || 'null');
    if (son && Date.now() - new Date(son.zaman) < 9e4) return isle(son);
    try {
      const cg = 'https://api.coingecko.com/api/v3/';
      const [y, k] = await Promise.all([fetch(cg + 'coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1'), fetch(cg + 'simple/price?ids=tether&vs_currencies=try,usd')]);
      if (!y.ok || !k.ok) return;
      const t = (await k.json()).tether, v = { zaman: new Date().toISOString(), kur: t.try / t.usd, coinler: (await y.json()).map(c => ({ id: c.id, usd: c.current_price, degisim: c.price_change_percentage_24h ?? 0 })) };
      sakla(() => sessionStorage, 'fiyat', JSON.stringify(v)); isle(v);
    } catch { /* son kayıt ekranda kalır */ }
  };
  if (document.querySelector('[data-coin]')) { cek(); setInterval(() => { if (!document.hidden) cek(); }, 12e4); }
}
