/* Kantong: rencana keuangan. Beberapa pertanyaan (pemasukan, belanja bulanan, tagihan, target tabungan
   setahun, gaya menabung), lalu rencana bulanan yang bisa langsung dipakai ke Anggaran dan Target. */
(function () {
'use strict';
const K = window.K, { esc } = K;
const back = () => `<a class="back small" href="#/anggaran">${K.I.left}Anggaran</a>`;
const r10 = n => Math.max(0, Math.floor((+n || 0) / 10000) * 10000);
const up10 = n => Math.max(0, Math.ceil((+n || 0) / 10000) * 10000);
const perMonth = b => b.every === 'minggu' ? b.amt * 52 / 12 : b.every === 'tahun' ? b.amt / 12 : b.amt;

/* gaya: porsi tabungan dari pemasukan, potongan belanja paling dalam, bulan dana darurat, pembagian tabungan */
K.FSTYLE = {
  aman: { n: 'Menabung aman', d: 'Sekitar 10% pemasukan, semuanya di tabungan. Belanja hampir tidak berubah.', rate: 0.10, cut: 0.10, fund: 3, split: [70, 30, 0] },
  seimbang: { n: 'Seimbang', d: 'Sekitar 20% pemasukan. Sebagian kecil boleh mulai diinvestasikan.', rate: 0.20, cut: 0.20, fund: 6, split: [50, 30, 20] },
  agresif: { n: 'Agresif', d: 'Sekitar 35% pemasukan dan belanja dipangkas lebih dalam. Bagian investasi paling besar.', rate: 0.35, cut: 0.30, fund: 6, split: [35, 25, 40] },
};
const SPLITN = ['Dana darurat', 'Target tahun ini', 'Investasi'];

/* ---------- angka dari catatan ---------- */
const lastPeriods = () => { const out = []; for (let i = 1; i <= 3; i++) { const p = K.period(-i); if (K.inP(p).length) out.push(p); } return out; };
const avgOf = f => { const ps = lastPeriods(); return ps.length ? ps.reduce((s, p) => s + f(p), 0) / ps.length : 0; };
const billSpend = p => K.inP(p, t => t.type === 'out' && t.bill && t.cat !== 'up' && t.cat !== 'tab').reduce((a, t) => a + t.amt, 0);
K.fBills = () => K.d.bills.filter(b => b.cat !== 'tab').reduce((s, b) => s + perMonth(b), 0);
K.fGuess = () => {
  const cur = K.period(0);
  const inc = K.d.budInc || avgOf(K.income) || K.income(cur);
  const sp = avgOf(p => K.spend(p) - billSpend(p)) || (K.spend(cur) - billSpend(cur));
  return { inc: up10(inc), spend: up10(sp), bills: up10(K.fBills()), n: lastPeriods().length };
};

/* ---------- penyusun rencana ---------- */
/* a: { inc, spend, hasBills, bills, goal, style } -> rencana bulanan */
K.fPlan = a => {
  const S = K.FSTYLE[a.style] || K.FSTYLE.seimbang, inc = +a.inc || 0, bills = a.hasBills ? +a.bills || 0 : 0, spend = +a.spend || 0;
  const room = inc - bills;
  if (inc <= 0 || room <= 0) return { bad: true, inc, bills, S };
  const want = Math.max((+a.goal || 0) / 12, S.rate * inc);
  const floor = Math.min(spend * (1 - S.cut), room);          // belanja paling rendah yang masih masuk akal untuk gaya ini
  const cap = Math.max(0, room - floor);
  const save = r10(Math.min(want, cap));
  const limit = room - save, cut = Math.max(0, spend - limit), spare = Math.max(0, limit - spend);
  const goal = +a.goal || save * 12;
  const months = save > 0 ? Math.ceil(goal / save) : 0;
  const fundT = up10(S.fund * (limit + bills));
  const fundHave = K.d.goals.filter(g => /darurat/i.test(g.name)).reduce((s, g) => s + K.gSaved(g), 0);
  let split = S.split.slice();
  if (fundHave >= fundT && fundT > 0) split = [0, split[1] + split[0] * (split[2] ? 0.5 : 1), split[2] + (split[2] ? split[0] * 0.5 : 0)];
  const parts = split.map(x => r10(save * x / 100)); parts[1] += save - parts.reduce((s, x) => s + x, 0);
  const fundMonths = parts[0] > 0 ? Math.ceil(Math.max(0, fundT - fundHave) / parts[0]) : 0;
  return { S, inc, bills, spend, save, limit, cut, spare, goal, months, short: want > cap + 1, rate: save / inc, day: limit / 30, fundT, fundHave, fundMonths, split, parts, billShare: bills / inc };
};

/* ---------- pertanyaan ---------- */
const radios = (name, list, val) => `<div class="chips__g">${list.map(([v, l]) => `<label class="chip"><input type="radio" name="${name}" value="${esc(v)}" ${String(v) === String(val) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
const money = (id, label, v, o = {}) => K.field(id, label, v ? K.nf(v) : '', Object.assign({ mode: 'numeric', money: true, ph: '0' }, o));
const read = f => ({ inc: K.num(f.finc), spend: K.num(f.fspend), hasBills: f.fhas === 'ya', bills: K.num(f.fbill), goal: K.num(f.fgoal), style: f.fstyle || 'seimbang' });
const preview = a => {
  if (!(a.inc > 0)) return '<p class="small muted">Isi pemasukan per bulan, nanti di sini muncul berapa yang bisa ditabung.</p>';
  const p = K.fPlan(a);
  if (p.bad) return '<p class="neg">Tagihan sudah sama atau lebih besar dari pemasukan. Cek lagi angkanya, atau rencana ini perlu dimulai dari mengurangi tagihan.</p>';
  return `<p>Dengan gaya <strong>${esc(p.S.n.toLowerCase())}</strong>: tabung <strong class="num">${K.rp(p.save, { show: true })}</strong> sebulan, belanja paling banyak <strong class="num">${K.rp(p.limit, { show: true })}</strong>.</p>
  <p class="small muted">${p.months ? `Target setahun tercapai dalam ${p.months} bulan.` : 'Belum ada yang bisa ditabung.'}${p.cut > 0 ? ` Belanja perlu turun ${K.rp(p.cut, { show: true })} dari biasanya.` : ''}</p>`;
};
const quiz = () => {
  const a = K.d.fplan || {}, g = K.fGuess(), has = a.hasBills != null ? a.hasBills : g.bills > 0;
  const v = { inc: a.inc || g.inc, spend: a.spend || g.spend, bills: a.bills || g.bills, goal: a.goal || '', style: a.style || 'seimbang' };
  const src = g.n ? `Dari rata-rata ${g.n} periode terakhir di catatanmu. Ubah kalau kurang pas.` : 'Perkiraan saja, nanti bisa diubah.';
  return `<form id="fplanf" class="stack plan-quiz" novalidate>
    <section class="block"><div class="block__head"><h2>Uang masuk dan keluar</h2></div>
      <div class="grid2">${money('finc', 'Pemasukan per bulan', v.inc, { help: src })}${money('fspend', 'Belanja bulanan di luar tagihan', v.spend, { help: 'Makan, transport, jajan, belanja harian.' })}</div>
      <fieldset class="chips"><legend>Ada tagihan rutin tiap bulan?</legend>${radios('fhas', [['ya', 'Ada'], ['tidak', 'Tidak ada']], has ? 'ya' : 'tidak')}</fieldset>
      <div id="fbillw" ${has ? '' : 'hidden'}>${money('fbill', 'Total tagihan per bulan', v.bills, { help: K.d.bills.length ? `Dari ${K.d.bills.length} tagihan di Tagihan rutin. Kos, listrik, cicilan, langganan.` : 'Kos, listrik, cicilan, langganan, pulsa.' })}</div>
    </section>
    <section class="block"><div class="block__head"><h2>Tabungan</h2></div>
      ${money('fgoal', 'Mau terkumpul berapa dalam setahun?', v.goal, { help: 'Boleh dikosongkan, nanti aku sarankan dari gaya yang kamu pilih.' })}
      <fieldset class="chips fstyle"><legend>Gaya menabung</legend><div class="fstyle__g">${Object.entries(K.FSTYLE).map(([k, s]) => `<label class="fstyle__o"><input type="radio" name="fstyle" value="${k}" ${k === v.style ? 'checked' : ''}><span class="fstyle__n">${esc(s.n)}</span><span class="small muted">${esc(s.d)}</span></label>`).join('')}</div></fieldset>
    </section>
    <div id="fpbox" class="bodybox" aria-live="polite">${preview(Object.assign({ hasBills: has }, v))}</div>
    <div class="row-btns">${K.d.fplan ? '<a class="btn" href="#/anggaran/rencana">Batal</a>' : ''}<button type="submit" class="btn btn--primary">Buat rencana keuangan</button></div>
  </form>`;
};
const live = () => { const f = K.$('#fplanf'); if (!f) return; const a = read(K.form(f)); K.$('#fbillw').hidden = !a.hasBills; K.$('#fpbox').innerHTML = preview(a); };
K.hooks.input.push(e => { if (e.target.closest && e.target.closest('#fplanf')) live(); });
K.hooks.change.push(e => { if (e.target.closest && e.target.closest('#fplanf')) live(); });

K.A['submit:fplanf'] = f => {
  const a = read(f);
  if (!(a.inc > 0)) return K.invalid('finc', 'Isi pemasukan per bulan, misalnya 5jt.');
  if (!isFinite(a.spend) || a.spend < 0) return K.invalid('fspend', 'Tulis angka saja, misalnya 2,5jt.');
  if (a.hasBills && !(a.bills > 0)) return K.invalid('fbill', 'Isi total tagihan, atau pilih Tidak ada.');
  if (!isFinite(a.goal) || a.goal < 0) return K.invalid('fgoal', 'Tulis angka saja, misalnya 12jt.');
  if (K.fPlan(a).bad) return K.invalid(a.hasBills ? 'fbill' : 'finc', 'Tagihan tidak boleh sama atau lebih besar dari pemasukan.');
  K.d.fplan = Object.assign(a, { made: Date.now(), used: 0 }); K.save();
  location.hash = '#/anggaran/rencana'; K.render(); K.toast('Rencana keuangan dibuat.');
};

/* ---------- tampilan rencana ---------- */
const stat = (l, v, cls = '') => `<div class="stat"><span class="stat__l">${esc(l)}</span><span class="stat__v num ${cls}">${v}</span></div>`;
const monthName = n => new Date(K.addMonths(Date.now(), n)).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
K.V['anggaran/rencana'] = q => {
  const a = K.d.fplan;
  if (!a || q.get('ubah')) return `<div class="page-head"><div>${back()}<h1>${a ? 'Ubah rencana keuangan' : 'Rencana keuangan'}</h1></div></div>
    <p class="lede">Jawab beberapa pertanyaan, lalu aku susun berapa yang ditabung, batas belanja dan dana darurat tiap bulan.</p>${quiz()}`;
  const p = K.fPlan(a), S = p.S;
  if (p.bad) return `<div class="page-head"><div>${back()}<h1>Rencana keuangan</h1></div></div><p>Tagihan sama atau lebih besar dari pemasukan, jadi belum ada yang bisa dibagi.</p><div class="row-btns"><a class="btn btn--primary" href="#/anggaran/rencana?ubah=1">Ubah jawaban</a></div>`;
  const marks = [3, 6, 9, 12].map(n => ({ n, v: p.save * n }));
  const tips = [];
  if (p.short) tips.push({ lvl: 'warn', t: `Target ${K.rp(p.goal)} setahun butuh ${K.rp(p.goal / 12)} sebulan. Supaya belanja tidak dipangkas lebih dari ${Math.round(S.cut * 100)}%, aku tetapkan ${K.rp(p.save)} dulu, jadi tercapai dalam ${p.months} bulan.` });
  if (p.cut > 0) tips.push({ lvl: 'warn', t: `Belanja harian perlu turun ${K.rp(p.cut)} sebulan dari biasanya, sekitar ${K.rp(p.cut / 30)} per hari.` });
  else if (p.spare > 0) tips.push({ lvl: 'ok', t: `Belanjamu biasanya ${K.rp(p.spend)}, masih ${K.rp(p.spare)} di bawah batas. Sisanya bisa ikut ditabung.` });
  if (p.billShare > 0.3) tips.push({ lvl: 'neg', t: `Tagihan memakan ${K.pct(p.billShare * 100)} pemasukan. Di atas 30% biasanya terasa berat, jadi tagihan yang bisa dikurangi patut dicek.` });
  if (!tips.length) tips.push({ lvl: 'ok', t: 'Rencana ini tidak perlu memangkas belanja. Tinggal jaga tetap di bawah batas.' });
  const used = a.used ? `<p class="small muted">Sudah dipakai ke Anggaran dan Target pada ${esc(K.dfmt(a.used, { day: 'numeric', month: 'long' }))}.</p>` : '';
  return `<div class="page-head"><div>${back()}<h1>Rencana keuangan</h1></div><div class="page-head__acts"><a class="btn" href="#/anggaran/rencana?ubah=1">Ubah jawaban</a></div></div>
  <p class="lede">Gaya ${esc(S.n.toLowerCase())}: dari pemasukan ${K.rp(p.inc)}, ${p.bills ? `tagihan ${K.rp(p.bills)}, ` : ''}tabung ${K.pct(p.rate * 100)} tiap bulan.</p>
  <section class="stats stats--3">${stat('Tabung per bulan', K.rp(p.save))}${stat('Batas belanja per bulan', K.rp(p.limit))}${stat('Jatah belanja per hari', K.rp(p.day))}</section>
  <div class="cols"><div class="col">
    <section class="block" aria-labelledby="t-fsplit"><div class="block__head"><h2 id="t-fsplit">Ke mana tabungannya</h2></div>
      <ul class="fsplit">${p.parts.map((v, i) => p.split[i] > 0 ? `<li class="fsplit__r fsplit__r--${i}"><span class="fsplit__n">${SPLITN[i]}</span><span class="small muted">${Math.round(p.split[i])}%</span><span class="num">${K.rp(v)}</span></li>` : '').join('')}</ul>
      <div class="track fsplit__bar" role="img" aria-label="${p.split.map((x, i) => x > 0 ? `${SPLITN[i]} ${Math.round(x)}%` : '').filter(Boolean).join(', ')}">${p.split.map((x, i) => x > 0 ? `<span class="fsplit__seg fsplit__seg--${i}" style="flex-grow:${x}"></span>` : '').join('')}</div>
      <p class="small">${p.fundHave >= p.fundT ? `Dana darurat ${K.rp(p.fundHave)} sudah cukup untuk ${S.fund} bulan, jadi bagiannya dialihkan.` : `Dana darurat ${S.fund} bulan sekitar <span class="num">${K.rp(p.fundT)}</span>${p.fundHave ? `, sudah ada ${K.rp(p.fundHave)}` : ''}. Dengan porsi ini terkumpul dalam ${p.fundMonths} bulan.`}</p>
      ${p.split[2] > 0 ? '<p class="small muted">Bagian investasi hanya gambaran pembagian, bukan saran membeli produk tertentu. Isi dana darurat dulu, dan pilih produk yang terdaftar dan diawasi OJK.</p>' : ''}
    </section>
    <section class="block" aria-labelledby="t-fyear"><div class="block__head"><h2 id="t-fyear">Setahun ke depan</h2></div>
      ${p.save <= 0 ? '<p class="small">Belum ada yang bisa ditabung dengan angka ini. Coba kurangi belanja atau tagihan di Ubah jawaban.</p>' : `<ol class="fyear">${marks.map(m => `<li><span>${esc(monthName(m.n))}</span><span class="num">${K.rp(m.v)}</span></li>`).join('')}</ol>
      <p class="small">${p.save * 12 >= p.goal ? `Target ${K.rp(p.goal)} tercapai sekitar ${esc(monthName(p.months))}.` : `Target ${K.rp(p.goal)} tercapai sekitar ${esc(monthName(p.months))}, ${p.months - 12} bulan lewat dari setahun.`}</p>`}
    </section>
  </div><div class="col">
    <section class="block advice" aria-labelledby="t-fsaran"><div class="block__head"><h2 id="t-fsaran">${K.I.saran}Yang perlu diperhatikan</h2></div><ul class="tips">${tips.map(x => `<li class="tip tip--${x.lvl}">${esc(x.t)}</li>`).join('')}</ul></section>
    <section class="block" aria-labelledby="t-fuse"><div class="block__head"><h2 id="t-fuse">Pakai rencana ini</h2></div>
      <p class="small">Batas belanja dibagi ke tiap kategori menurut kebiasaanmu, tabungan jadi anggaran Tabungan, dan target setahun serta dana darurat masuk ke Target tabungan. Bisa diurungkan.</p>
      ${used}<div class="row-btns"><button type="button" class="btn btn--primary" data-act="fplan-use">${a.used ? 'Pakai lagi' : 'Pakai ke anggaran dan target'}</button></div>
    </section>
  </div></div>`;
};

/* ---------- pakai ke anggaran dan target ---------- */
K.fBudget = p => {
  const cs = K.cats('out').filter(c => c.id !== 'tab' && c.id !== 'up'), billBy = {};
  K.d.bills.filter(b => b.cat !== 'tab').forEach(b => { billBy[b.cat] = (billBy[b.cat] || 0) + perMonth(b); });
  const use = {}; cs.forEach(c => { use[c.id] = Math.max(0, K.avg3(c.id) - (billBy[c.id] || 0)); });
  let tot = Object.values(use).reduce((s, x) => s + x, 0);
  if (!tot) { const w = { butuh: 0.6, mau: 0.4 }; cs.forEach(c => { const n = cs.filter(x => x.grp === c.grp).length; use[c.id] = (w[c.grp] || 0) / (n || 1); }); tot = Object.values(use).reduce((s, x) => s + x, 0) || 1; }
  const bud = {}; cs.forEach(c => { const v = r10(p.limit * use[c.id] / tot) + up10(billBy[c.id] || 0); if (v > 0) bud[c.id] = v; });
  Object.keys(billBy).forEach(id => { if (!bud[id] && id !== 'up' && K.d.cat.some(c => c.id === id)) bud[id] = up10(billBy[id]); });
  if (p.save > 0) bud.tab = p.save;
  return bud;
};
const goalIn = (re, name, amt, due) => {
  const g = K.d.goals.find(x => re.test(x.name));
  if (g) { if (g.amt < amt) g.amt = amt; if (!g.due) g.due = due; return; }
  K.d.goals.push({ id: K.uid(), name, amt, due, dep: [] });
};
K.A['fplan-use'] = () => {
  const a = K.d.fplan, p = a && K.fPlan(a); if (!p || p.bad) return;
  const snap = JSON.stringify({ bud: K.d.bud, budInc: K.d.budInc || 0, goals: K.d.goals, used: a.used || 0 });
  K.d.bud = K.fBudget(p); K.d.budInc = p.inc;
  const yr = new Date(K.addMonths(Date.now(), 12)), due = K.sod(+yr);
  goalIn(/^Tabungan setahun/i, 'Tabungan setahun', p.goal, due);
  if (p.split[0] > 0 && p.fundT > p.fundHave) goalIn(/darurat/i, 'Dana darurat', p.fundT, K.sod(K.addMonths(Date.now(), Math.max(1, p.fundMonths))));
  a.used = Date.now(); K.save(); K.render();
  K.toast('Anggaran dan target diperbarui dari rencana.', () => { const s = JSON.parse(snap); K.d.bud = s.bud; K.d.budInc = s.budInc; K.d.goals = s.goals; K.d.fplan.used = s.used; K.save(); K.render(); });
};

/* ---------- tautan dari Anggaran ---------- */
const anggaran0 = K.V.anggaran;
K.V.anggaran = q => {
  const html = anggaran0(q), mark = '<div class="page-head__acts">', i = html.indexOf(mark);
  const link = `<a class="btn" href="#/anggaran/rencana">${K.d.fplan ? 'Rencana keuangan' : 'Buat rencana keuangan'}</a>`;
  return i < 0 ? html : html.slice(0, i + mark.length) + link + html.slice(i + mark.length);
};
const titleOf = K.titleOf;
K.titleOf = p => p === 'anggaran/rencana' ? 'Rencana keuangan' : titleOf(p);
})();
