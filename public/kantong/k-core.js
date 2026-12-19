/* Kantong oleh Usahain: catatan keuangan pribadi. Semua data tersimpan di perangkat ini saja.
   Bagian inti: data, format angka dan tanggal, rute, lembar dialog, kunci PIN, aktivasi. */
(function () {
'use strict';
const K = window.K = {};
const D = document;
K.$ = (s, r = D) => r.querySelector(s);
K.$$ = (s, r = D) => [...r.querySelectorAll(s)];
K.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
K.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
K.DAY = 864e5;
K.APP = { id: 'kantong', name: 'Kantong', version: '1.0', trial: 60 };

/* ---------- angka ---------- */
K.nf = n => Math.round(+n || 0).toLocaleString('id-ID');
K.rp = (n, o = {}) => {
  if (K.d && K.d.hide && !o.show) return 'Rp\u00a0•••••';
  const v = Math.round(+n || 0);
  return (v < 0 ? '−' : o.sign && v > 0 ? '+' : '') + 'Rp\u00a0' + K.nf(Math.abs(v));
};
K.pct = (n, dg = 0) => (isFinite(n) ? n : 0).toLocaleString('id-ID', { maximumFractionDigits: dg }) + '%';
/* "25rb", "1,5jt", "12.500", "12000+5000", "3x15rb" */
K.num = s => {
  let t = String(s == null ? '' : s).toLowerCase().replace(/rp|\s/g, '').replace(/[×x]/g, '*').replace(/÷/g, '/');
  if (!t) return 0;
  const toks = t.match(/[+\-*/]|[\d.,]+(?:ribu|rb|k|juta|jt)?/g);
  if (!toks || toks.join('') !== t || /^[*/]|[+\-*/]$/.test(t)) return NaN;
  const val = x => {
    const m = x.match(/^([\d.,]+)(ribu|rb|k|juta|jt)?$/); if (!m) return NaN;
    let n = m[1]; const mul = m[2] ? (/^(juta|jt)$/.test(m[2]) ? 1e6 : 1e3) : 1;
    if (mul > 1) n = n.replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(n)) n = n.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(,\d{3})+$/.test(n)) n = n.replace(/,/g, '');
    else n = n.replace(',', '.');
    return parseFloat(n) * mul;
  };
  const expr = toks.map(x => /^[+\-*/]$/.test(x) ? x : String(val(x))).join('');
  if (/NaN/.test(expr)) return NaN;
  try { const r = Function('"use strict";return (' + expr + ')')(); return isFinite(r) ? Math.round(r * 100) / 100 : NaN; } catch (e) { return NaN; }
};

/* ---------- tanggal ---------- */
K.day = t => { const x = new Date(t); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
K.dfmt = (t, o) => new Date(t).toLocaleDateString('id-ID', o || { day: 'numeric', month: 'short' });
K.dlong = t => new Date(t).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
K.time = t => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
K.local = t => { const x = new Date(t); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
K.sod = t => { const x = new Date(t); x.setHours(0, 0, 0, 0); return +x; };
K.addMonths = (t, n) => { const x = new Date(t), dd = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(dd, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return +x; };
/* periode: dari hari gajian sampai sehari sebelum gajian berikutnya. [awal, akhir) */
K.pstart = (y, m) => { const pd = (K.d && K.d.payday) || 1, last = new Date(y, m + 1, 0).getDate(); return new Date(y, m, Math.min(pd, last)); };
K.period = (off = 0, now = Date.now()) => {
  const n = new Date(now); let s = K.pstart(n.getFullYear(), n.getMonth());
  if (+s > now) s = K.pstart(n.getFullYear(), n.getMonth() - 1);
  const a = K.pstart(s.getFullYear(), s.getMonth() + off), b = K.pstart(a.getFullYear(), a.getMonth() + 1);
  return [+a, +b];
};
K.plabel = ([s, e]) => (K.d.payday || 1) === 1 ? new Date(s).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : K.dfmt(s) + ' sampai ' + K.dfmt(e - K.DAY, { day: 'numeric', month: 'short', year: 'numeric' });

/* ---------- ikon garis ---------- */
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
K.I = {
  beranda: P('<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>'),
  transaksi: P('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  anggaran: P('<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>'),
  laporan: P('<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>'),
  lainnya: P('<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  eye: P('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>'),
  eyeoff: P('<path d="M3 3l18 18"/><path d="M10.6 6.1A11 11 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.8M6.2 7.6A17 17 0 0 0 2 12s3.5 6 10 6a10 10 0 0 0 4.2-.9"/>'),
  left: P('<path d="M15 6l-6 6 6 6"/>'), right: P('<path d="M9 6l6 6-6 6"/>'),
  close: P('<path d="M6 6l12 12M18 6 6 18"/>'),
  search: P('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>'),
  paste: P('<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>'),
  cal: P('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  daftar: P('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  kunci: P('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  unduh: P('<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>'),
  // kategori
  makan: P('<path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.2 1-3.5 3.5-3.5 7v3H17"/>'),
  dapur: P('<path d="M3 4h2l2.2 11h11l2-8H6.4"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>'),
  transport: P('<path d="M5 16v-5l2-5h10l2 5v5M3.5 16h17M7 16v2.5M17 16v2.5M5 11h14"/>'),
  rumah: P('<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5h4v5"/>'),
  pulsa: P('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.5h2"/>'),
  kartu: P('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 14.5h4"/>'),
  sehat: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'),
  buku: P('<path d="M4 5.5C6.5 4.5 9 4.5 12 6c3-1.5 5.5-1.5 8-.5V19c-2.5-1-5-1-8 .5-3-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>'),
  tas: P('<path d="M5 8h14l-1 12H6z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>'),
  tiket: P('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10"/>'),
  ulang: P('<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M20 4v4.5h-4.5M4 20v-4.5h4.5"/>'),
  hadiah: P('<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11M12 9C10.5 5 6.5 5 6.5 7.3S12 9 12 9s5.5 0 5.5-1.7S13.5 5 12 9z"/>'),
  target: P('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>'),
  titik: P('<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>'),
  gaji: P('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5v5M17.5 9.5v5"/>'),
  toko: P('<path d="M4 9l1.2-5h13.6L20 9M4 9h16v11H4zM4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M10 20v-5h4v5"/>'),
  bintang: P('<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>'),
  persen: P('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.2"/><circle cx="17" cy="17" r="2.2"/>'),
  tukar: P('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
  hewan: P('<circle cx="7" cy="9" r="1.6"/><circle cx="12" cy="6.5" r="1.6"/><circle cx="17" cy="9" r="1.6"/><path d="M8 17c0-3 2-5.5 4-5.5s4 2.5 4 5.5c0 2-2 2.5-4 2-2 .5-4 0-4-2z"/>'),
  anak: P('<circle cx="12" cy="6.5" r="2.5"/><path d="M7 21v-6.5a5 5 0 0 1 10 0V21M10 21v-4h4v4"/>'),
  // dompet
  tunai: P('<rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.5"/>'),
  bank: P('<path d="M3 9.5 12 4l9 5.5H3zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>'),
  ewallet: P('<rect x="6.5" y="3" width="11" height="18" rx="2"/><path d="M10 7h4M12 17.5h0"/>'),
  kredit: P('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 14.5h4"/>'),
};
K.ICONS = ['makan', 'dapur', 'transport', 'rumah', 'pulsa', 'kartu', 'sehat', 'buku', 'tas', 'tiket', 'ulang', 'hadiah', 'target', 'gaji', 'toko', 'bintang', 'persen', 'hewan', 'anak', 'titik'];

/* ---------- data ---------- */
K.CATS = [
  ['makan', 'Makan dan minum', 'out', 'butuh', 'makan'], ['dapur', 'Belanja dapur', 'out', 'butuh', 'dapur'], ['transport', 'Transportasi', 'out', 'butuh', 'transport'],
  ['tagihan', 'Kos, rumah dan tagihan', 'out', 'butuh', 'rumah'], ['pulsa', 'Pulsa dan internet', 'out', 'butuh', 'pulsa'], ['cicilan', 'Cicilan', 'out', 'butuh', 'kartu'],
  ['sehat', 'Kesehatan', 'out', 'butuh', 'sehat'], ['didik', 'Pendidikan', 'out', 'butuh', 'buku'], ['belanja', 'Belanja', 'out', 'mau', 'tas'],
  ['hibur', 'Hiburan dan nongkrong', 'out', 'mau', 'tiket'], ['langganan', 'Langganan', 'out', 'mau', 'ulang'], ['hadiah', 'Hadiah dan sedekah', 'out', 'mau', 'hadiah'],
  ['tab', 'Tabungan dan investasi', 'out', 'tabung', 'target'], ['lain', 'Lainnya', 'out', 'mau', 'titik'],
  ['gaji', 'Gaji', 'in', '', 'gaji'], ['usaha', 'Usaha dan sampingan', 'in', '', 'toko'], ['bonus', 'Bonus dan THR', 'in', '', 'bintang'],
  ['terima', 'Hadiah diterima', 'in', '', 'hadiah'], ['bunga', 'Bunga dan imbal hasil', 'in', '', 'persen'], ['lainmasuk', 'Lainnya', 'in', '', 'titik'],
  ['up', 'Utang piutang', 'any', '', 'tukar'],
];
K.GRP = { butuh: 'Kebutuhan', mau: 'Keinginan', tabung: 'Tabungan' };
K.KIND = { tunai: 'Tunai', bank: 'Rekening bank', ewallet: 'E-wallet', kredit: 'Kartu kredit atau paylater' };
K.fresh = () => ({
  v: 1, name: '', act: '', payday: 1, pin: '', theme: 'dark', hide: false, made: Date.now(),
  acc: [{ id: 'tunai', name: 'Tunai', kind: 'tunai', open: 0 }],
  cat: K.CATS.map(([id, name, kind, grp, ic]) => ({ id, name, kind, grp, ic })),
  tx: [], bud: {}, goals: [], bills: [], debts: [], nseen: [],
  h: { water: {}, wgoal: 8, sleep: {}, sgoal: 7.5, bed: {}, wake: {}, habits: [], streaks: [], journal: {}, todos: [], weight: {},
    move: {}, mgoal: 3, stepgoal: 7500, checks: {}, supp: [], suppDays: {}, gym: [] },
});
const KEY = 'usahain-kantong:v1';
let mem = null;
K.load = () => {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = mem; }
  K.d = Object.assign(K.fresh(), o || {});
  K.d.h = Object.assign(K.fresh().h, K.d.h || {});
};
K.save = () => { try { localStorage.setItem(KEY, JSON.stringify(K.d)); } catch (e) { mem = JSON.parse(JSON.stringify(K.d)); } };
K.wipe = () => { try { localStorage.removeItem(KEY); } catch (e) { mem = null; } K.d = K.fresh(); };

K.cat = id => K.d.cat.find(c => c.id === id) || { id, name: 'Tanpa kategori', ic: 'titik', kind: 'out' };
K.acc = id => K.d.acc.find(a => a.id === id) || { id, name: 'Dompet terhapus', kind: 'tunai' };
K.cats = kind => K.d.cat.filter(c => c.kind === kind && !c.off);
K.bal = id => {
  const a = K.d.acc.find(x => x.id === id); let b = a ? +a.open || 0 : 0;
  for (const t of K.d.tx) {
    if (t.type === 'in' && t.acc === id) b += t.amt;
    else if (t.type === 'out' && t.acc === id) b -= t.amt;
    else if (t.type === 'move') { if (t.acc === id) b -= t.amt + (t.fee || 0); if (t.to === id) b += t.amt; }
  }
  return b;
};
K.total = () => K.d.acc.filter(a => !a.off).reduce((s, a) => s + K.bal(a.id), 0);
/* pengeluaran tidak menghitung utang piutang dan tabungan; pemasukan tidak menghitung utang piutang */
K.inP = ([s, e], f) => K.d.tx.filter(t => t.t >= s && t.t < e && (!f || f(t)));
K.spend = (p, cat) => K.inP(p, t => t.type === 'out' && t.cat !== 'up' && t.cat !== 'tab' && (!cat || t.cat === cat)).reduce((a, t) => a + t.amt, 0);
K.saved = p => K.inP(p, t => t.type === 'out' && t.cat === 'tab').reduce((a, t) => a + t.amt, 0);
K.income = p => K.inP(p, t => t.type === 'in' && t.cat !== 'up' && t.cat !== 'tab').reduce((a, t) => a + t.amt, 0);
K.fees = p => K.inP(p, t => t.type === 'move' && t.fee).reduce((a, t) => a + t.fee, 0);
K.debtLeft = x => Math.max(0, x.amt - (x.pay || []).reduce((a, p) => a + p.amt, 0));
/* kekayaan bersih: saldo dompet ditambah piutang, dikurangi utang yang belum lunas */
K.netWorth = () => K.total() + K.d.debts.filter(x => x.dir === 'piutang').reduce((a, x) => a + K.debtLeft(x), 0) - K.d.debts.filter(x => x.dir === 'utang').reduce((a, x) => a + K.debtLeft(x), 0);

/* tagihan rutin: tagihan otomatis dicatat saat jatuh tempo */
K.nextDue = b => b.every === 'minggu' ? b.next + 7 * K.DAY : K.addMonths(b.next, b.every === 'tahun' ? 12 : 1);
K.runBills = () => {
  let n = 0; const now = Date.now();
  for (const b of K.d.bills) {
    let guard = 0;
    while (b.auto && b.next <= now && guard++ < 60) { K.d.tx.push({ id: K.uid(), t: b.next + 9 * 36e5, type: 'out', amt: b.amt, cat: b.cat, acc: b.acc, note: b.name, bill: b.id }); b.next = K.nextDue(b); n++; }
  }
  if (n) K.save();
  return n;
};

/* ---------- aktivasi (versi coba dibatasi jumlah transaksi) ---------- */
function h53(str, seed = 0) { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return 4294967296 * (2097151 & h2) + (h1 >>> 0); }
const normName = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
K.codeFor = name => { const n = h53('RL7x' + K.APP.id + '|' + normName(name), 77).toString(36).toUpperCase().padStart(10, '0').slice(-8); return n.slice(0, 4) + '-' + n.slice(4); };
K.pinHash = p => h53('kantong-pin|' + p, 11).toString(36);
K.full = () => !K.d.act && K.d.tx.filter(t => !t.sample).length >= K.APP.trial;

/* ---------- rute: #/tampilan?param ---------- */
K.route = () => { const h = location.hash.replace(/^#\/?/, ''), [path, qs] = h.split('?'); return { path: path || 'beranda', q: new URLSearchParams(qs || '') }; };
K.go = (path, params) => {
  const q = new URLSearchParams(); Object.entries(params || {}).forEach(([k, v]) => { if (v !== '' && v != null && v !== false) q.set(k, v); });
  const h = '#/' + path + (q.toString() ? '?' + q : '');
  if (location.hash === h) K.render(); else location.hash = h;
};
K.setQ = patch => { const r = K.route(); const o = Object.fromEntries(r.q); Object.assign(o, patch); history.replaceState(null, '', '#/' + r.path + (new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString() ? '?' + new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)) : '')); K.render(); };

K.V = {}; K.A = {};
K.TABS = [['beranda', 'Hari ini'], ['transaksi', 'Transaksi'], ['anggaran', 'Anggaran'], ['sehat', 'Sehat'], ['jurnal', 'Jurnal'], ['lainnya', 'Lainnya']];

K.applyTheme = () => {
  const t = K.d.theme, dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  D.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = K.$('meta[name=theme-color]'); if (m) m.content = dark ? '#1a1320' : '#fafaf5';
};

K.render = () => {
  K.applyTheme();
  const main = K.$('#main'), shell = K.$('#shell');
  if (!K.d.name) { shell.dataset.mode = 'setup'; main.innerHTML = K.setupView(); return; }
  if (K.d.pin && !K.open) { shell.dataset.mode = 'lock'; main.innerHTML = K.lockView(); setTimeout(() => { const i = K.$('#f-pin'); if (i) i.focus(); }); return; }
  shell.dataset.mode = 'app';
  const r = K.route(), top = r.path.split('/')[0], fn = K.V[r.path] || K.V[top] || K.V.beranda;
  K.$$('.nav a').forEach(a => a.removeAttribute('aria-current'));
  const navTab = ({ laporan: 'anggaran' })[top] || (K.V[top] ? top : 'beranda');
  K.$$('.nav a').forEach(a => { if (a.dataset.tab === navTab) a.setAttribute('aria-current', 'page'); });
  const eye = K.$('#eye'); if (eye) { eye.innerHTML = K.d.hide ? K.I.eyeoff : K.I.eye; eye.setAttribute('aria-pressed', K.d.hide ? 'true' : 'false'); eye.setAttribute('aria-label', K.d.hide ? 'Tampilkan angka' : 'Sembunyikan angka'); }
  let html;
  try { html = fn(r.q, r.path); } catch (e) { console.error(e); html = `<section class="state"><h1>Halaman ini tidak bisa dibuka</h1><p>Ada yang salah saat menyusun tampilan. Datamu tetap aman di perangkat ini.</p><a class="btn" href="#/beranda">Kembali ke beranda</a></section>`; }
  main.innerHTML = html + (K.full() ? `<p class="trial-note">Versi coba sudah penuh (${K.APP.trial} transaksi). <button type="button" class="link" data-act="activate">Masukkan kode aktivasi</button> untuk mencatat lagi.</p>` : '');
  D.title = (K.titleOf(r.path) ? K.titleOf(r.path) + ' · ' : '') + 'Kantong';
  if (K.after) { const f = K.after; K.after = null; f(); }
};
K.titleOf = p => ({ beranda: '', sehat: 'Sehat', transaksi: 'Transaksi', anggaran: 'Anggaran', laporan: 'Laporan', lainnya: 'Lainnya', 'lainnya/target': 'Target tabungan', 'lainnya/tagihan': 'Tagihan rutin', 'lainnya/utang': 'Utang piutang', 'lainnya/bunga': 'Hitung bunga', 'lainnya/dompet': 'Dompet', 'lainnya/kategori': 'Kategori', 'lainnya/atur': 'Pengaturan' }[p] || '');

/* ---------- lembar dialog ---------- */
let lastFocus = null;
K.sheet = (title, body, foot, o = {}) => {
  K.close(true);
  lastFocus = D.activeElement;
  const L = K.$('#layer');
  L.innerHTML = `<div class="scrim" data-act="close"></div><div class="sheet${o.wide ? ' sheet--wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="sh-t" data-name="${o.name || ''}">
    <header class="sheet__head"><h2 id="sh-t">${K.esc(title)}</h2><button type="button" class="icon-btn" data-act="close" aria-label="Tutup">${K.I.close}</button></header>
    <div class="sheet__body">${body}</div>${foot ? `<footer class="sheet__foot">${foot}</footer>` : ''}</div>`;
  L.hidden = false; D.body.classList.add('locked');
  setTimeout(() => { const f = (o.focus && K.$(o.focus, L)) || K.$('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea', L) || K.$('.sheet__head button', L); if (f) f.focus(); });
};
K.close = quiet => { const L = K.$('#layer'); if (!L || L.hidden) return; L.innerHTML = ''; L.hidden = true; D.body.classList.remove('locked'); if (!quiet && lastFocus && lastFocus.focus) lastFocus.focus(); };
K.confirm = (title, text, label, fn, danger) => { K.sheet(title, `<p>${K.esc(text)}</p>`, `<button type="button" class="btn" data-act="close">Batal</button><button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-act="confirm-ok">${K.esc(label)}</button>`, { name: 'confirm' }); K._ok = fn; };
K.A.close = () => K.close();
K.A['confirm-ok'] = () => { const f = K._ok; K._ok = null; K.close(); if (f) f(); };

K.toast = (msg, undo) => {
  const t = D.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = `<span>${K.esc(msg)}</span>${undo ? '<button type="button" class="link">Urungkan</button>' : ''}`;
  if (undo) t.querySelector('button').onclick = () => { undo(); t.remove(); };
  K.$('#toasts').append(t); setTimeout(() => t.remove(), undo ? 6000 : 3200);
};
K.invalid = (id, msg) => { const el = K.$('#f-' + id); if (!el) return K.toast(msg); el.setAttribute('aria-invalid', 'true'); const h = K.$('#h-' + id); if (h) { h.textContent = msg; h.classList.add('err'); } el.focus(); return false; };

/* ---------- bidang formulir ---------- */
K.field = (id, label, value = '', o = {}) => {
  const v = K.esc(value), help = `<small id="h-${id}" class="help">${K.esc(o.help || '')}</small>`;
  const a = `id="f-${id}" name="${id}" ${o.req ? 'required' : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.ph ? `placeholder="${K.esc(o.ph)}"` : ''} autocomplete="${o.ac || 'off'}" aria-describedby="h-${id}"`;
  let ctl;
  if (o.type === 'select') ctl = `<select class="in" ${a}>${o.opts.map(x => { const [val, lab] = Array.isArray(x) ? x : [x, x]; return `<option value="${K.esc(val)}" ${String(val) === String(value) ? 'selected' : ''}>${K.esc(lab)}</option>`; }).join('')}</select>`;
  else if (o.type === 'area') ctl = `<textarea class="in" rows="${o.rows || 4}" ${a}>${v}</textarea>`;
  else ctl = `<input class="in${o.money ? ' in--money' : ''}" type="${o.type || 'text'}" value="${v}" ${a}${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''}>`;
  if (o.money) ctl = `<span class="money-in"><span class="money-in__rp" aria-hidden="true">Rp</span>${ctl}</span>`;
  return `<label class="field${o.cls ? ' ' + o.cls : ''}" for="f-${id}"><span>${K.esc(label)}</span>${ctl}${help}</label>`;
};
K.form = el => { const o = {}; new FormData(el).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; };
K.money = s => { const n = K.num(s); return isFinite(n) ? n : NaN; };

K.HUE = { makan: 1, dapur: 0, transport: 2, rumah: 3, pulsa: 5, kartu: 7, sehat: 4, buku: 6, tas: 3, tiket: 4, ulang: 5, hadiah: 6, target: 0, titik: 7, gaji: 0, toko: 2, bintang: 6, persen: 5, hewan: 1, anak: 3, tukar: 7, tunai: 0, bank: 2, ewallet: 3, kredit: 4 };
K.catIco = (c, cls = '') => `<span class="ico ico--c${K.HUE[c.ic] != null ? K.HUE[c.ic] : 7}${cls ? ' ' + cls : ''}" aria-hidden="true">${K.I[c.ic] || K.I.titik}</span>`;
K.empty = (title, text, btn) => `<div class="state"><h2>${K.esc(title)}</h2><p>${K.esc(text)}</p>${btn || ''}</div>`;
K.pnav = (label, off, act = 'per') => `<div class="pnav"><button type="button" class="icon-btn" data-act="${act}" data-d="-1" aria-label="Periode sebelumnya">${K.I.left}</button><span class="pnav__l">${K.esc(label)}</span><button type="button" class="icon-btn" data-act="${act}" data-d="1" aria-label="Periode berikutnya" ${off >= 0 ? 'disabled' : ''}>${K.I.right}</button></div>`;
K.A.per = el => { const r = K.route(); const p = Math.min(0, (+r.q.get('p') || 0) + +el.dataset.d); K.setQ({ p: p || '' }); };

/* ---------- kenalan pertama ---------- */
K.setupView = () => `<section class="setup">
  <div class="setup__mark" aria-hidden="true">${K.I.tunai}</div>
  <h1>Kantong</h1>
  <p class="lead">Catat uang masuk dan keluar, atur anggaran sampai gajian, kejar target tabungan dan ingat tagihan. Semua tersimpan di perangkat ini saja, tanpa akun dan tanpa internet.</p>
  <form id="setup" class="stack" novalidate>
    ${K.field('name', 'Nama kamu', '', { req: true, ac: 'given-name', help: 'Dipakai untuk kode aktivasi. Tidak dikirim ke mana pun.' })}
    ${K.field('payday', 'Tanggal gajian', '1', { type: 'select', opts: Array.from({ length: 28 }, (_, i) => [i + 1, 'Tanggal ' + (i + 1)]).concat([[31, 'Akhir bulan']]), help: 'Periode anggaran dihitung dari tanggal ini. Pilih tanggal 1 kalau ikut bulan kalender.' })}
    ${K.field('cash', 'Uang tunai di dompet sekarang', '', { mode: 'numeric', money: true, ph: '0', help: 'Rekening bank dan e-wallet bisa ditambah nanti.' })}
    <label class="check"><input type="checkbox" name="sample" id="f-sample"> Isi dengan data contoh untuk mencoba dulu</label>
    <button type="submit" class="btn btn--primary btn--block">Mulai pakai</button>
  </form></section>`;
K.setupSave = f => {
  if (!f.name) return K.invalid('name', 'Isi namamu dulu.');
  const cash = K.money(f.cash || '0'); if (!isFinite(cash) || cash < 0) return K.invalid('cash', 'Tulis angka saja, misalnya 150000 atau 150rb.');
  K.d.name = f.name; K.d.payday = +f.payday || 1; K.d.acc[0].open = cash;
  if (f.sample && K.sample) K.sample();
  K.runBills(); K.save(); location.hash = '#/beranda'; K.render(); K.toast(f.sample ? 'Data contoh terisi. Hapus kapan saja di Pengaturan.' : 'Siap dipakai.');
};

/* ---------- kunci PIN ---------- */
K.lockView = () => `<section class="setup lock"><div class="setup__mark" aria-hidden="true">${K.I.kunci}</div><h1>Kantong terkunci</h1><p class="lead">Masukkan PIN untuk membuka.</p>
  <form id="lockf" class="stack" novalidate>${K.field('pin', 'PIN', '', { type: 'password', mode: 'numeric', ac: 'current-password' })}<button type="submit" class="btn btn--primary btn--block">Buka</button></form>
  <p class="small muted">Lupa PIN? Datanya tidak bisa dibuka tanpa PIN. Kamu bisa menghapus semua data di perangkat ini dan mulai lagi. <button type="button" class="link" data-act="lock-reset">Hapus dan mulai lagi</button></p></section>`;
K.A['lock-reset'] = () => K.confirm('Hapus semua data?', 'Semua catatan di perangkat ini hilang dan tidak bisa dikembalikan, kecuali kamu punya file cadangan.', 'Hapus semua', () => { K.wipe(); K.save(); K.render(); }, true);

/* ---------- aktivasi ---------- */
K.A.activate = () => K.sheet('Aktivasi Kantong', `<div class="stack"><p>Masukkan kode aktivasi yang kamu terima dari penjual setelah membeli.</p><p class="small muted">Kode dibuat untuk nama <strong>${K.esc(K.d.name)}</strong>. Kalau beda dengan nama saat membeli, ganti dulu di Pengaturan.</p>${K.field('code', 'Kode aktivasi', '', { ph: 'XXXX-XXXX' })}</div>`, `<button type="button" class="btn" data-act="close">Nanti</button><button type="button" class="btn btn--primary" data-act="act-save">Aktifkan</button>`, { name: 'act' });
K.A['act-save'] = () => {
  const v = K.$('#f-code').value.trim().toUpperCase().replace(/\s/g, ''), v2 = v.includes('-') ? v : v.slice(0, 4) + '-' + v.slice(4);
  if (v2 !== K.codeFor(K.d.name)) return K.invalid('code', 'Kode tidak cocok dengan nama ini.');
  K.d.act = v2; K.save(); K.close(); K.render(); K.toast('Aktif. Terima kasih sudah membeli Kantong.');
};

/* ---------- mulai ---------- */
K.A.eye = () => { K.d.hide = !K.d.hide; K.save(); K.render(); };
K.boot = () => {
  K.load(); K.runBills();
  D.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const f = K.A[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); }
  });
  D.addEventListener('submit', e => {
    e.preventDefault();
    const id = e.target.id, f = K.form(e.target);
    if (id === 'setup') return K.setupSave(f);
    if (id === 'lockf') { if (K.pinHash(f.pin || '') === K.d.pin) { K.open = true; K.render(); } else K.invalid('pin', 'PIN salah. Coba lagi.'); return; }
    const h = K.A['submit:' + id]; if (h) h(f, e.target);
  });
  D.addEventListener('input', e => { const el = e.target; if (el.getAttribute && el.getAttribute('aria-invalid')) { el.removeAttribute('aria-invalid'); const h = K.$('#h-' + el.name); if (h) { h.classList.remove('err'); h.textContent = ''; } } if (K.onInput) K.onInput(e); });
  D.addEventListener('change', e => { if (K.onChange) K.onChange(e); });
  D.addEventListener('keydown', e => { if (e.key === 'Escape' && !K.$('#layer').hidden) K.close(); });
  window.addEventListener('hashchange', () => { K.close(true); K.render(); window.scrollTo(0, 0); const m = K.$('#main'); if (m && D.activeElement === D.body) m.focus({ preventScroll: true }); });
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', K.applyTheme);
  K.render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
};
})();
