/* Kantong: beranda, transaksi, anggaran dan laporan. */
(function () {
'use strict';
const K = window.K, { esc } = K;

/* ===== jatah aman dipakai sampai gajian ===== */
K.billsBefore = end => K.d.bills.reduce((s, b) => { let n = b.next, i = 0; while (n < end && i++ < 60) { s += b.amt; n = b.every === 'minggu' ? n + 7 * K.DAY : K.addMonths(n, b.every === 'tahun' ? 12 : 1); } return s; }, 0);
K.allow = () => {
  const p = K.period(0), now = Date.now(), today = K.sod(now), left = Math.max(1, Math.round((p[1] - today) / K.DAY));
  const todaySpend = K.spend([today, today + K.DAY]);
  const cash = K.d.acc.filter(a => !a.off && a.kind !== 'kredit').reduce((s, a) => s + K.bal(a.id), 0);
  const bills = K.billsBefore(p[1]);
  const byBal = cash - bills + todaySpend;
  const budIds = Object.keys(K.d.bud).filter(id => K.d.bud[id] > 0 && id !== 'tab' && id !== 'up');
  let base = byBal, how = 'saldo';
  if (budIds.length) {
    const before = [p[0], today];
    const room = budIds.reduce((s, id) => s + Math.max(0, K.d.bud[id] - K.spend(before, id)), 0);
    if (room < byBal) { base = room; how = 'anggaran'; }
  }
  const daily = Math.max(0, base) / left;
  return { daily, left, todaySpend, rest: daily - todaySpend, how, bills, end: p[1] };
};

/* ===== beranda ===== */
/* bagian uang di halaman Hari ini: ringkasan, tagihan, anggaran, catatan, transaksi terakhir */
K.moneyHome = () => {
  const d = K.d, p = K.period(0), a = K.allow();
  const inc = K.income(p), sp = K.spend(p), sv = K.saved(p);
  const used = a.daily > 0 ? Math.min(1, a.todaySpend / a.daily) : (a.todaySpend > 0 ? 1 : 0);
  const soon = d.bills.filter(b => b.next <= Date.now() + 7 * K.DAY).sort((x, y) => x.next - y.next);
  const dues = d.debts.filter(x => K.debtLeft(x) > 0 && x.due && x.due <= Date.now() + 7 * K.DAY);
  const warn = Object.keys(d.bud).filter(id => d.bud[id] > 0).map(id => ({ c: K.cat(id), b: d.bud[id], s: id === 'tab' ? K.saved(p) : K.spend(p, id) })).filter(x => x.s / x.b >= 0.8 && x.c.id !== 'tab').sort((x, y) => y.s / y.b - x.s / x.b).slice(0, 3);
  const recent = d.tx.slice().sort((x, y) => y.t - x.t).slice(0, 5);
  const endTxt = K.dfmt(a.end - K.DAY, { day: 'numeric', month: 'long' });
  return `<section class="stats" aria-label="Periode ini">
    <div class="stat"><span class="stat__l">Saldo semua dompet</span><span class="stat__v num">${K.rp(K.total())}</span></div>
    <div class="stat"><span class="stat__l">Masuk periode ini</span><span class="stat__v num">${K.rp(inc)}</span></div>
    <div class="stat"><span class="stat__l">Keluar periode ini</span><span class="stat__v num">${K.rp(sp)}</span></div>
    <div class="stat"><span class="stat__l">Ditabung</span><span class="stat__v num">${K.rp(sv)}</span></div>
  </section>
  <div class="cols">
    <div class="col">
      ${soon.length || dues.length ? `<section class="block"><div class="block__head"><h2>Segera dibayar</h2><a href="#/lainnya/tagihan">Semua tagihan</a></div><ul class="rows">
        ${soon.map(b => `<li class="row"><span class="ico" aria-hidden="true">${K.I[K.cat(b.cat).ic] || K.I.titik}</span><span class="row__main"><span class="row__t">${esc(b.name)}</span><span class="row__s ${b.next < K.sod(Date.now()) ? 'neg' : ''}">${K.dueText(b.next)}</span></span><span class="row__v num">${K.rp(b.amt)}</span><button type="button" class="btn btn--s" data-act="bill-pay" data-id="${b.id}">Bayar</button></li>`).join('')}
        ${dues.map(x => `<li class="row"><span class="ico" aria-hidden="true">${K.I.tukar}</span><span class="row__main"><span class="row__t">${x.dir === 'utang' ? 'Bayar utang ke ' : 'Tagih '}${esc(x.who)}</span><span class="row__s">${K.dueText(x.due)}</span></span><span class="row__v num">${K.rp(K.debtLeft(x))}</span><a class="btn btn--s" href="#/lainnya/utang">Buka</a></li>`).join('')}
      </ul></section>` : ''}
      ${warn.length ? `<section class="block"><div class="block__head"><h2>Anggaran hampir habis</h2><a href="#/anggaran">Semua anggaran</a></div><ul class="rows">${warn.map(x => `<li class="row">${K.catIco(x.c)}<span class="row__main"><span class="row__t">${esc(x.c.name)}</span><span class="row__s ${x.s > x.b ? 'neg' : ''}">${x.s > x.b ? 'Lewat ' + K.rp(x.s - x.b) : 'Sisa ' + K.rp(x.b - x.s)}</span></span><span class="row__v num">${K.pct(x.s / x.b * 100)}</span></li>`).join('')}</ul></section>` : ''}
      ${K.insights(p)}
    </div>
    <div class="col">
      <section class="block"><div class="block__head"><h2>Terakhir dicatat</h2>${recent.length ? '<a href="#/transaksi">Semua transaksi</a>' : ''}</div>
      ${recent.length ? `<ul class="rows">${recent.map(K.txRow).join('')}</ul>` : K.empty('Belum ada catatan', 'Mulai dari pengeluaran terakhirmu hari ini. Satu catatan butuh kurang dari sepuluh detik.', '<button type="button" class="btn" data-act="tx-new">Catat pengeluaran</button>')}
      </section>
      <section class="block"><div class="block__head"><h2>Dompet</h2><a href="#/lainnya/dompet">Atur dompet</a></div><ul class="rows">${d.acc.filter(x => !x.off).map(x => `<li class="row"><span class="ico" aria-hidden="true">${K.I[x.kind] || K.I.tunai}</span><span class="row__main"><span class="row__t">${esc(x.name)}</span><span class="row__s">${K.KIND[x.kind]}</span></span><span class="row__v num ${K.bal(x.id) < 0 ? 'neg' : ''}">${K.rp(K.bal(x.id))}</span></li>`).join('')}</ul></section>
    </div>
  </div>`;
};
K.dueText = t => { const n = Math.round((K.sod(t) - K.sod(Date.now())) / K.DAY); return n < 0 ? `Lewat ${-n} hari` : n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : `${K.dfmt(t, { weekday: 'long', day: 'numeric', month: 'short' })}, ${n} hari lagi`; };

/* catatan dari datamu sendiri, tanpa angka karangan */
K.insights = p => {
  const out = [], now = Date.now(), dayN = Math.floor((K.sod(now) - p[0]) / K.DAY) + 1, prev = K.period(-1);
  const sp = K.spend(p), prevSame = K.spend([prev[0], prev[0] + dayN * K.DAY]);
  if (sp > 0 && prevSame > 0) { const ch = (sp / prevSame - 1) * 100; if (Math.abs(ch) >= 5) out.push(`Pengeluaranmu sampai hari ke-${dayN} periode ini <strong>${ch > 0 ? 'lebih tinggi' : 'lebih rendah'} ${K.pct(Math.abs(ch))}</strong> dari periode lalu di hari yang sama.`); else out.push(`Pengeluaranmu sampai hari ke-${dayN} periode ini hampir sama dengan periode lalu di hari yang sama.`); }
  const by = {}; K.inP(p, t => t.type === 'out' && t.cat !== 'up' && t.cat !== 'tab').forEach(t => { by[t.cat] = (by[t.cat] || 0) + t.amt; });
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  if (top && sp > 0) out.push(`Paling banyak untuk <strong>${esc(K.cat(top[0]).name.toLowerCase())}</strong>: ${K.rp(top[1])}, ${K.pct(top[1] / sp * 100)} dari pengeluaran periode ini.`);
  const small = K.inP(p, t => t.type === 'out' && t.cat !== 'up' && t.cat !== 'tab' && t.amt <= 25000);
  if (small.length >= 8) out.push(`Ada ${small.length} jajan kecil di bawah Rp25.000 periode ini, totalnya ${K.rp(small.reduce((a, t) => a + t.amt, 0))}.`);
  const inc = K.income(p); if (inc > 0) { const r = (inc - sp) / inc * 100; out.push(r >= 0 ? `Dari uang masuk periode ini, ${K.pct(r)} belum terpakai.` : `Pengeluaran periode ini sudah melebihi uang masuk sebesar ${K.rp(sp - inc)}.`); }
  return out.length ? `<section class="block"><div class="block__head"><h2>Catatan untukmu</h2></div><ul class="notes">${out.map(x => `<li>${x}</li>`).join('')}</ul></section>` : '';
};

/* ===== baris transaksi ===== */
K.txRow = t => {
  const c = t.type === 'move' ? { ic: 'tukar', name: 'Pindah dana' } : K.cat(t.cat);
  const title = t.note || c.name, sub = t.type === 'move' ? `${K.acc(t.acc).name} ke ${K.acc(t.to).name}` : `${c.name}, ${K.acc(t.acc).name}${t.via ? ', ' + t.via : ''}`;
  const v = t.type === 'in' ? K.rp(t.amt, { sign: true }) : t.type === 'out' ? '−' + K.rp(t.amt).replace('−', '') : K.rp(t.amt);
  return `<li><button type="button" class="row row--btn" data-act="tx-open" data-id="${t.id}">${K.catIco(c)}<span class="row__main"><span class="row__t">${esc(title)}</span><span class="row__s">${esc(sub)}</span></span><span class="row__v num ${t.type === 'in' ? 'pos' : ''}">${v}</span></button></li>`;
};

/* ===== transaksi ===== */
K.txFilter = q => {
  const p = K.period(+q.get('p') || 0), s = (q.get('q') || '').toLowerCase(), tipe = q.get('tipe') || '', kat = q.get('kat') || '', dom = q.get('dompet') || '', hari = q.get('hari') || '';
  return { p, list: K.inP(p, t => (!tipe || t.type === tipe) && (!kat || t.cat === kat) && (!dom || t.acc === dom || t.to === dom) && (!hari || K.day(t.t) === hari) && (!s || ((t.note || '') + ' ' + (t.type === 'move' ? 'pindah' : K.cat(t.cat).name) + ' ' + K.acc(t.acc).name + ' ' + t.amt).toLowerCase().includes(s))).sort((a, b) => b.t - a.t) };
};
K.V.transaksi = q => {
  const off = +q.get('p') || 0, cal = q.get('lihat') === 'kalender', { p, list } = K.txFilter(q);
  const inS = list.filter(t => t.type === 'in').reduce((a, t) => a + t.amt, 0), outS = list.filter(t => t.type === 'out').reduce((a, t) => a + t.amt, 0);
  const any = !!(q.get('q') || q.get('tipe') || q.get('kat') || q.get('dompet') || q.get('hari'));
  const opts = (arr, cur) => arr.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const groups = {}; list.forEach(t => { (groups[K.day(t.t)] = groups[K.day(t.t)] || []).push(t); });
  return `<div class="page-head"><h1>Transaksi</h1><div class="page-head__acts"><button type="button" class="btn" data-act="np-open">${K.I.paste}Tempel notifikasi</button></div></div>
  ${K.pnav(K.plabel(p), off)}
  <form class="filters" id="ff" role="search" aria-label="Saring transaksi">
    <label class="field field--search" for="f-q"><span class="sr">Cari</span><span class="field__ico" aria-hidden="true">${K.I.search}</span><input class="in" id="f-q" name="q" type="search" placeholder="Cari catatan, kategori atau jumlah" value="${esc(q.get('q') || '')}" autocomplete="off"></label>
    <label class="field" for="f-tipe"><span class="sr">Jenis</span><select class="in" id="f-tipe" name="tipe">${opts([['', 'Semua jenis'], ['out', 'Keluar'], ['in', 'Masuk'], ['move', 'Pindah dana']], q.get('tipe') || '')}</select></label>
    <label class="field" for="f-kat"><span class="sr">Kategori</span><select class="in" id="f-kat" name="kat">${opts([['', 'Semua kategori']].concat(K.d.cat.filter(c => !c.off).map(c => [c.id, c.name + (c.kind === 'in' ? ' (masuk)' : '')])), q.get('kat') || '')}</select></label>
    <label class="field" for="f-dompet"><span class="sr">Dompet</span><select class="in" id="f-dompet" name="dompet">${opts([['', 'Semua dompet']].concat(K.d.acc.map(a => [a.id, a.name])), q.get('dompet') || '')}</select></label>
    <div class="seg" role="group" aria-label="Tampilan"><button type="button" class="seg__b" data-act="tx-view" data-v="" aria-pressed="${!cal}">${K.I.daftar}Daftar</button><button type="button" class="seg__b" data-act="tx-view" data-v="kalender" aria-pressed="${cal}">${K.I.cal}Kalender</button></div>
  </form>
  <p class="sumline"><span>Masuk <strong class="num pos">${K.rp(inS)}</strong></span><span>Keluar <strong class="num">${K.rp(outS)}</strong></span><span>${list.length} catatan</span>${any ? '<button type="button" class="link" data-act="tx-clear">Hapus saringan</button>' : ''}</p>
  ${cal ? K.calendar(p, q) : ''}
  ${list.length ? Object.entries(groups).map(([day, ts]) => { const net = ts.reduce((a, t) => a + (t.type === 'in' ? t.amt : t.type === 'out' ? -t.amt : 0), 0); return `<section class="day"><h2 class="day__h"><span>${esc(K.dlong(ts[0].t))}</span><span class="num ${net > 0 ? 'pos' : ''}">${net ? K.rp(net, { sign: true }) : ''}</span></h2><ul class="rows">${ts.map(K.txRow).join('')}</ul></section>`; }).join('')
    : any ? K.empty('Tidak ada yang cocok', 'Tidak ada transaksi yang cocok dengan saringan ini di periode ini.', '<button type="button" class="btn" data-act="tx-clear">Hapus saringan</button>')
    : K.empty('Belum ada transaksi di periode ini', 'Catat pengeluaran atau pemasukan pertamamu, atau tempel teks notifikasi dari aplikasi bank.', '<button type="button" class="btn" data-act="tx-new">Catat transaksi</button>')}`;
};
K.calendar = (p, q) => {
  const sel = q.get('hari') || '', first = new Date(p[0]), cells = [], lead = (first.getDay() + 6) % 7;
  const outBy = {}, inBy = {}; K.inP(p).forEach(t => { const k = K.day(t.t); if (t.type === 'out' && t.cat !== 'up') outBy[k] = (outBy[k] || 0) + t.amt; if (t.type === 'in' && t.cat !== 'up') inBy[k] = (inBy[k] || 0) + t.amt; });
  const max = Math.max(1, ...Object.values(outBy));
  for (let i = 0; i < lead; i++) cells.push('<div class="cal__c cal__c--x" aria-hidden="true"></div>');
  for (let t = p[0]; t < p[1]; t = K.sod(t + K.DAY * 1.5)) {
    const k = K.day(t), o = outBy[k] || 0, n = inBy[k] || 0, today = k === K.day(Date.now());
    cells.push(`<button type="button" class="cal__c${today ? ' is-today' : ''}" data-act="cal-day" data-d="${k}" aria-pressed="${sel === k}" aria-label="${esc(K.dlong(t))}, keluar ${K.rp(o)}${n ? ', masuk ' + K.rp(n) : ''}"><span class="cal__n">${new Date(t).getDate()}</span>${o ? `<span class="cal__v num">${K.short(o)}</span><span class="cal__bar" style="transform:scaleX(${(o / max).toFixed(3)})"></span>` : ''}${n ? `<span class="cal__in num">+${K.short(n)}</span>` : ''}</button>`);
  }
  return `<div class="cal" role="group" aria-label="Kalender pengeluaran"><div class="cal__w" aria-hidden="true">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal__g">${cells.join('')}</div></div>`;
};
K.short = n => { if (K.d.hide) return '•••'; n = Math.abs(n); return n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + 'jt' : n >= 1e3 ? Math.round(n / 1e3) + 'rb' : String(Math.round(n)); };
K.A['tx-view'] = el => K.setQ({ lihat: el.dataset.v, hari: '' });
K.A['cal-day'] = el => K.setQ({ hari: K.route().q.get('hari') === el.dataset.d ? '' : el.dataset.d });
K.A['tx-clear'] = () => K.setQ({ q: '', tipe: '', kat: '', dompet: '', hari: '' });
let qTimer = null;
K.onInput = e => {
  if (e.target.id === 'f-q') { clearTimeout(qTimer); const v = e.target.value; qTimer = setTimeout(() => { K.setQ({ q: v }); K.after = null; const i = K.$('#f-q'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 250); }
  if (e.target.id === 'f-amt') K.amtHint();
  if (e.target.closest && e.target.closest('#budf')) K.budLive();
  if (e.target.id === 'f-ntext') K.NP.preview();
  if (K.onInputMore) K.onInputMore(e);
};
K.onChange = e => {
  if (['f-tipe', 'f-kat', 'f-dompet'].includes(e.target.id)) K.setQ({ [e.target.name]: e.target.value });
  if (e.target.name === 'type' && e.target.closest('#txf')) K.txType(e.target.value);
  if (e.target.closest && e.target.closest('#np-list')) K.NP.sync();
  if (K.onChangeMore) K.onChangeMore(e);
};

/* ===== formulir transaksi ===== */
K.A['tx-new'] = el => K.txForm(null, el && el.dataset ? { type: el.dataset.type } : {});
K.A['tx-open'] = el => K.txForm(el.dataset.id);
K.txForm = (id, pre = {}) => {
  const t = id ? K.d.tx.find(x => x.id === id) : null;
  if (!t && K.full()) return K.A.activate();
  const last = K.d.tx.slice().sort((a, b) => b.t - a.t)[0];
  const v = t || { type: pre.type || 'out', amt: pre.amt || '', cat: pre.cat || '', acc: pre.acc || (last && last.acc) || K.d.acc[0].id, to: '', note: pre.note || '', t: Date.now(), fee: '', via: pre.via || '' };
  const notes = [...new Set(K.d.tx.slice().sort((a, b) => b.t - a.t).map(x => x.note).filter(Boolean))].slice(0, 30);
  const accOpts = K.d.acc.filter(a => !a.off || a.id === v.acc || a.id === v.to).map(a => [a.id, a.name]);
  K.sheet(t ? 'Ubah transaksi' : 'Catat transaksi', `<form id="txf" class="stack" novalidate data-id="${t ? t.id : ''}">
    <fieldset class="seg seg--full"><legend class="sr">Jenis</legend>${[['out', 'Keluar'], ['in', 'Masuk'], ['move', 'Pindah dana']].map(([k, l]) => `<label class="seg__b"><input type="radio" name="type" value="${k}" ${v.type === k ? 'checked' : ''}>${l}</label>`).join('')}</fieldset>
    ${!t && K.quickBar ? K.quickBar() : ''}
    ${K.field('amt', 'Jumlah', v.amt ? K.nf(v.amt) : '', { mode: 'decimal', money: true, req: true, ph: '0', help: 'Bisa ditulis 25rb, 1,5jt atau 12000+8000.' })}
    <div id="tx-cat">${K.catPick(v.type, v.cat)}</div>
    <div class="grid2" id="tx-acc">${K.accPick(v, accOpts)}</div>
    ${K.viaPick ? K.viaPick(v) : ''}
    ${K.field('t', 'Tanggal dan jam', K.local(v.t), { type: 'datetime-local' })}
    <label class="field" for="f-note"><span>Catatan</span><input class="in" id="f-note" name="note" value="${esc(v.note)}" list="notes" autocomplete="off" placeholder="Misalnya: makan siang di warteg" aria-describedby="h-note"><small id="h-note" class="help"></small></label>
    <datalist id="notes">${notes.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    ${t ? '' : `<label class="check" id="tx-qsave"${v.type === 'move' ? ' hidden' : ''}><input type="checkbox" name="qsave"> Simpan juga sebagai isi cepat</label>`}
    ${t ? '' : `<label class="check" id="tx-rep"${v.type === 'move' ? ' hidden' : ''}><input type="checkbox" name="rep"> Ulangi otomatis tiap bulan di tanggal ini</label>`}
  </form>`, `${t ? '<button type="button" class="btn btn--ghost-danger" data-act="tx-del" data-id="' + t.id + '">Hapus</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="txf" class="btn btn--primary">Simpan</button>`, { name: 'tx', focus: '#f-amt' });
};
K.catPick = (type, cur) => {
  if (type === 'move') return '';
  const cs = K.cats(type).concat(K.d.cat.filter(c => c.kind === 'any'));
  const sel = cur && cs.some(c => c.id === cur) ? cur : '';
  return `<fieldset class="chips"><legend>Kategori</legend><div class="chips__g">${cs.map(c => `<label class="chip"><input type="radio" name="cat" value="${c.id}" ${c.id === sel ? 'checked' : ''}>${K.catIco(c, 'ico--s')}<span>${esc(c.name)}</span></label>`).join('')}</div><small id="h-cat" class="help"></small></fieldset>`;
};
K.accPick = (v, opts) => v.type === 'move'
  ? K.field('acc', 'Dari dompet', v.acc, { type: 'select', opts }) + K.field('to', 'Ke dompet', v.to || (opts.find(o => o[0] !== v.acc) || [''])[0], { type: 'select', opts }) + K.field('fee', 'Biaya admin', v.fee ? K.nf(v.fee) : '', { mode: 'numeric', money: true, ph: '0', help: 'Misalnya biaya transfer antarbank.' })
  : K.field('acc', v.type === 'in' ? 'Masuk ke dompet' : 'Dibayar dari dompet', v.acc, { type: 'select', opts });
K.txType = type => {
  const f = K.$('#txf'), acc = K.$('#f-acc') ? K.$('#f-acc').value : K.d.acc[0].id;
  K.$('#tx-cat').innerHTML = K.catPick(type, '');
  K.$('#tx-acc').innerHTML = K.accPick({ type, acc, to: '', fee: '' }, K.d.acc.filter(a => !a.off).map(a => [a.id, a.name]));
  ['#tx-rep', '#tx-qsave', '#tx-via'].forEach(q => { const e = K.$(q); if (e) e.hidden = type === 'move'; });
  f.dataset.type = type;
};
K.amtHint = () => { const i = K.$('#f-amt'), h = K.$('#h-amt'); if (!i || !h) return; const raw = i.value, n = K.num(raw); h.classList.remove('err'); h.textContent = !raw ? 'Bisa ditulis 25rb, 1,5jt atau 12000+8000.' : isFinite(n) && n > 0 ? (/[+\-*/xrbkjt]/i.test(raw.replace(/^[\d.,]+$/, '')) ? '= ' + K.rp(n, { show: true }) : '') : 'Angkanya belum terbaca.'; };
K.A['submit:txf'] = (f, el) => {
  const id = el.dataset.id, amt = K.money(f.amt);
  if (!(amt > 0)) return K.invalid('amt', 'Isi jumlahnya, misalnya 25000 atau 25rb.');
  if (f.type !== 'move' && !f.cat) { const h = K.$('#h-cat'); if (h) { h.textContent = 'Pilih kategorinya.'; h.classList.add('err'); } const c = K.$('#txf input[name=cat]'); if (c) c.focus(); return; }
  if (f.type === 'move' && f.acc === f.to) return K.invalid('to', 'Pilih dompet tujuan yang lain.');
  const fee = f.type === 'move' ? K.money(f.fee || '0') : 0; if (!isFinite(fee) || fee < 0) return K.invalid('fee', 'Tulis angka saja.');
  const t = f.t ? +new Date(f.t) : Date.now();
  const rec = { type: f.type, amt, cat: f.type === 'move' ? '' : f.cat, acc: f.acc, to: f.type === 'move' ? f.to : '', note: f.note || '', t: isFinite(t) ? t : Date.now(), fee: fee || 0, via: f.type === 'move' ? '' : (f.via || '') };
  if (id) { const x = K.d.tx.find(y => y.id === id); Object.assign(x, rec); delete x.sample; }
  else {
    if (K.full()) return K.A.activate();
    K.d.tx.push(Object.assign({ id: K.uid() }, rec));
    if (f.rep && f.type !== 'move') K.d.bills.push({ id: K.uid(), name: rec.note || K.cat(rec.cat).name, amt, cat: rec.cat, acc: rec.acc, every: 'bulan', next: K.addMonths(rec.t, 1), auto: true, kind: rec.type });
  }
  K.save(); K.close(); K.render(); K.toast(id ? 'Perubahan disimpan.' : f.rep ? 'Tercatat, dan akan dicatat lagi tiap bulan.' : 'Tercatat.');
};
K.A['tx-del'] = el => {
  const i = K.d.tx.findIndex(x => x.id === el.dataset.id); if (i < 0) return;
  const [x] = K.d.tx.splice(i, 1); K.save(); K.close(); K.render();
  K.toast('Transaksi dihapus.', () => { K.d.tx.push(x); K.save(); K.render(); });
};

/* ===== anggaran ===== */
K.V.anggaran = q => {
  const off = +q.get('p') || 0, p = K.period(off), d = K.d, now = Date.now();
  const ids = Object.keys(d.bud).filter(id => d.bud[id] > 0 && K.d.cat.some(c => c.id === id));
  const elapsed = Math.min(1, Math.max(0, (Math.min(now, p[1]) - p[0]) / (p[1] - p[0])));
  const rows = ids.map(id => ({ c: K.cat(id), b: d.bud[id], s: id === 'tab' ? K.saved(p) : K.spend(p, id) })).sort((a, b) => b.s / b.b - a.s / a.b);
  const tb = rows.filter(r => r.c.id !== 'tab').reduce((a, r) => a + r.b, 0), ts = rows.filter(r => r.c.id !== 'tab').reduce((a, r) => a + r.s, 0);
  const other = {}; K.inP(p, t => t.type === 'out' && t.cat !== 'up' && !ids.includes(t.cat)).forEach(t => { other[t.cat] = (other[t.cat] || 0) + t.amt; });
  const left = Math.max(1, Math.round((p[1] - K.sod(now)) / K.DAY));
  const bar = r => { const f = r.s / r.b, over = f > 1; return `<li class="bud${over ? ' is-over' : ''}">${K.catIco(r.c)}<div class="bud__main"><div class="bud__top"><span class="bud__n">${esc(r.c.name)}</span><span class="num">${K.rp(r.s)} <span class="muted">dari ${K.rp(r.b)}</span></span></div>
    <div class="track" role="img" aria-label="${esc(r.c.name)} terpakai ${K.pct(f * 100)}"><span class="track__fill" style="transform:scaleX(${Math.min(1, f).toFixed(3)})"></span>${off === 0 ? `<span class="track__pace" style="left:${(elapsed * 100).toFixed(1)}%" title="Seharusnya terpakai sampai hari ini"></span>` : ''}</div>
    <div class="bud__bot"><span class="${over ? 'neg' : ''}">${over ? 'Lewat ' + K.rp(r.s - r.b) : r.c.id === 'tab' ? 'Kurang ' + K.rp(r.b - r.s) + ' lagi' : 'Sisa ' + K.rp(r.b - r.s)}</span>${off === 0 && !over && r.c.id !== 'tab' ? `<span class="muted">${K.rp((r.b - r.s) / left)} per hari</span>` : ''}</div></div></li>`; };
  return `<div class="page-head"><h1>Anggaran</h1><div class="page-head__acts"><button type="button" class="btn" data-act="bud-edit">Atur anggaran</button></div></div>
  ${K.pnav(K.plabel(p), off)}
  ${ids.length ? `<section class="stats stats--3"><div class="stat"><span class="stat__l">Anggaran belanja</span><span class="stat__v num">${K.rp(tb)}</span></div><div class="stat"><span class="stat__l">Terpakai</span><span class="stat__v num">${K.rp(ts)}</span></div><div class="stat"><span class="stat__l">${ts > tb ? 'Lewat' : 'Sisa'}${off === 0 ? `, ${left} hari lagi` : ''}</span><span class="stat__v num ${ts > tb ? 'neg' : ''}">${K.rp(Math.abs(tb - ts))}</span></div></section>
  ${off === 0 ? '<p class="small muted legend"><span class="legend__pace" aria-hidden="true"></span>Garis tegak di tiap batang menandai berapa yang wajar terpakai sampai hari ini.</p>' : ''}
  <ul class="buds">${rows.map(bar).join('')}</ul>
  ${Object.keys(other).length ? `<section class="block"><div class="block__head"><h2>Tanpa anggaran</h2></div><ul class="rows">${Object.entries(other).sort((a, b) => b[1] - a[1]).map(([id, s]) => `<li class="row">${K.catIco(K.cat(id))}<span class="row__main"><span class="row__t">${esc(K.cat(id).name)}</span></span><span class="row__v num">${K.rp(s)}</span></li>`).join('')}</ul></section>` : ''}`
    : K.empty('Belum ada anggaran', 'Tentukan batas untuk tiap kategori, misalnya makan Rp1.500.000 sebulan. Kantong lalu menghitung sisa dan jatah harianmu sampai gajian.', '<button type="button" class="btn" data-act="bud-edit">Atur anggaran</button>')}`;
};
K.avg3 = id => { let s = 0, n = 0; for (let i = 1; i <= 3; i++) { const p = K.period(-i); if (K.inP(p).length) { s += id === 'tab' ? K.saved(p) : K.spend(p, id); n++; } } return n ? s / n : 0; };
K.A['bud-edit'] = () => {
  const cs = K.cats('out'), inc = K.d.budInc || K.income(K.period(-1)) || K.income(K.period(0)) || '';
  K.sheet('Atur anggaran', `<form id="budf" class="stack" novalidate>
    ${K.field('inc', 'Perkiraan uang masuk per periode', inc ? K.nf(inc) : '', { mode: 'numeric', money: true, help: 'Untuk membandingkan total anggaran dengan pemasukan.' })}
    <div class="row-btns"><button type="button" class="btn btn--s" data-act="bud-avg">Isi dari rata-rata 3 periode lalu</button><button type="button" class="btn btn--s" data-act="bud-503020">Bagi 50/30/20</button></div>
    <p class="small muted">50/30/20 membagi pemasukan: 50% kebutuhan, 30% keinginan, 20% tabungan. Bagian tiap kelompok dibagi rata ke kategorinya, lalu bisa kamu ubah.</p>
    <div class="budrows">${cs.map(c => `<label class="budrow" for="f-b-${c.id}">${K.catIco(c, 'ico--s')}<span>${esc(c.name)}<small class="muted">${K.GRP[c.grp] || ''}</small></span><span class="money-in"><span class="money-in__rp" aria-hidden="true">Rp</span><input class="in in--money" id="f-b-${c.id}" name="b-${c.id}" inputmode="numeric" placeholder="0" value="${K.d.bud[c.id] ? K.nf(K.d.bud[c.id]) : ''}" autocomplete="off"></span></label>`).join('')}</div>
    <p class="budsum" id="budsum" aria-live="polite"></p>
  </form>`, `<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="budf" class="btn btn--primary">Simpan anggaran</button>`, { name: 'bud', wide: true });
  K.budLive();
};
K.budLive = () => {
  const f = K.$('#budf'); if (!f) return; let tot = 0, tab = 0;
  K.$$('[name^="b-"]', f).forEach(i => { const n = K.num(i.value); if (n > 0) { tot += n; if (i.name === 'b-tab') tab += n; } });
  const inc = K.num(K.$('#f-inc').value), out = K.$('#budsum');
  out.innerHTML = `Total <strong class="num">${K.rp(tot, { show: true })}</strong>${inc > 0 ? `, ${tot > inc ? `<span class="neg">lebih ${K.rp(tot - inc, { show: true })} dari pemasukan</span>` : `sisa ${K.rp(inc - tot, { show: true })} belum dibagi`}` : ''}${tab ? `. Tabungan ${inc > 0 ? K.pct(tab / inc * 100) + ' dari pemasukan' : K.rp(tab, { show: true })}` : ''}.`;
};
K.A['bud-avg'] = () => { let n = 0; K.cats('out').forEach(c => { const a = K.avg3(c.id); if (a > 0) { K.$('#f-b-' + c.id).value = K.nf(Math.ceil(a / 10000) * 10000); n++; } }); K.budLive(); K.toast(n ? `Terisi dari rata-rata ${n} kategori.` : 'Belum ada catatan periode lalu untuk dirata-rata.'); };
K.A['bud-503020'] = () => {
  const inc = K.num(K.$('#f-inc').value); if (!(inc > 0)) return K.invalid('inc', 'Isi perkiraan uang masuk dulu.');
  const share = { butuh: 0.5, mau: 0.3, tabung: 0.2 }, cs = K.cats('out');
  Object.keys(share).forEach(g => { const gc = cs.filter(c => c.grp === g); gc.forEach(c => { K.$('#f-b-' + c.id).value = K.nf(Math.floor(inc * share[g] / gc.length / 10000) * 10000); }); });
  K.budLive();
};
K.A['submit:budf'] = f => {
  const bud = {}; for (const [k, v] of Object.entries(f)) { if (!k.startsWith('b-') || !v) continue; const n = K.num(v); if (!(n >= 0)) return K.invalid(k, 'Tulis angka saja.'); if (n > 0) bud[k.slice(2)] = n; }
  K.d.bud = bud; const inc = K.num(f.inc); K.d.budInc = inc > 0 ? inc : 0; K.save(); K.close(); K.render(); K.toast('Anggaran disimpan.');
};

/* ===== laporan ===== */
K.V.laporan = q => {
  const off = +q.get('p') || 0, p = K.period(off), pp = K.period(off - 1);
  const inc = K.income(p), sp = K.spend(p), sv = K.saved(p), fee = K.fees(p), rest = inc - sp - sv;
  const by = {}; K.inP(p, t => t.type === 'out' && t.cat !== 'up' && t.cat !== 'tab').forEach(t => { by[t.cat] = (by[t.cat] || 0) + t.amt; });
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
  const top = rows.slice(0, 5), restSum = rows.slice(5).reduce((a, r) => a + r[1], 0);
  const segs = top.map(([id, v], i) => ({ n: K.cat(id).name, v, k: i })).concat(restSum ? [{ n: 'Kategori lain', v: restSum, k: 5 }] : []);
  const hist = Array.from({ length: 6 }, (_, i) => { const pr = K.period(off - 5 + i); return { p: pr, inc: K.income(pr), out: K.spend(pr) + K.saved(pr) }; });
  const max = Math.max(1, ...hist.map(h => Math.max(h.inc, h.out)));
  const W = 560, H = 180, bw = 26, gap = (W - 6 * 2 * bw) / 6;
  const ticks = [0, 0.5, 1].map(f => ({ y: H - 24 - f * (H - 40), v: max * f }));
  const chart = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="ch-t"><title id="ch-t">Uang masuk dan keluar enam periode terakhir</title>
    ${ticks.map(t => `<line x1="0" x2="${W}" y1="${t.y}" y2="${t.y}" class="chart__grid"/><text x="0" y="${t.y - 4}" class="chart__ax">${K.d.hide ? '' : K.short(t.v)}</text>`).join('')}
    ${hist.map((h, i) => { const x = gap / 2 + i * (2 * bw + gap), hi = h.inc / max * (H - 40), ho = h.out / max * (H - 40); return `<rect x="${x}" y="${H - 24 - hi}" width="${bw - 2}" height="${Math.max(0, hi)}" class="chart__in"/><rect x="${x + bw}" y="${H - 24 - ho}" width="${bw - 2}" height="${Math.max(0, ho)}" class="chart__out"/><text x="${x + bw}" y="${H - 6}" text-anchor="middle" class="chart__ax">${esc(new Date(h.p[0]).toLocaleDateString('id-ID', { month: 'short' }))}</text>`; }).join('')}</svg>`;
  const prevBy = {}; K.inP(pp, t => t.type === 'out' && t.cat !== 'up' && t.cat !== 'tab').forEach(t => { prevBy[t.cat] = (prevBy[t.cat] || 0) + t.amt; });
  const debts = K.d.debts.filter(x => K.debtLeft(x) > 0), piut = debts.filter(x => x.dir === 'piutang').reduce((a, x) => a + K.debtLeft(x), 0), utang = debts.filter(x => x.dir === 'utang').reduce((a, x) => a + K.debtLeft(x), 0);
  const kartu = K.d.acc.filter(a => a.kind === 'kredit').reduce((a, x) => a + Math.min(0, K.bal(x.id)), 0);
  const kas = K.d.acc.filter(a => a.kind !== 'kredit').reduce((a, x) => a + K.bal(x.id), 0);
  return `<div class="page-head"><h1>Laporan</h1><div class="page-head__acts"><button type="button" class="btn" data-act="csv" data-p="${off}">${K.I.unduh}Unduh CSV</button></div></div>
  ${K.pnav(K.plabel(p), off)}
  <section class="stats"><div class="stat"><span class="stat__l">Masuk</span><span class="stat__v num">${K.rp(inc)}</span></div><div class="stat"><span class="stat__l">Keluar</span><span class="stat__v num">${K.rp(sp)}</span></div><div class="stat"><span class="stat__l">Ditabung</span><span class="stat__v num">${K.rp(sv)}</span></div><div class="stat"><span class="stat__l">Sisa</span><span class="stat__v num ${rest < 0 ? 'neg' : ''}">${K.rp(rest)}</span></div></section>
  ${inc > 0 ? `<p class="small muted">Kamu menyisihkan ${K.pct(Math.max(0, (inc - sp) / inc * 100))} dari uang masuk periode ini${fee ? `. Biaya admin transfer ${K.rp(fee)}` : ''}.</p>` : ''}
  <div class="cols">
  <section class="block col"><div class="block__head"><h2>Ke mana uangmu pergi</h2></div>
    ${rows.length ? `<div class="stack-bar" role="img" aria-label="Bagian tiap kategori dari pengeluaran">${segs.map(s => `<span class="stack-bar__s k${s.k}" style="flex-grow:${s.v}"></span>`).join('')}</div>
    <table class="tbl"><thead><tr><th scope="col">Kategori</th><th scope="col" class="r">Jumlah</th><th scope="col" class="r">Bagian</th><th scope="col" class="r">Periode lalu</th></tr></thead><tbody>
    ${rows.map(([id, v], i) => { const pv = prevBy[id] || 0, ch = pv ? (v / pv - 1) * 100 : null; return `<tr><th scope="row"><span class="sw k${Math.min(i, 5)}" aria-hidden="true"></span>${esc(K.cat(id).name)}</th><td class="r num">${K.rp(v)}</td><td class="r num">${K.pct(v / sp * 100)}</td><td class="r num ${ch > 0 ? 'neg' : ''}">${ch == null ? 'baru' : (ch > 0 ? '+' : '') + K.pct(ch)}</td></tr>`; }).join('')}
    </tbody></table>` : K.empty('Belum ada pengeluaran', 'Laporan terisi setelah ada pengeluaran di periode ini.', '')}
  </section>
  <section class="block col"><div class="block__head"><h2>Enam periode terakhir</h2></div>
    <p class="legend small"><span class="sw sw--in" aria-hidden="true"></span>Masuk <span class="sw sw--out" aria-hidden="true"></span>Keluar dan ditabung</p>${chart}
    <h2 class="h-sub">Kekayaan bersih hari ini</h2>
    <dl class="dl"><div><dt>Uang di dompet dan rekening</dt><dd class="num">${K.rp(kas)}</dd></div>${kartu ? `<div><dt>Tagihan kartu kredit dan paylater</dt><dd class="num neg">${K.rp(kartu)}</dd></div>` : ''}${piut ? `<div><dt>Piutang belum kembali</dt><dd class="num">${K.rp(piut)}</dd></div>` : ''}${utang ? `<div><dt>Utang belum lunas</dt><dd class="num neg">${K.rp(-utang)}</dd></div>` : ''}<div class="dl__tot"><dt>Kekayaan bersih</dt><dd class="num">${K.rp(kas + kartu + piut - utang)}</dd></div></dl>
  </section></div>`;
};
K.csvOf = list => {
  const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  return '\ufeff' + [['Tanggal', 'Jam', 'Jenis', 'Kategori', 'Dompet', 'Ke dompet', 'Jumlah', 'Biaya admin', 'Catatan'].map(q).join(',')].concat(list.sort((a, b) => a.t - b.t).map(t => [K.day(t.t), K.time(t.t), { in: 'Masuk', out: 'Keluar', move: 'Pindah dana' }[t.type], t.type === 'move' ? '' : K.cat(t.cat).name, K.acc(t.acc).name, t.to ? K.acc(t.to).name : '', t.amt, t.fee || 0, t.note].map(q).join(','))).join('\r\n');
};
K.download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
K.A.csv = el => { const p = K.period(+el.dataset.p || 0), l = K.inP(p); if (!l.length) return K.toast('Belum ada transaksi di periode ini.'); K.download(`kantong-${K.day(p[0])}.csv`, K.csvOf(l), 'text/csv'); K.toast('File CSV diunduh. Bisa dibuka di Excel atau Google Sheets.'); };
})();
