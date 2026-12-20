/* Kantong: tebak makanan dari foto galeri, lalu ambil kalorinya dari daftar porsi.
   Pengenal gambarnya CLIP (OpenAI, lisensi MIT) lewat transformers.js (Apache-2.0) dan ONNX Runtime (MIT).
   Model diunduh sekali dari Hugging Face, lalu berjalan di perangkat ini. Fotonya tidak dikirim ke mana pun. */
(function () {
'use strict';
const K = window.K, { esc } = K, N = window.KantongAndroid;
const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const MID = 'Xenova/clip-vit-base-patch32', TKEY = 'kantong-foto-teks-v1', SIZE = 'sekitar 150 MB';
const TPLS = ['a photo of %s, a type of food.', 'a close-up photo of %s on a table.', 'a photo of %s.'];
const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
K.I.kamera = P('<path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.4" r="3.4"/>');
/* uraian bahasa Inggris tiap makanan di daftar porsi, supaya pengenal gambar bisa membandingkannya */
const EN = {"Nasi putih":"a plate of plain steamed white rice","Nasi merah":"a plate of steamed red brown rice","Nasi uduk":"nasi uduk, Indonesian coconut rice with fried shallots and side dishes","Nasi kuning":"nasi kuning, Indonesian yellow turmeric rice with side dishes","Nasi goreng":"nasi goreng, Indonesian fried rice","Nasi goreng spesial":"nasi goreng with a fried egg on top, Indonesian fried rice","Nasi padang ayam pop":"nasi padang, rice with ayam pop pale fried chicken and sambal","Nasi padang rendang":"nasi padang, rice with beef rendang and curry vegetables","Nasi rames":"nasi rames, rice with mixed Indonesian side dishes","Nasi kucing":"nasi kucing, a small portion of rice wrapped in banana leaf","Nasi campur":"nasi campur, rice with mixed meats and vegetables","Nasi bakar":"nasi bakar, grilled rice wrapped in banana leaf","Nasi liwet":"nasi liwet, savory rice cooked in coconut milk with side dishes","Lontong sayur":"lontong sayur, rice cakes in vegetable coconut curry","Ketupat sayur":"ketupat, woven rice cakes with vegetable curry","Bubur ayam":"bubur ayam, Indonesian chicken rice porridge","Mie goreng":"mie goreng, Indonesian fried noodles","Mie ayam":"mie ayam, Indonesian chicken noodles in a bowl","Mie ayam bakso":"a bowl of chicken noodles with meatballs","Mie instan goreng":"instant fried noodles like Indomie goreng","Mie instan kuah":"instant noodle soup in a bowl","Bihun goreng":"bihun goreng, fried rice vermicelli","Kwetiau goreng":"kwetiau goreng, fried flat rice noodles","Bakso":"bakso, Indonesian meatball soup","Soto ayam":"soto ayam, Indonesian yellow chicken soup","Soto betawi":"soto betawi, beef soup with creamy coconut milk broth","Soto mie":"soto mie, noodle soup with beef and vegetables","Rawon":"rawon, black beef soup","Sop buntut":"sop buntut, oxtail soup","Sop ayam":"sop ayam, chicken vegetable soup","Gado-gado":"gado-gado, Indonesian vegetable salad with peanut sauce","Pecel":"pecel, boiled vegetables with peanut sauce","Ketoprak":"ketoprak, tofu and rice cakes with peanut sauce","Karedok":"karedok, raw vegetable salad with peanut sauce","Ayam goreng paha":"fried chicken thigh","Ayam goreng dada":"fried chicken breast","Ayam geprek":"ayam geprek, smashed crispy fried chicken with sambal","Ayam bakar":"ayam bakar, Indonesian grilled chicken","Ayam penyet":"ayam penyet, fried chicken with sambal and fresh vegetables","Ayam pop":"ayam pop, pale boiled and fried chicken from Padang","Ayam crispy fast food":"crispy fast food fried chicken","Sate ayam":"sate ayam, chicken satay skewers with peanut sauce","Sate kambing":"sate kambing, goat satay skewers","Sate padang":"sate padang, beef satay with thick yellow sauce","Rendang sapi":"beef rendang, dark spicy dry beef curry","Empal":"empal, sweet fried beef slices","Dendeng balado":"dendeng balado, crispy beef with red chili","Ikan goreng":"a whole fried fish","Ikan bakar":"ikan bakar, grilled fish","Pecel lele":"pecel lele, fried catfish with sambal","Gulai ikan":"gulai ikan, fish in yellow coconut curry","Telur ceplok":"a fried egg sunny side up","Telur dadar":"an omelette","Telur rebus":"boiled eggs","Telur balado":"telur balado, boiled eggs in red chili sauce","Tempe goreng":"fried tempeh slices","Tempe mendoan":"tempe mendoan, thin battered fried tempeh","Tahu goreng":"fried tofu","Tahu isi":"tahu isi, stuffed fried tofu fritters","Perkedel kentang":"perkedel, fried potato patties","Bakwan":"bakwan, vegetable fritters","Pisang goreng":"pisang goreng, fried bananas","Risoles":"risoles, breaded fried crepe rolls","Lemper":"lemper, sticky rice with chicken wrapped in banana leaf","Martabak manis":"martabak manis, thick sweet pancake with chocolate and cheese","Martabak telur":"martabak telur, savory egg and meat stuffed pancake","Gorengan campur":"assorted Indonesian fried snacks gorengan","Cireng":"cireng, fried tapioca snacks","Siomay":"siomay, steamed fish dumplings with peanut sauce","Batagor":"batagor, fried fish dumplings with peanut sauce","Pempek":"pempek, Palembang fish cakes with dark vinegar sauce","Seblak":"seblak, spicy crackers and noodles in red broth","Cilok":"cilok, chewy tapioca balls with peanut sauce on skewers","Roti bakar":"roti bakar, thick toasted bread with sweet filling","Roti tawar":"slices of white bread","Roti isi coklat":"a soft bread bun with chocolate filling","Donat":"doughnuts","Kue lapis":"kue lapis, colorful layered steamed cake","Klepon":"klepon, green rice balls coated in grated coconut","Sayur asem":"sayur asem, sour tamarind vegetable soup","Sayur lodeh":"sayur lodeh, vegetables in coconut milk soup","Tumis kangkung":"stir fried water spinach kangkung","Capcay":"capcay, stir fried mixed vegetables","Urap":"urap, steamed vegetables with grated coconut","Pizza":"pizza","Burger":"a hamburger","Kentang goreng":"french fries","Spaghetti":"spaghetti with tomato sauce","Dimsum":"dim sum dumplings in a steamer","Sushi roll":"sushi rolls","Ramen":"a bowl of ramen","Pisang":"bananas","Apel":"an apple","Jeruk":"oranges","Pepaya":"sliced papaya","Semangka":"sliced watermelon","Mangga":"sliced mango","Alpukat":"avocado","Dada ayam rebus":"plain boiled chicken breast","Nasi + dada ayam + sayur":"a healthy meal of rice, grilled chicken breast and vegetables","Oat":"a bowl of oatmeal","Susu sapi full cream":"a glass of milk","Susu UHT coklat":"a carton of chocolate milk","Whey protein":"a protein shake in a shaker bottle","Selai kacang":"peanut butter","Kacang almond":"almonds","Air putih":"a glass of water","Teh tawar":"a cup of plain hot tea","Es teh manis":"a glass of iced sweet tea","Teh botol":"a bottle of sweet jasmine tea drink","Kopi hitam":"a cup of black coffee","Kopi susu gula aren":"iced coffee with milk and palm sugar in a plastic cup","Es kopi susu":"iced milk coffee in a plastic cup","Cappuccino":"a cappuccino with foam","Latte":"a cafe latte with latte art","Matcha latte":"a green matcha latte","Boba milk tea":"bubble milk tea with tapioca pearls","Jus alpukat":"avocado juice with chocolate drizzle","Jus jeruk":"a glass of orange juice","Es campur":"es campur, Indonesian shaved ice dessert with fruits and jelly","Es cendol":"es cendol, green jelly drink with coconut milk and palm sugar","Minuman bersoda":"a can of soda","Minuman isotonik":"a bottle of isotonic sports drink","Es krim cone":"an ice cream cone","Mixue es krim":"a soft serve ice cream cone","Coklat batang":"a chocolate bar","Keripik kentang":"potato chips"};

const Z = () => { const h = K.d.h; h.gizi = h.gizi || {}; return h.gizi; };
const norm = v => { let s = 0; for (let i = 0; i < v.length; i++) s += v[i] * v[i]; s = Math.sqrt(s) || 1; const o = new Float32Array(v.length); for (let i = 0; i < v.length; i++) o[i] = v[i] / s; return o; };
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

/* ---------- pengenal ---------- */
let eng = null;
const prog = {};
const onProg = cb => x => {
  if (!x || !x.file) return;
  if (x.status === 'progress' || x.status === 'done') { prog[x.file] = [x.loaded || x.total || 0, x.total || x.loaded || 0]; }
  const v = Object.values(prog), a = v.reduce((s, y) => s + y[0], 0), b = v.reduce((s, y) => s + y[1], 0);
  if (b > 0) cb(a / b, b);
};
const textEmb = async (T, names, cb) => {
  try { const c = JSON.parse(localStorage.getItem(TKEY) || 'null'); if (c && c.n && c.n.join('|') === names.join('|')) { const u = new Int8Array(unb64(c.b).buffer); return names.map((_, i) => norm(Array.from(u.subarray(i * c.d, i * c.d + c.d), x => x * c.s[i]))); } } catch (e) { /* hitung ulang */ }
  cb('Menyiapkan daftar makanan, sekali saja…');
  const tok = await T.AutoTokenizer.from_pretrained(MID, { progress_callback: onProg((f, b) => cb(`Mengunduh pengenal foto ${Math.round(f * 100)}%`)) });
  const tm = await T.CLIPTextModelWithProjection.from_pretrained(MID, { dtype: 'q8', progress_callback: onProg((f, b) => cb(`Mengunduh pengenal foto ${Math.round(f * 100)}%`)) });
  const out = [];
  for (let i = 0; i < names.length; i++) {
    const tx = TPLS.map(t => t.replace('%s', EN[names[i]] || names[i]));
    const { text_embeds: e } = await tm(tok(tx, { padding: true, truncation: true }));
    const d = e.dims[1], m = new Float32Array(d);
    for (let r = 0; r < tx.length; r++) { const v = norm(e.data.slice(r * d, r * d + d)); for (let j = 0; j < d; j++) m[j] += v[j]; }
    out.push(norm(m));
    if (i % 10 === 0) cb(`Menyiapkan daftar makanan ${Math.round(i / names.length * 100)}%`);
  }
  try {
    const d = out[0].length, q = new Int8Array(out.length * d), sc = out.map(v => { let mx = 0; for (const x of v) mx = Math.max(mx, Math.abs(x)); return mx / 127 || 1; });
    out.forEach((v, i) => v.forEach((x, j) => { q[i * d + j] = Math.round(x / sc[i]); }));
    localStorage.setItem(TKEY, JSON.stringify({ n: names, d, s: sc, b: b64(new Uint8Array(q.buffer)) }));
  } catch (e) { /* penyimpanan penuh, hitung lagi lain kali */ }
  try { await tm.dispose(); } catch (e) { /* lewati */ }
  return out;
};
const engine = async cb => {
  if (eng) return eng;
  cb('Memuat pengenal foto…');
  const T = await import(LIB);
  T.env.allowLocalModels = false;
  if (N) T.env.useBrowserCache = false; // di APK, unduhan disimpan oleh aplikasi
  const names = (window.PORSI || []).map(p => p[0]);
  const txt = await textEmb(T, names, cb);
  const pc = onProg((f, b) => cb(`Mengunduh pengenal foto ${Math.round(f * 100)}%`));
  const [proc, vm] = await Promise.all([T.AutoProcessor.from_pretrained(MID, { progress_callback: pc }), T.CLIPVisionModelWithProjection.from_pretrained(MID, { dtype: 'q4', progress_callback: pc })]);
  eng = { T, proc, vm, txt, names };
  Z().fotoReady = 1; K.save();
  return eng;
};
K.fotoGuess = async (blob, cb) => {
  const e = await engine(cb);
  cb('Melihat fotonya…');
  const img = await e.T.RawImage.fromBlob(blob);
  const { image_embeds: ie } = await e.vm(await e.proc(img));
  const v = norm(ie.data);
  const sims = e.txt.map((t, i) => { let s = 0; for (let j = 0; j < v.length; j++) s += v[j] * t[j]; return [i, s]; }).sort((a, b) => b[1] - a[1]);
  const top = sims.slice(0, 8), mx = top[0][1], ex = top.map(x => Math.exp((x[1] - mx) * 100)), tot = ex.reduce((a, b) => a + b, 0);
  return top.slice(0, 4).map((x, i) => ({ i: (window.PORSI || []).findIndex(p => p[0] === e.names[x[0]]), n: e.names[x[0]], p: ex[i] / tot, s: x[1] }));
};

/* ---------- tampilan ---------- */
const kk = n => `${Math.round(n).toLocaleString('id-ID')} kkal`;
const input = () => {
  let i = K.$('#ft-in');
  if (!i) { document.body.insertAdjacentHTML('beforeend', '<input type="file" id="ft-in" accept="image/*" hidden>'); i = K.$('#ft-in'); i.addEventListener('change', () => { const f = i.files && i.files[0]; i.value = ''; if (f) run(f); }); }
  return i;
};
const pick = () => input().click();
K.A['ft-open'] = () => {
  if (Z().fotoOK) return pick();
  K.sheet('Tebak kalori dari foto', `<div class="stack">
    <p>Pilih foto makanan dari galeri. Kantong menebak makanannya, lalu kamu pilih porsinya dan kalorinya tercatat.</p>
    <p class="small muted">Pertama kali, pengenal foto diunduh ${SIZE} lalu disimpan di perangkat ini. Pakai Wi-Fi kalau bisa. Setelah itu fotonya dikenali langsung di HP dan tidak dikirim ke mana pun.</p>
    <p class="small muted">Hasilnya tebakan. Periksa dulu sebelum disimpan, terutama untuk makanan campur.</p></div>`,
  '<button type="button" class="btn" data-act="close">Batal</button><button type="button" class="btn btn--primary" data-act="ft-ok">Pilih foto</button>', { name: 'ft' });
};
K.A['ft-ok'] = () => { Z().fotoOK = 1; K.save(); K.close(true); pick(); };
K.A['ft-again'] = () => { K.close(true); pick(); };
K.A['ft-manual'] = () => { K.close(true); const f = K.$('#f-fz'); if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
K.A['ft-clear'] = () => { if (N && N.modelClear) N.modelClear(); try { localStorage.removeItem(TKEY); } catch (e) { /* lewati */ } Z().fotoReady = 0; eng = null; K.save(); K.render(); K.toast('Pengenal foto dihapus dari HP ini. Bisa diunduh lagi kapan saja.'); };
let url = null;
const run = async file => {
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(file);
  K.sheet('Foto makanan', `<div class="ft"><img class="ft__img" src="${url}" alt="Foto makanan yang kamu pilih"><div class="ft__res" id="ft-res" aria-live="polite"><p class="ft__st"><span class="ft__spin" aria-hidden="true"></span><span id="ft-st">Menyiapkan…</span></p></div></div>`,
    '<button type="button" class="btn" data-act="close">Tutup</button>', { name: 'ftr', wide: true });
  const st = t => { const s = K.$('#ft-st'); if (s) s.textContent = t; };
  try {
    const g = await K.fotoGuess(file, st), box = K.$('#ft-res'); if (!box) return;
    const ok = g.filter(x => x.i >= 0);
    box.innerHTML = `<p class="small muted">${ok[0].p > 0.6 ? 'Kemungkinan besar:' : 'Mungkin salah satu ini. Pilih yang paling mirip:'}</p>
      <ul class="rows ft__list">${ok.map((x, j) => { const p = window.PORSI[x.i]; return `<li><button type="button" class="row row--btn${j === 0 ? ' is-top' : ''}" data-act="gz-pick" data-s="p" data-i="${x.i}"><span class="ico ico--c1 ico--s">${K.I.piring || K.I.makan}</span><span class="row__main"><span class="row__t">${esc(p[0])}</span><span class="row__s">${esc(p[1])}, cocok ${Math.max(1, Math.round(x.p * 100))}%</span></span><span class="row__v num">${kk(p[2])}</span></button></li>`; }).join('')}</ul>
      <div class="row-btns"><button type="button" class="btn btn--s" data-act="ft-manual">Bukan semuanya, cari sendiri</button><button type="button" class="btn btn--s" data-act="ft-again">Foto lain</button></div>`;
  } catch (e) {
    const box = K.$('#ft-res'); if (!box) return;
    const off = navigator.onLine === false;
    box.innerHTML = `<p class="small neg">${off ? 'Pengenal foto belum terunduh dan HP sedang tidak tersambung internet. Coba lagi saat tersambung.' : 'Pengenal foto belum bisa dimuat. Coba lagi sebentar lagi, atau cari makanannya sendiri.'}</p><div class="row-btns"><button type="button" class="btn btn--s" data-act="ft-again">Coba lagi</button><button type="button" class="btn btn--s" data-act="ft-manual">Cari sendiri</button></div>`;
  }
};

/* tombol di halaman Kalori */
const kal0 = K.V['sehat/kalori'];
K.V['sehat/kalori'] = q => {
  const html = kal0(q), b = `<button type="button" class="btn ft-btn" data-act="ft-open">${K.I.kamera}Tebak dari foto</button>`;
  const i = html.indexOf('<div class="qfill">');
  const credit = '<p class="small muted">Tebak dari foto memakai CLIP dari OpenAI (lisensi MIT) dengan transformers.js dan ONNX Runtime, berjalan di perangkat ini.</p>';
  const out = i < 0 ? html : html.slice(0, i) + `<div class="ft-row">${b}<span class="small muted">Pilih foto dari galeri, kalorinya ditebak otomatis.</span></div>` + html.slice(i);
  return out.replace(/(<p class="small muted">Data bahan pangan dari[^]*?<\/p>)/, `$1${credit}`);
};
})();
