/* Kantong: tampilan kaca bening. Ikon berwarna di judul halaman dan judul bagian,
   riak dan pantulan kecil di setiap tekan. Hanya transform dan opacity; mati sendiri bila perangkat minta gerak dikurangi. */
(function () {
'use strict';
const K = window.K, D = document;
const calm = () => !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- ikon di judul ---------- */
const PAGE = {
  transaksi: ['transaksi', 2], anggaran: ['anggaran', 0], 'anggaran/rencana': ['target', 0], laporan: ['laporan', 3], lainnya: ['lainnya', 7], sehat: ['sehat', 4],
  'sehat/gym': ['barbel', 4], 'sehat/mood': ['senyum', 6], 'sehat/kalori': ['piring', 1], 'sehat/rekor': ['piala', 6], 'sehat/rencana': ['kalender', 2], 'sehat/gerak': ['lari', 5],
  'lainnya/cepat': ['kilat', 6], 'lainnya/target': ['target', 0], 'lainnya/tagihan': ['tiket', 4], 'lainnya/utang': ['tukar', 7], 'lainnya/bunga': ['persen', 5],
  'lainnya/dompet': ['ewallet', 3], 'lainnya/kategori': ['daftar', 2], 'lainnya/atur': ['kunci', 7],
};
const SEC = [
  [/tidur/i, 'tidur', 3], [/air minum/i, 'air', 2], [/langkah/i, 'lari', 5], [/kebiasaan/i, 'centang', 0], [/bertahan/i, 'api', 1], [/berat badan|badanmu|data badan/i, 'timbang', 7],
  [/jurnal|catatan untukmu/i, 'pena', 3], [/rekor/i, 'piala', 6], [/riwayat latihan|semua gerakan|bagian badan|cara naik/i, 'barbel', 4], [/makan|menu|kalori/i, 'piring', 1],
  [/tabungan/i, 'target', 0], [/dompet/i, 'ewallet', 3], [/segera dibayar|tagihan/i, 'tiket', 4], [/anggaran/i, 'anggaran', 0], [/uang masuk|ke mana uang|enam periode|uang dan sehat/i, 'laporan', 3],
  [/sering kamu catat|terakhir dicatat/i, 'kilat', 6], [/pola|saran/i, 'saran', 6], [/kunci pin|aktivasi/i, 'kunci', 7], [/pertanyaan|belum punya rencana/i, 'saran', 6], [/data|umum/i, 'daftar', 2],
];
const badge = (k, h, cls) => K.I[k] ? `<span class="ico ico--c${h} ${cls}" aria-hidden="true">${K.I[k]}</span>` : '';
K.decor = () => {
  const path = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'beranda';
  const h1 = K.$('#main .page-head h1'), p = PAGE[path];
  if (h1 && p && !h1.querySelector('.ico')) h1.insertAdjacentHTML('afterbegin', badge(p[0], p[1], 'ico--h1'));
  K.$$('#main .block__head > h2').forEach(h => {
    if (h.querySelector('svg, .ico')) return;
    const m = SEC.find(([re]) => re.test(h.textContent)); if (m) h.insertAdjacentHTML('afterbegin', badge(m[1], m[2], 'ico--h2'));
  });
};
const render0 = K.render;
K.render = () => { render0(); K.decor(); };

/* ---------- riak dan pantulan saat ditekan ---------- */
const PRESS = 'button, a.btn, a.hub2__a, a.seg__b, .nav a, label.chip, label.seg__b, .tick, summary';
const SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
let held = null;
const ripple = (el, e) => {
  const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
  let box = el.querySelector(':scope > .rip');
  if (!box) { box = D.createElement('span'); box.className = 'rip'; box.setAttribute('aria-hidden', 'true'); el.append(box); }
  const d = Math.hypot(r.width, r.height) * 2, dot = D.createElement('i');
  dot.style.width = dot.style.height = d + 'px';
  dot.style.left = (e.clientX - r.left - d / 2) + 'px'; dot.style.top = (e.clientY - r.top - d / 2) + 'px';
  dot.style.opacity = '0'; dot.style.transform = 'scale(0)'; /* tak terlihat di luar animasinya */
  box.append(dot);
  const a = dot.animate([{ transform: 'scale(0)', opacity: 0.5 }, { transform: 'scale(1)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  const gone = () => dot.remove();
  a.onfinish = gone; a.oncancel = gone; setTimeout(gone, 700);
};
D.addEventListener('pointerdown', e => {
  if (calm() || e.button > 0) return;
  const el = e.target.closest && e.target.closest(PRESS);
  if (!el || el.disabled || typeof el.animate !== 'function') return;
  held = el;
  el.animate([{ scale: '1' }, { scale: '0.95' }], { duration: 110, easing: 'ease-out', fill: 'forwards' });
  if (!el.matches('.tick, summary')) ripple(el, e);
  const ico = el.querySelector('.ico, :scope > svg');
  if (ico && typeof ico.animate === 'function') ico.animate([{ transform: 'none' }, { transform: 'rotate(-10deg) scale(1.12)' }, { transform: 'rotate(6deg)' }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
}, { passive: true });
const release = () => {
  const el = held; held = null; if (!el || !el.isConnected) return;
  el.getAnimations().forEach(a => { if (a.effect && a.effect.getKeyframes().some(k => k.scale)) a.cancel(); });
  el.animate([{ scale: '0.95' }, { scale: '1.03' }, { scale: '1' }], { duration: 420, easing: SPRING });
};
D.addEventListener('pointerup', release, { passive: true });
D.addEventListener('pointercancel', release, { passive: true });
D.addEventListener('pointerleave', e => { if (e.target === D.documentElement) release(); }, { passive: true });
})();
