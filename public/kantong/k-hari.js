/* Kantong: cerita hari ini. Lacak tempat yang dikunjungi, belanja hari itu dan siapa yang ditemui di Jurnal,
   baca notifikasi uang di aplikasi Android, dan kolom paling hemat dan paling boros di Anggaran.
   Titik lokasi dan notifikasi disimpan di perangkat ini saja. */
(function () {
'use strict';
const K = window.K, { esc } = K, N = window.KantongAndroid;
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
Object.assign(K.I, {
  lokasi: P('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/>'),
  orang: P('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><path d="M16 5.2a3 3 0 0 1 0 5.6M18 19.5a5 5 0 0 0-2.4-4.3"/>'),
  lonceng: P('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'),
  rasa: P('<circle cx="12" cy="12" r="8.5"/><path d="M8.6 14.2a4.2 4.2 0 0 0 6.8 0"/><path d="M9.2 9.6h.01M14.8 9.6h.01"/>'),
});

/* ---------- lokasi ---------- */
const LOC = () => { const d = K.d; d.loc = d.loc || {}; const l = d.loc; l.places = l.places || []; l.pts = l.pts || []; l.geo = l.geo || {}; return l; };
const R = 6371e3, rad = x => x * Math.PI / 180;
const dist = (a, b) => { const dl = rad(b.la - a.la), dn = rad(b.lo - a.lo), s = Math.sin(dl / 2) ** 2 + Math.cos(rad(a.la)) * Math.cos(rad(b.la)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(s))); };
K.locState = () => { if (N && N.locState) { try { return N.locState(); } catch (e) { return 'off'; } } return LOC().on ? 'fg' : 'off'; };
const native = () => { if (!N || !N.locs) return []; try { return JSON.parse(N.locs()) || []; } catch (e) { return []; } };
const allPts = () => native().concat(LOC().pts).filter(p => isFinite(p.la) && isFinite(p.lo)).sort((a, b) => a.t - b.t);
const gk = p => `${(+p.la).toFixed(3)},${(+p.lo).toFixed(3)}`;
const saved = p => { let best = null, bd = 160; LOC().places.forEach(x => { const d = dist(p, x); if (d < bd) { bd = d; best = x; } }); return best; };
const nameOf = p => { const s = saved(p); if (s) return s.n; const g = LOC().geo[gk(p)]; return g && g !== '-' ? g : ''; };

/* titik-titik dalam satu hari dikelompokkan jadi kunjungan: berdekatan (kurang dari 150 m) dan berurutan */
K.stays = k => {
  const t0 = K.jr ? K.jr.keyT(k) : K.sod(Date.now()), t1 = t0 + K.DAY;
  const pts = allPts().filter(p => p.t >= t0 && p.t < t1), out = [];
  pts.forEach(p => {
    const c = out[out.length - 1];
    if (c && dist(c, p) < 150) { c.end = p.t; c.n++; if (p.manual) c.manual = true; }
    else out.push({ la: p.la, lo: p.lo, t: p.t, end: p.t, n: 1, manual: !!p.manual });
  });
  const vis = out.filter((c, i) => c.manual || c.end - c.t >= 8 * 60000 || (out[i + 1] && out[i + 1].t - c.end >= 8 * 60000) || out.length === 1);
  vis.forEach(c => { c.name = nameOf(c); });
  return vis.filter((c, i) => !(i && c.name && c.name === vis[i - 1].name && (vis[i - 1].end = c.end)));
};

/* nama tempat dari peta Android, sedikit demi sedikit supaya halaman tidak macet */
let geoBusy = false;
const fillGeo = list => {
  if (!N || !N.place || geoBusy) return;
  const todo = list.filter(c => !saved(c) && !LOC().geo[gk(c)]).slice(0, 6);
  if (!todo.length) return;
  geoBusy = true;
  const step = i => {
    if (i >= todo.length) { geoBusy = false; K.save(); if (K.route().path === 'jurnal') K.render(); return; }
    let n = ''; try { n = N.place(+todo[i].la, +todo[i].lo) || ''; } catch (e) { /* tanpa nama */ }
    LOC().geo[gk(todo[i])] = n || '-';
    setTimeout(() => step(i + 1), 60);
  };
  setTimeout(() => step(0), 120);
};

/* di browser: ambil titik saat aplikasi dibuka, lalu tiap 10 menit selama terbuka */
const webPt = (manual, done) => {
  if (!navigator.geolocation) { if (done) done(false); return; }
  navigator.geolocation.getCurrentPosition(pos => {
    const l = LOC(), p = { t: Date.now(), la: +pos.coords.latitude.toFixed(5), lo: +pos.coords.longitude.toFixed(5), ac: Math.round(pos.coords.accuracy) };
    if (manual) p.manual = 1;
    const last = l.pts[l.pts.length - 1];
    if (manual || !last || dist(last, p) > 80 || p.t - last.t > 15 * 60000) { l.pts.push(p); if (l.pts.length > 1500) l.pts = l.pts.slice(-1500); K.save(); }
    if (done) done(true);
  }, () => { if (done) done(false); }, { enableHighAccuracy: !!manual, timeout: 15000, maximumAge: manual ? 0 : 5 * 60000 });
};
let webT = null;
const startWeb = () => { if (N || webT) return; webT = setInterval(() => { if (K.d && LOC().on && !document.hidden) webPt(false); }, 10 * 60000); };
if (!N) setTimeout(() => { if (K.d && LOC().on) { webPt(false); startWeb(); } }, 1500);

K.A['loc-on'] = () => {
  if (N && N.locSet) { N.locSet(true); K.toast('Izinkan lokasi. Pilih "Izinkan sepanjang waktu" supaya tempat tetap tercatat saat aplikasi ditutup.'); return; }
  webPt(true, ok => {
    if (!ok) return K.toast('Lokasi belum diizinkan. Buka pengaturan situs di browser, lalu izinkan lokasi.');
    LOC().on = true; startWeb(); K.save(); K.render(); K.toast('Lacak lokasi menyala. Tempat dicatat selama Kantong terbuka.');
  });
};
K.A['loc-off'] = () => { if (N && N.locSet) N.locSet(false); LOC().on = false; K.save(); K.render(); K.toast('Lacak lokasi dimatikan. Tempat yang sudah tercatat tetap ada.'); };
K.A['loc-bg'] = () => { if (N && N.appSettings) N.appSettings(); };
K.A['loc-here'] = el => {
  el.disabled = true; el.textContent = 'Mencari lokasi…';
  const fin = ok => { if (!ok) K.toast('Lokasi belum terbaca. Pastikan GPS menyala.'); K.render(); };
  if (N && N.sampleNow) {
    N.sampleNow();
    setTimeout(() => { const p = native().pop(); if (p && Date.now() - p.t < 20 * 60000) { LOC().pts.push({ t: Date.now(), la: p.la, lo: p.lo, manual: 1 }); K.save(); fin(true); } else fin(false); }, 2500);
  } else webPt(true, fin);
};
K.A['loc-name'] = el => {
  const la = +el.dataset.la, lo = +el.dataset.lo, cur = el.dataset.n || '';
  K.sheet('Beri nama tempat', `<form id="locf" class="stack" novalidate><input type="hidden" name="la" value="${la}"><input type="hidden" name="lo" value="${lo}">
    ${K.field('ln', 'Nama tempat', cur, { ph: 'Misalnya Rumah, Kampus, Kopi Asiang' , help: 'Kunjungan berikutnya di sekitar sini otomatis memakai nama ini.' })}</form>`,
  '<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="locf" class="btn btn--primary">Simpan</button>', { name: 'locn', focus: '#f-ln' });
};
K.A['submit:locf'] = f => {
  const n = String(f.ln || '').trim().slice(0, 40); if (!n) return K.invalid('ln', 'Isi nama tempatnya dulu.');
  const p = { la: +f.la, lo: +f.lo }, l = LOC(), s = saved(p);
  if (s) s.n = n; else l.places.push({ id: K.uid(), n, la: p.la, lo: p.lo });
  K.save(); K.close(); K.render(); K.toast(`Tersimpan sebagai ${n}.`);
};

/* ---------- jurnal: ceritakan harimu ---------- */
const hm = t => K.time(t);
const placesHTML = (k, today) => {
  const st = K.locState(), list = K.stays(k);
  fillGeo(list);
  const rows = list.map(c => `<li class="jr-pl"><span class="jr-pl__t num">${esc(hm(c.t))}${c.end - c.t > 60000 ? `–${esc(hm(c.end))}` : ''}</span><span class="jr-pl__n">${c.name ? esc(c.name) : '<span class="muted">Tempat tanpa nama</span>'}</span><button type="button" class="btn btn--s" data-act="loc-name" data-la="${c.la}" data-lo="${c.lo}" data-n="${esc(saved(c) ? saved(c).n : c.name)}">${saved(c) ? 'Ubah nama' : 'Beri nama'}</button></li>`).join('');
  const off = st === 'off' || st === 'ask';
  return `${list.length ? `<ol class="jr-pls">${rows}</ol>` : `<p class="small muted">${off ? 'Nyalakan lacak lokasi supaya tempat yang kamu datangi tercatat di sini.' : today ? 'Belum ada tempat tercatat hari ini. Tempat muncul setelah kamu singgah sekitar 10 menit.' : 'Tidak ada tempat tercatat hari itu.'}</p>`}
    <div class="row-btns">${off ? '<button type="button" class="btn btn--s btn--primary" data-act="loc-on">Nyalakan lacak lokasi</button>' : today ? '<button type="button" class="btn btn--s" data-act="loc-here">Tandai tempat ini</button>' : ''}${st === 'fg' && N ? '<button type="button" class="btn btn--s" data-act="loc-bg">Catat juga saat ditutup</button>' : ''}</div>`;
};
const buysHTML = (k, today) => {
  const t0 = K.jr.keyT(k), t1 = t0 + K.DAY, l = K.d.tx.filter(t => t.type === 'out' && t.t >= t0 && t.t < t1).sort((a, b) => a.t - b.t);
  if (!l.length) return `<p class="small muted">Belum ada pengeluaran tercatat ${today ? 'hari ini' : 'hari itu'}.</p>`;
  const sum = l.reduce((a, t) => a + t.amt, 0);
  return `<ul class="jr-buys">${l.slice(0, 6).map(t => `<li><span>${esc(t.note || K.cat(t.cat).name)}${t.pl ? `<small class="muted"> di ${esc(t.pl)}</small>` : ''}</span><span class="num">${K.rp(t.amt)}</span></li>`).join('')}</ul>
    <p class="small"><strong class="num">${K.rp(sum)}</strong> untuk ${l.length} catatan${l.length > 6 ? `, ${l.length - 6} lainnya ada di Transaksi` : ''}.</p>`;
};
const people = () => { const c = {}; Object.values(K.jr.JR().days).forEach(d => ((d.f && d.f.siapa) || []).forEach(n => { c[n] = (c[n] || 0) + 1; })); return c; };
const whoHTML = f => {
  const now = f.siapa || [], c = people(), sug = Object.keys(c).filter(n => !now.includes(n)).sort((a, b) => c[b] - c[a]).slice(0, 6);
  return `${now.length ? `<ul class="jr-who" aria-label="Orang yang kamu temui">${now.map(n => `<li class="jr-who__c"><span>${esc(n)}</span><button type="button" data-act="jr-who-del" data-v="${esc(n)}" aria-label="Hapus ${esc(n)}">${K.I.close}</button></li>`).join('')}</ul>` : ''}
    <div class="jr-who__add"><label class="sr" for="jr-who">Nama orang</label><input class="in" id="jr-who" placeholder="Nama, misalnya Raka" autocomplete="off" enterkeyhint="done"><button type="button" class="btn btn--s" data-act="jr-who-add">Tambah</button></div>
    ${sug.length ? `<div class="chips__g jr-who__sug" role="group" aria-label="Sering kamu temui">${sug.map(n => `<button type="button" class="chip chip--btn" data-act="jr-who-sug" data-v="${esc(n)}">${K.I.plus}${esc(n)}</button>`).join('')}</div>` : ''}`;
};
const feelPh = f => { const m = +(f.mm || f.mp); return m && m <= 2 ? 'Apa yang bikin hari ini terasa berat?' : m >= 4 ? 'Apa yang bikin hari ini terasa enak?' : 'Ceritakan sedikit, apa saja yang terasa hari ini.'; };
K.jrStory = (k, f) => {
  const today = k === K.jr.dk(0);
  return `<section class="jr-story" aria-labelledby="jr-st-h"><h2 id="jr-st-h" class="jr-story__h">Ceritakan harimu</h2>
    <div class="jr-story__g">
      <div class="jr-q"><h3 class="jr-q__h">${K.I.lokasi}Ke mana saja hari ini</h3>${placesHTML(k, today)}</div>
      <div class="jr-q"><h3 class="jr-q__h">${K.I.tas}Belanja dan beli apa</h3>${buysHTML(k, today)}${K.jr.area('beli', 'Yang belum tercatat', f, 2, 'Misalnya titip beli gorengan')}</div>
      <div class="jr-q"><h3 class="jr-q__h">${K.I.orang}Ketemu siapa</h3>${whoHTML(f)}</div>
      <div class="jr-q"><h3 class="jr-q__h">${K.I.rasa}Gimana perasaanmu</h3>${K.jr.area('rasa', 'Ceritakan perasaanmu', f, 3, feelPh(f))}</div>
    </div></section>`;
};
const setWho = fn => {
  const k = K.jr.curKey(), x = K.jr.DAYW(k), s = (x.f.siapa || []).slice();
  fn(s); x.f.siapa = s.slice(0, 30); if (!x.tpl) x.tpl = K.jr.JR().tpl;
  K.save(); K.render(); K.jr.said();
  const i = K.$('#jr-who'); if (i) i.focus();
};
const addWho = v => { v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 30); if (v) setWho(s => { if (!s.some(n => n.toLowerCase() === v.toLowerCase())) s.push(v); }); };
K.A['jr-who-add'] = () => addWho((K.$('#jr-who') || {}).value);
K.A['jr-who-sug'] = el => addWho(el.dataset.v);
K.A['jr-who-del'] = el => setWho(s => { const i = s.indexOf(el.dataset.v); if (i >= 0) s.splice(i, 1); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'jr-who') { e.preventDefault(); addWho(e.target.value); } });

/* catatan uang baru diberi nama tempat bila lokasinya baru saja tercatat */
const save0 = K.save;
K.save = (...a) => {
  try {
    const d = K.d, now = Date.now();
    if (d && d.tx && K.locState() !== 'off') {
      const fresh = d.tx.slice(-4).filter(t => t.type === 'out' && !t.sample && !('pl' in t) && Math.abs(now - t.t) < 15 * 60000);
      if (fresh.length) { const p = allPts().pop(); const n = p && now - p.t < 30 * 60000 ? nameOf(p) : ''; fresh.forEach(t => { t.pl = n; }); }
    }
  } catch (e) { /* lewati */ }
  return save0(...a);
};

/* ---------- notifikasi uang dari HP (aplikasi Android) ---------- */
K.notifPending = () => {
  if (!N || !N.notifs || !K.NP) return [];
  let l = []; try { l = JSON.parse(N.notifs()) || []; } catch (e) { return []; }
  const seen = new Set(K.d.nseen || []), from = K.d.nread || 0;
  return l.filter(n => n.t > from && n.x && !seen.has(K.NP.hash(n.x)));
};
if (K.NP) {
  const save1 = K.NP.save;
  K.NP.save = (...a) => { const p = K.notifPending(); if (K.NP.fromNotif && p.length) K.d.nread = Math.max(K.d.nread || 0, ...p.map(n => n.t)); K.NP.fromNotif = false; return save1(...a); };
}
K.A['nb-open'] = () => { const p = K.notifPending(); if (!p.length) return K.render(); K.NP.fromNotif = true; K.NP.open(p.map(n => n.x).join('\n\n')); };
K.A['nb-skip'] = () => { const p = K.notifPending(); if (p.length) K.d.nread = Math.max(K.d.nread || 0, ...p.map(n => n.t)); K.save(); K.render(); K.toast('Notifikasi itu dilewati.'); };
K.A['nb-perm'] = () => { if (N && N.notifSettings) N.notifSettings(); };
const banner = () => {
  const p = K.notifPending(); if (!p.length) return '';
  const apps = [...new Set(p.map(n => n.app).filter(Boolean))].slice(0, 3).join(', ');
  return `<section class="nb" aria-labelledby="t-nb"><span class="ico ico--c4">${K.I.lonceng}</span><div class="nb__m"><h2 id="t-nb" class="nb__h">${p.length} notifikasi uang belum dicatat</h2><p class="small muted">${esc(apps || 'Dari aplikasi bank atau e-wallet')}. Periksa kategorinya, lalu simpan.</p></div>
    <div class="nb__a"><button type="button" class="btn btn--s" data-act="nb-skip">Lewati</button><button type="button" class="btn btn--s btn--primary" data-act="nb-open">Periksa</button></div></section>`;
};
const home0 = K.V.beranda;
K.V.beranda = (...a) => {
  const html = home0(...a), b = banner(); if (!b) return html;
  const m = html.match(/<\/h1>[\s\S]*?<\/p>\s*<\/div>/);
  return m ? html.slice(0, m.index + m[0].length) + b + html.slice(m.index + m[0].length) : b + html;
};
K.onNative = ev => { if (!K.d || !K.$('#shell') || K.$('#shell').dataset.mode !== 'app') return; if (ev === 'resume' || ev === 'loc') { if (!K.$('.layer')) K.render(); } };

/* pengaturan di Lainnya */
const more0 = K.V.lainnya;
K.V.lainnya = (...a) => {
  const html = more0(...a), st = K.locState(), on = st !== 'off' && st !== 'ask';
  const locLine = !on ? 'Mati. Nyalakan untuk melihat tempat yang kamu datangi di Jurnal.' : st === 'bg' ? 'Menyala, juga saat aplikasi ditutup. Dicatat paling sering tiap 15 menit dan hanya saat kamu berpindah.' : N ? 'Menyala saat aplikasi dibuka. Pilih izinkan sepanjang waktu supaya tetap tercatat saat ditutup.' : 'Menyala selama Kantong terbuka di browser ini.';
  const nOn = N && N.notifOn && N.notifOn(), mb = N && N.modelMB ? N.modelMB() : 0;
  const box = `<section class="block hp-set" aria-labelledby="t-hp"><div class="block__head"><h2 id="t-hp">Di HP ini</h2></div><ul class="rows">
    <li class="row">${'<span class="ico ico--c2">' + K.I.lokasi + '</span>'}<span class="row__main"><span class="row__t">Lacak lokasi</span><span class="row__s">${esc(locLine)}</span></span><button type="button" class="btn btn--s" data-act="${on ? 'loc-off' : 'loc-on'}">${on ? 'Matikan' : 'Nyalakan'}</button></li>
    <li class="row"><span class="ico ico--c4">${K.I.lonceng}</span><span class="row__main"><span class="row__t">Baca notifikasi uang</span><span class="row__s">${N ? (nOn ? 'Menyala. Notifikasi bank dan e-wallet yang berisi nominal muncul di Hari ini untuk dicatat. Kode OTP dan PIN tidak pernah dibaca.' : 'Mati. Izinkan Kantong membaca notifikasi supaya pembayaran dan uang masuk tidak perlu diketik.') : 'Ada di aplikasi Android. Di browser, salin teks notifikasi lalu pakai Catat dari notifikasi.'}</span></span>${N ? `<button type="button" class="btn btn--s" data-act="nb-perm">${nOn ? 'Atur' : 'Izinkan'}</button>` : ''}</li>
    ${N && mb ? `<li class="row"><span class="ico ico--c1">${K.I.piring || K.I.makan}</span><span class="row__main"><span class="row__t">Pengenal foto makanan</span><span class="row__s">${mb} MB tersimpan di HP ini.</span></span><button type="button" class="btn btn--s" data-act="ft-clear">Hapus</button></li>` : ''}
  </ul></section>`;
  const i = html.indexOf('<section class="block apk-dl"');
  return i < 0 ? html + box : html.slice(0, i) + box + html.slice(i);
};

/* ---------- anggaran: paling hemat dan paling boros ---------- */
const DOW = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const spendOut = t => t.type === 'out' && t.cat !== 'up';
K.hematBoros = (p, compact) => {
  const d = K.d, now = Date.now(), elapsed = Math.min(1, Math.max(0.03, (Math.min(now, p[1]) - p[0]) / (p[1] - p[0])));
  const cats = Object.keys(d.bud || {}).filter(id => d.bud[id] > 0 && id !== 'tab' && d.cat.some(c => c.id === id)).map(id => { const s = K.spend(p, id); return { c: K.cat(id), b: d.bud[id], s, r: s / d.bud[id] - elapsed }; });
  const hemat = cats.slice().sort((a, b) => a.r - b.r)[0], boros = cats.slice().sort((a, b) => b.r - a.r)[0];
  const places = {}; K.inP(p, spendOut).forEach(t => { const n = (t.pl || t.note || '').trim(); if (!n) return; const k = n.toLowerCase(); const x = places[k] = places[k] || { n, s: 0, c: 0 }; x.s += t.amt; x.c++; });
  const pl = Object.values(places).sort((a, b) => b.s - a.s);
  const from = Math.max(p[0] - 56 * K.DAY, Math.min(...d.tx.map(t => t.t).concat(now))), days = {}, cnt = Array(7).fill(0), sum = Array(7).fill(0);
  d.tx.forEach(t => { if (spendOut(t) && t.t >= from && t.t <= now) { const k = K.day(K.sod(t.t)); days[k] = (days[k] || 0) + t.amt; } });
  for (let t = K.sod(from); t <= K.sod(now); t += K.DAY) { const w = new Date(t).getDay(); cnt[w]++; sum[w] += days[K.day(t)] || 0; }
  const avg = sum.map((s, i) => cnt[i] ? s / cnt[i] : null), wk = avg.map((v, i) => [i, v]).filter(x => x[1] != null && cnt[x[0]] >= 2);
  const dHi = wk.slice().sort((a, b) => b[1] - a[1])[0], dLo = wk.slice().sort((a, b) => a[1] - b[1])[0];
  if (!cats.length && !pl.length && !dHi) return '';
  const li = (k, v, s) => `<li><span class="hb__k small muted">${k}</span><strong class="hb__v">${esc(v)}</strong>${s ? `<span class="small">${s}</span>` : ''}</li>`;
  const good = [], bad = [];
  if (hemat && hemat.r < 0) good.push(li('Kategori', hemat.c.name, `baru terpakai ${K.pct(hemat.s / hemat.b * 100)}, wajarnya ${K.pct(elapsed * 100)} sampai hari ini`));
  if (dLo && dHi && dLo[0] !== dHi[0]) good.push(li('Hari', DOW[dLo[0]], `rata-rata ${K.rp(dLo[1])}`));
  if (pl.length > 1) { const lo = pl.filter(x => x.c >= 2).sort((a, b) => a.s / a.c - b.s / b.c)[0]; if (lo && lo !== pl[0]) good.push(li('Tempat langganan termurah', lo.n, `rata-rata ${K.rp(lo.s / lo.c)} sekali bayar`)); }
  if (boros && boros.r > 0) bad.push(li('Kategori', boros.c.name, `${boros.s > boros.b ? `lewat ${K.rp(boros.s - boros.b)}` : `sudah ${K.pct(boros.s / boros.b * 100)}`}, wajarnya ${K.pct(elapsed * 100)}`));
  if (pl[0]) bad.push(li('Tempat', pl[0].n, `${K.rp(pl[0].s)} dari ${pl[0].c} kali bayar`));
  if (dHi && (!dLo || dLo[0] !== dHi[0])) bad.push(li('Hari', DOW[dHi[0]], `rata-rata ${K.rp(dHi[1])}`));
  if (!good.length && !bad.length) return '';
  const col = (h, cls, l, empty) => `<div class="hb__c ${cls}"><h3 class="hb__h">${h}</h3>${l.length ? `<ul class="hb__l">${l.join('')}</ul>` : `<p class="small muted">${empty}</p>`}</div>`;
  return `<section class="block hb${compact ? ' hb--s' : ''}" aria-labelledby="t-hb${compact ? 's' : ''}"><div class="block__head"><h2 id="t-hb${compact ? 's' : ''}">${compact ? 'Periode lalu, paling hemat dan paling boros' : 'Paling hemat dan paling boros'}</h2></div>
    <div class="hb__g">${col('Paling hemat', 'hb__c--ok', good, 'Belum ada yang lebih hemat dari wajarnya.')}${col('Paling boros', 'hb__c--warn', bad, 'Belum ada yang melewati wajarnya. Pertahankan.')}</div>
    ${compact ? '' : '<p class="small muted">Tempat diambil dari nama tempat saat lacak lokasi menyala, atau dari catatan transaksi. Hari dihitung dari 8 minggu terakhir.</p>'}</section>`;
};
const bud0 = K.V.anggaran;
K.V.anggaran = q => {
  const html = bud0(q), off = +q.get('p') || 0, box = K.hematBoros(K.period(off));
  if (!box) return html;
  const i = html.indexOf('<ul class="buds">');
  return i < 0 ? html + box : html.slice(0, i) + box + html.slice(i);
};
const budEdit0 = K.A['bud-edit'];
K.A['bud-edit'] = (...a) => {
  budEdit0(...a);
  const f = K.$('#budf'), box = K.hematBoros(K.period(-1), true);
  if (f && box) f.insertAdjacentHTML('afterbegin', box);
};
})();
