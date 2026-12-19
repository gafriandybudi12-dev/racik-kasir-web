/* Kantong: stickman beranimasi untuk gerakan gym. Digambar sendiri oleh Usahain (bukan gambar dari pihak lain).
   Tiap gerakan dipetakan ke satu pola (squat, bench press, curl, dst). Pola punya dua pose, A dan B; animasi bolak-balik A ke B.
   Sudut dalam derajat: 0 = ke bawah, 90 = ke depan (kanan), 180 = ke atas, -90 = ke belakang (kiri). */
(function () {
  'use strict';
  const K = window.K = window.K || {};
  const FL = 108; // garis lantai
  const L = { T: 30, N: 5, HR: 7, UA: 15, FA: 14, TH: 19, SH: 19, FT: 6 };
  const rad = (a) => a * Math.PI / 180;
  const v = (a, n) => [Math.sin(rad(a)) * n, Math.cos(rad(a)) * n];
  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const ang = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]) * 180 / Math.PI;
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

  // Dua tulang: dari pangkal p ke target q, s = arah tekuk (+1 / -1)
  function ik(p, q, l1, l2, s) {
    let d = dist(p, q);
    d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
    const base = ang(p, q);
    const al = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180 / Math.PI;
    const a1 = base + s * al;
    const m = add(p, v(a1, l1));
    return [m, add(m, v(ang(m, q), l2))];
  }

  /* ---------- tampak samping ---------- */
  function side(P) {
    const hip = [P.x, P.y];
    const sh = add(hip, v(P.t, L.T));
    const ha = P.h == null ? P.t : P.h;
    const nk = add(sh, v(ha, L.N));
    const hd = add(nk, v(ha, L.HR));
    const arm = (i) => {
      const a = P['a' + i], H = P['H' + i], R = P['R' + i], s = P['b' + i] == null ? -1 : P['b' + i];
      if (H || R) return ik(sh, H ? H : add(sh, R), L.UA, L.FA, s);
      if (a == null) return null;
      const el = add(sh, v(a, L.UA));
      return [el, add(el, v(P['e' + i] == null ? a : P['e' + i], L.FA))];
    };
    const leg = (i) => {
      const F = P['F' + i], Kn = P['K' + i], s = P['c' + i] == null ? 1 : P['c' + i];
      let kn, an;
      if (F) [kn, an] = ik(hip, F, L.TH, L.SH, s);
      else if (Kn) { kn = add(hip, v(ang(hip, Kn), L.TH)); an = add(kn, v(P['k' + i] == null ? -90 : P['k' + i], L.SH)); }
      else if (P['l' + i] != null) { kn = add(hip, v(P['l' + i], L.TH)); an = add(kn, v(P['k' + i] == null ? P['l' + i] : P['k' + i], L.SH)); }
      else return null;
      return [kn, an, add(an, v(P['f' + i] == null ? 90 : P['f' + i], L.FT))];
    };
    const J = { hip, sh, nk, hd, A1: arm(1), A2: arm(2), G1: leg(1), G2: leg(2) };
    if (P.anchor === 'feet') {
      let m = -1e9;
      [J.G1, J.G2].forEach((g) => { if (g) m = Math.max(m, g[1][1], g[2][1]); });
      const dy = FL - 1.6 - m;
      shift(J, 0, dy);
    }
    return J;
  }
  function shift(J, dx, dy) {
    const mv = (p) => { p[0] += dx; p[1] += dy; };
    [J.hip, J.sh, J.nk, J.hd].forEach(mv);
    [J.A1, J.A2, J.G1, J.G2].forEach((g) => g && g.forEach(mv));
  }

  /* ---------- tampak depan ---------- */
  function front(P) {
    const c = [P.x, P.y], tl = P.t || 0;
    const rot = (p) => { // putar di pinggul
      const r = rad(tl), dx = p[0] - c[0], dy = p[1] - c[1];
      return [c[0] + dx * Math.cos(r) - dy * Math.sin(r), c[1] + dx * Math.sin(r) + dy * Math.cos(r)];
    };
    const sy = c[1] - L.T + 2 - (P.sh || 0);
    const neckB = [c[0], c[1] - L.T];
    const J = { view: 'front', hipL: [c[0] - 5, c[1]], hipR: [c[0] + 5, c[1]], c };
    J.shL = rot([c[0] - 9, sy]); J.shR = rot([c[0] + 9, sy]);
    J.nb = rot(neckB); J.nk = rot([c[0], neckB[1] - L.N]);
    const hdAng = P.h || 0;
    J.hd = add(J.nk, [Math.sin(rad(hdAng + tl)) * L.HR, -Math.cos(rad(hdAng + tl)) * L.HR]);
    const arm = (s, sh) => {
      const a = P['a' + s] == null ? P.a : P['a' + s], e = P['e' + s] == null ? (P.e == null ? a : P.e) : P['e' + s];
      const sg = s === 'R' ? 1 : -1, ta = a + (sg * tl), te = e + (sg * tl);
      const el = add(sh, [sg * Math.sin(rad(ta)) * L.UA, Math.cos(rad(ta)) * L.UA]);
      return [el, add(el, [sg * Math.sin(rad(te)) * L.FA, Math.cos(rad(te)) * L.FA])];
    };
    J.AR = arm('R', J.shR); J.AL = arm('L', J.shL);
    const leg = (s, h) => {
      const l = P['l' + s] == null ? (P.l || 4) : P['l' + s], k = P['k' + s] == null ? (P.k == null ? l : P.k) : P['k' + s];
      const sg = s === 'R' ? 1 : -1;
      const kn = add(h, [sg * Math.sin(rad(l)) * L.TH, Math.cos(rad(l)) * L.TH]);
      const an = add(kn, [sg * Math.sin(rad(k)) * L.SH, Math.cos(rad(k)) * L.SH]);
      return [kn, an, add(an, [sg * 4, 0])];
    };
    J.GR = leg('R', J.hipR); J.GL = leg('L', J.hipL);
    if (P.anchor !== 'none') {
      const m = Math.max(J.GR[1][1], J.GL[1][1]);
      const dy = FL - 1.6 - m;
      const mv = (p) => { p[1] += dy; };
      [J.hipL, J.hipR, J.c, J.shL, J.shR, J.nb, J.nk, J.hd].forEach(mv);
      [J.AR, J.AL, J.GR, J.GL].forEach((g) => g.forEach(mv));
    }
    return J;
  }

  /* ---------- pola gerakan ---------- */
  const ST = { x: 58, y: 70, t: 180, anchor: 'feet' };
  const st = (o) => { const r = Object.assign({}, ST, o); if (!r.F1 && r.l1 == null) Object.assign(r, { l1: 5, k1: 5, l2: -5, k2: -5 }); return r; };
  const bench = (x1, x2, y) => [{ k: 'l', p: [[x1, y], [x2, y]], w: 4 }, { k: 'l', p: [[x1 + 6, y], [x1 + 6, FL]] }, { k: 'l', p: [[x2 - 6, y], [x2 - 6, FL]] }];
  const tower = (x) => [{ k: 'r', x: x - 4, y: 4, w: 8, h: FL - 4 }];
  const seat = (x, y) => [{ k: 'l', p: [[x - 12, y], [x + 12, y]], w: 4 }, { k: 'l', p: [[x, y], [x, FL]] }];
  const lying = (o) => Object.assign({ x: 44, y: 77, t: 92, F1: [24, 107], c1: -1 }, o);

  const PAT = {
    squat: { A: st({ R1: [-2, -2], b1: 1, F1: [62, 106.5] , y: 69}), B: st({ x: 46, y: 88, t: 142, R1: [-2, -2], b1: 1, F1: [62, 106.5] }), anchor: null, kit: 'bb' },
    fsquat: { A: st({ R1: [7, 3], b1: -1, F1: [62, 106.5], y: 69 }), B: st({ x: 47, y: 89, t: 160, R1: [7, 3], b1: -1, F1: [62, 106.5] }), kit: 'db1' },
    ohsquat: { A: st({ R1: [-3, -28], b1: 1, F1: [62, 106.5], y: 69 }), B: st({ x: 47, y: 89, t: 155, R1: [-6, -28], b1: 1, F1: [62, 106.5] }), kit: 'bb' },
    squatdb: { A: st({ a1: 2, e1: 2, F1: [62, 106.5], y: 69 }), B: st({ x: 46, y: 88, t: 145, a1: 8, e1: 8, F1: [62, 106.5] }), kit: 'db' },
    squatcurl: { A: st({ a1: 4, e1: 4, F1: [62, 106.5], y: 69 }), B: st({ x: 50, y: 82, t: 155, a1: 10, e1: 165, F1: [62, 106.5] }), kit: 'db' },
    sissy: { A: st({ R1: [8, 2], F1: [58, 106.5], y: 69 }), B: st({ x: 66, y: 86, t: 205, R1: [8, 2], F1: [58, 106.5], h: 195 }), kit: 'plate' },
    dead: { A: st({ x: 46, y: 84, t: 118, a1: 0, e1: 0, F1: [62, 106.5] }), B: st({ x: 56, y: 70, t: 178, a1: 2, e1: 2, F1: [62, 106.5] }), kit: 'bb' },
    snatch: { A: st({ x: 46, y: 84, t: 118, R1: [0, 29], b1: 1, F1: [62, 106.5] }), B: st({ x: 57, y: 70, t: 180, R1: [3, -28], b1: 1, F1: [62, 106.5] }), kit: 'bb' },
    rdl: { A: st({ x: 56, y: 70, t: 178, a1: 2, e1: 2, F1: [60, 106.5] }), B: st({ x: 48, y: 74, t: 108, a1: 0, e1: 0, F1: [60, 106.5] }), kit: 'bb' },
    gmorn: { A: st({ x: 56, y: 70, t: 178, R1: [-2, -2], b1: 1, F1: [60, 106.5] }), B: st({ x: 48, y: 74, t: 105, R1: [-2, -2], b1: 1, F1: [60, 106.5] }), kit: 'bb' },
    lunge: { A: st({ x: 56, y: 71, a1: 2, e1: 2, F1: [78, 106.5], F2: [34, 106.5], f2: 120, anchor: null }), B: st({ x: 58, y: 88, a1: 2, e1: 2, F1: [78, 106.5], F2: [34, 106.5], f2: 140, anchor: null }), kit: 'db' },
    lungecurl: { A: st({ x: 56, y: 71, a1: 4, e1: 4, F1: [78, 106.5], F2: [34, 106.5], f2: 120, anchor: null }), B: st({ x: 58, y: 88, a1: 8, e1: 165, F1: [78, 106.5], F2: [34, 106.5], f2: 140, anchor: null }), kit: 'db' },
    stepup: { A: st({ x: 56, y: 72, a1: 2, e1: 2, F1: [78, 86], F2: [52, 106.5], anchor: null }), B: st({ x: 74, y: 50, a1: 2, e1: 2, F1: [78, 86], F2: [70, 80], c2: 1, anchor: null }), props: [{ k: 'r', x: 66, y: 88, w: 32, h: 20 }], kit: 'db' },
    legpress: { A: { x: 40, y: 84, t: 222, a1: 20, e1: 70, F1: [60, 60], c1: -1 }, B: { x: 40, y: 84, t: 222, a1: 20, e1: 70, F1: [74, 48], c1: -1 }, props: [{ k: 'l', p: [[24, 64], [44, 90], [70, 90]], w: 4 }, { k: 'l', p: [[56, 90], [56, FL]] }], foot: 'sled' },
    legext: { A: { x: 48, y: 80, t: 185, a1: 10, e1: 30, l1: 90, k1: 5 }, B: { x: 48, y: 80, t: 185, a1: 10, e1: 30, l1: 90, k1: 82 }, props: seat(50, 82).concat([{ k: 'l', p: [[36, 82], [32, 52]], w: 4 }]), foot: 'pad' },
    legcurl: { A: { x: 56, y: 76, t: 95, a1: 20, e1: 100, l1: -90, k1: -92 }, B: { x: 56, y: 76, t: 95, a1: 20, e1: 100, l1: -90, k1: -165 }, props: bench(18, 100, 82), foot: 'pad' },
    seatcurl: { A: { x: 48, y: 80, t: 185, a1: 10, e1: 30, l1: 90, k1: 70 }, B: { x: 48, y: 80, t: 185, a1: 10, e1: 30, l1: 90, k1: -15 }, props: seat(50, 82).concat([{ k: 'l', p: [[36, 82], [32, 52]], w: 4 }]), foot: 'pad' },
    standcurl: { A: st({ R1: [20, 10], b1: -1, l1: 0, k1: 0, l2: 4, k2: 4 }), B: st({ R1: [20, 10], b1: -1, l1: 4, k1: -150, l2: 4, k2: 4 }), props: [{ k: 'l', p: [[86, 40], [86, FL]], w: 4 }], foot: 'pad' },
    kickback: { A: st({ t: 165, R1: [20, 14], b1: -1, l1: 0, k1: 0, l2: 4, k2: 4 }), B: st({ t: 160, R1: [20, 14], b1: -1, l1: -55, k1: -45, l2: 4, k2: 4 }), props: [{ k: 'l', p: [[88, 40], [88, FL]], w: 4 }], cab: [100, 104], props2: tower(100), foot: 'cuff' },
    calf: { A: st({ a1: 2, e1: 2, l1: 1, k1: 1, f1: 92 }), B: st({ a1: 2, e1: 2, l1: 1, k1: 1, f1: 40 }), anchor: 'toes', kit: 'db' },
    calfbb: { A: st({ R1: [-2, -2], b1: 1, l1: 1, k1: 1, f1: 92 }), B: st({ R1: [-2, -2], b1: 1, l1: 1, k1: 1, f1: 40 }), anchor: 'toes', kit: 'bb' },
    seatcalf: { A: { x: 46, y: 82, t: 182, R1: [16, 16], l1: 90, k1: 0, f1: 92 }, B: { x: 46, y: 80, t: 182, R1: [16, 15], l1: 85, k1: 2, f1: 55 }, props: seat(46, 84), kit: 'bb' },
    donkey: { A: st({ t: 100, R1: [22, 14], l1: 1, k1: 1, f1: 92 }), B: st({ t: 100, R1: [22, 14], l1: 1, k1: 1, f1: 40 }), anchor: 'toes', props: [{ k: 'l', p: [[86, 74], [86, FL]], w: 4 }] },
    bench: { A: lying({ H1: [76, 48], b1: -1 }), B: lying({ H1: [73, 70], b1: -1 }), props: bench(26, 96, 82), kit: 'bb' },
    incline: { A: { x: 46, y: 80, t: 130, H1: [70, 30], b1: -1, F1: [24, 107], c1: -1 }, B: { x: 46, y: 80, t: 130, H1: [64, 52], b1: -1, F1: [24, 107], c1: -1 }, props: [{ k: 'l', p: [[34, 84], [76, 50]], w: 4 }, { k: 'l', p: [[40, 84], [60, 84]], w: 4 }, { k: 'l', p: [[50, 84], [50, FL]] }], kit: 'bb' },
    decline: { A: { x: 40, y: 66, t: 72, H1: [72, 42], b1: -1, l1: -60, k1: 20 }, B: { x: 40, y: 66, t: 72, H1: [70, 66], b1: -1, l1: -60, k1: 20 }, props: [{ k: 'l', p: [[30, 70], [94, 88]], w: 4 }, { k: 'l', p: [[60, 78], [60, FL]] }], kit: 'bb' },
    floorpress: { A: { x: 44, y: 101, t: 92, H1: [76, 72], b1: -1, F1: [24, 107], c1: -1 }, B: { x: 44, y: 101, t: 92, H1: [73, 92], b1: -1, F1: [24, 107], c1: -1 }, kit: 'bb' },
    pullover: { A: lying({ H1: [76, 50], b1: 1 }), B: lying({ H1: [104, 84], b1: 1 }), props: bench(26, 96, 82), kit: 'db1' },
    skull: { A: lying({ a1: 172, e1: 180 }), B: lying({ a1: 165, e1: 78 }), props: bench(26, 96, 82), kit: 'bb' },
    curllie: { A: lying({ a1: 180, e1: 180 }), B: lying({ a1: 180, e1: 255 }), props: bench(26, 96, 82), kit: 'db' },
    pushup: { A: { x: 56, y: 88, t: 110, H1: [88, 106.5], b1: 1, F1: [22, 101], f1: 15, c1: 1 }, B: { x: 56, y: 95, t: 101, H1: [88, 106.5], b1: 1, F1: [22, 101], f1: 15, c1: 1 } },
    pushupel: { A: { x: 56, y: 76, t: 120, H1: [88, 106.5], b1: 1, F1: [24, 82], f1: 15, c1: 1 }, B: { x: 56, y: 85, t: 108, H1: [88, 106.5], b1: 1, F1: [24, 82], f1: 15, c1: 1 }, props: bench(10, 34, 88) },
    ballin: { A: { x: 58, y: 86, t: 110, H1: [88, 106.5], b1: 1, F1: [26, 90], f1: 135, c1: 1 }, B: { x: 62, y: 78, t: 125, H1: [88, 106.5], b1: 1, F1: [44, 92], f1: 135, c1: 1 }, foot: 'ball' },
    dips: { A: { x: 58, y: 62, t: 176, H1: [64, 52], b1: 1, l1: 10, k1: -60 }, B: { x: 58, y: 76, t: 166, H1: [64, 52], b1: 1, l1: 10, k1: -60 }, props: [{ k: 'l', p: [[50, 52], [82, 52]], w: 4 }, { k: 'l', p: [[78, 52], [78, FL]] }] },
    benchdip: { A: { x: 46, y: 74, t: 176, H1: [40, 82], b1: 1, F1: [92, 106.5], c1: 1 }, B: { x: 46, y: 90, t: 176, H1: [40, 82], b1: 1, F1: [92, 106.5], c1: 1 }, props: bench(20, 46, 82) },
    pullup: { A: { x: 60, y: 66, t: 178, H1: [64, 9], b1: 1, l1: 12, k1: -45 }, B: { x: 60, y: 48, t: 176, H1: [64, 9], b1: 1, l1: 12, k1: -45 }, props: [{ k: 'l', p: [[36, 9], [92, 9]], w: 4 }] },
    invrow: { A: { x: 54, y: 92, t: 100, H1: [86, 70], b1: 1, F1: [20, 104], c1: 1 }, B: { x: 54, y: 82, t: 108, H1: [86, 70], b1: 1, F1: [20, 104], c1: 1 }, props: [{ k: 'l', p: [[74, 70], [100, 70]], w: 4 }, { k: 'l', p: [[96, 70], [96, FL]] }] },
    pulldown: { A: { x: 54, y: 80, t: 180, H1: [62, 16], b1: 1, l1: 88, k1: 0 }, B: { x: 54, y: 80, t: 172, H1: [62, 42], b1: 1, l1: 88, k1: 0 }, props: seat(52, 82).concat(tower(66)), cab: [66, 6], kit: 'lat' },
    straightpd: { A: st({ t: 170, H1: [88, 34], b1: -1, F1: [58, 106.5] }), B: st({ t: 170, H1: [70, 70], b1: -1, F1: [58, 106.5] }), props: tower(100), cab: [100, 10], kit: 'lat' },
    seatrow: { A: { x: 40, y: 92, t: 150, H1: [82, 76], b1: -1, F1: [80, 98], c1: 1 }, B: { x: 40, y: 92, t: 184, H1: [58, 78], b1: -1, F1: [80, 98], c1: 1 }, props: [{ k: 'l', p: [[28, 96], [52, 96]], w: 4 }, { k: 'l', p: [[86, 92], [86, 104]], w: 4 }].concat(tower(104)), cab: [104, 78], kit: 'lat' },
    bentrow: { A: st({ x: 52, y: 74, t: 112, a1: 0, e1: 0, F1: [62, 106.5] }), B: st({ x: 52, y: 74, t: 112, a1: -62, e1: 12, F1: [62, 106.5] }), anchor: null, kit: 'bb' },
    dbrow: { A: { x: 46, y: 74, t: 98, H2: [86, 82], b2: 1, a1: 2, e1: 2, F1: [40, 106.5], c1: 1, K2: [56, 82], k2: -90 }, B: { x: 46, y: 74, t: 98, H2: [86, 82], b2: 1, a1: -66, e1: 12, F1: [40, 106.5], c1: 1, K2: [56, 82], k2: -90 }, props: bench(50, 100, 84), kit: 'db1' },
    reardelt: { A: st({ x: 52, y: 74, t: 108, a1: 5, e1: 15, F1: [62, 106.5] }), B: st({ x: 52, y: 74, t: 108, a1: -78, e1: -70, F1: [62, 106.5] }), anchor: null, kit: 'db' },
    uprow: { A: st({ R1: [2, 28], b1: 1 }), B: st({ R1: [6, 4], b1: 1 }), kit: 'bb' },
    frontraise: { A: st({ a1: 4, e1: 4 }), B: st({ a1: 95, e1: 95 }), kit: 'db' },
    ohp: { A: st({ R1: [7, -1], b1: 1 }), B: st({ R1: [2, -28], b1: 1 }), kit: 'bb' },
    ohpseat: { A: { x: 48, y: 82, t: 182, R1: [7, -1], b1: 1, l1: 88, k1: 0 }, B: { x: 48, y: 82, t: 182, R1: [2, -28], b1: 1, l1: 88, k1: 0 }, props: seat(46, 84).concat([{ k: 'l', p: [[40, 84], [38, 44]], w: 4 }]), kit: 'bb' },
    curl: { A: st({ a1: 4, e1: 4 }), B: st({ a1: 12, e1: 165 }), kit: 'db' },
    curlseat: { A: { x: 48, y: 82, t: 180, a1: 4, e1: 4, l1: 88, k1: 0 }, B: { x: 48, y: 82, t: 180, a1: 12, e1: 165, l1: 88, k1: 0 }, props: seat(46, 84), kit: 'db' },
    preacher: { A: { x: 48, y: 82, t: 172, a1: 48, e1: 70, l1: 88, k1: 0 }, B: { x: 48, y: 82, t: 172, a1: 48, e1: 170, l1: 88, k1: 0 }, props: seat(46, 84).concat([{ k: 'l', p: [[56, 52], [70, 64]], w: 4 }, { k: 'l', p: [[66, 62], [66, FL]] }]), kit: 'bb' },
    inclcurl: { A: { x: 46, y: 82, t: 210, a1: -2, e1: -2, l1: 88, k1: 0 }, B: { x: 46, y: 82, t: 210, a1: -2, e1: 150, l1: 88, k1: 0 }, props: [{ k: 'l', p: [[34, 84], [24, 46]], w: 4 }, { k: 'l', p: [[34, 84], [56, 84]], w: 4 }, { k: 'l', p: [[44, 84], [44, FL]] }], kit: 'db' },
    conc: { A: { x: 44, y: 84, t: 145, a1: 15, e1: 15, l1: 88, k1: 0 }, B: { x: 44, y: 84, t: 145, a1: 15, e1: 165, l1: 88, k1: 0 }, props: seat(42, 86), kit: 'db' },
    pushdown: { A: st({ t: 172, a1: 4, e1: 150 }), B: st({ t: 172, a1: 4, e1: 8 }), props: tower(96), cab: [96, 10], kit: 'lat' },
    ohtri: { A: st({ a1: 172, e1: -30 }), B: st({ a1: 172, e1: -185 }), kit: 'db1' },
    ohtriseat: { A: { x: 48, y: 82, t: 182, a1: 172, e1: -30, l1: 88, k1: 0 }, B: { x: 48, y: 82, t: 182, a1: 172, e1: -185, l1: 88, k1: 0 }, props: seat(46, 84).concat([{ k: 'l', p: [[40, 84], [38, 50]], w: 4 }]), kit: 'db1' },
    tkick: { A: st({ x: 52, y: 74, t: 110, a1: -78, e1: 0, F1: [62, 106.5] }), B: st({ x: 52, y: 74, t: 110, a1: -78, e1: -86, F1: [62, 106.5] }), anchor: null, kit: 'db' },
    tridipm: { A: { x: 48, y: 82, t: 180, R1: [8, 4], b1: -1, l1: 88, k1: 0 }, B: { x: 48, y: 82, t: 180, R1: [3, 28], b1: -1, l1: 88, k1: 0 }, props: seat(46, 84).concat([{ k: 'l', p: [[40, 84], [38, 50]], w: 4 }]), kit: 'lat' },
    crunch: { A: { x: 50, y: 103, t: 92, R1: [7, -4], b1: 1, F1: [28, 106.5], c1: -1 }, B: { x: 50, y: 103, t: 122, R1: [7, -4], b1: 1, F1: [28, 106.5], c1: -1 } },
    bicycle: { A: { x: 50, y: 103, t: 112, R1: [7, -4], b1: 1, l1: -150, k1: -70, l2: -100, k2: -95 }, B: { x: 50, y: 103, t: 112, R1: [7, -4], b1: 1, l1: -100, k1: -95, l2: -150, k2: -70 } },
    legraise: { A: { x: 54, y: 103, t: 90, a1: -80, e1: -80, l1: -90, k1: -90 }, B: { x: 54, y: 103, t: 90, a1: -80, e1: -80, l1: -165, k1: -165 } },
    flutter: { A: { x: 54, y: 82, t: 90, a1: -60, e1: -60, l1: -95, k1: -95, l2: -118, k2: -118 }, B: { x: 54, y: 82, t: 90, a1: -60, e1: -60, l1: -118, k1: -118, l2: -95, k2: -95 }, props: bench(40, 100, 86) },
    bridge: { A: { x: 56, y: 102, t: -91, a1: 88, e1: 88, F1: [74, 106.5], c1: -1, h: -95 }, B: { x: 56, y: 86, t: -62, a1: 88, e1: 88, F1: [74, 106.5], c1: -1, h: -80 } },
    plank: { A: { x: 54, y: 95, t: 98, R1: [0, 10], b1: 1, F1: [22, 104], f1: 135, c1: 1 }, B: { x: 54, y: 92, t: 100, R1: [0, 10], b1: 1, F1: [22, 104], f1: 135, c1: 1 } },
    superman: { A: { x: 54, y: 103, t: 90, a1: 90, e1: 90, l1: -90, k1: -90 }, B: { x: 54, y: 103, t: 104, a1: 104, e1: 106, l1: -102, k1: -104 } },
    hyper: { A: { x: 56, y: 66, t: 18, R1: [2, 28], b1: 1, F1: [30, 92], c1: 1 }, B: { x: 56, y: 66, t: 128, R1: [4, -3], b1: 1, F1: [30, 92], c1: 1 }, props: [{ k: 'l', p: [[44, 70], [62, 70]], w: 4 }, { k: 'l', p: [[26, 96], [36, 96]], w: 4 }, { k: 'l', p: [[50, 70], [40, 108]] }] },
    rollout: { A: { x: 52, y: 88, t: 150, H1: [72, 102], b1: 1, K1: [50, 106.5], k1: -90 }, B: { x: 66, y: 96, t: 98, H1: [100, 102], b1: 1, K1: [50, 106.5], k1: -90 }, kit: 'wheel' },
    cabcrunch: { A: { x: 56, y: 88, t: 175, R1: [6, -6], b1: 1, K1: [58, 106.5], k1: -90 }, B: { x: 56, y: 88, t: 112, R1: [6, -6], b1: 1, K1: [58, 106.5], k1: -90 }, props: tower(80), cab: [80, 8] },
    neck: { A: st({ a1: 3, e1: 3, h: 170 }), B: st({ a1: 3, e1: 3, h: 200 }) },
    ankle: { A: { x: 46, y: 82, t: 180, a1: 15, e1: 40, l1: 88, k1: 20, f1: 60 }, B: { x: 46, y: 82, t: 180, a1: 15, e1: 40, l1: 88, k1: 20, f1: 125 }, props: seat(44, 84) },
    // tampak depan
    latraise: { A: { view: 'front', x: 60, y: 70, a: 10, e: 12 }, B: { view: 'front', x: 60, y: 70, a: 86, e: 92 }, kit: 'db' },
    shrug: { A: { view: 'front', x: 60, y: 70, a: 6, e: 6 }, B: { view: 'front', x: 60, y: 70, a: 6, e: 6, sh: 5 }, kit: 'db' },
    sidebend: { A: { view: 'front', x: 60, y: 70, a: 6, e: 6, t: 0, l: 12 }, B: { view: 'front', x: 60, y: 70, a: 6, e: 6, t: 18, l: 12 }, kit: 'db' },
    fly: { A: { view: 'front', x: 60, y: 70, a: 88, e: 100 }, B: { view: 'front', x: 60, y: 70, a: -30, e: -40 }, kit: 'db' },
    cross: { A: { view: 'front', x: 60, y: 70, a: 120, e: 120, l: 10 }, B: { view: 'front', x: 60, y: 70, a: -25, e: -35, l: 10 }, props: tower(10).concat(tower(110)), cabF: [[10, 8], [110, 8]] },
    revfly: { A: { view: 'front', x: 60, y: 70, a: -30, e: -60 }, B: { view: 'front', x: 60, y: 70, a: 92, e: 92 }, kit: 'band' },
    abduct: { A: { view: 'front', x: 60, y: 70, a: 20, e: 20, lR: 3, kR: 3, lL: 3 }, B: { view: 'front', x: 60, y: 70, a: 20, e: 20, lR: 38, kR: 38, lL: 3 } },
    adduct: { A: { view: 'front', x: 60, y: 70, a: 20, e: 20, lR: 30, kR: 30, lL: 3 }, B: { view: 'front', x: 60, y: 70, a: 20, e: 20, lR: -12, kR: -12, lL: 3 } },
    introt: { A: { view: 'front', x: 60, y: 70, a: 8, e: 90 }, B: { view: 'front', x: 60, y: 70, a: 8, e: -70 } },
    ohcurl: { A: { view: 'front', x: 60, y: 70, a: 92, e: 92 }, B: { view: 'front', x: 60, y: 70, a: 92, e: 205 }, props: tower(10).concat(tower(110)), cabF: [[10, 30], [110, 30]] },
    circles: { A: { view: 'front', x: 60, y: 70, a: 60, e: 60 }, B: { view: 'front', x: 60, y: 70, a: 140, e: 140 }, kit: 'ball' }
  };
  // pinggul tetap untuk pola yang anchor-nya bukan kaki
  Object.keys(PAT).forEach((k) => {
    const p = PAT[k];
    if (p.anchor !== undefined) { if (p.A) p.A.anchor = p.anchor; if (p.B) p.B.anchor = p.anchor; }
    if (p.A.F1 && p.A.anchor === 'feet') { p.A.anchor = null; p.B.anchor = null; }
  });

  /* ---------- memetakan gerakan ke pola ---------- */
  const RULES = [
    [/rear lateral|rear deltoid raise|bent-over lateral|back fly/i, 'reardelt'], [/neck press/i, 'bench'], [/neck/i, 'neck'], [/ankle circles/i, 'ankle'], [/knee circles/i, 'squatdb'], [/wall circles/i, 'circles'],
    [/snatch/i, 'snatch'], [/overhead squat/i, 'ohsquat'], [/sissy/i, 'sissy'],
    [/lateral lunge|forward lunge with bicep|bowling|lunge.*curl/i, 'lungecurl'], [/biceps curl: squat/i, 'squatcurl'],
    [/step up.*curl|stork/i, 'curl'], [/step up/i, 'stepup'], [/lunge/i, 'lunge'],
    [/front squat|zecher|zercher|pile squat|squats: dumbbells|dumbbells \(to bench\)/i, 'fsquat'],
    [/leg press|lying squat|calves press/i, 'legpress'], [/hack squat|squat/i, 'squat'],
    [/romanian|stiff/i, 'rdl'], [/good morning/i, 'gmorn'], [/dead ?lift/i, 'dead'],
    [/hyperextension|back extension/i, 'hyper'], [/superman/i, 'superman'],
    [/leg extension/i, 'legext'], [/lying leg curl/i, 'legcurl'], [/seated leg curl/i, 'seatcurl'], [/standing leg curl/i, 'standcurl'],
    [/triceps kickback/i, 'tkick'], [/kickback/i, 'kickback'], [/thigh abductor|abduction/i, 'abduct'], [/adductor|adduction/i, 'adduct'], [/body leg lifts/i, 'kickback'],
    [/donkey/i, 'donkey'], [/seated.*calf|calf.*seated/i, 'seatcalf'], [/calf.*barbell|smith.*calf/i, 'calfbb'], [/calf/i, 'calf'],
    [/triceps kickback/i, 'tkick'], [/bent-over.*triceps|triceps.*bent-over/i, 'tkick'],
    [/dips: machine/i, 'tridipm'], [/bench dips/i, 'benchdip'], [/dips/i, 'dips'],
    [/straight arm push/i, 'straightpd'], [/pushdown|push down|reverse extensions/i, 'pushdown'],
    [/seated triceps press/i, 'ohtriseat'], [/lying tricep|(triceps|tricep).*(lying|decline|incline|across face)|tate|jm press|press to chin|skull/i, 'skull'],
    [/triceps extension: (dumbbell|barbell|towel|cable).*(seated)/i, 'ohtriseat'], [/triceps extension|tricep extension|triceps press|triceps concentration|overhead extension/i, 'ohtri'],
    [/pull ups|\bchin/i, 'pullup'], [/body row/i, 'invrow'], [/pull down/i, 'pulldown'], [/seated cable row|upright band rows/i, 'seatrow'],
    [/t-bar|bent over barbell|reverse grips bent/i, 'bentrow'], [/rear deltoid row dumbbell/i, 'dbrow'], [/rear deltoid row|smith machine rear/i, 'bentrow'],
    [/rear lateral|rear deltoid raise|bent-over lateral|back fly/i, 'reardelt'],
    [/upright/i, 'uprow'], [/shrug/i, 'shrug'], [/lateral (dumbbell|raise)|iron cross/i, 'latraise'], [/front .*raise|front raise/i, 'frontraise'],
    [/internal cable rotation/i, 'introt'], [/cuban|military|shoulder press/i, 'ohpq'],
    [/crossover|cable fly/i, 'cross'], [/fly/i, 'fly'], [/pullover/i, 'pullover'],
    [/push ?up/i, 'pushupq'], [/floor press/i, 'floorpress'], [/bench press: (barbell|dumbbell|smith|machine|bands).*\((incline)/i, 'incline'],
    [/incline dumbbell press/i, 'incline'], [/decline.*(press|bench)|bench press.*decline|decline chest/i, 'decline'], [/bench press|neck press|chest press/i, 'bench'],
    [/overhead curl|high cable curl/i, 'ohcurl'], [/preacher|spider|machine/i, 'preacherq'], [/incline.*curl|curl.*incline|flexor/i, 'inclcurl'],
    [/concentration/i, 'conc'], [/lying.*curl/i, 'curllie'], [/curl.*(seated|stability|v-sit)|(seated|stability).*curl/i, 'curlseat'], [/curl/i, 'curl'],
    [/rollout/i, 'rollout'], [/seated ab crunch with cable/i, 'cabcrunch'], [/air bike|cross body crunch|oblique/i, 'bicycle'],
    [/leg raises/i, 'flutter'], [/flutter/i, 'flutter'], [/hip raise|bridging/i, 'bridge'], [/ball pull in/i, 'ballin'],
    [/crunch/i, 'crunch'], [/side bend/i, 'sidebend'], [/plank|draw in/i, 'plank']
  ];
  function patFor(g) {
    const n = g.en || g.n || '';
    let k = null;
    for (const [re, p] of RULES) if (re.test(n)) { k = p; break; }
    if (k === 'skullq') k = /triceps|tate|jm press|skull/i.test(n) ? 'skull' : (/curl/i.test(n) ? 'curllie' : 'bench');
    if (k === 'ohpq') k = /seated|incline/i.test(n) ? 'ohpseat' : 'ohp';
    if (k === 'pushupq') k = /feet elevated/i.test(n) ? 'pushupel' : 'pushup';
    if (k === 'preacherq') k = /curl/i.test(n) ? 'preacher' : (/triceps/i.test(n) ? 'tridipm' : 'bench');
    if (!k) {
      const p = (g.p || [])[0] || '';
      k = { deltoid: 'ohp', trapezius: 'shrug', 'pectoralis major': 'bench', 'latissimus dorsi': 'pulldown', 'erector spinae': 'dead', 'glutaeus maximus': 'bridge', 'ischiocrural muscles': 'rdl', quadriceps: 'squat', 'triceps brachii': 'pushdown', 'biceps brachii': 'curl', 'gastrocnemius': 'calf', abdominals: 'crunch', obliques: 'sidebend' }[p] || 'squatdb';
    }
    return k;
  }
  function kitFor(g, pat) {
    const q = (g.q || []).join(' ').toLowerCase(), n = (g.en || '').toLowerCase();
    if (pat.cab || pat.cabF) return q.includes('cable') || pat.kit === 'lat' ? (pat.kit === 'lat' ? 'lat' : 'cable') : 'cable';
    if (q.includes('cable')) return 'cable';
    if (q.includes('band')) return 'band';
    if (q.includes('medicine')) return 'ball';
    if (q.includes('plate')) return 'plate';
    if (/barbell|smith|t-bar|ez bar/.test(q + ' ' + n)) return 'bb';
    if (/dumbbell/.test(q)) return /one arm|single|alternating|concentration/.test(n) ? 'db1' : 'db';
    if (/body|bar|towel|bosu|ball|bench|parallel/.test(q) && !pat.kit) return 'none';
    if (/machine/.test(q)) return 'none';
    return pat.kit || 'none';
  }

  /* ---------- menggambar ---------- */
  const lerp = (a, b, u) => a + (b - a) * u;
  function blend(A, B, u) {
    const o = {};
    new Set(Object.keys(A).concat(Object.keys(B))).forEach((k) => {
      const a = A[k] === undefined ? B[k] : A[k], b = B[k] === undefined ? A[k] : B[k];
      if (typeof a === 'number' && typeof b === 'number') o[k] = lerp(a, b, u);
      else if (Array.isArray(a) && Array.isArray(b)) o[k] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
      else o[k] = u < 0.5 ? a : (b === undefined ? a : b);
    });
    return o;
  }
  function solve(P, anchor) {
    const J = P.view === 'front' ? front(P) : side(P);
    if (anchor === 'toes' && J.G1) { const dy = FL - 1.6 - Math.max(J.G1[2][1], J.G1[1][1]); shift(J, 0, dy); }
    return J;
  }
  function shapes(J, pat, kit) {
    const S = [];
    const ln = (a, b, c) => S.push({ t: 'l', a, b, c });
    if (J.view === 'front') {
      ln(J.GL[0], J.hipL, 'far'); ln(J.GL[1], J.GL[0], 'far'); ln(J.GL[1], J.GL[2], 'far');
      ln(J.GR[0], J.hipR, 'leg'); ln(J.GR[1], J.GR[0], 'leg'); ln(J.GR[1], J.GR[2], 'leg');
      ln(J.hipL, J.hipR, 'body'); ln(J.c, J.nb, 'body'); ln(J.shL, J.shR, 'body'); ln(J.nb, J.nk, 'body');
      S.push({ t: 'c', a: J.hd, r: L.HR, c: 'head' });
      ln(J.shR, J.AR[0], 'arm'); ln(J.AR[0], J.AR[1], 'arm'); ln(J.shL, J.AL[0], 'arm'); ln(J.AL[0], J.AL[1], 'arm');
      const hs = [J.AR[1], J.AL[1]];
      if (pat.cabF) pat.cabF.forEach((p, i) => S.push({ t: 'l', a: p, b: hs[i], c: 'cab' }));
      hs.forEach((h) => kitAt(S, h, kit === 'db1' ? 'db' : kit, pat));
      return S;
    }
    if (J.G2) { ln(J.hip, J.G2[0], 'far'); ln(J.G2[0], J.G2[1], 'far'); ln(J.G2[1], J.G2[2], 'far'); }
    if (J.A2) { ln(J.sh, J.A2[0], 'far'); ln(J.A2[0], J.A2[1], 'far'); }
    ln(J.hip, J.sh, 'body'); ln(J.sh, J.nk, 'body');
    S.push({ t: 'c', a: J.hd, r: L.HR, c: 'head' });
    if (J.G1) { ln(J.hip, J.G1[0], 'leg'); ln(J.G1[0], J.G1[1], 'leg'); ln(J.G1[1], J.G1[2], 'leg'); }
    if (J.A1) { ln(J.sh, J.A1[0], 'arm'); ln(J.A1[0], J.A1[1], 'arm'); }
    if (J.G1 && pat.foot) footAt(S, J, pat);
    if (J.A1) {
      if (pat.cab) S.push({ t: 'l', a: pat.cab, b: J.A1[1], c: 'cab' });
      else if (kit === 'cable') S.push({ t: 'l', a: [J.A1[1][0] + 34, FL - 4], b: J.A1[1], c: 'cab' });
      if (kit === 'band') S.push({ t: 'l', a: J.G1 ? J.G1[1] : [J.A1[1][0], FL], b: J.A1[1], c: 'band' });
      kitAt(S, J.A1[1], kit, pat);
    }
    return S;
  }
  function kitAt(S, h, kit, pat) {
    if (kit === 'bb') S.push({ t: 'c', a: h, r: 8, c: 'plate' });
    else if (kit === 'db' || kit === 'db1') S.push({ t: 'c', a: h, r: 3.8, c: 'kit' });
    else if (kit === 'plate') S.push({ t: 'c', a: h, r: 6, c: 'plate' });
    else if (kit === 'ball' || kit === 'wheel') S.push({ t: 'c', a: kit === 'wheel' ? [h[0], FL - 6] : h, r: 6, c: 'plate' });
    else if (kit === 'lat') S.push({ t: 'l', a: [h[0] - 5, h[1]], b: [h[0] + 5, h[1]], c: 'kit' });
  }
  function footAt(S, J, pat) {
    const an = J.G1[1];
    if (pat.foot === 'pad' || pat.foot === 'cuff') S.push({ t: 'c', a: an, r: 3.5, c: 'kit' });
    if (pat.foot === 'cuff' && pat.cab) S.push({ t: 'l', a: pat.cab, b: an, c: 'cab' });
    if (pat.foot === 'ball') S.push({ t: 'c', a: [an[0], an[1] + 8], r: 9, c: 'prop' });
    if (pat.foot === 'sled') {
      const d = ang(J.hip, an) + 90, p = v(d, 11);
      S.push({ t: 'l', a: [an[0] + p[0], an[1] + p[1]], b: [an[0] - p[0], an[1] - p[1]], c: 'plate', w: 4 });
    }
  }

  const cache = new Map();
  function model(g) {
    if (cache.has(g.id)) return cache.get(g.id);
    const key = patFor(g), pat = PAT[key], kit = kitFor(g, pat);
    const A = pat.A, B = Object.assign({}, A, pat.B);
    const anc = pat.anchor === 'toes' ? 'toes' : null;
    const SA = shapes(solve(A, anc), pat, kit), SB = shapes(solve(B, anc), pat, kit);
    // bagian yang bergerak diberi warna aksen
    const mv = SA.map((s, i) => {
      const b = SB[i];
      if (!b) return false;
      const d = s.t === 'l' ? Math.max(dist(s.a, b.a), dist(s.b, b.b)) : dist(s.a, b.a);
      return d > 4 && s.c !== 'body' && s.c !== 'head';
    });
    const m = { key, pat, kit, A, B, anc, mv };
    cache.set(g.id, m);
    return m;
  }
  const r1 = (n) => Math.round(n * 10) / 10;
  function el(s, mv) {
    const cls = 'stk-' + s.c + (mv ? ' stk-mv' : '');
    if (s.t === 'c') return `<circle class="${cls}" cx="${r1(s.a[0])}" cy="${r1(s.a[1])}" r="${s.r}"/>`;
    return `<line class="${cls}" x1="${r1(s.a[0])}" y1="${r1(s.a[1])}" x2="${r1(s.b[0])}" y2="${r1(s.b[1])}"${s.w ? ` stroke-width="${s.w}"` : ''}/>`;
  }
  function propEl(p) {
    if (p.k === 'r') return `<rect class="stk-prop" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="2"/>`;
    return `<polyline class="stk-prop" points="${p.p.map((q) => q.join(',')).join(' ')}"${p.w ? ` stroke-width="${p.w}"` : ''}/>`;
  }
  function frameShapes(m, u) {
    return shapes(solve(blend(m.A, m.B, u), m.anc), m.pat, m.kit);
  }

  /** SVG stickman untuk gerakan g. Pose A tipis (bayangan), pose B tebal; saat animasi jalan, bayangan disembunyikan. */
  K.stick = function (g, label) {
    const m = model(g);
    const props = (m.pat.props || []).concat(m.pat.props2 || []);
    const SA = frameShapes(m, 0), SB = frameShapes(m, 1);
    return `<svg class="stk" viewBox="0 0 120 116" data-stk="${g.id}" role="img"${label ? ` aria-label="${label.replace(/"/g, '&quot;')}"` : ' aria-hidden="true"'}>`
      + `<line class="stk-floor" x1="4" y1="${FL}" x2="116" y2="${FL}"/>${props.map(propEl).join('')}`
      + `<g class="stk-ghost">${SA.map((s) => el(s, false)).join('')}</g>`
      + `<g class="stk-fig">${SB.map((s, i) => el(s, m.mv[i])).join('')}</g></svg>`;
  };
  K.stickModel = model;
  K.stickPat = patFor;

  /* ---------- animasi ---------- */
  const PER = 2600;
  const live = new Set();
  let raf = 0, io = null, last = 0;
  const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick(now) {
    raf = 0;
    if (now - last >= 33) {
      last = now;
      const u = 0.5 - 0.5 * Math.cos((now % PER) / PER * Math.PI * 2);
      live.forEach((svg) => {
        if (!svg.isConnected) { live.delete(svg); return; }
        const m = cache.get(svg.getAttribute('data-stk'));
        const fig = svg.querySelector('.stk-fig');
        if (!m || !fig) return;
        const S = frameShapes(m, u), kids = fig.children;
        for (let i = 0; i < S.length && i < kids.length; i++) {
          const s = S[i], e = kids[i];
          if (s.t === 'c') { e.setAttribute('cx', r1(s.a[0])); e.setAttribute('cy', r1(s.a[1])); }
          else { e.setAttribute('x1', r1(s.a[0])); e.setAttribute('y1', r1(s.a[1])); e.setAttribute('x2', r1(s.b[0])); e.setAttribute('y2', r1(s.b[1])); }
        }
      });
    }
    if (live.size) raf = requestAnimationFrame(tick);
  }
  function watch(svg) {
    if (svg.__stk) return;
    svg.__stk = 1;
    if (reduce() || !window.requestAnimationFrame) return;
    if (!io && window.IntersectionObserver) {
      io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { live.add(e.target); e.target.classList.add('is-live'); }
        else { live.delete(e.target); }
        if (live.size && !raf) raf = requestAnimationFrame(tick);
      }), { rootMargin: '40px' });
    }
    if (io) io.observe(svg);
    else { live.add(svg); svg.classList.add('is-live'); if (!raf) raf = requestAnimationFrame(tick); }
  }
  function scan(root) { (root || document).querySelectorAll && (root || document).querySelectorAll('svg[data-stk]').forEach(watch); }
  if (typeof MutationObserver !== 'undefined' && document.body) {
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) { if (n.matches && n.matches('svg[data-stk]')) watch(n); else scan(n); } })))
      .observe(document.body, { childList: true, subtree: true });
  }
  K.stickScan = scan;
})();
