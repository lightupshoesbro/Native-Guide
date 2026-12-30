/* 3D models for the bag: the items and the three trail caches (Roman, Dec 30 2026).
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
    // a monarch chrysalis: jade green with a gold-beaded band, hanging from a milkweed twig (key kept from the first version, so counts carry over)
    amber() {
      const G = new THREE.Group(), jade = C('#5fc49a'), lt = C('#a9ecc4');
      const prof = curve([[0, .03], [.06, .16], [.16, .42], [.27, .56], [.34, .58], [.5, .55], [.72, .5], [.86, .36], [.95, .17], [1, .02]]);
      const R = (u, v) => prof(v) * (1 + .035 * Math.cos(u * TAU * 2)), Y = v => .84 - v * 1.86;
      G.add(mesh(skin((u, v) => { const a = u * TAU, k = R(u, v) * (1 - .03 * Math.max(0, Math.cos(v * 60)) * smooth(.3, .1, v)); return V(Math.cos(a) * k, Y(v), -Math.sin(a) * k); }, 48, 50, (u, v, p) => mix(jade, lt, smooth(-.5, .5, p.x * -.8 + p.y * .4))), paint({ spec: .6, gloss: 34, rimK: .4, rim: '#e8ffe8' }), INK, .022));
      const beads = [], blk = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, k = R(i / 26, .3); beads.push(at(ball(.062, C('#ffcf3f'), 1, 1, 1, 10), Math.cos(a) * (k + .01), Y(.3), -Math.sin(a) * (k + .01))); }
      G.add(put(mesh(ring(.572, .035, '#2b2320'), M.mat(), null), 0, Y(.3) + .075, 0, Math.PI / 2)); G.add(mesh(join(beads), M.brass(), '#7a4a10', .009));
      const spot = (a, v, r) => { const k = R(a / TAU, v); beads.length = 0; return at(ball(r, C('#ffcf3f'), 1, 1, 1, 12), Math.cos(a) * k, Y(v), Math.sin(a) * k); };
      G.add(mesh(join([spot(1.1, .62, .055), spot(2.05, .62, .055), spot(1.25, .8, .05), spot(1.9, .8, .05), spot(.6, .72, .045), spot(2.55, .72, .045), spot(1.57, .7, .045)]), M.brass(), '#7a4a10', .008));
      G.add(mesh(limb([V(0, .8, 0), V(0, .95, 0), V(.01, 1.06, 0)], [.05, .045, .08], C('#2b2320'), { nu: 8 }), M.mat(), null));
      G.add(mesh(limb([V(-.95, 1.0, 0), V(-.4, 1.12, 0), V(.1, 1.1, 0), V(.6, 1.18, 0), V(.98, 1.1, 0)], [.055, .06, .06, .055, .035], C('#7a9a58'), { nu: 10 }), M.mat(), INK, .018));
      for (const [x, y, rz, s] of [[-.93, .42, -.12, .78], [.98, .5, .12, .74]]) { const l = mesh(leafGeo('willow', '#5f9f4a', '#cde58f', s), M.mat(), INK, .014); put(l, x, y, .06, 1.45, 0, 0); l.rotation.set(Math.PI / 2, 0, 0); const h = new THREE.Group(); h.add(l); h.position.set(x, y, .06); l.rotation.set(Math.PI / 2 - .1, 0, 0); l.position.set(0, 0, 0); h.rotation.z = rz; G.add(h); }
      G.rotation.z = -.05; return G;
    },
    // Cleveland sage: gray-green leaves in pairs and round whorls of violet flowers
    sage() {
      const G = new THREE.Group(); G.add(mesh(limb([V(0, -1.2, 0), V(.05, -.5, 0), V(0, .2, 0), V(.06, .95, 0)], [.06, .055, .05, .035], C('#8a7f66'), { nu: 8 }), M.mat(), INK, .016));
      const lf = (y, s, L, ry = 0) => { const h = new THREE.Group(), l = mesh(leafGeo('round', '#8fae8c', '#d3e2c4', L), M.mat(), INK, .014); l.rotation.set(1.3, Math.PI, 0); l.position.y = L * .62; h.add(l); h.position.set(0, y, .05); h.rotation.z = -s * 1.05; h.rotation.y = ry; G.add(h); };
      for (const s of [1, -1]) { lf(-.95, s, .85); lf(-.5, s, .75); lf(-.12, s, .5); }
      for (const [y, r] of [[.1, .36], [.55, .3], [.95, .22]]) { const q = [], n = r > .33 ? 34 : r > .27 ? 26 : 16; for (let i = 0; i < n; i++) { const p = Math.acos(1 - 2 * (i + .5) / n), a = i * 2.4; q.push(at(ball(.09, i % 3 ? C('#8a78dc') : C('#b6a8f4'), 1, 1, 1, 9), Math.sin(p) * Math.cos(a) * r, y + Math.cos(p) * r * .7, Math.sin(p) * Math.sin(a) * r)); } q.push(at(ball(r * .9, C('#6b5a94'), 1, .7, 1, 14), 0, y, 0)); G.add(mesh(join(q), M.mat(), '#35285c', .014)); }
      G.rotation.z = -.22; G.position.y = .08; return G;
    },
    // a flank feather from a California quail: slate blue, pale streak, chestnut edge, downy base
    feather() {
      const G = new THREE.Group(), w = curve([[0, .05], [.1, .2], [.3, .42], [.6, .5], [.85, .34], [1, .03]]);
      G.add(mesh(sheet((u, v) => { const q = 1 - u * 2, notch = 1 - .16 * smooth(.02, 0, Math.abs(v - .42 - .05 * Math.sign(q))) - .1 * smooth(.02, 0, Math.abs(v - .7)); return V(q * w(v) * notch + .22 * Math.sin(v * 2.4), v * 1.85 - .75, -.2 * q * q * w(v) + .12 * Math.sin(v * 3)); }, 22, 60, .04, (u, v) => { const q = Math.abs(u * 2 - 1); let c = mix(C('#6d86a8'), C('#8ea6c4'), .5 + .5 * Math.sin((v * 1.5 - q * .35) * 60)); c = mix(c, C('#fff3dc'), smooth(.26, .12, q) * smooth(.12, .3, v)); c = mix(c, C('#9a5a36'), smooth(.72, .86, q) * smooth(.25, .4, v)); return mix(c, C('#eee6d8'), smooth(.24, .1, v)); }, C('#8a96a8')), M.mat(), INK, .02));
      G.add(mesh(limb([V(-.06, -1.25, .05), V(0, -.75, .06), V(.14, .1, .12), V(.2, .9, .05)], [.045, .042, .03, .012], C('#f4e6c8'), { nu: 8 }), M.mat(), INK, .012));
      const d = []; for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, y = -.82 + i * .035; d.push(limb([V(0, y, .05), V(s * .16, y + .02, .1), V(s * (.3 + (i % 3) * .05), y - .08, .1)], [.03, .035, .012], C('#f7f0e2'), { nu: 6 })); } G.add(mesh(join(d), M.mat(), INK, .01));
      G.rotation.z = -.42; G.scale.setScalar(1.05); return G;
    },
    // a milkweed pod splitting open, silk and seeds spilling out
    fluff() {
      const G = new THREE.Group(), w = curve([[0, .03], [.12, .24], [.4, .42], [.65, .36], [.88, .15], [1, .02]]);
      const half = s => sheet((u, v) => { const a = (u - .5) * 2.5 * s, k = w(v); return V(s * (.2 * Math.sin(v * 3.1) + Math.cos(a) * k), v * 2 - 1, Math.sin(a) * k * .9); }, 18, 34, .07, (u, v) => mix(C('#7fae62'), C('#a9c983'), .5 + .5 * Math.sin(v * 40 + u * 20)), C('#efe6bd'));
      for (const s of [1, -1]) G.add(mesh(half(s), paint({ rimK: .16, double: true }), INK, .018));
      const sd = []; for (let i = 0; i < 16; i++) { const y = -.62 + i * .075, s = i % 2 ? 1 : -1; sd.push(at(ball(.13, i % 3 ? C('#8a5530') : C('#6d3f22'), .62, 1, .3, 12), s * .11, y, .22 + (i % 3) * .04, 0, 0, s * .5)); } G.add(mesh(join(sd), M.mat(), INK, .012));
      const tuft = (x, y, z, s, rz) => { const g = new THREE.Group(), h = [], r = rng(Math.round(x * 90 + 400)); for (let i = 0; i < 24; i++) { const a = i / 23 * 2.7 - 1.35 + (r() - .5) * .08, L = .5 + r() * .12; h.push(limb([V(0, 0, 0), V(Math.sin(a) * L * .55, Math.cos(a) * L * .6, (r() - .5) * .2), V(Math.sin(a) * L, Math.cos(a) * L * .92, (r() - .5) * .34)], [.014, .017, .02], C('#fffdf4'), { nu: 5, nv: 6 })); } g.add(mesh(join(h), paint({ rimK: .1, glow: .12 }), '#a89f8c', .008)); g.add(mesh(at(ball(.11, C('#7a4726'), .7, 1.1, .4, 12), 0, -.1, 0), M.mat(), INK, .012)); put(g, x, y, z, 0, 0, rz, s); G.add(g); };
      tuft(.0, .42, .35, 1.0, .1); tuft(-.42, .12, .42, .85, .75); tuft(.46, .2, .4, .85, -.8); tuft(.82, .92, .2, .7, -.35);
      G.add(mesh(limb([V(0, -.95, 0), V(-.05, -1.15, 0), V(-.2, -1.32, 0)], [.06, .055, .06], C('#6f9a55'), { nu: 8 }), M.mat(), INK, .016)); G.rotation.z = .12; G.scale.setScalar(.94); return G;
    },
    // a California poppy, wide open
    poppy() {
      const G = new THREE.Group(), g = new THREE.Group(); G.add(g);
      for (let i = 0; i < 4; i++) { const p = mesh(sheet((u, v) => { const q = u * 2 - 1, W = Math.sin(Math.min(1, v * 1.15) * 1.75) * .62 + .03, r = v * .98 * (1 - .1 * q * q); return V(q * W, .1 + .5 * Math.pow(v, 1.6) + (i % 2) * .03 - .06 * Math.cos(q * 7) * v, r); }, 20, 22, .035, (u, v) => mix(C('#f0701a'), C('#ffc22e'), smooth(.15, 1, v + .08 * Math.sin(u * 46))), C('#ffb021')), paint({ rimK: .25, spec: .2, gloss: 20, double: true }), '#7a3208', .018); p.rotation.y = i * Math.PI / 2 + .4; g.add(p); }
      const st = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .06 + (i % 4) * .045; st.push(limb([V(Math.cos(a) * r * .5, .1, Math.sin(a) * r * .5), V(Math.cos(a) * r, .28, Math.sin(a) * r), V(Math.cos(a) * r * 1.35, .44 - r * .3, Math.sin(a) * r * 1.35)], [.022, .026, .032], C(i % 2 ? '#ffe27a' : '#f7a81f'), { nu: 6 })); } g.add(mesh(join(st), M.mat(), '#7a3208', .009));
      g.rotation.set(.85, 0, -.1); g.position.set(.05, .28, 0); g.scale.setScalar(1.05);
      G.add(mesh(limb([V(.04, .1, -.1), V(.0, -.5, -.08), V(-.16, -1.2, 0)], [.05, .045, .05], C('#6d9a5a'), { nu: 8 }), M.mat(), INK, .016));
      for (const [x, y, s] of [[-.12, -.95, 1], [-.08, -.8, -1]]) { const q = []; for (const a of [-.55, -.2, .15, .5]) q.push(limb([V(0, 0, 0), V(s * .3, .16 + a * .3, .06), V(s * .62, .24 + a * .75, .08)], [.03, .04, .022], C('#8fb58a'), { nu: 6 })); G.add(put(mesh(join(q), M.mat(), INK, .012), x, y, .02)); } return G;
    },
    // an oak apple gall on a valley oak leaf
    gall() {
      const G = new THREE.Group(); const l = mesh(leafGeo('oak', '#5a8f42', '#cfe08c', 1.7), M.mat(), INK, .018); const h = new THREE.Group(); l.rotation.set(Math.PI / 2 - .1, Math.PI, 0); h.add(l); h.rotation.z = -.75; h.position.set(.3, .3, -.35); G.add(h); const l2 = mesh(leafGeo('oak', '#7aa54e', '#dcea9c', 1.15), M.mat(), INK, .016), h2 = new THREE.Group(); l2.rotation.set(Math.PI / 2, Math.PI, 0); h2.add(l2); h2.rotation.z = .95; h2.position.set(-.6, .34, -.3); G.add(h2);
      G.add(mesh(skin((u, v) => { const a = u * TAU, p = v * Math.PI, k = .66 * (1 + .02 * Math.sin(a * 5) * Math.sin(p * 5)); return V(Math.cos(a) * Math.sin(p) * k - .08, Math.cos(p) * k * .95 - .16, Math.sin(a) * Math.sin(p) * k + .15); }, 40, 28, (u, v, p) => { const f = Math.sin(p.x * 17 + p.y * 5) * Math.sin(p.y * 19 - p.z * 7) * Math.sin(p.z * 15); return mix(mix(C('#d9b05e'), C('#d8553d'), smooth(-.55, .55, p.x * .5 + p.y)), C('#f6dc9a'), smooth(.32, .5, f)); }), paint({ spec: .5, gloss: 26, rimK: .3 }), INK, .022));
      G.add(mesh(at(ball(.075, C('#4a2818'), 1, 1, .4, 14), .2, -.3, .735), M.mat(), INK, .008)); G.add(mesh(limb([V(-.1, .42, .12), V(-.05, .66, .02), V(-.2, 1.02, -.1)], [.06, .06, .075], C('#8a6444'), { nu: 8 }), M.wood(), INK, .016)); return G;
    },
    // sticky monkeyflower, apricot trumpets that hummingbirds drink from
    monkey() {
      const G = new THREE.Group(); G.add(mesh(limb([V(-.15, -1.2, -.1), V(-.05, -.5, -.12), V(.02, .3, -.2)], [.06, .055, .05], C('#8a7a4e'), { nu: 8 }), M.mat(), INK, .016));
      const bloom = (x, y, z, s, ry, rz) => { const g = new THREE.Group(); g.add(mesh(at(turned([[.09, -.75], [.13, -.5], [.2, -.2], [.28, 0]], (u, v) => mix(C('#e07a2c'), C('#ffb35c'), v), 24), 0, 0, 0, Math.PI / 2), paint({ rimK: .2, double: true }), INK, .016)); g.add(mesh(at(turned([[.14, -.95], [.15, -.6], [.17, -.45]], C('#7fa24a'), 16), 0, 0, 0, Math.PI / 2), M.mat(), INK, .014));
        const lobes = [[1.05, 1], [2.09, 1], [-.35, .95], [3.49, .95], [-1.57, 1.1]]; for (const [a, k] of lobes) { const p = mesh(sheet((u, v) => { const q = 1 - u * 2, W = .1 + .25 * Math.sin(Math.min(1, v * 1.05) * 2.2) - .05 * Math.cos(q * 6) * v, r = .2 + v * .52 * k - (Math.abs(q) < .22 ? .07 * smooth(.6, 1, v) : 0); return V(q * W, r, .02 + .12 * Math.sin(v * 2.2) - .05 * q * q); }, 14, 14, .04, (u, v) => mix(C('#f58a2a'), C('#ffc47a'), smooth(.0, .8, v)), C('#ffb35c')), paint({ rimK: .22, double: true }), '#7a3a10', .014); p.rotation.z = a - Math.PI / 2; g.add(p); }
        g.add(mesh(at(ball(.2, C('#a8431a'), 1, 1, .15, 18), 0, 0, .0), M.mat(), null)); g.add(mesh(at(ball(.075, C('#fff8e4'), .8, 1.25, .5, 12), 0, .05, .1), M.mat(), INK, .009)); put(g, x, y, z, 0, ry, rz, s); G.add(g); };
      bloom(.18, .32, .35, 1.12, -.25, .05); bloom(-.62, -.3, .2, .72, .45, .3);
      for (const [x, y, s, L] of [[.1, -.62, -1, .95], [-.12, -.85, 1, .85], [.05, .05, 1, .8]]) { const h = new THREE.Group(), l = mesh(leafGeo('willow', '#4f8f42', '#b9dc80', L), M.mat(), INK, .013); l.rotation.set(Math.PI / 2 - .2, Math.PI, 0); l.position.y = L * .6; h.add(l); h.position.set(x, y, -.1); h.rotation.z = s * 1.05; G.add(h); } return G;
    },
    // a buckeye seed in its split husk
    buckeye() {
      const G = new THREE.Group(); const hk = (a0, col) => sheet((u, v) => { const a = a0 + (u - .5) * 1.85, p = .32 + v * 2.55, k = .95 * (1 + .025 * Math.sin(a * 9) * Math.sin(p * 9)); return V(Math.cos(a) * Math.sin(p) * k, -Math.cos(p) * k * 1.0 - .08, Math.sin(a) * Math.sin(p) * k); }, 22, 26, .13, (u, v, p) => mix(C('#b59a5a'), C('#8b7440'), .5 + .5 * Math.sin(u * 21) * Math.sin(v * 19)), C('#f2e3b4'));
      for (const [a, t] of [[-1.57, .1], [.35, .42], [2.79, .42]]) { const m = mesh(hk(a), paint({ rimK: .14, double: true }), INK, .02), g = new THREE.Group(); g.add(m); m.position.y = .85; g.position.y = -.85; g.rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t); G.add(g); }
      G.add(mesh(skin((u, v) => { const a = u * TAU, p = v * Math.PI; return V(Math.cos(a) * Math.sin(p) * .72, Math.cos(p) * .68 + .06, Math.sin(a) * Math.sin(p) * .7 + .12); }, 40, 28, (u, v, p) => { const d = Math.hypot(p.x - .16, (p.y - .42) * 1.1, p.z - .62); return d < .27 ? C('#ecd2a0') : mix(C('#7a3515'), C('#b4602a'), .5 + .5 * Math.sin(p.y * 13 + Math.sin(p.x * 5) * 1.5)); }), paint({ spec: 1, gloss: 50, rimK: .35 }), INK, .022));
      G.add(mesh(limb([V(0, -.95, 0), V(-.06, -1.1, 0), V(-.02, -1.26, 0)], [.07, .06, .07], C('#7d6740'), { nu: 8 }), M.mat(), INK, .016)); G.rotation.set(.18, .1, .12); return G;
    },
    // a river stone that has sat in the sun, with a fence lizard warming up on it
    stone() {
      const G = new THREE.Group(); const st = (w, h, d, y, a, b) => mesh(skin((u, v) => { const t = u * TAU, p = v * Math.PI, k = 1 + .05 * Math.sin(t * 2 + 1) + .03 * Math.sin(t * 3); return V(Math.cos(t) * Math.pow(Math.sin(p), .8) * w * k, Math.cos(p) * h + y, Math.sin(t) * Math.pow(Math.sin(p), .8) * d * k); }, 48, 26, (u, v, p) => { const s = Math.sin(p.y * 24 + Math.sin(p.x * 2.4) * 1.4); return mix(mix(C(a), C(b), smooth(-h, h, p.y - y)), C('#fff0cf'), smooth(.93, .98, s) * .75); }), paint({ spec: .25, gloss: 16, rimK: .35, rim: '#ffd98a' }), INK, .022);
      G.add(st(1.1, .42, .82, -.58, '#8d7b78', '#e8a968')); G.add(put(st(.42, .24, .34, 0, '#7d7a86', '#c9b7a4'), .78, -.86, .5));
      const li = []; for (const [x, z, r] of [[-.72, .42, .14], [-.56, .55, .1], [-.82, .24, .09]]) li.push(at(ball(r, C('#f0902c'), 1, .3, 1, 12), x, -.38, z)); G.add(mesh(join(li), M.mat(), INK, .01));
      const L = new THREE.Group(), top = (u, v) => { const s = Math.sin(v * 34) > .25 && Math.abs(Math.sin(u * TAU)) > .3; return s ? C('#5a4a3e') : mix(C('#94806a'), C('#b8a487'), v); }; L.add(mesh(limb([V(-1.0, .02, .28), V(-.78, .0, .02), V(-.5, .05, -.06), V(-.2, .1, 0), V(.12, .13, .04), V(.32, .17, .05), V(.48, .24, .06), V(.7, .27, .08)], [.018, .045, .085, .15, .155, .1, .13, .05], top, { nu: 16, nv: 60, flat: .8 }), M.mat(), INK, .015));
      const lg = []; for (const s of [1, -1]) { lg.push(limb([V(.2, .1, s * .1), V(.3, .12, s * .27), V(.42, -.02, s * .33)], [.05, .045, .03], C('#94806a'), { nu: 7 })); lg.push(limb([V(-.3, .07, s * .1), V(-.24, .1, s * .3), V(-.42, -.02, s * .38)], [.055, .05, .03], C('#94806a'), { nu: 7 })); } L.add(mesh(join(lg), M.mat(), INK, .013)); L.add(mesh(join([at(ball(.032, C('#1c1512'), 1, 1, 1, 10), .56, .32, .15), at(ball(.032, C('#1c1512'), 1, 1, 1, 10), .56, .32, -.03)]), M.wet(), null)); L.add(mesh(at(ball(.07, C('#3f7fd0'), 1.1, .5, .7, 10), .42, .15, .13), M.mat(), null));
      put(L, .02, -.14, .12, .25, -.35, 0, 1.18); G.add(L);
      const sun = new THREE.Group(); sun.add(mesh(ball(.2, C('#ffd24a'), 1, 1, .5, 18), paint({ glow: .25 }), '#a86410', .016)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; sun.add(mesh(limb([V(Math.cos(a) * .29, Math.sin(a) * .29, 0), V(Math.cos(a) * .42, Math.sin(a) * .42, 0)], [.036, .02], C('#ffb52e'), { nu: 7 }), paint({ glow: .25 }), '#a86410', .012)); } put(sun, -.62, .66, -.1); G.add(sun); G.position.y = .1; return G;
    },
    // acorns tucked into a hollow stump, with a scrub jay's feather left behind
    stash() {
      const G = new THREE.Group(); G.add(mesh(skin((u, v) => { const a = u * TAU, R = curve([[0, .02], [.1, .72], [.25, .8], [.6, .68], [.8, .7], [.88, .66], [.93, .54], [1, .5]])(v) * (1 + (.035 * Math.sin(a * 9) + .03 * Math.sin(a * 4 + 1)) * smooth(0, .2, v) * smooth(.95, .8, v)) * (1 + .1 * smooth(.35, .1, v) * Math.sin(a * 5)); const y = v < .1 ? -.95 : v < .88 ? -.95 + (v - .1) / .78 * 1.02 : .07 - (v - .88) * 1.2; return V(Math.cos(a) * R, y, -Math.sin(a) * R); }, 72, 50, (u, v) => v > .84 ? C('#e6c48c') : mix(C('#8a603f'), C('#5f3f2b'), smooth(.1, .9, .5 + .5 * Math.sin(u * TAU * 18 + Math.sin(v * 14)))), true), paint({ rimK: .14, double: true }), INK, .022));
      G.add(mesh(at(ball(.52, C('#4a2f20'), 1, .25, 1, 18), 0, -.02, 0), M.mat(), null));
      for (const [x, y, z, rx, rz, s, c] of [[-.3, .3, -.12, -.35, .5, .6, '#b06c2c'], [.12, .42, -.12, -.3, 2.5, .6, '#c98238'], [-.24, .2, .3, -.5, 1.9, .54, '#c07a34'], [.27, .17, .26, -.4, -1.0, .54, '#d38f42']]) G.add(put(acorn(s, c), x, y, z, rx, 0, rz)); G.add(put(acorn(.55, '#c98238'), .85, -.74, .5, -.3, 0, 1.1));
      const f = mesh(sheet((u, v) => { const q = 1 - u * 2, w = curve([[0, .02], [.15, .12], [.5, .2], [.85, .17], [1, .03]])(v); return V(q * w + .1 * Math.sin(v * 2), v * 1.35, -q * q * w * .3 + .08 * Math.sin(v * 3)); }, 12, 40, .03, (u, v) => { const q = Math.abs(u - .5); return q < .05 ? C('#e9f1fa') : Math.sin(v * 62) > .72 ? C('#27508f') : mix(C('#3f7fd0'), C('#7fb4f0'), v); }, C('#5a93d8')), M.mat(), INK, .015); put(f, .36, .1, -.2, -.1, 0, -.42); G.add(f);
      const ms = []; for (const [x, y, z, r] of [[-.62, -.86, .5, .24], [-.8, -.9, .2, .2], [-.42, -.9, .72, .18]]) ms.push(at(ball(r, (u, v, p) => mix(C('#4a8638'), C('#9ccb58'), smooth(-.1, .15, p.y)), 1.1, .6, 1, 14), x, y, z)); G.add(mesh(join(ms), M.mat(), INK, .014)); G.position.y = .1; return G;
    },
    // blue ceanothus, the wild lilac of the chaparral
    ceanothus() {
      const G = new THREE.Group(), r = rng(23); G.add(mesh(limb([V(-.18, -1.25, 0), V(-.05, -.8, 0), V(.02, -.3, 0)], [.065, .06, .05], C('#7a6248'), { nu: 8 }), M.wood(), INK, .016));
      const cl = (x, y, z, h, w, n, rz) => { const q = [], g = new THREE.Group(); for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = i * 2.4, k = Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), .75) * w; const c = C(['#3d63d0', '#5b86ea', '#8fb0fa', '#4a72dc'][i % 4]); q.push(at(ball(.085 + r() * .03, c, 1, 1, 1, 9), Math.cos(a) * k, t * h, Math.sin(a) * k)); if (i % 4 === 2) q.push(at(ball(.026, C('#fff1a8'), 1, 1, 1, 6), Math.cos(a) * (k + .09), t * h + .02, Math.sin(a) * (k + .09))); } q.push(at(ball(w * .82, C('#2c4aa4'), 1, h / w * .5, 1, 14), 0, h * .48, 0)); g.add(mesh(join(q), M.mat(), '#1d2f70', .013)); put(g, x, y, z, 0, 0, rz); G.add(g); };
      cl(.02, -.42, .05, 1.55, .42, 120, -.06); cl(-.3, -.5, .12, .95, .27, 56, .72); cl(.3, -.5, .12, .95, .27, 56, -.8);
      for (const [x, y, s, L, z] of [[-.05, -.95, 1, .85, .1], [0, -.85, -1, .85, .12], [-.02, -.62, 1, .6, .32], [.05, -.62, -1, .6, .34]]) { const h = new THREE.Group(), l = mesh(leafGeo('round', '#2f7a45', '#93cf7f', L), M.wet(), INK, .014); l.rotation.set(Math.PI / 2 - .3, Math.PI, 0); l.position.y = L * .6; h.add(l); h.position.set(x, y, z); h.rotation.z = s * 1.35; G.add(h); } return G;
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
