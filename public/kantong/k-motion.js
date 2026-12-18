/* Kantong: gerak. Pindah halaman yang bergeser, penanda menu yang ikut pindah, geser kiri kanan di HP,
   dan reaksi kecil saat tombol ditekan. Hanya transform dan opacity; mati sendiri bila perangkat minta gerak dikurangi. */
(function () {
'use strict';
const K = window.K, D = document;
const calm = () => !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches;
const can = el => el && typeof el.animate === 'function' && !calm();
const tabs = () => K.$$('.nav a[data-tab]');
const tabIx = () => tabs().findIndex(a => a.getAttribute('aria-current') === 'page');
const scaleOf = s => (s.style.transform.match(/scaleX\(([\d.]+)\)/) || [0, '0'])[1];
let lastPath = null, hit = null, hitAt = 0, enterT = 0;

/* catat tombol terakhir yang ditekan, supaya setelah digambar ulang tombol yang sama bisa bereaksi */
D.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('[data-act]');
  if (!b) return;
  hit = `[data-act="${b.dataset.act}"]${b.dataset.id ? `[data-id="${b.dataset.id}"]` : ''}${b.dataset.day ? `[data-day="${b.dataset.day}"]` : ''}`; hitAt = Date.now();
}, true);

/* ambil posisi lama yang berubah, lalu gerakkan dari sana ke posisi baru */
const snap = () => {
  const o = {}, cup = K.$('.cup__w'), dot = K.$('.gauge__dot');
  if (cup) o.cup = +cup.getAttribute('y');
  if (dot) o.dot = [+dot.getAttribute('cx'), +dot.getAttribute('cy')];
  o.meters = K.$$('.meter span').map(scaleOf);
  o.on = K.$$('.glass span.on').length;
  return o;
};
const play = (o, sameRoute) => {
  if (sameRoute && !calm()) {
    const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';
    const cup = K.$('.cup__w');
    if (cup && o.cup != null && can(cup)) { const dy = o.cup - +cup.getAttribute('y'); if (dy) K.$$('.cup__w, .cup__wave').forEach(el => el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 520, easing: ease })); }
    const dot = K.$('.gauge__dot');
    if (dot && o.dot && can(dot)) { const dx = o.dot[0] - +dot.getAttribute('cx'), dy = o.dot[1] - +dot.getAttribute('cy'); if (dx || dy) dot.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 520, easing: ease }); }
    K.$$('.meter span').forEach((s, i) => { const was = o.meters[i], now = scaleOf(s); if (was != null && was !== now && can(s)) s.animate([{ transform: `scaleX(${was})` }, { transform: `scaleX(${now})` }], { duration: 480, easing: ease }); });
    K.$$('.glass span.on').slice(o.on).forEach((s, i) => { if (can(s)) s.animate([{ transform: 'scaleX(0.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: i * 60, easing: ease, fill: 'backwards' }); });
    if (hit && Date.now() - hitAt < 1500) { const el = K.$(hit); if (el) { el.classList.remove('is-hit'); void el.offsetWidth; el.classList.add('is-hit'); } }
  }
  hit = null;
};

/* angka uang di Hari ini naik dari nol saat halaman dibuka */
const countUp = () => {
  const el = K.$('.tile--money .hero-card__fig'); if (!el || calm() || K.d.hide || !window.requestAnimationFrame) return;
  const end = +el.dataset.v; if (!isFinite(end) || !end) return;
  const t0 = performance.now(), dur = 700;
  const step = t => { if (!el.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 3); el.textContent = K.rp(end * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
};

const render0 = K.render;
K.render = () => {
  const main = K.$('#main'), before = snap(), prevIx = tabIx();
  const path = location.hash.replace(/^#\/?/, '').split('?')[0] || 'beranda', same = path === lastPath;
  if (main && same) main.removeAttribute('data-enter');
  render0();
  const shell = K.$('#shell'); if (!shell || shell.dataset.mode !== 'app') { lastPath = null; return; }
  const nav = K.$('.nav'), ix = tabIx(); if (nav) { nav.dataset.ind = ix >= 0 ? 'on' : 'off'; if (ix >= 0) nav.style.setProperty('--ix', ix); nav.style.setProperty('--n', tabs().length); }
  if (!same && main && !calm()) {
    main.dataset.enter = K.swipeDir || (lastPath == null ? 'in' : ix > prevIx ? 'next' : ix < prevIx ? 'prev' : 'in');
    [...main.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 8)));
    K.$$('.bento > .tile').forEach((c, i) => c.style.setProperty('--i', Math.min(i + 1, 10)));
    clearTimeout(enterT); enterT = setTimeout(() => main.removeAttribute('data-enter'), 1100);
    if (path === 'beranda') countUp();
  }
  K.swipeDir = null; lastPath = path;
  play(before, same);
};

/* geser kiri kanan di HP untuk pindah menu */
let sx = 0, sy = 0, st = 0, armed = false;
const skip = el => el.closest('input, textarea, select, .heat, .tbl-wrap, .seg--scroll, .layer, .chips, .cal');
D.addEventListener('touchstart', e => {
  const t = e.touches[0], sh = K.$('#shell');
  armed = e.touches.length === 1 && !skip(e.target) && !!sh && sh.dataset.mode === 'app' && !!e.target.closest('#main');
  sx = t.clientX; sy = t.clientY; st = Date.now();
}, { passive: true });
D.addEventListener('touchend', e => {
  if (!armed) return; armed = false;
  const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  if (Date.now() - st > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
  const list = tabs(), i = tabIx(), j = i + (dx < 0 ? 1 : -1);
  if (i < 0 || j < 0 || j >= list.length) return;
  K.swipeDir = dx < 0 ? 'next' : 'prev';
  location.hash = list[j].getAttribute('href');
}, { passive: true });

/* penanda menu yang bergeser */
K.navInd = () => { const nav = K.$('.nav'); if (nav && !K.$('.nav__ind')) nav.insertAdjacentHTML('afterbegin', '<span class="nav__ind" aria-hidden="true"></span>'); };
})();
