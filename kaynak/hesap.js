// Trade sayfasındaki hesaplar. Tarayıcıda ve testlerde aynı dosya kullanılır.
globalThis.hesap = {
  // "48.073,5" → 48073.5. Virgül ondalıktır; virgül yoksa üçlü gruplar binlik sayılır.
  sayi(y) {
    let s = String(y).replace(/[\s$₺%]/g, '');
    if (s.includes(',')) s = s.replaceAll('.', '').replace(',', '.');
    else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replaceAll('.', '');
    return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : NaN;
  },
  pozisyon({ bakiye, risk, giris, stop, kaldirac }) {
    if (![bakiye, risk, giris, stop, kaldirac].every(n => n > 0) || giris === stop || risk > 100) return null;
    const mesafe = Math.abs(giris - stop) / giris, zarar = bakiye * risk / 100, buyukluk = zarar / mesafe, teminat = buyukluk / kaldirac;
    return { yon: stop < giris ? 'long' : 'short', zarar, buyukluk, teminat, adet: buyukluk / giris, yeter: teminat <= bakiye, erkenLikit: 1 / kaldirac <= mesafe };
  },
  // Likidasyon yaklaşıktır: bakım teminatı ve komisyon hesaba katılmaz
  karZarar({ yon, giris, cikis, teminat, kaldirac, komisyon }) {
    if (![giris, cikis, teminat, kaldirac].every(n => n > 0) || !(komisyon >= 0)) return null;
    const isaret = yon === 'short' ? -1 : 1, adet = teminat * kaldirac / giris;
    const ucret = (teminat * kaldirac + adet * cikis) * komisyon / 100;
    const net = Math.max((cikis - giris) * adet * isaret - ucret, -teminat);
    return { net, oran: net / teminat * 100, ucret, likidasyon: giris * (1 - isaret / kaldirac) };
  },
};
