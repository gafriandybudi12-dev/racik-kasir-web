/* Kantong: semua rekor gym, perkiraan 1RM, riwayat per gerakan, dan unduh CSV. */
(function () {
'use strict';
const K = window.K, { esc } = K;
const H = () => K.d.h;
const G = () => (H().gym = H().gym || []);
const dk = (off = 0) => K.day(K.sod(Date.now()) + off * K.DAY);
const keyT = k => { const [y, m, d] = String(k).split('-').map(Number); return +new Date(y, m - 1, d); };
const dec = (n, dg = 1) => (+n || 0).toLocaleString('id-ID', { maximumFractionDigits: dg });
const csvNum = n => String(Math.round((+n || 0) * 10) / 10).replace('.', ',');
const gName = id => (K.GYM.find(x => x[0] === id) || K.GYM[K.GYM.length - 1])[1];

const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
Object.assign(K.I, {
  piala: P('<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>'),
});
K.HUE.piala = 6;

/* Epley: berat × (1 + repetisi / 30). Untuk 1 repetisi hasilnya sama dengan bebannya. */
K.e1rm = (kg, r) => kg > 0 && r > 0 ? (r === 1 ? kg : kg * (1 + Math.min(r, 15) / 30)) : 0;

const sorted = () => G().slice().sort((a, b) => a.k.localeCompare(b.k) || (a.at || 0) - (b.at || 0));
K.gymRecords = () => {
  const m = {};
  sorted().forEach(s => s.items.forEach(i => {
    const key = i.ex.trim().toLowerCase(); if (!key) return;
    const x = m[key] = m[key] || { key, ex: i.ex.trim(), n: 0, ses: [], best: null, e1: 0, e1k: '', first: null };
    let top = x.ses[x.ses.length - 1];
    if (!top || top.id !== s.id) { top = { id: s.id, k: s.k, kg: 0, r: 0, s: 0, vol: 0, e1: 0 }; x.ses.push(top); x.n++; }
    const e = K.e1rm(i.kg, i.r);
    top.vol += (i.s || 0) * (i.r || 0) * (i.kg || 0); top.s += i.s || 0;
    if (i.kg > top.kg || (i.kg === top.kg && i.r > top.r)) { top.kg = i.kg; top.r = i.r; }
    if (e > top.e1) top.e1 = e;
    if (i.kg > 0 && (!x.best || i.kg > x.best.kg || (i.kg === x.best.kg && i.r > x.best.r))) x.best = { kg: i.kg, r: i.r, k: s.k };
    if (e > x.e1) { x.e1 = e; x.e1k = s.k; }
    if (i.kg > 0 && !x.first) x.first = { kg: i.kg, k: s.k };
    x.ex = i.ex.trim();
  }));
  return Object.values(m).map(x => Object.assign(x, { last: x.ses[x.ses.length - 1] }));
};

const st = { q: '', o: 'baru' };
const SORT = [['baru', 'Terbaru'], ['berat', 'Terberat'], ['sering', 'Paling sering']];
const order = list => list.slice().sort(st.o === 'berat' ? (a, b) => (b.e1 - a.e1) || a.ex.localeCompare(b.ex)
  : st.o === 'sering' ? (a, b) => (b.n - a.n) || b.last.k.localeCompare(a.last.k)
  : (a, b) => b.last.k.localeCompare(a.last.k) || (b.e1 - a.e1));
const gain = x => x.best && x.first && x.best.kg > x.first.kg ? x.best.kg - x.first.kg : 0;
const recRow = x => `<li><button type="button" class="row row--btn" data-act="rk-open" data-k="${esc(x.key)}"><span class="ico ico--c${x.best ? 6 : 7}">${x.best ? K.I.piala : K.I.barbel}</span><span class="row__main"><span class="row__t">${esc(x.ex)}</span><span class="row__s">${x.n} kali latihan, terakhir ${esc(K.dfmt(keyT(x.last.k), { day: 'numeric', month: 'short' }))}${gain(x) ? `, naik ${dec(gain(x))} kg` : ''}</span></span><span class="row__v"><span class="num">${x.best ? `${dec(x.best.kg)} kg × ${x.best.r}` : 'tanpa beban'}</span>${x.e1 ? `<span class="small muted num">1RM sekitar ${dec(x.e1, 0)} kg</span>` : ''}</span></button></li>`;
const list = () => {
  const all = order(K.gymRecords().filter(x => !st.q || x.key.includes(st.q)));
  return all.length ? `<p class="small muted" role="status">${all.length} gerakan</p><ul class="rows rk-list">${all.map(recRow).join('')}</ul>` : `<p class="small muted" role="status">Tidak ada gerakan yang cocok.</p>`;
};
const relist = () => { const b = K.$('#rk-list'); if (b) b.innerHTML = list(); };

K.V['sehat/rekor'] = () => {
  const rec = K.gymRecords(), top = rec.filter(x => x.e1).sort((a, b) => b.e1 - a.e1).slice(0, 3);
  const prsMonth = rec.filter(x => x.best && x.best.k >= dk(-30)).length;
  return `<div class="page-head"><div><a class="back small" href="#/sehat/gym">${K.I.left}Gym</a><h1>Rekor gym</h1></div><div class="page-head__acts">${rec.length ? `<button type="button" class="btn" data-act="gym-csv">${K.I.unduh}Unduh riwayat</button><button type="button" class="btn" data-act="rk-csv">Unduh rekor</button>` : ''}</div></div>
  ${rec.length ? `<section class="stats" aria-label="Ringkasan rekor">
    <div class="stat"><span class="stat__l">Gerakan tercatat</span><span class="stat__v num">${rec.length}</span></div>
    <div class="stat"><span class="stat__l">Rekor baru 30 hari</span><span class="stat__v num">${prsMonth}</span></div>
    ${top.map(x => `<div class="stat"><span class="stat__l">${esc(x.ex)}</span><span class="stat__v num">${dec(x.best.kg)} kg × ${x.best.r}</span></div>`).join('')}
  </section>
  <section class="block"><div class="block__head"><h2>Semua gerakan</h2></div>
    <div class="grid2">${K.field('rq', 'Cari gerakan', st.q, { ph: 'Misalnya squat' })}${K.field('ro', 'Urutkan', st.o, { type: 'select', opts: SORT })}</div>
    <div id="rk-list">${list()}</div>
  </section>
  <p class="small muted">Perkiraan 1RM memakai rumus Epley: beban × (1 + repetisi ÷ 30). Ini perkiraan untuk memantau kemajuan, bukan angka yang harus dicoba.</p>`
  : K.empty('Belum ada rekor', 'Catat latihan dengan beban di tiap gerakan. Rekor terberat dan kemajuanmu muncul di sini.', `<button type="button" class="btn btn--primary" data-act="gym-new">Catat latihan</button>`)}`;
};
K.titleOf = (t => r => r === 'sehat/rekor' ? 'Rekor gym' : t(r))(K.titleOf || (() => ''));
K.hooks.input.push(e => { if (e.target.id === 'f-rq') { st.q = e.target.value.trim().toLowerCase(); relist(); } });
K.hooks.change.push(e => { if (e.target.id === 'f-ro') { st.o = e.target.value; relist(); } });

K.A['rk-open'] = el => {
  const x = K.gymRecords().find(r => r.key === el.dataset.k); if (!x) return;
  const ses = x.ses.slice(-12), lab = ses.map(s => String(+s.k.slice(8)));
  K.sheet(x.ex, `<div class="stack">
    <div class="stats stats--2"><div class="stat"><span class="stat__l">Terberat</span><span class="stat__v num">${x.best ? `${dec(x.best.kg)} kg × ${x.best.r}` : 'Tanpa beban'}</span></div><div class="stat"><span class="stat__l">Perkiraan 1RM</span><span class="stat__v num">${x.e1 ? dec(x.e1, 0) + ' kg' : 'Belum ada'}</span></div></div>
    ${ses.some(s => s.kg) ? `<section><h3>Beban terberat per latihan</h3>${K.miniBars(ses.map(s => s.kg || null), lab, x.best ? x.best.kg : 0, 'kg')}</section>` : ''}
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">Tanggal</th><th scope="col" class="r">Terberat</th><th scope="col" class="r">Total set</th><th scope="col" class="r">Volume</th></tr></thead>
    <tbody>${x.ses.slice().reverse().slice(0, 20).map(s => `<tr><td>${esc(K.dfmt(keyT(s.k), { weekday: 'short', day: 'numeric', month: 'short' }))}</td><td class="r num">${s.kg ? `${dec(s.kg)} kg × ${s.r}` : `${s.r} kali`}</td><td class="r num">${s.s}</td><td class="r num">${s.vol ? Math.round(s.vol).toLocaleString('id-ID') + ' kg' : ''}</td></tr>`).join('')}</tbody></table></div>
  </div>`, '<button type="button" class="btn" data-act="close">Tutup</button>', { name: 'rekor', focus: '.sheet__head button' });
};

const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
K.gymCsv = () => '\ufeff' + [['Tanggal', 'Bagian', 'Gerakan', 'Set', 'Repetisi', 'Beban (kg)', 'Volume (kg)', 'Perkiraan 1RM (kg)', 'Lama latihan (menit)', 'Catatan'].map(q).join(',')]
  .concat([].concat(...sorted().map(s => s.items.map((i, n) => [s.k, gName(s.type), i.ex, i.s, i.r, csvNum(i.kg), csvNum((i.s || 0) * (i.r || 0) * (i.kg || 0)), csvNum(K.e1rm(i.kg, i.r)), n ? '' : s.min || '', n ? '' : s.note || ''].map(q).join(','))))).join('\r\n');
K.recCsv = () => '\ufeff' + [['Gerakan', 'Beban terberat (kg)', 'Repetisi', 'Tanggal rekor', 'Perkiraan 1RM (kg)', 'Jumlah latihan', 'Terakhir'].map(q).join(',')]
  .concat(order.call(null, K.gymRecords()).map(x => [x.ex, x.best ? csvNum(x.best.kg) : '', x.best ? x.best.r : '', x.best ? x.best.k : '', csvNum(x.e1), x.n, x.last.k].map(q).join(','))).join('\r\n');
K.A['gym-csv'] = () => { if (!G().length) return K.toast('Belum ada latihan.'); K.download(`kantong-gym-${dk()}.csv`, K.gymCsv(), 'text/csv'); K.toast('Riwayat gym diunduh. Bisa dibuka di Excel atau Google Sheets.'); };
K.A['rk-csv'] = () => { if (!G().length) return K.toast('Belum ada latihan.'); K.download(`kantong-rekor-gym-${dk()}.csv`, K.recCsv(), 'text/csv'); K.toast('Daftar rekor diunduh.'); };

/* tombol rekor dan unduh di halaman Gym */
const gym0 = K.V['sehat/gym'];
K.V['sehat/gym'] = q0 => {
  let html = gym0(q0);
  if (!G().length) return html;
  html = html.replace('<div class="page-head__acts">', `<div class="page-head__acts"><a class="btn" href="#/sehat/rekor">${K.I.piala}Rekor</a><button type="button" class="btn" data-act="gym-csv">${K.I.unduh}Unduh CSV</button>`);
  return html.replace('<h2>Rekor pribadi</h2></div>', '<h2>Rekor pribadi</h2><a class="link small" href="#/sehat/rekor">Lihat semua</a></div>');
};
})();
