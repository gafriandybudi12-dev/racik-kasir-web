/* Kantong: halaman Lainnya. Target tabungan, tagihan rutin, utang piutang, hitung bunga, dompet, kategori, pengaturan, data contoh. */
(function () {
'use strict';
const K = window.K, { esc } = K;
const dk = (t = Date.now()) => K.day(t);
const keyT = k => { const [y, m, d] = String(k).split('-').map(Number); return +new Date(y, m - 1, d); };
const dec = (n, dg = 2) => (+n || 0).toLocaleString('id-ID', { maximumFractionDigits: dg });
const accOpts = (extra) => (extra || []).concat(K.d.acc.filter(a => !a.off).map(a => [a.id, a.name]));
const track = (f, label) => `<div class="track" role="img" aria-label="${esc(label)}"><span class="track__fill" style="transform:scaleX(${Math.max(0, Math.min(1, f)).toFixed(3)})"></span></div>`;
const head = (title, acts = '') => `<div class="page-head"><div><a class="back small" href="#/lainnya">${K.I.left}Lainnya</a><h1>${esc(title)}</h1></div>${acts ? `<div class="page-head__acts">${acts}</div>` : ''}</div>`;
const money = (id, label, v, o = {}) => K.field(id, label, v ? K.nf(v) : '', Object.assign({ mode: 'decimal', money: true, ph: '0' }, o));
const okMoney = (id, v, msg, allowZero) => { const n = K.money(v || ''); if (!isFinite(n) || n < 0 || (!allowZero && n <= 0)) { K.invalid(id, msg || 'Tulis angka saja, misalnya 150000 atau 150rb.'); return null; } return n; };
const done = msg => { K.save(); K.close(); K.render(); if (msg) K.toast(msg); };
const perMonth = b => b.every === 'minggu' ? b.amt * 52 / 12 : b.every === 'tahun' ? b.amt / 12 : b.amt;

/* ===== hub ===== */
K.V.lainnya = () => {
  const d = K.d, gs = d.goals.reduce((s, g) => s + K.gSaved(g), 0), bm = d.bills.reduce((s, b) => s + perMonth(b), 0);
  const ut = d.debts.filter(x => x.dir === 'utang').reduce((s, x) => s + K.debtLeft(x), 0), pi = d.debts.filter(x => x.dir === 'piutang').reduce((s, x) => s + K.debtLeft(x), 0);
  const items = [
    ['laporan', 'laporan', 'Laporan', 'Ringkasan periode, perbandingan dan kekayaan bersih'],
    ['anggaran/rencana', 'saran', 'Rencana keuangan', d.fplan ? 'Tabungan, batas belanja dan dana darurat tiap bulan' : 'Jawab beberapa pertanyaan, aku susun rencananya'],
    ['lainnya/cepat', 'kilat', 'Isi cepat', K.qList ? `${K.qList().length} transaksi siap dicatat sekali ketuk` : 'Transaksi yang sering kamu catat'],
    ['lainnya/target', 'target', 'Target tabungan', d.goals.length ? `${d.goals.length} target, terkumpul ${K.rp(gs)}` : 'Kumpulkan uang untuk satu tujuan'],
    ['lainnya/tagihan', 'ulang', 'Tagihan rutin', d.bills.length ? `${d.bills.length} tagihan, sekitar ${K.rp(bm)} per bulan` : 'Kos, listrik, cicilan, langganan'],
    ['lainnya/utang', 'tukar', 'Utang piutang', ut || pi ? `Utang ${K.rp(ut)}, piutang ${K.rp(pi)}` : 'Catat pinjam dan meminjamkan'],
    ['lainnya/bunga', 'persen', 'Hitung bunga', 'Cicilan, paylater, tabungan, target per bulan'],
    ['lainnya/dompet', 'tunai', 'Dompet', `${d.acc.filter(a => !a.off).length} dompet, saldo ${K.rp(K.total())}`],
    ['lainnya/kategori', 'daftar', 'Kategori', 'Nama, ikon dan kelompok kebutuhan atau keinginan'],
    ['lainnya/atur', 'kunci', 'Pengaturan', 'Nama, tanggal gajian, PIN, cadangan data'],
  ];
  return `<div class="page-head"><h1>Lainnya</h1></div>
  <ul class="rows rows--hub">${items.map(([h, ic, t, s]) => `<li><a class="row row--btn" href="#/${h}"><span class="ico" aria-hidden="true">${K.I[ic]}</span><span class="row__main"><span class="row__t">${esc(t)}</span><span class="row__s">${esc(s)}</span></span><span class="row__go" aria-hidden="true">${K.I.right}</span></a></li>`).join('')}</ul>
  <div class="row-btns"><button type="button" class="btn" data-act="np-open">${K.I.paste}Catat dari notifikasi</button><button type="button" class="btn" data-act="csv" data-p="0">${K.I.unduh}Unduh transaksi periode ini</button></div>`;
};

/* ===== target tabungan ===== */
K.gSaved = g => (g.dep || []).reduce((s, x) => s + x.amt, 0);
K.gNeed = g => {
  const left = Math.max(0, g.amt - K.gSaved(g)); if (!left || !g.due) return null;
  const months = Math.max(1, Math.ceil((g.due - Date.now()) / (30.44 * K.DAY)));
  return { months, per: left / months };
};
K.V['lainnya/target'] = () => {
  const gs = K.d.goals;
  return head('Target tabungan', `<button type="button" class="btn btn--primary" data-act="g-new">${K.I.plus}Target baru</button>`) + (gs.length ? `<ul class="goals">${gs.map(g => {
    const s = K.gSaved(g), f = g.amt ? s / g.amt : 0, nd = K.gNeed(g);
    return `<li class="goal block"><div class="block__head"><h2>${esc(g.name)}</h2><button type="button" class="link" data-act="g-edit" data-id="${g.id}">Ubah</button></div>
      <p><strong class="num">${K.rp(s)}</strong> <span class="muted">dari <span class="num">${K.rp(g.amt)}</span>, ${K.pct(f * 100)}</span></p>
      ${track(f, `${g.name} terkumpul ${K.pct(f * 100)}`)}
      <p class="small muted">${s >= g.amt ? 'Sudah tercapai.' : nd ? `Perlu sekitar <span class="num">${K.rp(nd.per)}</span> per bulan supaya tercapai ${esc(K.dfmt(g.due, { month: 'long', year: 'numeric' }))}.` : `Kurang <span class="num">${K.rp(g.amt - s)}</span>. Isi tanggal target supaya tahu setoran per bulannya.`}</p>
      <div class="row-btns"><button type="button" class="btn btn--s btn--primary" data-act="g-dep" data-id="${g.id}">Setor</button><button type="button" class="btn btn--s" data-act="g-wd" data-id="${g.id}" ${s > 0 ? '' : 'disabled'}>Ambil</button></div></li>`;
  }).join('')}</ul>` : K.empty('Belum ada target', 'Dana darurat, liburan atau barang incaran. Tentukan jumlah dan kapan, Kantong menghitung setoran per bulannya.', `<button type="button" class="btn btn--primary" data-act="g-new">Buat target</button>`));
};
K.A['g-new'] = () => K.gForm();
K.A['g-edit'] = el => K.gForm(el.dataset.id);
K.gForm = (id, pre = {}) => {
  const g = id ? K.d.goals.find(x => x.id === id) : null, v = g || pre;
  K.sheet(g ? 'Ubah target' : 'Target baru', `<form id="gf" class="stack" novalidate data-id="${g ? g.id : ''}">
    ${K.field('gname', 'Nama target', v.name || '', { req: true, ph: 'Dana darurat' })}
    ${money('gamt', 'Jumlah yang dikumpulkan', v.amt)}
    ${K.field('gdue', 'Tercapai pada (boleh dikosongkan)', v.due ? dk(v.due) : '', { type: 'date' })}
  </form>`, `${g ? '<button type="button" class="btn btn--ghost-danger" data-act="g-del">Hapus</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="gf" class="btn btn--primary">Simpan</button>`, { name: 'g' });
};
K.A['submit:gf'] = (f, el) => {
  if (!f.gname) return K.invalid('gname', 'Beri nama targetnya.');
  const amt = okMoney('gamt', f.gamt); if (amt == null) return;
  const due = f.gdue ? keyT(f.gdue) : 0; if (due && due < K.sod(Date.now())) return K.invalid('gdue', 'Pilih tanggal yang belum lewat.');
  const id = el.dataset.id;
  if (id) Object.assign(K.d.goals.find(x => x.id === id), { name: f.gname.slice(0, 60), amt, due });
  else K.d.goals.push({ id: K.uid(), name: f.gname.slice(0, 60), amt, due, dep: [] });
  done('Target tersimpan.');
};
K.A['g-del'] = () => {
  const id = K.$('#gf').dataset.id, i = K.d.goals.findIndex(x => x.id === id); if (i < 0) return;
  const g = K.d.goals[i];
  K.confirm('Hapus target ini?', `${g.name} dan riwayat setorannya dihapus. Transaksi tabungan yang sudah tercatat di dompet tetap ada.`, 'Hapus target', () => { K.d.goals.splice(i, 1); done(); K.toast(`${g.name} dihapus.`, () => { K.d.goals.splice(i, 0, g); K.save(); K.render(); }); }, true);
};
const gMove = (el, out) => {
  const g = K.d.goals.find(x => x.id === el.dataset.id); if (!g) return;
  K.sheet(out ? `Ambil dari ${g.name}` : `Setor ke ${g.name}`, `<form id="gmf" class="stack" novalidate data-id="${g.id}" data-out="${out ? 1 : ''}">
    ${money('gm', 'Jumlah', '', { req: true, help: out ? `Terkumpul ${K.rp(K.gSaved(g), { show: true })}.` : '' })}
    ${K.field('gacc', out ? 'Masukkan ke' : 'Diambil dari', K.d.acc[0].id, { type: 'select', opts: accOpts([['', out ? 'Tidak ke dompet, hanya dicatat' : 'Tidak dari dompet, hanya dicatat']]), help: 'Kalau memilih dompet, saldonya ikut berubah dan tercatat sebagai transaksi tabungan.' })}
  </form>`, `<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="gmf" class="btn btn--primary">${out ? 'Ambil' : 'Setor'}</button>`, { name: 'gm' });
};
K.A['g-dep'] = el => gMove(el, false);
K.A['g-wd'] = el => gMove(el, true);
K.A['submit:gmf'] = (f, el) => {
  const g = K.d.goals.find(x => x.id === el.dataset.id), out = !!el.dataset.out; if (!g) return;
  const amt = okMoney('gm', f.gm); if (amt == null) return;
  if (out && amt > K.gSaved(g)) return K.invalid('gm', 'Lebih besar dari yang terkumpul.');
  let tx = '';
  if (f.gacc) { tx = K.uid(); K.d.tx.push({ id: tx, t: Date.now(), type: out ? 'in' : 'out', amt, cat: 'tab', acc: f.gacc, to: '', note: (out ? 'Ambil tabungan: ' : 'Tabungan: ') + g.name, fee: 0, goal: g.id }); }
  g.dep.push({ t: Date.now(), amt: out ? -amt : amt, tx });
  done(out ? `${K.rp(amt, { show: true })} diambil dari ${g.name}.` : `${K.rp(amt, { show: true })} masuk ke ${g.name}.`);
};

/* ===== tagihan rutin ===== */
K.V['lainnya/tagihan'] = () => {
  const bs = K.d.bills.slice().sort((a, b) => a.next - b.next), tot = bs.reduce((s, b) => s + perMonth(b), 0);
  return head('Tagihan rutin', `<button type="button" class="btn btn--primary" data-act="b-new">${K.I.plus}Tagihan baru</button>`) + (bs.length ? `
  <p class="sumline">Sekitar <strong class="num">${K.rp(tot)}</strong> per bulan untuk ${bs.length} tagihan.</p>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">Tagihan</th><th scope="col">Berikutnya</th><th scope="col" class="r">Jumlah</th><th scope="col"><span class="sr">Aksi</span></th></tr></thead>
  <tbody>${bs.map(b => `<tr><th scope="row"><button type="button" class="link" data-act="b-edit" data-id="${b.id}">${esc(b.name)}</button><span class="small muted line">${b.every === 'minggu' ? 'Tiap minggu' : b.every === 'tahun' ? 'Tiap tahun' : 'Tiap bulan'}, ${esc(K.acc(b.acc).name)}${b.auto ? ', dicatat otomatis' : ''}</span></th>
    <td class="${b.next < K.sod(Date.now()) ? 'neg' : ''}">${esc(K.dueText(b.next))}</td><td class="r num">${K.rp(b.amt)}</td>
    <td class="r">${b.auto ? '' : `<button type="button" class="btn btn--s" data-act="b-pay" data-id="${b.id}">Sudah bayar</button>`}</td></tr>`).join('')}</tbody></table></div>
  <p class="small muted">Tagihan yang dicatat otomatis masuk sebagai pengeluaran di tanggalnya. Yang lain dicatat saat kamu menekan Sudah bayar.</p>`
  : K.empty('Belum ada tagihan rutin', 'Masukkan kos, listrik, cicilan dan langganan. Jatah harian di halaman Hari ini akan menyisihkannya sebelum gajian.', `<button type="button" class="btn btn--primary" data-act="b-new">Tambah tagihan</button>`));
};
K.A['b-new'] = () => K.bForm();
K.A['b-edit'] = el => K.bForm(el.dataset.id);
K.bForm = id => {
  const b = id ? K.d.bills.find(x => x.id === id) : null, v = b || { name: '', amt: '', cat: 'tagihan', acc: K.d.acc[0].id, next: Date.now(), every: 'bulan', auto: false };
  K.sheet(b ? 'Ubah tagihan' : 'Tagihan baru', `<form id="bf" class="stack" novalidate data-id="${b ? b.id : ''}">
    ${K.field('bname', 'Nama tagihan', v.name, { req: true, ph: 'Kos' })}
    ${money('bamt', 'Jumlah', v.amt)}
    <div class="grid2">${K.field('bnext', 'Jatuh tempo berikutnya', dk(v.next), { type: 'date' })}${K.field('bevery', 'Berulang', v.every, { type: 'select', opts: [['bulan', 'Tiap bulan'], ['minggu', 'Tiap minggu'], ['tahun', 'Tiap tahun']] })}</div>
    <div class="grid2">${K.field('bcat', 'Kategori', v.cat, { type: 'select', opts: K.cats('out').map(c => [c.id, c.name]) })}${K.field('bacc', 'Dibayar dari', v.acc, { type: 'select', opts: accOpts() })}</div>
    <label class="check"><input type="checkbox" name="bauto" ${v.auto ? 'checked' : ''}> Catat otomatis sebagai pengeluaran saat jatuh tempo</label>
  </form>`, `${b ? '<button type="button" class="btn btn--ghost-danger" data-act="b-del">Hapus</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="bf" class="btn btn--primary">Simpan</button>`, { name: 'b' });
};
K.A['submit:bf'] = (f, el) => {
  if (!f.bname) return K.invalid('bname', 'Beri nama tagihannya.');
  const amt = okMoney('bamt', f.bamt); if (amt == null) return;
  if (!f.bnext) return K.invalid('bnext', 'Pilih tanggal jatuh tempo berikutnya.');
  const rec = { name: f.bname.slice(0, 60), amt, next: keyT(f.bnext), every: f.bevery, cat: f.bcat, acc: f.bacc, auto: !!f.bauto }, id = el.dataset.id;
  if (id) Object.assign(K.d.bills.find(x => x.id === id), rec); else K.d.bills.push(Object.assign({ id: K.uid() }, rec));
  const n = K.runBills(); done(n ? `Tagihan tersimpan. ${n} pembayaran yang sudah lewat dicatat otomatis.` : 'Tagihan tersimpan.');
};
K.A['b-del'] = () => {
  const id = K.$('#bf').dataset.id, i = K.d.bills.findIndex(x => x.id === id); if (i < 0) return;
  const [b] = K.d.bills.splice(i, 1); done();
  K.toast(`${b.name} dihapus. Pembayaran yang sudah tercatat tetap ada.`, () => { K.d.bills.splice(i, 0, b); K.save(); K.render(); });
};
K.A['b-pay'] = el => {
  const b = K.d.bills.find(x => x.id === el.dataset.id); if (!b) return;
  const prev = b.next, tx = { id: K.uid(), t: Date.now(), type: 'out', amt: b.amt, cat: b.cat, acc: b.acc, to: '', note: b.name, fee: 0, bill: b.id };
  K.d.tx.push(tx); b.next = K.nextDue(b); K.save(); K.render();
  K.toast(`${b.name} ${K.rp(b.amt, { show: true })} dicatat. Berikutnya ${K.dfmt(b.next, { day: 'numeric', month: 'long' })}.`, () => { K.d.tx = K.d.tx.filter(x => x.id !== tx.id); b.next = prev; K.save(); K.render(); });
};

/* ===== utang piutang ===== */
K.V['lainnya/utang'] = q => {
  const dir = q.get('arah') === 'piutang' ? 'piutang' : 'utang', all = K.d.debts.filter(x => x.dir === dir);
  const open = all.filter(x => K.debtLeft(x) > 0).sort((a, b) => (a.due || 9e15) - (b.due || 9e15)), paid = all.filter(x => K.debtLeft(x) <= 0);
  const left = open.reduce((s, x) => s + K.debtLeft(x), 0);
  return head('Utang piutang', `<button type="button" class="btn btn--primary" data-act="d-new" data-dir="${dir}">${K.I.plus}Catat ${dir}</button>`) + `
  <div class="seg" role="group" aria-label="Jenis"><a class="seg__b" href="#/lainnya/utang" ${dir === 'utang' ? 'aria-current="page"' : ''}>Utangku</a><a class="seg__b" href="#/lainnya/utang?arah=piutang" ${dir === 'piutang' ? 'aria-current="page"' : ''}>Dipinjam orang</a></div>
  ${open.length ? `<p class="sumline">${dir === 'utang' ? 'Sisa utangmu' : 'Belum kembali'} <strong class="num">${K.rp(left)}</strong> dari ${open.length} orang.</p>
    <ul class="rows">${open.map(x => { const l = K.debtLeft(x), f = 1 - l / x.amt; return `<li><button type="button" class="row row--btn" data-act="d-open" data-id="${x.id}"><span class="ico" aria-hidden="true">${K.I.tukar}</span><span class="row__main"><span class="row__t">${esc(x.who)}</span><span class="row__s${x.due && x.due < K.sod(Date.now()) ? ' neg' : ''}">${x.due ? 'Jatuh tempo ' + esc(K.dueText(x.due).toLowerCase()) : 'Tanpa jatuh tempo'}${x.note ? ', ' + esc(x.note) : ''}</span>${track(f, `Sudah dibayar ${K.pct(f * 100)}`)}</span><span class="row__v num">${K.rp(l)}</span></button></li>`; }).join('')}</ul>`
  : K.empty(dir === 'utang' ? 'Tidak ada utang yang belum lunas' : 'Tidak ada pinjaman yang belum kembali', dir === 'utang' ? 'Catat kalau kamu meminjam, supaya ingat kapan dan berapa yang harus dikembalikan.' : 'Catat kalau ada yang meminjam uangmu. Kantong bisa menyiapkan pesan pengingat yang sopan.', `<button type="button" class="btn" data-act="d-new" data-dir="${dir}">Catat ${dir}</button>`)}
  ${paid.length ? `<details class="block"><summary>Sudah lunas (${paid.length})</summary><ul class="rows">${paid.map(x => `<li><button type="button" class="row row--btn" data-act="d-open" data-id="${x.id}"><span class="row__main"><span class="row__t">${esc(x.who)}</span><span class="row__s">Lunas</span></span><span class="row__v num muted">${K.rp(x.amt)}</span></button></li>`).join('')}</ul></details>` : ''}`;
};
K.A['d-new'] = el => {
  const dir = el.dataset.dir || 'utang';
  K.sheet('Catat utang atau piutang', `<form id="df" class="stack" novalidate>
    <fieldset class="seg seg--full"><legend class="sr">Jenis</legend><label class="seg__b"><input type="radio" name="dir" value="utang" ${dir === 'utang' ? 'checked' : ''}>Aku meminjam</label><label class="seg__b"><input type="radio" name="dir" value="piutang" ${dir === 'piutang' ? 'checked' : ''}>Orang meminjam dariku</label></fieldset>
    ${K.field('dwho', 'Nama orang', '', { req: true, ph: 'Raka' })}
    ${money('damt', 'Jumlah', '')}
    <div class="grid2">${K.field('dt', 'Tanggal', dk(), { type: 'date' })}${K.field('ddue', 'Jatuh tempo (boleh kosong)', '', { type: 'date' })}</div>
    ${K.field('dnote', 'Catatan', '', { ph: 'Untuk bayar kos' })}
    ${K.field('dacc', 'Uangnya', K.d.acc[0].id, { type: 'select', opts: accOpts([['', 'Tidak lewat dompet, hanya dicatat']]), help: 'Kalau memilih dompet, saldonya ikut berubah. Tidak dihitung sebagai pemasukan atau pengeluaran.' })}
  </form>`, `<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="df" class="btn btn--primary">Simpan</button>`, { name: 'd' });
};
K.A['submit:df'] = f => {
  if (!f.dwho) return K.invalid('dwho', 'Tulis nama orangnya.');
  const amt = okMoney('damt', f.damt); if (amt == null) return;
  const t = f.dt ? keyT(f.dt) + 12 * 36e5 : Date.now(), x = { id: K.uid(), dir: f.dir, who: f.dwho.slice(0, 40), amt, t, due: f.ddue ? keyT(f.ddue) : 0, note: (f.dnote || '').slice(0, 80), inAcc: !!f.dacc, pay: [] };
  if (f.dacc) K.d.tx.push({ id: K.uid(), t, type: f.dir === 'utang' ? 'in' : 'out', amt, cat: 'up', acc: f.dacc, to: '', note: (f.dir === 'utang' ? 'Pinjam dari ' : 'Dipinjam ') + x.who, fee: 0, debt: x.id });
  K.d.debts.push(x); K.close(true); K.go('lainnya/utang', x.dir === 'piutang' ? { arah: 'piutang' } : {}); K.save(); K.render(); K.toast('Tersimpan.');
};
K.remindText = x => `Halo ${x.who}, aku mau mengingatkan soal pinjaman ${K.rp(x.amt, { show: true })} tanggal ${K.dfmt(x.t, { day: 'numeric', month: 'long' })}. Sisanya ${K.rp(K.debtLeft(x), { show: true })}${x.due ? `, rencananya dikembalikan ${K.dfmt(x.due, { day: 'numeric', month: 'long' })}` : ''}. Kabari ya kapan bisa. Terima kasih.`;
K.A['d-open'] = el => {
  const x = K.d.debts.find(y => y.id === el.dataset.id); if (!x) return;
  const l = K.debtLeft(x);
  K.sheet(x.dir === 'utang' ? `Utang ke ${x.who}` : `Pinjaman ${x.who}`, `<div class="stack">
    <dl class="dl"><div><dt>Pinjaman</dt><dd class="num">${K.rp(x.amt, { show: true })}</dd></div><div><dt>Sudah dibayar</dt><dd class="num">${K.rp(x.amt - l, { show: true })}</dd></div><div class="dl__tot"><dt>Sisa</dt><dd class="num">${K.rp(l, { show: true })}</dd></div></dl>
    ${(x.pay || []).length ? `<ul class="rows">${x.pay.map(p => `<li class="row"><span class="row__main"><span class="row__t">${esc(K.dfmt(p.t, { day: 'numeric', month: 'long', year: 'numeric' }))}</span></span><span class="row__v num">${K.rp(p.amt, { show: true })}</span></li>`).join('')}</ul>` : ''}
    ${l > 0 ? `<form id="dpf" class="stack" novalidate data-id="${x.id}">${money('dp', x.dir === 'utang' ? 'Bayar sekarang' : 'Diterima sekarang', l, { help: 'Ubah kalau hanya sebagian.' })}
      ${K.field('dpacc', x.dir === 'utang' ? 'Dibayar dari' : 'Masuk ke', x.inAcc ? K.d.acc[0].id : '', { type: 'select', opts: accOpts([['', 'Tidak lewat dompet, hanya dicatat']]) })}
      <button type="submit" class="btn btn--primary">${x.dir === 'utang' ? 'Catat pembayaran' : 'Catat uang kembali'}</button></form>` : '<p class="pos">Sudah lunas.</p>'}
    ${x.dir === 'piutang' && l > 0 ? `<div class="stack"><label class="field" for="f-remind"><span>Pesan pengingat</span><textarea class="in" id="f-remind" rows="4" readonly>${esc(K.remindText(x))}</textarea></label><div><button type="button" class="btn btn--s" data-act="d-copy">${K.I.paste}Salin pesan</button></div><small class="help">Salin, lalu kirim sendiri lewat WhatsApp atau aplikasi pesan.</small></div>` : ''}
  </div>`, `<button type="button" class="btn btn--ghost-danger" data-act="d-del" data-id="${x.id}">Hapus</button><button type="button" class="btn" data-act="close">Tutup</button>`, { name: 'dd', focus: '#f-dp' });
};
K.A['submit:dpf'] = (f, el) => {
  const x = K.d.debts.find(y => y.id === el.dataset.id); if (!x) return;
  const amt = okMoney('dp', f.dp); if (amt == null) return;
  if (amt > K.debtLeft(x) + 0.5) return K.invalid('dp', 'Lebih besar dari sisanya.');
  let tx = '';
  if (f.dpacc) { tx = K.uid(); K.d.tx.push({ id: tx, t: Date.now(), type: x.dir === 'utang' ? 'out' : 'in', amt, cat: 'up', acc: f.dpacc, to: '', note: (x.dir === 'utang' ? 'Bayar utang ke ' : 'Pinjaman kembali dari ') + x.who, fee: 0, debt: x.id }); }
  x.pay = x.pay || []; x.pay.push({ t: Date.now(), amt, tx });
  done(K.debtLeft(x) <= 0 ? `Lunas. ${x.who} sudah selesai.` : `Tercatat. Sisa ${K.rp(K.debtLeft(x), { show: true })}.`);
};
K.A['d-copy'] = async () => {
  const ta = K.$('#f-remind'); if (!ta) return;
  try { await navigator.clipboard.writeText(ta.value); K.toast('Pesan tersalin.'); } catch (e) { ta.focus(); ta.select(); K.toast('Teksnya sudah dipilih. Tekan lama lalu pilih Salin.'); }
};
K.A['d-del'] = el => {
  const i = K.d.debts.findIndex(y => y.id === el.dataset.id); if (i < 0) return;
  const x = K.d.debts[i];
  K.confirm('Hapus catatan ini?', `Catatan ${x.dir} ${x.who} dihapus. Transaksi di dompet yang sudah tercatat tetap ada.`, 'Hapus', () => { K.d.debts.splice(i, 1); done(); K.toast('Dihapus.', () => { K.d.debts.splice(i, 0, x); K.save(); K.render(); }); }, true);
};

/* ===== hitung bunga ===== */
K.calc = {};
/* bunga per bulan yang membuat nilai sekarang cicilan sama dengan uang yang diterima */
K.calc.irr = (pmt, n, pv) => {
  if (pmt * n <= pv) return 0;
  let lo = 0, hi = 1;
  for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2, v = pmt * (1 - Math.pow(1 + m, -n)) / m; if (v > pv) lo = m; else hi = m; }
  return (lo + hi) / 2;
};
K.calc.annuity = (P, i, n) => i ? P * i / (1 - Math.pow(1 + i, -n)) : P / n;
K.calc.loan = (P, r, n, jenis) => {
  const i = r / 1200, rows = []; let bal = P, pmt;
  if (jenis === 'flat') { const pk = P / n, bg = P * i; pmt = pk + bg; for (let m = 1; m <= n; m++) { bal -= pk; rows.push([m, pmt, pk, bg, Math.max(0, bal)]); } }
  else { pmt = K.calc.annuity(P, i, n); for (let m = 1; m <= n; m++) { const bg = bal * i, pk = pmt - bg; bal -= pk; rows.push([m, pmt, pk, bg, Math.max(0, bal)]); } }
  const total = pmt * n;
  return { pmt, total, interest: total - P, eff: K.calc.irr(pmt, n, P) * 1200, rows };
};
K.calc.save = (start, monthly, r, n, tax) => {
  const i = r / 1200 * (tax ? 0.8 : 1); let bal = start;
  for (let m = 0; m < n; m++) bal = bal * (1 + i) + monthly;
  const dep = start + monthly * n; return { bal, dep, gain: bal - dep };
};
K.calc.need = (T, have, r, n) => { const i = r / 1200, fv = have * Math.pow(1 + i, n), left = T - fv; if (left <= 0) return 0; return i ? left * i / (Math.pow(1 + i, n) - 1) : left / n; };
const CT = { pinjaman: 'Pinjaman', paylater: 'Paylater dan cicilan', tabungan: 'Tabungan dan deposito', target: 'Target per bulan' };
const CDEF = { pinjaman: { p: '10000000', r: '12', n: '12', j: 'flat' }, paylater: { h: '3000000', c: '290000', n: '12', b: '0' }, tabungan: { a: '1000000', m: '500000', r: '3', n: '12', x: '1' }, target: { t: '10000000', s: '0', n: '12', r: '0' } };
K.V['lainnya/bunga'] = q => {
  const k = CT[q.get('k')] ? q.get('k') : 'pinjaman', v = Object.assign({}, CDEF[k]); Object.keys(v).forEach(x => { if (q.has(x)) v[x] = q.get(x); });
  const f = (id, label, o = {}) => K.field(id, label, v[id], Object.assign({ mode: 'decimal' }, o));
  const forms = {
    pinjaman: `${f('p', 'Jumlah pinjaman (Rp)', { money: true })}<div class="grid2">${f('r', 'Bunga per tahun (%)')}${f('n', 'Lama (bulan)', { mode: 'numeric' })}</div>
      <fieldset class="seg seg--full"><legend class="small muted">Cara hitung bunga</legend><label class="seg__b"><input type="radio" name="j" value="flat" ${v.j !== 'efektif' ? 'checked' : ''}>Flat</label><label class="seg__b"><input type="radio" name="j" value="efektif" ${v.j === 'efektif' ? 'checked' : ''}>Efektif (anuitas)</label></fieldset>`,
    paylater: `${f('h', 'Harga barang atau uang yang dicairkan (Rp)', { money: true })}<div class="grid2">${f('c', 'Cicilan per bulan (Rp)', { money: true })}${f('n', 'Berapa kali bayar', { mode: 'numeric' })}</div>${f('b', 'Biaya admin di awal (Rp)', { money: true, help: 'Isi 0 kalau tidak ada.' })}`,
    tabungan: `<div class="grid2">${f('a', 'Setoran awal (Rp)', { money: true })}${f('m', 'Setoran per bulan (Rp)', { money: true })}</div><div class="grid2">${f('r', 'Bunga per tahun (%)')}${f('n', 'Lama (bulan)', { mode: 'numeric' })}</div>
      <label class="check"><input type="checkbox" name="x" value="1" ${v.x === '1' ? 'checked' : ''}> Potong pajak bunga 20%</label>`,
    target: `${f('t', 'Jumlah yang ingin dikumpulkan (Rp)', { money: true })}<div class="grid2">${f('s', 'Sudah ada (Rp)', { money: true })}${f('n', 'Dalam berapa bulan', { mode: 'numeric' })}</div>${f('r', 'Bunga tabungan per tahun (%)', { help: 'Isi 0 kalau disimpan tanpa bunga.' })}`,
  };
  return head('Hitung bunga') + `<nav class="seg seg--scroll" aria-label="Jenis hitungan">${Object.entries(CT).map(([x, l]) => `<a class="seg__b" href="#/lainnya/bunga?k=${x}" ${x === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
  <div class="cols calc"><form id="calc" class="stack block" novalidate data-k="${k}">${forms[k]}</form><section class="block calc__out" aria-live="polite" aria-labelledby="co-h"><h2 id="co-h">Hasilnya</h2><div id="calc-out">${K.calcOut(k, v)}</div></section></div>`;
};
K.calcOut = (k, v) => {
  const N = x => K.num(x), n = Math.round(N(v.n)), bad = '<p class="muted">Lengkapi angkanya untuk melihat hasil.</p>';
  if (k === 'pinjaman') {
    const P = N(v.p), r = N(v.r); if (!(P > 0 && r >= 0 && n >= 1 && n <= 600)) return bad;
    const a = K.calc.loan(P, r, n, v.j === 'efektif' ? 'efektif' : 'flat'), o = K.calc.loan(P, r, n, v.j === 'efektif' ? 'flat' : 'efektif');
    return `<p class="big num">${K.rp(a.pmt, { show: true })}<span class="big__u"> per bulan</span></p>
      <dl class="dl"><div><dt>Total bunga</dt><dd class="num">${K.rp(a.interest, { show: true })}</dd></div><div><dt>Total dibayar</dt><dd class="num">${K.rp(a.total, { show: true })}</dd></div>${v.j !== 'efektif' ? `<div class="dl__tot"><dt>Setara bunga efektif</dt><dd class="num">${dec(a.eff, 1)}% per tahun</dd></div>` : ''}</dl>
      <p class="small">${v.j !== 'efektif' ? `Bunga flat ${dec(r, 2)}% dihitung dari pinjaman awal tiap bulan, jadi bunga sebenarnya hampir dua kali lipat. Kalau ${dec(r, 2)}% itu bunga efektif, cicilannya ${K.rp(o.pmt, { show: true })} dan total bunganya ${K.rp(o.interest, { show: true })}.` : `Bunga efektif dihitung dari sisa pinjaman, jadi porsi bunganya mengecil tiap bulan. Kalau ${dec(r, 2)}% itu bunga flat, cicilannya ${K.rp(o.pmt, { show: true })}.`}</p>
      <details><summary>Lihat jadwal cicilan</summary><div class="tbl-wrap"><table class="tbl tbl--s"><thead><tr><th scope="col">Bulan</th><th scope="col" class="r">Pokok</th><th scope="col" class="r">Bunga</th><th scope="col" class="r">Sisa</th></tr></thead><tbody>${a.rows.map(r => `<tr><td class="num">${r[0]}</td><td class="r num">${K.nf(r[2])}</td><td class="r num">${K.nf(r[3])}</td><td class="r num">${K.nf(r[4])}</td></tr>`).join('')}</tbody></table></div></details>`;
  }
  if (k === 'paylater') {
    const h = N(v.h), c = N(v.c), b = N(v.b || 0); if (!(h > 0 && c > 0 && n >= 1 && n <= 120 && b >= 0 && b < h)) return bad;
    const got = h - b, total = c * n + b, extra = total - h, i = K.calc.irr(c, n, got);
    if (c * n <= got) return `<p class="big num">0%</p><p>Total cicilan tidak lebih besar dari harganya, jadi tidak ada bunga tersembunyi.</p>`;
    return `<p class="big num">${dec(i * 100, 2)}%<span class="big__u"> per bulan</span></p>
      <dl class="dl"><div><dt>Setara per tahun</dt><dd class="num">${dec(i * 1200, 1)}%</dd></div><div><dt>Total yang dibayar</dt><dd class="num">${K.rp(total, { show: true })}</dd></div><div class="dl__tot"><dt>Lebih mahal</dt><dd class="num">${K.rp(extra, { show: true })}</dd></div></dl>
      <p class="small">Dihitung dari uang yang benar-benar kamu terima${b ? ' setelah biaya admin' : ''} dan jadwal cicilannya. Angka ini yang bisa dibandingkan dengan pinjaman lain.</p>`;
  }
  if (k === 'tabungan') {
    const a = N(v.a || 0), m = N(v.m || 0), r = N(v.r); if (!(a >= 0 && m >= 0 && a + m > 0 && r >= 0 && n >= 1 && n <= 600)) return bad;
    const s = K.calc.save(a, m, r, n, v.x === '1');
    return `<p class="big num">${K.rp(s.bal, { show: true })}<span class="big__u"> setelah ${n} bulan</span></p>
      <dl class="dl"><div><dt>Total setoran</dt><dd class="num">${K.rp(s.dep, { show: true })}</dd></div><div class="dl__tot"><dt>Bunga bersih</dt><dd class="num">${K.rp(s.gain, { show: true })}</dd></div></dl>
      <p class="small muted">Perkiraan dengan bunga dibayar tiap bulan. Bank biasanya menghitung bunga harian, dan pajak 20% umumnya hanya untuk saldo di atas Rp7,5 juta. Cek ketentuan bankmu.</p>`;
  }
  const T = N(v.t), s = N(v.s || 0), r = N(v.r || 0); if (!(T > 0 && s >= 0 && r >= 0 && n >= 1 && n <= 600)) return bad;
  const per = K.calc.need(T, s, r, n);
  return `<p class="big num">${K.rp(per, { show: true })}<span class="big__u"> per bulan</span></p>
    <p>Selama ${n} bulan untuk mengumpulkan ${K.rp(T, { show: true })}${s ? `, dengan ${K.rp(s, { show: true })} yang sudah ada` : ''}.</p>
    <div><button type="button" class="btn" data-act="calc-goal">Jadikan target tabungan</button></div>`;
};
K.A['calc-goal'] = () => { const v = Object.fromEntries(new FormData(K.$('#calc'))); K.gForm(null, { name: '', amt: K.num(v.t), due: K.addMonths(Date.now(), Math.round(K.num(v.n))) }); };
K.hooks.input.push(e => {
  const fm = e.target.closest && e.target.closest('#calc'); if (!fm) return;
  const v = Object.fromEntries(new FormData(fm)), k = fm.dataset.k; if (k === 'tabungan' && !v.x) v.x = '0';
  const out = K.$('#calc-out'); if (out) out.innerHTML = K.calcOut(k, v);
  history.replaceState(null, '', '#/lainnya/bunga?' + new URLSearchParams(Object.assign({ k }, v)));
});
K.hooks.change.push(e => { if (e.target.closest && e.target.closest('#calc') && (e.target.type === 'radio' || e.target.type === 'checkbox')) K.hooks.input.forEach(f => f(e)); });

/* ===== dompet ===== */
K.V['lainnya/dompet'] = () => {
  const as = K.d.acc, on = as.filter(a => !a.off), off = as.filter(a => a.off);
  const row = a => `<tr><th scope="row"><button type="button" class="link" data-act="a-edit" data-id="${a.id}">${esc(a.name)}</button></th><td>${esc(K.KIND[a.kind] || '')}</td><td class="r num${K.bal(a.id) < 0 ? ' neg' : ''}">${K.rp(K.bal(a.id))}</td></tr>`;
  return head('Dompet', `<button type="button" class="btn btn--primary" data-act="a-new">${K.I.plus}Dompet baru</button>`) + `
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">Nama</th><th scope="col">Jenis</th><th scope="col" class="r">Saldo</th></tr></thead><tbody>${on.map(row).join('')}</tbody>
  <tfoot><tr><th scope="row" colspan="2">Total</th><td class="r num">${K.rp(K.total())}</td></tr></tfoot></table></div>
  ${off.length ? `<details class="block"><summary>Disimpan, tidak dipakai (${off.length})</summary><table class="tbl"><tbody>${off.map(row).join('')}</tbody></table></details>` : ''}
  <p class="small muted">Saldo kartu kredit atau paylater yang minus berarti tagihan yang belum dibayar. Dompet jenis ini tidak dihitung di jatah harian.</p>`;
};
K.A['a-new'] = () => K.aForm();
K.A['a-edit'] = el => K.aForm(el.dataset.id);
K.aForm = id => {
  const a = id ? K.d.acc.find(x => x.id === id) : null, used = a && K.d.tx.some(t => t.acc === a.id || t.to === a.id);
  K.sheet(a ? 'Ubah dompet' : 'Dompet baru', `<form id="af" class="stack" novalidate data-id="${a ? a.id : ''}">
    ${K.field('aname', 'Nama', a ? a.name : '', { req: true, ph: 'BCA, GoPay, DANA' })}
    ${K.field('akind', 'Jenis', a ? a.kind : 'bank', { type: 'select', opts: Object.entries(K.KIND) })}
    ${K.field('abal', 'Saldo sekarang (Rp)', a ? K.nf(K.bal(a.id)) : '', { mode: 'decimal', money: true, ph: '0', help: a ? 'Ubah kalau tidak sama dengan saldo di aplikasi bank. Riwayat transaksi tidak berubah.' : 'Untuk kartu kredit, tulis tagihan yang belum dibayar dengan tanda minus, misalnya -500rb.' })}
    ${a ? `<label class="check"><input type="checkbox" name="aoff" ${a.off ? 'checked' : ''}> Simpan, tidak dipakai lagi</label>` : ''}
  </form>`, `${a && !used && K.d.acc.length > 1 ? '<button type="button" class="btn btn--ghost-danger" data-act="a-del">Hapus</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="af" class="btn btn--primary">Simpan</button>`, { name: 'a' });
};
K.A['submit:af'] = (f, el) => {
  if (!f.aname) return K.invalid('aname', 'Beri nama dompetnya.');
  const raw = String(f.abal || '0').trim(), neg = /^[-−]/.test(raw), n = K.money(raw.replace(/^[-−]/, '') || '0');
  if (!isFinite(n)) return K.invalid('abal', 'Tulis angka saja, misalnya 150000 atau 150rb.');
  const target = neg ? -n : n, id = el.dataset.id;
  if (id) { const a = K.d.acc.find(x => x.id === id); a.open = (+a.open || 0) + (target - K.bal(id)); Object.assign(a, { name: f.aname.slice(0, 30), kind: f.akind, off: !!f.aoff }); if (!K.d.acc.some(x => !x.off)) a.off = false; }
  else K.d.acc.push({ id: K.uid(), name: f.aname.slice(0, 30), kind: f.akind, open: target });
  done('Dompet tersimpan.');
};
K.A['a-del'] = () => {
  const id = K.$('#af').dataset.id, i = K.d.acc.findIndex(x => x.id === id); if (i < 0) return;
  const [a] = K.d.acc.splice(i, 1); K.d.bills.forEach(b => { if (b.acc === id) b.acc = K.d.acc[0].id; }); done();
  K.toast(`${a.name} dihapus.`, () => { K.d.acc.splice(i, 0, a); K.save(); K.render(); });
};

/* ===== kategori ===== */
K.V['lainnya/kategori'] = q => {
  const kind = q.get('jenis') === 'in' ? 'in' : 'out', cs = K.d.cat.filter(c => c.kind === kind);
  return head('Kategori', `<button type="button" class="btn btn--primary" data-act="c-new" data-kind="${kind}">${K.I.plus}Kategori baru</button>`) + `
  <div class="seg" role="group" aria-label="Jenis"><a class="seg__b" href="#/lainnya/kategori" ${kind === 'out' ? 'aria-current="page"' : ''}>Pengeluaran</a><a class="seg__b" href="#/lainnya/kategori?jenis=in" ${kind === 'in' ? 'aria-current="page"' : ''}>Pemasukan</a></div>
  <ul class="rows">${cs.map(c => `<li><button type="button" class="row row--btn${c.off ? ' is-off' : ''}" data-act="c-edit" data-id="${c.id}">${K.catIco(c)}<span class="row__main"><span class="row__t">${esc(c.name)}</span><span class="row__s">${c.off ? 'Disembunyikan' : kind === 'out' ? esc(K.GRP[c.grp] || '') : 'Pemasukan'}</span></span></button></li>`).join('')}</ul>`;
};
K.A['c-new'] = el => K.cForm(null, el.dataset.kind || 'out');
K.A['c-edit'] = el => K.cForm(el.dataset.id);
K.cForm = (id, kind) => {
  const c = id ? K.d.cat.find(x => x.id === id) : null, k = c ? c.kind : kind, used = c && K.d.tx.some(t => t.cat === c.id), ic = c ? c.ic : 'titik';
  K.sheet(c ? 'Ubah kategori' : 'Kategori baru', `<form id="cf" class="stack" novalidate data-id="${c ? c.id : ''}" data-kind="${k}">
    ${K.field('cname', 'Nama', c ? c.name : '', { req: true, ph: k === 'out' ? 'Skincare' : 'Jualan online' })}
    <fieldset class="icons"><legend class="small muted">Ikon</legend>${K.ICONS.map(x => `<label class="icon-pick"><input type="radio" name="cic" value="${x}" ${x === ic ? 'checked' : ''}><span aria-hidden="true">${K.I[x]}</span><span class="sr">${x}</span></label>`).join('')}</fieldset>
    ${k === 'out' ? K.field('cgrp', 'Kelompok', c ? c.grp : 'mau', { type: 'select', opts: Object.entries(K.GRP), help: 'Dipakai untuk pembagian 50/30/20 di Anggaran.' }) : ''}
    ${c && c.id !== 'up' ? `<label class="check"><input type="checkbox" name="coff" ${c.off ? 'checked' : ''}> Sembunyikan dari pilihan</label>` : ''}
  </form>`, `${c && !used && !['up', 'tab', 'lain', 'lainmasuk'].includes(c.id) ? '<button type="button" class="btn btn--ghost-danger" data-act="c-del">Hapus</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="cf" class="btn btn--primary">Simpan</button>`, { name: 'c' });
};
K.A['submit:cf'] = (f, el) => {
  if (!f.cname) return K.invalid('cname', 'Beri nama kategorinya.');
  const id = el.dataset.id, rec = { name: f.cname.slice(0, 40), ic: f.cic || 'titik' };
  if (el.dataset.kind === 'out') rec.grp = f.cgrp || 'mau';
  if (id) Object.assign(K.d.cat.find(x => x.id === id), rec, { off: !!f.coff }); else K.d.cat.push(Object.assign({ id: 'c' + K.uid(), kind: el.dataset.kind }, rec));
  done('Kategori tersimpan.');
};
K.A['c-del'] = () => {
  const id = K.$('#cf').dataset.id, i = K.d.cat.findIndex(x => x.id === id); if (i < 0) return;
  const [c] = K.d.cat.splice(i, 1); delete K.d.bud[id]; done();
  K.toast(`${c.name} dihapus.`, () => { K.d.cat.splice(i, 0, c); K.save(); K.render(); });
};

/* ===== pengaturan ===== */
K.V['lainnya/atur'] = () => {
  const d = K.d, hasSample = d.tx.some(t => t.sample) || d.acc.some(a => a.sample);
  return head('Pengaturan') + `<div class="cols"><div class="col">
  <form id="setf" class="stack block" novalidate><h2>Umum</h2>
    ${K.field('sname', 'Nama', d.name, { req: true, help: d.act ? 'Kode aktivasi terikat ke nama ini.' : '' })}
    ${K.field('spay', 'Tanggal gajian', d.payday, { type: 'select', opts: Array.from({ length: 28 }, (_, i) => [i + 1, 'Tanggal ' + (i + 1)]).concat([[31, 'Akhir bulan']]) })}
    ${K.field('stheme', 'Tampilan', d.theme, { type: 'select', opts: [['auto', 'Ikuti perangkat'], ['light', 'Terang'], ['dark', 'Gelap']] })}
    <div><button type="submit" class="btn btn--primary">Simpan</button></div></form>
  <section class="block stack"><h2>Kunci PIN</h2>
    ${d.pin ? '<p>Kantong meminta PIN setiap kali dibuka.</p><div class="row-btns"><button type="button" class="btn" data-act="pin-set">Ganti PIN</button><button type="button" class="btn btn--ghost-danger" data-act="pin-off">Matikan PIN</button></div>'
      : '<p class="muted">Pasang PIN supaya catatanmu tidak terbuka saat ponsel dipinjam orang.</p><div><button type="button" class="btn" data-act="pin-set">Pasang PIN</button></div>'}
  </section>
  <section class="block stack"><h2>Aktivasi</h2>
    ${d.act ? `<p class="pos">Sudah aktif atas nama ${esc(d.name)}.</p>` : `<p>Versi coba: ${d.tx.filter(t => !t.sample).length} dari ${K.APP.trial} transaksi terpakai.</p><div><button type="button" class="btn" data-act="activate">Masukkan kode aktivasi</button></div>`}
  </section></div>
  <div class="col"><section class="block stack"><h2>Data</h2>
    <p class="small muted">Semua data tersimpan di peramban perangkat ini. Simpan cadangan sesekali, terutama sebelum ganti ponsel atau membersihkan data peramban.</p>
    <div class="row-btns"><button type="button" class="btn" data-act="backup">${K.I.unduh}Unduh cadangan</button><label class="btn" for="f-restore">Pulihkan dari cadangan</label><input type="file" id="f-restore" accept="application/json,.json" class="sr"></div>
    <div><button type="button" class="btn" data-act="csv-all">${K.I.unduh}Unduh semua transaksi (CSV)</button></div>
    ${hasSample ? '<div><button type="button" class="btn" data-act="sample-off">Hapus data contoh</button></div>' : ''}
    <div><button type="button" class="btn btn--ghost-danger" data-act="wipe">Hapus semua data</button></div>
  </section></div></div>`;
};
K.A['submit:setf'] = f => {
  if (!f.sname) return K.invalid('sname', 'Nama tidak boleh kosong.');
  if (K.d.act && f.sname !== K.d.name && K.codeFor(f.sname) !== K.d.act) return K.invalid('sname', 'Kode aktivasi terikat ke nama lama. Kalau diganti, aktivasinya tidak berlaku lagi.');
  Object.assign(K.d, { name: f.sname.slice(0, 40), payday: +f.spay || 1, theme: f.stheme }); K.save(); K.render(); K.toast('Pengaturan tersimpan.');
};
K.A['pin-set'] = () => K.sheet('Atur PIN', `<form id="pinf" class="stack" novalidate>${K.field('p1', 'PIN baru (4 sampai 8 angka)', '', { type: 'password', mode: 'numeric', ac: 'new-password' })}${K.field('p2', 'Ulangi PIN', '', { type: 'password', mode: 'numeric', ac: 'new-password' })}<p class="small muted">Kalau lupa PIN, data tidak bisa dibuka tanpa menghapus semuanya. Simpan cadangan dulu.</p></form>`,
  `<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="pinf" class="btn btn--primary">Simpan PIN</button>`, { name: 'pin' });
K.A['submit:pinf'] = f => {
  if (!/^\d{4,8}$/.test(f.p1 || '')) return K.invalid('p1', 'Gunakan 4 sampai 8 angka.');
  if (f.p1 !== f.p2) return K.invalid('p2', 'PIN tidak sama.');
  K.d.pin = K.pinHash(f.p1); K.open = true; done('PIN terpasang.');
};
K.A['pin-off'] = () => K.confirm('Matikan PIN?', 'Kantong akan terbuka tanpa PIN.', 'Matikan', () => { K.d.pin = ''; done('PIN dimatikan.'); });
K.A.backup = () => K.download(`kantong-cadangan-${dk()}.json`, JSON.stringify(K.d), 'application/json');
K.A['csv-all'] = () => { if (!K.d.tx.length) return K.toast('Belum ada transaksi.'); K.download(`kantong-semua-transaksi-${dk()}.csv`, K.csvOf(K.d.tx.slice().sort((a, b) => a.t - b.t)), 'text/csv'); };
K.hooks.change.push(e => {
  if (e.target.id !== 'f-restore' || !e.target.files[0]) return;
  const file = e.target.files[0], rd = new FileReader();
  rd.onload = () => {
    let o; try { o = JSON.parse(rd.result); } catch (x) { o = null; }
    if (!o || typeof o !== 'object' || !Array.isArray(o.tx) || !Array.isArray(o.acc)) { e.target.value = ''; return K.toast('File ini bukan cadangan Kantong.'); }
    K.confirm('Pulihkan cadangan ini?', `Data di perangkat ini diganti dengan isi file ${file.name}: ${o.tx.length} transaksi dan ${o.acc.length} dompet.`, 'Pulihkan', () => {
      const pin = o.pin; K.d = Object.assign(K.fresh(), o); K.d.h = Object.assign(K.fresh().h, o.h || {}); if (pin) K.open = true; K.save(); K.render(); K.toast('Cadangan dipulihkan.');
    }, true);
    e.target.value = '';
  };
  rd.readAsText(file);
});
K.A.wipe = () => K.confirm('Hapus semua data?', 'Semua transaksi, dompet, target, tagihan dan catatan sehat di perangkat ini hilang. Unduh cadangan dulu kalau masih ingin menyimpannya.', 'Hapus semua', () => { K.wipe(); K.save(); location.hash = '#/beranda'; K.render(); }, true);
K.A['sample-off'] = () => K.confirm('Hapus data contoh?', 'Transaksi, dompet, target, tagihan, utang dan catatan sehat contoh dihapus. Catatanmu sendiri tetap ada.', 'Hapus data contoh', () => { K.unsample(); done('Data contoh dihapus.'); }, true);

/* ===== data contoh ===== */
K.sample = () => {
  const d = K.d, now = Date.now(), today = K.sod(now); let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], rp = (a, b, s = 1000) => Math.round((a + rnd() * (b - a)) / s) * s;
  d.acc.push({ id: 'bca', name: 'BCA', kind: 'bank', open: 2500000, sample: true }, { id: 'gopay', name: 'GoPay', kind: 'ewallet', open: 150000, sample: true });
  const tx = (t, type, amt, cat, acc, note, extra) => d.tx.push(Object.assign({ id: K.uid() + Math.floor(rnd() * 1e6).toString(36), t, type, amt, cat, acc, to: '', note, fee: 0, sample: true }, extra || {}));
  const start = K.period(-1)[0];
  for (let t = start; t < today + K.DAY; t += K.DAY) {
    const dt = new Date(t), dow = dt.getDay(), at = h => t + h * 36e5 + Math.floor(rnd() * 50) * 6e4;
    if (dt.getDate() === (d.payday > 28 ? new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate() : d.payday)) tx(at(9), 'in', 6500000, 'gaji', 'bca', 'Gaji');
    if (at(12) > now) continue;
    if (dow === 1) { tx(at(7), 'move', 250000, '', 'bca', 'Isi GoPay', { to: 'gopay' }); tx(at(7.5), 'move', 100000, '', 'bca', 'Tarik tunai', { to: 'tunai' }); }
    tx(at(12), 'out', rp(15000, 38000), 'makan', pick(['gopay', 'tunai']), pick(['Nasi padang', 'Mie ayam', 'Ayam geprek', 'Soto', 'Warteg']));
    if (rnd() < 0.55) tx(at(8), 'out', rp(12000, 30000), 'transport', 'gopay', pick(['GoRide', 'GrabBike', 'Parkir dan bensin']));
    if (rnd() < 0.35) tx(at(16), 'out', rp(18000, 42000), 'makan', 'gopay', pick(['Kopi susu', 'Es teh dan camilan', 'Boba']));
    if (dow === 6) tx(at(10), 'out', rp(180000, 320000), 'dapur', 'bca', 'Belanja mingguan');
    if (dow === 5 && rnd() < 0.7) tx(at(20), 'out', rp(60000, 150000), 'hibur', 'bca', pick(['Nonton', 'Nongkrong', 'Makan bareng teman']));
    if (rnd() < 0.06) tx(at(19), 'out', rp(90000, 350000), 'belanja', 'bca', pick(['Kaos', 'Sepatu', 'Charger']));
  }
  const p0 = K.period(0)[0], p1 = K.period(-1)[0];
  [p1, p0].forEach(s => { if (s + 2 * K.DAY < now) { tx(s + 2 * K.DAY + 36e5 * 10, 'out', 1200000, 'tagihan', 'bca', 'Kos'); tx(s + 2 * K.DAY + 36e5 * 11, 'out', 100000, 'pulsa', 'gopay', 'Paket data'); tx(s + 3 * K.DAY + 36e5 * 9, 'out', 500000, 'tab', 'bca', 'Tabungan: Dana darurat', { goal: 'g1' }); } });
  d.bud = { makan: 1300000, transport: 450000, dapur: 1000000, hibur: 400000, belanja: 300000, pulsa: 120000, tagihan: 1300000, tab: 1000000 }; d.sampleBud = true;
  d.goals.push({ id: 'g1', name: 'Dana darurat', amt: 10000000, due: K.addMonths(now, 14), dep: [{ t: p1 + 3 * K.DAY, amt: 2500000 }, { t: p0 + 3 * K.DAY, amt: 500000 }], sample: true },
    { id: 'g2', name: 'Laptop baru', amt: 8000000, due: K.addMonths(now, 8), dep: [{ t: p1 + 5 * K.DAY, amt: 1200000 }], sample: true });
  d.bills.push({ id: 'b1', name: 'Kos', amt: 1200000, cat: 'tagihan', acc: 'bca', next: K.addMonths(p0 + 2 * K.DAY, p0 + 2 * K.DAY < now ? 1 : 0), every: 'bulan', auto: false, sample: true },
    { id: 'b2', name: 'Spotify', amt: 54990, cat: 'langganan', acc: 'gopay', next: today + 4 * K.DAY, every: 'bulan', auto: true, sample: true },
    { id: 'b3', name: 'Token listrik', amt: 150000, cat: 'tagihan', acc: 'bca', next: today + 9 * K.DAY, every: 'bulan', auto: false, sample: true });
  d.debts.push({ id: 'd1', dir: 'piutang', who: 'Raka', amt: 300000, t: today - 12 * K.DAY, due: today + 2 * K.DAY, note: 'Patungan tiket', inAcc: false, pay: [{ t: today - 5 * K.DAY, amt: 100000 }], sample: true },
    { id: 'd2', dir: 'utang', who: 'Kak Dina', amt: 500000, t: today - 20 * K.DAY, due: today + 10 * K.DAY, note: '', inAcc: false, pay: [], sample: true });
  const h = d.h, keys = [];
  h.habits.push({ id: 'h1', name: 'Jalan 30 menit', days: {}, sample: true }, { id: 'h2', name: 'Baca 10 halaman', days: {}, sample: true }, { id: 'h3', name: 'Tidur sebelum jam 11', days: {}, sample: true });
  h.supp.push({ id: 'p1', name: 'Vitamin D', sample: true }, { id: 'p2', name: 'Omega 3', sample: true });
  for (let i = 75; i >= 1; i--) {
    const k = K.day(today - i * K.DAY); keys.push(k);
    h.water[k] = Math.round(4 + rnd() * 5); h.sleep[k] = Math.round((5.5 + rnd() * 3) * 2) / 2;
    h.habits.forEach((hb, j) => { if (rnd() < [0.6, 0.5, 0.45][j] || i <= 3) hb.days[k] = 1; });
    h.move[k] = { w: rnd() < 0.4 ? 1 : 0, s: rp(2500, 11000, 100) };
    if (rnd() < 0.7) h.suppDays[k] = { p1: 1, p2: rnd() < 0.6 ? 1 : 0 };
    if (rnd() < 0.5) h.journal[k] = { m: 1 + Math.floor(rnd() * 5), x: pick(['Presentasi lancar.', 'Capek, banyak lembur.', 'Ketemu teman lama.', 'Hari biasa saja.', 'Akhirnya olahraga lagi.']) };
    if (i % 7 === 0) h.weight[k] = Math.round((63 - (20 - i) * 0.05) * 10) / 10;
  }
  h.streaks.push({ id: 's1', name: 'Tanpa begadang', start: today - 6 * K.DAY, best: 11, sample: true });
  d.sampleKeys = keys;
};
K.unsample = () => {
  const d = K.d;
  d.tx = d.tx.filter(t => !t.sample);
  d.goals = d.goals.filter(x => !x.sample); d.bills = d.bills.filter(x => !x.sample); d.debts = d.debts.filter(x => !x.sample);
  d.acc = d.acc.filter(a => !a.sample || d.tx.some(t => t.acc === a.id || t.to === a.id));
  d.acc.forEach(a => { if (a.sample) delete a.sample; });
  if (d.sampleBud) { d.bud = {}; delete d.sampleBud; }
  const h = d.h; h.habits = h.habits.filter(x => !x.sample); h.streaks = h.streaks.filter(x => !x.sample);
  h.supp = h.supp.filter(x => !x.sample);
  (d.sampleKeys || []).forEach(k => { delete h.water[k]; delete h.sleep[k]; delete h.journal[k]; delete h.weight[k]; delete h.move[k]; delete h.suppDays[k]; }); delete d.sampleKeys;
};
})();
