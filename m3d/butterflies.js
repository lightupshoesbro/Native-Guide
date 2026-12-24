/* Butterflies: one body plan, with wing outlines and painted wings per species. */
(function () {
  const S = window.Species3D, K = S.K, { V, C, lerp, smooth, mix, TAU, curve, paint, mesh, skin, sheet, limb, ball, at, join, puck, pebbles, tex, fuzz, actor, eye, glintM } = K;
  const OX = 0.08, OY = 0.86, SP = 2.08, PX = 512; // wing units shown by one picture

  function outline(pts) {
    const P = [[0, 0.03], ...pts, [0, -0.03]].map(p => new THREE.Vector2(...p));
    const L = new THREE.SplineCurve(P);
    return u => L.getPoint(Math.min(1, Math.max(0, u)));
  }
  // painter in wing units: (u, v) = place along the margin, distance from the root
  function painter(x, B, sideX) {
    x.save(); x.beginPath(); x.rect(sideX, 0, PX, PX); x.clip();
    x.translate(sideX + OX / SP * PX, OY / SP * PX); x.scale(PX / SP, -PX / SP);
    const at = (u, v) => { const p = B(u); return [p.x * v, p.y * v]; };
    const path = (g = 1) => { x.beginPath(); for (let i = 0; i <= 160; i++) { const p = at(i / 160, g); i ? x.lineTo(...p) : x.moveTo(...p); } x.closePath(); };
    x.lineJoin = x.lineCap = 'round';
    const P = {
      x, at,
      fill(c) { x.fillStyle = c; x.fillRect(-1, -2, 4, 4); return P; },
      root(c, r, c2) { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, c); g.addColorStop(1, c2 || c + '00'); x.fillStyle = g; x.fillRect(-1, -2, 4, 4); return P; },
      line(uv, c, w) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); uv.forEach((q, i) => { const p = at(...q); i ? x.lineTo(...p) : x.moveTo(...p); }); x.stroke(); return P; },
      blob(uv, c) { x.fillStyle = c; const p = uv.map(q => at(...q)), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; x.beginPath(); x.moveTo(...m(p[p.length - 1], p[0])); p.forEach((a, i) => { const z = m(a, p[(i + 1) % p.length]); x.quadraticCurveTo(a[0], a[1], z[0], z[1]); }); x.fill(); return P; },
      margin(c, w, a = 0.02, b = 0.98) { x.strokeStyle = c; x.lineWidth = w * 2; x.beginPath(); for (let i = 0; i <= 80; i++) { const p = at(lerp(a, b, i / 80), 1); i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); return P; },
      band(c, w, v, a, b, wob = 0) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 60; i++) { const p = at(lerp(a, b, i / 60), v + wob * Math.sin(i * 1.1)); i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); return P; },
      spots(c, us, v, r, sq = 1) { x.fillStyle = c; us.forEach((u, i) => { const p = at(u, Array.isArray(v) ? v[i] : v), d = at(u, 1); x.save(); x.translate(...p); x.rotate(Math.atan2(d[1], d[0])); x.beginPath(); const R = Array.isArray(r) ? r[i] : r; x.ellipse(0, 0, R * sq, R, 0, 0, TAU); x.fill(); x.restore(); }); return P; },
      veins(c, w, us, cell = [0.12, 0.88, 0.5]) { // a long cell from the root, with veins running from its end to the edge
        const [a, b, v] = cell; P.line([[a, 0], [a, v * 0.95]], c, w); P.line([[b, 0], [b, v * 0.75]], c, w);
        const inside = us.filter(u => u >= a && u <= b); P.line([[a, v * 0.95], ...inside.map((u, i) => [u, v * (1 - 0.1 * Math.sin(i * 2))]), [b, v * 0.75]], c, w);
        us.forEach(u => P.line([[Math.min(b, Math.max(a, u)), u > b ? 0.3 : v], [u, 1]], c, w)); return P;
      },
    };
    return P;
  }
  const uvOf = (p, back) => [((p.x + OX) / SP + (back ? 1 : 0)) / 2, (p.y + SP - OY) / SP];

  function butterfly(o) {
    const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
    const ink = o.ink || '#24150f', size = (o.size || 1.85) * 0.76, H = 0.62;
    // body
    const bm = paint({ rimK: 0.3 }), cB = C(o.body), cL = C(o.belly || o.body), cF = C(o.fur || o.body);
    const SK = o.stout || 1, abd = curve([[0, 0.05], [0.12, 0.13], [0.35, 0.165], [0.7, 0.135], [0.92, 0.075], [1, 0.02]]);
    const abdF = (u, v) => V(Math.cos(u * TAU) * abd(v) * SK, Math.sin(u * TAU) * abd(v) * SK - 0.05 * v * v, -0.12 - v * (o.abd || 1.0));
    body.add(mesh(skin(abdF, 20, 30, (u, v) => {
      const side = Math.sin(u * TAU); let c = mix(cL, cB, smooth(-0.35, 0.1, side));
      if (o.stripe && Math.abs(Math.cos(u * TAU)) > 0.72) c = C(o.stripe);
      return mix(c, C('#000000'), 0.28 * smooth(0.75, 1, Math.cos(v * 8 * TAU)));
    }), bm, ink, 0.013));
    const thoF = (u, v) => { const r = curve([[0, 0.08], [0.2, 0.2], [0.55, 0.235], [0.85, 0.17], [1, 0.06]])(v) * SK; return V(Math.cos(u * TAU) * r, Math.sin(u * TAU) * r * 0.95 + 0.02, -0.26 + v * 0.62); };
    body.add(mesh(skin(thoF, 20, 18, cB), bm, ink, 0.013));
    body.add(mesh(fuzz(thoF, 150, 0.13, 0.026, (u, v) => mix(cF, cL, smooth(0.2, -0.6, Math.sin(u * TAU)) * 0.7), { v: [0.1, 0.92] }), paint({ rimK: 0.15 }), null));
    if (o.dots) { const d = []; for (const s of [1, -1]) for (const [x, y, z] of [[0.13, 0.14, 0.2], [0.17, 0.06, 0.1], [0.1, 0.2, 0.06], [0.2, -0.02, 0.22], [0.12, 0.02, 0.36]]) d.push(at(ball(0.032, C('#ffffff'), 1, 1, 1, 8), s * x, y, z)); body.add(mesh(join(d), bm, null)); }
    const head = new THREE.Group(); head.position.set(0, 0.03, 0.42); body.add(head);
    head.add(mesh(ball(0.14, cB, 1, 0.95, 1, 18), bm, ink, 0.012));
    const E = eye(0.115), eyes = [], gl = [];
    for (const s of [1, -1]) { eyes.push(E.g(o.eye || '#20151c', s * 0.115, 0.04, 0.06, 0.85, 1, 0.95)); gl.push(at(ball(0.03, C('#fff'), 1, 1, 1, 8), s * 0.175, 0.095, 0.135)); }
    head.add(mesh(join(eyes), E.m, ink, 0.01), mesh(join(gl), glintM(), null));
    const ants = [];
    for (const s of [1, -1]) {
      const a = new THREE.Group(); a.position.set(s * 0.05, 0.11, 0.08); head.add(a); ants.push(a);
      const c1 = C(o.ant || '#2a1a14'), c2 = C(o.club || o.ant || '#2a1a14'), ring = o.antRing ? C(o.antRing) : null;
      a.add(mesh(limb([V(0, 0, 0), V(s * 0.12, 0.2, 0.18), V(s * 0.3, 0.42, 0.42), o.hook ? V(s * 0.44, 0.44, 0.46) : V(s * 0.37, 0.5, 0.52)], [0.016, 0.014, 0.017, 0.042], (u, v) => v > 0.86 ? c2 : ring && Math.sin(v * 60) > 0.3 ? ring : c1, { nv: 36, nu: 7, cap: 0.05 }), bm, ink, 0.008));
    }
    // palps and coiled tongue
    const coil = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU * 1.5, r = 0.085 * (1 - i / 20); coil.push(V(0, -0.1 - 0.06 + Math.cos(a) * r, 0.11 + Math.sin(a) * r)); }
    head.add(mesh(join([limb(coil, coil.map(() => 0.014), C('#3a2620'), { nv: 30, nu: 6 }), ...[1, -1].map(s => limb([V(s * 0.04, -0.07, 0.08), V(s * 0.05, -0.02, 0.17), V(s * 0.045, 0.04, 0.23)], [0.035, 0.034, 0.012], cF, { nu: 7 }))]), bm, ink, 0.008));
    // legs: brush-footed butterflies stand on four, with the front pair folded small
    const lp = [], lc = C(o.leg || '#33221c');
    const plan = [[0.2, 0.72, 0.6], [0.05, 0.86, 0.06], [-0.1, 0.72, -0.5]].filter((_, i) => !(o.four && i === 0));
    for (const s of [1, -1]) { for (const [z, x, fz] of plan) { const f = V(s * x, -H + 0.03, fz); lp.push(limb([V(s * 0.1, -0.1, z), V(s * x * 0.62, 0.0, lerp(z, fz, 0.5)), V(s * x * 0.9, -H * 0.62, lerp(z, fz, 0.9)), f, f.clone().add(V(s * 0.09, -0.005, fz * 0.12))], [0.04, 0.034, 0.024, 0.02, 0.014], lc, { nv: 16, nu: 7 })); }
      if (o.four) lp.push(limb([V(s * 0.07, -0.12, 0.26), V(s * 0.1, -0.2, 0.36), V(s * 0.07, -0.13, 0.42)], [0.03, 0.03, 0.018], cF, { nu: 7 })); }
    body.add(mesh(join(lp), bm, ink, 0.01));

    // wings
    const wm = [], wings = [];
    const F = outline(o.fw), N = outline(o.hw);
    [[F, o.paintF, 1], [N, o.paintH, 0]].forEach(([B, draw, fore]) => {
      const map = tex(PX * 2, PX, x => { for (const b of [0, 1]) { const P = painter(x, B, b * PX); draw(P, b); x.restore(); } });
      const mat = paint({ map, rimK: 0.16, spec: o.shine || 0, gloss: 12, sheen: o.sheen || '#000', sheenK: o.sheen ? 0.35 : 0 }); wm.push(mat);
      for (const s of [1, -1]) {
        const fn = (u, v) => { const p = B(u); return V(s * p.x * v, 0.05 * Math.sin(v * 2.4) - 0.035 * v * Math.cos(u * 22) * smooth(0.2, 1, v), p.y * v); };
        const f = s > 0 ? fn : (u, v) => fn(1 - u, v), white = C('#fff');
        const geo = sheet(f, o.nu || 72, 12, 0.02, white, null, false, (u, v, back) => { const p = B(s > 0 ? u : 1 - u); return uvOf({ x: p.x * v, y: p.y * v }, back); });
        const m = mesh(geo, mat, ink, 0.011), g = new THREE.Group(); g.add(m); g.scale.setScalar(size); g.position.set(s * 0.12, fore ? 0.13 : 0.09, fore ? 0.12 : -0.02); g.userData = { s, fore }; body.add(g); wings.push(g);
      }
    });
    body.position.y = H; body.scale.setScalar(1.12);
    const base = puck(2.35, o.top || '#a9b765', o.top2 || '#8c9f50', o.side || '#e0632a', 4 + (o.seed || 1));
    // a few grass blades so that the piece has a habitat
    const gr = [], r = K.rng(31 + (o.seed || 1)); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 1.55 + r() * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.22 + r() * 0.3; gr.push(limb([V(x, -0.05, z), V(x + 0.03, h * 0.6, z), V(x + (r() - 0.5) * 0.3, h, z + (r() - 0.5) * 0.3)], [0.035, 0.028, 0.004], mix(C('#6d8f3f'), C('#a4bd58'), r()), { nv: 6, nu: 5, flat: 0.5 })); }
    base.add(mesh(join(gr), paint({ rimK: 0.15 }), '#2c3a1c', 0.01), pebbles([[1.5, 1.2, 0.12], [-1.7, 0.7, 0.09]], ['#b7a88d', '#cfc2a6'])); G.add(base);

    const A = actor(3.2), rest = o.rest === undefined ? 0.5 : o.rest;
    return {
      group: G, base, get acting() { return A.on; }, act(d) { A.start(d); },
      update(t) {
        const { k, e } = A.at(t), rub = o.act === 'rub', bask = o.act === 'bask', fly = rub ? 0 : bask ? k * smooth(0.9, 1.3, e) : k;
        const flap = Math.sin(e * (o.beat || 17)), open = rest + Math.sin(t * 1.25) * 0.13;
        const a = lerp(lerp(open, bask ? -0.02 : open, k), 0.35 + flap * 0.82, fly);
        wings.forEach(g => { const { s, fore } = g.userData; const q = a + (o.jet ? (fore ? o.jet : -o.jet * 0.55) * (1 - fly) : fore ? 0 : -0.05) + (rub ? 0.75 * k : 0); g.rotation.set((rub && !fore ? Math.sin(e * 9 + (s > 0 ? 0 : Math.PI)) * 0.2 * k : 0), s * (fore ? 0.05 : 0) * fly, s * q); });
        body.position.y = H * 1.12 + 0.95 * fly - flap * 0.09 * fly; body.rotation.set(-0.28 * fly, Math.sin(e * 1.7) * 0.25 * fly, Math.sin(e * 2.3) * 0.08 * fly);
        ants.forEach((g, i) => g.rotation.set(Math.sin(t * 1.9 + i) * 0.07, 0, Math.sin(t * 1.4 + i * 2) * 0.07)); head.rotation.y = Math.sin(t * 0.8) * 0.08;
      },
    };
  }

  /* ---- outlines (root at 0,0; x out, y forward) ---- */
  const FW = { // apex near u 0.42, rear corner near u 0.76
    monarch: [[0.32, 0.3], [0.72, 0.6], [1.08, 0.79], [1.24, 0.74], [1.19, 0.52], [1.08, 0.28], [0.98, 0.03], [0.6, -0.05], [0.25, -0.06]],
    swallow: [[0.34, 0.3], [0.74, 0.58], [1.12, 0.78], [1.29, 0.74], [1.22, 0.5], [1.1, 0.26], [0.98, 0.02], [0.6, -0.06], [0.25, -0.07]],
    angle: [[0.32, 0.3], [0.7, 0.57], [1.02, 0.75], [1.19, 0.68], [1.13, 0.5], [1.06, 0.26], [1.0, 0.02], [0.6, -0.05], [0.25, -0.06]],
    round: [[0.3, 0.28], [0.65, 0.53], [0.95, 0.68], [1.1, 0.6], [1.08, 0.42], [1.0, 0.18], [0.9, -0.02], [0.55, -0.06], [0.22, -0.06]],
  };
  const HW = {
    round: [[0.3, 0.1], [0.7, 0.08], [0.94, -0.1], [0.99, -0.38], [0.86, -0.66], [0.62, -0.84], [0.36, -0.86], [0.16, -0.66], [0.07, -0.3]],
    scallop: [[0.3, 0.1], [0.72, 0.08], [0.93, -0.08], [0.9, -0.18], [0.99, -0.3], [0.93, -0.4], [0.95, -0.54], [0.84, -0.6], [0.8, -0.74], [0.67, -0.75], [0.58, -0.87], [0.44, -0.84], [0.3, -0.88], [0.15, -0.66], [0.07, -0.3]],
    tail: [[0.3, 0.1], [0.68, 0.07], [0.88, -0.1], [0.92, -0.34], [0.84, -0.54], [0.74, -0.68], [0.68, -0.8], [0.7, -1.0], [0.69, -1.18], [0.58, -1.17], [0.56, -1.0], [0.52, -0.86], [0.36, -0.84], [0.22, -0.8], [0.12, -0.6], [0.06, -0.3]],
    hair: [[0.28, 0.1], [0.62, 0.08], [0.84, -0.08], [0.88, -0.32], [0.78, -0.55], [0.64, -0.7], [0.55, -0.78], [0.58, -0.95], [0.555, -1.04], [0.51, -0.95], [0.46, -0.8], [0.34, -0.83], [0.24, -0.72], [0.12, -0.52], [0.06, -0.28]],
  };
  const seq = (a, b, n) => Array.from({ length: n }, (_, i) => lerp(a, b, i / (n - 1)));
  const FV = [0.2, 0.28, 0.36, 0.42, 0.49, 0.56, 0.63, 0.7, 0.77, 0.88], HV = [0.12, 0.24, 0.34, 0.44, 0.54, 0.64, 0.74, 0.84, 0.93];
  const def = (id, o) => S.reg(id, () => butterfly({ seed: id % 97, ...o }));

  // Monarch: black veins on orange, black border with two rows of white dots
  def(48662, { body: '#1b1412', dots: 1, four: 1, fw: FW.monarch, hw: HW.round, side: '#f07b1c',
    paintF(P, b) { P.fill(b ? '#f2a04c' : '#f47a16').blob([[0.3, 0.72], [0.36, 1.05], [0.5, 1.05], [0.53, 0.72], [0.42, 0.62]], '#1a1110').veins('#1a1110', 0.034, FV, [0.14, 0.86, 0.52]).margin('#1a1110', 0.115, 0.3, 0.8).margin('#1a1110', 0.045)
      .spots('#ffd9a0', [0.36, 0.4, 0.45], [0.8, 0.79, 0.77], [0.04, 0.045, 0.036], 1.5).spots('#ffffff', seq(0.4, 0.78, 13), 0.955, 0.016).spots('#ffffff', seq(0.42, 0.76, 10), 0.905, 0.018); },
    paintH(P, b) { P.fill(b ? '#f6b978' : '#f58322').veins('#1a1110', 0.03, HV, [0.2, 0.85, 0.5]).margin('#1a1110', 0.12, 0.16, 0.82).spots('#ffffff', seq(0.2, 0.8, 17), 0.965, 0.015).spots('#ffffff', seq(0.22, 0.78, 14), 0.915, 0.017); } });
  // Western tiger swallowtail
  def(47226, { body: '#2a2018', stripe: '#f6d75a', belly: '#f6d75a', fur: '#4a3c22', fw: FW.swallow, hw: HW.tail, nu: 110, size: 1.95, side: '#f2c21c',
    paintF(P, b) { P.fill(b ? '#fbe58d' : '#ffd83a').line([[0.1, 0.24], [0.98, 0.3]], '#17120f', 0.075).line([[0.13, 0.42], [0.88, 0.5], [0.8, 0.62]], '#17120f', 0.07).line([[0.19, 0.6], [0.4, 0.5], [0.62, 0.48]], '#17120f', 0.075).line([[0.26, 0.74], [0.36, 0.66], [0.46, 0.62]], '#17120f', 0.065).line([[0.31, 0.86], [0.38, 0.8], [0.44, 0.8]], '#17120f', 0.05)
      .veins('#17120f', 0.013, FV, [0.14, 0.86, 0.5]).margin('#17120f', 0.15, 0.34, 0.86).margin('#17120f', 0.035).spots('#ffd83a', seq(0.42, 0.76, 9), 0.925, 0.028, 0.6); },
    paintH(P, b) { P.fill(b ? '#fbe58d' : '#ffd83a').line([[0.12, 0.15], [0.7, 0.72]], '#17120f', 0.06).veins('#17120f', 0.013, [0.16, 0.25, 0.33, 0.41, 0.72, 0.82], [0.14, 0.86, 0.5]).margin('#17120f', 0.19, 0.12, 0.86).blob([[0.32, 0.8], [0.4, 0.82], [0.7, 0.82], [0.72, 0.74], [0.4, 0.73]], b ? '#5f97d8' : '#3f7fd0')
      .spots('#ffd83a', [0.15, 0.2, 0.25, 0.3, 0.35, 0.39], 0.93, 0.042, 0.6).spots('#ef6a1f', [0.79, 0.74], [0.86, 0.9], [0.05, 0.035]).line([[0.12, 1], [0.6, 1], [0.86, 1]], '#17120f', 0.03); } });
  // Western giant swallowtail
  def(428606, { body: '#231a15', stripe: '#f2dc8a', belly: '#f2dc8a', fur: '#3a2c20', fw: FW.swallow, hw: HW.tail, nu: 110, size: 2.05, side: '#c9a23a',
    paintF(P, b) { const y = b ? '#fff0bd' : '#f8df86'; P.fill(b ? '#f8e6ab' : '#241a16'); if (b) P.veins('#2a1e18', 0.03, FV).margin('#2a1e18', 0.1, 0.34, 0.84); P.spots(y, [0.99, 0.93, 0.86, 0.79, 0.71, 0.63, 0.55, 0.47, 0.41], [0.22, 0.4, 0.55, 0.63, 0.68, 0.71, 0.74, 0.77, 0.8], [0.1, 0.115, 0.115, 0.1, 0.09, 0.078, 0.064, 0.052, 0.04], 1.05).spots(y, seq(0.52, 0.77, 6), 0.92, 0.034, 0.7).spots(y, [0.32], 0.66, 0.035, 1.4); },
    paintH(P, b) { const y = b ? '#fff0bd' : '#f8df86'; P.fill(b ? '#f8e6ab' : '#241a16').blob([[0.02, 0.1], [0.1, 0.62], [0.2, 0.5], [0.34, 0.36], [0.9, 0.62], [0.97, 0.3]], y).spots(y, [0.15, 0.21, 0.27, 0.33, 0.39, 0.72, 0.78], 0.87, 0.052, 0.8).spots(y, [0.545], 0.93, 0.055, 1.5);
      if (b) P.band('#5b8fc4', 0.05, 0.7, 0.22, 0.42); P.spots('#4d86c9', [0.8], 0.74, 0.035).spots('#e2572a', [0.82], 0.66, 0.036).line([[0.12, 1], [0.6, 1], [0.86, 1]], '#241a16', 0.03); } });
  // Mourning cloak
  def(56832, { body: '#33201c', fur: '#5a3a30', four: 1, act: 'bask', rest: 0.32, fw: FW.angle, hw: HW.scallop, nu: 96, side: '#7a2a2a', top: '#8f7a5e', top2: '#75634c',
    paintF(P, b) { P.fill(b ? '#3b2a24' : '#6b1f1f').root(b ? '#2c1e1a' : '#3f1414', 0.7).veins(b ? '#2a1c18' : '#521616', 0.012, FV).margin(b ? '#241814' : '#1d0f12', 0.21, 0.36, 0.8).margin('#1d0f12', 0.03, 0, 0.4).spots('#5f8ff0', seq(0.42, 0.76, 8), 0.84, 0.026, 0.8).margin('#f6e2a6', 0.09, 0.4, 0.78).spots('#f6e2a6', [0.33, 0.27], [0.93, 0.9], [0.05, 0.035], 0.7).spots('#c9a868', seq(0.42, 0.77, 26), 0.965, 0.008); },
    paintH(P, b) { P.fill(b ? '#3b2a24' : '#6b1f1f').root(b ? '#2c1e1a' : '#3f1414', 0.6).margin(b ? '#241814' : '#1d0f12', 0.21, 0.12, 0.86).spots('#5f8ff0', seq(0.2, 0.8, 9), 0.83, 0.028, 0.8).margin('#f6e2a6', 0.095, 0.12, 0.88).spots('#c9a868', seq(0.16, 0.85, 26), 0.965, 0.008); } });
  // California sister
  def(67560, { body: '#33251f', fur: '#4a372c', four: 1, fw: FW.angle, hw: HW.scallop, nu: 96, side: '#e88a1c', top: '#9a8a5a', top2: '#80734a',
    paintF(P, b) { P.fill(b ? '#8a5a3a' : '#3a261d').margin('#2a1a14', 0.05).spots('#a8432c', [0.16, 0.2], [0.34, 0.48], [0.028, 0.034], 0.7).spots(b ? '#a9c0dd' : '#6b6f8f', [0.24], 0.4, 0.028, 0.6).spots('#fffdf5', [0.97, 0.9, 0.83, 0.76, 0.69, 0.6, 0.5, 0.42], [0.42, 0.56, 0.6, 0.63, 0.66, 0.7, 0.6, 0.58], [0.085, 0.095, 0.09, 0.08, 0.066, 0.045, 0.045, 0.04], 0.85)
      .blob([[0.3, 0.8], [0.35, 0.95], [0.43, 0.93], [0.52, 0.9], [0.5, 0.74], [0.4, 0.72]], '#f79a1c').spots('#fffdf5', [0.28], 0.74, 0.03, 0.6).band('#241510', 0.02, 0.88, 0.5, 0.78); },
    paintH(P, b) { P.fill(b ? '#8a5a3a' : '#3a261d').blob([[0.13, 0.5], [0.2, 0.62], [0.32, 0.56], [0.5, 0.52], [0.7, 0.6], [0.84, 0.72], [0.82, 0.54], [0.6, 0.38], [0.3, 0.4], [0.16, 0.36]], '#fffdf5').band(b ? '#a9c0dd' : '#5b3a28', 0.03, 0.78, 0.16, 0.8).band('#241510', 0.022, 0.9, 0.14, 0.86).spots('#f08a2a', [0.85], 0.88, 0.036); } });
  // Painted lady
  def(48548, { body: '#8a6a48', fur: '#b08a5c', belly: '#e8dcc6', four: 1, club: '#f0dcc0', fw: FW.angle, hw: HW.round, side: '#e0752f',
    paintF(P, b) { P.fill(b ? '#f0a08a' : '#f08a3c').root('#8a6240', 0.42).blob([[0.24, 0.72], [0.32, 1.1], [0.62, 1.1], [0.58, 0.82], [0.4, 0.68]], '#1f1614').blob([[0.14, 0.42], [0.22, 0.58], [0.4, 0.52], [0.56, 0.6], [0.6, 0.5], [0.36, 0.38]], '#1f1614').blob([[0.7, 0.62], [0.8, 0.64], [0.8, 0.46], [0.68, 0.48]], '#1f1614').blob([[0.9, 0.4], [0.8, 0.42], [0.86, 0.24]], '#1f1614').margin('#1f1614', 0.055, 0.3, 0.8)
      .spots('#ffffff', [0.285, 0.36, 0.42, 0.48, 0.54], [0.8, 0.86, 0.9, 0.9, 0.89], [0.055, 0.032, 0.026, 0.026, 0.024], 0.6); },
    paintH(P, b) { P.fill(b ? '#d9c4a4' : '#f08a3c').root('#8a6240', 0.5); if (b) { P.veins('#fff3df', 0.02, HV).band('#9a7a58', 0.06, 0.45, 0.14, 0.85, 0.03); P.spots('#5b4434', [0.28, 0.4, 0.52, 0.64, 0.75], 0.76, 0.055).spots('#7fa3c9', [0.28, 0.4, 0.52, 0.64, 0.75], 0.76, 0.028); } else P.spots('#1f1614', [0.26, 0.37, 0.48, 0.6, 0.72], 0.74, 0.042).spots('#1f1614', seq(0.2, 0.8, 9), 0.87, 0.028, 0.6).spots('#1f1614', seq(0.18, 0.84, 11), 0.965, 0.026, 0.7); } });
  // Orange sulphur
  def(58532, { body: '#7a7440', fur: '#c4c070', belly: '#e9e07a', ant: '#c96a72', club: '#a24e58', eye: '#8fae58', leg: '#c9a85c', fw: FW.round, hw: HW.round, size: 1.75, side: '#f6b01c',
    paintF(P, b) { P.fill(b ? '#f3e272' : '#ffb21c').root(b ? '#f3e272' : '#ffd23c', 0.5).veins(b ? '#dcc858' : '#f09a10', 0.009, FV); if (!b) P.margin('#2b211c', 0.17, 0.36, 0.79).band('#2b211c', 0.05, 0.8, 0.42, 0.76).margin('#f2a2a0', 0.014); else P.margin('#f2a2a0', 0.016).spots('#8a6a3c', [0.62, 0.69, 0.75], 0.84, 0.018); P.spots('#2b211c', [0.32], 0.56, 0.042); },
    paintH(P, b) { P.fill(b ? '#e9dc6a' : '#ffb21c').root(b ? '#dfd060' : '#e8c840', 0.45).veins(b ? '#cfc052' : '#f09a10', 0.009, HV); if (!b) P.margin('#2b211c', 0.13, 0.2, 0.7).margin('#f2a2a0', 0.014); else P.margin('#f2a2a0', 0.016).spots('#a56a48', seq(0.25, 0.8, 7), 0.8, 0.014); P.spots(b ? '#b5503c' : '#ff7a14', [0.42], 0.46, 0.055); if (b) P.spots('#fdfdf5', [0.42], 0.46, 0.034); } });
  // Western pygmy-blue: among the smallest butterflies in the world
  def(53843, { body: '#4d5a72', fur: '#93a8c8', belly: '#f0f0f0', antRing: '#ffffff', leg: '#e6e2dc', fw: FW.round, hw: HW.round, size: 1.6, rest: 0.55, act: 'rub', side: '#6f8fd0', top: '#c9b98a', top2: '#b3a274',
    paintF(P, b) { P.fill(b ? '#b98d66' : '#b56c36').root(b ? '#d8d2cc' : '#6f86b4', 0.62).veins(b ? '#a27a56' : '#935328', 0.01, FV).margin(b ? '#8c6846' : '#5e3a24', 0.09, 0.28, 0.8); if (b) P.band('#fff', 0.02, 0.6, 0.2, 0.8, 0.02).band('#fff', 0.018, 0.78, 0.25, 0.8, 0.02); P.margin('#ffffff', 0.035, 0.36, 0.8); },
    paintH(P, b) { P.fill(b ? '#b98d66' : '#b56c36').root(b ? '#e6e2de' : '#6f86b4', 0.72); if (b) P.band('#fff', 0.02, 0.5, 0.14, 0.88, 0.02).band('#fff', 0.018, 0.68, 0.14, 0.88, 0.02); P.spots('#1e1a1c', seq(0.28, 0.8, 8), 0.86, 0.04); if (b) P.spots('#7fd0e0', seq(0.28, 0.8, 8), 0.87, 0.018); P.margin('#ffffff', 0.038, 0.12, 0.88); } });
  // Gray hairstreak: rubs its hindwings so that the false head draws attacks away
  def(50931, { body: '#4f6480', fur: '#7d93b0', belly: '#e6e8ea', antRing: '#ffffff', club: '#e8762c', leg: '#e6e2dc', fw: FW.round, hw: HW.hair, nu: 110, size: 1.7, rest: 0.55, act: 'rub', side: '#ef6f2c', top: '#b4a888', top2: '#9a8f70',
    paintF(P, b) { P.fill(b ? '#c3cad0' : '#44546e').veins(b ? '#b2bac2' : '#35435a', 0.012, FV); if (b) P.band('#ffffff', 0.024, 0.74, 0.24, 0.8, 0.01).band('#2a2a30', 0.014, 0.71, 0.24, 0.8, 0.01).spots('#e8762c', [0.42], 0.0, 0.001); P.margin('#2c3546', 0.03).margin('#ffffff', 0.022, 0.4, 0.8); },
    paintH(P, b) { P.fill(b ? '#c3cad0' : '#4a5c79').veins(b ? '#b2bac2' : '#3a4962', 0.012, [0.14, 0.24, 0.33, 0.42, 0.72, 0.84], [0.14, 0.86, 0.5]); if (b) P.band('#ffffff', 0.024, 0.66, 0.12, 0.88, 0.015).band('#2a2a30', 0.014, 0.63, 0.12, 0.88, 0.015); P.spots('#f0702a', [0.42, 0.7], [0.83, 0.86], [0.085, 0.05]).spots('#17161a', [0.425, 0.72], [0.93, 0.94], [0.045, 0.034]).margin('#2c3546', 0.02).margin('#ffffff', 0.024, 0.14, 0.42).margin('#ffffff', 0.024, 0.66, 0.88); } });
  // Checkered white
  def(59119, { body: '#5d625f', fur: '#a9b0ac', belly: '#f4f4ee', antRing: '#ffffff', eye: '#6b7a52', fw: FW.round, hw: HW.round, size: 1.75, side: '#8a9a62',
    paintF(P, b) { const d = b ? '#a59a78' : '#4a4a48'; P.fill('#fdfcf4').root('#c9cec9', 0.3).spots(d, [0.3], 0.56, 0.075, 0.7).spots(d, [0.42, 0.49, 0.56, 0.7, 0.79], [0.76, 0.76, 0.74, 0.7, 0.72], [0.06, 0.05, 0.036, 0.06, 0.05], 0.8).spots(d, [0.4, 0.45, 0.51, 0.57, 0.63, 0.69, 0.75], 0.95, [0.055, 0.052, 0.048, 0.046, 0.042, 0.04, 0.034], 1.6); },
    paintH(P, b) { P.fill('#fdfcf4'); if (b) P.veins('#a3a467', 0.045, HV).band('#a3a467', 0.05, 0.8, 0.14, 0.86, 0.03); else P.root('#c9cec9', 0.35).spots('#7b7b76', seq(0.26, 0.74, 7), 0.95, 0.036, 1.6).spots('#a5a59f', seq(0.26, 0.7, 6), 0.8, 0.034, 0.8); } });
  // Pale swallowtail: like the tiger swallowtail, but cream, with wider black bars
  def(55521, { body: '#1f1916', stripe: '#f4efd8', belly: '#f4efd8', fur: '#3a322a', fw: FW.swallow, hw: HW.tail, nu: 110, size: 1.95, side: '#8f8468',
    paintF(P, b) { const y = b ? '#fbf7e6' : '#f7f0d2'; P.fill(y).line([[0.1, 0.24], [0.98, 0.3]], '#17120f', 0.1).line([[0.13, 0.42], [0.88, 0.5], [0.8, 0.64]], '#17120f', 0.1).line([[0.19, 0.6], [0.4, 0.5], [0.62, 0.48]], '#17120f', 0.1).line([[0.26, 0.74], [0.36, 0.66], [0.46, 0.62]], '#17120f', 0.085).line([[0.31, 0.86], [0.38, 0.8], [0.44, 0.8]], '#17120f', 0.06).veins('#17120f', 0.013, FV, [0.14, 0.86, 0.5]).margin('#17120f', 0.18, 0.34, 0.86).margin('#17120f', 0.035).spots(y, seq(0.42, 0.76, 9), 0.925, 0.026, 0.6); },
    paintH(P, b) { const y = b ? '#fbf7e6' : '#f7f0d2'; P.fill(y).line([[0.12, 0.15], [0.7, 0.72]], '#17120f', 0.085).veins('#17120f', 0.013, [0.16, 0.25, 0.33, 0.41, 0.72, 0.82], [0.14, 0.86, 0.5]).margin('#17120f', 0.2, 0.12, 0.86).blob([[0.32, 0.8], [0.4, 0.82], [0.7, 0.82], [0.72, 0.74], [0.4, 0.73]], '#5f8fd0').spots(y, [0.15, 0.2, 0.25, 0.3, 0.35, 0.39], 0.93, 0.04, 0.6).spots('#ef7a2f', [0.79, 0.74], [0.86, 0.9], [0.05, 0.035]).line([[0.12, 1], [0.6, 1], [0.86, 1]], '#17120f', 0.03); } });
  // Marine blue: zebra lines below, violet-blue above
  def(59152, { body: '#5a6288', fur: '#a9b0d0', belly: '#f2f0ec', antRing: '#ffffff', leg: '#e6e2dc', fw: FW.round, hw: HW.round, size: 1.65, rest: 0.6, act: 'rub', side: '#7a86cf', top: '#c2a884', top2: '#ab916d',
    paintF(P, b) { if (b) { P.fill('#c79f78'); for (const v of [0.25, 0.4, 0.55, 0.7, 0.84]) P.band('#fbf7ee', 0.035, v, 0.12, 0.88, 0.022); } else P.fill('#8f86c0').root('#7f94dc', 0.8).veins('#7468a4', 0.01, FV).margin('#6b5a78', 0.06, 0.28, 0.8); P.margin('#ffffff', 0.026, 0.36, 0.8); },
    paintH(P, b) { if (b) { P.fill('#c79f78'); for (const v of [0.22, 0.37, 0.52, 0.67, 0.8]) P.band('#fbf7ee', 0.035, v, 0.1, 0.9, 0.022); P.spots('#f0b878', [0.66, 0.75], 0.88, 0.07).spots('#17131a', [0.66, 0.75], 0.88, 0.046).spots('#5fc0e8', [0.66, 0.75], 0.92, 0.018); } else P.fill('#8f86c0').root('#7f94dc', 0.8).veins('#7468a4', 0.01, HV).margin('#6b5a78', 0.05, 0.2, 0.84).spots('#3a3048', [0.66, 0.75], 0.88, 0.036); P.margin('#ffffff', 0.028, 0.12, 0.88); } });
  // Cloudless sulphur
  def(48550, { body: '#4a5a64', fur: '#c4cc7a', belly: '#eef08a', ant: '#c97a86', club: '#a85a68', eye: '#a8b84a', leg: '#d8b87a', fw: FW.round, hw: HW.round, size: 1.95, side: '#c9d42c',
    paintF(P, b) { P.fill(b ? '#eef07a' : '#e6ef3c').root(b ? '#e6ea70' : '#f0f56a', 0.6).veins(b ? '#d4d860' : '#ccd62a', 0.01, FV).margin('#c9b04a', 0.014); if (b) P.spots('#c97a5a', [0.34], 0.55, 0.036).spots('#ffffff', [0.34], 0.55, 0.016); },
    paintH(P, b) { P.fill(b ? '#eef07a' : '#e6ef3c').root(b ? '#e6ea70' : '#f0f56a', 0.6).veins(b ? '#d4d860' : '#ccd62a', 0.01, HV).margin('#c9b04a', 0.014); if (b) P.spots('#c97a5a', [0.4, 0.5], [0.45, 0.47], [0.05, 0.034]).spots('#ffffff', [0.4, 0.5], [0.45, 0.47], [0.026, 0.016]); } });
  // skippers: stout bodies, short wings, hooked feelers, and hindwings held flatter than the forewings
  const skip = { abd: 1.05, stout: 1.32, hook: 1, rest: 0.62, jet: 0.42, beat: 26, fw: [[0.3, 0.24], [0.62, 0.45], [0.9, 0.6], [1.02, 0.56], [0.98, 0.38], [0.9, 0.16], [0.8, -0.03], [0.5, -0.07], [0.22, -0.07]], hw: [[0.28, 0.08], [0.6, 0.06], [0.78, -0.08], [0.8, -0.3], [0.7, -0.52], [0.5, -0.66], [0.3, -0.7], [0.15, -0.55], [0.06, -0.26]] };
  def(1457202, { ...skip, jet: 0, rest: 0.22, body: '#6b7480', fur: '#a4b4c4', belly: '#f1efe8', antRing: '#ffffff', size: 1.75, side: '#7f94a8', top: '#c9b48c', top2: '#b39e76',
    paintF(P, b) { P.fill(b ? '#cfc6b4' : '#4c4442').root('#9fb0c0', 0.42).spots('#ffffff', [0.14, 0.24, 0.34, 0.45, 0.56, 0.67, 0.78, 0.88], [0.42, 0.52, 0.56, 0.56, 0.56, 0.54, 0.5, 0.46], [0.045, 0.06, 0.05, 0.05, 0.055, 0.06, 0.06, 0.05], 0.6).spots('#ffffff', [0.33, 0.39, 0.45], 0.76, 0.03, 0.5).spots('#ffffff', seq(0.42, 0.76, 8), 0.87, 0.018).margin('#ffffff', 0.03, 0.38, 0.78).spots('#4c4442', seq(0.4, 0.77, 10), 0.985, 0.017); },
    paintH(P, b) { P.fill(b ? '#e6decb' : '#4c4442').root('#9fb0c0', 0.36).spots('#ffffff', seq(0.18, 0.82, 7), 0.6, 0.065, 0.8).spots('#ffffff', seq(0.18, 0.84, 9), 0.84, 0.026).margin('#ffffff', 0.032, 0.14, 0.88).spots('#4c4442', seq(0.18, 0.86, 11), 0.985, 0.017); if (b) P.band('#a09468', 0.05, 0.42, 0.14, 0.86).band('#a09468', 0.045, 0.74, 0.14, 0.86); } });
  def(50340, { ...skip, body: '#a8742c', fur: '#d8a24a', belly: '#f0d9a0', club: '#8a3a1c', leg: '#d8a04a', size: 1.6, side: '#f59a1c', top: '#8fae50', top2: '#7a9840',
    paintF(P, b) { P.fill(b ? '#f5bf5a' : '#f79a1c').veins('#8a4a14', 0.014, FV); if (!b) P.line([[0.88, 0.2], [0.72, 0.5], [0.6, 0.6]], '#2a1a12', 0.06).margin('#4a2a16', 0.05, 0.3, 0.8).spots('#4a2a16', seq(0.42, 0.77, 7), 0.88, 0.045, 1.8); else P.spots('#5a3416', seq(0.44, 0.76, 5), 0.88, 0.024); },
    paintH(P, b) { P.fill(b ? '#f5bf5a' : '#f79a1c').veins('#8a4a14', 0.012, HV); if (!b) P.margin('#4a2a16', 0.05, 0.14, 0.86).spots('#4a2a16', seq(0.2, 0.8, 7), 0.88, 0.045, 1.8); else P.spots('#5a3416', [0.22, 0.34, 0.46, 0.58, 0.7], 0.72, 0.03).spots('#5a3416', [0.3, 0.52], 0.42, 0.024); } });
  def(59195, { ...skip, body: '#8a6a3c', fur: '#b89458', belly: '#d8c69a', leg: '#a8865a', size: 1.6, side: '#a5813c', top: '#9aa55a', top2: '#84904a',
    paintF(P, b) { P.fill(b ? '#b89a68' : '#94702f').root(b ? '#c4a878' : '#a8843c', 0.6).veins(b ? '#a08452' : '#7a5a24', 0.013, FV).margin('#5f4620', 0.025, 0.3, 0.8).spots('#fff4d0', [0.35, 0.39, 0.43], 0.76, 0.017).spots('#fff4d0', [0.55, 0.63, 0.7], [0.68, 0.62, 0.56], [0.022, 0.026, 0.02]); },
    paintH(P, b) { P.fill(b ? '#b89a68' : '#94702f').root(b ? '#c4a878' : '#a8843c', 0.6).veins(b ? '#a08452' : '#7a5a24', 0.013, HV).margin('#d8bf8a', 0.02, 0.14, 0.86); } });
})();
