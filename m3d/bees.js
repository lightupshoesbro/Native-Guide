/* Bees, wasps, the ant and flies: chest, jointed waist, patterned belly, clear veined wings, six legs. */
(function () {
  const S = window.Species3D, K = S.K, { V, C, lerp, smooth, mix, TAU, curve, paint, mesh, skin, sheet, limb, ball, at, join, puck, pebbles, tex, pic, fuzz, actor, eye, glintM } = K;
  const bands = (P, cols) => { let y = 0; for (const [c, h] of cols) { P.x.fillStyle = c; P.x.fillRect(0, y, 1, h + 0.004); y += h; } return P; };
  const ABD = [[0, 0.12], [0.08, 0.6], [0.28, 0.96], [0.5, 1], [0.74, 0.82], [0.92, 0.42], [1, 0.03]];

  // clear wing with dark veins: x runs out along the wing, y from the rear edge to the front edge
  function wingPic(o, hind) {
    return tex(512, 256, (x, W, H) => {
      const c = C(o.wing), rgb = `${c.r ** (1 / 2.2) * 255 | 0},${c.g ** (1 / 2.2) * 255 | 0},${c.b ** (1 / 2.2) * 255 | 0}`;
      x.fillStyle = `rgba(${rgb},${o.wingA || 0.5})`; x.fillRect(0, 0, W, H);
      if (o.wingTip) { const g = x.createLinearGradient(W * 0.72, 0, W * 0.9, 0); g.addColorStop(0, o.wingTip + '00'); g.addColorStop(1, o.wingTip); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      x.strokeStyle = o.vein || '#3a241c'; x.lineCap = 'round';
      const L = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0] * W, p[1] * H); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i] * W, p[i + 1] * H, p[i + 2] * W, p[i + 3] * H); x.stroke(); };
      L(16, 0, 0.03, 0.5, 0.03, 0.95, 0.06); L(8, 0, 0.45, 0.3, 0.38, 0.62, 0.42); L(7, 0, 0.7, 0.3, 0.78, 0.6, 0.86);
      if (hind) { L(6, 0.35, 0.4, 0.38, 0.6, 0.45, 0.8); L(6, 0.62, 0.42, 0.75, 0.45, 0.88, 0.6); return; }
      L(7, 0.3, 0.05, 0.31, 0.22, 0.34, 0.4); L(7, 0.52, 0.05, 0.5, 0.2, 0.48, 0.4); L(7, 0.62, 0.05, 0.75, 0.32, 0.92, 0.1); L(6, 0.62, 0.42, 0.7, 0.3, 0.78, 0.24); L(6, 0.4, 0.4, 0.42, 0.65, 0.47, 0.82); L(6, 0.6, 0.42, 0.62, 0.62, 0.68, 0.72); L(6, 0.34, 0.6, 0.55, 0.62, 0.72, 0.66);
      if (o.stigma !== 0) { x.fillStyle = o.vein || '#3a241c'; x.beginPath(); x.ellipse(W * 0.57, H * 0.07, 30, 9, 0, 0, TAU); x.fill(); }
    });
  }

  function insect(o) {
    const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
    const ink = o.ink || '#1a1014', H = o.h || 0.8, sp = o.spec === undefined ? 0.3 : o.spec, bm = paint({ spec: sp, gloss: o.gloss || 26, rimK: 0.3, sheen: o.sheen || '#000', sheenK: o.sheen ? 0.5 : 0 });
    const col = c => typeof c === 'function' ? (...a) => { const r = c(...a); return r.isColor ? r : C(r); } : C(c);
    // chest
    const [tw, th, tl] = o.thx, ts = curve(o.thxShape || [[0, 0.3], [0.15, 0.78], [0.45, 1], [0.75, 0.86], [0.92, 0.52], [1, 0.25]]);
    const thF = (u, v) => { const w = ts(v); return V(Math.cos(u * TAU) * w * tw, Math.sin(u * TAU) * w * th, lerp(-tl, tl, v)); };
    body.add(mesh(skin(thF, 28, 24, typeof o.thxCol === 'function' ? (u, v) => col(o.thxCol)(Math.cos(u * TAU), v, Math.sin(u * TAU)) : C(o.thxCol)), bm, ink, 0.014));
    if (o.scut) body.add(mesh(at(ball(1, C(o.scut), tw * 0.5, th * 0.22, tl * 0.24, 16), 0, th * 0.72, -tl * 0.62), bm, ink, 0.01));
    // waist and belly
    const [aw, ah, al] = o.abd, wl = o.waist || 0.06, abd = new THREE.Group(); abd.position.set(0, o.abdY || -0.02, -tl * 0.88); abd.rotation.x = -(o.droop || 0); body.add(abd);
    const as = curve(o.abdShape || ABD), abF = (u, v) => { const a = -Math.PI / 2 + u * TAU, w = as(v); return V(Math.cos(a) * w * aw, Math.sin(a) * w * ah - (o.curl || 0) * v * v, -wl - v * al); };
    if (wl > 0.1) abd.add(mesh(limb([V(0, 0, 0.08), V(0, o.waistUp || 0.02, -wl * 0.5), V(0, 0, -wl - 0.06)], o.waistR || [0.07, 0.05, 0.08], C(o.waistCol || '#17131a'), { cap: 0 }), bm, ink, 0.011));
    const am = paint({ map: pic(o.belly), spec: o.aSpec === undefined ? sp : o.aSpec, gloss: o.gloss || 26, rimK: 0.3, sheen: o.sheen || '#000', sheenK: o.sheen ? 0.5 : 0 }), ag = skin(abF, 36, 40, C('#fff'));
    { const u = ag.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); }
    abd.add(mesh(ag, am, ink, 0.014));
    if (o.node) abd.add(mesh(at(ball(0.12, C(o.node), 0.9, 1.5, 0.7, 14), 0, 0.1, -wl * 0.5), bm, ink, 0.011));
    // head
    const [hw, hh, hl] = o.head, head = new THREE.Group(); head.position.set(0, o.headY || -0.02, tl + (o.neck === undefined ? 0.05 : o.neck)); body.add(head);
    head.add(mesh(at(skin((u, v) => { const a = u * TAU, w = Math.sin(v * Math.PI) ** 0.75; return V(Math.cos(a) * w * hw, Math.sin(a) * w * hh, -Math.cos(v * Math.PI) * hl); }, 26, 18, typeof o.headCol === 'function' ? (u, v) => col(o.headCol)(Math.cos(u * TAU), v, Math.sin(u * TAU)) : C(o.headCol)), 0, 0, hl * 0.5), bm, ink, 0.013));
    const E = eye(1, 22), [ex, ey, ez, er, sx = 0.62, sy = 1.15, sz = 0.85] = o.eyes, eg = [], gg = [];
    for (const s of [1, -1]) { eg.push(at(ball(er, C(o.eyeCol || '#1c1418'), sx, sy, sz, 22), s * ex, ey, ez, 0, 0, -s * (o.eyeTilt || 0.12))); gg.push(at(ball(er * 0.2, C('#fff'), 1, 1, 1, 8), s * (ex + er * sx * 0.55), ey + er * sy * 0.55, ez + er * sz * 0.62)); }
    head.add(mesh(join(eg), paint({ spec: 1, gloss: 55, rim: '#9fe0ff', rimK: 0.45, sheen: o.eyeSheen || '#000', sheenK: o.eyeSheen ? 0.5 : 0 }), ink, 0.011), mesh(join(gg), glintM(), null));
    if (!o.noOcelli) head.add(mesh(join([[0, 0.02], [0.05, -0.05], [-0.05, -0.05]].map(([x, z]) => at(ball(0.026, C('#2a1a1c'), 1, 1, 1, 8), x, hh * 0.93, hl * 0.42 + z))), eye(1).m, null));
    // feelers: jointed at an elbow, curled, or the tiny bristled kind of flies
    const ants = [], ac = v => C(typeof o.ant === 'function' ? o.ant(v) : o.ant || '#17131a');
    for (const s of [1, -1]) {
      const g = new THREE.Group(); g.position.set(s * hw * 0.22, hh * 0.18, hl * 1.32); head.add(g); ants.push(g);
      const L = o.antL || 0.8; let geo;
      if (o.fly) geo = join([limb([V(0, 0, 0), V(s * 0.03, 0.02, 0.1), V(s * 0.05, -0.05, 0.19)], [0.035, 0.045, 0.035], ac(0), { nu: 7 }), limb([V(s * 0.04, 0.02, 0.12), V(s * 0.14, 0.12, 0.27)], [0.014, 0.004], C('#1a1214'), { nu: 5 })]);
      else if (o.curlAnt) { const p = [V(0, 0, 0), V(s * 0.08, 0.2, 0.18)]; for (let i = 1; i <= 7; i++) { const a = i / 7 * 4.0; p.push(V(s * (0.12 + i * 0.045), 0.3 + Math.sin(a) * 0.17, 0.32 + 0.1 * i - 0.1 * (1 - Math.cos(a)) * i * 0.32)); } geo = limb(p, p.map((_, i) => lerp(0.045, 0.028, i / 8)), (u, v) => ac(v), { nv: 40, nu: 7, cap: 0.03 }); }
      else geo = limb([V(0, 0, 0), V(s * L * 0.12, L * 0.3, L * 0.14), V(s * L * 0.22, L * 0.42, L * 0.24), V(s * L * 0.4, L * 0.34, L * 0.62), V(s * L * 0.52, L * 0.12, L * 0.92)], [0.034, 0.03, 0.034, 0.042, 0.032], (u, v) => ac(v), { nv: 30, nu: 7, cap: 0.05 });
      g.add(mesh(geo, bm, ink, 0.009));
    }
    // jaws, or a beak
    const mp = []; if (o.beak) mp.push(limb([V(0, -hh * 0.5, hl * 1.1), V(0, -hh * 0.75, hl * 1.1 + o.beak * 0.55), V(0, -hh * 0.95, hl * 1.1 + o.beak)], [0.06, 0.05, 0.015], C('#17131a'), { nu: 8 }));
    else for (const s of [1, -1]) mp.push(limb([V(s * hw * 0.42, -hh * 0.6, hl * 0.95), V(s * hw * 0.34, -hh * 0.95, hl * 1.3), V(s * hw * 0.04, -hh * 1.02, hl * 1.42)], [0.05, 0.05, 0.018], C(o.jaw || '#3a221c'), { nu: 7 }));
    head.add(mesh(join(mp), bm, ink, 0.01));
    // fur
    if (o.fur) for (const f of o.fur) { const [on, n, len, c, u, v] = f, F = on === 't' ? thF : on === 'a' ? abF : (a, b) => { const q = a * TAU, w = Math.sin(b * Math.PI) ** 0.75; return V(Math.cos(q) * w * hw, Math.sin(q) * w * hh, hl * 0.5 - Math.cos(b * Math.PI) * hl); };
      (on === 't' ? body : on === 'a' ? abd : head).add(mesh(fuzz(F, n, len, len * 0.17, typeof c === 'function' ? (a, b) => col(c)(Math.cos(a * TAU), b, Math.sin(a * TAU)) : C(c), { u: u || [0, 1], v: v || [0.05, 0.95], mid: on === 'a' ? V(0, 0, -wl - al / 2) : V(0, 0, on === 't' ? 0 : hl * 0.5), seed: n, sweep: on === 'h' ? V(0, 0, 0.4) : V(0, 0, -0.55) }), paint({ rimK: 0.18 }), null)); }
    // wings
    const wings = [], WL = o.wingL || 2, wc = o.wingW || 0.34;
    for (const hind of o.fly ? [0] : [0, 1]) {
      if (o.noWings) break;
      const L = WL * (hind ? 0.68 : 1), wm = paint({ map: wingPic(o, hind), opacity: 0.999, double: true, rimK: 0.25, rim: o.wingRim || '#ffffff', spec: 0.25, gloss: 18 });
      const w = curve([[0, 0.16], [0.2, 0.55], [0.5, 0.92], [0.74, 1], [0.92, 0.7], [1, 0.22]]);
      for (const s of [1, -1]) {
        const fn = (u, v) => V(s * v * L, 0.05 * Math.sin(v * 3) + 0.02 * Math.cos(u * 14), 0.05 + 0.1 * Math.sin(v * 2.6) * L * 0.4 - (1 - u) * w(v) * L * wc);
        const g = new THREE.Group(), m = mesh(sheet(s > 0 ? (u, v) => fn(1 - u, v) : fn, 14, 22, 0.012, C('#fff'), null, false, (u, v) => [v, s > 0 ? 1 - u : u]), wm, null); m.castShadow = false; g.add(m);
        const edge = mesh(limb([0, 0.33, 0.66, 1].map(v => fn(1, v)), [0.03, 0.024, 0.018, 0.008], C(o.vein || '#3a241c'), { nu: 5 }), bm, null); g.add(edge);
        g.position.set(s * tw * 0.62, th * 0.62 - (hind ? 0.05 : 0), hind ? -tl * 0.2 : tl * 0.22); g.userData = { s, hind }; body.add(g); wings.push(g);
      }
    }
    if (o.fly) { const h = []; for (const s of [1, -1]) h.push(limb([V(s * tw * 0.8, th * 0.2, -tl * 0.45), V(s * (tw * 0.8 + 0.18), th * 0.28, -tl * 0.62)], [0.014, 0.012], C('#e6d6a0'), { nu: 5 }), at(ball(0.045, C('#f3e6b4'), 1, 1, 1, 8), s * (tw * 0.8 + 0.2), th * 0.29, -tl * 0.64)); body.add(mesh(join(h), bm, ink, 0.007)); }
    // legs
    const legs = [], lr = o.legR || 0.075, Ls = o.legs || [[0.5, 0.95, 0.85], [0, 1.15, -0.02], [-0.5, 1.15, -1.15]];
    Ls.forEach(([z, x, fz, kn = 0.32], i) => { for (const s of [1, -1]) {
      const g = new THREE.Group(), r0 = V(s * tw * 0.5, -th * 0.55, z * tl); g.position.copy(r0);
      const fl = -H - r0.y + 0.03, f = V(s * x - r0.x, fl, fz - r0.z), P = (k, y) => V(f.x * k, y, f.z * k), R = i === 2 && o.hindR ? o.hindR : lr;
      const pts = [V(0, 0, 0), P(0.22, kn * 0.5), P(0.45, kn), P(0.6, lerp(kn, fl, 0.35)), P(0.82, fl * 0.9), P(0.93, fl + 0.02), P(1.05, fl)], rr = [0.9, 1.1, 0.75, 0.85, 0.62, 0.42, 0.3].map(k => k * R);
      const lc = (u, v) => C(typeof o.legCol === 'function' ? o.legCol(v, i) : o.legCol), parts = [limb(pts, rr, lc, { nv: 40, nu: 8, cap: 0.03 })];
      const d = f.clone().setY(0).normalize(); for (const c of [1, -1]) parts.push(limb([pts[6], pts[6].clone().addScaledVector(d, 0.05).add(V(-d.z * c * 0.03, 0.02, d.x * c * 0.03)), pts[6].clone().addScaledVector(d, 0.09).add(V(-d.z * c * 0.05, -0.015, d.x * c * 0.05))], [0.018, 0.014, 0.004], C('#17131a'), { nu: 5, nv: 5 }));
      g.add(mesh(join(parts), bm, ink, 0.01));
      if (o.legFur && (i === 2 || o.legFur[3])) { const [n, len, c] = o.legFur, cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); g.add(mesh(fuzz((u, v) => cv.getPointAt(Math.min(1, Math.max(0, v))).add(V(Math.cos(u * TAU) * R, Math.sin(u * TAU) * R, 0)), n, len, len * 0.18, C(c), { v: [0.3, 0.78], mid: V(0, -9, 0), sweep: V(0, -0.4, 0), seed: 4 }), paint({ rimK: 0.2 }), null)); }
      g.userData = { s, i }; body.add(g); legs.push(g);
    } });
    if (o.extra) o.extra({ body, abd, head, G, bm, ink });
    body.position.y = H;
    const base = puck(o.puck || 2.35, o.top || '#b9a06c', o.top2 || '#a18a59', o.side || '#e2a51e', o.seed || 5);
    base.add(pebbles([[1.6, 1.15, 0.12], [-1.75, 0.6, 0.1], [-1.1, -1.65, 0.13], [1.4, -1.35, 0.08]], ['#a9987c', '#cdbf9f'])); G.add(base);
    const A = actor(3.2), rest = o.rest === undefined ? 1.12 : o.rest, tilt = o.tilt === undefined ? 0.1 : o.tilt, act = o.act || 'fly';
    return {
      group: G, base, get acting() { return A.on; }, act(d) { A.start(d); },
      update(t) {
        const { k, e } = A.at(t), fly = act === 'fly' || act === 'hover' ? k : 0, sting = act === 'sting' ? k : 0, buzz = Math.sin(t * 47);
        body.position.set(0, H + 0.95 * fly + (act === 'hover' ? Math.sin(e * 5) * 0.05 : Math.sin(e * 3.3) * 0.12) * fly + Math.sin(t * 2.1) * 0.01, 0); body.rotation.set(-0.16 * fly, (act === 'hover' ? Math.sin(e * 2.6) * 0.5 : Math.sin(e * 2) * 0.18) * fly, Math.sin(e * 3) * 0.08 * fly);
        abd.rotation.x = -(o.droop || 0) + Math.sin(t * 2.4) * 0.025 + sting * -(0.75 + 0.18 * Math.sin(e * 9)); abd.rotation.z = 0;
        head.rotation.set(Math.sin(t * 0.9) * 0.05, Math.sin(t * 0.7) * 0.14, 0);
        ants.forEach((g, i) => g.rotation.set(Math.sin(t * 3 + i * 1.6) * 0.09 + Math.sin(e * 14 + i) * 0.12 * k, Math.sin(t * 2.2 + i) * 0.08, 0));
        const flick = act === 'flick' || act === 'dig' || act === 'sting' ? Math.max(0, Math.sin(e * 9)) * k : 0;
        wings.forEach(g => { const { s, hind } = g.userData; g.rotation.set(0, s * lerp(rest + (hind ? 0.12 : 0) - 0.4 * flick, hind ? 0.35 : 0.08, fly), s * lerp(tilt + 0.25 * flick, 0.2 + buzz * 0.62, fly), 'YXZ'); });
        legs.forEach(g => { const { s, i } = g.userData; g.rotation.set(0, 0, 0); if (fly) g.rotation.set((i === 2 ? 0.45 : i === 0 ? -0.2 : 0.15) * fly, 0, -s * 0.3 * fly); });
        if (k && act === 'dig') { body.rotation.x = 0.16 * k; legs.filter(g => g.userData.i === 0).forEach(g => { g.rotation.x = Math.sin(e * 17 + (g.userData.s > 0 ? 0 : 1.5)) * 0.45 * k; }); }
        if (k && act === 'rear') { body.rotation.x = -0.36 * k; body.position.y += 0.22 * k; abd.rotation.x += 0.62 * k; legs.filter(g => g.userData.i === 0).forEach(g => { g.rotation.set(-0.7 * k + Math.sin(e * 8 + g.userData.s) * 0.16 * k, 0, 0); }); legs.filter(g => g.userData.i === 2).forEach(g => { g.rotation.x = 0.3 * k; }); }
        if (k && act === 'walk') { body.position.y += Math.abs(Math.sin(e * 9)) * 0.05 * k; body.rotation.y = Math.sin(e * 2.2) * 0.35 * k; legs.forEach(g => { const { s, i } = g.userData, p = e * 9 + (i % 2 ? 0 : Math.PI) + (s > 0 ? 0 : Math.PI); g.rotation.set(0, Math.sin(p) * 0.22 * k, s * Math.max(0, Math.cos(p)) * 0.2 * k); }); abd.rotation.x += Math.sin(e * 6) * 0.08 * k; }
        if (o.pose) o.pose({ k, e, t, body, abd, head, legs, wings });
      },
    };
  }
  const def = (id, o) => S.reg(id, () => insect({ seed: id % 89 + 3, ...o }));
  const beeEye = [0.36, 0.02, 0.2, 0.27], F = Math.abs;

  /* ---- bees ---- */
  def(1594041, { h: 0.82, thx: [0.62, 0.56, 0.66], thxCol: '#a9743a', abd: [0.62, 0.52, 1.35], head: [0.48, 0.42, 0.28], headCol: '#5a452f', eyes: beeEye, eyeCol: '#4a3338', ant: '#2a1d18', wing: '#d9c8a8', wingA: 0.45, wingL: 1.75, legCol: (v, i) => i === 2 ? '#b9682c' : '#8a5a34', hindR: 0.11, legFur: [120, 0.2, '#e08a3a'], jaw: '#e0c06a',
    belly: P => bands(P, [['#8a6a40', 0.16], ['#2a2220', 0.1], ['#efe3c6', 0.1], ['#2a2220', 0.1], ['#efe3c6', 0.1], ['#2a2220', 0.1], ['#efe3c6', 0.09], ['#2a2220', 0.09], ['#c9a878', 0.16]]), fur: [['t', 420, 0.2, (x, v, y) => mix(C('#f0b35c'), C('#c98a44'), smooth(0.6, 0, v))], ['h', 150, 0.14, '#e2c48a'], ['a', 160, 0.12, '#e6d2a8', null, [0.04, 0.3]]], side: '#ee9a22', top: '#9aa55a', top2: '#83904a' });
  def(124420, { h: 0.9, thx: [0.74, 0.68, 0.7], thxCol: (x, v) => v > 0.62 || v < 0.24 ? '#e8d886' : '#1b1719', abd: [0.76, 0.68, 1.4], abdY: 0.02, head: [0.46, 0.42, 0.28], headCol: '#1b1719', eyes: [0.36, 0.0, 0.18, 0.24], ant: '#17131a', wing: '#5a4a48', wingA: 0.5, wingL: 1.75, legCol: '#1d181b', hindR: 0.12, legFur: [70, 0.15, '#2a2326'],
    belly: P => bands(P, [['#1b1719', 0.52], ['#f0dc7c', 0.2], ['#1b1719', 0.28]]), fur: [['t', 560, 0.2, (x, v) => v > 0.6 || v < 0.25 ? '#f6e88f' : '#1f1a1d'], ['a', 620, 0.16, (x, v) => v > 0.5 && v < 0.74 ? '#f6e27c' : '#221c20'], ['h', 160, 0.16, (x, v, y) => y > 0.2 ? '#f2e288' : '#231d20']], side: '#f2d23a', top: '#93a85a', top2: '#7c934a' });
  def(244216, { h: 0.94, thx: [0.76, 0.66, 0.7], thxCol: '#14131a', abd: [0.86, 0.66, 1.5], abdShape: [[0, 0.3], [0.08, 0.76], [0.28, 0.98], [0.55, 1], [0.8, 0.82], [0.95, 0.42], [1, 0.05]], head: [0.56, 0.48, 0.32], headCol: '#14131a', eyes: [0.42, 0.02, 0.2, 0.25], spec: 0.8, gloss: 34, ant: '#14131a', wing: '#8a5a34', wingA: 0.75, wingRim: '#ffd9a0', wingL: 1.95, wingW: 0.36, legCol: '#17141a', legR: 0.1, legFur: [80, 0.15, '#1f1a20', 1],
    belly: P => { P.fill('#14131a'); for (const y of [0.24, 0.42, 0.59, 0.75, 0.88]) P.line('#3a3a48', 0.014, [[0.5, y], [0.75, y], [1, y]]); }, fur: [['t', 240, 0.17, '#1d191f', null, [0.05, 0.95]], ['h', 90, 0.14, '#1d191f']], side: '#6b4a8a', top: '#c79c6a', top2: '#ab8355' });
  def(154298, { h: 0.74, thx: [0.5, 0.46, 0.58], thxCol: '#1c181b', abd: [0.52, 0.42, 1.35], head: [0.52, 0.42, 0.26], headCol: '#1c181b', eyes: [0.4, 0.02, 0.14, 0.23], ant: '#2a1f1c', wing: '#d8c49a', wingA: 0.45, wingL: 1.55, legCol: v => v > 0.45 ? '#c98a3c' : '#2c2220', hindR: 0.09, legFur: [130, 0.14, '#ffc93c'], spec: 0.4,
    belly: P => bands(P, [['#1c181b', 0.18], ['#f1ead2', 0.045], ['#1c181b', 0.14], ['#f1ead2', 0.045], ['#1c181b', 0.13], ['#f1ead2', 0.045], ['#1c181b', 0.12], ['#f1ead2', 0.04], ['#1c181b', 0.26]]), fur: [['t', 170, 0.13, '#d8c188'], ['h', 80, 0.1, '#e2cf9c']], side: '#ffbf1f', top: '#c9b47c', top2: '#b39e68' });
  def(309390, { h: 0.7, thx: [0.46, 0.42, 0.56], thxCol: '#2c3a30', abd: [0.48, 0.38, 1.3], head: [0.45, 0.4, 0.25], headCol: '#26332b', eyes: [0.35, 0.02, 0.14, 0.21], ant: '#1a1518', wing: '#e3d9c6', wingA: 0.42, wingL: 1.5, legCol: '#2a2422', legFur: [80, 0.12, '#e9dcc0'], spec: 0.6, sheen: '#8fbf6a',
    belly: P => bands(P, [['#26322a', 0.2], ['#eee6d2', 0.04], ['#26322a', 0.14], ['#eee6d2', 0.04], ['#26322a', 0.13], ['#eee6d2', 0.04], ['#26322a', 0.41]]), fur: [['t', 120, 0.11, '#e4d9bd'], ['h', 60, 0.09, '#e4d9bd']], side: '#6fa05a', top: '#c2b684', top2: '#aca06f' });

  /* ---- wasps ---- */
  const slim = [[0.55, 1.05, 1.15, 0.45], [0, 1.35, 0.05, 0.5], [-0.55, 1.35, -1.5, 0.6]];
  def(119073, { h: 0.95, thx: [0.44, 0.44, 0.78], thxCol: '#1c3f9c', abd: [0.42, 0.4, 1.35], waist: 0.55, waistCol: '#1a3080', abdShape: [[0, 0.1], [0.1, 0.5], [0.35, 0.95], [0.55, 1], [0.8, 0.7], [1, 0.03]], head: [0.42, 0.36, 0.24], headCol: '#1c3f9c', eyes: [0.33, 0.02, 0.12, 0.22], ant: '#121222', antL: 1.0, wing: '#141c4c', wingA: 0.8, wingRim: '#7fa0ff', wingL: 2.0, wingW: 0.27, legCol: '#1c2f7c', legs: slim, spec: 0.9, gloss: 40, sheen: '#3aa0ff', jaw: '#141422', legFur: [40, 0.09, '#141a3c', 1],
    belly: P => P.fill('#1b3a94'), act: 'flick', side: '#2f6fd8', top: '#c9ab7c', top2: '#b0935f' });
  const hawk = { h: 1.08, thx: [0.5, 0.52, 0.84], thxCol: '#12313a', abd: [0.52, 0.48, 1.45], waist: 0.16, waistR: [0.1, 0.07, 0.1], waistCol: '#12313a', head: [0.42, 0.42, 0.26], headCol: '#122c34', eyes: [0.34, 0.03, 0.14, 0.24], curlAnt: 1, wing: '#e2661c', wingA: 0.88, wingL: 2.35, wingW: 0.3, vein: '#6b2a10', legCol: '#122a32', legR: 0.09, legs: [[0.55, 1.15, 1.2, 0.42], [0, 1.6, 0.05, 0.3], [-0.55, 1.65, -1.65, 0.34]], legFur: [60, 0.1, '#0f2228', 1], spec: 0.8, gloss: 36, sheen: '#1fc0b0', belly: P => P.fill('#12343c'), act: 'flick', puck: 2.6, top: '#cfa872', top2: '#b68f5a' };
  def(53995, { ...hawk, ant: '#12161c', side: '#f07a1c' });
  def(54031, { ...hawk, ant: v => v < 0.12 ? '#12161c' : '#f07a18', sheen: '#22a8d8', wing: '#a83c14', side: '#1f8fa0' });
  def(61355, { h: 0.82, thx: [0.5, 0.48, 0.64], thxCol: (x, v, y) => (v > 0.78 && F(x) > 0.35) || (v < 0.34 && v > 0.22 && F(x) < 0.7 && y > 0) || (F(x) > 0.86 && v > 0.4 && v < 0.62) ? '#ffd21e' : '#17131a', abd: [0.6, 0.54, 1.5], waist: 0.09, waistR: [0.08, 0.06, 0.08], head: [0.46, 0.42, 0.24], headCol: (x, v, y) => v > 0.62 && y < 0.35 ? '#ffd93a' : '#17131a', eyes: [0.35, 0.05, 0.13, 0.23], ant: '#17131a', wing: '#b98a4a', wingA: 0.6, wingL: 1.8, wingW: 0.24, rest: 1.32, legCol: v => v > 0.35 ? '#ffc81e' : '#17131a', spec: 0.45, jaw: '#ffd93a',
    belly: P => { P.fill('#ffd21e'); const b = '#17131a'; for (const [y, h] of [[0.0, 0.09], [0.22, 0.06], [0.4, 0.055], [0.57, 0.05], [0.72, 0.045]]) { P.poly(b, [[0.5, y], [1, y], [1, y + h * 0.7], [0.6, y + h * 0.7], [0.5, y + h * 2.0]]); if (y) P.dot(b, 0.635, y + h * 1.75, 0.026, 0.018); } }, act: 'sting', side: '#ffcf1c', top: '#a99a72', top2: '#93855f' });
  def(85362, { h: 0.98, thx: [0.48, 0.48, 0.78], thxCol: '#2a2422', abd: [0.46, 0.44, 1.4], waist: 0.36, waistR: [0.06, 0.05, 0.07], waistCol: '#17131a', head: [0.43, 0.4, 0.25], headCol: '#2a2422', eyes: [0.34, 0.03, 0.13, 0.23], ant: '#17131a', antL: 0.95, wing: '#c98a3c', wingA: 0.62, wingL: 2.05, wingW: 0.27, legCol: v => v > 0.14 ? '#ee7a1c' : '#2a2422', legs: slim, legFur: [50, 0.1, '#d8641a', 1], spec: 0.4,
    belly: P => { P.grad('#f07a1c', '#f07a1c', 0, 1); const g = P.x.createLinearGradient(0, 0.42, 0, 0.6); g.addColorStop(0, '#17131a00'); g.addColorStop(1, '#17131a'); P.x.fillStyle = g; P.x.fillRect(0, 0, 1, 1); }, fur: [['t', 260, 0.14, '#e2b84a', null, [0.05, 0.95]], ['h', 100, 0.11, '#ecc658']], act: 'dig', side: '#f0861c', top: '#d6b27a', top2: '#bd9862' });
  def(121821, { h: 0.98, thx: [0.4, 0.42, 0.72], thxCol: (x, v, y) => (v > 0.84 && y > 0.2) || (v < 0.18 && F(x) < 0.5 && y > 0) ? '#ffcf2a' : '#1a161a', abd: [0.37, 0.36, 0.95], waist: 0.95, waistR: [0.045, 0.036, 0.055], waistCol: '#1a161a', waistUp: 0.1, head: [0.4, 0.36, 0.22], headCol: '#1a161a', eyes: [0.32, 0.03, 0.12, 0.21], ant: v => v < 0.2 ? '#ffcf2a' : '#17131a', antL: 0.9, wing: '#8a4a24', wingA: 0.62, wingL: 1.95, wingW: 0.27, legCol: (v, i) => i === 2 ? (v < 0.3 || (v > 0.44 && v < 0.62) ? '#ffb81c' : '#241a18') : v > 0.2 ? '#ffb81c' : '#241a18', legs: slim, spec: 0.35, belly: P => P.fill('#1a161a'), act: 'flick',
    pose: z => { if (z.k) z.abd.rotation.x += Math.sin(z.e * 10) * 0.16 * z.k; }, side: '#d9a01c', top: '#8f7455', top2: '#785f43' });
  def(266194, { h: 0.88, thx: [0.46, 0.46, 0.56], thxCol: (x, v, y) => (v > 0.76 && y > 0) || (v < 0.3 && v > 0.18 && y > 0.1) ? '#f0b41e' : F(x) > 0.55 || v < 0.18 ? '#8a2f18' : '#1c1416', abd: [0.46, 0.44, 1.05], waist: 0.7, waistR: [0.05, 0.14, 0.09], waistCol: '#8a2f18', head: [0.41, 0.38, 0.22], headCol: (x, v, y) => v > 0.6 && y < 0.4 ? '#f0b41e' : '#8a2f18', eyes: [0.32, 0.04, 0.12, 0.21], ant: v => v > 0.55 ? '#1c1416' : '#b04a1e', wing: '#5a3044', wingA: 0.66, wingL: 1.75, wingW: 0.24, rest: 0.85, legCol: v => v > 0.3 ? '#e08a22' : '#8a2f18', spec: 0.4, act: 'sting',
    belly: P => bands(P, [['#8a2f18', 0.1], ['#f0a01c', 0.16], ['#241618', 0.2], ['#f5bf2c', 0.1], ['#6b2a1a', 0.1], ['#e0a02c', 0.06], ['#6b3a1e', 0.28]]).dot('#f0a01c', 0.68, 0.34, 0.05, 0.05), side: '#a83a1c', top: '#a8b070', top2: '#929a5b' });
  def(300584, { h: 0.84, thx: [0.5, 0.48, 0.6], thxCol: (x, v, y) => v > 0.8 && y > -0.2 ? '#ffc81e' : (v < 0.3 && y > 0.1) ? '#f5b81e' : F(x) < 0.42 && y > 0 && v > 0.4 ? '#2a1614' : '#a8401a', abd: [0.52, 0.48, 1.3], waist: 0.1, head: [0.45, 0.4, 0.23], headCol: (x, v, y) => v > 0.6 && y < 0.4 ? '#ffc81e' : '#a8401a', eyes: [0.35, 0.04, 0.12, 0.22], ant: v => v > 0.5 ? '#3a1c16' : '#c8561c', wing: '#6a4a7a', wingA: 0.62, wingL: 1.75, wingW: 0.24, rest: 1.25, legCol: v => v > 0.28 ? '#f09a1c' : '#a8401a', spec: 0.45, act: 'sting',
    belly: P => bands(P, [['#a83c18', 0.2], ['#ffcf2a', 0.09], ['#7a2a18', 0.14], ['#ffcf2a', 0.12], ['#a8501c', 0.05], ['#ffcf2a', 0.12], ['#c87a1c', 0.05], ['#f5c02a', 0.23]]), side: '#d8601c', top: '#c2a878', top2: '#ab9162' });
  def(300022, { h: 0.82, thx: [0.5, 0.48, 0.62], thxCol: '#2b2526', abd: [0.48, 0.42, 1.35], waist: 0.07, abdShape: [[0, 0.25], [0.08, 0.75], [0.25, 1], [0.5, 0.9], [0.78, 0.6], [1, 0.03]], head: [0.5, 0.4, 0.22], headCol: '#3a3230', eyes: [0.36, 0.05, 0.13, 0.27, 0.72, 1.1, 0.85], eyeCol: '#8fa03c', eyeSheen: '#d8e06a', ant: '#1a1518', antL: 0.62, wing: '#d89a4a', wingA: 0.6, wingL: 1.65, wingW: 0.26, legCol: v => v > 0.25 ? '#dd6a1c' : '#2b2526', legFur: [40, 0.09, '#b8581c', 1], spec: 0.35, act: 'dig',
    belly: P => bands(P, [['#241e20', 0.17], ['#e9e3d6', 0.05], ['#241e20', 0.13], ['#e9e3d6', 0.05], ['#241e20', 0.12], ['#e9e3d6', 0.05], ['#241e20', 0.12], ['#cfc6b4', 0.04], ['#241e20', 0.27]]), fur: [['t', 170, 0.12, '#c9a878'], ['h', 80, 0.1, '#e8d8b0']], side: '#8fa03c', top: '#d8bd88', top2: '#c0a56f' });
  // Pumpkin gall wasp: the wasp is tiny, so it stands on an oak leaf beside the galls its larvae grow in
  def(120147, { h: 1.02, thx: [0.36, 0.42, 0.42], thxCol: '#3a2018', abd: [0.36, 0.5, 0.72], waist: 0.05, abdY: -0.05, abdShape: [[0, 0.2], [0.12, 0.75], [0.4, 1], [0.7, 0.86], [0.92, 0.4], [1, 0.05]], head: [0.32, 0.3, 0.18], headCol: '#3a2018', eyes: [0.26, 0.03, 0.1, 0.13], ant: '#6b3c22', antL: 0.8, wing: '#efe6d4', wingA: 0.42, wingL: 1.5, wingW: 0.36, stigma: 0, vein: '#5a3a26', rest: 1.2, legCol: '#a8642c', legR: 0.05, spec: 0.55, act: 'walk',
    legs: [[0.5, 0.62, 0.62, 0.2], [0, 0.78, -0.02, 0.2], [-0.5, 0.72, -0.72, 0.2]], belly: P => P.grad('#4a2417', '#6b3a20', 0, 1), extra: ({ G }) => {
      const w = curve([[0, 0.05], [0.12, 0.5], [0.4, 0.92], [0.7, 0.8], [0.92, 0.32], [1, 0.03]]), leaf = new THREE.Group(); leaf.position.set(0.1, 0.18, 0.1); leaf.rotation.y = 0.5; G.add(leaf);
      const lf = (u, v) => { const q = u * 2 - 1, tooth = 1 + 0.12 * Math.max(0, Math.cos(v * TAU * 5)) * smooth(0.7, 1, F(q)); return V(q * w(v) * 1.5 * tooth, 0.06 - 0.12 * q * q, v * 3.9 - 1.95); };
      leaf.add(mesh(sheet(lf, 24, 60, 0.05, (u, v) => mix(C('#3f7a3c'), C('#b4cf7a'), Math.max(smooth(0.045, 0.012, F(u - 0.5)), smooth(0.86, 1, Math.cos((v - F(u - 0.5) * 0.4) * 48)) * 0.5)), C('#8fb06a')), paint({ spec: 0.3, gloss: 18 }), '#1d331a', 0.014));
      const gall = []; for (const [x, z, r] of [[0.72, 0.85, 0.27], [-0.72, 0.6, 0.23], [0.62, -0.95, 0.24], [-0.4, 1.32, 0.18]]) gall.push(at(skin((u, v) => { const a = u * TAU, q = Math.sin(v * Math.PI) * (1 + 0.07 * Math.cos(a * 8) * Math.sin(v * Math.PI)); return V(Math.cos(a) * q * r, (Math.cos(v * Math.PI) * 0.52 - (v < 0.3 ? 0.18 * smooth(0.3, 0, v) : 0)) * r, -Math.sin(a) * q * r); }, 32, 18, (u, v) => mix(C('#f0d79a'), C('#c2456a'), smooth(0.35, 0.9, Math.sin(u * 19) * Math.sin(v * 7 + 1)) * 0.85)), x, 0.2, z));
      leaf.add(mesh(join(gall), paint({ spec: 0.35 }), '#5a2a2a', 0.012));
    }, side: '#d98a2c', top: '#8a6a48', top2: '#745738' });

  /* ---- ant ---- */
  def(68993, { h: 0.86, thx: [0.32, 0.32, 0.66], thxShape: [[0, 0.5], [0.2, 0.72], [0.45, 0.68], [0.72, 1], [0.92, 0.75], [1, 0.4]], thxCol: '#e2711f', abd: [0.62, 0.56, 1.15], waist: 0.34, waistR: [0.08, 0.06, 0.08], waistCol: '#d9651c', node: '#d9651c', abdShape: [[0, 0.15], [0.1, 0.66], [0.35, 1], [0.6, 0.98], [0.85, 0.62], [1, 0.04]], head: [0.5, 0.42, 0.42], headCol: '#e8792a', eyes: [0.38, 0.12, 0.28, 0.105, 0.8, 1, 1], ant: '#d9651c', antL: 1.05, neck: 0.0, noWings: 1, noOcelli: 1, legCol: '#d06a24', legR: 0.062, legs: [[0.6, 1.2, 1.25, 0.5], [0.15, 1.45, 0.1, 0.55], [-0.35, 1.35, -1.25, 0.6]], jaw: '#a8481a', spec: 0.3, sheen: '#ffb45a',
    belly: P => { P.fill('#3a2f2c'); for (const y of [0.3, 0.54, 0.76]) P.line('#d8c08a', 0.02, [[0.5, y], [0.75, y], [1, y]]); }, aSpec: 0.1, fur: [['a', 220, 0.07, '#c9b48a']], act: 'rear', side: '#d9601c', top: '#7a8a4c', top2: '#66763d' });

  /* ---- flies ---- */
  const flyLegs = [[0.45, 0.85, 0.85], [0, 1.05, 0], [-0.45, 1.05, -1.1]];
  def(322357, { fly: 1, h: 0.78, thx: [0.5, 0.46, 0.56], thxCol: (x, v, y) => F(x) > 0.86 ? '#e8d46a' : '#3a3024', scut: '#c9a23c', abd: [0.5, 0.3, 1.45], abdShape: [[0, 0.5], [0.1, 0.85], [0.35, 1], [0.62, 0.9], [0.8, 0.5], [0.92, 0.42], [1, 0.12]], head: [0.5, 0.4, 0.2], headCol: '#e8d890', eyes: [0.27, 0.08, 0.14, 0.33, 0.8, 1.05, 0.7], eyeCol: '#8a3a2a', noOcelli: 1, ant: '#2a1c18', wing: '#f1ead8', wingA: 0.36, wingL: 1.75, wingW: 0.32, rest: 0.75, legCol: v => v > 0.35 && v < 0.6 ? '#f0b83c' : '#3a2820', legs: flyLegs, legR: 0.055, spec: 0.5, act: 'hover',
    belly: P => { P.fill('#1a1518'); for (const [y, h] of [[0.17, 0.09], [0.38, 0.09], [0.58, 0.08]]) P.poly('#fff0b8', [[0.53, y + 0.02], [0.62, y + h * 0.3], [0.77, y - 0.01], [0.78, y + h * 0.7], [0.64, y + h * 1.15], [0.54, y + h * 0.95]]); P.poly('#f5c84a', [[0.86, 0.1], [1, 0.1], [1, 0.75], [0.88, 0.7]]); }, side: '#f0c82c', top: '#a5b064', top2: '#8f9a52' });
  def(469063, { fly: 1, h: 0.8, thx: [0.54, 0.5, 0.58], thxCol: (x, v, y) => y > -0.1 && ((v > 0.42 && v < 0.56) || (v > 0.22 && v < 0.3) || v > 0.94) ? '#2a1f1a' : '#d8b24a', scut: '#e0a83a', abd: [0.56, 0.38, 1.25], abdShape: [[0, 0.5], [0.1, 0.88], [0.35, 1], [0.65, 0.84], [0.88, 0.45], [1, 0.05]], head: [0.5, 0.42, 0.2], headCol: '#e6cf90', eyes: [0.27, 0.07, 0.14, 0.34, 0.8, 1.05, 0.72], eyeCol: '#6b2a20', noOcelli: 1, ant: '#c97a2c', wing: '#efe4cc', wingA: 0.4, wingL: 1.65, wingW: 0.32, rest: 0.95, legCol: (v, i) => i === 2 && v < 0.42 ? '#2a1f1c' : v < 0.3 ? '#5a3422' : '#d8923c', hindR: 0.12, legs: flyLegs, spec: 0.35, act: 'hover', fur: [['t', 120, 0.1, '#f0d680']],
    belly: P => { P.fill('#e8b83c'); for (const y of [0.22, 0.46, 0.68]) P.poly('#241a18', [[0.5, y - 0.12], [0.56, y - 0.1], [0.57, y], [0.8, y + 0.01], [0.8, y + 0.075], [0.5, y + 0.075]]); P.poly('#241a18', [[0.5, 0.84], [1, 0.84], [1, 1], [0.5, 1]]); }, side: '#c9882c', top: '#8fae58', top2: '#7a9848' });
  def(425250, { fly: 1, h: 0.82, thx: [0.58, 0.52, 0.58], thxCol: (x, v, y) => v > 0.86 || (F(x) > 0.8 && v > 0.5) ? '#d9cf9a' : '#15181c', scut: '#c9a45a', abd: [0.62, 0.42, 1.2], abdShape: [[0, 0.5], [0.1, 0.9], [0.35, 1], [0.65, 0.84], [0.88, 0.45], [1, 0.05]], head: [0.52, 0.42, 0.21], headCol: '#e9e2c0', eyes: [0.28, 0.07, 0.14, 0.35, 0.8, 1.05, 0.72], eyeCol: '#2f4048', noOcelli: 1, ant: '#2a1c18', wing: '#f0e8d4', wingA: 0.38, wingL: 1.7, wingW: 0.33, rest: 0.7, legCol: v => v > 0.42 && v < 0.6 ? '#f0e0b0' : '#1d181b', hindR: 0.095, legs: flyLegs, spec: 0.7, gloss: 32, act: 'hover', fur: [['t', 170, 0.13, (x, v) => v > 0.8 || F(x) > 0.75 ? '#efe4b0' : '#3a3a3c', null, [0.05, 0.97]]],
    belly: P => { P.fill('#14171c').poly('#cfd6da', [[0.62, 0.12], [0.8, 0.1], [0.8, 0.24], [0.66, 0.22]]); for (const y of [0.3, 0.52, 0.72]) P.line('#eef0ea', 0.018, [[0.5, y], [0.75, y], [1, y]]); }, side: '#ffcf1c', top: '#b3a25c', top2: '#9c8c4a' });
  def(244378, { fly: 1, h: 1.02, thx: [0.62, 0.62, 0.68], thxCol: '#1b171a', abd: [0.5, 0.42, 1.55], droop: 0.12, abdShape: [[0, 0.5], [0.1, 0.9], [0.3, 1], [0.6, 0.84], [0.85, 0.5], [1, 0.08]], head: [0.5, 0.42, 0.22], headCol: '#e8dfc0', eyes: [0.33, 0.12, 0.14, 0.31, 0.72, 1.1, 0.8], eyeCol: '#1c1418', ant: '#17131a', beak: 0.42, wing: '#b08a50', wingA: 0.55, wingL: 1.9, wingW: 0.27, rest: 1.2, legCol: '#1d181b', legR: 0.11, legs: [[0.55, 1.05, 1.25, 0.45], [0, 1.35, 0.1, 0.45], [-0.5, 1.3, -1.25, 0.5]], legFur: [100, 0.16, '#2a2226', 1], noOcelli: 1, act: 'fly', spec: 0.15,
    belly: P => { P.fill('#1b171a').grad('#1b171a', '#e8a01c', 0.3, 0.6); }, fur: [['t', 440, 0.2, (x, v, y) => v < 0.3 && y > 0 ? '#f0d070' : F(x) > 0.75 ? '#e6dcb8' : '#1f1a1d'], ['a', 420, 0.16, (x, v) => v > 0.42 ? '#f5ae1c' : '#1f1a1d'], ['h', 170, 0.24, '#f4ecd0', [0.5, 1], [0.45, 0.98]]], side: '#e8a01c', top: '#a59a62', top2: '#8f8450' });
  def(295091, { fly: 1, h: 1.02, thx: [0.44, 0.46, 0.56], thxCol: (x, v, y) => y < -0.2 ? '#c9ccb4' : F(x) < 0.3 ? '#4a5a34' : '#7a7a54', scut: '#5a6a44', abd: [0.36, 0.34, 1.3], droop: 0.14, abdShape: [[0, 0.55], [0.1, 0.9], [0.4, 1], [0.75, 0.86], [0.93, 0.6], [1, 0.1]], head: [0.42, 0.42, 0.2], headCol: '#c9c2a0', eyes: [0.25, 0.06, 0.13, 0.33, 0.75, 1.15, 0.75], eyeCol: '#8a3a30', eyeSheen: '#4fd08a', noOcelli: 1, ant: '#2a1c18', wing: '#8a8274', wingA: 0.5, wingL: 1.85, wingW: 0.29, rest: 1.3, legCol: '#3a3c30', legR: 0.052, legs: [[0.5, 0.95, 1.2, 0.55], [0, 1.35, 0.1, 0.6], [-0.5, 1.4, -1.5, 0.75]], legFur: [30, 0.12, '#1d1a18', 1], spec: 0.75, gloss: 34, sheen: '#3ad0a0', act: 'rear',
    belly: P => { P.fill('#2c8a6a'); for (const y of [0.18, 0.36, 0.54, 0.7]) P.poly('#16201c', [[0.5, y], [1, y], [1, y + 0.05], [0.5, y + 0.05]]); P.poly('#cfe0d0', [[0.84, 0.1], [1, 0.1], [1, 0.8], [0.86, 0.7]]); }, side: '#2f9a7c', top: '#cdb68a', top2: '#b59e72' });
})();
