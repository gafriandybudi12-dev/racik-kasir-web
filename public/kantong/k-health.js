/* Kantong: halaman Hari ini (uang dan sehat dalam satu layar) dan halaman Sehat.
   Air minum, tidur, kebiasaan, hitungan bertahan, satu baris jurnal, daftar yang ada di kepala, berat badan. */
(function () {
'use strict';
const K = window.K, { esc } = K;
const H = () => K.d.h;
const dk = (off = 0) => K.day(K.sod(Date.now()) + off * K.DAY);
const keyT = k => { const [y, m, d] = k.split('-').map(Number); return +new Date(y, m - 1, d); };
const lastDays = n => Array.from({ length: n }, (_, i) => dk(i - n + 1));
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const dec = (n, dg = 1) => (+n || 0).toLocaleString('id-ID', { maximumFractionDigits: dg });
K.MOODS = ['Berat', 'Kurang', 'Biasa', 'Baik', 'Senang'];

/* ikon tambahan */
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
Object.assign(K.I, {
  sehat: K.I.sehat,
  air: P('<path d="M12 3.5s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z"/>'),
  tidur: P('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
  centang: P('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  api: P('<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 3 0-3 0-5.5 1-8.5z"/>'),
  pena: P('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  minus: P('<path d="M5 12h14"/>'),
  hapus: P('<path d="M5 7h14M10 11v6M14 11v6M6.5 7l1 13h9l1-13M9.5 7V4.5h5V7"/>'),
  lari: P('<circle cx="14.5" cy="4.5" r="2"/><path d="m8 21 3-6 3 2.5V22M6 11.5l3.5-3 4 1 2.5 3.5 3 .5M11 15l1.5-5.5"/>'),
  pil: P('<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="m9.5 8.5 5 7"/>'),
  kalender: P('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M8 13.5h0M12 13.5h0M16 13.5h0M8 17h0M12 17h0"/>'),
  timbang: P('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 9.5a5 5 0 0 1 7 0L12 12z"/>'),
});

/* simpan, gambar ulang, lalu kembalikan fokus ke tombol yang sama */
K.refocus = (el, sel) => {
  const s = sel || (el && el.dataset ? `[data-act="${el.dataset.act}"]${el.dataset.id ? `[data-id="${el.dataset.id}"]` : ''}${el.dataset.day ? `[data-day="${el.dataset.day}"]` : ''}` : '');
  K.save();
  if (s) K.after = () => { const n = K.$(s); if (n) n.focus({ preventScroll: true }); };
  K.render();
};

/* ===== kebiasaan dan hitungan bertahan ===== */
K.hStreak = hb => { let n = 0, i = hb.days[dk(0)] ? 0 : -1; while (hb.days[dk(i)]) { n++; i--; } return n; };
K.sDays = s => Math.max(0, Math.round((K.sod(Date.now()) - s.start) / K.DAY));
const amountIn = line => {
  const m = line.match(/(?:\brp\.?\s*)(\d[\d.,]*)\s*(ribu|rb|k|juta|jt)?\b|\b(\d[\d.,]*)\s*(ribu|rb|k|juta|jt)\b/i);
  if (!m) return 0;
  const n = K.num((m[1] || m[3]) + (m[2] || m[4] || ''));
  return isFinite(n) && n > 0 ? n : 0;
};

/* ===== Hari ini ===== */
const weekKeys = () => { const t = K.sod(Date.now()), dow = (new Date(t).getDay() + 6) % 7; return Array.from({ length: 7 }, (_, i) => K.day(t + (i - dow) * K.DAY)); };
const hm = v => { const m = Math.round((+v || 0) * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const lt = n => dec(n * 0.25, 2);
K.MEDALS = [3, 7, 14, 30, 60, 100, 180, 365];
K.chkRow = (key, label) => { const on = (K.d.h.checks[dk(0)] || {})[key]; return `<label class="check check--tile"><input type="checkbox" data-chk="${key}" ${on ? 'checked' : ''}><span>${label}</span></label>`; };

/* setengah lingkaran tidur: empat zona dihitung dari targetmu */
K.sleepZone = (v, g) => v == null ? -1 : v < g - 1.5 ? 0 : v < g - 0.5 ? 1 : v <= g + 1.5 ? 2 : 3;
K.ZONES = ['Kurang', 'Lumayan', 'Cukup', 'Kelebihan'];
K.gauge = (v, g) => {
  const lo = 3, hi = 12, cx = 100, cy = 100, r = 80, cl = x => Math.min(hi, Math.max(lo, x));
  const pt = x => { const a = Math.PI * (1 - (cl(x) - lo) / (hi - lo)); return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  const arc = (a, b) => { const [x1, y1] = pt(a), [x2, y2] = pt(b); return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  const b = [lo, g - 1.5, g - 0.5, g + 1.5, hi], z = K.sleepZone(v, g);
  const seg = b.slice(0, 4).map((a, i) => `<path class="gauge__z${i === z ? ' is-on' : ''}${i === 2 ? ' z-ok' : ''}" d="${arc(a + (i ? 0.12 : 0), b[i + 1] - (i < 3 ? 0.12 : 0))}"/>`).join('');
  const m = v != null ? pt(v) : null;
  return `<svg class="gauge" viewBox="0 0 200 108" aria-hidden="true" focusable="false"><path class="gauge__bg" d="${arc(lo, hi)}"/>${seg}${m ? `<circle class="gauge__dot" cx="${m[0].toFixed(1)}" cy="${m[1].toFixed(1)}" r="8"/>` : ''}</svg>`;
};
/* gelas air: tinggi air mengikuti gelas yang sudah diminum */
K.glassArt = (n, goal) => {
  const f = Math.min(1, goal ? n / goal : 0), top = 8 + 86 * (1 - f);
  return `<svg class="cup" viewBox="0 0 80 100" aria-hidden="true" focusable="false"><defs><clipPath id="cup-c"><path d="M9 6h62l-8 88a3 3 0 0 1-3 2.5H20A3 3 0 0 1 17 94z"/></clipPath></defs>
    <g clip-path="url(#cup-c)"><rect class="cup__w" x="0" y="${top.toFixed(1)}" width="80" height="100"/>${f > 0 ? `<path class="cup__wave" d="M0 ${top.toFixed(1)}q10 -4 20 0t20 0t20 0t20 0v4H0z"/>` : ''}</g>
    <path class="cup__edge" d="M9 6h62l-8 88a3 3 0 0 1-3 2.5H20A3 3 0 0 1 17 94z"/><path class="cup__shine" d="M19 16l5 66"/></svg>`;
};
/* cincin medali: maju dari medali terakhir ke medali berikutnya */
K.ring = (n) => {
  const nx = K.MEDALS.find(m => m > n), pv = [0, ...K.MEDALS].filter(m => m <= n).pop() || 0;
  const f = nx ? (n - pv) / (nx - pv) : 1, C = 2 * Math.PI * 19;
  return `<span class="ring"><svg viewBox="0 0 44 44" aria-hidden="true" focusable="false"><circle class="ring__bg" cx="22" cy="22" r="19"/><circle class="ring__fg" cx="22" cy="22" r="19" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 22 22)"/></svg><span class="ring__n num">${n}</span></span>`;
};
/* setahun dalam kotak kecil: makin terang, makin banyak yang tercapai hari itu */
K.dayScore = k => {
  const h = K.d.h; let s = 0;
  if (h.habits.length && h.habits.filter(x => x.days[k]).length * 2 >= h.habits.length) s++;
  if ((h.water[k] || 0) >= h.wgoal) s++;
  if (h.sleep[k] != null && h.sleep[k] >= h.sgoal - 0.5) s++;
  const m = h.move[k]; if (m && (m.w || (m.s || 0) >= h.stepgoal)) s++;
  if (h.journal[k] && (h.journal[k].m || h.journal[k].x)) s++;
  return Math.min(4, s);
};
K.heat = () => {
  const y = new Date().getFullYear(), t0 = +new Date(y, 0, 1), today = K.sod(Date.now()), off = (new Date(t0).getDay() + 6) % 7;
  const n = Math.round((+new Date(y + 1, 0, 1) - t0) / K.DAY), cols = Math.ceil((n + off) / 7), S = 13, top = 16;
  let cells = '', labs = '', filled = 0, lastM = -1;
  for (let i = 0; i < n; i++) {
    const t = +new Date(y, 0, 1 + i), col = Math.floor((i + off) / 7), row = (i + off) % 7, k = K.day(t);
    const lv = t > today ? -1 : K.dayScore(k); if (lv > 0) filled++;
    cells += `<rect class="${lv < 0 ? 'hx' : 'h' + lv}" style="--c:${col}" x="${col * S}" y="${top + row * S}" width="10" height="10" rx="2.5"/>`;
    const mo = new Date(t).getMonth(); if (mo !== lastM && row === 0 || (mo !== lastM && i === 0)) { labs += `<text class="heat__m" x="${col * S}" y="10">${esc(K.dfmt(t, { month: 'short' }))}</text>`; lastM = mo; }
  }
  const days = Math.round((today - t0) / K.DAY) + 1;
  return { filled, days, y, svg: `<svg class="heat__g" viewBox="0 0 ${cols * S} ${top + 7 * S}" role="img" aria-label="Setahun ${y}: ${filled} dari ${days} hari sudah ada yang tercapai">${labs}${cells}</svg>` };
};

K.V.beranda = () => {
  const d = K.d, h = d.h, k = dk(0), a = K.allow();
  const used = a.daily > 0 ? Math.min(1, a.todaySpend / a.daily) : (a.todaySpend > 0 ? 1 : 0);
  const endTxt = K.dfmt(a.end - K.DAY, { day: 'numeric', month: 'long' });
  const todos = h.todos.filter(t => !t.done || K.day(t.doneAt || 0) === k);
  const habLeft = h.habits.filter(x => !x.days[k]).length;
  const billsWeek = d.bills.filter(b => b.next <= Date.now() + 7 * K.DAY).length;
  const bits = [];
  if (h.habits.length) bits.push(habLeft ? `${habLeft} kebiasaan belum dicentang` : 'semua kebiasaan sudah dicentang');
  if (billsWeek) bits.push(`${billsWeek} tagihan minggu ini`);
  const open = h.todos.filter(t => !t.done).length; if (open) bits.push(`${open} hal di daftar`);
  const water = h.water[k] || 0, sleep = h.sleep[k], j = h.journal[k] || {};
  const sl = lastDays(7), wk = weekKeys(), mv = h.move[k] || {}, moved = wk.filter(x => h.move[x] && h.move[x].w).length;
  const z = K.sleepZone(sleep, h.sgoal), ht = K.heat(), sp = h.suppDays[k] || {};
  return `<div class="page-head"><div><h1>${esc(K.dfmt(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' }))}</h1>
    <p class="muted">${bits.length ? esc(bits.join(', ').replace(/^./, c => c.toUpperCase())) + '.' : `Halo, ${esc(d.name)}. Belum ada yang menunggu hari ini.`}</p></div></div>
  <div class="bento">
    <section class="tile tile--heat" aria-labelledby="t-tahun">
      <div class="tile__top"><h2 id="t-tahun" class="tile__h">${K.I.kalender}Setahun ${ht.y}</h2><span class="small muted">${ht.filled} dari ${ht.days} hari ada yang tercapai</span></div>
      <div class="heat">${ht.svg}</div>
      <p class="heat__key small muted" aria-hidden="true">Sedikit <i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i> Banyak</p>
    </section>

    <section class="tile tile--money" aria-labelledby="t-uang">
      <h2 id="t-uang" class="tile__h">${K.I.tunai}${a.rest >= 0 ? 'Masih aman dipakai hari ini' : 'Hari ini sudah lewat jatah'}</h2>
      <p class="hero-card__fig num${a.rest < 0 ? ' neg' : ''}" data-v="${Math.abs(Math.round(a.rest))}">${K.rp(Math.abs(a.rest))}</p>
      <div class="meter" role="img" aria-label="Terpakai hari ini ${K.pct(used * 100)} dari jatah"><span style="transform:scaleX(${used.toFixed(3)})"></span></div>
      <p class="tile__sub">Jatah harian <strong class="num">${K.rp(a.daily)}</strong> sampai ${esc(endTxt)}, ${a.left} hari lagi. Hari ini terpakai <span class="num">${K.rp(a.todaySpend)}</span>.</p>
      <p class="small muted">${a.how === 'anggaran' ? 'Dihitung dari sisa anggaranmu.' : `Dihitung dari saldo dompet${a.bills ? `, sudah dikurangi tagihan ${K.rp(a.bills)} sebelum gajian` : ''}.`}</p>
      <div class="row-btns"><button type="button" class="btn btn--primary" data-act="tx-new" data-type="out">${K.I.plus}Catat keluar</button><button type="button" class="btn" data-act="tx-new" data-type="in">Catat masuk</button><button type="button" class="btn" data-act="np-open">${K.I.paste}Tempel notifikasi</button></div>
    </section>

    <section class="tile tile--dump" aria-labelledby="t-kepala">
      <h2 id="t-kepala" class="tile__h">${K.I.pena}Kosongkan kepala</h2>
      <form id="dump" class="dump" novalidate>
        <label class="sr" for="f-dump">Yang ada di kepala, satu hal per baris</label>
        <textarea class="in" id="f-dump" name="dump" rows="3" placeholder="Satu hal per baris, misalnya&#10;beli bunga 50rb&#10;telepon ibu jam 7"></textarea>
        <div class="dump__foot"><small class="help">Yang ada nominalnya bisa langsung dicatat sebagai pengeluaran.</small><button type="submit" class="btn btn--s">Pilah</button></div>
      </form>
      ${todos.length ? `<ul class="todos">${todos.map(t => `<li class="todo${t.done ? ' is-done' : ''}">
        <button type="button" class="tick" data-act="todo-tick" data-id="${t.id}" aria-pressed="${t.done ? 'true' : 'false'}" aria-label="${t.done ? 'Batal selesai' : 'Tandai selesai'}: ${esc(t.text)}">${K.I.centang}</button>
        <span class="todo__t">${esc(t.text)}</span>
        ${t.amt && !t.logged ? `<button type="button" class="btn btn--s" data-act="todo-catat" data-id="${t.id}">Catat ${K.rp(t.amt, { show: true })}</button>` : ''}
        <button type="button" class="icon-btn" data-act="todo-del" data-id="${t.id}" aria-label="Hapus ${esc(t.text)}">${K.I.close}</button></li>`).join('')}</ul>` : ''}
    </section>

    <section class="tile tile--sleep" aria-labelledby="t-tidur">
      <div class="tile__top"><h2 id="t-tidur" class="tile__h">${K.I.tidur}Tidur semalam</h2><span class="badge${z === 2 ? ' badge--ok' : ''}">${z < 0 ? `Target ${dec(h.sgoal)} jam` : K.ZONES[z]}</span></div>
      <div class="gauge-wrap">${K.gauge(sleep, h.sgoal)}<p class="gauge__read"><span class="big num">${sleep != null ? hm(sleep) : '0:00'}</span><span class="big__u">${sleep != null ? 'jam' : 'belum diisi'}</span></p></div>
      <p class="zones small" aria-label="Zona tidur">${K.ZONES.map((x, i) => `<span${i === z ? ' class="is-on"' : ''}>${x}</span>`).join('')}</p>
      <div class="grid2 times">
        ${K.field('bed', 'Tidur jam', h.bed[k] || '', { type: 'time' })}
        ${K.field('wake', 'Bangun jam', h.wake[k] || '', { type: 'time' })}
      </div>
      <div class="row-btns"><button type="button" class="icon-btn icon-btn--line" data-act="s-sub" aria-label="Kurangi setengah jam">${K.I.minus}</button><button type="button" class="icon-btn icon-btn--line" data-act="s-add" aria-label="Tambah setengah jam">${K.I.plus}</button><span class="small muted">Atau isi jam tidur dan bangun</span></div>
      ${K.chkRow('hp', 'HP disimpan 30 menit sebelum tidur')}
    </section>

    <section class="tile tile--water" aria-labelledby="t-air">
      <div class="tile__top"><h2 id="t-air" class="tile__h">${K.I.air}Air minum</h2><span class="badge${water >= h.wgoal ? ' badge--ok' : ''}">${water >= h.wgoal ? 'Target tercapai' : `${h.wgoal - water} gelas lagi`}</span></div>
      <div class="water">${K.glassArt(water, h.wgoal)}<div class="water__t"><p class="big num">${water}<span class="big__u"> dari ${h.wgoal} gelas</span></p><p class="small muted num">${lt(water)} dari ${lt(h.wgoal)} liter</p></div></div>
      <div class="glass" role="img" aria-label="${water} dari ${h.wgoal} gelas">${Array.from({ length: Math.max(h.wgoal, water) }, (_, i) => `<span class="${i < water ? 'on' : ''}"></span>`).join('')}</div>
      <div class="row-btns"><button type="button" class="btn btn--primary" data-act="w-add">${K.I.plus}Gelas</button><button type="button" class="btn" data-act="w-bottle">${K.I.plus}Botol 0,5 L</button><button type="button" class="icon-btn icon-btn--line" data-act="w-sub" aria-label="Kurangi satu gelas" ${water ? '' : 'disabled'}>${K.I.minus}</button></div>
      ${K.chkRow('sayur', 'Makan sayur hari ini')}
    </section>

    <section class="tile tile--move" aria-labelledby="t-gerak">
      <div class="tile__top"><h2 id="t-gerak" class="tile__h">${K.I.lari}Gerak</h2><span class="small muted">${moved} dari ${h.mgoal} kali minggu ini</span></div>
      <p class="pips" role="img" aria-label="Olahraga minggu ini ${moved} dari ${h.mgoal} kali">${Array.from({ length: Math.max(h.mgoal, moved) }, (_, i) => `<i class="${i < moved ? 'on' : ''}"></i>`).join('')}</p>
      <button type="button" class="done-pill" data-act="m-tick" aria-pressed="${mv.w ? 'true' : 'false'}"><span class="done-pill__i">${K.I.centang}</span>${mv.w ? 'Olahraga hari ini selesai' : 'Tandai olahraga hari ini'}</button>
      <form id="stepf" class="inline-form" novalidate>${K.field('steps', 'Langkah hari ini', mv.s ? String(mv.s) : '', { type: 'number', mode: 'numeric', ph: String(h.stepgoal), min: 0, max: 100000 })}<button type="submit" class="btn">Simpan</button></form>
      <div class="meter meter--soft" role="img" aria-label="Langkah ${K.pct(Math.min(100, (mv.s || 0) / h.stepgoal * 100))} dari target"><span style="transform:scaleX(${Math.min(1, (mv.s || 0) / h.stepgoal).toFixed(3)})"></span></div>
      <p class="small muted num">Target ${h.stepgoal.toLocaleString('id-ID')} langkah sehari</p>
      ${K.chkRow('regang', 'Peregangan 10 menit')}
    </section>

    <section class="tile tile--habits" aria-labelledby="t-kebiasaan">
      <div class="tile__top"><h2 id="t-kebiasaan" class="tile__h">${K.I.centang}Kebiasaan</h2>${h.habits.length ? `<span class="small muted">${h.habits.length - habLeft} dari ${h.habits.length} hari ini</span>` : ''}</div>
      ${h.habits.length ? `<ul class="habits">${h.habits.map(hb => { const st = K.hStreak(hb), w7 = sl.filter(x => hb.days[x]).length; return `<li class="habit">
        <button type="button" class="tick" data-act="h-tick" data-id="${hb.id}" data-day="${k}" aria-pressed="${hb.days[k] ? 'true' : 'false'}" aria-label="${esc(hb.name)} hari ini">${K.I.centang}</button>
        <span class="habit__main"><span class="habit__t">${esc(hb.name)}</span><span class="small muted">${w7} dari 7 hari${st > 1 ? `, ${st} hari beruntun` : ''}</span></span>
        <span class="dots" role="img" aria-label="Tujuh hari terakhir: ${w7} kali">${sl.map(x => `<i class="${hb.days[x] ? 'on' : ''}"></i>`).join('')}</span></li>`; }).join('')}</ul>
        <a class="small" href="#/sehat">Atur kebiasaan</a>` : `<p class="muted small">Pilih dua atau tiga kebiasaan kecil, misalnya jalan 30 menit atau baca 10 halaman, lalu centang tiap hari.</p><div><button type="button" class="btn btn--s" data-act="hb-new">${K.I.plus}Tambah kebiasaan</button></div>`}
    </section>

    <section class="tile" aria-labelledby="t-bertahan">
      <div class="tile__top"><h2 id="t-bertahan" class="tile__h">${K.I.api}Bertahan</h2>${h.streaks.length ? '<a class="small" href="#/sehat">Atur</a>' : ''}</div>
      ${h.streaks.length ? `<ul class="streaks">${h.streaks.map(s => { const n = K.sDays(s), nx = K.MEDALS.find(m => m > n), got = K.MEDALS.filter(m => m <= n).length; return `<li class="streak">${K.ring(n)}<span class="streak__main"><span class="habit__t">${esc(s.name)}</span><span class="small muted">${n} hari. ${nx ? `Medali berikutnya di ${nx} hari` : 'Semua medali terkumpul'}${got ? `, sudah ${got} medali` : ''}${s.best ? `. Terlama ${s.best} hari` : ''}.</span></span><button type="button" class="btn btn--s" data-act="st-reset" data-id="${s.id}">Ulang</button></li>`; }).join('')}</ul>`
        : `<p class="muted small">Hitung berapa hari kamu bertahan tanpa sesuatu, misalnya tanpa begadang atau tanpa jajan kopi. Medali datang di hari ke 3, 7, 14 dan 30.</p><div><button type="button" class="btn btn--s" data-act="st-new">${K.I.plus}Tambah hitungan</button></div>`}
    </section>

    <section class="tile" aria-labelledby="t-vitamin">
      <div class="tile__top"><h2 id="t-vitamin" class="tile__h">${K.I.pil}Vitamin dan suplemen</h2>${h.supp.length ? `<span class="small muted">${h.supp.filter(x => sp[x.id]).length} dari ${h.supp.length}</span>` : ''}</div>
      ${h.supp.length ? `<ul class="habits">${h.supp.map(x => `<li class="habit"><button type="button" class="tick" data-act="p-tick" data-id="${x.id}" aria-pressed="${sp[x.id] ? 'true' : 'false'}" aria-label="${esc(x.name)} sudah diminum hari ini">${K.I.centang}</button><span class="habit__main"><span class="habit__t">${esc(x.name)}</span></span><button type="button" class="icon-btn" data-act="p-del" data-id="${x.id}" aria-label="Hapus ${esc(x.name)}">${K.I.close}</button></li>`).join('')}</ul>` : '<p class="muted small">Tulis vitamin atau suplemen yang kamu minum tiap hari, lalu centang setelah diminum.</p>'}
      <form id="spf" class="inline-form" novalidate>${K.field('pname', 'Tambah vitamin', '', { ph: 'Vitamin C' })}<button type="submit" class="btn">Tambah</button></form>
    </section>

    <section class="tile tile--journal" aria-labelledby="t-jurnal">
      <h2 id="t-jurnal" class="tile__h">${K.I.buku}Satu baris hari ini</h2>
      <fieldset class="moods"><legend class="small muted">Rasanya hari ini</legend>${K.MOODS.map((m, i) => `<label class="mood"><input type="radio" name="mood" value="${i + 1}" ${j.m === i + 1 ? 'checked' : ''}><span>${m}</span></label>`).join('')}</fieldset>
      <label class="field" for="f-jx"><span class="sr">Satu hal yang ingin diingat dari hari ini</span><input class="in" id="f-jx" name="jx" value="${esc(j.x || '')}" placeholder="Satu hal yang ingin diingat dari hari ini" autocomplete="off" maxlength="200"></label>
      <small class="help" id="jx-state" aria-live="polite">${j.x ? 'Tersimpan.' : 'Tersimpan otomatis saat kamu pindah dari kotak ini.'}</small>
    </section>
  </div>
  <h2 class="sec-h">Uang periode ini</h2>
  ${K.moneyHome()}
  ${K.crossNote()}`;
};

/* ===== grafik batang kecil (dimulai dari nol, satu warna aksen) ===== */
K.miniBars = (vals, labels, goal, unit) => {
  const w = 22, gap = 6, H0 = 56, top = Math.max(goal || 0, ...vals.map(v => +v || 0)) || 1, W = vals.length * (w + gap) - gap;
  const y = v => H0 - (v / top) * H0;
  return `<svg class="mini" viewBox="0 -4 ${W} ${H0 + 22}" role="img" aria-label="${vals.length} hari terakhir: ${vals.map((v, i) => `${labels[i]} ${v != null ? dec(v) + ' ' + unit : 'kosong'}`).join(', ')}">
    <line class="mini__base" x1="0" x2="${W}" y1="${H0}" y2="${H0}"/>
    ${goal ? `<line class="mini__goal" x1="0" x2="${W}" y1="${y(goal).toFixed(1)}" y2="${y(goal).toFixed(1)}"/>` : ''}
    ${vals.map((v, i) => `<rect class="${v != null && goal && v >= goal ? 'mini__ok' : 'mini__bar'}" x="${i * (w + gap)}" y="${y(+v || 0).toFixed(1)}" width="${w}" height="${(H0 - y(+v || 0)).toFixed(1)}" rx="3"/>
    <text class="mini__l" x="${i * (w + gap) + w / 2}" y="${H0 + 16}" text-anchor="middle">${esc(labels[i])}</text>`).join('')}</svg>`;
};

/* ===== uang dan sehat: catatan dari datamu sendiri, muncul setelah datanya cukup ===== */
K.crossNote = () => {
  const h = K.d.h, days = lastDays(45).slice(0, -1), out = [];
  const spendOf = k => K.spend([keyT(k), keyT(k) + K.DAY]);
  const enough = days.filter(k => h.sleep[k] >= h.sgoal), short = days.filter(k => h.sleep[k] != null && h.sleep[k] < h.sgoal);
  if (enough.length >= 4 && short.length >= 4) {
    const a = avg(enough.map(spendOf)), b = avg(short.map(spendOf));
    if (a > 0 && b > 0 && Math.abs(b / a - 1) >= 0.1) out.push(`Di hari kamu tidur cukup, pengeluaranmu rata-rata <strong class="num">${K.rp(a)}</strong>. Di hari kurang tidur, <strong class="num">${K.rp(b)}</strong>, ${b > a ? 'lebih boros' : 'lebih hemat'} ${K.pct(Math.abs(b / a - 1) * 100)}.`);
  }
  const low = days.filter(k => h.journal[k] && h.journal[k].m && h.journal[k].m <= 2), good = days.filter(k => h.journal[k] && h.journal[k].m >= 4);
  if (low.length >= 3 && good.length >= 3) {
    const a = avg(good.map(spendOf)), b = avg(low.map(spendOf));
    if (a > 0 && b > 0 && Math.abs(b / a - 1) >= 0.1) out.push(`Di hari yang terasa berat, pengeluaranmu rata-rata <strong class="num">${K.rp(b)}</strong>, dibanding <strong class="num">${K.rp(a)}</strong> di hari yang terasa baik.`);
  }
  return out.length ? `<section class="block block--cross"><div class="block__head"><h2>Uang dan sehat</h2></div><ul class="notes">${out.map(x => `<li>${x}</li>`).join('')}</ul><p class="small muted">Dihitung dari catatan ${days.length} hari terakhir. Ini pola, bukan sebab pasti.</p></section>` : '';
};

/* ===== aksi Hari ini ===== */
K.A['submit:dump'] = f => {
  const lines = String(f.dump || '').split('\n').map(x => x.trim()).filter(Boolean);
  if (!lines.length) return K.invalid('dump', 'Tulis dulu yang ada di kepala, satu hal per baris.');
  lines.forEach(text => K.d.h.todos.push({ id: K.uid(), text: text.slice(0, 140), amt: amountIn(text), done: false, t: Date.now() }));
  K.refocus(null, '#f-dump');
  K.toast(`${lines.length} hal masuk daftar.`);
};
K.A['todo-tick'] = el => { const t = K.d.h.todos.find(x => x.id === el.dataset.id); if (!t) return; t.done = !t.done; t.doneAt = t.done ? Date.now() : 0; K.refocus(el); };
K.A['todo-del'] = el => {
  const h = K.d.h, i = h.todos.findIndex(x => x.id === el.dataset.id); if (i < 0) return;
  const [t] = h.todos.splice(i, 1); K.refocus(null, '#f-dump');
  K.toast('Dihapus dari daftar.', () => { h.todos.splice(i, 0, t); K.save(); K.render(); });
};
K.A['todo-catat'] = el => {
  const t = K.d.h.todos.find(x => x.id === el.dataset.id); if (!t) return;
  K.pendingTodo = t.id;
  K.txForm(null, { type: 'out', amt: t.amt, note: t.text.replace(/(?:\brp\.?\s*)?\d[\d.,]*\s*(?:ribu|rb|k|juta|jt)?\b/i, '').replace(/\s{2,}/g, ' ').trim().slice(0, 60) });
};
/* setelah transaksi dari daftar tersimpan, tandai hal itu sudah dicatat */
const saveTx = K.A['submit:txf'];
K.A['submit:txf'] = (f, el) => {
  const before = K.d.tx.length; saveTx(f, el);
  if (K.pendingTodo && K.d.tx.length > before) { const t = K.d.h.todos.find(x => x.id === K.pendingTodo); if (t) { t.logged = true; t.done = true; t.doneAt = Date.now(); K.save(); K.render(); } }
  K.pendingTodo = null;
};
K.A['w-add'] = el => { const h = K.d.h, k = dk(0); h.water[k] = (h.water[k] || 0) + 1; K.refocus(el); };
K.A['w-sub'] = el => { const h = K.d.h, k = dk(0); h.water[k] = Math.max(0, (h.water[k] || 0) - 1); K.refocus(el.disabled ? null : el, '[data-act="w-add"]'); };
const sleepStep = (el, d) => { const h = K.d.h, k = dk(0); const cur = h.sleep[k] != null ? h.sleep[k] : h.sgoal - d; h.sleep[k] = Math.min(16, Math.max(0, cur + d)); K.refocus(el); };
K.A['s-add'] = el => sleepStep(el, 0.5);
K.A['s-sub'] = el => sleepStep(el, -0.5);
K.A['w-bottle'] = el => { const h = K.d.h, k = dk(0); h.water[k] = (h.water[k] || 0) + 2; K.refocus(el); K.toast('Satu botol 0,5 liter, dihitung dua gelas.'); };
K.A['m-tick'] = el => { const h = K.d.h, k = dk(0), m = h.move[k] = h.move[k] || {}; m.w = m.w ? 0 : 1; K.refocus(el); };
K.A['submit:stepf'] = f => {
  const n = Math.round(K.num(f.steps));
  if (!(n >= 0 && n <= 100000)) return K.invalid('steps', 'Isi jumlah langkah, misalnya 6500.');
  const h = K.d.h, k = dk(0); h.move[k] = Object.assign(h.move[k] || {}, { s: n });
  K.refocus(null, '#f-steps'); K.toast(n >= h.stepgoal ? 'Target langkah hari ini tercapai.' : 'Langkah tersimpan.');
};
K.A['p-tick'] = el => { const h = K.d.h, k = dk(0), m = h.suppDays[k] = h.suppDays[k] || {}; if (m[el.dataset.id]) delete m[el.dataset.id]; else m[el.dataset.id] = 1; K.refocus(el); };
K.A['submit:spf'] = f => {
  if (!f.pname) return K.invalid('pname', 'Tulis nama vitaminnya.');
  K.d.h.supp.push({ id: K.uid(), name: f.pname.slice(0, 40) }); K.refocus(null, '#f-pname');
};
K.A['p-del'] = el => {
  const h = K.d.h, i = h.supp.findIndex(x => x.id === el.dataset.id); if (i < 0) return;
  const [x] = h.supp.splice(i, 1); K.refocus(null, '#f-pname');
  K.toast(`${x.name} dihapus.`, () => { h.supp.splice(i, 0, x); K.save(); K.render(); });
};
K.A['h-tick'] = el => { const hb = K.d.h.habits.find(x => x.id === el.dataset.id); if (!hb) return; const k = el.dataset.day; if (hb.days[k]) delete hb.days[k]; else hb.days[k] = 1; K.refocus(el); };
K.A['st-reset'] = el => {
  const s = K.d.h.streaks.find(x => x.id === el.dataset.id); if (!s) return;
  const prev = { start: s.start, best: s.best || 0 }, n = K.sDays(s);
  s.best = Math.max(s.best || 0, n); s.start = K.sod(Date.now()); K.refocus(el);
  K.toast(`${s.name} diulang dari nol. Rekor ${s.best} hari tersimpan.`, () => { Object.assign(s, prev); K.save(); K.render(); });
};
K.hooks = K.hooks || { input: [], change: [] };
K.onInputMore = e => K.hooks.input.forEach(f => f(e));
K.onChangeMore = e => K.hooks.change.forEach(f => f(e));
K.hooks.change.push(e => {
  const t = e.target, k = dk(0), h = K.d.h;
  if (t.name === 'mood' && t.closest('.moods')) { h.journal[k] = Object.assign(h.journal[k] || {}, { m: +t.value }); K.save(); }
  if (t.id === 'f-jx') { h.journal[k] = Object.assign(h.journal[k] || {}, { x: t.value.trim().slice(0, 200) }); K.save(); const s = K.$('#jx-state'); if (s) s.textContent = 'Tersimpan.'; }
  if (t.dataset && t.dataset.chk) { const c = h.checks[k] = h.checks[k] || {}; if (t.checked) c[t.dataset.chk] = 1; else delete c[t.dataset.chk]; K.save(); }
  if (t.id === 'f-bed' || t.id === 'f-wake') {
    h[t.name][k] = t.value; if (!t.value) delete h[t.name][k];
    const b = h.bed[k], w = h.wake[k];
    if (b && w) { const mm = s => { const [x, y] = s.split(':').map(Number); return x * 60 + y; }; const df = (mm(w) - mm(b) + 1440) % 1440; if (df) h.sleep[k] = Math.round(df / 60 * 100) / 100; }
    K.refocus(null, '#' + t.id);
  }
  if (t.closest && t.closest('#np-list')) K.NP.sync();
});
K.hooks.input.push(e => { if (e.target.id === 'f-ntext') K.NP.preview(); });

/* ===== halaman Sehat ===== */
K.V.sehat = q => {
  const h = K.d.h, n = q.get('lihat') === '30' ? 30 : 14, days = lastDays(n), d7 = lastDays(7);
  const sl7 = d7.map(k => h.sleep[k]).filter(v => v != null), w7 = d7.map(k => h.water[k] || 0);
  const habDone = h.habits.length ? d7.reduce((s, k) => s + h.habits.filter(x => x.days[k]).length, 0) / (h.habits.length * 7) * 100 : null;
  const wk = Object.keys(h.weight).sort(), lastW = wk.length ? h.weight[wk[wk.length - 1]] : null, firstW = wk.length > 1 ? h.weight[wk[0]] : null;
  const lab = days.map(k => n === 14 ? K.dfmt(keyT(k), { weekday: 'narrow' }) : String(+k.slice(8)));
  const jr = Object.keys(h.journal).filter(k => h.journal[k].m || h.journal[k].x).sort().reverse().slice(0, 14);
  return `<div class="page-head"><h1>Sehat</h1><div class="page-head__acts">
    <div class="seg" role="group" aria-label="Rentang"><a class="seg__b" href="#/sehat" ${n === 14 ? 'aria-current="page"' : ''}>14 hari</a><a class="seg__b" href="#/sehat?lihat=30" ${n === 30 ? 'aria-current="page"' : ''}>30 hari</a></div>
    <button type="button" class="btn" data-act="h-goals">Atur target</button></div></div>
  <section class="stats" aria-label="Tujuh hari terakhir">
    <div class="stat"><span class="stat__l">Tidur rata-rata 7 malam</span><span class="stat__v num">${sl7.length ? dec(avg(sl7)) + ' jam' : 'Belum ada'}</span></div>
    <div class="stat"><span class="stat__l">Air minum rata-rata</span><span class="stat__v num">${dec(avg(w7))} gelas</span></div>
    <div class="stat"><span class="stat__l">Kebiasaan tercentang</span><span class="stat__v num">${habDone == null ? 'Belum ada' : K.pct(habDone)}</span></div>
    <div class="stat"><span class="stat__l">Olahraga minggu ini</span><span class="stat__v num">${weekKeys().filter(k => h.move[k] && h.move[k].w).length} dari ${h.mgoal} kali</span></div>
    <div class="stat"><span class="stat__l">Berat terakhir</span><span class="stat__v num">${lastW ? dec(lastW) + ' kg' : 'Belum ada'}</span></div>
  </section>
  <div class="cols">
    <div class="col">
      <section class="block"><div class="block__head"><h2>Tidur</h2><span class="small muted">Garis putus-putus: target ${dec(h.sgoal)} jam</span></div>${K.miniBars(days.map(k => h.sleep[k]), lab, h.sgoal, 'jam')}</section>
      <section class="block"><div class="block__head"><h2>Air minum</h2><span class="small muted">Target ${h.wgoal} gelas</span></div>${K.miniBars(days.map(k => h.water[k] != null ? h.water[k] : null), lab, h.wgoal, 'gelas')}</section>
      <section class="block"><div class="block__head"><h2>Langkah</h2><span class="small muted">Target ${h.stepgoal.toLocaleString('id-ID')} langkah</span></div>${K.miniBars(days.map(k => h.move[k] && h.move[k].s != null ? Math.round(h.move[k].s / 100) / 10 : null), lab, h.stepgoal / 1000, 'ribu langkah')}</section>
      <section class="block"><div class="block__head"><h2>Kebiasaan</h2><button type="button" class="btn btn--s" data-act="hb-new">${K.I.plus}Tambah</button></div>
        ${h.habits.length ? `<div class="tbl-wrap"><table class="tbl hgrid"><caption class="sr">Kebiasaan ${n} hari terakhir. Tekan kotak untuk mencentang hari yang terlewat.</caption>
          <thead><tr><th scope="col">Kebiasaan</th>${days.slice(-7).map(k => `<th scope="col" class="c">${esc(K.dfmt(keyT(k), { weekday: 'narrow' }))}<br><span class="muted">${+k.slice(8)}</span></th>`).join('')}<th scope="col" class="r">Beruntun</th></tr></thead>
          <tbody>${h.habits.map(hb => `<tr><th scope="row"><button type="button" class="link" data-act="hb-edit" data-id="${hb.id}">${esc(hb.name)}</button></th>${days.slice(-7).map(k => `<td class="c"><button type="button" class="tick tick--s" data-act="h-tick" data-id="${hb.id}" data-day="${k}" aria-pressed="${hb.days[k] ? 'true' : 'false'}" aria-label="${esc(hb.name)}, ${esc(K.dfmt(keyT(k), { weekday: 'long', day: 'numeric', month: 'long' }))}">${K.I.centang}</button></td>`).join('')}<td class="r num">${K.hStreak(hb)}</td></tr>`).join('')}</tbody></table></div>`
        : K.empty('Belum ada kebiasaan', 'Mulai dari satu kebiasaan kecil yang mudah dicentang tiap hari.', `<button type="button" class="btn" data-act="hb-new">Tambah kebiasaan</button>`)}
      </section>
    </div>
    <div class="col">
      <section class="block"><div class="block__head"><h2>Bertahan</h2><button type="button" class="btn btn--s" data-act="st-new">${K.I.plus}Tambah</button></div>
        ${h.streaks.length ? `<ul class="rows">${h.streaks.map(s => `<li><button type="button" class="row row--btn" data-act="st-edit" data-id="${s.id}"><span class="streak__n num">${K.sDays(s)}</span><span class="row__main"><span class="row__t">${esc(s.name)}</span><span class="row__s">Sejak ${esc(K.dfmt(s.start, { day: 'numeric', month: 'long', year: 'numeric' }))}${s.best ? `, terlama ${s.best} hari` : ''}</span></span></button></li>`).join('')}</ul>`
        : K.empty('Belum ada hitungan', 'Contohnya tanpa begadang, tanpa rokok atau tanpa belanja online.', '<button type="button" class="btn" data-act="st-new">Tambah hitungan</button>')}
      </section>
      <section class="block"><div class="block__head"><h2>Berat badan</h2></div>
        <form id="wtf" class="inline-form" novalidate>${K.field('kg', 'Berat hari ini (kg)', h.weight[dk(0)] ? dec(h.weight[dk(0)]) : '', { mode: 'decimal', ph: '60,5' })}<button type="submit" class="btn">Simpan</button></form>
        ${wk.length ? `<table class="tbl"><thead><tr><th scope="col">Tanggal</th><th scope="col" class="r">Berat</th><th scope="col" class="r">Selisih</th></tr></thead><tbody>${wk.slice(-6).reverse().map((k, i, arr) => { const prev = arr[i + 1] ? h.weight[arr[i + 1]] : null, df = prev != null ? h.weight[k] - prev : null; return `<tr><td>${esc(K.dfmt(keyT(k), { day: 'numeric', month: 'short' }))}</td><td class="r num">${dec(h.weight[k])} kg</td><td class="r num muted">${df == null ? '' : (df > 0 ? '+' : df < 0 ? '−' : '') + dec(Math.abs(df)) + ' kg'}</td></tr>`; }).join('')}</tbody></table>
          ${firstW != null ? `<p class="small muted">Sejak ${esc(K.dfmt(keyT(wk[0]), { day: 'numeric', month: 'long' }))}: ${lastW - firstW === 0 ? 'tetap' : (lastW > firstW ? 'naik ' : 'turun ') + dec(Math.abs(lastW - firstW)) + ' kg'}.</p>` : ''}` : '<p class="small muted">Isi seminggu sekali di jam yang sama supaya perubahannya terbaca jujur.</p>'}
      </section>
      <section class="block"><div class="block__head"><h2>Jurnal satu baris</h2></div>
        ${jr.length ? `<ul class="journal">${jr.map(k => `<li><span class="small muted">${esc(K.dfmt(keyT(k), { weekday: 'short', day: 'numeric', month: 'short' }))}${h.journal[k].m ? ', ' + K.MOODS[h.journal[k].m - 1].toLowerCase() : ''}</span><p>${esc(h.journal[k].x || '')}</p></li>`).join('')}</ul>` : '<p class="small muted">Belum ada. Isi satu baris di halaman Hari ini, cukup sebelum tidur.</p>'}
      </section>
      ${K.crossNote()}
    </div>
  </div>`;
};

/* ===== lembar kebiasaan, hitungan bertahan, target ===== */
K.A['hb-new'] = () => K.hbForm();
K.A['hb-edit'] = el => K.hbForm(el.dataset.id);
K.hbForm = id => {
  const hb = id ? K.d.h.habits.find(x => x.id === id) : null;
  K.sheet(hb ? 'Ubah kebiasaan' : 'Kebiasaan baru', `<form id="hbf" class="stack" novalidate data-id="${hb ? hb.id : ''}">
    ${K.field('hname', 'Nama kebiasaan', hb ? hb.name : '', { req: true, ph: 'Jalan 30 menit', help: 'Tulis yang bisa dicentang dalam sehari.' })}
    ${hb ? '' : `<div class="chips" role="group" aria-label="Contoh">${['Jalan 30 menit', 'Baca 10 halaman', 'Tidur sebelum jam 11', 'Tidak jajan kopi', 'Bawa bekal'].map(x => `<button type="button" class="chip" data-act="hb-ex" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`}
  </form>`, `${hb ? '<button type="button" class="btn btn--ghost-danger" data-act="hb-del">Hapus</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="hbf" class="btn btn--primary">Simpan</button>`, { name: 'hb' });
};
K.A['hb-ex'] = el => { const i = K.$('#f-hname'); i.value = el.dataset.v; i.focus(); };
K.A['submit:hbf'] = (f, el) => {
  if (!f.hname) return K.invalid('hname', 'Beri nama kebiasaannya.');
  const id = el.dataset.id, h = K.d.h;
  if (id) h.habits.find(x => x.id === id).name = f.hname.slice(0, 60);
  else h.habits.push({ id: K.uid(), name: f.hname.slice(0, 60), days: {} });
  K.save(); K.close(); K.render(); K.toast('Kebiasaan tersimpan.');
};
K.A['hb-del'] = () => {
  const id = K.$('#hbf').dataset.id, h = K.d.h, i = h.habits.findIndex(x => x.id === id); if (i < 0) return;
  const [hb] = h.habits.splice(i, 1); K.save(); K.close(); K.render();
  K.toast(`${hb.name} dihapus.`, () => { h.habits.splice(i, 0, hb); K.save(); K.render(); });
};
K.A['st-new'] = () => K.stForm();
K.A['st-edit'] = el => K.stForm(el.dataset.id);
K.stForm = id => {
  const s = id ? K.d.h.streaks.find(x => x.id === id) : null;
  K.sheet(s ? 'Ubah hitungan' : 'Hitungan baru', `<form id="stf" class="stack" novalidate data-id="${s ? s.id : ''}">
    ${K.field('sname', 'Bertahan tanpa', s ? s.name : '', { req: true, ph: 'Tanpa begadang' })}
    ${K.field('sstart', 'Mulai sejak', K.day(s ? s.start : Date.now()), { type: 'date', max: dk(0) })}
  </form>`, `${s ? '<button type="button" class="btn btn--ghost-danger" data-act="st-del">Hapus</button>' : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="stf" class="btn btn--primary">Simpan</button>`, { name: 'st' });
};
K.A['submit:stf'] = (f, el) => {
  if (!f.sname) return K.invalid('sname', 'Tulis dulu bertahan tanpa apa.');
  const start = f.sstart ? keyT(f.sstart) : K.sod(Date.now());
  if (!isFinite(start) || start > Date.now()) return K.invalid('sstart', 'Pilih tanggal hari ini atau sebelumnya.');
  const id = el.dataset.id, h = K.d.h;
  if (id) Object.assign(h.streaks.find(x => x.id === id), { name: f.sname.slice(0, 60), start });
  else h.streaks.push({ id: K.uid(), name: f.sname.slice(0, 60), start, best: 0 });
  K.save(); K.close(); K.render(); K.toast('Hitungan tersimpan.');
};
K.A['st-del'] = () => {
  const id = K.$('#stf').dataset.id, h = K.d.h, i = h.streaks.findIndex(x => x.id === id); if (i < 0) return;
  const [s] = h.streaks.splice(i, 1); K.save(); K.close(); K.render();
  K.toast(`${s.name} dihapus.`, () => { h.streaks.splice(i, 0, s); K.save(); K.render(); });
};
K.A['h-goals'] = () => {
  const h = K.d.h;
  K.sheet('Target harian', `<form id="hgf" class="stack" novalidate>
    ${K.field('wgoal', 'Air minum per hari (gelas)', h.wgoal, { type: 'number', mode: 'numeric', min: 1, max: 20, help: 'Satu gelas sekitar 250 ml.' })}
    ${K.field('sgoal', 'Tidur per malam (jam)', dec(h.sgoal), { mode: 'decimal', help: 'Kebanyakan orang dewasa butuh 7 sampai 9 jam.' })}
    <div class="grid2">${K.field('mgoal', 'Olahraga per minggu (kali)', h.mgoal, { type: 'number', mode: 'numeric', min: 1, max: 14 })}${K.field('stepgoal', 'Langkah per hari', h.stepgoal, { type: 'number', mode: 'numeric', min: 500, max: 50000 })}</div>
  </form>`, `<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="hgf" class="btn btn--primary">Simpan</button>`, { name: 'hg' });
};
K.A['submit:hgf'] = f => {
  const w = Math.round(+f.wgoal), s = K.num(f.sgoal);
  if (!(w >= 1 && w <= 20)) return K.invalid('wgoal', 'Isi angka 1 sampai 20.');
  if (!(s >= 3 && s <= 14)) return K.invalid('sgoal', 'Isi angka 3 sampai 14, misalnya 7,5.');
  const mg = Math.round(+f.mgoal), sg = Math.round(K.num(f.stepgoal));
  if (!(mg >= 1 && mg <= 14)) return K.invalid('mgoal', 'Isi angka 1 sampai 14.');
  if (!(sg >= 500 && sg <= 50000)) return K.invalid('stepgoal', 'Isi angka 500 sampai 50.000.');
  Object.assign(K.d.h, { wgoal: w, sgoal: Math.round(s * 2) / 2, mgoal: mg, stepgoal: sg }); K.save(); K.close(); K.render(); K.toast('Target tersimpan.');
};
K.A['submit:wtf'] = f => {
  const kg = K.num(f.kg);
  if (!(kg >= 20 && kg <= 300)) return K.invalid('kg', 'Isi berat dalam kilogram, misalnya 60,5.');
  K.d.h.weight[dk(0)] = Math.round(kg * 10) / 10; K.refocus(null, '#f-kg'); K.toast('Berat hari ini tersimpan.');
};
})();
