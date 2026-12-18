/* Pelacak kripto Usahain. Membaca data dari server bot (API). Selama API belum diisi, halaman memakai data contoh. */
(function () {
  'use strict';
  const API = 'https://usahain-kripto.gafriandybudi12.workers.dev'; // server bot Usahain Kripto di Cloudflare
  const TFS = [['15m', '15m', 900], ['1j', '1 jam', 3600], ['4j', '4 jam', 14400], ['harian', 'Harian', 86400], ['mingguan', 'Mingguan', 604800]];
  const SAMPLE = { btc: 1.6e9, eth: 6.0e7, sol: 3.1e6, bnb: 1.05e7, xrp: 3.6e4, doge: 5.2e3, ada: 1.3e4, usdt: 1.63e4 };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = (n, d) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: d == null ? (n >= 1000 ? 0 : n >= 1 ? 2 : 6) : d }).format(n);
  const rp = (n) => 'Rp' + nf(n);
  const short = (n) => n >= 1e12 ? nf(n / 1e12, 2) + ' T' : n >= 1e9 ? nf(n / 1e9, 3) + ' M' : n >= 1e6 ? nf(n / 1e6, 2) + ' jt' : nf(n);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  /* indikator, sama dengan bot */
  function ema(v, n) { const k = 2 / (n + 1), o = []; let e = null; v.forEach((x, i) => { if (i < n - 1) { o.push(null); return; } e = e === null ? v.slice(0, n).reduce((a, b) => a + b, 0) / n : x * k + e * (1 - k); o.push(e); }); return o; }
  function rsiSeries(v, n) { n = n || 14; const o = v.map(() => null); if (v.length <= n) return o; let g = 0, l = 0; for (let i = 1; i <= n; i++) { const d = v[i] - v[i - 1]; if (d > 0) g += d; else l -= d; } g /= n; l /= n; o[n] = l === 0 ? 100 : 100 - 100 / (1 + g / l); for (let i = n + 1; i < v.length; i++) { const d = v[i] - v[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; }
  function bollSeries(v, n, k) { n = n || 20; k = k || 2; return v.map((_, i) => { if (i < n - 1) return null; const w = v.slice(i - n + 1, i + 1), m = w.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(w.reduce((a, b) => a + (b - m) ** 2, 0) / n); return { mid: m, up: m + k * sd, low: m - k * sd }; }); }
  function macd(v) { const a = ema(v, 12), b = ema(v, 26), line = v.map((_, i) => a[i] != null && b[i] != null ? a[i] - b[i] : null); const vals = line.filter((x) => x != null), sg = ema(vals, 9), off = line.length - vals.length, sig = line.map((_, i) => i < off ? null : sg[i - off]), L = line.length - 1; const h = (i) => line[i] != null && sig[i] != null ? line[i] - sig[i] : null; return { line: line[L], signal: sig[L], hist: h(L), prev: h(L - 1) }; }

  /* data contoh: deterministik per koin dan rentang, ditandai jelas di layar */
  function rng(seed) { let a = 0; for (const ch of seed) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function sampleCandles(coin, tf) {
    const base = SAMPLE[coin] || 1e5, sec = (TFS.find((x) => x[0] === tf) || TFS[2])[2], r = rng(coin + tf), vol = coin === 'usdt' ? 0.0015 : 0.011 * Math.pow(sec / 14400, 0.3);
    const out = []; let p = base * (0.93 + r() * 0.06); const now = Math.floor(Date.now() / 1000 / sec) * sec;
    for (let i = 0; i < 200; i++) { const drift = Math.sin(i / 23) * vol * 0.12, o = p, c = o * (1 + drift + (r() - 0.5) * vol * 2), hi = Math.max(o, c) * (1 + r() * vol * 0.8), lo = Math.min(o, c) * (1 - r() * vol * 0.8); out.push({ t: now - (199 - i) * sec, open: o, high: hi, low: lo, close: c, vol: r() * 10 }); p = c; }
    const k = base / p; return out.map((x) => ({ t: x.t, open: x.open * k, high: x.high * k, low: x.low * k, close: x.close * k, vol: x.vol }));
  }
  function sampleAll(coin, tf) {
    const cs = sampleCandles(coin, tf), day = sampleCandles(coin, '1j').slice(-24), last = cs[cs.length - 1].close, r = rng(coin + 'book'), tick = last * 0.0002;
    const buy = [], sell = []; for (let i = 0; i < 12; i++) { buy.push([last - tick * (i + 1) - tick * r(), (0.05 + r() * 2) * 1e8 / last]); sell.push([last + tick * (i + 1) + tick * r(), (0.05 + r() * 1.6) * 1e8 / last]); }
    return { candles: cs, ticker: { last, buy: buy[0][0], sell: sell[0][0], high: Math.max(...day.map((x) => x.high)), low: Math.min(...day.map((x) => x.low)), volIdr: last * (300 + r() * 900), open24: day[0].open }, book: { buy, sell } };
  }

  async function getJSON(path) { const r = await fetch(API + path, { cache: 'no-store' }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Server menjawab ' + r.status); return r.json(); }
  async function load(coin, tf) {
    if (!API || state.sample) return sampleAll(coin, tf);
    const [a, t, b] = await Promise.all([getJSON(`/api/analisa?koin=${coin}&tf=${tf}`), getJSON(`/api/harga?koin=${coin}`), getJSON(`/api/bidask?koin=${coin}`)]);
    const cs = a.candles || []; const back = Math.round(86400 / ((TFS.find((x) => x[0] === tf) || TFS[2])[2]));
    t.open24 = cs.length > back ? cs[cs.length - 1 - back].close : null;
    return { candles: cs, ticker: t, book: b };
  }

  const state = { coin: 'btc', tf: '4j', sample: !API, data: null, hover: null, timer: null };

  /* --- tampilan --- */
  function quote(d) {
    const t = d.ticker, chg = t.open24 ? (t.last / t.open24 - 1) * 100 : null, cls = chg == null ? '' : chg >= 0 ? 'up' : 'down';
    $('quote').innerHTML = `<h1>${esc(state.coin.toUpperCase())}/IDR</h1><span class="quote__price num">${rp(t.last)}</span>` +
      (chg == null ? '' : `<span class="quote__chg num ${cls}">${chg >= 0 ? 'Naik' : 'Turun'} ${nf(Math.abs(chg), 2)}% dalam 24 jam</span>`) +
      `<dl class="num"><div><dt>Tertinggi 24 jam</dt><dd>${rp(t.high)}</dd></div><div><dt>Terendah 24 jam</dt><dd>${rp(t.low)}</dd></div><div><dt>Volume 24 jam</dt><dd>Rp${short(t.volIdr)}</dd></div></dl>`;
  }

  function priceChart(cs) {
    const box = $('chart'), W = Math.max(320, Math.round(box.clientWidth || 800)), H = Math.round(W * (W < 600 ? 0.62 : 0.46)), padR = 86, padT = 8, padB = 22, n = cs.length;
    const c = cs.map((x) => x.close), e20 = ema(c, 20), e50 = ema(c, 50), bb = bollSeries(c);
    let hi = -Infinity, lo = Infinity; cs.forEach((x, i) => { hi = Math.max(hi, x.high, bb[i] ? bb[i].up : -Infinity); lo = Math.min(lo, x.low, bb[i] ? bb[i].low : Infinity); });
    const pad = (hi - lo) * 0.04; hi += pad; lo -= pad;
    const cw = (W - padR) / n, X = (i) => i * cw + cw / 2, Y = (p) => padT + (hi - p) / (hi - lo) * (H - padT - padB);
    const line = (arr, f) => arr.map((v, i) => v == null ? null : `${X(i).toFixed(1)},${Y(f ? f(v) : v).toFixed(1)}`).filter(Boolean).join(' ');
    const bandUp = bb.map((v, i) => v && `${X(i).toFixed(1)},${Y(v.up).toFixed(1)}`).filter(Boolean), bandLo = bb.map((v, i) => v && `${X(i).toFixed(1)},${Y(v.low).toFixed(1)}`).filter(Boolean).reverse();
    let grid = ''; for (let g = 0; g <= 4; g++) { const p = lo + (hi - lo) * g / 4, y = Y(p).toFixed(1); grid += `<line x1="0" x2="${W - padR}" y1="${y}" y2="${y}" stroke="${css('--c-grid')}" stroke-width="1"/><text x="${W - padR + 6}" y="${(+y + 4).toFixed(1)}">${short(p)}</text>`; }
    const up = css('--c-up'), dn = css('--c-down'), bw = Math.max(1, cw * 0.62);
    const bars = cs.map((x, i) => { const col = x.close >= x.open ? up : dn, y1 = Y(Math.max(x.open, x.close)), y2 = Y(Math.min(x.open, x.close)); return `<line x1="${X(i).toFixed(1)}" x2="${X(i).toFixed(1)}" y1="${Y(x.high).toFixed(1)}" y2="${Y(x.low).toFixed(1)}" stroke="${col}" stroke-width="1"/><rect x="${(X(i) - bw / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, y2 - y1).toFixed(1)}" fill="${col}"/>`; }).join('');
    const last = c[n - 1], ly = Y(last).toFixed(1);
    const dates = [0, Math.floor(n / 2), n - 1].map((i) => `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${fmtT(cs[i].t)}</text>`).join('');
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Grafik candle ${esc(state.coin.toUpperCase())} ${n} candle terakhir, harga terakhir ${rp(last)}">${grid}<polygon points="${bandUp.concat(bandLo).join(' ')}" fill="${css('--c-band')}"/>${bars}<polyline points="${line(e50)}" fill="none" stroke="${css('--c-ema50')}" stroke-width="1.6"/><polyline points="${line(e20)}" fill="none" stroke="${css('--c-ema20')}" stroke-width="1.6"/><line x1="0" x2="${W - padR}" y1="${ly}" y2="${ly}" stroke="${css('--color-muted')}" stroke-dasharray="3 3"/><rect x="${W - padR + 2}" y="${+ly - 10}" width="${padR - 2}" height="20" rx="4" fill="${css('--color-ink')}"/><text x="${W - padR + 6}" y="${+ly + 4}" style="fill:${css('--color-paper')};font-weight:600">${short(last)}</text>${dates}<line id="xh" x1="0" x2="0" y1="${padT}" y2="${H - padB}" stroke="${css('--color-ink-2')}" stroke-width="1" visibility="hidden"/></svg>`;
    const svg = box.firstChild, xh = svg.getElementById ? svg.getElementById('xh') : svg.querySelector('#xh');
    const pick = (ev) => { const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width, i = Math.min(n - 1, Math.max(0, Math.floor(x / cw))); return i; };
    svg.addEventListener('pointermove', (ev) => { const i = pick(ev); xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.setAttribute('visibility', 'visible'); showRead(cs[i]); });
    svg.addEventListener('pointerleave', () => { xh.setAttribute('visibility', 'hidden'); showRead(cs[n - 1]); });
    showRead(cs[n - 1]);
    rsiChart(c, W, cw, padR);
  }
  function fmtT(t) { const d = new Date(t * 1000), sec = (TFS.find((x) => x[0] === state.tf) || TFS[2])[2]; return sec >= 86400 ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: '2-digit' }) : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function showRead(x) { $('readout').textContent = `${fmtT(x.t)}, buka ${nf(x.open)}, tinggi ${nf(x.high)}, rendah ${nf(x.low)}, tutup ${nf(x.close)}`; }
  function rsiChart(c, W, cw, padR) {
    const r = rsiSeries(c), H = 90, Y = (v) => 4 + (100 - v) / 100 * (H - 8), pts = r.map((v, i) => v == null ? null : `${(i * cw + cw / 2).toFixed(1)},${Y(v).toFixed(1)}`).filter(Boolean).join(' '), last = r[r.length - 1];
    const g = [30, 70].map((v) => `<line x1="0" x2="${W - padR}" y1="${Y(v)}" y2="${Y(v)}" stroke="${css('--c-grid')}"/><text x="${W - padR + 6}" y="${Y(v) + 4}">${v}</text>`).join('');
    $('rsi').innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="RSI 14 sekarang ${nf(last, 1)}">${g}<rect x="0" y="${Y(70)}" width="${W - padR}" height="${Y(30) - Y(70)}" fill="${css('--c-band')}" opacity="0.5"/><polyline points="${pts}" fill="none" stroke="${css('--color-ink')}" stroke-width="1.6"/><text x="${W - padR + 6}" y="${Y(last) + 4}" style="fill:${css('--color-ink')};font-weight:600">${nf(last, 1)}</text></svg>`;
  }

  function book(b) {
    const asks = b.sell.slice(0, 8), bids = b.buy.slice(0, 8), val = (r) => r[0] * r[1], max = Math.max(...asks.concat(bids).map(val));
    const row = (r, cls) => `<tr class="${cls}"><td class="num">${nf(r[0])}</td><td class="num">${nf(r[1], 4)}</td><td class="num"><span class="bar-cell" style="transform:scaleX(${(val(r) / max).toFixed(3)})"></span>${short(val(r))}</td></tr>`;
    const spread = asks[0][0] - bids[0][0], mid = (asks[0][0] + bids[0][0]) / 2;
    const within = (side) => side.filter((r) => Math.abs(r[0] / mid - 1) <= 0.01).reduce((a, r) => a + val(r), 0), wb = within(b.buy), ws = within(b.sell), share = wb + ws ? wb / (wb + ws) : 0.5;
    $('book').innerHTML = `<table class="book"><caption class="visually-hidden">Antrean jual di atas, antrean beli di bawah</caption><thead><tr><th scope="col">Harga</th><th scope="col">Jumlah</th><th scope="col">Nilai Rp</th></tr></thead><tbody>${asks.slice().reverse().map((r) => row(r, 'ask')).join('')}<tr class="spread"><td colspan="3" class="num">Selisih ${rp(spread)} (${nf(spread / mid * 100, 3)}%)</td></tr>${bids.map((r) => row(r, 'bid')).join('')}</tbody></table>` +
      `<p class="press num">Dalam 1% dari harga tengah, sisi beli ${nf(share * 100, 0)}% dan sisi jual ${nf(100 - share * 100, 0)}%.<span class="press__bar" aria-hidden="true"><span style="transform:scaleX(${share.toFixed(3)})"></span></span></p>`;
  }

  function reads(cs) {
    const c = cs.map((x) => x.close), last = c[c.length - 1], r = rsiSeries(c).pop(), e20 = ema(c, 20).pop(), e50 = ema(c, 50).pop(), m = macd(c), b = bollSeries(c).pop(), win = cs.slice(-50), sup = Math.min(...win.map((x) => x.low)), res = Math.max(...win.map((x) => x.high));
    const notes = [];
    notes.push(r >= 70 ? 'RSI di atas 70: jenuh beli, harga sudah naik kencang.' : r <= 30 ? 'RSI di bawah 30: jenuh jual, harga sudah turun dalam.' : 'RSI di tengah: belum jenuh beli maupun jenuh jual.');
    notes.push(last > e20 && e20 > e50 ? 'Harga di atas EMA20 dan EMA50: tren naik.' : last < e20 && e20 < e50 ? 'Harga di bawah EMA20 dan EMA50: tren turun.' : 'Harga di antara EMA20 dan EMA50: tren belum jelas.');
    if (m.hist != null && m.prev != null) notes.push(m.prev <= 0 && m.hist > 0 ? 'MACD baru memotong ke atas garis sinyal.' : m.prev >= 0 && m.hist < 0 ? 'MACD baru memotong ke bawah garis sinyal.' : m.hist > 0 ? 'MACD di atas garis sinyal.' : 'MACD di bawah garis sinyal.');
    notes.push(last > b.up ? 'Harga menembus pita Bollinger atas.' : last < b.low ? 'Harga menembus pita Bollinger bawah.' : 'Harga masih di dalam pita Bollinger.');
    $('reads').innerHTML = `<dl class="kv num"><dt>RSI 14</dt><dd>${nf(r, 1)}</dd><dt>EMA20</dt><dd>${rp(e20)}</dd><dt>EMA50</dt><dd>${rp(e50)}</dd><dt>Support (50 candle)</dt><dd>${rp(sup)}</dd><dt>Resistance (50 candle)</dt><dd>${rp(res)}</dd></dl><ul class="reads">${notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="hint">Bacaan data, bukan saran beli atau jual.</p>`;
  }

  function skeleton() {
    $('quote').innerHTML = '<div class="skel" style="width:280px;height:48px"></div>';
    $('chart').innerHTML = '<div class="skel skel--chart"></div>'; $('rsi').innerHTML = ''; $('readout').textContent = '';
    $('book').innerHTML = '<div class="skel skel--rows"></div>'; $('reads').innerHTML = '<div class="skel" style="height:160px"></div>';
  }
  function showState(kind, msg) {
    const v = $('view');
    v.innerHTML = kind === 'empty'
      ? `<div class="state"><h2>Belum ada data untuk ${esc(state.coin.toUpperCase())}</h2><p>Koin ini belum punya cukup riwayat harga di Indodax. Pilih koin lain.</p><div class="acts"><button class="btn" type="button" data-act="btc">Lihat BTC</button></div></div>`
      : `<div class="state"><h2>Harga belum bisa diambil</h2><p>${esc(msg)}. Biasanya ini sebentar saja. Coba lagi, atau lihat tampilannya dengan data contoh.</p><div class="acts"><button class="btn" type="button" data-act="retry">Coba lagi</button><button class="btn btn--quiet" type="button" data-act="sample">Pakai data contoh</button></div></div>`;
    v.dataset.state = kind;
  }
  let viewTpl = null;
  function restoreView() { const v = $('view'); if (v.dataset.state) { v.innerHTML = viewTpl; delete v.dataset.state; } }

  async function refresh(quiet) {
    clearTimeout(state.timer);
    restoreView(); if (!quiet) skeleton();
    $('reload').setAttribute('aria-busy', 'true');
    try {
      const d = await load(state.coin, state.tf);
      if (!d.candles || d.candles.length < 60) { showState('empty'); return; }
      state.data = d; quote(d); priceChart(d.candles); book(d.book); reads(d.candles); cmd();
    } catch (e) {
      showState('error', e.message || 'Server tidak menjawab');
    } finally {
      $('reload').removeAttribute('aria-busy');
      $('demoNote').hidden = !state.sample;
      $('demoText').textContent = API ? 'Kamu sedang melihat data contoh, bukan harga sekarang.' : 'Ini data contoh untuk mencoba tampilan, bukan harga sekarang. Harga asli dari Indodax tampil setelah bot Usahain aktif.';
      if (!state.sample) state.timer = setTimeout(() => { if (!document.hidden) refresh(true); else state.timer = setTimeout(() => refresh(true), 15000); }, 15000);
    }
  }

  /* URL menyimpan pilihan koin dan rentang */
  function toURL() { const u = new URL(location.href); u.searchParams.set('koin', state.coin); u.searchParams.set('tf', state.tf); history.replaceState(null, '', u); }

  function parseTarget(s) {
    let t = String(s || '').toLowerCase().replace(/rp/g, '').replace(/\s+/g, '');
    if (/^\d+([.,]\d+)?%$/.test(t)) return { pct: parseFloat(t.replace(',', '.')) };
    const SUF = { miliar: 1e9, milyar: 1e9, m: 1e9, b: 1e9, juta: 1e6, jt: 1e6, ribu: 1e3, rb: 1e3, k: 1e3 }, sm = t.match(/(miliar|milyar|juta|ribu|jt|rb|m|b|k)$/), mul = sm ? SUF[sm[1]] : 1;
    if (sm) t = t.slice(0, -sm[1].length);
    if (!/^[\d.,]+$/.test(t)) return null;
    if (mul > 1) t = t.replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(',', '.');
    const n = parseFloat(t) * mul; return isFinite(n) && n > 0 ? { rp: n } : null;
  }
  function cmd() {
    const dir = $('dir').value, raw = $('target').value.trim(), p = parseTarget(raw), note = $('cmdNote'), last = state.data && state.data.ticker.last;
    note.classList.remove('err-text');
    if (!p) { $('cmd').textContent = `/alarm ${state.coin} ${dir} ...`; note.textContent = 'Target belum terbaca. Tulis angka rupiah atau persen.'; note.classList.add('err-text'); $('copy').disabled = true; $('target').setAttribute('aria-invalid', 'true'); return; }
    $('target').removeAttribute('aria-invalid'); $('copy').disabled = false;
    $('cmd').textContent = `/alarm ${state.coin} ${dir} ${raw.replace(/\s+/g, '')}`;
    if (last) { const tgt = p.pct != null ? last * (1 + (dir === 'turun' ? -1 : 1) * p.pct / 100) : p.rp, bad = dir === 'turun' ? tgt >= last : tgt <= last; note.textContent = bad ? `Harga sekarang ${rp(last)}, sudah ${dir === 'turun' ? 'di bawah' : 'di atas'} target itu.` : `Kamu dikabari saat ${state.coin.toUpperCase()} ${dir} ke ${rp(tgt)}.`; if (bad) note.classList.add('err-text'); }
  }

  function init() {
    viewTpl = $('view').innerHTML;
    const q = new URLSearchParams(location.search); state.coin = (q.get('koin') || 'btc').toLowerCase().replace(/[^a-z0-9]/g, '') || 'btc'; state.tf = TFS.some((x) => x[0] === q.get('tf')) ? q.get('tf') : '4j';
    const coins = Object.keys(SAMPLE); if (!coins.includes(state.coin)) coins.unshift(state.coin);
    $('coin').innerHTML = coins.map((c) => `<option value="${esc(c)}">${esc(c.toUpperCase())}</option>`).join(''); $('coin').value = state.coin;
    if (API) getJSON('/api/koin').then((list) => { const cur = state.coin, ks = list.map((x) => x.koin); if (!ks.includes(cur)) ks.unshift(cur); $('coin').innerHTML = ks.map((c) => `<option value="${esc(c)}">${esc(c.toUpperCase())}</option>`).join(''); $('coin').value = cur; }).catch(() => {});
    $('tfs').innerHTML = TFS.map(([v, l]) => `<input type="radio" name="tf" id="tf-${v}" value="${v}"${v === state.tf ? ' checked' : ''}><label for="tf-${v}">${l}</label>`).join('');
    $('coin').addEventListener('change', () => { state.coin = $('coin').value; toURL(); refresh(); });
    $('tfs').addEventListener('change', (e) => { state.tf = e.target.value; toURL(); refresh(); });
    $('reload').addEventListener('click', () => refresh());
    $('view').addEventListener('click', (e) => { const a = e.target.closest('[data-act]'); if (!a) return; const k = a.dataset.act; if (k === 'sample') state.sample = true; else if (k !== 'retry') { state.coin = k; $('coin').value = k; toURL(); } refresh(); });
    $('dir').addEventListener('change', cmd); $('target').addEventListener('input', cmd);
    $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('cmd').textContent); $('cmdNote').textContent = 'Perintah disalin. Tempel di chat bot Usahain di Telegram.'; } catch (e) { $('cmdNote').textContent = 'Tidak bisa menyalin otomatis. Tekan lama perintahnya untuk menyalin.'; } });
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (state.data && !$('view').dataset.state) priceChart(state.data.candles); }, 150); });
    refresh();
  }
  init();
})();
