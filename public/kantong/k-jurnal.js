/* Kantong: Jurnal. Halaman bertemplate per hari, diisi dengan ketik atau tulis tangan (pena, Apple Pencil, S Pen atau jari).
   Template dibuat sendiri oleh Usahain. Tulisan tangan disimpan sebagai garis (vektor) per template, bukan gambar. */
(function () {
'use strict';
const K = window.K, esc = K.esc;
const dk = (off = 0) => K.day(K.sod(Date.now()) + off * K.DAY);
const keyT = k => { const [y, m, d] = String(k).split('-').map(Number); return +new Date(y, m - 1, d); };
const W = 1000, HP = 1414; // ukuran halaman (perbandingan A4)

const JR = () => { const d = K.d; if (!d.jr) d.jr = { mode: 'ketik', tpl: 'harian', days: {} }; if (!d.jr.days) d.jr.days = {}; return d.jr; };
const DAY = k => { const j = JR(); return j.days[k] || { f: {}, ink: {} }; };
const DAYW = k => { const j = JR(); if (!j.days[k]) j.days[k] = { f: {}, ink: {} }; const x = j.days[k]; x.f = x.f || {}; x.ink = x.ink || {}; return x; };

const TPL = [['harian', 'Harian'], ['syukur', 'Syukur'], ['garis', 'Bergaris'], ['titik', 'Titik']];
const ENOUGH = [['air', 'Air minum'], ['gerak', 'Gerak badan'], ['tidur', 'Tidur'], ['istirahat', 'Istirahat'], ['sayur', 'Sayur dan buah'], ['ngobrol', 'Ngobrol dengan orang'], ['layar', 'Jeda dari layar']];
const PENS = ['ink', 'blue', 'rose', 'lime'];

Object.assign(K.I, {
  jurnal: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6z"/><path d="M6 3v18M9.5 8H15M9.5 12H14"/><path d="m20.5 9.5-3.5 7-1 .5.2-1.1 3.5-7"/></svg>',
  ketik: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8"/></svg>',
  tangan: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5 19.5 9.5 9 20H4v-5z"/><path d="m12.5 6.5 5 5"/><path d="M14 20h6"/></svg>',
  penghapus: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 4 5 5-9 9H6l-3-3z"/><path d="m10 9 5 5M8 20h12"/></svg>',
  geser: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0 0V4.5a1.5 1.5 0 0 1 3 0V10m0 0V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6.5 6.5 0 0 1-5.4-2.9L3.5 15a1.6 1.6 0 0 1 2.6-1.8L9 16"/></svg>',
  sampah: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  urung: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>'
});

/* ---------- wajah mood kecil ---------- */
const face = (i, x, y, r) => { // i: 1..5
  const c = [-7, -3.5, 0, 3.5, 7][i - 1] * r / 18;
  return `<g class="jr-face"><circle cx="${x}" cy="${y}" r="${r}"/><circle class="jr-dot" cx="${x - r * 0.35}" cy="${y - r * 0.2}" r="${r * 0.09}"/><circle class="jr-dot" cx="${x + r * 0.35}" cy="${y - r * 0.2}" r="${r * 0.09}"/><path d="M${x - r * 0.42} ${y + r * 0.35}Q${x} ${y + r * 0.35 + c} ${x + r * 0.42} ${y + r * 0.35}"/></g>`;
};
K.jrFace = (i, size = 28) => `<svg class="jr-face-i" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${face(i, 20, 20, 16)}</svg>`;

/* ---------- template untuk tulis tangan (SVG, ukuran tetap supaya tulisan selalu pas di garisnya) ---------- */
const T = (x, y, s, cls = 'jr-h') => `<text class="${cls}" x="${x}" y="${y}">${esc(s)}</text>`;
const lines = (x1, x2, y0, n, gap = 46) => Array.from({ length: n }, (_, i) => `<line class="jr-ln" x1="${x1}" x2="${x2}" y1="${y0 + i * gap}" y2="${y0 + i * gap}"/>`).join('');
const box = (x, y, w, h) => `<rect class="jr-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/>`;
const tick = (x, y) => `<rect class="jr-tick" x="${x}" y="${y}" width="22" height="22" rx="5"/>`;
const head = (title, k) => `${T(60, 92, title, 'jr-title')}${T(940, 92, K.dfmt(keyT(k), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 'jr-date')}<line class="jr-rule" x1="60" x2="940" y1="118" y2="118"/>`;

const SVGT = {
  harian: k => {
    let s = head('Jurnal harian', k);
    s += T(60, 172, 'Mood pagi') + T(520, 172, 'Mood malam');
    for (let i = 1; i <= 5; i++) { s += face(i, 84 + (i - 1) * 74, 218, 24) + face(i, 544 + (i - 1) * 74, 218, 24); }
    s += `<line class="jr-rule" x1="500" x2="500" y1="150" y2="250"/>`;
    s += T(60, 300, 'Yang kurasakan hari ini');
    const fe = K.FEEL.concat(['', '']);
    fe.forEach((t, i) => { const x = 60 + (i % 6) * 148, y = 336 + Math.floor(i / 6) * 40; s += `<circle class="jr-tick" cx="${x + 10}" cy="${y - 6}" r="10"/>` + (t ? T(x + 30, y, t, 'jr-s') : `<line class="jr-ln" x1="${x + 30}" x2="${x + 130}" y1="${y + 2}" y2="${y + 2}"/>`); });
    s += T(60, 440, 'Aku bersyukur untuk') + lines(60, 470, 490, 4);
    s += T(530, 440, 'Tiga hal terbaik hari ini');
    [1, 2, 3].forEach(n => { s += T(530, 492 + (n - 1) * 60, String(n), 'jr-s') + `<line class="jr-ln" x1="556" x2="940" y1="${496 + (n - 1) * 60}" y2="${496 + (n - 1) * 60}"/>`; });
    s += T(60, 700, 'Sudah cukup hari ini?') + T(352, 700, 'Ya', 'jr-s') + T(396, 700, 'Belum', 'jr-s');
    ENOUGH.forEach(([, l], i) => { const y = 744 + i * 40; s += T(60, y, l, 'jr-s') + tick(352, y - 18) + tick(410, y - 18); });
    s += T(530, 700, 'Tenaga');
    for (let i = 0; i < 5; i++) { const x = 530 + i * 70; s += `<rect class="jr-box" x="${x}" y="722" width="34" height="56" rx="6"/><rect class="jr-box" x="${x + 11}" y="714" width="12" height="8" rx="2"/>`; }
    s += T(530, 836, 'Tingkat stres') + T(530, 916, 'rendah', 'jr-s') + T(940, 916, 'tinggi', 'jr-s jr-end');
    for (let i = 0; i < 10; i++) s += `<rect class="jr-box" x="${530 + i * 41}" y="856" width="32" height="32" rx="6"/>`;
    s += T(60, 1066, 'Berhenti') + T(360, 1066, 'Mulai') + T(660, 1066, 'Lanjutkan');
    s += box(60, 1084, 280, 150) + box(360, 1084, 280, 150) + box(660, 1084, 280, 150);
    s += T(60, 1280, 'Catatan') + lines(60, 940, 1322, 2);
    return s;
  },
  syukur: k => {
    let s = head('Syukur dan niat', k);
    s += T(60, 182, 'Pagi ini aku bersyukur untuk') + lines(60, 940, 236, 3, 52);
    s += T(60, 430, 'Hari ini jadi baik kalau aku') + lines(60, 940, 484, 3, 52);
    s += T(60, 678, 'Kalimat untuk diriku hari ini') + box(60, 700, 880, 96);
    s += `<line class="jr-rule" x1="60" x2="940" y1="846" y2="846"/>`;
    s += T(60, 908, 'Tiga hal baik yang terjadi');
    [1, 2, 3].forEach(n => { s += T(60, 962 + (n - 1) * 58, String(n), 'jr-s') + `<line class="jr-ln" x1="90" x2="940" y1="${966 + (n - 1) * 58}" y2="${966 + (n - 1) * 58}"/>`; });
    s += T(60, 1180, 'Besok bisa lebih baik dengan') + lines(60, 940, 1234, 3, 52);
    return s;
  },
  garis: k => head('Catatan', k) + lines(60, 940, 190, 26, 46),
  titik: k => { let s = head('Catatan', k); for (let y = 170; y < 1380; y += 34) for (let x = 64; x <= 940; x += 34) s += `<circle class="jr-dotg" cx="${x}" cy="${y}" r="2.2"/>`; return s; }
};
const sheet = (tpl, k) => `<div class="jr-sheet" data-tpl="${tpl}"><svg class="jr-tpl" viewBox="0 0 ${W} ${HP}" role="img" aria-label="Halaman jurnal ${esc(tpl)} untuk ditulis tangan">${SVGT[tpl](k)}</svg><canvas class="jr-ink" aria-label="Tempat menulis. Pakai pena atau jari untuk menulis di halaman ini."></canvas></div>`;

/* ---------- isian ketik ---------- */
const fv = (f, n) => esc(f[n] || '');
const area = (n, label, f, rows = 3, ph = '') => `<label class="field jr-field" for="jf-${n}"><span class="field__l">${esc(label)}</span><textarea class="in jr-ta" id="jf-${n}" data-jf="${n}" rows="${rows}" placeholder="${esc(ph)}">${fv(f, n)}</textarea></label>`;
const one = (n, label, f, ph = '') => `<label class="field jr-field" for="jf-${n}"><span class="field__l">${esc(label)}</span><input class="in" id="jf-${n}" data-jf="${n}" value="${fv(f, n)}" placeholder="${esc(ph)}" autocomplete="off"></label>`;
const faces = (n, label, f) => `<fieldset class="jr-faces"><legend class="field__l">${esc(label)}</legend>${K.MOODS.map((m, i) => `<label class="jr-fc"><input type="radio" name="jf-${n}" data-jf="${n}" value="${i + 1}" ${+f[n] === i + 1 ? 'checked' : ''}>${K.jrFace(i + 1, 34)}<span>${esc(m)}</span></label>`).join('')}</fieldset>`;
const scale = (n, label, max, f, lo, hi) => `<fieldset class="jr-scale" style="--m:${max}"><legend class="field__l">${esc(label)}</legend><div class="jr-scale__g">${Array.from({ length: max }, (_, i) => `<label class="jr-sc"><input type="radio" name="jf-${n}" data-jf="${n}" value="${i + 1}" ${+f[n] === i + 1 ? 'checked' : ''}><span>${i + 1}</span></label>`).join('')}</div><div class="jr-scale__k small muted"><span>${esc(lo)}</span><span>${esc(hi)}</span></div></fieldset>`;

function hint(id, k) {
  const h = K.d.h || {};
  if (id === 'air' && h.water) { const w = h.water[k] || 0; return w ? `${w} dari ${h.wgoal || 8} gelas` : ''; }
  if (id === 'tidur' && h.sleep && h.sleep[k]) return `${String(h.sleep[k]).replace('.', ',')} jam`;
  if (id === 'gerak' && h.move && h.move[k]) return 'Tercatat bergerak';
  return '';
}

function typed(tpl, k) {
  const f = DAY(k).f;
  if (tpl === 'harian') {
    const feel = f.feel || [];
    return `<div class="jr-form">
      ${K.jrStory ? K.jrStory(k, f) : ''}
      <div class="jr-row">${faces('mp', 'Mood pagi', f)}${faces('mm', 'Mood malam', f)}</div>
      <fieldset class="chips"><legend class="field__l">Yang kurasakan hari ini</legend><div class="chips__g">${K.FEEL.map(t => `<label class="chip"><input type="checkbox" data-jfeel="${esc(t)}" ${feel.includes(t) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div></fieldset>
      <div class="jr-row">${area('syukur', 'Aku bersyukur untuk', f, 3, 'Hal kecil juga boleh')}<div class="jr-three"><span class="field__l">Tiga hal terbaik hari ini</span>${[1, 2, 3].map(n => `<label class="jr-num" for="jf-best${n}"><span aria-hidden="true">${n}</span><span class="sr">Hal terbaik ke-${n}</span><input class="in" id="jf-best${n}" data-jf="best${n}" value="${fv(f, 'best' + n)}" autocomplete="off"></label>`).join('')}</div></div>
      <div class="jr-row">
        <fieldset class="jr-enough"><legend class="field__l">Sudah cukup hari ini?</legend>${ENOUGH.map(([id, l]) => { const hv = hint(id, k); return `<div class="jr-en"><span>${esc(l)}${hv ? `<small class="muted"> ${esc(hv)}</small>` : ''}</span><span class="seg" role="group" aria-label="${esc(l)}">${[['y', 'Ya'], ['n', 'Belum']].map(([v, t]) => `<label class="seg__b"><input type="radio" name="jf-en-${id}" data-jf="en-${id}" value="${v}" ${f['en-' + id] === v ? 'checked' : ''}>${t}</label>`).join('')}</span></div>`; }).join('')}</fieldset>
        <div class="stack">${scale('tenaga', 'Tenaga', 5, f, 'habis', 'penuh')}${scale('stres', 'Tingkat stres', 10, f, 'rendah', 'tinggi')}</div>
      </div>
      <div class="jr-row jr-row--3">${area('stop', 'Berhenti', f, 3, 'Yang mau aku kurangi')}${area('mulai', 'Mulai', f, 3, 'Yang mau aku coba')}${area('lanjut', 'Lanjutkan', f, 3, 'Yang sudah berjalan baik')}</div>
      ${area('catatan', 'Catatan', f, 5)}
    </div>`;
  }
  if (tpl === 'syukur') return `<div class="jr-form">${area('pagi', 'Pagi ini aku bersyukur untuk', f, 3)}${area('niat', 'Hari ini jadi baik kalau aku', f, 3)}${one('afirmasi', 'Kalimat untuk diriku hari ini', f, 'Misalnya: aku cukup, aku sedang belajar')}<div class="jr-three"><span class="field__l">Tiga hal baik yang terjadi</span>${[1, 2, 3].map(n => `<label class="jr-num" for="jf-baik${n}"><span aria-hidden="true">${n}</span><span class="sr">Hal baik ke-${n}</span><input class="in" id="jf-baik${n}" data-jf="baik${n}" value="${fv(f, 'baik' + n)}" autocomplete="off"></label>`).join('')}</div>${area('besok', 'Besok bisa lebih baik dengan', f, 3)}</div>`;
  return `<div class="jr-form">${area('bebas', 'Tulis apa saja', f, 16)}</div>`;
}

/* ---------- halaman ---------- */
const filled = x => x && ((x.f && Object.keys(x.f).some(n => { const v = x.f[n]; return Array.isArray(v) ? v.length : v; })) || (x.ink && Object.values(x.ink).some(a => a && a.length)));
const summary = x => {
  const f = x.f || {}, ink = x.ink && Object.values(x.ink).some(a => a && a.length);
  const t = f.best1 || f.baik1 || f.syukur || f.pagi || f.catatan || f.bebas || '';
  return (t ? t.split('\n')[0].slice(0, 90) : '') || (ink ? 'Tulisan tangan' : '');
};

K.V.jurnal = q => {
  const j = JR(), off = Math.min(0, +q.get('p') || 0), k = dk(off), x = DAY(k);
  const tpl = TPL.some(t => t[0] === x.tpl) ? x.tpl : j.tpl, pen = j.mode === 'pena';
  const label = off === 0 ? 'Hari ini' : off === -1 ? 'Kemarin' : K.dfmt(keyT(k), { weekday: 'short', day: 'numeric', month: 'short' });
  const past = Object.keys(j.days).filter(d => d !== k && filled(j.days[d])).sort().reverse().slice(0, 10);
  return `<div class="page-head"><div><h1>Jurnal</h1><p class="muted">Satu halaman per hari. Ketik atau tulis tangan, tersimpan di perangkat ini.</p></div>
    <div class="page-head__acts"><div class="seg" role="group" aria-label="Cara mengisi"><button type="button" class="seg__b" data-act="jr-mode" data-v="ketik" aria-pressed="${!pen}">${K.I.ketik}Ketik</button><button type="button" class="seg__b" data-act="jr-mode" data-v="pena" aria-pressed="${pen}">${K.I.tangan}Tulis tangan</button></div></div></div>
  <div class="jr-top">${K.pnav(label, off, 'jr-day').replace('Periode sebelumnya', 'Hari sebelumnya').replace('Periode berikutnya', 'Hari berikutnya')}
    <div class="seg jr-tpls" role="group" aria-label="Template halaman">${TPL.map(([v, l]) => `<button type="button" class="seg__b" data-act="jr-tpl" data-v="${v}" aria-pressed="${tpl === v}">${l}</button>`).join('')}</div></div>
  ${pen ? `<div class="jr-tools" role="toolbar" aria-label="Alat tulis">
      <button type="button" class="jr-tool" data-act="jr-tool" data-v="pena" aria-pressed="${(j.tool || 'pena') === 'pena'}" aria-label="Pena">${K.I.tangan}</button>
      <button type="button" class="jr-tool" data-act="jr-tool" data-v="hapus" aria-pressed="${j.tool === 'hapus'}" aria-label="Penghapus">${K.I.penghapus}</button>
      <button type="button" class="jr-tool" data-act="jr-tool" data-v="geser" aria-pressed="${j.tool === 'geser'}" aria-label="Geser halaman dengan jari">${K.I.geser}</button>
      <span class="jr-sep" aria-hidden="true"></span>
      ${PENS.map((c, i) => `<button type="button" class="jr-sw jr-sw--${c}" data-act="jr-color" data-v="${i}" aria-pressed="${(j.color || 0) === i}" aria-label="Warna ${['tinta', 'biru', 'merah muda', 'stabilo hijau'][i]}"></button>`).join('')}
      <span class="jr-sep" aria-hidden="true"></span>
      <button type="button" class="jr-tool" data-act="jr-width" aria-label="Ketebalan ${['tipis', 'sedang', 'tebal'][j.width || 1]}, tekan untuk ganti"><span class="jr-wd jr-wd--${j.width == null ? 1 : j.width}" aria-hidden="true"></span></button>
      <button type="button" class="jr-tool" data-act="jr-undo" aria-label="Urungkan">${K.I.urung}</button>
      <button type="button" class="jr-tool" data-act="jr-clear" aria-label="Kosongkan halaman">${K.I.sampah}</button>
    </div>
    <p class="small muted jr-note">${j.penOnly ? 'Pena terdeteksi: tulis dengan pena, geser halaman dengan jari.' : 'Bisa ditulis dengan jari, Apple Pencil atau S Pen. Begitu pena dipakai, jari otomatis dipakai untuk menggeser.'}</p>
    ${sheet(tpl, k)}` : typed(tpl, k)}
  <p class="small muted" id="jr-state" aria-live="polite">${filled(x) ? 'Tersimpan otomatis.' : 'Isian tersimpan otomatis begitu kamu menulis.'}</p>
  ${pen ? `<p><button type="button" class="btn" data-act="jr-png">Simpan halaman sebagai gambar</button></p>` : ''}
  <section class="block jr-past" aria-labelledby="t-jrp"><div class="block__head"><h2 id="t-jrp">Halaman sebelumnya</h2></div>
    ${past.length ? `<ul class="jr-list">${past.map(d => { const y = j.days[d], m = +(y.f && (y.f.mm || y.f.mp)); return `<li><a href="#/jurnal?p=${Math.round((keyT(d) - K.sod(Date.now())) / K.DAY)}">${m ? K.jrFace(m, 26) : `<span class="jr-blank" aria-hidden="true">${K.I.jurnal}</span>`}<span><span class="jr-list__d">${esc(K.dfmt(keyT(d), { weekday: 'long', day: 'numeric', month: 'short' }))}</span><span class="small muted">${esc(summary(y))}</span></span></a></li>`; }).join('')}</ul>` : '<p class="small muted">Belum ada halaman lain. Halaman hari ini akan muncul di sini besok.</p>'}
  </section>`;
};
K.titleOf = (t => r => r === 'jurnal' ? 'Jurnal' : t(r))(K.titleOf || (() => ''));

/* ---------- simpan isian ketik ---------- */
const syncMood = (k, f) => {
  const m = +(f.mm || f.mp); if (!m || !K.d.h) return;
  const h = K.d.h; h.journal[k] = Object.assign(h.journal[k] || {}, { m });
};
const said = () => { const s = K.$('#jr-state'); if (s) s.textContent = 'Tersimpan otomatis.'; };
const curKey = () => dk(Math.min(0, +K.route().q.get('p') || 0));
const onField = e => {
  const t = e.target; if (!t || !t.closest || !t.closest('.jr-form')) return;
  const k = curKey(), x = DAYW(k);
  if (!x.tpl) x.tpl = JR().tpl;
  if (t.dataset.jfeel) { const s = new Set(x.f.feel || []); if (t.checked) s.add(t.dataset.jfeel); else s.delete(t.dataset.jfeel); x.f.feel = [...s]; }
  else if (t.dataset.jf) { x.f[t.dataset.jf] = t.type === 'radio' ? t.value : t.value.slice(0, 4000); }
  else return;
  syncMood(k, x.f); K.save(); said();
};
K.hooks.input.push(onField);
K.hooks.change.push(onField);

K.A['jr-mode'] = el => { JR().mode = el.dataset.v; K.save(); K.render(); };
K.A['jr-tpl'] = el => { const j = JR(), k = curKey(), x = DAYW(k); x.tpl = el.dataset.v; j.tpl = el.dataset.v; K.save(); K.render(); };
K.A['jr-day'] = el => { const r = K.route(); const p = Math.min(0, (+r.q.get('p') || 0) + +el.dataset.d); K.setQ({ p: p || '' }); };
K.A['jr-tool'] = el => { JR().tool = el.dataset.v; K.save(); K.$$('[data-act="jr-tool"]').forEach(b => b.setAttribute('aria-pressed', String(b === el))); inkMode(); };
K.A['jr-color'] = el => { const j = JR(); j.color = +el.dataset.v; if (j.tool !== 'pena') j.tool = 'pena'; K.save(); K.$$('[data-act="jr-color"]').forEach(b => b.setAttribute('aria-pressed', String(b === el))); K.$$('[data-act="jr-tool"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === 'pena'))); inkMode(); };
K.A['jr-width'] = el => { const j = JR(); j.width = ((j.width == null ? 1 : j.width) + 1) % 3; K.save(); const s = el.querySelector('.jr-wd'); if (s) s.className = 'jr-wd jr-wd--' + j.width; el.setAttribute('aria-label', `Ketebalan ${['tipis', 'sedang', 'tebal'][j.width]}, tekan untuk ganti`); };

/* ---------- tulis tangan ---------- */
let pad = null; // { cv, ctx, k, tpl, s (skala), list, undo }
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const colorOf = i => ({ 0: css('--c-ink') || '#222', 1: css('--c-jr-blue') || '#2d5bd7', 2: css('--c-jr-rose') || '#c2387a', 3: css('--c-jr-lime') || 'rgba(170,230,40,.45)' })[i] || css('--c-ink');
const WD = [2.2, 3.6, 6];

function strokes() { const x = DAYW(pad.k); x.ink[pad.tpl] = x.ink[pad.tpl] || []; return x.ink[pad.tpl]; }
function drawStroke(ctx, st, s) {
  const p = st.p; if (!p || p.length < 3) return;
  ctx.strokeStyle = colorOf(st.c); ctx.fillStyle = ctx.strokeStyle; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = st.c === 3 ? 0.45 : 1;
  const base = st.w * s * (st.c === 3 ? 3.2 : 1);
  if (p.length === 3) { ctx.beginPath(); ctx.arc(p[0] * s, p[1] * s, base * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; return; }
  for (let i = 3; i < p.length; i += 3) {
    const pr = (p[i + 2] == null ? 50 : p[i + 2]) / 100;
    ctx.lineWidth = Math.max(0.6, base * (st.c === 3 ? 1 : 0.55 + pr * 0.9));
    ctx.beginPath(); ctx.moveTo(p[i - 3] * s, p[i - 2] * s); ctx.lineTo(p[i] * s, p[i + 1] * s); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function redraw() {
  if (!pad) return;
  const { cv, ctx } = pad; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  const dpr = cv.width / cv.clientWidth || 1; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  strokes().forEach(st => drawStroke(ctx, st, pad.s));
}
function size() {
  if (!pad || !pad.cv.isConnected) return;
  const cv = pad.cv, r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  if (!r.width) return;
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); pad.s = r.width / W; redraw();
}
function inkMode() {
  if (!pad) return;
  const j = JR(), t = j.tool || 'pena';
  pad.cv.style.touchAction = t === 'geser' || j.penOnly ? 'pan-y pinch-zoom' : 'none';
  pad.cv.dataset.tool = t;
}
const toPage = (e) => { const r = pad.cv.getBoundingClientRect(); return [(e.clientX - r.left) / pad.s, (e.clientY - r.top) / pad.s]; };
function eraseAt(x, y) {
  const list = strokes(), rr = 14, hit = [];
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i].p;
    for (let n = 0; n < p.length; n += 3) if (Math.abs(p[n] - x) < rr && Math.abs(p[n + 1] - y) < rr) { hit.push(i); break; }
  }
  if (!hit.length) return;
  const gone = hit.map(i => list.splice(i, 1)[0]);
  pad.undo.push({ t: 'erase', s: gone }); redraw();
}
let saveT = 0;
const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => { K.save(); said(); }, 400); };

function attach() {
  const cv = K.$('.jr-ink');
  if (!cv) { pad = null; return; }
  if (pad && pad.cv === cv) return;
  const sh = cv.closest('.jr-sheet');
  pad = { cv, ctx: cv.getContext && cv.getContext('2d'), k: curKey(), tpl: sh.dataset.tpl, s: 1, undo: [], cur: null, pid: null };
  if (!pad.ctx) { pad = null; return; }
  inkMode(); size();
  if (window.ResizeObserver) new ResizeObserver(() => size()).observe(cv);
  cv.addEventListener('pointerdown', e => {
    const j = JR(), tool = j.tool || 'pena';
    if (e.pointerType === 'pen' && !j.penOnly) { j.penOnly = true; K.save(); inkMode(); K.toast('Pena terdeteksi. Sekarang jari dipakai untuk menggeser halaman.'); const n = K.$('.jr-note'); if (n) n.textContent = 'Pena terdeteksi: tulis dengan pena, geser halaman dengan jari.'; }
    if (tool === 'geser') return;
    if (j.penOnly && e.pointerType === 'touch') return;
    if (e.button > 0) return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId); pad.pid = e.pointerId;
    const [x, y] = toPage(e);
    if (tool === 'hapus') { pad.cur = { erase: true }; eraseAt(x, y); return; }
    const pr = e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5;
    pad.cur = { c: j.color || 0, w: WD[j.width == null ? 1 : j.width], p: [Math.round(x), Math.round(y), Math.round(pr * 100)] };
  });
  cv.addEventListener('pointermove', e => {
    if (!pad.cur || e.pointerId !== pad.pid) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    (evs.length ? evs : [e]).forEach(ev => {
      const [x, y] = toPage(ev);
      if (pad.cur.erase) { eraseAt(x, y); return; }
      const p = pad.cur.p, lx = p[p.length - 3], ly = p[p.length - 2];
      if (Math.abs(x - lx) + Math.abs(y - ly) < 1.2) return;
      const pr = ev.pointerType === 'pen' ? (ev.pressure || 0.5) : 0.5;
      p.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(pr * 100));
      const ctx = pad.ctx; drawStroke(ctx, { c: pad.cur.c, w: pad.cur.w, p: p.slice(-6) }, pad.s);
    });
  });
  const end = e => {
    if (!pad.cur || e.pointerId !== pad.pid) return;
    if (!pad.cur.erase) { const st = pad.cur; st.p = st.p.map(n => Math.round(n)); strokes().push(st); pad.undo.push({ t: 'add', s: st }); drawStroke(pad.ctx, st, pad.s); }
    pad.cur = null; pad.pid = null; saveSoon();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
K.A['jr-undo'] = () => {
  if (!pad) return; const u = pad.undo.pop(); if (!u) return K.toast('Belum ada yang bisa diurungkan.');
  const list = strokes();
  if (u.t === 'add') { const i = list.lastIndexOf(u.s); if (i >= 0) list.splice(i, 1); } else list.push(...u.s);
  redraw(); saveSoon();
};
K.A['jr-clear'] = () => {
  if (!pad) return; const list = strokes(); if (!list.length) return K.toast('Halaman ini masih kosong.');
  const prev = list.splice(0, list.length); redraw(); K.save();
  K.toast('Halaman dikosongkan.', () => { strokes().push(...prev); redraw(); K.save(); });
};
K.A['jr-png'] = () => {
  if (!pad) return;
  const svg = K.$('.jr-tpl'); if (!svg) return;
  const c = document.createElement('canvas'), sc = 1.6; c.width = W * sc; c.height = HP * sc;
  const ctx = c.getContext('2d'); if (!ctx) return;
  const bg = css('--c-bg') || '#fff', ink = css('--c-ink') || '#222', line = css('--c-line-2') || '#ccc', mute = css('--c-muted') || '#777';
  const clone = svg.cloneNode(true); clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', W); clone.setAttribute('height', HP);
  clone.insertAdjacentHTML('afterbegin', `<style>text{font:500 24px sans-serif;fill:${ink}}.jr-title{font:800 44px sans-serif}.jr-date{font-size:22px;text-anchor:end;fill:${mute}}.jr-s{font-size:21px;fill:${mute}}.jr-end{text-anchor:end}line,rect,circle,path{fill:none;stroke:${line};stroke-width:2}.jr-face circle,.jr-face path{stroke:${mute}}.jr-dot,.jr-dotg{fill:${mute};stroke:none}.jr-rule{stroke:${mute}}</style><rect width="100%" height="100%" style="fill:${bg};stroke:none"/>`);
  const img = new Image();
  img.onload = () => {
    ctx.drawImage(img, 0, 0, c.width, c.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0); strokes().forEach(st => drawStroke(ctx, st, sc));
    c.toBlob(b => { if (!b) return; if (K.saveBlob) K.saveBlob(`jurnal-${pad.k}.png`, b); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `jurnal-${pad.k}.png`; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); } K.toast('Halaman disimpan sebagai gambar.'); }, 'image/png');
  };
  img.onerror = () => K.toast('Gambar halaman belum bisa dibuat di perangkat ini.');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
};

// pasang kanvas setelah tiap render
const render0 = K.render;
K.render = (...a) => { const r = render0.apply(K, a); pad = null; attach(); if (document.body) document.body.classList.toggle('on-jurnal', K.route().path.split('/')[0] === 'jurnal'); return r; };

// tautan dari Beranda: tombol menuju jurnal lengkap di ubin "Satu baris hari ini"
const home0 = K.V.beranda;
if (home0) K.V.beranda = (...a) => { const html = home0(...a); return html.replace(/(<small class="help" id="jx-state"[^]*?<\/small>)/, `$1<a class="link jr-go" href="#/jurnal">${K.I.jurnal}Buka jurnal lengkap</a>`); };
K.jr = { DAY, DAYW, keyT, dk, curKey, said, area, JR };
})();
