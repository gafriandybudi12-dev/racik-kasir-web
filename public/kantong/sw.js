/* Kantong: simpan berkas aplikasi agar bisa dibuka tanpa internet. */
const CACHE = 'kantong-v15';
const FILES = ['./', 'index.html', 'kantong.css', 'tokens.css', 'k-core.js', 'k-views.js', 'k-parse.js', 'k-health.js', 'k-more.js', 'k-life.js', 'k-stick.js', 'k-plan.js', 'k-uang.js', 'k-ramah.js', 'k-rekor.js', 'k-gizi.js', 'k-motion.js', 'k-kaca.js', 'k-jurnal.js', 'k-kartu.js', 'k-hari.js', 'k-foto.js', 'k-gerak.js', 'manifest.webmanifest', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && /\/(data)\//.test(u.pathname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; })));
  } else if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
  } else if (u.hostname.endsWith('fonts.googleapis.com') || u.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; })));
  }
});
