/* Kantong: catatan gym, mood harian, dan saran belanja saat anggaran mulai kebablasan. */
(function () {
'use strict';
const K = window.K, { esc } = K;
const H = () => K.d.h;
const G = () => (H().gym = H().gym || []);
const dk = (off = 0) => K.day(K.sod(Date.now()) + off * K.DAY);
const keyT = k => { const [y, m, d] = String(k).split('-').map(Number); return +new Date(y, m - 1, d); };
const lastDays = n => Array.from({ length: n }, (_, i) => dk(i - n + 1));
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const dec = (n, dg = 1) => (+n || 0).toLocaleString('id-ID', { maximumFractionDigits: dg });
const num = v => { const n = parseFloat(String(v || '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const back = () => `<a class="back small" href="#/sehat">${K.I.left}Sehat</a>`;
const dayName = k => K.dfmt(keyT(k), { weekday: 'long', day: 'numeric', month: 'long' });
const ago = k => { const n = Math.round((K.sod(Date.now()) - keyT(k)) / K.DAY); return n <= 0 ? 'hari ini' : n === 1 ? 'kemarin' : n < 7 ? K.dfmt(keyT(k), { weekday: 'long' }) : `${n} hari lalu`; };

const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
Object.assign(K.I, {
  barbel: P('<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>'),
  senyum: P('<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0M9.3 9.8h.01M14.7 9.8h.01"/>'),
  saran: P('<path d="M9.5 18h5M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>'),
});

/* ================= gym ================= */
const EX = ['Bench press', 'Incline dumbbell press', 'Push up', 'Dips', 'Chest fly', 'Pull up', 'Lat pulldown', 'Barbell row', 'Seated cable row', 'Deadlift', 'Squat', 'Leg press', 'Romanian deadlift', 'Lunges', 'Leg curl', 'Leg extension', 'Calf raise', 'Overhead press', 'Lateral raise', 'Face pull', 'Bicep curl', 'Hammer curl', 'Tricep pushdown', 'Skull crusher', 'Plank', 'Crunch', 'Treadmill', 'Sepeda statis', 'Rowing machine'];
K.GYM = [['dada', 'Dada dan trisep'], ['punggung', 'Punggung dan bisep'], ['kaki', 'Kaki'], ['bahu', 'Bahu dan perut'], ['full', 'Seluruh badan'], ['kardio', 'Kardio'], ['lain', 'Lainnya']];
const gName = id => (K.GYM.find(x => x[0] === id) || K.GYM[6])[1];
const vol = s => s.items.reduce((a, i) => a + (i.s || 0) * (i.r || 0) * (i.kg || 0), 0);
const sorted = () => G().slice().sort((a, b) => b.k.localeCompare(a.k) || (b.at || 0) - (a.at || 0));
K.gymBest = (ex, skipId) => { let b = null; G().forEach(s => { if (s.id === skipId) return; s.items.forEach(i => { if (i.ex.toLowerCase() === ex.toLowerCase() && i.kg > 0 && (!b || i.kg > b.kg || (i.kg === b.kg && i.r > b.r))) b = { kg: i.kg, r: i.r, k: s.k }; }); }); return b; };

K.gymLine = () => { const s = sorted()[0]; return s ? `Terakhir ${gName(s.type).toLowerCase()}, ${ago(s.k)}` : 'Belum ada latihan tercatat'; };

K.V['sehat/gym'] = () => {
  const h = H(), all = sorted(), wk = lastDays(7), d30 = lastDays(30);
  const w = all.filter(s => wk.includes(s.k)), m = all.filter(s => d30.includes(s.k));
  const prs = {}; all.slice().reverse().forEach(s => s.items.forEach(i => { if (!(i.kg > 0)) return; const key = i.ex.toLowerCase(), p = prs[key]; if (!p || i.kg > p.kg || (i.kg === p.kg && i.r > p.r)) prs[key] = { ex: i.ex, kg: i.kg, r: i.r, k: s.k }; }));
  const prList = Object.values(prs).sort((a, b) => b.k.localeCompare(a.k)).slice(0, 8);
  const parts = K.GYM.filter(g => g[0] !== 'lain').map(([id, name]) => { const last = all.find(s => s.type === id); const n = all.filter(s => s.type === id && lastDays(14).includes(s.k)).length; return { id, name, n, last }; });
  const lapse = parts.filter(p => p.id !== 'kardio' && p.id !== 'full' && p.last && Math.round((K.sod(Date.now()) - keyT(p.last.k)) / K.DAY) >= 8);
  const mins = m.filter(s => s.min > 0).map(s => s.min);
  return `<div class="page-head"><div>${back()}<h1>Gym</h1></div><div class="page-head__acts"><button type="button" class="btn btn--primary" data-act="gym-new">${K.I.plus}Catat latihan</button></div></div>
  ${all.length ? `<section class="stats" aria-label="Ringkasan latihan">
    <div class="stat"><span class="stat__l">Latihan 7 hari</span><span class="stat__v num">${w.length} dari ${h.mgoal} kali</span></div>
    <div class="stat"><span class="stat__l">Total angkatan 7 hari</span><span class="stat__v num">${Math.round(w.reduce((a, s) => a + vol(s), 0)).toLocaleString('id-ID')} kg</span></div>
    <div class="stat"><span class="stat__l">Latihan 30 hari</span><span class="stat__v num">${m.length} kali</span></div>
    <div class="stat"><span class="stat__l">Lama rata-rata</span><span class="stat__v num">${mins.length ? Math.round(avg(mins)) + ' menit' : 'Belum ada'}</span></div>
  </section>
  <div class="cols"><div class="col">
    <section class="block"><div class="block__head"><h2>Riwayat latihan</h2></div>
      <ul class="rows">${all.slice(0, 20).map(s => `<li><button type="button" class="row row--btn" data-act="gym-edit" data-id="${s.id}">${'<span class="ico ico--gym">' + K.I.barbel + '</span>'}<span class="row__main"><span class="row__t">${esc(gName(s.type))}</span><span class="row__s">${esc(K.dfmt(keyT(s.k), { weekday: 'short', day: 'numeric', month: 'short' }))}, ${s.items.length} gerakan${s.min ? `, ${s.min} menit` : ''}</span></span><span class="row__v num">${vol(s) ? Math.round(vol(s)).toLocaleString('id-ID') + ' kg' : ''}</span></button></li>`).join('')}</ul>
    </section>
  </div><div class="col">
    <section class="block"><div class="block__head"><h2>Bagian badan, 14 hari</h2></div>
      <ul class="parts">${parts.map(p => `<li><span>${esc(p.name)}</span><span class="pips pips--s" role="img" aria-label="${esc(p.name)} ${p.n} kali">${Array.from({ length: Math.max(4, p.n) }, (_, i) => `<i class="${i < p.n ? 'on' : ''}"></i>`).join('')}</span><span class="small muted">${p.last ? esc(ago(p.last.k)) : 'belum'}</span></li>`).join('')}</ul>
      ${lapse.length ? `<p class="small">${esc(lapse.map(p => p.name).join(' dan '))} belum dilatih lebih dari seminggu.</p>` : ''}
    </section>
    <section class="block"><div class="block__head"><h2>Rekor pribadi</h2></div>
      ${prList.length ? `<table class="tbl"><thead><tr><th scope="col">Gerakan</th><th scope="col" class="r">Terberat</th><th scope="col" class="r">Tanggal</th></tr></thead><tbody>${prList.map(p => `<tr><td>${esc(p.ex)}</td><td class="r num">${dec(p.kg)} kg × ${p.r}</td><td class="r muted">${esc(K.dfmt(keyT(p.k), { day: 'numeric', month: 'short' }))}</td></tr>`).join('')}</tbody></table>` : '<p class="small muted">Isi beban di tiap gerakan, nanti rekor terberatmu tercatat di sini.</p>'}
    </section>
  </div></div>` : K.empty('Belum ada latihan', 'Catat tiap sesi gym: gerakan, set, repetisi dan bebannya. Kantong menyimpan rekormu dan mengingatkan bagian badan yang lama tidak dilatih.', `<button type="button" class="btn btn--primary" data-act="gym-new">Catat latihan pertama</button>`)}`;
};

const rowHTML = (i, it = {}) => `<li class="gymrow"><span class="gymrow__n num" aria-hidden="true">${i + 1}</span>
  <input class="in" name="ex${i}" id="f-ex${i}" list="gym-ex" placeholder="Gerakan" aria-label="Gerakan ${i + 1}" value="${esc(it.ex || '')}" autocomplete="off">
  <input class="in" name="s${i}" inputmode="numeric" placeholder="Set" aria-label="Set gerakan ${i + 1}" value="${it.s || ''}">
  <input class="in" name="r${i}" inputmode="numeric" placeholder="Rep" aria-label="Repetisi gerakan ${i + 1}" value="${it.r || ''}">
  <input class="in" name="kg${i}" inputmode="decimal" placeholder="kg" aria-label="Beban gerakan ${i + 1} dalam kg" value="${it.kg ? dec(it.kg) : ''}"></li>`;
K.gymForm = (s, pre) => {
  const src = s || pre, it = src ? src.items : [], n = Math.max(3, it.length);
  const exl = EX.concat(H().plan && H().plan.list ? [].concat(...H().plan.list.map(d => d.items.map(x => x.n))) : []).filter((e, i, a) => a.indexOf(e) === i);
  K.sheet(s ? 'Ubah latihan' : 'Catat latihan', `<form id="gymf" class="stack" novalidate><input type="hidden" name="id" value="${s ? s.id : ''}">
    <div class="grid2">${K.field('gk', 'Tanggal', src ? src.k : dk(0), { type: 'date' })}${K.field('gt', 'Bagian yang dilatih', src ? src.type : 'dada', { type: 'select', opts: K.GYM })}</div>
    <div class="gymhead small muted" aria-hidden="true"><span></span><span>Gerakan</span><span>Set</span><span>Rep</span><span>kg</span></div>
    <ol class="gymrows" id="gymrows">${Array.from({ length: n }, (_, i) => rowHTML(i, it[i])).join('')}</ol>
    <small id="h-gym" class="help" aria-live="polite"></small>
    <datalist id="gym-ex">${exl.map(e => `<option value="${esc(e)}">`).join('')}</datalist>
    <div class="row-btns"><button type="button" class="btn btn--s" data-act="gym-row">${K.I.plus}Tambah gerakan</button><button type="button" class="btn btn--s" data-act="gym-last">Isi seperti latihan terakhir</button></div>
    ${K.field('gm', 'Lama latihan (menit)', src && src.min ? String(src.min) : '', { mode: 'numeric', ph: '60' })}
    ${K.field('gn', 'Catatan', s ? s.note || '' : '', { ph: 'Misalnya: bahu kiri agak pegal' })}
  </form>`, `${s ? '<button type="button" class="btn btn--ghost-danger" data-act="gym-del" data-id="' + s.id + '">Hapus</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="gymf" class="btn btn--primary">Simpan latihan</button>`, { name: 'gym', wide: true, focus: '#f-ex0' });
};
K.A['gym-new'] = () => K.gymForm(null);
K.A['gym-edit'] = el => { const s = G().find(x => x.id === el.dataset.id); if (s) K.gymForm(s); };
K.A['gym-row'] = () => { const ol = K.$('#gymrows'); if (!ol) return; const i = ol.children.length; if (i >= 15) return K.toast('Paling banyak 15 gerakan dalam satu latihan.'); ol.insertAdjacentHTML('beforeend', rowHTML(i)); const f = K.$('#f-ex' + i); if (f) f.focus(); };
K.A['gym-last'] = () => {
  const t = K.$('#f-gt').value, id = K.$('#gymf [name=id]').value, s = sorted().find(x => x.type === t && x.id !== id);
  if (!s) return K.toast(`Belum ada latihan ${gName(t).toLowerCase()} sebelumnya.`);
  const ol = K.$('#gymrows'); ol.innerHTML = Array.from({ length: Math.max(3, s.items.length) }, (_, i) => rowHTML(i, s.items[i])).join('');
  K.toast(`Terisi dari ${dayName(s.k).toLowerCase()}. Ubah bebannya kalau hari ini naik.`);
};
K.A['submit:gymf'] = f => {
  const items = [];
  for (let i = 0; i < 15; i++) { const ex = (f['ex' + i] || '').trim().slice(0, 70); if (!ex) continue; items.push({ ex, s: Math.min(50, Math.round(num(f['s' + i]))) || 0, r: Math.min(500, Math.round(num(f['r' + i]))) || 0, kg: Math.min(1000, Math.round(num(f['kg' + i]) * 4) / 4) || 0 }); }
  if (!items.length) { const h = K.$('#h-gym'); if (h) { h.textContent = 'Isi paling sedikit satu gerakan.'; h.classList.add('err'); } const e = K.$('#f-ex0'); if (e) e.focus(); return; }
  const k = /^\d{4}-\d{2}-\d{2}$/.test(f.gk || '') ? f.gk : dk(0);
  if (k > dk(0)) return K.invalid('gk', 'Tanggalnya belum lewat.');
  const rec = { k, type: K.GYM.some(g => g[0] === f.gt) ? f.gt : 'lain', min: Math.min(600, Math.round(num(f.gm))) || 0, note: (f.gn || '').slice(0, 120), items };
  let s = f.id && G().find(x => x.id === f.id);
  const prs = items.filter(i => i.kg > 0).map(i => { const b = K.gymBest(i.ex, s && s.id); return b && i.kg > b.kg ? i : null; }).filter(Boolean);
  if (s) { Object.assign(s, rec); delete s.sample; } else { s = Object.assign({ id: K.uid(), at: Date.now() }, rec); G().push(s); }
  const mv = H().move[k] = H().move[k] || {}; mv.w = 1;
  K.save(); K.close(); K.render();
  K.toast(prs.length ? `Rekor baru: ${prs.map(i => `${i.ex} ${dec(i.kg)} kg`).join(', ')}.` : 'Latihan disimpan. Olahraga hari itu ikut tercentang.');
};
K.A['gym-del'] = el => {
  const i = G().findIndex(x => x.id === el.dataset.id); if (i < 0) return;
  K.confirm('Hapus latihan ini?', 'Catatan gerakan dan bebannya ikut terhapus.', 'Hapus', () => { const [x] = G().splice(i, 1); K.save(); K.render(); K.toast('Latihan dihapus.', () => { G().push(x); K.save(); K.render(); }); }, true);
};

/* ================= mood ================= */
K.ENERGY = ['Lemas', 'Lelah', 'Cukup', 'Segar', 'Penuh'];
K.FEEL = ['Tenang', 'Senang', 'Bersyukur', 'Semangat', 'Capek', 'Cemas', 'Stres', 'Sedih', 'Kesal', 'Bosan'];
K.WHY = ['Kerja', 'Kuliah', 'Uang', 'Keluarga', 'Teman', 'Pasangan', 'Kesehatan', 'Tidur', 'Cuaca'];
const J = k => H().journal[k] || {};
const moodWord = a => K.MOODS[Math.max(0, Math.min(4, Math.round(a) - 1))].toLowerCase();
const radios = (name, labels, val, legend, cls = 'moods') => `<fieldset class="${cls}"><legend class="small muted">${esc(legend)}</legend>${labels.map((m, i) => `<label class="mood${name === 'mood' || name === 'pmood' ? ' mood--' + (i + 1) : ''}"><input type="radio" name="${name}" value="${i + 1}" ${val === i + 1 ? 'checked' : ''}><span>${esc(m)}</span></label>`).join('')}</fieldset>`;
const chips = (list, on, legend, pre) => `<fieldset class="chips"><legend class="small muted">${esc(legend)}</legend><div class="chips__g">${list.map(t => `<label class="chip"><input type="checkbox" ${pre ? `name="${pre}${esc(t)}"` : `data-mtag="${esc(t)}"`} ${on.includes(t) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div></fieldset>`;

K.moodLine = () => { const ms = lastDays(7).map(k => J(k).m).filter(Boolean); return J(dk(0)).m ? `Hari ini ${K.MOODS[J(dk(0)).m - 1].toLowerCase()}${ms.length > 1 ? `, 7 hari rata-rata ${moodWord(avg(ms))}` : ''}` : 'Hari ini belum diisi'; };

/* pola: hanya hitungan dari catatan sendiri, muncul kalau datanya cukup */
const spendByDay = () => { const o = {}; K.d.tx.forEach(t => { if (t.type !== 'out' || t.cat === 'up' || t.cat === 'tab') return; const k = K.day(t.t); o[k] = (o[k] || 0) + t.amt; }); return o; };
K.moodPatterns = () => {
  const h = H(), days = lastDays(60).filter(k => J(k).m), out = [];
  if (days.length < 6) return out;
  const cmp = (yes, no) => { const a = yes.map(k => J(k).m), b = no.map(k => J(k).m); return a.length >= 3 && b.length >= 3 ? [avg(a), avg(b)] : null; };
  const sl = cmp(days.filter(k => h.sleep[k] != null && h.sleep[k] >= h.sgoal - 0.5), days.filter(k => h.sleep[k] != null && h.sleep[k] < h.sgoal - 0.5));
  if (sl && Math.abs(sl[0] - sl[1]) >= 0.3) out.push(`Di hari tidurmu cukup, mood rata-rata ${moodWord(sl[0])} (${dec(sl[0])}). Saat kurang tidur jadi ${moodWord(sl[1])} (${dec(sl[1])}).`);
  const mv = cmp(days.filter(k => h.move[k] && h.move[k].w), days.filter(k => !(h.move[k] && h.move[k].w)));
  if (mv && Math.abs(mv[0] - mv[1]) >= 0.3) out.push(`Di hari kamu olahraga, mood rata-rata ${dec(mv[0])}. Di hari tanpa olahraga ${dec(mv[1])}.`);
  const sp = spendByDay(), low = days.filter(k => J(k).m <= 2), ok = days.filter(k => J(k).m >= 3);
  if (low.length >= 3 && ok.length >= 3) { const a = avg(low.map(k => sp[k] || 0)), b = avg(ok.map(k => sp[k] || 0)); if (b > 0 && a > b * 1.25) out.push(`Di hari yang terasa berat, belanjamu rata-rata ${K.rp(a)}, lebih besar dari hari biasa (${K.rp(b)}).`); }
  const tc = {}; low.forEach(k => (J(k).g || []).filter(t => K.WHY.includes(t)).forEach(t => { tc[t] = (tc[t] || 0) + 1; }));
  const top = Object.entries(tc).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 2) out.push(`Hari yang berat paling sering soal ${top[0].toLowerCase()} (${top[1]} kali dalam 60 hari).`);
  return out;
};

K.V['sehat/mood'] = q => {
  const off = Math.min(0, +q.get('p') || 0), now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth() + off, 1);
  const y = m0.getFullYear(), mo = m0.getMonth(), nd = new Date(y, mo + 1, 0).getDate(), lead = (m0.getDay() + 6) % 7, today = dk(0);
  const keys = Array.from({ length: nd }, (_, i) => K.day(+new Date(y, mo, i + 1))), filled = keys.filter(k => J(k).m);
  const j = J(today), tags = j.g || [], label = K.dfmt(+m0, { month: 'long', year: 'numeric' });
  const fc = {}; filled.forEach(k => (J(k).g || []).filter(t => K.FEEL.includes(t)).forEach(t => { fc[t] = (fc[t] || 0) + 1; }));
  const topFeel = Object.entries(fc).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  const en = filled.map(k => J(k).e).filter(Boolean), pats = K.moodPatterns();
  return `<div class="page-head"><div>${back()}<h1>Mood</h1></div></div>
  <div class="cols"><div class="col">
    <section class="block checkin" aria-labelledby="t-cek"><div class="block__head"><h2 id="t-cek">Hari ini</h2><span class="small muted">Tersimpan otomatis</span></div>
      ${radios('mood', K.MOODS, j.m, 'Rasanya hari ini')}
      ${radios('energy', K.ENERGY, j.e, 'Tenaga')}
      ${chips(K.FEEL, tags, 'Yang paling terasa')}
      ${chips(K.WHY, tags, 'Soal apa')}
      ${K.field('jx', 'Satu baris tentang hari ini', j.x || '', { ph: 'Misalnya: presentasi lancar, lega' })}
      <p id="jx-state" class="small muted" aria-live="polite"></p>
    </section>
    <section class="block"><div class="block__head"><h2>Pola yang terlihat</h2></div>
      ${pats.length ? `<ul class="tips">${pats.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="small muted">Dihitung dari catatanmu 60 hari terakhir, bukan diagnosis.</p>` : '<p class="small muted">Isi mood minimal seminggu. Nanti Kantong menunjukkan hubungannya dengan tidur, olahraga dan belanjamu.</p>'}
    </section>
  </div><div class="col">
    <section class="block" aria-labelledby="t-mcal"><div class="block__head"><h2 id="t-mcal">Kalender mood</h2></div>
      ${K.pnav(label, off)}
      <div class="mcal__wd small muted" aria-hidden="true">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<span>${d}</span>`).join('')}</div>
      <ol class="mcal" aria-label="Mood ${esc(label)}">${Array.from({ length: lead }, () => '<li class="mcal__pad" aria-hidden="true"></li>').join('')}${keys.map((k, i) => { const v = J(k).m || 0; return `<li><button type="button" style="--d:${i}" class="mcal__d m${v}${k === today ? ' is-today' : ''}" data-act="mood-day" data-day="${k}" aria-label="${esc(dayName(k))}, ${v ? K.MOODS[v - 1].toLowerCase() : 'belum diisi'}" ${k > today ? 'disabled' : ''}><span class="num">${i + 1}</span></button></li>`; }).join('')}</ol>
      <p class="mcal__key small muted" aria-hidden="true">${K.MOODS.map((m, i) => `<span><i class="m${i + 1}"></i>${m}</span>`).join('')}</p>
    </section>
    <section class="stats stats--2" aria-label="Ringkasan ${esc(label)}">
      <div class="stat"><span class="stat__l">Hari terisi</span><span class="stat__v num">${filled.length} dari ${off === 0 ? now.getDate() : nd}</span></div>
      <div class="stat"><span class="stat__l">Mood rata-rata</span><span class="stat__v">${filled.length ? esc(K.MOODS[Math.round(avg(filled.map(k => J(k).m))) - 1]) : 'Belum ada'}</span></div>
      <div class="stat"><span class="stat__l">Tenaga rata-rata</span><span class="stat__v">${en.length ? esc(K.ENERGY[Math.round(avg(en)) - 1]) : 'Belum ada'}</span></div>
      <div class="stat"><span class="stat__l">Paling sering terasa</span><span class="stat__v">${topFeel.length ? esc(topFeel.join(', ')) : 'Belum ada'}</span></div>
    </section>
  </div></div>`;
};
K.hooks.change.push(e => {
  const t = e.target, k = dk(0), h = H();
  if (t.name === 'energy' && t.closest('.checkin')) { h.journal[k] = Object.assign(h.journal[k] || {}, { e: +t.value }); K.save(); }
  if (t.dataset && t.dataset.mtag) { const j = h.journal[k] = h.journal[k] || {}; const g = new Set(j.g || []); if (t.checked) g.add(t.dataset.mtag); else g.delete(t.dataset.mtag); j.g = [...g]; K.save(); }
  if (t.name === 'mood' && t.closest('.checkin')) K.refocus(null, `.checkin input[name=mood][value="${t.value}"]`);
});
K.A['mood-day'] = el => {
  const k = el.dataset.day; if (!k || k > dk(0)) return; const j = J(k), tags = j.g || [];
  K.sheet(dayName(k), `<form id="moodf" class="stack" novalidate><input type="hidden" name="day" value="${k}">
    ${radios('pmood', K.MOODS, j.m, 'Rasanya hari itu')}${radios('penergy', K.ENERGY, j.e, 'Tenaga')}
    ${chips(K.FEEL, tags, 'Yang paling terasa', 't_')}${chips(K.WHY, tags, 'Soal apa', 't_')}
    ${K.field('px', 'Satu baris', j.x || '', {})}</form>`,
  `${j.m || j.x ? '<button type="button" class="btn btn--ghost-danger" data-act="mood-clear" data-day="' + k + '">Kosongkan</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="moodf" class="btn btn--primary">Simpan</button>`, { name: 'mood' });
};
K.A['submit:moodf'] = f => {
  const k = f.day; if (!/^\d{4}-\d{2}-\d{2}$/.test(k || '') || k > dk(0)) return K.close();
  const g = [...K.FEEL, ...K.WHY].filter(t => f['t_' + t]);
  const rec = { m: +f.pmood || 0, e: +f.penergy || 0, g, x: (f.px || '').slice(0, 200) };
  if (!rec.m && !rec.x && !g.length) return K.toast('Pilih rasanya dulu, atau tulis satu baris.');
  H().journal[k] = Object.assign(H().journal[k] || {}, rec); K.save(); K.close(); K.render(); K.toast('Mood hari itu disimpan.');
};
K.A['mood-clear'] = el => { delete H().journal[el.dataset.day]; K.save(); K.close(); K.render(); K.toast('Hari itu dikosongkan.'); };

/* ================= saran belanja ================= */
K.advice = () => {
  const d = K.d, p = K.period(0), now = Date.now(), out = [];
  const ids = Object.keys(d.bud).filter(id => d.bud[id] > 0 && id !== 'tab' && id !== 'up' && d.cat.some(c => c.id === id));
  if (!ids.length) return [{ lvl: 'info', t: 'Atur anggaran per kategori dulu. Setelah itu Kantong memberi tahu saat satu pos mulai kebablasan.' }];
  const el = Math.min(1, Math.max(0, (Math.min(now, p[1]) - p[0]) / (p[1] - p[0]))), left = Math.max(1, Math.round((p[1] - K.sod(now)) / K.DAY));
  const endTxt = K.dfmt(p[1] - K.DAY, { day: 'numeric', month: 'long' });
  const rows = ids.map(id => ({ c: K.cat(id), b: d.bud[id], s: K.spend(p, id) }));
  const spare = rows.filter(r => r.s < r.b).sort((a, b) => (b.c.grp === 'mau') - (a.c.grp === 'mau') || (b.b - b.s) - (a.b - a.s));
  rows.filter(r => r.s > r.b).sort((a, b) => (b.s - b.b) - (a.s - a.b)).forEach(r => {
    const sp = spare.find(x => x.c.id !== r.c.id && x.b - x.s >= (r.s - r.b) * 0.5);
    out.push({ lvl: 'neg', cat: r.c.id, t: `Pengeluaran ${r.c.name} sudah melewati anggaran, lewat ${K.rp(r.s - r.b)}. Masih ${left} hari sampai ${endTxt}, jadi tahan dulu pengeluaran ${r.c.name.toLowerCase()}${sp ? ` atau ambil dari ${sp.c.name} yang masih sisa ${K.rp(sp.b - sp.s)}` : ''}.` });
  });
  rows.filter(r => r.s <= r.b && r.s / r.b >= 0.8 && r.s / r.b > el + 0.15).forEach(r => out.push({ lvl: 'warn', cat: r.c.id, t: `${r.c.name} sudah terpakai ${K.pct(r.s / r.b * 100)}, padahal periode baru jalan ${K.pct(el * 100)}. Supaya cukup, batasi ${K.rp((r.b - r.s) / left)} per hari.` }));
  const tb = rows.reduce((a, r) => a + r.b, 0), ts = rows.reduce((a, r) => a + r.s, 0);
  if (el >= 0.2 && ts <= tb && ts / el > tb * 1.05) out.push({ lvl: 'warn', t: `Dengan laju sekarang, total belanja periode ini bisa sampai ${K.rp(ts / el)}, lewat ${K.rp(ts / el - tb)} dari anggaran.` });
  const a = K.allow(); if (a.rest < 0 && a.todaySpend > 0) out.push({ lvl: 'warn', t: `Hari ini sudah lewat jatah harian ${K.rp(-a.rest)}. Kelebihannya mengurangi jatah hari-hari berikutnya.` });
  const small = {}; K.inP(p, t => t.type === 'out' && t.cat !== 'up' && t.cat !== 'tab' && t.amt < 50000).forEach(t => { const o = small[t.cat] = small[t.cat] || { n: 0, s: 0 }; o.n++; o.s += t.amt; });
  const leak = Object.entries(small).filter(([, o]) => o.n >= 8 && o.s >= 150000).sort((x, y) => y[1].s - x[1].s)[0];
  if (leak) out.push({ lvl: 'info', t: `Belanja kecil di ${K.cat(leak[0]).name} sudah ${leak[1].n} kali periode ini, totalnya ${K.rp(leak[1].s)}.` });
  if (!out.length) out.push({ lvl: 'ok', t: 'Semua pos masih di bawah laju wajar. Pertahankan.' });
  const rank = { neg: 0, warn: 1, info: 2, ok: 3 };
  return out.sort((x, y) => rank[x.lvl] - rank[y.lvl]);
};
const advBlock = () => { const ad = K.advice(); return `<section class="block advice" aria-labelledby="t-saran"><div class="block__head"><h2 id="t-saran">${K.I.saran}Saran</h2></div><ul class="tips">${ad.slice(0, 5).map(x => `<li class="tip tip--${x.lvl}">${esc(x.t)}</li>`).join('')}</ul></section>`; };
const anggaran0 = K.V.anggaran;
K.V.anggaran = q => {
  const html = anggaran0(q); if ((+q.get('p') || 0) !== 0) return html;
  const i = html.indexOf('<div class="pnav">'), j = i < 0 ? -1 : html.indexOf('</div>', i);
  return j < 0 ? html : html.slice(0, j + 6) + advBlock() + html.slice(j + 6);
};
const beranda0 = K.V.beranda;
K.V.beranda = q => {
  let html = beranda0(q);
  const t = K.advice().find(x => x.lvl === 'neg' || x.lvl === 'warn');
  const i = html.indexOf('<section class="tile tile--money"'), j = i < 0 ? -1 : html.indexOf('<div class="row-btns">', i);
  if (t && j > 0) html = html.slice(0, j) + `<p class="money-tip">${esc(t.t)} <a href="#/anggaran">Lihat saran</a></p>` + html.slice(j);
  const mv = html.indexOf('data-act="m-tick"'), mvEnd = mv < 0 ? -1 : html.indexOf('</button>', mv);
  if (mvEnd > 0) html = html.slice(0, mvEnd + 9) + `<p class="gym-link small"><span class="muted">${esc(K.gymLine())}.</span> <button type="button" class="link" data-act="gym-new">Catat latihan gym</button></p>` + html.slice(mvEnd + 9);
  const jt = html.indexOf('id="t-jurnal"'), jtEnd = jt < 0 ? -1 : html.indexOf('</h2>', jt);
  if (jtEnd > 0) html = html.slice(0, jtEnd + 5) + '<a class="tile__more small" href="#/sehat/mood">Kalender mood</a>' + html.slice(jtEnd + 5);
  return html;
};
const sehat0 = K.V.sehat;
K.V.sehat = q => {
  const html = sehat0(q), i = html.indexOf('<section class="stats"');
  const links = `<nav class="hub2" aria-label="Catatan sehat lain">
    <a class="hub2__a" href="#/sehat/gym"><span class="ico ico--gym">${K.I.barbel}</span><span class="hub2__t"><strong>Gym</strong><span class="small muted">${esc(K.gymLine())}</span></span>${K.I.right}</a>
    <a class="hub2__a" href="#/sehat/mood"><span class="ico ico--mood">${K.I.senyum}</span><span class="hub2__t"><strong>Mood</strong><span class="small muted">${esc(K.moodLine())}</span></span>${K.I.right}</a></nav>`;
  return i < 0 ? html + links : html.slice(0, i) + links + html.slice(i);
};

/* peringatan langsung saat transaksi baru membuat satu pos lewat atau hampir habis */
const saveTx = K.A['submit:txf'];
K.A['submit:txf'] = (f, el) => {
  const p = K.period(0), cat = f.cat, b = K.d.bud[cat], watch = f.type === 'out' && b > 0 && cat !== 'tab' && cat !== 'up';
  const before = watch ? K.spend(p, cat) : 0;
  saveTx(f, el);
  if (!watch || !K.$('#layer').hidden) return;
  const after = K.spend(p, cat), name = K.cat(cat).name;
  if (before <= b && after > b) K.toast(`Pengeluaran ${name} sudah melewati anggaran, lewat ${K.rp(after - b)}.`);
  else if (before < b * 0.8 && after >= b * 0.8 && after <= b) K.toast(`${name} sudah terpakai ${K.pct(after / b * 100)} dari anggaran. Sisa ${K.rp(b - after)}.`);
};

/* contoh data: latihan dan mood yang lebih lengkap */
const sample0 = K.sample;
K.sample = () => {
  sample0(); const h = H(), keys = (K.d.sampleKeys || []).slice().sort(); let seed = 11, n = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plan = { dada: ['Bench press', 'Incline dumbbell press', 'Dips', 'Tricep pushdown'], punggung: ['Lat pulldown', 'Barbell row', 'Seated cable row', 'Bicep curl'], kaki: ['Squat', 'Leg press', 'Romanian deadlift', 'Calf raise'], bahu: ['Overhead press', 'Lateral raise', 'Face pull', 'Plank'] };
  const base = { 'Bench press': 40, 'Incline dumbbell press': 14, 'Dips': 0, 'Tricep pushdown': 20, 'Lat pulldown': 40, 'Barbell row': 35, 'Seated cable row': 35, 'Bicep curl': 10, 'Squat': 50, 'Leg press': 90, 'Romanian deadlift': 45, 'Calf raise': 40, 'Overhead press': 25, 'Lateral raise': 6, 'Face pull': 15, 'Plank': 0 };
  const order = ['dada', 'punggung', 'kaki', 'bahu'], wd = keys.filter(k => h.move[k] && h.move[k].w);
  wd.forEach((k, i) => {
    const type = order[i % 4], prog = Math.floor(i / 4) * 2.5;
    G().push({ id: 'gs' + (n++), at: keyT(k) + 18 * 36e5, sample: true, k, type, min: 45 + Math.round(rnd() * 30), note: '', items: plan[type].map(ex => ({ ex, s: 3, r: ex === 'Plank' ? 1 : 8 + Math.round(rnd() * 4), kg: base[ex] ? base[ex] + prog : 0 })) });
  });
  keys.forEach(k => { const j = h.journal[k]; if (!j || !j.m) return; j.e = Math.max(1, Math.min(5, j.m + Math.round(rnd() * 2) - 1)); j.g = [K.FEEL[j.m >= 4 ? Math.floor(rnd() * 4) : 4 + Math.floor(rnd() * 6)], K.WHY[Math.floor(rnd() * K.WHY.length)]]; });
};
const unsample0 = K.unsample;
K.unsample = () => { unsample0(); H().gym = G().filter(s => !s.sample); };
})();
