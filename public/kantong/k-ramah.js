/* Kantong: isi cepat transaksi, cara bayar, format angka saat mengetik */
(() => {
'use strict';
const K = window.K, esc = K.esc;
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
K.I.kilat = P('<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>');
K.HUE.kilat = 6;

/* ---------- cara bayar ---------- */
K.VIA = ['QRIS', 'Tunai', 'Transfer', 'Kartu'];
K.viaPick = v => `<fieldset class="chips" id="tx-via"${v.type === 'move' ? ' hidden' : ''}><legend>Cara bayar <span class="muted">(boleh dikosongkan)</span></legend><div class="chips__g">${K.VIA.map(x => `<label class="chip"><input type="radio" name="via" value="${x}" ${v.via === x ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div></fieldset>`;

/* ---------- daftar isi cepat ---------- */
const accBy = re => { const a = K.d.acc.filter(x => !x.off); return (a.find(x => re.test(x.ic || '') || re.test(x.name || '')) || a[0] || {}).id; };
const catBy = (kind, re) => { const cs = K.cats(kind); return (cs.find(c => re.test(c.name) || re.test(c.ic)) || cs[0] || {}).id; };
K.qList = () => {
  if (!Array.isArray(K.d.quick)) {
    const ew = accBy(/ewallet|gopay|ovo|dana|shopee/i), cash = accBy(/tunai|cash/i);
    K.d.quick = [
      { name: 'Kopi', amt: 20000, cat: catBy('out', /makan/i), acc: ew, via: 'QRIS' },
      { name: 'Makan siang', amt: 25000, cat: catBy('out', /makan/i), acc: cash, via: 'Tunai' },
      { name: 'Parkir', amt: 2000, cat: catBy('out', /transport/i), acc: cash, via: 'Tunai' },
      { name: 'Bensin', amt: 30000, cat: catBy('out', /transport/i), acc: cash, via: 'Tunai' },
    ].map(q => Object.assign({ id: K.uid(), type: 'out' }, q));
  }
  return K.d.quick;
};
const qCat = q => K.cat(q.cat) || { ic: 'titik', name: '' };
const qSub = q => K.rp(q.amt) + (q.via ? ' ' + q.via : '');
const qChip = (q, act) => `<button type="button" class="qchip" data-act="${act}" data-id="${q.id}">${K.catIco(qCat(q))}<span class="qchip__t"><span>${esc(q.name)}</span><small>${esc(qSub(q))}</small></span></button>`;

/* dalam lembar catat transaksi */
K.quickBar = () => {
  const l = K.qList(); if (!l.length) return '';
  return `<div class="qfill"><span class="qfill__l" id="qf-l">Isi cepat</span><div class="qfill__g" role="group" aria-labelledby="qf-l">${l.map(q => qChip(q, 'q-fill')).join('')}</div></div>`;
};
K.A['q-fill'] = el => {
  const q = K.qList().find(x => x.id === el.dataset.id), f = K.$('#txf'); if (!q || !f) return;
  const ty = K.$(`#txf input[name=type][value="${q.type}"]`); if (ty && !ty.checked) { ty.checked = true; K.txType(q.type); }
  K.$('#f-amt').value = K.nf(q.amt); K.amtHint && K.amtHint();
  const c = K.$(`#txf input[name=cat][value="${q.cat}"]`); if (c) c.checked = true;
  const a = K.$('#f-acc'); if (a && q.acc && [...a.options].some(o => o.value === q.acc)) a.value = q.acc;
  K.$('#f-note').value = q.name;
  K.$$('#txf input[name=via]').forEach(r => { r.checked = r.value === q.via; });
  K.$$('#txf .qchip').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
};

/* simpan cara bayar dan isi cepat baru */
const submit0 = K.A['submit:txf'];
K.A['submit:txf'] = (f, el) => {
  const n = K.d.tx.length, r = submit0(f, el);
  if (!el.dataset.id && K.d.tx.length > n && f.qsave && f.type !== 'move') {
    const t = K.d.tx[K.d.tx.length - 1], name = (t.note || K.cat(t.cat).name).slice(0, 40);
    const l = K.qList(), same = l.find(q => q.name.toLowerCase() === name.toLowerCase());
    const rec = { name, amt: t.amt, type: t.type, cat: t.cat, acc: t.acc, via: t.via || '' };
    if (same) Object.assign(same, rec); else l.push(Object.assign({ id: K.uid() }, rec));
    K.save(); K.toast(`Tercatat. "${name}" ada di isi cepat.`);
  }
  return r;
};

/* catat satu ketuk dari Beranda */
K.A['q-log'] = el => {
  const q = K.qList().find(x => x.id === el.dataset.id); if (!q) return;
  if (K.full()) return K.A.activate();
  const acc = K.d.acc.some(a => a.id === q.acc && !a.off) ? q.acc : (K.d.acc.find(a => !a.off) || K.d.acc[0]).id;
  const tx = { id: K.uid(), type: q.type, amt: q.amt, cat: q.cat, acc, to: '', note: q.name, t: Date.now(), fee: 0, via: q.via || '' };
  K.d.tx.push(tx); K.save(); K.render();
  K.toast(`${q.name} ${K.rp(q.amt, { show: true })} tercatat.`, () => { const i = K.d.tx.findIndex(x => x.id === tx.id); if (i >= 0) K.d.tx.splice(i, 1); K.save(); K.render(); });
};
const beranda0 = K.V.beranda;
K.V.beranda = q => {
  let html = beranda0(q);
  const l = K.qList(); if (!l.length) return html;
  const i = html.indexOf('<section class="tile tile--money"'), j = i < 0 ? -1 : html.indexOf('<div class="row-btns">', i);
  const bar = `<div class="qfill qfill--home"><span class="qfill__l" id="qh-l">Catat cepat, sekali ketuk</span><div class="qfill__g" role="group" aria-labelledby="qh-l">${l.slice(0, 8).map(x => qChip(x, 'q-log')).join('')}<a class="qchip" href="#/lainnya/cepat"><span class="ico" aria-hidden="true">${K.I.plus}</span><span class="qchip__t"><span>Atur</span><small>isi cepat</small></span></a></div></div>`;
  return j < 0 ? html : html.slice(0, j) + bar + html.slice(j);
};

/* ---------- halaman atur isi cepat ---------- */
const freq = () => {
  const have = new Set(K.qList().map(q => q.name.toLowerCase())), m = {};
  K.d.tx.filter(t => t.type === 'out' && t.note && !t.sample).forEach(t => { const k = t.note.trim().toLowerCase(); if (have.has(k)) return; (m[k] = m[k] || []).push(t); });
  return Object.values(m).filter(a => a.length >= 3).sort((a, b) => b.length - a.length).slice(0, 4).map(a => { const t = a.sort((x, y) => y.t - x.t)[0]; return { name: t.note.trim(), amt: t.amt, cat: t.cat, acc: t.acc, via: t.via || '', n: a.length }; });
};
K.V['lainnya/cepat'] = () => {
  const l = K.qList(), s = freq();
  return `<div class="page-head"><div><a class="back small" href="#/lainnya">${K.I.left || ''}Lainnya</a><h1>Isi cepat</h1></div><div class="page-head__acts"><button type="button" class="btn btn--primary" data-act="q-edit">${K.I.plus}Tambah</button></div></div>
  <p class="muted">Transaksi yang sering kamu catat, misalnya kopi Rp 20.000 pakai QRIS. Muncul di Beranda dan di lembar catat transaksi.</p>
  ${l.length ? `<ul class="rows qlist">${l.map(q => `<li class="row">${K.catIco(qCat(q))}<span class="row__main"><span class="row__t">${esc(q.name)}</span><span class="row__s">${esc(qCat(q).name)}, ${esc((K.acc(q.acc) || {}).name || '')}${q.via ? ', ' + esc(q.via) : ''}</span></span><span class="row__v num">${K.rp(q.amt, { show: true })}</span><button type="button" class="btn btn--s" data-act="q-edit" data-id="${q.id}" aria-label="Ubah ${esc(q.name)}">Ubah</button></li>`).join('')}</ul>` : '<p>Belum ada isi cepat. Tambahkan yang paling sering kamu beli.</p>'}
  ${s.length ? `<section class="stack"><h2>Sering kamu catat</h2><ul class="rows">${s.map((x, i) => `<li class="row">${K.catIco(K.cat(x.cat) || { ic: 'titik' })}<span class="row__main"><span class="row__t">${esc(x.name)}</span><span class="row__s">${x.n} kali, terakhir ${K.rp(x.amt, { show: true })}</span></span><button type="button" class="btn btn--s" data-act="q-sug" data-i="${i}">Jadikan isi cepat</button></li>`).join('')}</ul></section>` : ''}`;
};
K.A['q-sug'] = el => { const x = freq()[+el.dataset.i]; if (!x) return; K.qList().push({ id: K.uid(), type: 'out', name: x.name, amt: x.amt, cat: x.cat, acc: x.acc, via: x.via }); K.save(); K.render(); K.toast(`"${x.name}" ditambahkan ke isi cepat.`); };
K.A['q-edit'] = el => {
  const q = K.qList().find(x => x.id === el.dataset.id) || { type: 'out', name: '', amt: '', cat: '', acc: accBy(/ewallet/i), via: '' };
  const opts = K.d.acc.filter(a => !a.off || a.id === q.acc).map(a => [a.id, a.name]);
  K.sheet(q.id ? 'Ubah isi cepat' : 'Tambah isi cepat', `<form id="qf" class="stack" novalidate data-id="${q.id || ''}">
    ${K.field('qn', 'Nama', q.name, { req: true, ph: 'Misalnya: Kopi susu' })}
    ${K.field('qa', 'Jumlah', q.amt ? K.nf(q.amt) : '', { mode: 'decimal', money: true, req: true, ph: '20.000' })}
    <div>${K.catPick('out', q.cat)}</div>
    ${K.field('qacc', 'Dibayar dari dompet', q.acc, { type: 'select', opts })}
    ${K.viaPick(q)}
  </form>`, `${q.id ? `<button type="button" class="btn btn--ghost-danger" data-act="q-del" data-id="${q.id}">Hapus</button>` : ''}<button type="button" class="btn" data-act="close">Batal</button><button type="submit" form="qf" class="btn btn--primary">Simpan</button>`, { name: 'quick', focus: '#f-qn' });
};
K.A['submit:qf'] = (f, el) => {
  const name = (f.qn || '').trim().slice(0, 40), amt = K.money(f.qa || '');
  if (!name) return K.invalid('qn', 'Beri nama, misalnya Kopi.');
  if (!(amt > 0)) return K.invalid('qa', 'Isi jumlahnya, misalnya 20000 atau 20rb.');
  if (!f.cat) { const h = K.$('#h-cat'); if (h) { h.textContent = 'Pilih kategorinya.'; h.classList.add('err'); } return; }
  const rec = { name, amt, type: 'out', cat: f.cat, acc: f.qacc, via: f.via || '' }, l = K.qList(), x = l.find(q => q.id === el.dataset.id);
  if (x) Object.assign(x, rec); else l.push(Object.assign({ id: K.uid() }, rec));
  K.save(); K.close(); K.render(); K.toast(x ? 'Isi cepat diperbarui.' : 'Isi cepat ditambahkan.');
};
K.A['q-del'] = el => {
  const l = K.qList(), i = l.findIndex(q => q.id === el.dataset.id); if (i < 0) return;
  const [x] = l.splice(i, 1); K.save(); K.close(); K.render();
  K.toast(`"${x.name}" dihapus dari isi cepat.`, () => { l.splice(i, 0, x); K.save(); K.render(); });
};
const titleOf = K.titleOf;
K.titleOf = p => p === 'lainnya/cepat' ? 'Isi cepat' : titleOf(p);

/* ---------- titik ribuan saat mengetik ---------- */
K.hooks.input.push(e => {
  const i = e.target; if (!i.classList || !i.classList.contains('in--money')) return;
  const v = i.value; if (!/^[\d.]+$/.test(v)) return;
  const pos = i.selectionStart == null ? v.length : i.selectionStart, digitsLeft = v.slice(0, pos).replace(/\D/g, '').length;
  const d = v.replace(/\D/g, '').replace(/^0+(?=\d)/, ''), out = d ? K.nf(+d) : '';
  if (out === v) return;
  i.value = out;
  let p = 0, c = 0; while (p < out.length && c < digitsLeft) { if (/\d/.test(out[p])) c++; p++; }
  try { i.setSelectionRange(p, p); } catch (_) { /* jenis input tanpa kursor */ }
});
})();
