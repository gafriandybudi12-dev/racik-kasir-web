/* Kantong: kebutuhan kalori harian, catatan makan, dan contoh menu sehari.
   Data: pangan.js (aceedu/nutrisi-pangan-indonesia, CC0 1.0) dan porsi.js (perkiraan sendiri). Lihat data/pangan-SUMBER.md. */
(function () {
'use strict';
const K = window.K, { esc } = K;
const H = () => K.d.h;
const Z = () => { const h = H(); h.gizi = h.gizi || {}; h.gizi.log = h.gizi.log || {}; return h.gizi; };
const dk = (off = 0) => K.day(K.sod(Date.now()) + off * K.DAY);
const dec = (n, dg = 1) => (+n || 0).toLocaleString('id-ID', { maximumFractionDigits: dg });
const kk = n => Math.round(+n || 0).toLocaleString('id-ID') + ' kkal';
const num = v => { const n = parseFloat(String(v || '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const lastW = () => { const w = H().weight || {}, ks = Object.keys(w).sort(); return ks.length ? w[ks[ks.length - 1]] : 0; };

const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
Object.assign(K.I, {
  piring: P('<circle cx="12" cy="12.5" r="6.5"/><circle cx="12" cy="12.5" r="3"/><path d="M3 4v5a2 2 0 0 0 2 2M3 4v16M21 4c-1.5 1-2 3-2 5s1 2 2 2v9"/>'),
  telur: P('<path d="M12 3c3.6 0 6.5 5.4 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.4 8.4 3 12 3z"/>'),
});
K.HUE.piring = 1; K.HUE.telur = 6;

/* ---------- data pangan, dimuat saat dibutuhkan ---------- */
const loading = {};
const need = (file, key) => {
  if (window[key]) return window[key];
  if (!loading[key] && document.head) {
    loading[key] = 1;
    const s = document.createElement('script'); s.src = file; s.async = true;
    s.onload = () => { loading[key] = 0; K.render(); };
    s.onerror = () => { loading[key] = 0; K.toast('Data makanan belum bisa dibuka. Coba lagi saat ada internet.'); };
    document.head.append(s);
  }
  return null;
};
const foods = () => { const a = need('data/porsi.js', 'PORSI'), b = need('data/pangan.js', 'PANGAN100G'); return a && b ? { porsi: a, g: b } : null; };

/* ---------- hitung kebutuhan ---------- */
K.ACT = [['1.2', 'Jarang olahraga, banyak duduk'], ['1.375', 'Olahraga ringan 1 sampai 3 kali seminggu'], ['1.55', 'Olahraga 3 sampai 5 kali seminggu'], ['1.725', 'Olahraga berat 6 sampai 7 kali seminggu'], ['1.9', 'Kerja fisik berat dan latihan tiap hari']];
K.GZGOAL = [['turun', 'Turun berat', 'kurangi sekitar 500 kkal'], ['tetap', 'Jaga berat', 'sama dengan kebutuhan'], ['naik', 'Naik berat dan otot', 'tambah sekitar 300 kkal']];
const r50 = n => Math.round(n / 50) * 50;
/* Mifflin-St Jeor: 10 × berat + 6,25 × tinggi − 5 × umur, +5 untuk laki-laki dan −161 untuk perempuan */
K.kcalNeed = (sex, age, cm, kg, act, goal) => {
  if (!(cm > 99 && kg > 24 && age > 12) || !sex) return null;
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (sex === 'l' ? 5 : -161), tdee = bmr * (+act || 1.2);
  const floor = sex === 'l' ? 1500 : 1200;
  const target = goal === 'turun' ? Math.max(floor, tdee - 500) : goal === 'naik' ? tdee + 300 : tdee;
  const pr = goal === 'tetap' ? [1.2, 1.6] : [1.6, 2.2];
  return { bmr: r50(bmr), tdee: r50(tdee), target: r50(target), floor: goal === 'turun' && tdee - 500 < floor, prot: [Math.round(pr[0] * kg), Math.round(pr[1] * kg)], water: Math.round(kg * 0.035 * 10) / 10 };
};
const prof = () => { const z = Z(); return { sex: z.sex, age: z.age, cm: (H().body || {}).cm, kg: lastW(), act: z.act || '1.375', goal: z.goal }; };
const goalFor = (cm, kg) => { const t = K.bodyTips && K.bodyTips(cm, kg); return !t ? 'tetap' : t.cat === 'kurang' ? 'naik' : t.cat === 'normal' ? (H().plan && H().plan.goal === 'otot' ? 'naik' : 'tetap') : 'turun'; };
K.kcalNow = () => { const p = prof(); return K.kcalNeed(p.sex, p.age, p.cm, p.kg, p.act, p.goal || goalFor(p.cm, p.kg)); };

const dayLog = (k = dk(0)) => Z().log[k] || [];
const sum = (l, f = 'kk') => l.reduce((a, x) => a + (+x[f] || 0), 0);
K.kcalLine = () => { const n = K.kcalNow(); if (!n) return 'Hitung kebutuhan kalorimu'; const e = sum(dayLog()); return e ? `${kk(e)} dari ${kk(n.target)} hari ini` : `Target ${kk(n.target)} sehari`; };

/* ---------- form data badan ---------- */
const radios = (name, list, val) => `<div class="chips__g">${list.map(([v, l]) => `<label class="chip"><input type="radio" name="${name}" value="${esc(v)}" ${String(v) === String(val) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
const needBox = n => n ? `<div class="stats stats--2"><div class="stat"><span class="stat__l">Kebutuhan harian</span><span class="stat__v num">${kk(n.tdee)}</span></div><div class="stat"><span class="stat__l">Target makan</span><span class="stat__v num">${kk(n.target)}</span></div></div>
  <p class="small">Protein sekitar ${n.prot[0]} sampai ${n.prot[1]} gram sehari. Kalori untuk tubuh diam saja sekitar ${kk(n.bmr)}.${n.floor ? ' Target turun berat aku tahan di batas aman, jadi tidak dikurangi lebih jauh.' : ''}</p>`
  : '<p class="small muted">Isi jenis kelamin, umur, tinggi dan berat, nanti kebutuhan kalorimu langsung muncul di sini.</p>';
const form = () => {
  const p = prof(), goal = p.goal || goalFor(+p.cm, +p.kg);
  return `<form id="gzf" class="stack" novalidate>
    <section class="block"><div class="block__head"><h2>Data badan</h2></div>
      <fieldset class="chips"><legend>Jenis kelamin</legend>${radios('gsex', [['l', 'Laki-laki'], ['p', 'Perempuan']], p.sex || '')}</fieldset>
      <div class="grid2">${K.field('gage', 'Umur (tahun)', p.age ? String(p.age) : '', { mode: 'numeric', ph: '22' })}${K.field('gcm', 'Tinggi badan (cm)', p.cm ? String(p.cm) : '', { mode: 'numeric', ph: '170' })}</div>
      <div class="grid2">${K.field('gkg', 'Berat badan (kg)', p.kg ? dec(p.kg) : '', { mode: 'decimal', ph: '60,5' })}${K.field('gact', 'Seberapa aktif', p.act, { type: 'select', opts: K.ACT })}</div>
      <fieldset class="chips"><legend>Tujuan</legend>${radios('ggoal', K.GZGOAL.map(g => [g[0], g[1]]), goal)}</fieldset>
      <div id="gzbox" class="bodybox" aria-live="polite">${needBox(K.kcalNeed(p.sex, p.age, +p.cm, +p.kg, p.act, goal))}</div>
    </section>
    <div class="row-btns">${Z().sex ? '<a class="btn" href="#/sehat/kalori">Batal</a>' : ''}<button type="submit" class="btn btn--primary">Simpan dan hitung</button></div>
  </form>`;
};
const live = () => {
  const b = K.$('#gzbox'), f = K.$('#gzf'); if (!b || !f) return;
  const v = n => (f.querySelector(`[name="${n}"]:checked`) || {}).value;
  b.innerHTML = needBox(K.kcalNeed(v('gsex'), num(K.$('#f-gage').value), num(K.$('#f-gcm').value), num(K.$('#f-gkg').value), K.$('#f-gact').value, v('ggoal')));
};
K.hooks.input.push(e => { if (e.target.closest && e.target.closest('#gzf')) live(); if (e.target.id === 'f-fz') { sq = e.target.value.trim().toLowerCase(); const r = K.$('#gz-res'); if (r) r.innerHTML = results(); } });
K.hooks.change.push(e => { if (e.target.closest && e.target.closest('#gzf')) live(); });
K.A['submit:gzf'] = f => {
  const age = Math.round(num(f.gage)), cm = Math.round(num(f.gcm)), kg = Math.round(num(f.gkg) * 10) / 10;
  if (!f.gsex) { K.toast('Pilih jenis kelamin dulu, karena rumusnya berbeda.'); return; }
  if (!(age >= 13 && age <= 100)) return K.invalid('gage', 'Isi umur antara 13 dan 100 tahun.');
  if (!(cm >= 100 && cm <= 230)) return K.invalid('gcm', 'Isi tinggi dalam cm, misalnya 170.');
  if (!(kg >= 25 && kg <= 300)) return K.invalid('gkg', 'Isi berat dalam kg, misalnya 60,5.');
  const z = Z(); Object.assign(z, { sex: f.gsex === 'p' ? 'p' : 'l', age, act: K.ACT.some(a => a[0] === f.gact) ? f.gact : '1.375', goal: K.GZGOAL.some(g => g[0] === f.ggoal) ? f.ggoal : 'tetap' });
  H().body = Object.assign(H().body || {}, { cm });
  H().weight = H().weight || {}; if (Math.abs(lastW() - kg) > 0.05) H().weight[dk(0)] = kg;
  K.save(); location.hash = '#/sehat/kalori'; K.render();
  K.toast(`Target makanmu ${kk(K.kcalNow().target)} sehari.`);
};

/* ---------- cari makanan ---------- */
let sq = '';
const pick = (src, i) => src === 'p' ? (() => { const x = window.PORSI[i]; return { n: x[0], u: x[1], kk: x[2], p: 0 }; })() : (() => { const x = window.PANGAN100G[i]; return { n: x[0], u: '100 g', kk: x[1], p: x[2], g: 1 }; })();
const results = () => {
  const f = foods(); if (!f) return '<p class="small muted" role="status">Menyiapkan daftar makanan…</p>';
  if (sq.length < 2) return '<p class="small muted" role="status">Ketik paling sedikit dua huruf, misalnya telur.</p>';
  const a = f.porsi.map((x, i) => ['p', i, x]).filter(r => r[2][0].toLowerCase().includes(sq));
  const b = f.g.map((x, i) => ['g', i, x]).filter(r => r[2][0].toLowerCase().includes(sq)).sort((x, y) => (x[2][0].toLowerCase().indexOf(sq) - y[2][0].toLowerCase().indexOf(sq)) || x[2][0].length - y[2][0].length);
  const all = a.concat(b).slice(0, 10);
  return all.length ? `<p class="small muted" role="status">${a.length + b.length} makanan cocok</p><ul class="rows gz-res">${all.map(([s, i, x]) => `<li><button type="button" class="row row--btn" data-act="gz-pick" data-s="${s}" data-i="${i}"><span class="ico ico--c${s === 'p' ? 1 : 6} ico--s">${s === 'p' ? K.I.piring : K.I.telur}</span><span class="row__main"><span class="row__t">${esc(x[0])}</span><span class="row__s">${s === 'p' ? esc(x[1]) : `per 100 g, protein ${dec(x[2])} g`}</span></span><span class="row__v num">${kk(s === 'p' ? x[2] : x[1])}</span></button></li>`).join('')}</ul>`
    : '<p class="small muted" role="status">Tidak ketemu. Coba kata lain, misalnya ayam atau nasi.</p>';
};
const QTY = [['0.5', 'Setengah'], ['1', '1 porsi'], ['1.5', '1½ porsi'], ['2', '2 porsi'], ['3', '3 porsi']];
K.A['gz-pick'] = el => {
  const s = el.dataset.s, i = +el.dataset.i, x = pick(s, i);
  K.sheet(x.n, `<form id="gzq" class="stack" novalidate><input type="hidden" name="s" value="${s}"><input type="hidden" name="i" value="${i}">
    ${s === 'p' ? `<p class="small muted">${esc(x.u)}, sekitar ${kk(x.kk)}.</p>${K.field('qq', 'Berapa banyak', '1', { type: 'select', opts: QTY })}`
      : `<p class="small muted">Per 100 g: ${kk(x.kk)}, protein ${dec(x.p)} g.</p>${K.field('qg', 'Berapa gram', '100', { mode: 'numeric', ph: '100', help: 'Satu butir telur sekitar 55 g, satu centong nasi sekitar 100 g.' })}`}
    <p id="gzq-kk" class="small" aria-live="polite">Jadi ${kk(x.kk)}.</p>
  </form>`, '<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="gzq" class="btn btn--primary">Tambahkan</button>', { name: 'gizi', focus: s === 'p' ? '#f-qq' : '#f-qg' });
};
const qtyOf = (s, f) => s === 'p' ? Math.max(0.5, Math.min(3, num(f.qq) || 1)) : Math.max(1, Math.min(2000, Math.round(num(f.qg)))) / 100;
const qText = (s, q, x) => s === 'p' ? (q === 1 ? x.u : `${dec(q)} × ${x.u}`) : `${Math.round(q * 100)} g`;
const upd = () => { const f = K.$('#gzq'), o = K.$('#gzq-kk'); if (!f || !o) return; const s = f.querySelector('[name="s"]').value, x = pick(s, +f.querySelector('[name="i"]').value), q = qtyOf(s, { qq: (K.$('#f-qq') || {}).value, qg: (K.$('#f-qg') || {}).value }); o.textContent = `Jadi ${kk(x.kk * q)}.`; };
K.hooks.input.push(e => { if (e.target.id === 'f-qg') upd(); });
K.hooks.change.push(e => { if (e.target.id === 'f-qq') upd(); });
const add = it => { const z = Z(), k = dk(0); (z.log[k] = z.log[k] || []).push(Object.assign({ id: K.uid(), at: Date.now() }, it)); K.save(); };
K.A['submit:gzq'] = f => {
  const s = f.s === 'p' ? 'p' : 'g', x = pick(s, +f.i); if (!x) return;
  if (s === 'g' && !(num(f.qg) >= 1)) return K.invalid('qg', 'Isi beratnya dalam gram, misalnya 100.');
  const q = qtyOf(s, f); add({ n: x.n, u: qText(s, q, x), kk: Math.round(x.kk * q), p: Math.round(x.p * q * 10) / 10 });
  K.close(); K.render(); K.toast(`${x.n} ditambahkan, ${kk(x.kk * q)}.`);
};
K.A['gz-quick'] = el => {
  const x = (window.PORSI || []).find(p => p[0] === el.dataset.n); if (!x) return;
  add({ n: x[0], u: x[1], kk: x[2], p: 0 }); K.render();
  const k = dk(0); K.toast(`${x[0]} ditambahkan, ${kk(x[2])}.`, () => { Z().log[k].pop(); K.save(); K.render(); });
};
K.A['gz-del'] = el => {
  const k = dk(0), l = Z().log[k] || [], i = l.findIndex(x => x.id === el.dataset.id); if (i < 0) return;
  const [x] = l.splice(i, 1); K.save(); K.render();
  K.toast(`${x.n} dihapus.`, () => { l.splice(i, 0, x); K.save(); K.render(); });
};

/* ---------- contoh menu sehari ---------- */
const MEAL = [['Sarapan', ['Oat', 'Susu sapi full cream', 'Pisang']], ['Makan siang', ['Nasi putih', 'Ayam bakar', 'Tempe goreng', 'Sayur asem']], ['Makan malam', ['Nasi putih', 'Ikan bakar', 'Tahu goreng', 'Tumis kangkung']]];
const SNACK = ['Telur rebus', 'Pisang', 'Kacang almond', 'Susu sapi full cream', 'Telur rebus', 'Roti tawar', 'Selai kacang', 'Dada ayam rebus'];
K.menuFor = target => {
  const P0 = window.PORSI || [], f = n => P0.find(x => x[0] === n);
  const meals = MEAL.map(([t, l]) => ({ t, items: l.map(n => f(n)).filter(Boolean).map(x => ({ n: x[0], u: x[1], kk: x[2], q: 1 })) }));
  const tot = () => meals.reduce((a, m) => a + m.items.reduce((b, x) => b + x.kk * x.q, 0), 0);
  meals.forEach(m => m.items.forEach(x => { if (x.n === 'Nasi putih' && tot() > target + 100) x.q = 0.5; }));
  const sn = { t: 'Camilan', items: [] };
  for (const n of SNACK) { const x = f(n); if (!x) continue; if (tot() + sn.items.reduce((a, y) => a + y.kk, 0) + x[2] > target + 60) continue; sn.items.push({ n: x[0], u: x[1], kk: x[2], q: 1 }); }
  meals.forEach(m => m.items.forEach(x => { if (x.n === 'Nasi putih' && x.q === 1 && tot() + sum(sn.items) + 98 <= target - 150) x.q = 1.5; }));
  if (sn.items.length) meals.splice(1, 0, sn);
  return { meals, total: Math.round(tot()) };
};
const menuHTML = n => {
  if (!window.PORSI) return '<p class="small muted">Menyiapkan contoh menu…</p>';
  const m = K.menuFor(n.target);
  return `<ul class="menu-day">${m.meals.map(x => `<li><h3>${esc(x.t)}</h3><ul class="small">${x.items.map(i => `<li><span>${esc(i.n)}, ${esc(i.q === 1 ? i.u : (i.q === 0.5 ? 'setengah ' : dec(i.q) + ' × ') + i.u)}</span><span class="num muted">${kk(i.kk * i.q)}</span></li>`).join('')}</ul></li>`).join('')}</ul>
  <p class="small">Totalnya sekitar <strong>${kk(m.total)}</strong>${Math.abs(m.total - n.target) > 150 ? `, ${m.total < n.target ? 'kurang' : 'lebih'} ${kk(Math.abs(m.total - n.target))} dari target. Atur porsi nasinya` : ', pas dengan targetmu'}. Ini contoh saja, ganti dengan makanan yang kamu suka.</p>`;
};

/* ---------- halaman ---------- */
const QUICK = ['Nasi putih', 'Telur rebus', 'Ayam goreng dada', 'Tempe goreng', 'Pisang', 'Es kopi susu'];
const often = () => {
  const c = {}; Object.values(Z().log).forEach(l => l.forEach(x => { if ((window.PORSI || []).some(p => p[0] === x.n)) c[x.n] = (c[x.n] || 0) + 1; }));
  const top = Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 6);
  return top.concat(QUICK.filter(n => !top.includes(n))).slice(0, 6);
};
const EX100 = ['Telur Ayam', 'Nasi', 'Tempe Goreng', 'Tahu', 'Daging Sapi', 'Kentang', 'Pisang Ambon', 'Havermout'];
K.V['sehat/kalori'] = q => {
  const back = `<a class="back small" href="#/sehat">${K.I.left}Sehat</a>`;
  if (!Z().sex || !K.kcalNow() || q.get('ubah')) return `<div class="page-head"><div>${back}<h1>Kalori</h1></div></div>
    <p class="lede">Isi data badanmu, lalu aku hitung berapa kalori yang kamu butuhkan tiap hari dan contoh menunya.</p>${form()}
    <p class="small muted">Rumus Mifflin-St Jeor dikali tingkat aktivitas. Ini perkiraan umum, bukan saran dokter atau ahli gizi.</p>`;
  const n = K.kcalNow(), p = prof(), l = dayLog(), eat = sum(l), prot = sum(l, 'p'), left = n.target - eat, f = foods();
  const g = K.GZGOAL.find(x => x[0] === (p.goal || 'tetap'));
  return `<div class="page-head"><div>${back}<h1>Kalori</h1></div><div class="page-head__acts"><a class="btn" href="#/sehat/kalori?ubah=1">Ubah data badan</a></div></div>
  <p class="lede">${esc(g[1])}: makan sekitar ${kk(n.target)} sehari. Kebutuhanmu ${kk(n.tdee)} untuk ${dec(p.kg)} kg dan ${p.cm} cm.</p>
  <section class="stats" aria-label="Kalori hari ini">
    <div class="stat"><span class="stat__l">Sudah dimakan</span><span class="stat__v num">${kk(eat)}</span></div>
    <div class="stat"><span class="stat__l">${left >= 0 ? 'Sisa hari ini' : 'Lewat dari target'}</span><span class="stat__v num">${kk(Math.abs(left))}</span></div>
    <div class="stat"><span class="stat__l">Protein tercatat</span><span class="stat__v num">${dec(prot, 0)} dari ${n.prot[0]} g</span></div>
  </section>
  <div class="meter meter--soft gz-meter" role="img" aria-label="Kalori hari ini ${K.pct(Math.min(100, eat / n.target * 100))} dari target"><span style="transform:scaleX(${Math.min(1, eat / n.target).toFixed(3)})"></span></div>
  <div class="cols"><div class="col">
    <section class="block"><div class="block__head"><h2>Makan hari ini</h2></div>
      <div class="qfill"><span class="qfill__l small muted">Tambah cepat</span><div class="qfill__g">${often().map(nm => `<button type="button" class="qchip" data-act="gz-quick" data-n="${esc(nm)}"><span class="ico ico--c1">${K.I.piring}</span><span class="qchip__t">${esc(nm)}</span></button>`).join('')}</div></div>
      ${l.length ? `<ul class="rows">${l.map(x => `<li class="row"><span class="ico ico--c1">${K.I.piring}</span><span class="row__main"><span class="row__t">${esc(x.n)}</span><span class="row__s">${esc(x.u)}</span></span><span class="row__v num">${kk(x.kk)}</span><button type="button" class="btn btn--s gz-del" data-act="gz-del" data-id="${x.id}" aria-label="Hapus ${esc(x.n)}">${K.I.close}</button></li>`).join('')}</ul>` : '<p class="small muted">Belum ada yang dicatat hari ini.</p>'}
      ${K.field('fz', 'Cari makanan atau bahan', sq, { ph: 'Misalnya telur ayam' })}
      <div id="gz-res">${results()}</div>
    </section>
  </div><div class="col">
    <section class="block"><div class="block__head"><h2>Contoh menu sehari</h2></div>${menuHTML(n)}</section>
    <section class="block"><div class="block__head"><h2>Kalori per 100 gram</h2></div>
      ${f ? `<table class="tbl"><thead><tr><th scope="col">Bahan</th><th scope="col" class="r">Kalori</th><th scope="col" class="r">Protein</th></tr></thead><tbody>${EX100.map(e => f.g.find(x => x[0] === e)).filter(Boolean).map(x => `<tr><td>${esc(x[0])}</td><td class="r num">${kk(x[1])}</td><td class="r num">${dec(x[2])} g</td></tr>`).join('')}</tbody></table>` : '<p class="small muted">Menyiapkan data…</p>'}
    </section>
    <p class="small muted">Data bahan pangan dari <a href="https://github.com/aceedu/nutrisi-pangan-indonesia" target="_blank" rel="noopener">nutrisi-pangan-indonesia</a> (CC0), berdasarkan Tabel Komposisi Pangan Indonesia. Kalori per porsi dan kebutuhan harian adalah perkiraan, bukan saran dokter.</p>
  </div></div>`;
};
K.titleOf = (t => r => r === 'sehat/kalori' ? 'Kalori' : t(r))(K.titleOf || (() => ''));

/* tautan di halaman Sehat */
const sehat0 = K.V.sehat;
K.V.sehat = q => {
  const html = sehat0(q), a = `<a class="hub2__a" href="#/sehat/kalori"><span class="ico ico--c1">${K.I.piring}</span><span class="hub2__t"><strong>Kalori</strong><span class="small muted">${esc(K.kcalLine())}</span></span>${K.I.right}</a>`;
  const i = html.indexOf('</nav>', html.indexOf('class="hub2"'));
  return i < 0 ? html : html.slice(0, i) + a + html.slice(i);
};
})();
