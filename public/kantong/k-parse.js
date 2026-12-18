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
  },
  CAT: {
    out: [['makan', /makan|minum|kopi|coffee|caf[eé]|kafe|resto|warung|bakso|\bmie?\b|ayam|sate|nasi|martabak|kfc|mcd|starbucks|janji jiwa|kenangan|chatime|mixue|gofood|grabfood|shopeefood|bakery|roti|pizza|burger|kuliner|seafood|geprek|padang|soto|es teh|boba/i],
      ['transport', /gojek|goride|gocar|\bgrab\b(?!food)|maxim|indrive|bensin|pertamina|spbu|\bshell\b|parkir|\btol\b|e-?toll|\bkai\b|\bkrl\b|tiket kereta|transjakarta|\bmrt\b/i],
      ['pulsa', /pulsa|paket data|kuota|telkomsel|indosat|\bim3\b|\bxl\b|axis|smartfren|by\.u|indihome|biznet|first media|wifi|internet/i],
      ['tagihan', /\bpln\b|listrik|token|pdam|air bersih|bpjs|iuran|sewa|kontrakan|\bkost?\b/i],
      ['dapur', /indomaret|alfamart|alfamidi|superindo|hypermart|transmart|lotte|giant|grosir|pasar|sayur|astro|segari|happyfresh|sembako/i],
      ['langganan', /netflix|spotify|youtube premium|disney|vidio|\bviu\b|prime video|icloud|google one|apple\.com|canva|chatgpt|openai/i],
      ['sehat', /apotek|apotik|kimia farma|\bk24\b|guardian|klinik|rumah sakit|\brs\b|dokter|halodoc|alodokter/i],
      ['didik', /sekolah|kampus|\bukt\b|\bspp\b|kursus|\bles\b|gramedia|buku/i],
      ['hibur', /bioskop|\bcgv\b|\bxxi\b|cinepolis|steam|playstation|karaoke|top ?up (?:game|diamond)/i],
      ['cicilan', /cicilan|angsuran|kredivo|akulaku|paylater|home credit|adira|\bfif\b|kartu kredit/i],
      ['hadiah', /donasi|zakat|infaq|infak|sedekah|kitabisa|kado/i],
      ['belanja', /shopee(?!food|pay)|tokopedia|lazada|blibli|tiktok shop|zalora|uniqlo|erafone|ibox/i]],
    in: [['gaji', /\bgaji\b|payroll|salary/i], ['bonus', /bonus|\bthr\b|insentif/i], ['bunga', /\bbunga\b|interest|imbal hasil|dividen/i], ['usaha', /penjualan|qris (?:masuk|diterima)|pesanan|orderan/i]],
  },
  cat(t, type, who) {
    const list = K.cats(type).map(c => c.id), hay = (who || '') + ' ' + t;
    for (const [c, re] of NP.CAT[type]) if (list.includes(c) && re.test(type === 'in' ? t : hay)) return c;
    return type === 'in' ? (list.includes('lainmasuk') ? 'lainmasuk' : list[0]) : (list.includes('lain') ? 'lain' : list[0]);
  },
  accFor(src) {
    if (!src) return '';
    const s = src.toLowerCase(), a = K.d.acc.find(x => !x.off && (x.name.toLowerCase().includes(s) || s.includes(x.name.toLowerCase())));
    return a ? a.id : '';
  },
  one(raw) {
    const t = raw.replace(/\u00a0/g, ' ').trim(), amt = NP.amount(t);
    if (!amt) return null;
    const type = NP.dir(t), who = NP.who(t, type), src = (NP.SRC.find(([, re]) => re.test(t)) || [''])[0], qris = /\bqris\b/i.test(t);
    const h = NP.hash(t), dup = (K.d.nseen || []).includes(h);
    return { raw: t, type, amt, who, src, cat: NP.cat(t, type, who), acc: NP.accFor(src), note: who || (qris ? 'Pembayaran QRIS' : ''), t: NP.when(t), h, dup, pick: !dup };
  },
  parse(text) {
    const chunks = [];
    String(text || '').split(/\n\s*\n/).forEach(c => {
      const lines = c.split('\n').map(x => x.trim()).filter(Boolean);
      const withAmt = lines.filter(l => NP.amount(l));
      if (lines.length > 1 && withAmt.length > 1 && withAmt.length === lines.length) lines.forEach(l => chunks.push(l));
      else if (c.trim()) chunks.push(c);
    });
    return chunks.map(c => NP.one(c)).filter(Boolean);
  },
  open(text) {
    if (K.full()) return K.A.activate();
    K.sheet('Catat dari notifikasi', `<div class="stack">
      <p class="small muted">Salin teks notifikasi atau bukti bayar dari aplikasi bank atau e-wallet, lalu tempel di sini. Bisa beberapa sekaligus, pisahkan dengan baris kosong. Teksnya dibaca di perangkat ini saja.</p>
      <div><button type="button" class="btn btn--s" data-act="np-clip">${K.I.paste}Tempel yang disalin</button></div>
      ${K.field('ntext', 'Teks notifikasi', text || '', { type: 'area', ph: 'Contoh: Pembayaran QRIS Rp35.000 di Sate Pak Kumis berhasil. BCA 15/12/2026 20:52' })}
      ${K.field('nacc', 'Kalau dompetnya tidak terbaca, catat di', (K.d.acc.find(a => !a.off) || {}).id, { type: 'select', opts: K.d.acc.filter(a => !a.off).map(a => [a.id, a.name]) })}
      <div id="np-list" aria-live="polite"></div></div>`,
    `<button type="button" class="btn" data-act="close">Batal</button><button type="button" class="btn btn--primary" data-act="np-save" id="np-save" disabled>Simpan</button>`, { name: 'np', focus: '#f-ntext', wide: true });
    NP.preview();
  },
  async clip() {
    const ta = K.$('#f-ntext');
    try {
      const s = await navigator.clipboard.readText();
      if (s && ta) { ta.value = (ta.value.trim() ? ta.value.trim() + '\n\n' : '') + s.trim(); NP.preview(); return; }
    } catch (e) { /* izin ditolak atau tidak didukung */ }
    if (ta) ta.focus();
    K.toast('Tekan lama kotak teks, lalu pilih Tempel.');
  },
  preview() { const ta = K.$('#f-ntext'); NP.items = NP.parse(ta ? ta.value : ''); NP.redraw(); },
  redraw() {
    const box = K.$('#np-list'), btn = K.$('#np-save'), ta = K.$('#f-ntext');
    if (!box || !btn) return;
    if (!NP.items.length) {
      box.innerHTML = ta && ta.value.trim() ? '<p class="small neg">Jumlah uangnya belum terbaca. Pastikan teksnya memuat nominal, misalnya Rp35.000.</p>' : '';
      btn.disabled = true; btn.textContent = 'Simpan'; return;
    }
    const accs = K.d.acc.filter(a => !a.off);
    box.innerHTML = `<p class="small muted">${NP.items.length} catatan terbaca. Periksa kategorinya sebelum disimpan.</p><ul class="np">${NP.items.map((it, i) => `<li class="np__i${it.dup ? ' is-dup' : ''}">
      <label class="check"><input type="checkbox" data-np="${i}" data-k="pick" ${it.pick ? 'checked' : ''}><span><strong class="num${it.type === 'in' ? ' pos' : ''}">${it.type === 'in' ? '+' : '−'}${K.rp(it.amt, { show: true })}</strong> ${esc(it.note || (it.type === 'in' ? 'Uang masuk' : 'Uang keluar'))}</span></label>
      <span class="small muted">${esc(K.dfmt(it.t, { day: 'numeric', month: 'short' }))}, ${esc(K.time(it.t))}${it.src ? ', ' + esc(it.src) : ''}${it.dup ? '. Sepertinya sudah pernah dicatat.' : ''}</span>
      <div class="grid2"><label class="field"><span class="sr">Kategori</span><select class="in in--s" data-np="${i}" data-k="cat">${K.cats(it.type).concat(K.d.cat.filter(c => c.kind === 'any')).map(c => `<option value="${c.id}"${c.id === it.cat ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field"><span class="sr">Dompet</span><select class="in in--s" data-np="${i}" data-k="acc"><option value="">${it.src ? esc(it.src) + ' belum ada, pakai pilihan di atas' : 'Pakai pilihan di atas'}</option>${accs.map(a => `<option value="${a.id}"${a.id === it.acc ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label></div></li>`).join('')}</ul>`;
    NP.sync();
  },
  sync() {
    K.$$('#np-list [data-np]').forEach(el => { const it = NP.items[+el.dataset.np]; if (!it) return; if (el.dataset.k === 'pick') it.pick = el.checked; else it[el.dataset.k] = el.value; });
    const n = NP.items.filter(x => x.pick).length, btn = K.$('#np-save');
    if (!btn) return;
    btn.disabled = !n; btn.textContent = n ? `Simpan ${n} catatan` : 'Pilih yang mau disimpan';
  },
  save() {
    NP.sync();
    const def = (K.$('#f-nacc') || {}).value || (K.d.acc[0] || {}).id, pick = NP.items.filter(x => x.pick);
    if (!pick.length) return;
    if (!K.d.act && K.d.tx.filter(t => !t.sample).length + pick.length > K.APP.trial) { K.close(true); return K.A.activate(); }
    pick.forEach(it => {
      K.d.tx.push({ id: K.uid(), t: it.t, type: it.type, amt: it.amt, cat: it.cat, acc: it.acc || def, to: '', note: it.note, fee: 0, src: 'notif' });
      NP.seen(it.h);
    });
    K.save(); K.close(true); K.render(); K.toast(`${pick.length} catatan tersimpan dari notifikasi.`);
  },
};
K.A['np-open'] = () => NP.open();
K.A['np-clip'] = () => NP.clip();
K.A['np-save'] = () => NP.save();
})();
