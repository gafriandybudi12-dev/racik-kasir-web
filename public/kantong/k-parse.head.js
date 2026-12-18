/* Kantong: baca teks notifikasi atau bukti bayar dari aplikasi bank dan e-wallet, lalu jadikan catatan. Dibaca di perangkat ini saja. */
(function () {
'use strict';
const K = window.K, { esc } = K;
const NP = K.NP = {
  items: [],
  SRC: [['BCA', /\bbca\b|mybca|klikbca/i], ['BRI', /\bbri\b|brimo/i], ['BNI', /\bbni\b|wondr/i], ['Mandiri', /mandiri|livin/i], ['BSI', /\bbsi\b|byond/i], ['CIMB Niaga', /cimb|octo mobile/i], ['Bank Jago', /\bjago\b/i], ['SeaBank', /seabank/i], ['blu', /\bblu\b/i], ['Permata', /permata/i], ['Danamon', /danamon/i], ['BTN', /\bbtn\b/i], ['Bank Kalbar', /bank kalbar/i], ['GoPay', /gopay/i], ['OVO', /\bovo\b/i], ['ShopeePay', /shopee ?pay/i], ['LinkAja', /linkaja/i], ['DANA', /\bDANA\b|\bDana\b(?!\s+masuk)/], ['Flip', /\bflip\b/i]],
  MON: { jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6, agu: 7, agt: 7, aug: 7, sep: 8, okt: 9, oct: 9, nov: 10, des: 11, dec: 11 },
  hash(s) { let h = 5381; s = s.replace(/\s+/g, ' ').trim().toLowerCase(); for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); },
  seen(h) { const d = K.d; d.nseen = (d.nseen || []).filter(x => x !== h); d.nseen.push(h); if (d.nseen.length > 600) d.nseen = d.nseen.slice(-600); },
  money(s, unit) {
    s = s.replace(/\s/g, '');
    let v;
    const g = s.match(/^(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*)(?:[.,](\d{1,2}))?$/);
    if (g) v = +g[1].replace(/[.,]/g, '') + (g[3] ? +('0.' + g[3]) : 0);
    else { const m = s.match(/^(\d+)(?:[.,](\d{1,2}))?$/); if (!m) return 0; v = +m[1] + (m[2] ? +('0.' + m[2]) : 0); }
    if (unit) v *= /^(jt|juta)$/i.test(unit) ? 1e6 : 1e3;
    return Math.round(v);
  },
  amount(t) {
    const re = /(?:(rp\.?|idr)\s*:?\s*(\d[\d.,\s]*\d|\d)(?:\s*(rb|ribu|k|jt|juta)\b)?)|(?:\b(?:sebesar|senilai|nominal|jumlah)\s*:?\s*(\d[\d.,]*\d|\d)(?:\s*(rb|ribu|k|jt|juta)\b)?)|(?:\b(\d+(?:[.,]\d+)?)\s*(rb|ribu|jt|juta)\b)/gi;
    let m;
    while ((m = re.exec(t))) {
      const before = t.slice(Math.max(0, m.index - 22), m.index);
      if (/saldo|sisa|limit|biaya admin|admin|fee|poin/i.test(before)) continue;
      const raw = (m[2] || m[4] || m[6] || '').replace(/\s+$/, ''), v = NP.money(raw.replace(/\s/g, ''), m[3] || m[5] || m[7]);
      if (v > 0) return v;
    }
    return 0;
  },
  dir(t) {
    const inn = /(dana|uang|saldo|transfer|kiriman|qris) masuk|menerima|diterima|terima (?:dana|uang|transfer|pembayaran)|transfer dari|kiriman dari|\bkredit\b|\bcredit\b|\bcr\b|refund|pengembalian dana|cashback|incoming/i;
    const out = /pembayaran|membayar|\bbayar\b|transfer ke|kirim(?:an)? (?:uang )?ke|\bdebit\b|\bdb\b|keluar|pembelian|\bbeli\b|tarik tunai|penarikan|top ?up|isi saldo|berhasil dibayar|payment/i;
    const a = inn.test(t), b = out.test(t);
    if (a && !b) return 'in';
    if (a && b) return /(dana|uang|transfer|kiriman|qris) masuk|menerima|transfer dari|kiriman dari|pembayaran (?:qris )?(?:diterima|masuk)/i.test(t) ? 'in' : 'out';
    return 'out';
  },
  clean(x) { return (x || '').replace(/\bqris\b/ig, '').replace(/\s{2,}/g, ' ').replace(/^[\s:,-]+|[\s:,-]+$/g, '').slice(0, 40); },
  who(t, type) {
    const stop = `(?=\\s+(?:sebesar|senilai|rp\\.?|idr|berhasil|telah|sudah|pada|tgl|tanggal|pukul|jam|menggunakan|pakai|memakai|lewat|dengan|via|dari|ke|melalui|sejumlah|sukses|tanggal)\\b|\\s*[,;\\n(]|\\.(?:\\s|$)|$)`;
    const pats = type === 'in'
      ? [/(?:pengirim|dari)\s*:?\s+([^\n,;(]+?)STOP/i, /(?:merchant|toko)\s*:\s*([^\n,;]+)/i]
      : [/(?:merchant|nama merchant|toko|penerima|tujuan)\s*:\s*([^\n,;]+)/i, /(?:pembayaran|bayar|membayar|transaksi|pembelian|belanja|transfer|kirim(?:an)?)\s+(?:qris\s+|uang\s+)?(?:di|ke|kepada|pada|untuk)\s+([^\n,;(]+?)STOP/i, /\b(?:di|ke|kepada)\s+([^\n,;(]+?)STOP/i];
    for (const p of pats) {
      const m = t.match(new RegExp(p.source.replace('STOP', stop), p.flags));
      if (m) { const c = NP.clean(m[1]); if (c && !/^(rp|idr|\d)/i.test(c) && !NP.SRC.some(([n]) => n.toLowerCase() === c.toLowerCase())) return c; }
    }
    return '';
  },
  when(t) {
    let dt = null, m;
    if ((m = t.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/))) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; if (+m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) dt = new Date(y, +m[2] - 1, +m[1], 12); }
    else if ((m = t.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|mei|may|jun|jul|agu|agt|aug|sep|okt|oct|nov|des|dec)[a-z]*\.?\s+(\d{4})\b/i))) dt = new Date(+m[3], NP.MON[m[2].toLowerCase()], +m[1], 12);
    if (!dt || isNaN(dt) || dt > Date.now() + 864e5) dt = new Date();
    if ((m = t.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?::[0-5]\d)?\s*(?:wib|wita|wit)\b/i) || t.match(/\b(?:pukul|jam)\s*([01]?\d|2[0-3])[:.]([0-5]\d)\b/i) || t.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/))) dt.setHours(+m[1], +m[2], 0, 0);
    return +dt;
