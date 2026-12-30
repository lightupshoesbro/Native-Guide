/* 3D models for the bag: the six items and the three trail caches (Roman, Dec 30 2026).
   Same look as the species models (m3d/kit.js: chunky shapes, painted colors, three-step shading, ink line).
   Loaded only while a cache is being opened. The pictures in bag/ are renders of these same models.
   NGBag3D.item(key) and NGBag3D.cache(tier, element) return { group, ... }; NGBag3D.stage(canvas) sets up lights and a camera. */
(function () {
  const K = window.Species3D.K, { V, C, lerp, smooth, mix, TAU, rng, curve, paint, mesh, skin, sheet, limb, ball, at, join } = K;
  const INK = '#33211c';
  const grain = (a, b, s = 1) => { const A = C(a), B = C(b); return (u, v, p) => mix(A, B, 0.5 + 0.5 * Math.sin(p.y * 26 * s + Math.sin(p.x * 3.1 + p.z * 2) * 1.6 + p.z * 9)); };
  // a box with rounded edges; col is a color or fn(u, v, point)
  function rbox(w, h, d, r, col, n = 5) {
    const g = new THREE.BoxGeometry(w, h, d, Math.max(4, n), Math.max(4, n), Math.max(4, n)); g.deleteAttribute('uv');
    const p = g.attributes.position, N = g.attributes.normal, cs = [], q = V(0, 0, 0), i0 = V(0, 0, 0), hx = w / 2, hy = h / 2, hz = d / 2; r = Math.min(r, hx, hy, hz);
    // pull the grid lines next to each edge into the corner, so the rounding has points to work with
    const S = (x, H) => { const s = Math.sign(x), a = Math.abs(x) / H; return s * (a > 0.999 ? H : a > 0.45 ? H - r * (1 - a) / 0.55 : a / 0.45 * (H - r)); };
    for (let i = 0; i < p.count; i++) {
      q.set(S(p.getX(i), hx), S(p.getY(i), hy), S(p.getZ(i), hz));
      i0.set(Math.min(hx - r, Math.max(r - hx, q.x)), Math.min(hy - r, Math.max(r - hy, q.y)), Math.min(hz - r, Math.max(r - hz, q.z)));
      const dir = q.clone().sub(i0); if (dir.lengthSq() < 1e-9) dir.set(N.getX(i), N.getY(i), N.getZ(i)); dir.normalize(); q.copy(i0).addScaledVector(dir, r);
      p.setXYZ(i, q.x, q.y, q.z); N.setXYZ(i, dir.x, dir.y, dir.z); const c = col.isColor ? col : col(0, 0, q); cs.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); return g;
  }
  const flat = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = C(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  const ring = (R, r, c, sx = 1) => flat(new THREE.TorusGeometry(R, r, 14, 56).scale(1, 1, sx), c);
  const turned = (prof, col, n = 40) => { const x = curve(prof.map((p, i) => [i / (prof.length - 1), p[0]])), y = curve(prof.map((p, i) => [i / (prof.length - 1), p[1]])); return skin((u, v) => { const a = u * TAU, k = Math.max(0.0008, x(v)); return V(Math.cos(a) * k, y(v), -Math.sin(a) * k); }, n, prof.length * 5, col); };
  const M = { mat: () => paint({ rimK: 0.16 }), wood: () => paint({ spec: 0.12, gloss: 18, rimK: 0.14 }), brass: () => paint({ spec: 0.75, gloss: 34, sheen: '#fff0b0', sheenK: 0.25, rimK: 0.3 }), wet: () => paint({ spec: 0.8, gloss: 46, rimK: 0.3 }) };
  const clear = (c, o) => { const m = new THREE.MeshToonMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); return m; };

  // a leaf with a midrib; kind picks the outline
  function leafGeo(kind, c1, c2, L = 1) {
    const w = kind === 'willow' ? curve([[0, .02], [.2, .1], [.5, .14], [.85, .06], [1, .01]]) : kind === 'round' ? curve([[0, .05], [.2, .32], [.5, .42], [.85, .26], [1, .03]]) : curve([[0, .03], [.12, .2], [.4, .36], [.7, .3], [.92, .12], [1, .02]]);
    const teeth = kind === 'oak' ? 0.2 : 0;
    const geo = sheet((u, v) => { const q = u * 2 - 1, t = 1 + teeth * Math.max(0, Math.cos(v * TAU * 4.5)) * smooth(.6, 1, Math.abs(q)) * smooth(1, .9, v); return V(q * w(v) * t * L, (.1 - .3 * q * q * w(v) - .3 * (v - .5) ** 2) * L, (v * 1.15 - .57) * L); }, 10, 24, .035,
      (u, v) => mix(C(c1), C(c2), Math.max(smooth(.1, .02, Math.abs(u - .5)), smooth(.8, 1, Math.cos((v - Math.abs(u - .5) * .5) * 38)) * .5)), C(c2));
    return join([geo, limb([V(0, .02 * L, -.55 * L), V(.02, .02 * L, -.7 * L), V(.06 * L, .05 * L, -.84 * L)], [.024 * L, .02 * L, .024 * L], C(c2), { nu: 6 })]);
  }
  function acorn(s = 1, nut = '#c07a34', nut2 = '#7b431f', cap = '#a98a62', shiny) {
    const g = new THREE.Group();
    g.add(mesh(turned([[.001, -.62], [.07, -.56], [.3, -.36], [.38, -.05], [.36, .12], [.001, .14]], (u, v) => mix(C(nut2), C(nut), v * 1.3)), shiny ? M.brass() : M.wet(), INK, .02));
    g.add(mesh(skin((u, v) => { const a = u * TAU, R = curve([[0, .02], [.3, .3], [.75, .45], [.92, .45], [1, .36]])(v) + .02 * Math.sin(a * 11 + v * 9) * Math.sin(v * 24); return V(Math.cos(a) * R, .4 - v * .42, -Math.sin(a) * R); }, 40, 18, C(cap)), shiny ? M.brass() : M.mat(), INK, .02));
    g.add(mesh(limb([V(0, .36, 0), V(.02, .5, 0), V(.08, .6, 0)], [.055, .045, .06], C('#6d4a2c'), { nu: 8 }), M.mat(), INK, .016));
    g.scale.setScalar(s); return g;
  }
  const berry = (r, c) => { const g = new THREE.Group(); g.add(mesh(ball(r, C(c), 1, .95, 1, 18), M.wet(), INK, .016)); g.add(mesh(at(ball(r * .24, C('#4a2a20'), 1, .4, 1, 8), 0, r * .93, 0), M.mat(), null)); return g; };
  const put = (o, x, y, z, rx = 0, ry = 0, rz = 0, s) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); if (s) o.scale.multiplyScalar(s); return o; };

  /* ================= the six items ================= */
  const ITEMS = {
    // a naturalist's magnifier: turned oak handle, brass collar and rim, thick glass
    lens() {
      const G = new THREE.Group(), g = new THREE.Group(); G.add(g);
      g.add(mesh(ring(.72, .12, '#e2ae45', 1.25), M.brass(), INK, .022));
      g.add(mesh(ring(.585, .035, '#a8752a', 1.6), M.brass(), null));
      const glass = new THREE.Mesh(new THREE.SphereGeometry(.62, 40, 20).scale(1, 1, .16), clear('#bfeaf2', .5)); glass.renderOrder = 2; g.add(glass);
      const sh = new THREE.Shape(); sh.absarc(0, 0, .46, 2.0, 3.0, false); sh.absarc(0, 0, .33, 3.0, 2.0, true);
      const hl = new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .92 })); hl.position.z = .13; hl.renderOrder = 3; g.add(hl);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(.06, 16), hl.material); dot.position.set(-.2, -.36, .13); dot.position.set(-.41, -.02 - .03, .13); dot.renderOrder = 3; g.add(dot);
      g.add(mesh(at(turned([[.001, .16], [.13, .15], [.15, .08], [.12, 0], [.15, -.08], [.14, -.16], [.001, -.17]], C('#e2ae45')), 0, -.94, 0), M.brass(), INK, .02));
      g.add(mesh(at(turned([[.001, 0], [.12, -.01], [.13, -.12], [.19, -.35], [.17, -.55], [.15, -.68], [.2, -.86], [.12, -.98], [.001, -1]], grain('#9a5f36', '#7c4727', .6)), 0, -1.06, 0), M.wood(), INK, .02));
      const lf = mesh(leafGeo('round', '#6fb04a', '#cfe58a', .5), M.mat(), INK, .014); put(lf, .24, -.98, .16, 1.2, .6, .4); g.add(lf);
      g.rotation.z = .72; g.position.set(-.38, .33, 0); return G;
    },
    // a stitched cloth pouch, open at the top, full of acorns, berries and seeds
    mix() {
      const G = new THREE.Group(); const cloth = C('#5f9a6b'), dk = C('#467a55'), lt = C('#f2e3bd');
      G.add(mesh(skin((u, v) => { const a = u * TAU, R = curve([[0, .02], [.08, .5], [.3, .86], [.55, .82], [.75, .56], [.84, .5], [1, .68]])(v) * (1 + (.05 * Math.sin(a * 9) + .02 * Math.sin(a * 5 + 1)) * smooth(.45, .95, v)); return V(Math.cos(a) * R, -.95 + v * 1.42 + .05 * Math.sin(a * 9) * smooth(.88, 1, v), -Math.sin(a) * R * .92); }, 90, 40, (u, v) => v > .955 ? lt : mix(cloth, dk, .5 * smooth(.4, 1, Math.sin(u * TAU * 9 + 2.4)) * smooth(.5, .85, v) + .35 * smooth(.25, 0, v)), true), paint({ rimK: .2, double: true }), INK, .022));
      const band = mesh(ring(.535, .07, '#d9a04e', 1.1), M.mat(), INK, .018); put(band, 0, .22, 0, Math.PI / 2); band.scale.y = .93; G.add(band);
      const bow = new THREE.Group(); for (const s of [1, -1]) { bow.add(mesh(limb([V(0, 0, 0), V(s * .2, .14, .04), V(s * .32, .02, .05), V(s * .18, -.06, .04), V(0, 0, 0)], [.045, .05, .05, .05, .04], C('#d9a04e'), { nu: 8 }), M.mat(), INK, .014)); bow.add(mesh(limb([V(0, 0, 0), V(s * .1, -.16, .06), V(s * .14, -.34, .04)], [.045, .042, .05], C('#d9a04e'), { nu: 8 }), M.mat(), INK, .014)); } put(bow, .06, .2, .56); G.add(bow);
      // the stitched leaf patch
      const patch = mesh(leafGeo('round', '#f2e3bd', '#cbb27c', .62), M.mat(), INK, .012); put(patch, -.02, -.34, .82, 1.34, 0, .5); G.add(patch);
      G.add(mesh(at(ball(.52, C('#5b3b28'), 1, .3, .92, 20), 0, .36, 0), M.mat(), null));
      G.add(put(acorn(.52), -.24, .66, .12, .3, .4, .45)); G.add(put(acorn(.46, '#cf8a40'), .2, .72, -.18, -.3, 1, -.5));
      G.add(put(berry(.19, '#c8322f'), .3, .58, .22)); G.add(put(berry(.17, '#d8433a'), .02, .6, .36)); G.add(put(berry(.15, '#3f57a8'), -.42, .5, .2)); G.add(put(berry(.17, '#4663bb'), .02, .74, .06));
      for (const [x, y, z, r] of [[.44, .5, -.02, .4], [-.12, .56, .42, -.6], [-.1, .8, -.1, 1]]) G.add(put(mesh(ball(.13, (u, v, p) => Math.sin(p.x * 60) > .1 ? C('#fff3d6') : C('#4b3a34'), .62, 1, .45, 14), M.mat(), INK, .012), x, y, z, .4, r, r));
      return G;
    },
    // a brass trail compass with a leaf for a needle
    compass() {
      const G = new THREE.Group(), g = new THREE.Group(); G.add(g);
      g.add(mesh(turned([[.001, -.22], [.7, -.22], [.9, -.16], [.95, 0], [.93, .14], [.84, .2], [.76, .14], [.74, .06], [.001, .06]], (u, v) => v > .86 ? C('#f6ecd0') : v > .7 ? C('#c98f33') : mix(C('#c98f33'), C('#eabb55'), v * 1.5), 64), M.brass(), INK, .024));
      const face = document.createElement('canvas'); face.width = face.height = 256; const x = face.getContext('2d'); x.fillStyle = '#f7efd6'; x.fillRect(0, 0, 256, 256); x.translate(128, 128);
      x.strokeStyle = '#7d9a6a'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 88, 0, 7); x.stroke();
      for (let i = 0; i < 16; i++) { x.save(); x.rotate(i * Math.PI / 8); x.fillStyle = i % 4 ? '#a9bd8f' : '#3e6b47'; x.fillRect(-3, -118, i % 4 ? 5 : 8, i % 4 ? 14 : 24); x.restore(); }
      x.fillStyle = '#c9d8ae'; for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.beginPath(); x.moveTo(0, -72 + (i % 2) * 22); x.lineTo(13, -14); x.lineTo(-13, -14); x.fill(); x.restore(); }
      const t = new THREE.CanvasTexture(face); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const disc = new THREE.Mesh(new THREE.CircleGeometry(.755, 48), new THREE.MeshToonMaterial({ map: t })); disc.rotation.x = -Math.PI / 2; disc.position.y = .075; g.add(disc);
      const nd = new THREE.Group(); const A = mesh(leafGeo('willow', '#d2452f', '#ff9a6b', .62), M.mat(), INK, .013); A.position.z = -.33; A.rotation.y = Math.PI; nd.add(A); const B = mesh(leafGeo('willow', '#3f8a52', '#b9dc8d', .62), M.mat(), INK, .013); B.position.z = .33; nd.add(B); nd.add(mesh(at(ball(.09, C('#eabb55'), 1, .8, 1, 14), 0, .06, 0), M.brass(), INK, .012)); nd.position.y = .14; nd.rotation.y = -.55; g.add(nd);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(.78, 36, 12, 0, TAU, 0, Math.PI / 2).scale(1, .22, 1), clear('#d8f3f5', .22)); gl.position.y = .16; gl.renderOrder = 2; g.add(gl);
      const loop = mesh(ring(.2, .055, '#d9a441'), M.brass(), INK, .018); put(loop, 0, 0, -1.2, Math.PI / 2); g.add(loop); g.add(mesh(at(turned([[.001, -.11], [.12, -.1], [.12, .1], [.001, .11]], C('#eabb55'), 20), 0, 0, -.98, Math.PI / 2), M.brass(), INK, .016));
      g.rotation.set(.92, 0, .12, 'YXZ'); g.position.y = -.02; G.userData.needle = nd; return G;
    },
    // a twig nest lined with moss, warm enough to hurry an egg or seed along
    nest() {
      const G = new THREE.Group(), r = rng(41), tw = [], cols = ['#8a5f3c', '#a77a4c', '#6e4a31', '#b98f5e'];
      for (let i = 0; i < 54; i++) { const ly = i % 6, a0 = r() * TAU, R = .62 + ly * .055 + (r() - .5) * .07, y = -.46 + ly * .1 + (r() - .5) * .05, len = .9 + r() * .8, pts = []; for (let j = 0; j <= 4; j++) { const a = a0 + len * (j / 4 - .5), out = j === 0 || j === 4 ? .07 + r() * .07 : 0; pts.push(V(Math.cos(a) * (R + out), y + (r() - .5) * .06, Math.sin(a) * (R + out))); } tw.push(limb(pts, [.03, .045, .048, .045, .028], C(cols[i % 4]), { nu: 6, nv: 12 })); }
      G.add(mesh(join(tw), M.wood(), INK, .013));
      G.add(mesh(turned([[.001, -.58], [.5, -.54], [.72, -.3], [.78, -.02], [.6, -.02], [.001, -.1]], C('#6e4a31')), M.wood(), INK, .016));
      const moss = (x, y, z, s, seed) => { const q = rng(seed), P = [q() * 6, q() * 6]; return at(skin((u, v) => { const a = u * TAU, p = v * Math.PI, k = 1 + .1 * Math.sin(a * 5 + P[0]) * Math.sin(p * 4 + P[1]) + .05 * Math.sin(a * 11 + p * 9); return V(Math.cos(a) * Math.sin(p) * s * k, Math.cos(p) * s * .62 * k, -Math.sin(a) * Math.sin(p) * s * k); }, 26, 16, (u, v, p) => mix(C('#4f8f3a'), C('#a5d05c'), smooth(-.1, .3, p.y / s + .12 * Math.sin(p.x * 40) * Math.sin(p.z * 37)))), x, y, z); };
      G.add(mesh(join([moss(0, -.02, 0, .5, 3), moss(-.4, .08, .2, .3, 5), moss(.42, .1, .12, .28, 7), moss(.05, .08, .44, .27, 9), moss(-.2, .1, -.42, .3, 11), moss(.34, .1, -.34, .27, 15), moss(-.52, .06, -.14, .24, 19)]), M.mat(), INK, .016));
      // two tiny moss capsules, a downy feather and a daisy
      for (const [x, z, h] of [[-.34, .1, .34], [-.2, .24, .26], [.36, -.05, .3]]) { G.add(mesh(limb([V(x, .16, z), V(x + .02, .16 + h * .6, z), V(x + .07, .16 + h, z + .02)], [.016, .014, .012], C('#b5552f'), { nu: 6 }), M.mat(), null)); G.add(mesh(at(ball(.05, C('#d98b3a'), .8, 1.3, .8, 10), x + .08, .19 + h, z + .02), M.mat(), INK, .01)); }
      const fe = mesh(sheet((u, v) => { const q = u * 2 - 1, w = curve([[0, .01], [.2, .1], [.55, .17], [.88, .1], [1, .015]])(v) * (1 + .1 * Math.sin(v * 50)); return V(q * w, .12 * Math.sin(v * 2.4) - q * q * w * .3, v * .95 - .45); }, 8, 26, .025, (u, v) => mix(C('#fdf7ea'), C('#c9b69a'), Math.max(smooth(.12, .02, Math.abs(u - .5)), .5 * smooth(.3, 0, v))), C('#efe3cd')), M.mat(), INK, .012); put(fe, .3, .36, .3, .75, .95, .1); fe.scale.setScalar(1.15); const o = new THREE.Group(); G.scale.setScalar(1.32); G.rotation.x = .5; G.position.y = .1; o.add(G);
      G.add(fe); return o;
    },
    // a slab of wild honeycomb, half capped, dripping
    comb() {
      const G = new THREE.Group(), g = new THREE.Group(); G.add(g); const R = .29, dx = R * Math.sqrt(3), cells = [];
      for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) { const x = (q + (r & 1) * .5) * dx, y = r * R * 1.5; if (Math.hypot(x * .95, y) < .98 && !(r === 2 && q === 1) && !(r === -2 && q === -1)) cells.push([x, y, r * 7 + q]); }
      const hex = (rad, d, bev) => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 1 }); };
      const rim = () => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * .97, Math.sin(a) * R * .97); } const h = new THREE.Path(); for (let i = 5; i >= 0; i--) { const a = Math.PI / 6 + i * Math.PI / 3; h[i < 5 ? 'lineTo' : 'moveTo'](Math.cos(a) * R * .7, Math.sin(a) * R * .7); } s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: .4, bevelEnabled: true, bevelSize: .022, bevelThickness: .03, bevelSegments: 2 }); };
      const plain = (geo, m, ink, w) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
      const wax = new THREE.MeshToonMaterial({ color: '#f0b23c' }), waxD = new THREE.MeshToonMaterial({ color: '#c57f1e' }), hon = paint({ spec: .95, gloss: 40, rimK: .35, glow: .1 }), cap = new THREE.MeshToonMaterial({ color: '#f9d985' });
      const back = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
      for (const [x, y, i] of cells) { const o = plain(rim(), wax); o.position.set(x, y, -.2); g.add(o); const b = plain(hex(R * .97, .16, .02), waxD); b.position.set(x, y, -.24); g.add(b); const k = plain(hex(R * 1.04, .5, .03), back); k.position.set(x, y, -.27); k.castShadow = false; g.add(k); const f = plain(hex(R * .7, .1, .01), waxD); f.position.set(x, y, -.1); g.add(f);
        if ([0, 7, -7, 1, 6, 15].includes(i)) { const h = mesh(at(ball(R * .72, C('#ffa51f'), 1, 1, .5, 18), x, y, .1), hon, null); g.add(h); } else if ([-1, 14, -13, 8, -6].includes(i)) { const c = plain(hex(R * .66, .06, .04), cap); c.position.set(x, y, .13); g.add(c); } }
      // honey running down the front and hanging in a drop
      g.add(mesh(limb([V(.05, .12, .24), V(.06, -.2, .29), V(.04, -.55, .3), V(.05, -.85, .24), V(.05, -1.1, .12), V(.05, -1.28, .1)], [.12, .12, .1, .09, .07, .13], C('#ffab26'), { nu: 14, nv: 40, cap: .1 }), hon, '#8a4a10', .014));
      g.add(mesh(limb([V(-.5, -.3, .24), V(-.5, -.6, .27), V(-.5, -.82, .22), V(-.5, -.95, .16)], [.08, .08, .06, .1], C('#ffab26'), { nu: 12, nv: 24, cap: .12 }), hon, '#8a4a10', .012));
      // a small orange blossom
      const fl = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = mesh(at(ball(.17, C('#fffaf0'), .72, .3, 1, 12), 0, 0, .19), M.mat(), INK, .012); p.rotation.y = i * TAU / 5; fl.add(p); } fl.add(mesh(at(ball(.1, C('#f2b71f'), 1, .8, 1, 12), 0, .05, 0), M.mat(), INK, .012)); put(fl, .56, .62, .36, 1.2, .3, 0); g.add(fl); const lf = mesh(leafGeo('round', '#5d9c44', '#c4de88', .55), M.mat(), INK, .014); put(lf, .9, .8, .16, 1.1, 1.1, 0); g.add(lf);
      g.rotation.set(-.08, -.42, .06); g.position.y = .12; return G;
    },
    // a drop of fossil resin with an ant inside
    amber() {
      const G = new THREE.Group(); const shape = (k, dz = 1) => skin((u, v) => { const a = u * TAU, p = v * Math.PI, R = Math.sin(p) * (.8 - .16 * Math.cos(p)) * (1 + .03 * Math.sin(a * 3 + 1)), y = Math.cos(p) * 1.02 + .16 * smooth(.35, 0, v); return V(Math.cos(a) * R * k, y * k, -Math.sin(a) * R * k * dz); }, 48, 34, (u, v, p) => mix(C('#ff9a1c'), C('#ffd25a'), smooth(-.9, .9, p.y * .7 + p.x * .4)));
      const out = new THREE.Mesh(shape(1.035, .72), new THREE.MeshBasicMaterial({ color: '#7a3a0c', side: THREE.BackSide })); G.add(out);
      const core = new THREE.Mesh(shape(.985, .7), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })); G.add(core);
      // the ant
      const ant = new THREE.Group(), an = C('#3a1a0e'), am = () => paint({ spec: .3, gloss: 24, rimK: .3, rim: '#ffb84a' });
      ant.add(mesh(join([at(ball(.13, an, 1, .95, 1.05, 16), 0, .34, 0), at(ball(.1, an, .85, 1.35, .9, 14), 0, .12, 0), at(ball(.045, an, 1, 1, 1, 8), 0, -.04, 0), at(ball(.17, an, .95, 1.3, .95, 16), 0, -.25, 0)]), am(), null));
      const legs = []; for (const s of [1, -1]) { for (const [y0, y1, y2] of [[.18, .34, .5], [.12, .12, .02], [.06, -.08, -.34]]) legs.push(limb([V(s * .06, y0, 0), V(s * .24, y1 + .04, .05), V(s * .4, y2, .02)], [.022, .022, .012], an, { nu: 6 })); legs.push(limb([V(s * .05, .44, .03), V(s * .13, .58, .06), V(s * .25, .62, .06)], [.016, .015, .013], an, { nu: 5 })); } ant.add(mesh(join(legs), am(), null)); put(ant, .04, -.12, .1, 0, 0, -.42, 1.02); G.add(ant);
      const skinM = new THREE.MeshToonMaterial({ color: '#ffb02e', transparent: true, opacity: .34, depthWrite: false }); const sk = new THREE.Mesh(shape(1, .72), skinM); sk.renderOrder = 2; G.add(sk);
      // bubbles and highlights
      for (const [x, y, s] of [[-.34, -.5, .05], [.36, .2, .04], [.3, -.48, .06], [-.2, .62, .035]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: .75 })); b.position.set(x, y, .34); b.renderOrder = 3; G.add(b); }
      const w = new THREE.MeshBasicMaterial({ color: '#fffbe8', transparent: true, opacity: .9 }); const hs = mesh(limb([V(-.5, .28, .42), V(-.42, .56, .4), V(-.24, .8, .32)], [.05, .085, .04], C('#fffbe8'), { nu: 10, nv: 18 }), w, null); hs.renderOrder = 4; hs.castShadow = false; G.add(hs); const h2 = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), w); h2.position.set(-.56, .1, .42); h2.renderOrder = 4; G.add(h2);
      G.rotation.z = -.16; return G;
    },
  };

  /* ================= the trail cache =================
     A plank chest somebody tucked under the leaves. An acorn holds the lid shut. Tiers change the fittings, habitats change the ground and leaves. */
  const TIER = { 1: { a: '#b27a48', b: '#8f5c33', lid: '#bd8550', lid2: '#97633a', band: '#8a6f4d', band2: '#c9a877', nut: '#c07a34', nut2: '#7b431f', cap: '#8f7350' },
    2: { a: '#8f6a4e', b: '#6f4f3a', lid: '#99735a', lid2: '#775541', band: '#aab6c2', band2: '#e6edf3', nut: '#dfe7ee', nut2: '#8e9cab', cap: '#aab6c2' },
    3: { a: '#8a4f33', b: '#6b3a26', lid: '#96573a', lid2: '#70402a', band: '#e2a92f', band2: '#ffe08a', nut: '#ffd45e', nut2: '#c98a1c', cap: '#e2a92f' } };
  const LAND = { M: ['#8fb552', '#6f9743', '#8a6a48', 'round', ['#8cbb4f', '#d9b04a', '#b9cf6a']], S: ['#b9a36a', '#94824f', '#8d6b4a', 'willow', ['#9db08a', '#c98a5a', '#7f9a6c']], W: ['#7a5a42', '#5f4634', '#6b8a48', 'oak', ['#c98a45', '#4f7f3c', '#b0603a']], R: ['#7fa77a', '#5c8763', '#7a6a55', 'willow', ['#7fb35a', '#e0c050', '#a9c86a']], G: ['#a08668', '#83694f', '#7d7568', 'oak', ['#b98a55', '#8f9a5a', '#a5673a']] };
  function cache(tier, el) {
    const G = new THREE.Group(), T = TIER[tier] || TIER[1], L = LAND[el] || LAND.W, chest = new THREE.Group(), lid = new THREE.Group(), r = rng(tier * 31 + 7);
    const W = 2.3, D = 1.5, H = .95, fit = () => tier === 1 ? M.mat() : M.brass(), wood = grain(T.a, T.b), woodL = grain(T.lid, T.lid2);
    const ground = K.puck(2.35, L[0], L[1], L[2], tier * 5 + 3); ground.position.y = 0; G.add(ground);
    // body: three planks each side, on corner posts
    const pl = []; for (let i = 0; i < 3; i++) { const y = .17 + i * .31, j = (r() - .5) * .03; pl.push(at(rbox(W, .3, .14, .05, wood), j, y, D / 2 - .07), at(rbox(W, .3, .14, .05, wood), -j, y, -D / 2 + .07), at(rbox(.14, .3, D - .1, .05, wood), W / 2 - .06, y, 0), at(rbox(.14, .3, D - .1, .05, wood), -W / 2 + .06, y, 0)); }
    chest.add(mesh(join(pl), M.wood(), INK, .02));
    const dark = new THREE.Mesh(new THREE.BoxGeometry(W - .22, .1, D - .2), new THREE.MeshBasicMaterial({ color: '#2a1712' })); dark.position.y = .1; chest.add(dark);
    const posts = []; for (const x of [1, -1]) for (const z of [1, -1]) posts.push(at(rbox(.26, H + .12, .26, .07, tier === 1 ? grain('#8a5c37', '#6d4527') : C(T.band)), x * (W / 2 - .06), H / 2, z * (D / 2 - .06))); chest.add(mesh(join(posts), fit(), INK, .02));
    if (tier > 1) { const riv = []; for (const x of [1, -1]) for (const y of [.14, .48, .82]) riv.push(at(ball(.055, C(T.band2), 1, 1, .7, 10), x * (W / 2 - .06), y, D / 2 + .075)); chest.add(mesh(join(riv), fit(), INK, .01)); }
    // lid: seven slats round a half barrel, end boards, two bands. It turns on the back edge
    lid.position.set(0, H, -D / 2 + .05); const mid = D / 2 - .05, hy = .72, sl = [];
    for (let i = 0; i < 7; i++) { const a = Math.PI * (i + .5) / 7; sl.push(at(rbox(W + .04, .13, .36, .045, woodL), 0, Math.sin(a) * hy * .86 + .06, mid - Math.cos(a) * (D / 2 - .03), a - Math.PI / 2 > 0 ? (a - Math.PI / 2) * .92 : (a - Math.PI / 2) * .92)); }
    lid.add(mesh(join(sl), M.wood(), INK, .02));
    const end = x => at(skin((u, v) => { const a = u * TAU, s = Math.sin(a), k = Math.min(1, v * 1.4) * (v > .72 ? 1 : 1); const rr = v < .4 ? v / .4 : v > .6 ? (1 - v) / .4 : 1; return V((v < .5 ? -1 : 1) * .06 * 1, (s > 0 ? s * hy * .86 : s * .04) * rr + .05, Math.cos(a) * (D / 2 - .06) * rr); }, 40, 14, woodL), x, 0, mid); lid.add(mesh(join([end(W / 2 - .06), end(-W / 2 + .06)]), M.wood(), INK, .016));
    const band = x => { const P = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; P.push(V(x, Math.sin(a) * (hy * .86 + .09) + .05, mid - Math.cos(a) * (D / 2 + .075))); } return limb(P, P.map(() => .05), C(T.band), { nu: 12, nv: 44, flat: 2.5, up: V(1, 0, .01), cap: .03 }); };
    if (tier === 1) { // rope, wound twice
      const rope = []; for (const x of [-.68, .68]) for (const o of [-.055, .055]) { const P = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; P.push(V(x + o, Math.sin(a) * (hy * .86 + .08) + .05, mid - Math.cos(a) * (D / 2 + .06))); } rope.push(limb(P, P.map(() => .055), (u, v) => Math.sin(v * 150 + u * TAU) > 0 ? C('#d9bd8c') : C('#b8965f'), { nu: 10, nv: 90, up: V(1, 0, .01), cap: .03 })); } lid.add(mesh(join(rope), M.mat(), INK, .013));
    } else { lid.add(mesh(join([band(-.68), band(.68)]), fit(), INK, .017)); const rv = []; for (const x of [-.68, .68]) for (const a of [.5, 1.15, 1.9]) rv.push(at(ball(.05, C(T.band2), 1, 1, 1, 10), x, Math.sin(a) * (hy * .86 + .13) + .05, mid + Math.cos(a) * (D / 2 + .115))); lid.add(mesh(join(rv), fit(), INK, .01)); }
    chest.add(lid);
    // the acorn latch
    const plate = mesh(at(rbox(.46, .5, .1, .05, C(T.band)), 0, .74, D / 2 + .05), fit(), INK, .018); chest.add(plate);
    const latch = acorn(.62, T.nut, T.nut2, T.cap, tier > 1); latch.position.set(0, .84, D / 2 + .22); chest.add(latch);
    // moss, mushrooms and (gold) poppies that have grown on it
    const mossy = (x, y, z, s, k) => at(skin((u, v) => { const a = u * TAU, p = v * Math.PI, q = 1 + .12 * Math.sin(a * 5 + k) * Math.sin(p * 4) + .05 * Math.sin(a * 11 + k); return V(Math.cos(a) * Math.sin(p) * s * q, Math.cos(p) * s * .5 * q, -Math.sin(a) * Math.sin(p) * s * q); }, 22, 14, (u, v, p) => mix(C('#4a8638'), C('#9ccb58'), smooth(-.05, .3, p.y / s + .1 * Math.sin(p.x * 50) * Math.sin(p.z * 47)))), x, y, z);
    lid.add(mesh(join([mossy(-.98, .6, mid - .2, .3, 1), mossy(-.74, .72, mid + .02, .24, 2), mossy(-1.0, .42, mid + .34, .2, 3), mossy(.95, .5, mid - .42, .22, 5)]), M.mat(), INK, .014)); chest.add(mesh(join([mossy(1.18, .06, .62, .3, 4), mossy(-1.2, .05, .35, .28, 6), mossy(-.9, .03, .86, .24, 8)]), M.mat(), INK, .014));
    const shroom = (x, y, z, s, par, tilt = 0) => { const g = new THREE.Group(); g.add(mesh(turned([[.001, 0], [.09, 0], [.075, .15], [.07, .32], [.001, .33]], C('#fbf0dc'), 14), M.mat(), INK, .012)); g.add(mesh(at(turned([[.001, .2], [.13, .165], [.24, .04], [.23, 0], [.1, .01], [.001, .02]], (u, v) => v > .6 ? C('#f6dfc2') : C('#d0503a'), 20), 0, .28, 0), M.wet(), INK, .013)); g.add(mesh(join([[.08, .455, .07], [-.1, .43, .05], [.02, .45, -.1], [-.02, .41, .16]].map(([a, b, c]) => at(ball(.03, C('#fff7ea'), 1, .6, 1, 8), a, b, c))), M.mat(), null)); put(g, x, y, z, 0, 0, tilt, s); par.add(g); };
    shroom(1.42, .02, .78, 1.15, chest); shroom(1.66, .02, .5, .8, chest, -.2); if (tier !== 2) shroom(-1.0, .68, mid - .2, .75, lid, .25);
    const poppy = (x, y, z, s, par, ry) => { const g = new THREE.Group(); g.add(mesh(limb([V(0, 0, 0), V(.03, .22, 0), V(0, .42, .03)], [.025, .022, .02], C('#6aa04a'), { nu: 6 }), M.mat(), null)); for (let i = 0; i < 4; i++) { const p = mesh(at(ball(.15, (u, v, q) => mix(C('#f59a1c'), C('#ffc832'), smooth(0, .3, q.y + .15)), 1, 1.05, .28, 12), 0, .13, .11, .35), M.mat(), INK, .011); p.position.y = .42; p.rotation.y = i * TAU / 4; g.add(p); } put(g, x, y, z, .1, ry, .05, s); par.add(g); };
    if (tier === 3) { poppy(-1.5, 0, .86, 1.15, chest, 0); poppy(-1.75, 0, .5, .95, chest, 1); poppy(-1.25, 0, 1.12, .8, chest, 2); } if (tier === 2) for (const [x, z, a] of [[-1.55, .7, .3], [-1.75, .4, 1.4], [-1.35, 1.0, -.5]]) { const f = mesh(leafGeo('willow', '#5f9a55', '#b9d98a', .95), M.mat(), INK, .013); put(f, x, .32, z, -1.0, a, 0); chest.add(f); }
    G.add(chest);
    // the leaf pile
    const leaves = [], N = 20, lm = M.mat(); const LG = L[4].map(c => leafGeo(L[3], c, '#' + mix(C(c), C('#fff0c0'), .55).getHexString(), 1)); const inkL = K.mesh(LG[0], lm, INK, .014).children[0].material;
    for (let i = 0; i < N; i++) { const o = new THREE.Group(), m = new THREE.Mesh(LG[i % LG.length], lm); m.castShadow = true; m.add(new THREE.Mesh(LG[i % LG.length], inkL)); o.add(m); const f = i / N; let x, y, z, rx;
      if (i < 9) { x = -1.0 + (i % 5) * .5 + (r() - .5) * .2; const row = i < 5 ? 0 : 1; z = .48 + row * .38 - .1; y = row ? 1.42 : 1.72; rx = row ? .75 : .35; if (row) x += .25; } else { x = -1.45 + (i - 9) * .28 + (r() - .5) * .12; const k = (i - 9) % 2; z = 1.0 + k * .22; y = .42 + k * .1 + r() * .45; rx = 1.0 + r() * .25; }
      put(o, x, y, z, rx, (r() - .5) * 2.2, (r() - .5) * .5); o.scale.setScalar(.88 + r() * .2); G.add(o); leaves.push(o); }
    return { group: G, chest, lid, latch, leaves, ground, tier, open(k) { lid.rotation.x = -k * 1.9; } };
  }

  // lights, camera and renderer shared by the live scene and the pictures
  function stage(canvas, o = {}) {
    const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: !!o.still, powerPreference: 'default' }); gl.setClearColor(0, 0);
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 60);
    sc.add(new THREE.HemisphereLight('#fff6e8', '#a9b98f', 1.6)); const sun = new THREE.DirectionalLight('#fff3dc', 2.3); sun.position.set(-3.2, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .04; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); sc.add(sun); return { gl, sc, cam, sun };
  }
  window.NGBag3D = { items: Object.keys(ITEMS), item: k => ITEMS[k](), cache, stage, leafGeo };
})();
