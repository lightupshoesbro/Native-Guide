/* Spiders: one body plan (head-shield, belly, eight jointed legs, palps, fangs), tuned per species. */
(function () {
  const S = window.Species3D, K = S.K, { V, C, lerp, smooth, mix, TAU, curve, paint, mesh, skin, limb, ball, at, join, puck, pebbles, tex, pic, fuzz, actor, eye, glintM } = K;

  function spider(o) {
    const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
    const ink = o.ink || '#1c0f10', H = o.h || 0.62, bm = paint({ spec: o.spec || 0.12, gloss: o.gloss || 18, rimK: 0.3, rim: o.rim || '#fff4d8' });
    // head-shield
    const [cw, ch, cl] = o.ceph, cc = o.cephCol;
    const cw2 = curve(o.cephShape || [[0, 0.3], [0.15, 0.82], [0.42, 1], [0.68, 0.8], [0.88, 0.62], [1, 0.4]]);
    const cepF = (u, v) => { const a = u * TAU, w = cw2(v) * cw, s = Math.sin(a), d = 0.86 + 0.14 * Math.sin(Math.PI * v); return V(Math.cos(a) * w, (s > 0 ? s * ch * d * Math.min(1, cw2(v) * 1.15) : s * ch * 0.55 * cw2(v)), lerp(-0.12, cl, v)); };
    body.add(mesh(skin(cepF, 32, 26, cc.isColor ? cc : (u, v) => cc(Math.cos(u * TAU), v, Math.sin(u * TAU))), bm, ink, 0.014));
    // belly
    const [aw, ah, al] = o.abd, ay = o.abdY || 0.1, as = curve(o.abdShape || [[0, 0.12], [0.1, 0.55], [0.35, 0.95], [0.55, 1], [0.8, 0.76], [0.94, 0.4], [1, 0.05]]);
    const belly = new THREE.Group(); belly.position.set(0, ay, -0.08); body.add(belly);
    const abF = (u, v) => { const a = -Math.PI / 2 + u * TAU, w = as(v); return V(Math.cos(a) * w * aw, Math.sin(a) * w * ah + (o.abdRise || 0) * Math.sin(v * 2.4), -0.05 - v * al); };
    const am = paint({ map: pic(o.belly), spec: o.aSpec === undefined ? o.spec || 0.12 : o.aSpec, gloss: o.gloss || 18, rimK: 0.3 });
    const flipV = skin(abF, 44, 36, C('#fff')); { const u = flipV.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); }
    belly.add(mesh(flipV, am, ink, 0.015));
    belly.add(mesh(join([1, -1].flatMap(s => [limb([V(s * 0.05, -0.05, -al * 0.93), V(s * 0.07, -0.08, -al - 0.1)], [0.05, 0.022], C(o.spin || o.legCol(0.1, 0)), { nu: 7, nv: 6 })])), bm, ink, 0.01));
    if (o.hair) {
      const [n, len, col] = o.hair, hm = paint({ rimK: 0.2 });
      belly.add(mesh(fuzz(abF, n, len, len * 0.14, col, { v: [0.08, 0.96], mid: V(0, 0, -al / 2) }), hm, null));
      body.add(mesh(fuzz(cepF, n * 0.5, len * 0.6, len * 0.12, o.hairC || col, { u: [0, 0.5], v: [0.06, 0.9], mid: V(0, 0, 0.3) }), hm, null));
    }
    // eyes: [x, height, forward, size] on one side
    const E = eye(1, 14), eg = [], gg = [];
    for (const [x, y, z, r] of o.eyes) for (const s of [1, -1]) { eg.push(at(ball(r, C(o.eyeCol || '#120c12'), 1, 1, 1, r > 0.08 ? 20 : 9), s * x, y, z)); gg.push(at(ball(r * 0.27, C('#fff'), 1, 1, 1, 7), s * x + r * 0.35, y + r * 0.45, z + r * 0.78)); }
    body.add(mesh(join(eg), E.m, ink, 0.008), mesh(join(gg), glintM(), null));
    // jaws with fangs, and palps
    const jaws = new THREE.Group(); jaws.position.set(0, o.jaw[1], o.jaw[2]); body.add(jaws); const jr = o.jaw[0], jl = o.jaw[3];
    jaws.add(mesh(join([1, -1].flatMap(s => [limb([V(s * jr * 1.05, 0.05, 0), V(s * jr * 1.15, -jl * 0.4, 0.06), V(s * jr * 0.95, -jl, 0.02)], [jr * 0.95, jr * 1.1, jr * 0.6], C(o.jaw[4]), { cap: 0.15, nv: 14 }), limb([V(s * jr * 0.95, -jl * 0.95, 0.05), V(s * jr * 0.7, -jl * 1.2, 0.03), V(s * jr * 0.3, -jl * 1.3, -0.04)], [jr * 0.34, jr * 0.22, 0.008], C('#2a1012'), { nu: 6, nv: 8 })])), paint({ spec: 0.6, gloss: 30, sheen: o.jaw[5] || '#000', sheenK: o.jaw[5] ? 0.5 : 0 }), ink, 0.01));
    const palps = [];
    for (const s of [1, -1]) { const g = new THREE.Group(); g.position.set(s * cw * 0.42, -0.02, cl * 0.8); const p = o.palp || 0.075; g.add(mesh(limb([V(0, 0, 0), V(s * 0.14, 0.1, 0.24), V(s * 0.12, -0.08, 0.42), V(s * 0.07, -0.26, 0.48)], [p * 0.9, p, p * 0.95, p * 0.6], (u, v) => C(o.palpCol ? o.palpCol(v) : o.legCol(v, 0)), { nv: 20, nu: 8 }), bm, ink, 0.01)); body.add(g); palps.push(g); }
    // legs: thigh, knee, shin and foot, each with its own colours along v
    const legs = [], R = o.legR || 0.09;
    o.legs.forEach(([ang, reach, knee, lift], i) => { for (const s of [1, -1]) {
      const g = new THREE.Group(), a = ang * Math.PI / 180, d = V(s * Math.sin(a), 0, Math.cos(a)), r0 = V(s * cw * 0.62 * Math.min(1, Math.abs(Math.sin(a)) + 0.25), -0.02, lerp(cl * 0.66, 0.02, i / 3)); g.position.copy(r0);
      const P = (k, y) => d.clone().multiplyScalar(reach * k).setY(y), floor = -H - r0.y + 0.035;
      const pts = [V(0, 0, 0), P(0.2, knee * 0.62), P(0.42, knee), P(0.55, knee * 0.93), P(0.78, lerp(knee, floor, 0.52)), P(0.94, floor + 0.05), P(1.04, floor)], rr = [0.85, 1.1, 0.95, 0.9, 0.68, 0.5, 0.36].map(k => k * R * (i === 0 ? o.front || 1 : 1));
      const F = (u, v) => C(o.legCol(v, i, u));
      const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), rc = curve(rr.map((x, j) => [j / 6, x]));
      const parts = [limb(pts, rr, F, { nv: 44, nu: 9, cap: 0.03 })];
      const tip = pts[6]; for (const c of [1, -1]) parts.push(limb([tip, tip.clone().addScaledVector(d, 0.05).add(V(c * 0.02, 0.02, 0)), tip.clone().addScaledVector(d, 0.09).add(V(c * 0.03, -0.025, 0))], [0.02, 0.015, 0.004], C('#1a1012'), { nu: 5, nv: 5 }));
      if (o.spines) for (let k = 0; k < o.spines; k++) { const v = 0.35 + 0.55 * k / o.spines, p = cv.getPointAt(v), sg = k % 2 ? 1 : -1, sd = V(-d.z, 0, d.x).multiplyScalar(sg); parts.push(limb([p, p.clone().addScaledVector(sd, 0.12).add(V(0, 0.07, 0)).addScaledVector(d, 0.05)], [0.014, 0.003], F(0, v).multiplyScalar(0.55), { nu: 4, nv: 4 })); }
      g.add(mesh(join(parts), bm, ink, 0.011));
      if (o.legHair) { const [n, len, col] = o.legHair, fr = V(-d.z, 0, d.x); g.add(mesh(fuzz((u, v) => { const p = cv.getPointAt(Math.min(1, Math.max(0, v))), w = rc(v), q = u * TAU; return p.addScaledVector(fr, Math.cos(q) * w).add(V(0, Math.sin(q) * w, 0)); }, n, len, len * 0.16, (u, v) => C(col ? col(v, i) : o.legCol(v, i)), { v: [0.05, 0.95], mid: V(0, -9, 0), sweep: d.clone().multiplyScalar(0.7), seed: 5 + i }), paint({ rimK: 0.2 }), null)); }
      g.userData = { s, i, d }; body.add(g); legs.push(g);
    } });
    body.position.y = H;
    const base = puck(o.puck || 2.5, o.top || '#b58a5c', o.top2 || '#99714a', o.side || '#b8332e', o.seed || 6);
    base.add(pebbles([[1.75, 1.1, 0.13], [-1.9, 0.6, 0.1], [-1.2, -1.75, 0.14], [1.5, -1.4, 0.09], [0.4, 2.1, 0.08]], o.peb || ['#a08d78', '#cbb99b'])); if (o.prop) o.prop(base); G.add(base);
    const A = actor(3.2), store = {};
    // a silk line from the front feet straight up
    const thread = () => { const m = mesh(join([1, -1].map(s => limb([V(s * 0.75, 0.3, 1.9), V(s * 0.4, 0.4, 5)], [0.012, 0.012], C('#ffffff'), { nu: 5, nv: 3 }))), paint({ glow: 0.5 }), null); m.castShadow = false; body.add(m); return m; };
    return {
      group: G, base, get acting() { return A.on; }, act(d) { A.start(d); },
      update(t) {
        const { k, e } = A.at(t); body.position.set(0, H + Math.sin(t * 1.8) * 0.012, 0); body.rotation.set(0, 0, 0); jaws.rotation.x = 0; if (store.silk) store.silk.visible = false; belly.rotation.set(Math.sin(t * 1.3) * 0.02, 0, 0);
        palps.forEach((g, i) => g.rotation.set(Math.sin(t * 2.6 + i * 2) * 0.08 + Math.sin(e * 16 + i * 3) * 0.2 * k, 0, 0));
        legs.forEach(g => { const { s, i } = g.userData; g.rotation.set(0, 0, 0); if (i === 0) g.rotation.y = s * Math.sin(t * 1.1 + s) * 0.02; });
        const lift = (g, up, out = 0) => { const { s, d } = g.userData; g.rotation.set(-up * d.z, -s * out, up * d.x, 'YXZ'); };
        if (k) o.act({ k, e, body, belly, jaws, palps, legs, lift, H, store, thread });
      },
    };
  }

  const def = (id, o) => S.reg(id, () => spider(o));
  // small helpers for actions
  const front = (z, up, wave) => { for (const g of z.legs) if (g.userData.i === 0) z.lift(g, (up + Math.sin(z.e * 7 + g.userData.s) * wave) * z.k, 0.1 * z.k); };
  const each = (z, i, f) => z.legs.filter(g => g.userData.i === i).forEach(f);

  // Bold jumping spider: front legs up and waving, as in its courtship and threat display
  def(53809, { h: 0.56, ceph: [0.62, 0.52, 1.12], cephShape: [[0, 0.45], [0.15, 0.85], [0.45, 1], [0.75, 0.97], [0.93, 0.86], [1, 0.55]], cephCol: (x, v, y) => v < 0.24 && y > 0.1 ? C('#f4f1ea') : C('#1d1a1e'), abd: [0.62, 0.52, 1.25], abdY: 0.05, spec: 0.25, legR: 0.135, front: 1.25, palp: 0.1,
    legs: [[38, 1.42, 0.42], [72, 1.32, 0.42], [108, 1.3, 0.42], [148, 1.5, 0.4]], legCol: (v, i) => (v > 0.4 && v < 0.5) || (v > 0.66 && v < 0.74) || (v > 0.86 && v < 0.92) ? '#e9e6df' : '#1d1a1e', palpCol: v => v > 0.35 ? '#efece4' : '#1d1a1e',
    eyes: [[0.17, 0.13, 1.03, 0.185], [0.42, 0.18, 0.92, 0.105], [0.44, 0.38, 0.62, 0.04], [0.42, 0.42, 0.34, 0.08]], jaw: [0.14, -0.14, 0.98, 0.36, '#1aa86c', '#8df0c8'],
    hair: [200, 0.1, (u, v) => C('#2c282e')], legHair: [90, 0.1], side: '#2f9e74', top: '#cfa870', top2: '#b98f58',
    belly: P => { P.fill('#1b181c').speck(['#37323a'], 60, 0.012).line('#ece8df', 0.05, [[0.98, 0.1], [0.75, 0.06], [0.5, 0.05]]).poly('#ff8a3c', [[0.5, 0.46], [0.58, 0.58], [0.5, 0.64]]).dot('#ff9a52', 0.63, 0.72, 0.03, 0.022).dot('#ff9a52', 0.6, 0.84, 0.022, 0.018).line('#d8d3ca', 0.02, [[0.78, 0.36], [0.72, 0.5]]); },
    act: z => { z.body.rotation.x = -0.2 * z.k; z.body.position.y += 0.1 * z.k; front(z, 0.95, 0.28); z.body.position.x = Math.sin(z.e * 5) * 0.08 * z.k; } });
  // Western black widow: glossy, with the red hourglass underneath
  def(47382, { h: 0.86, ceph: [0.36, 0.24, 0.74], cephCol: C('#17131a'), abd: [0.86, 0.86, 1.5], abdY: 0.2, abdRise: 0.05, abdShape: [[0, 0.1], [0.08, 0.5], [0.28, 0.93], [0.48, 1], [0.72, 0.84], [0.9, 0.5], [1, 0.05]], spec: 0.85, gloss: 46, legR: 0.062, front: 1.1,
    legs: [[28, 2.2, 0.72], [68, 1.55, 0.62], [116, 1.2, 0.5], [156, 2.05, 0.7]], legCol: () => '#17131a', eyes: [[0.07, 0.17, 0.7, 0.032], [0.19, 0.17, 0.66, 0.032], [0.08, 0.23, 0.6, 0.032], [0.2, 0.22, 0.58, 0.03]], jaw: [0.055, -0.06, 0.68, 0.2, '#1c161d'], palp: 0.045,
    side: '#d3222a', top: '#8b7a68', top2: '#73634f', seed: 9,
    belly: P => { P.fill('#141017').poly('#e8202a', [[0.925, 0.42], [1, 0.4], [1, 0.56], [0.978, 0.56]]).poly('#e8202a', [[0.978, 0.54], [1, 0.54], [1, 0.72], [0.93, 0.7]]).dot('#d0222a', 0.5, 0.9, 0.022, 0.03); },
    // it hangs belly-up from its silk, as it does in its web, so the hourglass shows
    act: z => { z.body.rotation.x = -1.5 * z.k; z.body.position.y += 1.0 * z.k; z.body.position.z = -0.5 * z.k; if (!z.silk) { const m = z.silk = z.store.silk ||= z.thread(); m.visible = true; } each(z, 0, g => z.lift(g, Math.sin(z.e * 4 + g.userData.s) * 0.12 * z.k)); each(z, 1, g => z.lift(g, Math.sin(z.e * 4 + 2 + g.userData.s) * 0.1 * z.k)); z.body.rotation.z = Math.sin(z.e * 2.4) * 0.14 * z.k; } });
  // Yellow garden spider: shakes its body when threatened
  def(67707, { h: 0.9, ceph: [0.4, 0.2, 0.84], cephCol: (x, v) => mix(C('#e9e6e0'), C('#a9a49c'), smooth(0.7, 1, v)), abd: [0.68, 0.56, 1.75], abdY: 0.1, abdShape: [[0, 0.3], [0.06, 0.62], [0.12, 0.7], [0.35, 0.95], [0.55, 1], [0.8, 0.78], [0.94, 0.4], [1, 0.08]], spec: 0.2, legR: 0.075, puck: 2.7,
    legs: [[24, 2.35, 0.7], [44, 2.3, 0.66], [112, 1.35, 0.42], [150, 2.25, 0.66]], legCol: (v, i) => i > 3 || v < (i < 2 ? 0.3 : 0.4) ? (i < 2 ? '#c4561f' : '#d9671f') : (v > 0.56 && v < 0.61) || (v > 0.76 && v < 0.8) ? '#e8a23a' : '#17120f', palpCol: v => Math.sin(v * 16) > 0 ? '#f0c04a' : '#3a2a1a',
    eyes: [[0.06, 0.13, 0.84, 0.034], [0.17, 0.1, 0.78, 0.03], [0.07, 0.2, 0.74, 0.034], [0.19, 0.13, 0.72, 0.028]], jaw: [0.065, -0.05, 0.76, 0.2, '#d9b45a'], hair: null, spin: '#5a2a14', side: '#f0c419', top: '#7f9a4c', top2: '#6a843d', seed: 13,
    belly: P => { P.fill('#ffd21f').poly('#15100d', [[0.5, 0.0], [0.56, 0.02], [0.55, 0.3], [0.59, 0.42], [0.55, 0.52], [0.6, 0.66], [0.55, 0.76], [0.58, 0.9], [0.5, 1]]).poly('#15100d', [[0.5, 0.1], [0.72, 0.13], [0.74, 0.17], [0.5, 0.16]]).poly('#15100d', [[0.56, 0.32], [0.72, 0.28], [0.74, 0.34], [0.58, 0.42]]).poly('#15100d', [[0.56, 0.52], [0.73, 0.46], [0.74, 0.53], [0.57, 0.6]]).poly('#15100d', [[0.57, 0.7], [0.72, 0.66], [0.72, 0.72], [0.56, 0.78]]).dot('#ffd21f', 0.525, 0.36, 0.012, 0.02).dot('#ffd21f', 0.53, 0.58, 0.014, 0.022).dot('#ffd21f', 0.525, 0.8, 0.012, 0.016).poly('#15100d', [[0.76, 0], [1, 0], [1, 1], [0.78, 1], [0.8, 0.5]]).line('#ffd21f', 0.035, [[0.9, 0.25], [0.9, 0.85]]).poly('#f7f4ea', [[0.5, 0], [0.76, 0], [0.76, 0.06], [0.5, 0.05]]); },
    act: z => { const w = Math.sin(z.e * 15) * z.k; z.body.position.y += w * 0.17 + 0.1 * z.k; z.body.rotation.x = w * 0.07; z.legs.forEach(g => z.lift(g, -w * 0.09 - 0.05 * z.k)); } });
  // Western spotted orbweaver
  def(123713, { h: 0.8, ceph: [0.42, 0.26, 0.82], cephCol: (x, v) => Math.abs(x) < 0.25 || Math.abs(x) > 0.92 ? C('#4a2c22') : C('#d9c39c'), abd: [0.86, 0.74, 1.6], abdY: 0.16, abdShape: [[0, 0.16], [0.08, 0.6], [0.26, 0.96], [0.45, 1], [0.72, 0.78], [0.92, 0.38], [1, 0.05]], spec: 0.14, legR: 0.082, puck: 2.6,
    legs: [[30, 2.0, 0.62], [58, 1.85, 0.58], [112, 1.25, 0.42], [150, 1.85, 0.6]], legCol: v => v < 0.33 ? '#8e2a26' : (v > 0.42 && v < 0.5) || (v > 0.6 && v < 0.68) || (v > 0.8 && v < 0.86) ? '#e7d2ae' : '#3d211c', spines: 8,
    eyes: [[0.07, 0.17, 0.82, 0.038], [0.24, 0.12, 0.72, 0.032], [0.08, 0.25, 0.72, 0.036], [0.26, 0.17, 0.66, 0.028]], jaw: [0.075, -0.05, 0.74, 0.24, '#5a2f22'], hair: [150, 0.09, (u, v) => C('#d8c9a4')], side: '#a8342e', top: '#8d9a58', top2: '#77854a', seed: 17,
    belly: P => { P.fill('#2b2119').speck(['#f0dc9a', '#d8bd72', '#fff2c4'], 210, 0.012, 0.04, 0.95).poly('#1c1511', [[0.5, 0.02], [0.6, 0.12], [0.58, 0.3], [0.64, 0.42], [0.57, 0.54], [0.61, 0.66], [0.55, 0.78], [0.5, 0.95]]).poly('#ffeaa8', [[0.5, 0.05], [0.54, 0.14], [0.52, 0.24], [0.56, 0.36], [0.515, 0.46], [0.54, 0.58], [0.51, 0.68], [0.53, 0.78], [0.5, 0.9]]).line('#ffe9a6', 0.02, [[0.64, 0.1], [0.62, 0.3], [0.69, 0.44], [0.61, 0.56], [0.65, 0.68], [0.58, 0.82]]).poly('#1a1310', [[0.86, 0.2], [1, 0.2], [1, 0.85], [0.88, 0.8]]).line('#f3e3a0', 0.04, [[0.9, 0.36], [0.9, 0.62]]); },
    act: z => { z.body.position.y += 0.18 * z.k; z.body.rotation.x = 0.12 * z.k; front(z, 0.55, 0.2); each(z, 1, g => z.lift(g, (0.2 + Math.sin(z.e * 7 + 1.6 + g.userData.s) * 0.2) * z.k)); } });
  // Steindachner's ebony tarantula: rears up and shows its fangs
  def(339382, { h: 0.68, ceph: [0.74, 0.34, 1.2], cephCol: (x, v) => mix(C('#2f2a2c'), C('#4b4240'), smooth(0.3, 1, Math.abs(x))), abd: [0.78, 0.66, 1.55], abdY: 0.14, spec: 0.001, legR: 0.165, front: 1.08, palp: 0.13, puck: 2.8,
    legs: [[24, 2.15, 0.62], [58, 1.95, 0.58], [112, 1.85, 0.56], [150, 2.25, 0.62]], legCol: v => v > 0.4 && v < 0.44 ? '#5a504e' : '#2b2628', eyes: [[0.05, 0.36, 1.05, 0.04], [0.13, 0.35, 1.02, 0.032], [0.05, 0.39, 0.96, 0.026], [0.13, 0.38, 0.95, 0.026]], jaw: [0.17, 0.0, 1.1, 0.42, '#2c2728'],
    hair: [520, 0.19, (u, v) => mix(C('#3b3234'), C('#6a4a3c'), smooth(0.4, 0.9, v))], hairC: C('#4a4243'), legHair: [260, 0.12, v => v > 0.8 ? '#3d3638' : '#332d2f'], side: '#5a4a5e', top: '#c79a63', top2: '#ab8050', seed: 21,
    belly: P => P.grad('#2c2628', '#33292a', 0, 1).speck(['#231e20', '#4a3a36'], 80, 0.014),
    act: z => { z.body.rotation.x = -0.58 * z.k; z.body.position.y += 0.4 * z.k; z.body.position.z = -0.25 * z.k; z.jaws.rotation.x = -0.5 * z.k; front(z, 0.55, 0.05); each(z, 1, g => z.lift(g, (0.4 + Math.sin(z.e * 5) * 0.04) * z.k)); each(z, 3, g => z.lift(g, 0.42 * z.k)); each(z, 2, g => z.lift(g, 0.08 * z.k)); z.palps.forEach(g => { g.rotation.x = -0.7 * z.k; }); } });
  // Triangulate combfoot: throws silk with its hind legs
  def(81579, { h: 0.8, ceph: [0.4, 0.26, 0.78], cephCol: C('#5a2a1c'), abd: [0.82, 0.78, 1.45], abdY: 0.18, abdShape: [[0, 0.1], [0.08, 0.55], [0.3, 0.96], [0.5, 1], [0.75, 0.8], [0.92, 0.42], [1, 0.05]], spec: 0.5, gloss: 34, legR: 0.062,
    legs: [[28, 2.05, 0.66], [64, 1.6, 0.58], [114, 1.3, 0.48], [152, 1.9, 0.64]], legCol: v => (v > 0.4 && v < 0.44) || (v > 0.66 && v < 0.7) ? '#a8663a' : '#6b3320', eyes: [[0.06, 0.18, 0.76, 0.034], [0.19, 0.17, 0.7, 0.032], [0.07, 0.25, 0.66, 0.034], [0.2, 0.23, 0.62, 0.03]], jaw: [0.06, -0.05, 0.7, 0.2, '#6b3320'], palp: 0.048, side: '#c79a4a', top: '#a9a08c', top2: '#918973', peb: ['#8f887a', '#c9c2b0'], seed: 25,
    belly: P => { P.fill('#ecd9ae'); for (const [y, w] of [[0.1, 0.13], [0.27, 0.15], [0.44, 0.14], [0.6, 0.12], [0.75, 0.09]]) P.poly('#4a241c', [[0.55, y - 0.02], [0.56 + w * 0.4, y - 0.06], [0.56 + w, y + 0.01], [0.56 + w * 0.6, y + 0.09], [0.555, y + 0.1]]); P.poly('#4a241c', [[0.78, 0.06], [1, 0.0], [1, 1], [0.8, 0.95], [0.76, 0.8], [0.82, 0.66], [0.75, 0.52], [0.82, 0.38], [0.75, 0.24]]).poly('#ecd9ae', [[0.93, 0.3], [1, 0.26], [1, 0.62], [0.92, 0.55]]); },
    act: z => { z.body.rotation.x = 0.28 * z.k; z.body.position.y += 0.1 * z.k; each(z, 3, g => z.lift(g, (0.45 + Math.sin(z.e * 13 + g.userData.s * 1.5) * 0.35) * z.k)); each(z, 0, g => z.lift(g, -0.12 * z.k)); } });
  // Johnson's jumping spider: red back, green-blue jaws
  def(58421, { h: 0.56, ceph: [0.62, 0.52, 1.1], cephShape: [[0, 0.45], [0.15, 0.85], [0.45, 1], [0.75, 0.97], [0.93, 0.86], [1, 0.55]], cephCol: C('#1a1718'), abd: [0.66, 0.54, 1.3], abdY: 0.06, spec: 0.2, legR: 0.13, front: 1.22, palp: 0.09, legs: [[38, 1.42, 0.42], [72, 1.32, 0.42], [108, 1.3, 0.42], [148, 1.5, 0.4]], legCol: v => (v > 0.5 && v < 0.54) || (v > 0.74 && v < 0.78) ? '#8a7a6a' : '#1d191b', eyes: [[0.17, 0.13, 1.01, 0.185], [0.42, 0.18, 0.9, 0.105], [0.44, 0.38, 0.6, 0.04], [0.42, 0.42, 0.33, 0.08]], jaw: [0.14, -0.14, 0.96, 0.36, '#1f8f8a', '#7fe0e8'],
    hair: [280, 0.12, (u, v, p) => C(Math.sin(u * TAU - Math.PI / 2) > 0.1 && Math.abs(Math.cos(u * TAU - Math.PI / 2)) > 0.34 ? '#f0502c' : '#2a2224')], hairC: C('#2a2426'), legHair: [90, 0.12], side: '#e0381f', top: '#a9b868', top2: '#93a255', seed: 31, belly: P => P.fill('#e0361c').poly('#17131a', [[0.5, 0.05], [0.58, 0.12], [0.6, 0.5], [0.57, 0.95], [0.5, 1]]).poly('#17131a', [[0.8, 0], [1, 0], [1, 1], [0.8, 1]]).line('#f7c9a0', 0.02, [[0.79, 0.1], [0.79, 0.9]]),
    act: z => { z.body.rotation.x = -0.2 * z.k; z.body.position.y += 0.1 * z.k; front(z, 0.95, 0.28); z.body.position.x = Math.sin(z.e * 5) * 0.08 * z.k; } });
  // Buttonhook leafbeetle jumping spider: small, brassy, with a pale hem round its belly
  def(230433, { h: 0.5, ceph: [0.54, 0.4, 0.98], cephShape: [[0, 0.45], [0.15, 0.85], [0.45, 1], [0.75, 0.97], [0.93, 0.86], [1, 0.55]], cephCol: (x, v) => mix(C('#4a463a'), C('#6b6348'), v), abd: [0.52, 0.4, 1.25], abdY: 0.02, spec: 0.75, gloss: 24, legR: 0.095, front: 1.35, palp: 0.07, legs: [[36, 1.3, 0.36], [72, 1.2, 0.36], [108, 1.2, 0.36], [148, 1.35, 0.36]], legCol: v => (v > 0.42 && v < 0.5) || (v > 0.68 && v < 0.74) || v > 0.88 ? '#d9cfae' : '#2c2822', eyes: [[0.15, 0.1, 0.9, 0.165], [0.37, 0.15, 0.8, 0.09], [0.39, 0.3, 0.54, 0.035], [0.37, 0.32, 0.3, 0.07]], jaw: [0.11, -0.1, 0.86, 0.26, '#3a3226'], hair: [90, 0.07, (u, v) => C('#c9b878')], side: '#a58a3c', top: '#8a7a80', top2: '#746468', seed: 33,
    belly: P => P.fill('#4f4a38').speck(['#8a7f56', '#a8985c'], 90, 0.01).line('#f2ecd6', 0.045, [[0.52, 0.02], [0.7, 0.06], [0.76, 0.3], [0.76, 0.75]]).poly('#2c2822', [[0.82, 0], [1, 0], [1, 1], [0.82, 1]]), act: z => { z.body.rotation.x = -0.14 * z.k; front(z, 0.7, 0.4); z.body.position.x = Math.sin(z.e * 8) * 0.1 * z.k; } });
  // Spotted orbweaver
  def(85034, { h: 0.8, ceph: [0.42, 0.26, 0.82], cephCol: (x, v) => Math.abs(x) < 0.2 || Math.abs(x) > 0.9 ? C('#4a2e24') : C('#cdb79a'), abd: [0.92, 0.8, 1.5], abdY: 0.18, abdShape: [[0, 0.16], [0.07, 0.62], [0.22, 0.98], [0.4, 1], [0.7, 0.76], [0.92, 0.36], [1, 0.05]], spec: 0.1, legR: 0.085, puck: 2.6, legs: [[30, 2.0, 0.62], [58, 1.85, 0.58], [112, 1.25, 0.42], [150, 1.85, 0.6]], legCol: v => v < 0.28 ? '#8a4634' : (v > 0.4 && v < 0.52) || (v > 0.62 && v < 0.7) || (v > 0.82 && v < 0.88) ? '#ecdcc0' : '#33221f', spines: 9, eyes: [[0.07, 0.17, 0.82, 0.038], [0.24, 0.12, 0.72, 0.032], [0.08, 0.25, 0.72, 0.036], [0.26, 0.17, 0.66, 0.028]], jaw: [0.075, -0.05, 0.74, 0.24, '#5a3a2c'], hair: [200, 0.09, (u, v) => C('#dcb890')], side: '#b0603c', top: '#6f7f54', top2: '#5c6b43', seed: 37,
    belly: P => { P.fill('#b87a58').speck(['#d8a47c', '#96583c', '#e6bf98'], 160, 0.012).poly('#7a4432', [[0.5, 0.06], [0.68, 0.14], [0.7, 0.24], [0.62, 0.32], [0.67, 0.42], [0.59, 0.52], [0.62, 0.64], [0.55, 0.78], [0.5, 0.92]]).poly('#cf9a78', [[0.5, 0.1], [0.62, 0.18], [0.6, 0.27], [0.55, 0.34], [0.59, 0.43], [0.53, 0.54], [0.55, 0.64], [0.5, 0.82]]).poly('#5a3426', [[0.86, 0.1], [1, 0.1], [1, 0.95], [0.88, 0.9]]).dot('#f5ead0', 0.93, 0.5, 0.025); for (const y of [0.2, 0.36, 0.5]) P.dot('#3a2018', 0.58, y, 0.012); },
    act: z => { z.body.position.y += 0.18 * z.k; z.body.rotation.x = 0.12 * z.k; front(z, 0.55, 0.2); each(z, 1, g => z.lift(g, (0.2 + Math.sin(z.e * 7 + 1.6 + g.userData.s) * 0.2) * z.k)); } });
  // California trapdoor spider: glossy, stocky, strikes from under its lid
  def(424292, { h: 0.6, ceph: [0.66, 0.4, 1.14], cephCol: (x, v) => mix(C('#2c2a30'), C('#4a464c'), smooth(0.5, 1, Math.abs(x))), abd: [0.86, 0.76, 1.45], abdY: 0.16, spec: 0.7, aSpec: 0.12, gloss: 34, legR: 0.14, front: 1.05, palp: 0.13, puck: 2.6, legs: [[32, 1.55, 0.44], [66, 1.45, 0.42], [110, 1.35, 0.42], [148, 1.6, 0.46]], legCol: v => v > 0.42 && v < 0.46 ? '#5a565e' : '#26242a', eyes: [[0.05, 0.4, 1.0, 0.042], [0.14, 0.38, 0.96, 0.034], [0.05, 0.43, 0.9, 0.026], [0.14, 0.41, 0.89, 0.026]], jaw: [0.19, 0.0, 1.06, 0.38, '#26242a'], hair: [200, 0.08, (u, v) => C('#a8685a')], hairC: C('#3a363c'), side: '#8a4a3c', top: '#cdb089', top2: '#b4966f', seed: 41,
    belly: P => P.grad('#8a4238', '#6b2f2c', 0, 1).speck(['#a35a4c'], 60, 0.012), prop: base => { const lid = new THREE.Group(); lid.position.set(-0.9, 0.12, -1.55); lid.rotation.set(-0.7, 0.5, 0); lid.add(mesh(skin((u, v) => { const a = u * TAU, q = Math.sin(v * Math.PI) ** 0.5; return V(Math.cos(a) * q * 0.72, Math.cos(v * Math.PI) * 0.11, -Math.sin(a) * q * 0.62 + 0.3); }, 30, 14, (u, v) => v < 0.5 ? C('#8a6a48') : C('#f4ead6')), paint({ rimK: 0.15 }), '#4a3424', 0.014)); base.add(lid); },
    act: z => { const j = Math.max(0, Math.sin(z.e * 5)) ** 3 * z.k; z.body.rotation.x = -0.32 * z.k + 0.2 * j; z.body.position.y += 0.2 * z.k; z.body.position.z = 0.5 * j; z.jaws.rotation.x = -0.45 * z.k; front(z, 0.6, 0.08); each(z, 3, g => z.lift(g, 0.2 * z.k)); z.palps.forEach(g => { g.rotation.x = -0.6 * z.k; }); } });
  // Versicolor long-jawed orbweaver: stretches out like a twig
  def(60075, { h: 0.62, ceph: [0.28, 0.17, 0.72], cephCol: (x, v) => Math.abs(x) < 0.16 ? C('#6b6a5e') : C('#c4c0a8'), abd: [0.27, 0.25, 2.1], abdY: 0.06, abdShape: [[0, 0.4], [0.06, 0.85], [0.2, 1], [0.6, 0.82], [0.9, 0.5], [1, 0.08]], spec: 0.3, legR: 0.045, front: 1.1, puck: 2.9, legs: [[13, 2.75, 0.42], [34, 2.2, 0.4], [100, 1.05, 0.3], [166, 2.4, 0.42]], legCol: v => (v > 0.41 && v < 0.45) || (v > 0.68 && v < 0.71) ? '#5a5244' : '#c2b896', eyes: [[0.055, 0.13, 0.7, 0.032], [0.15, 0.1, 0.66, 0.028], [0.06, 0.18, 0.6, 0.03], [0.16, 0.15, 0.57, 0.028]], jaw: [0.075, 0.02, 0.76, 0.42, '#a89a74'], palp: 0.032, side: '#7f9a94', top: '#a8755f', top2: '#8f6150', seed: 43,
    belly: P => P.fill('#c9ccbc').speck(['#e9ecdf', '#a4a898'], 150, 0.01).poly('#7a7c6c', [[0.5, 0.05], [0.58, 0.14], [0.54, 0.26], [0.59, 0.4], [0.54, 0.54], [0.58, 0.68], [0.53, 0.82], [0.5, 0.95]]).line('#5f6254', 0.02, [[0.72, 0.05], [0.7, 0.5], [0.66, 0.95]]).poly('#5a5848', [[0.88, 0], [1, 0], [1, 1], [0.9, 1]]),
    pose: 1, act: z => { z.jaws.rotation.x = -0.9 * z.k; z.body.position.y -= 0.16 * z.k; front(z, 0.12, 0.06); z.body.rotation.z = Math.sin(z.e * 3) * 0.06 * z.k; } });
  // Western parson spider: black with the pale "cravat"
  def(221218, { h: 0.52, ceph: [0.44, 0.24, 0.92], cephCol: (x, v) => Math.abs(x) < 0.3 ? C('#d8b0a0') : C('#2a1f1e'), abd: [0.48, 0.34, 1.4], abdY: 0.02, spec: 0.2, legR: 0.085, puck: 2.5, legs: [[32, 1.65, 0.36], [66, 1.5, 0.34], [114, 1.4, 0.34], [152, 1.85, 0.38]], legCol: v => v > 0.6 ? '#4a2c26' : '#2e211f', eyes: [[0.06, 0.16, 0.9, 0.036], [0.17, 0.13, 0.85, 0.034], [0.07, 0.21, 0.8, 0.032], [0.18, 0.18, 0.76, 0.032]], jaw: [0.075, -0.05, 0.82, 0.22, '#2e1c1a'], hair: [220, 0.09, (u, v) => C('#3a2c2a')], legHair: [50, 0.08], side: '#c4806a', top: '#b06a44', top2: '#985634', seed: 47,
    belly: P => P.fill('#241c1d').poly('#ecc4b4', [[0.5, 0.02], [0.57, 0.04], [0.56, 0.2], [0.62, 0.32], [0.55, 0.36], [0.53, 0.5], [0.5, 0.52]]).poly('#ecc4b4', [[0.5, 0.74], [0.56, 0.72], [0.6, 0.78], [0.55, 0.82], [0.5, 0.86]]), act: z => { z.body.position.x = Math.sin(z.e * 6) * 0.22 * z.k; z.body.rotation.y = Math.cos(z.e * 6) * 0.3 * z.k; z.legs.forEach(g => z.lift(g, Math.max(0, Math.sin(z.e * 18 + g.userData.i * 1.7 + g.userData.s)) * 0.22 * z.k)); } });
  // Oblong running spider: straw-colored, long and thin
  def(153855, { h: 0.52, ceph: [0.38, 0.22, 0.84], cephCol: (x, v) => Math.abs(x) < 0.14 || Math.abs(Math.abs(x) - 0.72) < 0.1 ? C('#a8784e') : C('#ecd2a4'), abd: [0.36, 0.3, 1.95], abdY: 0.03, abdShape: [[0, 0.4], [0.08, 0.85], [0.3, 1], [0.6, 0.92], [0.88, 0.55], [1, 0.06]], spec: 0.1, legR: 0.07, front: 1.05, puck: 2.8, legs: [[26, 2.15, 0.44], [58, 2.05, 0.42], [116, 1.7, 0.4], [154, 2.1, 0.42]], legCol: v => v > 0.9 ? '#a8784e' : '#e2bf8c', eyes: [[0.07, 0.16, 0.8, 0.036], [0.19, 0.13, 0.76, 0.03], [0.09, 0.22, 0.7, 0.036], [0.21, 0.18, 0.62, 0.032]], jaw: [0.07, -0.05, 0.75, 0.2, '#c99a66'], hair: [110, 0.07, (u, v) => C('#f3e0ba')], side: '#c98f4a', top: '#8fae5a', top2: '#7a9848', seed: 51,
    belly: P => P.fill('#f0d6b0').poly('#b88a62', [[0.5, 0], [0.525, 0.05], [0.52, 0.95], [0.5, 1]]).line('#c99a78', 0.03, [[0.66, 0.04], [0.65, 0.5], [0.6, 0.95]]).line('#dcb48c', 0.02, [[0.78, 0.1], [0.77, 0.9]]).dot('#4a2c20', 0.62, 0.74, 0.014), act: z => { z.body.position.y -= 0.12 * z.k; z.body.position.z = Math.sin(z.e * 5) * 0.3 * z.k; z.legs.forEach(g => z.lift(g, Math.max(0, Math.sin(z.e * 15 + g.userData.i * 1.6 + g.userData.s)) * 0.2 * z.k)); } });
  // Hogna antelucana, a wolf spider: big rear eyes, striped shield
  def(126780, { h: 0.62, ceph: [0.56, 0.36, 1.06], cephCol: (x, v) => Math.abs(x) < 0.2 ? C('#e0b890') : Math.abs(x) > 0.82 ? C('#c4926a') : C('#4a2e22'), abd: [0.62, 0.5, 1.5], abdY: 0.08, spec: 0.08, legR: 0.115, puck: 2.7, legs: [[28, 1.95, 0.5], [62, 1.8, 0.48], [112, 1.7, 0.46], [152, 2.1, 0.52]], legCol: v => Math.sin(v * 34) > 0.35 ? '#7a4a34' : '#b57f58', eyes: [[0.05, 0.16, 1.04, 0.036], [0.14, 0.15, 1.0, 0.03], [0.14, 0.29, 0.98, 0.095], [0.27, 0.36, 0.72, 0.075]], jaw: [0.12, -0.06, 0.96, 0.32, '#3a2018'], hair: [320, 0.11, (u, v) => C(Math.sin(u * 60) > 0 ? '#c99a74' : '#7a4c38')], legHair: [80, 0.09], spines: 6, side: '#9a5f3c', top: '#c0805a', top2: '#a66a46', seed: 53,
    belly: P => { P.fill('#a06a4c').speck(['#c4906c', '#7a4a36'], 200, 0.012).poly('#5a3426', [[0.5, 0.06], [0.56, 0.1], [0.55, 0.32], [0.5, 0.4]]); for (const y of [0.45, 0.57, 0.69, 0.8]) P.line('#5a3426', 0.016, [[0.5, y - 0.03], [0.6, y + 0.02]]); }, act: z => { const j = Math.max(0, Math.sin(z.e * 4.5)) * z.k; z.body.position.y += 0.5 * j; z.body.position.z = 0.3 * j; z.body.rotation.x = -0.22 * z.k; front(z, 0.6, 0.1); z.legs.forEach(g => { if (g.userData.i) z.lift(g, -0.2 * j); }); } });
})();
