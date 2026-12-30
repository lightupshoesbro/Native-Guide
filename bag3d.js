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

  /* ================= the items ================= */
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
    // The next seven took over from the first set (Roman, Dec 30). Their keys are the old ones, so counts carry over; bag.js has the names.
    // leaf litter: a heap of fallen leaves with a twig, an acorn and a mushroom
    poppy() {
      const G = new THREE.Group(), r = rng(11); G.add(mesh(at(ball(.8, C('#4d3524'), 1.1, .5, .5, 24), 0, -.62, -.2), M.mat(), INK, .02));
      const cs = [['#c8662a', '#f0b45e'], ['#d99a35', '#f8dd8c'], ['#9c4a26', '#dc8f4e'], ['#b5812f', '#eccb7c'], ['#a5542c', '#eba45c'], ['#87923f', '#d2d88a']];
      const lay = (x, y, z, L, k, c, rz, tilt = .35) => { const h = new THREE.Group(), l = mesh(leafGeo(k, cs[c][0], cs[c][1], L), M.mat(), INK, .014); l.rotation.x = Math.PI / 2 - tilt; h.add(l); put(h, x, y, z, 0, 0, rz); G.add(h); };
      // back to front, high to low
      lay(-.34, .02, -.3, 1.0, 'oak', 2, .5); lay(.36, .06, -.28, 1.05, 'oak', 1, -.45); lay(.0, .2, -.2, 1.0, 'round', 0, .08);
      lay(-.78, -.38, -.05, 1.0, 'round', 3, 1.15); lay(.8, -.36, -.05, 1.05, 'oak', 4, -1.1); lay(-.3, -.22, .1, .95, 'oak', 5, .75); lay(.32, -.2, .14, .95, 'round', 3, -.7);
      lay(-.72, -.74, .28, .95, 'oak', 0, 1.75); lay(.74, -.76, .3, .9, 'round', 2, -1.8); lay(.04, -.52, .34, 1.1, 'oak', 1, 1.35, .5); lay(-.2, -.86, .46, .85, 'round', 4, 1.6, .6); lay(.36, -.86, .5, .8, 'oak', 5, -1.35, .6);
      G.add(mesh(limb([V(-1.1, -.62, .6), V(-.5, -.42, .74), V(.1, -.58, .8), V(.62, -.42, .74)], [.045, .055, .05, .03], C('#6d4c33'), { nu: 8 }), M.wood(), INK, .014));
      G.add(put(acorn(.46, '#c98238'), .74, -.72, .86, -.5, 0, 1.2));
      const m = new THREE.Group(); m.add(mesh(limb([V(0, -.3, 0), V(.02, 0, 0), V(0, .3, 0)], [.1, .08, .075], C('#f6ead2'), { nu: 12 }), M.mat(), INK, .014)); m.add(mesh(turned([[.001, .56], [.16, .53], [.3, .4], [.36, .26], [.28, .2], [.001, .24]], (u, v) => v > .75 ? C('#f0dcb8') : mix(C('#d87a3c'), C('#b5522a'), v)), M.wet(), INK, .016)); put(m, -.62, .3, -.1, 0, 0, .2, .95); G.add(m);
      G.scale.setScalar(1.02); G.position.y = .28; G.rotation.x = .22; return G;
    },
    // a jar of golden tree resin with a cork, a cloth-tied neck and a drip down the side
    gall() {
      const G = new THREE.Group(); const am = C('#d9791a'), lt = C('#ffc64a');
      G.add(mesh(turned([[.001, -1.02], [.55, -1.02], [.7, -.93], [.74, -.7], [.74, -.2], [.73, .1], [.66, .3], [.5, .42], [.44, .5], [.44, .62]], (u, v) => { const y = v; if (y > .7) return C('#d8eef0'); return mix(mix(C('#b8560f'), am, smooth(0, .3, y)), lt, .55 * smooth(.35, .68, y) + .25 * smooth(.3, 1, Math.cos((u - .2) * TAU))); }, 48), paint({ spec: 1, gloss: 60, rimK: .5, rim: '#ffe6a0' }), INK, .024));
      const bub = []; for (const [a, y, r] of [[1.0, -.5, .06], [1.5, -.2, .045], [1.95, -.62, .05], [1.3, -.78, .04], [2.1, -.1, .035]]) bub.push(at(ball(r, C('#ffe08a'), 1, 1, .5, 12), Math.cos(a) * .735, y, Math.sin(a) * .735, 0, Math.PI / 2 - a, 0)); G.add(mesh(join(bub), M.wet(), null));
      const rm = mesh(ring(.46, .055, '#cfe8ea'), M.wet(), INK, .016); put(rm, 0, .6, 0, Math.PI / 2); G.add(rm);
      G.add(mesh(turned([[.001, .98], [.36, .97], [.41, .92], [.39, .62], [.36, .5], [.001, .5]], (u, v) => Math.sin(u * 60 + v * 40) * Math.sin(v * 31 - u * 25) > .72 ? C('#8f6238') : C('#cf9f66'), 36), M.mat(), INK, .02));
      const tw = mesh(ring(.5, .045, '#8a6a44'), M.mat(), INK, .013); put(tw, 0, .4, 0, Math.PI / 2); G.add(tw);
      const bow = new THREE.Group(); for (const s of [1, -1]) { bow.add(mesh(limb([V(0, 0, 0), V(s * .17, .13, .03), V(s * .28, .02, .04), V(s * .15, -.06, .03), V(0, 0, 0)], [.03, .034, .034, .034, .03], C('#8a6a44'), { nu: 7 }), M.mat(), INK, .011)); bow.add(mesh(limb([V(0, 0, 0), V(s * .08, -.14, .05), V(s * .13, -.28, .08)], [.03, .03, .034], C('#8a6a44'), { nu: 7 }), M.mat(), INK, .011)); } put(bow, .1, .4, .53); G.add(bow);
      G.add(mesh(limb([V(-.4, .63, .22), V(-.5, .52, .27), V(-.52, .3, .36), V(-.6, .08, .42), V(-.6, -.12, .43)], [.07, .085, .06, .06, .1], C('#f2a02a'), { nu: 12 }), paint({ spec: 1, gloss: 60, rimK: .5 }), INK, .014));
      const lf = mesh(leafGeo('willow', '#4f8f42', '#b9dc80', .8), M.mat(), INK, .013); put(lf, .78, -.86, .5, 1.0, .5, .9); G.add(lf); G.rotation.set(.1, 0, -.05); return G;
    },
    // golden pollen tied up in a square of cheesecloth, with a dusting spilled out front
    monkey() {
      const G = new THREE.Group(), cr = C('#fbf3dc'), gd = C('#ffc21f'), dk = C('#e39a12');
      const weave = (u, v, k = 1) => { const a = Math.abs(Math.sin(u * Math.PI * 34)), b = Math.abs(Math.sin(v * Math.PI * 21)); return mix(mix(dk, gd, smooth(.1, .7, v)), cr, Math.max(smooth(.72, .5, a), smooth(.72, .5, b)) * k); };
      G.add(mesh(skin((u, v) => { const a = u * TAU, R = curve([[0, .02], [.08, .46], [.3, .84], [.55, .8], [.78, .42], [.9, .2], [1, .19]])(v) * (1 + .05 * Math.sin(a * 8) * smooth(.4, .95, v)); return V(Math.cos(a) * R, -1.0 + v * 1.28, -Math.sin(a) * R * .94); }, 204, 126, (u, v) => weave(u, v, smooth(1.3, .8, v) > 0 ? 1 : 1)), paint({ rimK: .22 }), INK, .022));
      G.add(mesh(skin((u, v) => { const a = u * TAU, R = .18 + .52 * Math.pow(v, 1.1) * (1 + .16 * Math.sin(a * 7)) + .1 * Math.pow(v, 2) * Math.cos(a * 4); return V(Math.cos(a) * R, .26 + .5 * v - .08 * v * v + .09 * Math.sin(a * 7) * v, -Math.sin(a) * R * .85); }, 140, 26, (u, v) => { const a = Math.abs(Math.sin(u * Math.PI * 30)), b = Math.abs(Math.sin(v * Math.PI * 8)); return v > .93 ? C('#fffaf0') : mix(C('#e8d8ae'), cr, Math.max(smooth(.8, .55, a), smooth(.8, .55, b))); }, true), paint({ rimK: .2, double: true }), INK, .02));
      const t = mesh(ring(.225, .06, '#7fae52'), M.mat(), INK, .015); put(t, 0, .27, 0, Math.PI / 2); G.add(t); const bow = new THREE.Group(); for (const s of [1, -1]) { bow.add(mesh(limb([V(0, 0, 0), V(s * .2, .14, .04), V(s * .33, .01, .05), V(s * .18, -.07, .04), V(0, 0, 0)], [.036, .042, .042, .042, .036], C('#7fae52'), { nu: 8 }), M.mat(), INK, .013)); bow.add(mesh(limb([V(0, 0, 0), V(s * .1, -.17, .07), V(s * .17, -.36, .16)], [.036, .036, .042], C('#7fae52'), { nu: 8 }), M.mat(), INK, .013)); } put(bow, .03, .26, .26); G.add(bow);
      const r = rng(5), q = []; for (let i = 0; i < 34; i++) { const x = (r() - .5) * 1.7, z = .62 + r() * .45 - Math.abs(x) * .18; q.push(at(ball(.05 + r() * .05, i % 3 ? gd : C('#ffe27a'), 1, .9, 1, 8), x, -.98 + r() * .05, z)); } G.add(mesh(join(q), M.mat(), '#8a5208', .011));
      const up = []; for (const [x, y, z, k] of [[-.82, .3, .2, .06], [.86, .12, .2, .05], [-.98, -.1, .1, .045], [.72, .52, .1, .065], [-.62, .66, .1, .05], [.98, -.25, .2, .06]]) up.push(at(ball(k, C('#ffd84a'), 1, 1, 1, 10), x, y, z)); G.add(mesh(join(up), paint({ glow: .2 }), '#8a5208', .011)); G.position.y = .1; return G;
    },
    // a whirlybird: the winged double seed of a bigleaf maple, caught mid-spin
    buckeye() {
      const G = new THREE.Group(), g = new THREE.Group(); G.add(g);
      for (const s of [1, -1]) { const h = new THREE.Group(); const w = curve([[0, .1], [.15, .16], [.45, .3], [.75, .39], [.93, .28], [1, .05]]);
        const wing = mesh(sheet((u, v) => { const q = 1 - 2 * (s > 0 ? u : 1 - u); return V(s * (q * w(v) - .16 * Math.sin(v * 2.6) + (q > 0 ? 0 : 0)), v * 1.42, .1 * Math.sin(v * 3) + .05 * Math.sin(q * 5 + v * 9) * v); }, 26, 46, .035, (u, v) => { const q = s > 0 ? u : 1 - u, vein = Math.abs(Math.sin((q * 1.1 + v * .55) * 13)); return mix(mix(C('#e2a24e'), C('#f7dc98'), smooth(.1, .9, v)), C('#a86a2c'), Math.max(smooth(.2, .05, vein) * .75 * smooth(.05, .3, v), smooth(.16, .03, 1 - q) * .9)); }, C('#d9a458')), M.mat(), INK, .02); h.add(wing);
        h.add(mesh(at(ball(.3, (u, v, p) => mix(C('#7f8f3a'), C('#b9b255'), .5 + .5 * Math.sin(p.y * 24 + p.x * 9)), .95, 1.08, .72, 22), s * .0, -.05, .04), M.wet(), INK, .018)); put(h, s * .24, -.36, 0, 0, s * -.15, s * -.92); g.add(h); }
      g.add(mesh(limb([V(0, -.32, .02), V(.02, -.62, .04), V(-.06, -.95, .02)], [.055, .045, .06], C('#8a6a3a'), { nu: 8 }), M.wood(), INK, .015)); g.position.y = .12; g.rotation.z = .1;
      // spin marks
      for (const [R, y, a0, a1] of [[.95, -.78, .5, 2.2], [.62, -1.02, .7, 2.5]]) { const P = [], Q = []; for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; P.push(V(Math.cos(a) * R, y + .12 * Math.cos(a), Math.sin(a) * R * .6)); Q.push(.012 + .035 * Math.sin(i / 8 * Math.PI)); } G.add(mesh(limb(P, Q, C('#d5ecc4'), { nu: 8 }), M.mat(), '#5f8f5a', .012)); }
      return G;
    },
    // a century seed: old, banded like tree rings, cracked open with light inside and a first root showing
    stone() {
      const G = new THREE.Group(), g = new THREE.Group(); G.add(g); const crack = p => { const x = p.x - .12 - .11 * Math.sin(p.y * 7) - .05 * Math.sin(p.y * 17); return p.z > 0 ? Math.abs(x) / (.13 * smooth(-.75, .1, p.y) * smooth(1.02, .2, p.y) + .001) : 9; };
      g.add(mesh(skin((u, v) => { const a = u * TAU, p = v * Math.PI, R = Math.sin(p) * (.74 + .1 * Math.cos(p)) * (1 + .03 * Math.sin(p * 26)); const P = V(Math.cos(a) * R, -Math.cos(p) * .98 + .02, -Math.sin(a) * R * .88); const k = crack(P); if (k < 1) P.multiplyScalar(1 - .1 * (1 - k)); return P; }, 150, 110, (u, v, p) => { const k = crack(p); if (k < 1) return mix(C('#fff6b8'), C('#ffb52a'), smooth(.1, 1, k)); if (k < 1.45) return C('#3a2217'); const b = .5 + .5 * Math.sin(p.y * 27 + .7 * Math.sin(p.x * 5)); return mix(mix(C('#5a3524'), C('#a06a3f'), b), C('#d8a868'), .35 * smooth(.1, .8, p.y - p.x * .5)); }), paint({ spec: .55, gloss: 26, rimK: .35, rim: '#ffdf9a' }), INK, .024));
      g.add(mesh(limb([V(.0, .9, 0), V(.03, 1.08, .02), V(-.06, 1.2, .04)], [.13, .09, .05], C('#4a2c1c'), { nu: 10 }), M.wood(), INK, .018));
      const s = new THREE.Group(); s.add(mesh(limb([V(.2, .1, .62), V(.32, .28, .86), V(.24, .52, .92), V(.34, .72, .88)], [.06, .06, .05, .035], C('#a5d368'), { nu: 10 }), M.wet(), INK, .014)); for (const [z, L] of [[.95, .44], [-.7, .38]]) { const h = new THREE.Group(), l = mesh(leafGeo('round', '#78b84a', '#d4ee94', L), M.wet(), INK, .012); l.rotation.set(1.3, Math.PI, 0); l.position.y = L * .6; h.add(l); h.position.set(.34, .7, .88); h.rotation.z = -z; s.add(h); } g.add(s);
      g.rotation.z = .16; g.position.y = .1;
      const ms = []; for (const [x, z, r] of [[-.6, .3, .3], [-.2, .62, .27], [.3, .6, .29], [.68, .25, .27], [0, -.3, .4], [-.85, 0, .2], [.9, -.1, .18]]) ms.push(at(ball(r, (u, v, p) => mix(C('#3f7a34'), C('#9ccb58'), smooth(-.15, .16, p.y)), 1.15, .62, 1, 16), x, -.94, z)); G.add(mesh(join(ms), M.mat(), INK, .015));
      const gl = []; for (const [x, y, k] of [[-.95, .55, .055], [.98, .1, .05], [-.88, -.1, .04], [-.7, .95, .045], [.9, 1.0, .05]]) gl.push(at(ball(k, C('#ffe27a'), 1, 1, 1, 10), x, y, .1)); G.add(mesh(join(gl), paint({ glow: .3 }), '#a86410', .011)); G.scale.setScalar(.98); return G;
    },
    // a lucky sprout: a four-leaved clover coming up out of a walnut-half of soil
    stash() {
      const G = new THREE.Group(); G.add(mesh(skin((u, v) => { const a = u * TAU, p = v * 1.62, k = 1 + .035 * Math.sin(a * 7 + Math.sin(p * 8) * 1.3) * Math.sin(p * 2); return V(Math.cos(a) * Math.sin(p) * .82 * k, -Math.cos(p) * .68 - .36, -Math.sin(a) * Math.sin(p) * .74 * k); }, 70, 34, (u, v) => mix(C('#8a5a34'), C('#c99257'), .5 + .5 * Math.sin(u * TAU * 7 + Math.sin(v * 13) * 1.4)), true), paint({ rimK: .16, double: true }), INK, .022));
      const lip = mesh(ring(.8, .055, '#e2b47a'), M.mat(), INK, .016); put(lip, 0, -.33, 0, Math.PI / 2); lip.scale.y = .9; G.add(lip);
      G.add(mesh(at(ball(.76, (u, v, p) => mix(C('#4a2f20'), C('#6d4830'), .5 + .5 * Math.sin(p.x * 23) * Math.sin(p.z * 21)), 1, .26, .9, 24), 0, -.34, 0), M.mat(), INK, .01));
      const pb = []; for (const [x, z, r, c] of [[-.45, .3, .07, '#b9a58a'], [.42, .34, .06, '#d2c2a6'], [.2, .5, .045, '#a58d70'], [-.15, .52, .05, '#c9b596']]) pb.push(at(ball(r, C(c), 1, .7, 1, 10), x, -.17, z)); G.add(mesh(join(pb), M.mat(), INK, .01));
      G.add(mesh(limb([V(0, -.25, 0), V(.09, .05, .05), V(.02, .35, .1), V(0, .6, .16)], [.075, .06, .055, .05], C('#8cc65a'), { nu: 10 }), M.wet(), INK, .016));
      const c = new THREE.Group(); for (let i = 0; i < 4; i++) { const w = v => Math.sin(Math.min(1, v * 1.02) * 2.35) * .4 + .02; const l = mesh(sheet((u, v) => { const q = 1 - 2 * u, notch = .2 * smooth(.45, 0, Math.abs(q)) * smooth(.55, 1, v); return V(q * w(v) * 1.02, v * .7 - notch, .1 * Math.sin(v * 2.6) - .1 * q * q * v); }, 24, 24, .05, (u, v) => { const q = Math.abs(1 - 2 * u), band = Math.abs(v - .52 + .14 * q); return mix(mix(C('#3f9440'), C('#7cc854'), smooth(.1, 1, v)), C('#d6f2a4'), Math.max(smooth(.1, .04, band) * .8 * smooth(1, .7, q), smooth(.05, .01, q) * .7)); }, C('#5aa848')), M.wet(), INK, .018); l.rotation.z = i * Math.PI / 2 + Math.PI / 4; c.add(l); }
      c.add(mesh(ball(.07, C('#b9e27a'), 1, 1, .6, 12), M.mat(), INK, .01)); c.position.set(0, .6, .2); c.rotation.set(-.2, 0, .1); G.add(c);
      for (const [s, y, z] of [[1, -.02, .06], [-1, .06, .06]]) { const h = new THREE.Group(), l = mesh(leafGeo('round', '#6db34a', '#cdea90', .46), M.wet(), INK, .012); l.rotation.set(1.2, Math.PI, 0); l.position.y = .3; h.add(l); h.position.set(.05, y - .02, z); h.rotation.z = -s * 1.15; G.add(h); }
      const gl = []; for (const [x, y, k] of [[-.95, .9, .05], [.95, .75, .055], [1.0, .1, .04], [-1.0, .2, .045]]) gl.push(at(ball(k, C('#ffe27a'), 1, 1, 1, 10), x, y, .1)); G.add(mesh(join(gl), paint({ glow: .3 }), '#a86410', .011)); return G;
    },
    // a stoppered vial with a rainbow settled in bands inside
    ceanothus() {
      const G = new THREE.Group(), g = new THREE.Group(); G.add(g); const R = ['#8a4fd0', '#4a62e0', '#2fa4e8', '#3fc26a', '#ffd93a', '#ff9a2e', '#ef4a4a'].map(x => C(x));
      g.add(mesh(skin((u, v) => { const a = u * TAU, k = curve([[0, .02], [.06, .3], [.16, .44], [.3, .47], [.7, .47], [.78, .42], [.85, .27], [.9, .24], [1, .24]])(v); return V(Math.cos(a) * k, -1.12 + v * 1.82, -Math.sin(a) * k); }, 48, 150, (u, v) => { if (v > .755) return C('#e2f3f6'); const t = (v + .012 * Math.sin(u * TAU * 2)) / .755 * 7, i = Math.max(0, Math.min(6, Math.floor(t))); return mix(R[i], C('#ffffff'), .22 * smooth(.75, 1, t - i) + .12 * smooth(.4, 1, Math.cos((u - .32) * TAU))); }), paint({ spec: 1, gloss: 70, rimK: .5, rim: '#ffffff' }), INK, .024));
      const hl = mesh(limb([V(-.28, .02, .4), V(-.29, -.3, .4), V(-.27, -.62, .4)], [.03, .04, .025], C('#ffffff'), { nu: 8 }), paint({ glow: .4 }), null); g.add(hl);
      const lip = mesh(ring(.25, .055, '#d3eaf0'), M.wet(), INK, .015); put(lip, 0, .66, 0, Math.PI / 2); g.add(lip);
      g.add(mesh(turned([[.001, 1.02], [.2, 1.01], [.26, .95], [.23, .68], [.2, .58], [.001, .58]], (u, v) => Math.sin(u * 50 + v * 30) * Math.sin(v * 27 - u * 21) > .7 ? C('#8f6238') : C('#cf9f66'), 30), M.mat(), INK, .018));
      const tw = mesh(ring(.29, .035, '#e8d6a8'), M.mat(), INK, .011); put(tw, 0, .44, 0, Math.PI / 2); g.add(tw); const lf = mesh(leafGeo('round', '#6db34a', '#d4ee94', .42), M.mat(), INK, .012); put(lf, .2, .22, .5, 1.3, 0, .5); g.add(lf);
      g.rotation.z = -.26; g.scale.setScalar(1.12); g.position.y = .04;
      const sp = []; for (const [x, y, k, c] of [[-.85, .55, .2, '#ff8f8f'], [.95, -.2, .17, '#8fc4ff'], [-.8, -.6, .14, '#ffe27a'], [.92, .72, .13, '#b78ff0']]) { const st = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) st.push(limb([V(0, 0, 0), V(dx * k, dy * k, 0)], [k * .28, .006], C(c), { nu: 8, nv: 6 })); G.add(put(mesh(join(st), paint({ glow: .3 }), INK, .012), x, y, .1)); } return G;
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
