/* Kantong: dompet sebagai kartu. Tiap dompet tampil seperti kartu bank dengan warna dan motif (termasuk motif batik
   yang digambar sendiri), ditumpuk di halaman Dompet, berputar di Beranda, dan menu cepat dari tombol tambah.
   Kartu hanya menyimpan 4 angka terakhir, tidak pernah nomor kartu lengkap. */
(function () {
'use strict';
const K = window.K, esc = K.esc;
const W = 340, H = 214;

/* ---------- motif ---------- */
const r1 = n => Math.round(n * 10) / 10;
function wave(y, amp, len, ph) { let d = `M-20 ${y}`; for (let x = -20; x <= W + 20; x += len / 2) { const k = ((x + 20) / (len / 2)) % 2 ? -1 : 1; d += ` Q${r1(x + len / 4)} ${r1(y + amp * k * (ph ? -1 : 1))} ${r1(x + len / 2)} ${y}`; } return d; }
const PAT = {
  polos: () => '',
  gelombang: () => Array.from({ length: 9 }, (_, i) => `<path d="${wave(14 + i * 24, 9, 64, i % 2)}"/>`).join(''),
  megamendung: () => { // awan berlapis, terinspirasi motif Cirebon
    let s = '';
    [[60, 150], [210, 70], [300, 190], [120, 30]].forEach(([cx, cy]) => {
      for (let k = 0; k < 4; k++) { const r = 16 + k * 11; s += `<path d="M${cx - r * 1.9} ${cy} q${r * 0.45} ${-r} ${r * 0.95} 0 q${r * 0.5} ${-r * 1.25} ${r * 1.9} 0 q${r * 0.5} ${-r * 0.9} ${r * 0.95} 0"/>`; }
    });
    return s;
  },
  kawung: () => { // empat kelopak, terinspirasi motif Yogyakarta
    let s = '';
    for (let y = 0; y <= H + 30; y += 44) for (let x = (y / 44) % 2 ? 22 : 0; x <= W + 30; x += 44) s += `<ellipse cx="${x}" cy="${y - 12}" rx="8" ry="12"/><ellipse cx="${x}" cy="${y + 12}" rx="8" ry="12"/><ellipse cx="${x - 12}" cy="${y}" rx="12" ry="8"/><ellipse cx="${x + 12}" cy="${y}" rx="12" ry="8"/>`;
    return s;
  },
  parang: () => { // pita miring berliku, terinspirasi motif parang
    let s = '';
    for (let o = -H; o < W + 40; o += 46) { let d = `M${o} ${H + 10}`; for (let t = 0; t < 7; t++) { const x = o + t * 30, y = H + 10 - t * 36; d += ` q${-14} ${-12} ${8} ${-18} q${22} ${-6} ${22} ${-18}`; void x; void y; } s += `<path d="${d}"/>`; }
    return s;
  },
  truntum: () => { // bunga kecil bertabur
    let s = '';
    for (let y = 18; y < H; y += 38) for (let x = (y / 38) % 2 ? 36 : 14; x < W; x += 44) { s += `<circle cx="${x}" cy="${y}" r="2.4"/>`; for (let a = 0; a < 8; a++) { const r = a * Math.PI / 4; s += `<path d="M${r1(x + Math.cos(r) * 5)} ${r1(y + Math.sin(r) * 5)}L${r1(x + Math.cos(r) * 10)} ${r1(y + Math.sin(r) * 10)}"/>`; } }
    return s;
  }
};
const PATS = [['polos', 'Polos', ''], ['gelombang', 'Gelombang', ''], ['megamendung', 'Mega mendung', 'Cirebon'], ['kawung', 'Kawung', 'Yogyakarta'], ['parang', 'Parang', 'Solo'], ['truntum', 'Truntum', 'Surakarta']];
const COLS = ['Biru', 'Ungu', 'Merah muda', 'Jingga', 'Hijau', 'Toska', 'Grafit', 'Emas'];
const TYPE = { bank: 'DEBIT', ewallet: 'E-WALLET', tunai: 'TUNAI', kredit: 'KREDIT' };

const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const colOf = a => a.col != null ? +a.col : ({ tunai: 4, ewallet: 5, kredit: 6 }[a.kind] ?? hash(a.name) % 6);
const patOf = a => a.pat || (a.kind === 'tunai' ? 'polos' : ['gelombang', 'kawung', 'megamendung', 'truntum'][hash(a.name) % 4]);

const ico = {
  chip: '<span class="kc__chip" aria-hidden="true"></span>',
  nfc: '<svg class="kc__nfc" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8.5a5 5 0 0 1 0 7M11.5 6a8.5 8.5 0 0 1 0 12M15 3.8a11.5 11.5 0 0 1 0 16.4"/></svg>'
};

/** Kartu untuk satu dompet. o.big = kartu utama, o.id = id elemen */
K.card = (a, o = {}) => {
  const bal = o.bal != null ? o.bal : K.bal(a.id), pat = patOf(a), pi = PATS.find(p => p[0] === pat) || PATS[0];
  const sub = pi[2] ? `${pi[1]} · ${pi[2]}` : '';
  return `<div class="kc kc--c${colOf(a)}${o.cls ? ' ' + o.cls : ''}"${o.attrs || ''}>
    <svg class="kc__pat" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${PAT[pat] ? PAT[pat]() : ''}</svg>
    <span class="kc__shine" aria-hidden="true"></span>
    <span class="kc__top"><span class="kc__name">${esc(a.name)}</span><span class="kc__bal num" data-v="${Math.round(bal)}">${K.rp(bal)}</span></span>
    <span class="kc__mid">${a.kind === 'tunai' ? K.I.tunai : a.kind === 'ewallet' ? K.I.ewallet : ico.chip}${a.kind === 'bank' || a.kind === 'kredit' ? ico.nfc : ''}</span>
    <span class="kc__bot"><span class="kc__no num">${a.last4 ? '•••• ' + esc(a.last4) : esc(a.label || (a.kind === 'tunai' ? 'Uang di dompet' : K.KIND[a.kind] || ''))}</span><span class="kc__type"><b>${TYPE[a.kind] || ''}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></span>
  </div>`;
};

/* ---------- halaman Dompet: tumpukan kartu ---------- */
let sel = null;
const ons = () => K.d.acc.filter(a => !a.off);
const head = (acts) => `<div class="page-head"><div><a class="back small" href="#/lainnya">${K.I.left}Lainnya</a><h1>Dompet</h1></div><div class="page-head__acts">${acts}</div></div>`;
const order = (list, id) => list.filter(a => a.id !== id).concat(list.filter(a => a.id === id));

function detail(a) {
  const tx = K.d.tx.filter(t => t.acc === a.id || t.to === a.id).sort((x, y) => y.t - x.t).slice(0, 4);
  const row = t => { const cat = K.d.cat.find(c => c.id === t.cat), into = t.type === 'in' || (t.type === 'move' && t.to === a.id); return `<li><button type="button" class="kd__tx" data-act="tx-open" data-id="${t.id}"><span class="kd__txn">${esc(t.note || (cat ? cat.name : t.type === 'move' ? 'Pindah dana' : 'Transaksi'))}</span><span class="small muted">${esc(K.dfmt(t.t, { day: 'numeric', month: 'short' }))}</span><span class="num ${into ? 'pos' : ''}">${into ? '+' : '−'}${K.rp(t.amt)}</span></button></li>`; };
  return `<section class="block kd" aria-live="polite" aria-labelledby="kd-h"><div class="block__head"><h2 id="kd-h">${esc(a.name)}</h2><span class="small muted">${esc(K.KIND[a.kind] || '')}${a.label ? ', ' + esc(a.label) : ''}</span></div>
    <div class="kd__acts"><button type="button" class="btn btn--primary" data-act="kc-tx" data-type="out" data-id="${a.id}">${K.I.minus}Catat keluar</button><button type="button" class="btn" data-act="kc-tx" data-type="in" data-id="${a.id}">${K.I.plus}Catat masuk</button><button type="button" class="btn" data-act="kc-tx" data-type="move" data-id="${a.id}">${K.I.tukar}Pindah dana</button><button type="button" class="btn" data-act="a-edit" data-id="${a.id}">${K.I.pena}Ubah kartu</button></div>
    ${tx.length ? `<ul class="kd__list">${tx.map(row).join('')}</ul><a class="link small" href="#/transaksi?dompet=${encodeURIComponent(a.id)}">Semua transaksi ${esc(a.name)}</a>` : '<p class="small muted">Belum ada transaksi di kartu ini.</p>'}
  </section>`;
}

K.V['lainnya/dompet'] = q => {
  const list = ons(), off = K.d.acc.filter(a => a.off);
  if (q && q.get('k') && list.some(a => a.id === q.get('k'))) sel = q.get('k');
  if (!list.some(a => a.id === sel)) sel = (list[0] || {}).id;
  const ord = order(list, sel), cur = list.find(a => a.id === sel), n = ord.length;
  const neg = list.filter(a => K.bal(a.id) < 0 && a.kind === 'kredit').reduce((s, a) => s + K.bal(a.id), 0);
  return head(`<button type="button" class="btn btn--primary" data-act="a-new">${K.I.plus}Kartu baru</button>`) + `
  <section class="kw-sum"><span class="small muted">Total saldo</span><span class="kw-sum__v num" data-v="${Math.round(K.total())}">${K.rp(K.total())}</span>${neg ? `<span class="small muted">Termasuk tagihan kartu kredit ${K.rp(-neg)}</span>` : ''}</section>
  <div class="kstack" style="--n:${n}" role="list" aria-label="Kartu dompet, ketuk untuk memilih">
    ${ord.map((a, i) => `<div role="listitem" class="kstack__i" data-id="${a.id}" style="--pos:${i};z-index:${i + 1}"><button type="button" class="kstack__b" data-act="kc-pick" data-id="${a.id}" aria-pressed="${a.id === sel}" aria-label="${esc(a.name)}, saldo ${esc(K.rp(K.bal(a.id)))}">${K.card(a)}</button></div>`).join('')}
  </div>
  ${n > 1 ? '<p class="small muted kstack__hint">Ketuk kartu di belakang untuk menariknya ke depan.</p>' : ''}
  ${cur ? detail(cur) : ''}
  ${off.length ? `<details class="block"><summary>Disimpan, tidak dipakai (${off.length})</summary><ul class="kd__list">${off.map(a => `<li><button type="button" class="kd__tx" data-act="a-edit" data-id="${a.id}"><span class="kd__txn">${esc(a.name)}</span><span class="small muted">${esc(K.KIND[a.kind] || '')}</span><span class="num">${K.rp(K.bal(a.id))}</span></button></li>`).join('')}</ul></details>` : ''}
  <p class="small muted">Kartu kredit atau paylater yang minus berarti tagihan yang belum dibayar. Kantong hanya menyimpan 4 angka terakhir kartu, bukan nomor lengkap.</p>`;
};
K.A['kc-pick'] = el => {
  const id = el.dataset.id; if (id === sel) return;
  sel = id; history.replaceState(null, '', '#/lainnya/dompet?k=' + encodeURIComponent(id));
  const st = K.$('.kstack'); if (!st) return K.render();
  const items = [...st.querySelectorAll('.kstack__i')], ids = order(items.map(i => ({ id: i.dataset.id })), id).map(x => x.id);
  items.forEach(it => { const p = ids.indexOf(it.dataset.id); it.style.setProperty('--pos', p); it.style.zIndex = p + 1; const b = it.querySelector('.kstack__b'); b.setAttribute('aria-pressed', String(it.dataset.id === id)); });
  const a = K.d.acc.find(x => x.id === id), d = K.$('.kd');
  if (a && d) { d.outerHTML = detail(a); const nd = K.$('.kd'); if (nd) nd.classList.add('is-new'); }
};
K.A['kc-tx'] = el => K.txForm(null, { type: el.dataset.type, acc: el.dataset.id });

/* ---------- editor kartu dengan pratinjau langsung ---------- */
const form0 = K.aForm;
K.aForm = id => {
  form0(id);
  const f = K.$('#af'); if (!f) return;
  const a = id ? K.d.acc.find(x => x.id === id) : { name: '', kind: 'bank' };
  const col = colOf(a.name ? a : { name: 'Kartu baru', kind: 'bank' }), pat = id ? patOf(a) : 'gelombang';
  f.insertAdjacentHTML('afterbegin', `<div class="kc-prev" aria-hidden="true">${K.card(Object.assign({ name: 'Kartu baru' }, a, { col, pat }), { bal: id ? K.bal(id) : 0 })}</div>
    <fieldset class="kc-cols"><legend class="field__l">Warna kartu</legend><div class="kc-cols__g">${COLS.map((c, i) => `<label class="kc-sw kc--c${i}"><input type="radio" name="acol" value="${i}" ${i === col ? 'checked' : ''}><span class="sr">${c}</span></label>`).join('')}</div></fieldset>
    <fieldset class="chips"><legend class="field__l">Motif</legend><div class="chips__g">${PATS.map(([v, l]) => `<label class="chip"><input type="radio" name="apat" value="${v}" ${v === pat ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`);
  const kindField = f.querySelector('[name="akind"]');
  const extra = `${K.field('alabel', 'Nama produk (boleh kosong)', a.label || '', { ph: 'Tahapan, Kartu Harian, Payday' })}
    ${K.field('alast', '4 angka terakhir kartu (boleh kosong)', a.last4 || '', { mode: 'numeric', ph: '1624', help: 'Hanya 4 angka terakhir untuk mengenali kartu. Jangan isi nomor kartu lengkap.' })}`;
  const kf = kindField && kindField.closest('.field'); if (kf) kf.insertAdjacentHTML('afterend', extra);
  const li = f.querySelector('[name="alast"]'); if (li) { li.setAttribute('maxlength', '4'); li.setAttribute('pattern', '[0-9]{4}'); li.setAttribute('autocomplete', 'off'); }
};
const preview = () => {
  const f = K.$('#af'), box = K.$('.kc-prev'); if (!f || !box) return;
  const v = Object.fromEntries(new FormData(f)), id = f.dataset.id;
  const raw = String(v.abal || '0').trim(), neg = /^[-−]/.test(raw), n = K.money(raw.replace(/^[-−]/, '') || '0');
  const a = { name: v.aname || 'Kartu baru', kind: v.akind || 'bank', col: +v.acol, pat: v.apat, label: v.alabel, last4: /^\d{4}$/.test(v.alast || '') ? v.alast : '' };
  box.innerHTML = K.card(a, { bal: isFinite(n) ? (neg ? -n : n) : (id ? K.bal(id) : 0) });
};
K.hooks.input.push(e => { if (e.target.closest && e.target.closest('#af')) preview(); });
K.hooks.change.push(e => { if (e.target.closest && e.target.closest('#af')) preview(); });
const submit0 = K.A['submit:af'];
K.A['submit:af'] = (f, el) => {
  const last = String(f.alast || '').trim();
  if (last && !/^\d{4}$/.test(last)) return K.invalid('alast', 'Isi tepat 4 angka terakhir, atau kosongkan.');
  const id = el.dataset.id, before = K.d.acc.length;
  const r = submit0(f, el);
  const a = id ? K.d.acc.find(x => x.id === id) : (K.d.acc.length > before ? K.d.acc[K.d.acc.length - 1] : null);
  if (a) { a.col = +f.acol || 0; a.pat = PAT[f.apat] ? f.apat : 'polos'; a.label = String(f.alabel || '').slice(0, 30); a.last4 = last; if (!a.label) delete a.label; if (!a.last4) delete a.last4; if (!id) sel = a.id; K.save(); K.render(); }
  return r;
};

/* ---------- Beranda: kartu berjajar ---------- */
const home0 = K.V.beranda;
K.V.beranda = (...x) => {
  const html = home0(...x), list = ons();
  if (!list.length) return html;
  const car = `<div class="kcar-h"><h2 class="sec-h">Dompet saya</h2><a class="link small" href="#/lainnya/dompet">Semua kartu</a></div>
  <div class="kcar" role="list" aria-label="Kartu dompet">${list.map(a => `<a role="listitem" class="kcar__i" href="#/lainnya/dompet?k=${encodeURIComponent(a.id)}" aria-label="${esc(a.name)}, saldo ${esc(K.rp(K.bal(a.id)))}">${K.card(a)}</a>`).join('')}</div>`;
  const at = html.indexOf('<div class="bento">');
  return at < 0 ? html + car : html.slice(0, at) + car + html.slice(at);
};

/* ---------- kartu miring mengikuti jari, kilau saat ditekan ---------- */
const still = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.addEventListener('pointermove', e => {
  if (still() || e.pointerType === 'touch' && !e.buttons) return;
  const c = e.target.closest && e.target.closest('.kc'); if (!c || c.closest('.kc-prev')) return;
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  c.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg'); c.style.setProperty('--sx', ((x + 0.5) * 100).toFixed(0) + '%');
}, { passive: true });
document.addEventListener('pointerout', e => { const c = e.target.closest && e.target.closest('.kc'); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } }, { passive: true });

/* ---------- menu cepat dari tombol tambah ---------- */
const MENU = [
  ['act', 'tx-new', 'out', 'minus', 'Pengeluaran'], ['act', 'tx-new', 'in', 'plus', 'Pemasukan'], ['act', 'tx-new', 'move', 'tukar', 'Pindah dana'],
  ['go', '#/lainnya/cepat', '', 'kilat', 'Isi cepat'], ['go', '#/lainnya/tagihan', '', 'kalender', 'Tagihan'], ['go', '#/lainnya/utang', '', 'tukar', 'Utang piutang'],
  ['go', '#/sehat/gym', '', 'barbel', 'Latihan gym'], ['go', '#/jurnal', '', 'jurnal', 'Jurnal'], ['go', '#/lainnya/dompet', '', 'kartu', 'Kartu dompet']
];
let lastFocus = null;
const closeMenu = (back) => {
  const m = K.$('.fabm'); if (!m) return;
  m.classList.add('is-out'); const fab = K.$('.fab'); if (fab) fab.setAttribute('aria-expanded', 'false');
  setTimeout(() => m.remove(), still() ? 0 : 180);
  if (back && lastFocus) lastFocus.focus();
};
K.A['fab-menu'] = el => {
  if (K.$('.fabm')) return closeMenu(true);
  lastFocus = el; el.setAttribute('aria-expanded', 'true');
  document.body.insertAdjacentHTML('beforeend', `<div class="fabm" role="dialog" aria-modal="true" aria-label="Catat cepat">
    <button type="button" class="fabm__bg" data-act="fabm-close" aria-label="Tutup menu" tabindex="-1"></button>
    <div class="fabm__p"><div class="fabm__g">${MENU.map(([k, v, t, i, l], n) => k === 'act'
      ? `<button type="button" class="fabm__b" style="--d:${n}" data-act="fabm-do" data-a="${v}" data-type="${t}">${K.I[i] || ''}<span>${l}</span></button>`
      : `<a class="fabm__b" style="--d:${n}" href="${v}" data-act="fabm-close">${K.I[i] || ''}<span>${l}</span></a>`).join('')}</div></div></div>`);
  const first = K.$('.fabm__b'); if (first) first.focus();
};
K.A['fabm-close'] = () => closeMenu(false);
K.A['fabm-do'] = el => { const t = el.dataset.type; closeMenu(false); K.txForm(null, { type: t }); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && K.$('.fabm')) { e.preventDefault(); closeMenu(true); } });
window.addEventListener('hashchange', () => closeMenu(false));
const fab = document.querySelector('.fab');
if (fab) { fab.dataset.act = 'fab-menu'; fab.setAttribute('aria-haspopup', 'dialog'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-label', 'Catat cepat'); }
})();

/* ---------- unduh APK Android (hanya di website, tidak di dalam APK) ---------- */
(function () {
  const K = window.K, more0 = K.V.lainnya;
  if (!more0) return;
  K.V.lainnya = (...x) => {
    const html = more0(...x);
    if (window.KantongAndroid) return html;
    return html + `<section class="block apk-dl" aria-labelledby="t-apk"><div class="block__head"><h2 id="t-apk">Pasang di Android</h2></div>
      <p class="small muted">Unduh aplikasi Kantong untuk Android, bisa dipakai tanpa internet. Saat memasang, izinkan "instal dari sumber tidak dikenal" kalau HP memintanya. Data di aplikasi terpisah dari data di browser ini; pindahkan lewat Pengaturan, cadangan data.</p>
      <a class="btn btn--primary" href="${/\.pages\.dev$/.test(location.hostname) ? 'unduh/Kantong.apk' : 'https://usahain-kantong.pages.dev/unduh/Kantong.apk'}" download="Kantong.apk">${K.I.unduh}Unduh Kantong untuk Android</a></section>`;
  };
})();
