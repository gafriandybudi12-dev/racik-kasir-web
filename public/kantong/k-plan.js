/* Kantong: gerakan bergambar, profil badan, dan rencana latihan mingguan otomatis.
   Gambar dan data gerakan: Everkinetic, CC BY-SA 4.0, teks diterjemahkan ke bahasa Indonesia (lihat data/gerak-LICENSE.md). */
(function () {
'use strict';
const K = window.K, { esc } = K;
const H = () => K.d.h;
const dk = (off = 0) => K.day(K.sod(Date.now()) + off * K.DAY);
const dec = (n, dg = 1) => (+n || 0).toLocaleString('id-ID', { maximumFractionDigits: dg });
const num = v => { const n = parseFloat(String(v || '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const back = (to = '#/sehat/gym', lab = 'Gym') => `<a class="back small" href="${to}">${K.I.left}${lab}</a>`;
const CREDIT = `<p class="credit small muted">Gambar dan langkah gerakan dari <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, lisensi <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.id" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Teks diterjemahkan ke bahasa Indonesia, gambar dipotong dan dijadikan abu-abu. <a href="data/gerak-LICENSE.md" target="_blank" rel="noopener">Rincian lisensi</a>.</p>`;

/* ---------- data gerakan, dimuat saat dibutuhkan ---------- */
let loading = false;
K.gerak = () => {
  if (window.GERAK) return window.GERAK;
  if (!loading && document.head) {
    loading = true;
    const s = document.createElement('script'); s.src = 'data/gerak.js'; s.async = true;
    s.onload = () => { loading = false; K.render(); };
    s.onerror = () => { loading = false; K.toast('Data gerakan belum bisa dibuka. Coba lagi saat ada internet.'); };
    document.head.append(s);
  }
  return null;
};
const byId = id => (window.GERAK || []).find(x => x.id === id);
const wait = (title, to, lab) => `<div class="page-head"><div>${back(to, lab)}<h1>${esc(title)}</h1></div></div><p class="muted" role="status">Menyiapkan gambar gerakan…</p>`;

const MUSC = [[/pector/, 'Dada'], [/latiss/, 'Punggung'], [/rhomb/, 'Punggung atas'], [/trapez/, 'Trapezius'], [/erector/, 'Punggung bawah'], [/delto/, 'Bahu'], [/bicep/, 'Bisep'], [/tricep/, 'Trisep'], [/brachiorad|forearm|flexor/, 'Lengan bawah'], [/quadri/, 'Paha depan'], [/ischio|hamstr|biceps femoris/, 'Paha belakang'], [/glut/, 'Bokong'], [/adduct/, 'Paha dalam'], [/gastro|soleus/, 'Betis'], [/oblique/, 'Perut samping'], [/abdom|rectus/, 'Perut']];
const mus = m => { const s = String(m).toLowerCase(); const f = MUSC.find(([re]) => re.test(s)); return f ? f[1] : s; };
const muscles = list => [...new Set((list || []).map(mus))];
K.BGRP = [['dada', 'Dada'], ['punggung', 'Punggung'], ['bahu', 'Bahu'], ['lengan', 'Lengan'], ['kaki', 'Kaki'], ['perut', 'Perut']];
const grpOf = x => { const p = String(x.p[0] || '').toLowerCase(); return /pector/.test(p) ? 'dada' : /latiss|trapez|erector|rhomb/.test(p) ? 'punggung' : /delto/.test(p) ? 'bahu' : /bicep|tricep/.test(p) ? 'lengan' : /abdom|oblique/.test(p) ? 'perut' : 'kaki'; };
K.ALAT = [['semua', 'Semua alat'], ['barbel', 'Barbel'], ['dumbel', 'Dumbel'], ['kabel', 'Kabel'], ['mesin', 'Mesin'], ['badan', 'Tanpa alat'], ['lain', 'Band dan bola']];
const alatOf = x => { const q = x.q.join(' ').toLowerCase(); return /cable/.test(q) ? 'kabel' : /machine/.test(q) ? 'mesin' : /barbell|smith|plate|t-bar/.test(q) ? 'barbel' : /dumbbell/.test(q) ? 'dumbel' : /band|ball|bosu|board/.test(q) ? 'lain' : 'badan'; };
const ALAT_ID = { barbell: 'barbel', dumbbell: 'dumbel', dumbbells: 'dumbel', cable: 'kabel', body: 'badan sendiri', machine: 'mesin', bench: 'bangku', 'flat bench': 'bangku datar', 'bench: incline': 'bangku miring naik', 'bench: decline': 'bangku miring turun', 'smith machine': 'smith machine', 'exercise band': 'band latihan', bar: 'palang', 'pull-up bar': 'palang pull up', 'parallel bars': 'palang sejajar', 'exercise ball': 'bola latihan', 'stability ball': 'bola latihan', 'swiss ball': 'bola latihan', 'bosu ball': 'bosu ball', 'medicine ball': 'medicine ball', 'weight plate': 'piringan beban', towel: 'handuk' };
const alatText = q => [...new Set(q.map(x => ALAT_ID[x.toLowerCase()] || x.toLowerCase()))].join(', ');

K.gkPic = (id, big, name) => `<span class="gk-pic${big ? ' gk-pic--l' : ''}"><img src="img/gerak/${esc(id)}.webp" ${name ? `alt="${esc('Dua langkah gerakan ' + name)}"` : 'alt=""'} width="480" height="270" loading="lazy" decoding="async"></span>`;

/* ---------- profil badan ---------- */
const lastW = () => { const w = H().weight || {}, ks = Object.keys(w).sort(); return ks.length ? w[ks[ks.length - 1]] : 0; };
K.bmi = (cm, kg) => cm > 0 && kg > 0 ? kg / Math.pow(cm / 100, 2) : 0;
K.bmiCat = b => b < 18.5 ? ['kurang', 'Berat di bawah rentang sehat'] : b < 23 ? ['normal', 'Berat dalam rentang sehat'] : b < 25 ? ['lebih', 'Sedikit di atas rentang sehat'] : ['tinggi', 'Di atas rentang sehat'];
K.bodyTips = (cm, kg) => {
  const b = K.bmi(cm, kg); if (!b) return null;
  const m2 = Math.pow(cm / 100, 2), lo = Math.round(18.5 * m2), hi = Math.round(22.9 * m2), [cat, label] = K.bmiCat(b);
  const goal = cat === 'kurang' ? 'otot' : cat === 'normal' ? 'otot' : 'lemak';
  const why = cat === 'kurang' ? `Kamu masih bisa naik sekitar ${Math.max(1, lo - Math.round(kg))} kg sampai batas bawah rentang sehat, jadi fokus otot dan makan lebih banyak cocok.`
    : cat === 'normal' ? 'Beratmu sudah di rentang sehat, jadi latihan untuk membangun otot cocok.'
    : `Kamu sekitar ${Math.max(1, Math.round(kg) - hi)} kg di atas batas atas rentang sehat, jadi fokus turun lemak dengan latihan beban dan kardio cocok.`;
  return { b, cat, label, lo, hi, goal, why };
};
const ASIA = 'Patokan IMT untuk orang Asia dari WHO. Ini perkiraan umum, bukan pemeriksaan dokter.';

/* ---------- pertanyaan ---------- */
K.GOAL = [['otot', 'Bangun otot', 'otot dan naik berat'], ['lemak', 'Turun lemak', 'turun lemak'], ['kuat', 'Lebih kuat', 'tenaga angkat'], ['bugar', 'Sehat dan bugar', 'kebugaran']];
K.EXP = [['baru', 'Baru mulai', 'kurang dari 6 bulan'], ['sedang', '6 sampai 24 bulan', ''], ['lama', 'Lebih dari 2 tahun', '']];
K.EQ = [['gym', 'Di gym'], ['dumbel', 'Dumbel di rumah'], ['badan', 'Tanpa alat']];
const radios = (name, list, val, cls = 'chip') => `<div class="chips__g">${list.map(([v, l]) => `<label class="${cls}"><input type="radio" name="${name}" value="${esc(v)}" ${String(v) === String(val) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
const bodyBox = (cm, kg) => {
  const t = K.bodyTips(cm, kg);
  if (!t) return '<p class="small muted">Isi tinggi dan berat, nanti aku hitung rentang berat sehatmu dan sarankan tujuannya.</p>';
  const g = K.GOAL.find(x => x[0] === t.goal);
  return `<p><strong>IMT ${dec(t.b)}</strong>, ${esc(t.label.toLowerCase())}. Berat sehat untuk tinggimu sekitar ${t.lo} sampai ${t.hi} kg.</p><p>Saranku: <strong>${esc(g[1].toLowerCase())}</strong>. ${esc(t.why)}</p><p class="small muted">${esc(ASIA)}</p>`;
};
const quiz = () => {
  const p = H().plan || {}, cm = (H().body || {}).cm || '', kg = lastW() || '', t = K.bodyTips(+cm, +kg);
  const goal = p.goal || (t ? t.goal : 'otot');
  return `<form id="planf" class="stack plan-quiz" novalidate>
    <section class="block"><div class="block__head"><h2>Badanmu</h2></div>
      <div class="grid2">${K.field('pcm', 'Tinggi badan (cm)', cm ? String(cm) : '', { mode: 'numeric', ph: '170' })}${K.field('pkg', 'Berat badan (kg)', kg ? dec(kg) : '', { mode: 'decimal', ph: '60,5' })}</div>
      <div id="bodybox" class="bodybox" aria-live="polite">${bodyBox(+cm, +kg)}</div>
    </section>
    <section class="block"><div class="block__head"><h2>Beberapa pertanyaan</h2></div>
      <fieldset class="chips"><legend>Tujuan latihanmu</legend>${radios('pgoal', K.GOAL, goal)}</fieldset>
      <fieldset class="chips"><legend>Sudah berapa lama rutin latihan beban?</legend>${radios('pexp', K.EXP, p.exp || 'baru')}</fieldset>
      <fieldset class="chips"><legend>Berapa hari seminggu bisa latihan?</legend>${radios('pdays', [2, 3, 4, 5, 6].map(n => [n, n + ' hari']), p.days || 3)}</fieldset>
      <fieldset class="chips"><legend>Berapa lama tiap latihan?</legend>${radios('pmin', [30, 45, 60, 90].map(n => [n, n + ' menit']), p.min || 60)}</fieldset>
      <fieldset class="chips"><legend>Latihan di mana?</legend>${radios('peq', K.EQ, p.eq || 'gym')}</fieldset>
    </section>
    <div class="row-btns">${p.days ? '<a class="btn" href="#/sehat/rencana">Batal</a>' : ''}<button type="submit" class="btn btn--primary">Buat rencana mingguan</button></div>
  </form>`;
};
K.hooks.input.push(e => { const id = e.target.id; if (id !== 'f-pcm' && id !== 'f-pkg') return; const b = K.$('#bodybox'); if (b) b.innerHTML = bodyBox(num(K.$('#f-pcm').value), num(K.$('#f-pkg').value)); });

/* ---------- penyusun rencana ---------- */
/* tiap slot: calon gerakan menurut alat [gym, dumbel, tanpa alat], urut dari yang paling umum */
const SLOT = {
  dadaU: { c: 1, g: ['0042', '0080', '0043', '0055'], d: ['0055', '0080', '0061'], b: ['0077', '0075'] },
  dadaI: { g: ['0056', '0057', '0060'], d: ['0056', '0062'], b: ['0075', '0188'] },
  tarikV: { c: 1, g: ['0087', '0093', '0096'], d: ['0087'], b: ['0087', '0086'] },
  dayung: { c: 1, g: ['0025', '0029', '0026'], d: ['0024', '0016'], b: ['0086', '0105'] },
  engsel: { c: 1, g: ['0099', '0101'], d: ['0107'], b: ['0109', '0105'] },
  squat: { c: 1, g: ['0122', '0127', '0138'], d: ['0130', '0136'], b: ['0130'] },
  lunge: { c: 1, g: ['0115', '0114', '0128'], d: ['0115', '0129', '0121'], b: ['0115', '0129'] },
  kakiI: { g: ['0142', '0117', '0119'], d: ['0129', '0121'], b: ['0111', '0109'] },
  betis: { g: ['0282', '0279', '0281'], d: ['0276'], b: ['0275'] },
  bahuU: { c: 1, g: ['0004', '0031', '0038'], d: ['0031', '0038', '0300'], b: ['0075'] },
  bahuS: { g: ['0018', '0017', '0008'], d: ['0018', '0033', '0023'], b: [] },
  bahuB: { g: ['0035', '0032', '0022'], d: ['0032', '0024', '0023'], b: ['0105'] },
  bisep: { g: ['0211', '0217', '0212'], d: ['0224', '0227', '0220'], b: [] },
  trisep: { g: ['0205', '0206', '0183'], d: ['0198', '0204', '0184'], b: ['0162', '0188'] },
  perut: { g: ['0291', '0021', '0288', '0285'], d: ['0291', '0021', '0287'], b: ['0291', '0021', '0287', '0113'] },
};
const NOREP = { '0113': '30 sampai 45 detik' };
const BNAME = { '0130': 'Squat tanpa beban', '0115': 'Lunge tanpa beban', '0129': 'Lunge mundur tanpa beban' };
K.DAYT = {
  fullA: ['Seluruh badan A', 'full', ['squat', 'dadaU', 'dayung', 'bahuU', 'engsel', 'perut', 'bisep', 'trisep', 'bahuS', 'betis']],
  fullB: ['Seluruh badan B', 'full', ['engsel', 'dadaU#1', 'tarikV', 'lunge', 'bahuS', 'trisep', 'bisep', 'perut', 'betis', 'dadaI']],
  push: ['Dorong: dada, bahu, trisep', 'dada', ['dadaU', 'bahuU', 'dadaU#1', 'bahuS', 'trisep', 'dadaI', 'trisep#1', 'perut']],
  pull: ['Tarik: punggung dan bisep', 'punggung', ['tarikV', 'dayung', 'engsel', 'bahuB', 'bisep', 'dayung#1', 'bisep#1', 'perut']],
  legs: ['Kaki dan perut', 'kaki', ['squat', 'engsel', 'lunge', 'kakiI', 'betis', 'kakiI#1', 'perut', 'perut#1']],
  upper: ['Badan atas', 'full', ['dadaU', 'dayung', 'bahuU', 'tarikV', 'bahuS', 'bisep', 'trisep', 'dadaI']],
  lower: ['Badan bawah dan perut', 'kaki', ['squat', 'engsel', 'lunge', 'kakiI', 'betis', 'perut', 'kakiI#1', 'perut#1']],
};
const SPLIT = { 2: ['fullA', 'fullB'], 3: ['fullA', 'fullB', 'fullA'], '3x': ['push', 'pull', 'legs'], 4: ['upper', 'lower', 'upper', 'lower'], 5: ['push', 'pull', 'legs', 'upper', 'lower'], 6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] };
const WD = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] };
K.WDN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DOSE = {
  otot: { c: [4, '8 sampai 10', 8, 90], i: [3, '10 sampai 12', 10, 60] },
  kuat: { c: [5, '4 sampai 6', 4, 150], i: [3, '8 sampai 10', 8, 90] },
  lemak: { c: [3, '10 sampai 12', 10, 60], i: [3, '12 sampai 15', 12, 45] },
  bugar: { c: [3, '10 sampai 12', 10, 60], i: [2, '12 sampai 15', 12, 45] },
};
const COUNT = { 30: 4, 45: 5, 60: 6, 90: 8 };

K.makePlan = a => {
  const goal = DOSE[a.goal] ? a.goal : 'otot', days = Math.min(6, Math.max(2, +a.days || 3)), min = COUNT[a.min] ? +a.min : 60;
  const eq = ['gym', 'dumbel', 'badan'].includes(a.eq) ? a.eq : 'gym', lv = { gym: 'g', dumbel: 'd', badan: 'b' }[eq];
  const split = days === 3 && a.exp !== 'baru' && (goal === 'otot' || goal === 'kuat') ? SPLIT['3x'] : SPLIT[days];
  const cnt = Math.max(3, COUNT[min] - (goal === 'lemak' ? 1 : 0)), seen = {};
  const out = split.map((t, di) => {
    const [name, type, slots] = K.DAYT[t], occ = seen[t] = (seen[t] || 0) + 1, used = new Set(), items = [];
    for (const sl of slots) {
      if (items.length >= cnt) break;
      const [key, nth] = sl.split('#'), S = SLOT[key], list = (S[lv] && S[lv].length ? S[lv] : lv === 'b' ? [] : S.g).filter(id => byId(id) && !used.has(id));
      if (!list.length) continue;
      const id = list[((+nth || 0) + occ - 1) % list.length]; used.add(id);
      const x = byId(id), comp = !!(S.c || x.c), d = DOSE[goal][comp ? 'c' : 'i'];
      let s = d[0]; if (a.exp === 'baru') s = Math.max(2, s - 1); if (key === 'perut') s = Math.min(s, 3);
      items.push({ id, n: (lv === 'b' && BNAME[id]) || x.n, s, r: NOREP[id] || d[1], rl: NOREP[id] ? 0 : d[2], rest: d[3], c: comp ? 1 : 0 });
    }
    return { t, name, type, wd: WD[days][di], items };
  });
  return { goal, exp: ['baru', 'sedang', 'lama'].includes(a.exp) ? a.exp : 'baru', days, min, eq, made: dk(0), cardio: goal === 'lemak' ? (eq === 'gym' ? 'Treadmill atau sepeda statis 15 menit, napas cepat tapi masih bisa bicara.' : 'Jalan cepat atau lompat di tempat 10 sampai 15 menit.') : '', list: out };
};

K.A['submit:planf'] = f => {
  const cm = Math.round(num(f.pcm)), kg = Math.round(num(f.pkg) * 10) / 10;
  if (!(cm >= 120 && cm <= 230)) return K.invalid('pcm', 'Isi tinggi dalam cm, antara 120 dan 230.');
  if (!(kg >= 30 && kg <= 250)) return K.invalid('pkg', 'Isi berat dalam kg, antara 30 dan 250.');
  if (!window.GERAK) { K.gerak(); return K.toast('Gambar gerakan masih dimuat. Coba tekan sekali lagi.'); }
  const h = H(); h.body = Object.assign(h.body || {}, { cm }); h.weight = h.weight || {}; h.weight[dk(0)] = kg;
  h.plan = K.makePlan({ goal: f.pgoal, exp: f.pexp, days: f.pdays, min: f.pmin, eq: f.peq });
  K.save();
  if (K.route().q.get('ubah')) location.hash = '#/sehat/rencana'; else K.render();
  K.toast(`Rencana ${h.plan.days} hari seminggu sudah jadi.`);
  window.scrollTo && window.scrollTo(0, 0);
};

/* ---------- tampilan rencana ---------- */
const restTxt = s => s >= 120 ? `${dec(s / 60)} menit` : `${s} detik`;
const dayCard = (d, i, today) => `<section class="block plan-day${today ? ' is-today' : ''}" aria-labelledby="pd-${i}">
  <div class="block__head"><h2 id="pd-${i}">${esc(K.WDN[d.wd])}${today ? ' <span class="tag">hari ini</span>' : ''}</h2><span class="small muted">${esc(d.name)}</span></div>
  <ol class="plan-ex">${d.items.map(x => `<li><button type="button" class="plan-ex__b" data-act="gk-open" data-id="${esc(x.id)}">${K.gkPic(x.id)}<span class="plan-ex__t"><span class="plan-ex__n">${esc(x.n)}</span><span class="small muted num">${x.s} set × ${esc(x.r)}${x.rl ? ' kali' : ''}, istirahat ${esc(restTxt(x.rest))}</span></span></button></li>`).join('')}</ol>
  <div class="row-btns"><button type="button" class="btn${today ? ' btn--primary' : ''}" data-act="plan-start" data-d="${i}">Mulai latihan ini</button></div>
</section>`;

K.V['sehat/rencana'] = () => {
  const r = K.route(), p = H().plan;
  if (!K.gerak()) return wait('Rencana latihan');
  if (!p || !p.list || r.q.get('ubah')) return `<div class="page-head"><div>${back()}<h1>${p ? 'Ubah rencana latihan' : 'Rencana latihan'}</h1></div></div>
    <p class="lede">Jawab sebentar, lalu aku susun latihan seminggu lengkap dengan set, repetisi dan gambar gerakannya.</p>${quiz()}${CREDIT}`;
  const cm = (H().body || {}).cm, kg = lastW(), t = K.bodyTips(cm, kg), g = K.GOAL.find(x => x[0] === p.goal), wd = new Date().getDay();
  const dose = DOSE[p.goal], prot = p.goal === 'bugar' ? [1.2, 1.6] : [1.6, 2.2];
  const order = p.list.map((d, i) => [d, i]).sort((a, b) => ((a[0].wd - wd + 7) % 7) - ((b[0].wd - wd + 7) % 7));
  return `<div class="page-head"><div>${back()}<h1>Rencana latihan</h1></div><div class="page-head__acts"><a class="btn" href="#/sehat/gerak">Semua gerakan</a><a class="btn" href="#/sehat/rencana?ubah=1">Ubah jawaban</a></div></div>
  <p class="lede">${p.days} hari seminggu, ${p.min} menit tiap latihan, fokus ${esc(g[2])}. Gerakan inti ${dose.c[0]} set, gerakan pelengkap ${dose.i[0]} set${p.exp === 'baru' ? ', dikurangi satu set karena kamu baru mulai' : ''}.</p>
  <ol class="week" aria-label="Minggu ini">${[1, 2, 3, 4, 5, 6, 0].map(n => { const d = p.list.find(x => x.wd === n); return `<li class="week__d${d ? ' on' : ''}${n === wd ? ' is-today' : ''}"><span class="week__n">${esc(K.WDN[n].slice(0, 3))}</span><span class="small">${d ? esc(d.name.split(':')[0]) : 'Istirahat'}</span></li>`; }).join('')}</ol>
  <div class="cols"><div class="col">${order.map(([d, i]) => dayCard(d, i, d.wd === wd)).join('')}
    ${p.cardio ? `<p class="small">Setelah latihan beban: ${esc(p.cardio)}</p>` : ''}
  </div><div class="col">
    <section class="block"><div class="block__head"><h2>Badanmu</h2></div>
      ${t ? `<div class="stats stats--2"><div class="stat"><span class="stat__l">IMT</span><span class="stat__v num">${dec(t.b)}</span></div><div class="stat"><span class="stat__l">Berat sehat</span><span class="stat__v num">${t.lo} sampai ${t.hi} kg</span></div></div>
      <p class="small">${esc(t.label)}. Untuk ${esc(g[2])}, protein sekitar ${Math.round(prot[0] * kg)} sampai ${Math.round(prot[1] * kg)} gram sehari.</p><p class="small muted">${esc(ASIA)}</p>` : '<p class="small muted">Isi tinggi dan berat di Ubah jawaban.</p>'}
    </section>
    <section class="block"><div class="block__head"><h2>Cara naik</h2></div>
      <p class="small">Kalau semua set sudah sampai angka repetisi tertinggi, naikkan beban sedikit di latihan berikutnya, misalnya 1 sampai 2,5 kg.</p>
    </section>
  </div></div>${CREDIT}`;
};

const TYPE = { dada: 'dada', punggung: 'punggung', kaki: 'kaki', full: 'full' };
K.A['plan-start'] = el => {
  const p = H().plan, d = p && p.list[+el.dataset.d]; if (!d) return;
  K.gymForm(null, { k: dk(0), type: TYPE[d.type] || 'full', min: p.min, note: '', items: d.items.map(x => ({ ex: x.n, s: x.s, r: x.rl, kg: (K.gymBest(x.n) || {}).kg || 0 })) });
};

/* ---------- daftar gerakan ---------- */
const st = { q: '', g: '', a: 'semua', n: 48 };
const match = () => (window.GERAK || []).filter(x => (!st.g || grpOf(x) === st.g) && (st.a === 'semua' || alatOf(x) === st.a) && (!st.q || (x.n + ' ' + (x.en || '') + ' ' + muscles(x.p).join(' ') + ' ' + x.p.join(' ')).toLowerCase().includes(st.q)));
const cards = () => {
  const m = match();
  if (!m.length) return '<p class="muted">Tidak ada gerakan yang cocok. Coba kata lain atau pilih Semua.</p>';
  return `<p class="small muted" role="status">${m.length} gerakan</p><ul class="gk-grid">${m.slice(0, st.n).map(x => `<li><button type="button" class="gk-card" data-act="gk-open" data-id="${esc(x.id)}">${K.gkPic(x.id)}<span class="gk-card__n">${esc(x.n)}</span><span class="small muted">${esc(muscles(x.p).join(', '))}</span></button></li>`).join('')}</ul>
  ${m.length > st.n ? `<div class="row-btns"><button type="button" class="btn" data-act="gk-more">Tampilkan ${Math.min(48, m.length - st.n)} lagi</button></div>` : ''}`;
};
K.V['sehat/gerak'] = () => {
  if (!K.gerak()) return wait('Gerakan bergambar');
  return `<div class="page-head"><div>${back()}<h1>Gerakan bergambar</h1></div><div class="page-head__acts"><a class="btn" href="#/sehat/rencana">Rencana latihan</a></div></div>
  <div class="gk-tools">
    <label class="field gk-q" for="f-gq"><span class="sr">Cari gerakan</span><input class="in" type="search" id="f-gq" placeholder="Cari, misalnya squat atau bisep" value="${esc(st.q)}" autocomplete="off"></label>
    ${K.field('ga', 'Alat', st.a, { type: 'select', opts: K.ALAT, cls: 'gk-a' })}
  </div>
  <div class="seg seg--scroll" role="group" aria-label="Bagian badan"><button type="button" class="seg__b" data-act="gk-grp" data-g="" aria-pressed="${!st.g}">Semua</button>${K.BGRP.map(([v, l]) => `<button type="button" class="seg__b" data-act="gk-grp" data-g="${v}" aria-pressed="${st.g === v}">${l}</button>`).join('')}</div>
  <div id="gk-list">${cards()}</div>${CREDIT}`;
};
const relist = () => { const l = K.$('#gk-list'); if (l) l.innerHTML = cards(); };
K.hooks.input.push(e => { if (e.target.id === 'f-gq') { st.q = e.target.value.trim().toLowerCase(); st.n = 48; relist(); } });
K.hooks.change.push(e => { if (e.target.id === 'f-ga') { st.a = e.target.value; st.n = 48; relist(); } });
K.A['gk-grp'] = el => { st.g = el.dataset.g; st.n = 48; K.$$('[data-act="gk-grp"]').forEach(b => b.setAttribute('aria-pressed', String(b === el))); relist(); };
K.A['gk-more'] = () => { st.n += 48; relist(); };
K.A['gk-open'] = el => {
  const x = byId(el.dataset.id); if (!x) return;
  const sec = muscles(x.s).filter(m => !muscles(x.p).includes(m));
  K.sheet(x.n, `<div class="stack gk-sheet">${K.gkPic(x.id, true, x.n)}
    <dl class="gk-facts"><div><dt>Otot utama</dt><dd>${esc(muscles(x.p).join(', '))}</dd></div>${sec.length ? `<div><dt>Ikut bekerja</dt><dd>${esc(sec.join(', '))}</dd></div>` : ''}<div><dt>Alat</dt><dd>${esc(alatText(x.q))}</dd></div></dl>
    ${x.st.length ? `<h3>Langkah</h3>${x.en && x.en !== x.n ? `<p class="small muted">Nama aslinya ${esc(x.en)}.</p>` : ''}<ol class="gk-steps">${x.st.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
    ${x.tip.length ? `<h3>Tips</h3><ul class="gk-steps">${x.tip.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${CREDIT}</div>`, '<button type="button" class="btn" data-act="close">Tutup</button>', { name: 'gerak', wide: true, focus: '.sheet__head button' });
};

/* ---------- sambungan ke halaman gym ---------- */
const gymV = K.V['sehat/gym'];
K.V['sehat/gym'] = () => {
  let html = gymV();
  const p = H().plan, wd = new Date().getDay(), d = p && p.list && p.list.find(x => x.wd === wd), i = d ? p.list.indexOf(d) : -1;
  const links = `<a class="btn" href="#/sehat/rencana">${p ? 'Rencana latihan' : 'Buat rencana latihan'}</a><a class="btn" href="#/sehat/gerak">Gerakan bergambar</a>`;
  html = html.replace('<div class="page-head__acts">', '<div class="page-head__acts">' + links);
  const today = p ? `<section class="block plan-now"><div class="block__head"><h2>${d ? 'Latihan hari ini' : 'Hari ini istirahat'}</h2>${d ? `<span class="small muted">${esc(d.name)}</span>` : ''}</div>
    ${d ? `<p class="small">${d.items.length} gerakan: ${esc(d.items.slice(0, 3).map(x => x.n).join(', '))}${d.items.length > 3 ? ', dan lainnya' : ''}.</p><div class="row-btns"><button type="button" class="btn btn--primary" data-act="plan-start" data-d="${i}">Mulai latihan ini</button><a class="btn" href="#/sehat/rencana">Lihat gerakannya</a></div>`
      : '<p class="small">Otot tumbuh saat istirahat. Jalan santai atau peregangan ringan sudah cukup.</p>'}</section>`
    : `<section class="block plan-now"><div class="block__head"><h2>Belum punya rencana?</h2></div><p class="small">Isi tinggi, berat dan beberapa pertanyaan, nanti aku susun latihan seminggu lengkap dengan set, repetisi dan gambarnya.</p><div class="row-btns"><a class="btn btn--primary" href="#/sehat/rencana">Buat rencana latihan</a></div></section>`;
  const at = html.indexOf('</div></div>') + 12;
  return html.slice(0, at) + today + html.slice(at);
};

const titleOf = K.titleOf;
K.titleOf = p => ({ 'sehat/rencana': 'Rencana latihan', 'sehat/gerak': 'Gerakan bergambar', 'sehat/gym': 'Gym', 'sehat/mood': 'Mood' }[p] || titleOf(p));
})();
