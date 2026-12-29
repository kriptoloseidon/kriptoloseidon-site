{
  const sec = (s, k = document) => [...k.querySelectorAll(s)];

  // Telefon menüsü
  const dugme = document.querySelector('.menu'), nav = document.querySelector('.ust nav');
  const menu = ac => { nav.classList.toggle('ac', ac); dugme.setAttribute('aria-expanded', ac); dugme.textContent = ac ? 'Kapat' : 'Menü'; };
  dugme.addEventListener('click', () => menu(!nav.classList.contains('ac')));
  nav.addEventListener('click', () => menu(false));

  // Airdrop geri sayımı: süresi dolan kayıt "biten" listesine geçer
  const say = () => sec('.firsat[data-bitis]').forEach(li => {
    let fark = new Date(li.dataset.bitis) - Date.now(), gec = false;
    if (fark <= 0 && li.dataset.gec) { fark = new Date(li.dataset.gec) - Date.now(); gec = true; }
    const gun = Math.floor(fark / 864e5), saat = Math.floor(fark / 36e5), t = li.querySelector('time b');
    if (fark <= 0) {
      t.textContent = 'Bitti'; li.classList.remove('yakin');
      const biten = li.closest('main, section[data-gorunum]')?.querySelector('[data-biten]');
      if (biten) { biten.append(li); biten.closest('[data-biten-kutu]').hidden = false; } else li.remove();
      return;
    }
    t.textContent = gun >= 1 ? gun + ' gün' : saat >= 1 ? saat + ' saat' : 'Son saat';
    if (gec) li.querySelector('time small').textContent = 'geç kayıt için';
    li.classList.toggle('yakin', gun < 3);
  });
  say(); setInterval(say, 6e4);
  sec('[data-acik]').forEach(ul => { if (!ul.children.length) ul.nextElementSibling.hidden = false; });

  // Piyasa: sayfayla gelen son kayıt gösterilir, canlı veri gelince değişir
  const para = (n, b) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: b, currencyDisplay: 'narrowSymbol', maximumFractionDigits: n >= 1000 ? 0 : n >= 1 ? 2 : 6 }).format(n);
  const oran = n => (n > 0 ? '+' : n < 0 ? '−' : '') + '%' + Math.abs(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const el = (ad, metin, sinif) => { const e = document.createElement(ad); e.textContent = metin; if (sinif) e.className = sinif; return e; };
  const sade = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i');
  const yon = n => n >= 0 ? 'art' : 'eks';
  const SERIT = ['BTC', 'ETH', 'BNB', 'XRP', 'SOL', 'DOGE'];
  const ciz = v => {
    const kur = v.kur;
    const saat = new Date(v.zaman).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    sec('[data-fiyat]').forEach(k => {
      k.replaceChildren(...SERIT.map(k => v.coinler.find(c => c.kod === k)).filter(Boolean).map(c => { const d = document.createElement('div'); d.append(el('span', c.ad), el('b', para(c.usd, 'USD')), el('span', oran(c.degisim), yon(c.degisim))); return d; }),
        el('small', `CoinGecko, ${saat}. Değişim son 24 saat.`));
      k.closest('.fiyat').hidden = false;
    });
    sec('[data-piyasa]').forEach(k => {
      k.replaceChildren(...v.coinler.map(c => {
        const tr = document.createElement('tr'), ad = el('td', c.ad); ad.append(el('small', c.kod));
        tr.dataset.ara = sade(c.ad + ' ' + c.kod);
        tr.append(ad, el('td', para(c.usd, 'USD')), el('td', para(c.usd * kur, 'TRY'), 'gizle-tel'), el('td', oran(c.degisim), yon(c.degisim)));
        return tr;
      }));
    });
    sec('[data-piyasa-kutu]').forEach(k => k.hidden = false);
    sec('[data-piyasa-bos]').forEach(k => k.hidden = true);
    sec('[data-piyasa-saat]').forEach(k => k.textContent = `Veri: CoinGecko, ${saat}. Fiyatlar bilgi amaçlıdır.`);
    suz();
  };
  const kutu = document.getElementById('coin-ara');
  const suz = () => { const q = sade((kutu?.value || '').trim()); sec('[data-piyasa] tr').forEach(r => r.hidden = !r.dataset.ara.includes(q)); };
  kutu?.addEventListener('input', suz);

  const kayit = JSON.parse(document.getElementById('piyasa-kayit')?.textContent || 'null');
  if (kayit) ciz(kayit);
  const ihtiyac = document.querySelector('[data-fiyat],[data-piyasa]');
  const cek = async () => {
    try {
      const y = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1');
      const k = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=try,usd');
      if (!y.ok || !k.ok) return;
      const t = (await k.json()).tether;
      ciz({ zaman: new Date().toISOString(), kur: t.try / t.usd, coinler: (await y.json()).map(c => ({ ad: c.name, kod: c.symbol.toUpperCase(), usd: c.current_price, degisim: c.price_change_percentage_24h ?? 0 })) });
    } catch { /* canlı veri gelmezse son kayıt ekranda kalır */ }
  };
  if (ihtiyac && document.documentElement.dataset.canli === '1') { cek(); setInterval(() => { if (!document.hidden) cek(); }, 12e4); }

  // Tek dosyalık önizlemede sayfalar arası geçiş
  const gorunumler = sec('section[data-gorunum]');
  if (gorunumler.length) {
    const goster = () => {
      const ad = location.hash.slice(1), hedef = gorunumler.find(g => g.dataset.gorunum === ad) || gorunumler[0];
      gorunumler.forEach(g => g.hidden = g !== hedef);
      sec('.ust nav a').forEach(a => a.getAttribute('href') === '#' + hedef.dataset.gorunum ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    addEventListener('hashchange', goster); goster();
  }
}
