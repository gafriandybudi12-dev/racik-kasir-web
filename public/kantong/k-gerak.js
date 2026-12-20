/* Kantong: gerak yang lebih hidup. Riak di titik sentuh, getar halus di HP, angka yang berjalan naik,
   batang yang tumbuh, isi halaman yang muncul saat digulir dan ikon menu yang memantul.
   Hanya transform dan opacity; semuanya mati bila perangkat minta gerak dikurangi. */
(function () {
'use strict';
const K = window.K, D = document, N = window.KantongAndroid;
const calm = () => !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)', SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const an = (el, kf, o) => (el && typeof el.animate === 'function' ? el.animate(kf, o) : null);
const buzz = ms => { try { if (N && N.buzz) N.buzz(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* tanpa getar */ } };

/* riak dari titik sentuh */
const RIP = '.btn, .row--btn, .qchip, .seg__b, .chip--btn, .hub2__a, .nav a, .fabm__i, .kc, .jr-tool';
D.addEventListener('pointerdown', e => {
  const el = e.target.closest && e.target.closest(RIP);
  if (!el || el.disabled || calm() || e.button > 0) return;
  const r = el.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
  el.classList.add('has-rip');
  const sp = D.createElement('span');
  sp.className = 'rip'; sp.setAttribute('aria-hidden', 'true');
  sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
  el.appendChild(sp);
  const a = an(sp, [{ transform: 'scale(0)', opacity: 0.32 }, { transform: 'scale(1)', opacity: 0 }], { duration: 620, easing: EASE });
  if (a) a.onfinish = () => sp.remove(); else sp.remove();
  if (el.matches('.btn--primary, .qchip, .nav a, .fabm__i, .seg__b')) buzz(8);
}, { passive: true });
D.addEventListener('change', e => { if (e.target && e.target.matches && e.target.matches('input[type="checkbox"], input[type="radio"]')) buzz(6); }, true);

/* angka berjalan naik: dari nilai lama bila tetap di halaman yang sama, dari nol saat halaman baru dibuka */
const parse = s => { const m = s.match(/-?\d{1,3}(?:\.\d{3})+|-?\d+/); if (!m) return null; return { v: +m[0].replace(/\./g, ''), i: m.index, n: m[0].length }; };
const fmt = v => Math.round(v).toLocaleString('id-ID');
const roll = (el, from, to, dur) => {
  const txt = el.textContent, p = parse(txt); if (!p) return;
  const pre = txt.slice(0, p.i), post = txt.slice(p.i + p.n), t0 = performance.now();
  const step = t => { if (!el.isConnected) return; const q = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - q, 3); el.textContent = pre + fmt(from + (to - from) * e) + post; if (q < 1) requestAnimationFrame(step); else el.textContent = txt; };
  requestAnimationFrame(step);
};
let lastPath = null, lastNums = {};
const NUMS = '.stat__v, .kc__bal, .hero-card__fig, .kstack__tot, .bud__top .num, .gz-meter + * .num';
const grab = () => { const o = {}; K.$$(NUMS).forEach((el, i) => { const p = parse(el.textContent); if (p) o[i] = p.v; }); return o; };

/* isi halaman muncul saat digulir ke layar */
let io = null;
const reveal = () => {
  if (calm() || !('IntersectionObserver' in window)) return;
  if (io) io.disconnect();
  io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; io.unobserve(el);
    an(el, [{ transform: 'translateY(22px) scale(0.985)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: EASE, delay: (+el.dataset.rvi || 0) * 50, fill: 'backwards' });
  }), { rootMargin: '0px 0px -6% 0px' });
  const vh = innerHeight;
  K.$$('#main .block, #main .tile, #main .bud, #main .jr-q, #main .hb__c, #main .rows > li, #main .gk-card, #main .plan-day').forEach((el, i) => {
    if (el.getBoundingClientRect().top > vh * 0.92) { el.dataset.rvi = i % 4; io.observe(el); }
  });
};

/* batang tumbuh dari kiri saat halaman baru */
const grow = () => {
  if (calm()) return;
  K.$$('#main .track__fill, #main .meter span, #main .bar__fill').forEach((s, i) => {
    if (s.getBoundingClientRect().top > innerHeight) return;
    const to = s.style.transform || 'none';
    an(s, [{ transform: 'scaleX(0)' }, { transform: to }], { duration: 760, delay: 120 + Math.min(i, 8) * 45, easing: EASE, fill: 'backwards' });
  });
};

/* ikon menu yang aktif memantul */
const pop = () => {
  if (calm()) return;
  const a = K.$('.nav a[aria-current="page"] svg');
  if (a) an(a, [{ transform: 'scale(1)' }, { transform: 'scale(1.28) translateY(-2px)' }, { transform: 'scale(1)' }], { duration: 460, easing: SPRING });
};

const render0 = K.render;
K.render = (...a) => {
  const before = grab(), prev = lastPath;
  const r = render0(...a);
  const sh = K.$('#shell'); if (!sh || sh.dataset.mode !== 'app') { lastPath = null; return r; }
  const path = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'beranda', same = path === prev;
  lastPath = path;
  if (calm() || !window.requestAnimationFrame || K.d.hide) return r;
  K.$$(NUMS).forEach((el, i) => {
    const p = parse(el.textContent); if (!p || Math.abs(p.v) > 1e13) return;
    if (same) { const was = before[i]; if (was != null && was !== p.v) roll(el, was, p.v, 520); }
    else if (p.v && el.getBoundingClientRect().top < innerHeight) roll(el, 0, p.v, 820);
  });
  if (!same) { grow(); pop(); requestAnimationFrame(reveal); }
  return r;
};

/* lembar bawah memantul pelan saat dibuka */
const sheet0 = K.sheet;
K.sheet = (...a) => {
  const r = sheet0(...a);
  if (!calm()) { const s = K.$('.layer .sheet:last-of-type') || K.$('.sheet'); if (s) an(s, [{ transform: 'translateY(40px) scale(0.97)', opacity: 0 }, { transform: 'translateY(-4px) scale(1.005)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: EASE }); }
  return r;
};

/* pesan singkat muncul dengan pantulan kecil */
const toast0 = K.toast;
K.toast = (...a) => {
  const r = toast0(...a);
  if (!calm()) requestAnimationFrame(() => { const t = K.$$('.toast').pop(); if (t) an(t, [{ transform: 'translateY(18px) scale(0.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SPRING }); });
  return r;
};
})();
