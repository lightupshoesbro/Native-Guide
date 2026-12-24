/* Species models, built in code with three.js (UMD global THREE).
   Species3D.make(id) returns { group, base, update(t, dt), act(seconds), acting } in one shared style.
   This file holds the shared look and shape tools (Species3D.K) and the first three species.
   Each group file (butterflies.js, spiders.js ...) adds species with Species3D.reg(id, build).
   Species3D.K.Q is the mesh detail: 1 for the turntable, lower for the pop-up on phones.
   chunky closed shapes, painted vertex colours, soft three-step shading, a tinted ink line.
   Y is up and the ground is y = 0. */
(function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const C = h => new THREE.Color(h);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a.clone().lerp(b, clamp(t));
  const TAU = Math.PI * 2, K = { Q: 1 };
  const q = (n, lo = 3) => Math.max(lo, Math.round(n * K.Q));
  function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  // piecewise smooth curve through [t, value] pairs
  function curve(pts) {
    return t => {
      if (t <= pts[0][0]) return pts[0][1];
      for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) {
        const p0 = pts[Math.max(0, i - 2)], p1 = pts[i - 1], p2 = pts[i], p3 = pts[Math.min(pts.length - 1, i + 1)];
        const h = p2[0] - p1[0], s = (t - p1[0]) / h;
        const m1 = (p2[1] - p0[1]) / ((p2[0] - p0[0]) || 1) * h, m2 = (p3[1] - p1[1]) / ((p3[0] - p1[0]) || 1) * h;
        const s2 = s * s, s3 = s2 * s;
        return (2 * s3 - 3 * s2 + 1) * p1[1] + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * p2[1] + (s3 - s2) * m2;
      }
      return pts[pts.length - 1][1];
    };
  }

  /* ---------- shared look ---------- */
  const ramp = (() => {
    const n = 64, d = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1);
      const v = 0.34 + 0.33 * smooth(0.40, 0.50, x) + 0.33 * smooth(0.70, 0.82, x);
      d.set([v * 255, v * 255, v * 255, 255], i * 4);
    }
    const t = new THREE.DataTexture(d, n, 1);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  })();
  const LIGHT = { value: V(0.4, 0.8, 0.5) }; // view-space key light, set by the viewer
  const mats = [], inks = [];
  function paint(o = {}) {
    const m = new THREE.MeshToonMaterial({
      map: o.map || null,
      vertexColors: true, gradientMap: ramp, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
      transparent: !!o.opacity, opacity: o.opacity || 1, depthWrite: !o.opacity,
    });
    const u = {
      uL: LIGHT, uSpec: { value: o.spec || 0 }, uGloss: { value: o.gloss || 30 },
      uRim: { value: C(o.rim || '#fff4d8') }, uRimK: { value: o.rimK === undefined ? 0.28 : o.rimK },
      uSheen: { value: C(o.sheen || '#000000') }, uSheenK: { value: o.sheenK || 0 }, uGlow: { value: o.glow || 0 },
    };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.fragmentShader = 'uniform vec3 uL,uRim,uSheen;uniform float uSpec,uGloss,uRimK,uSheenK,uGlow;\n' + s.fragmentShader
        .replace('#include <opaque_fragment>', `
          vec3 vv = normalize(vViewPosition);
          float nv = clamp(dot(normal, vv), 0., 1.);
          outgoingLight = mix(outgoingLight, outgoingLight * .35 + uSheen * (.25 + .75 * clamp(dot(normal, uL) * .5 + .5, 0., 1.)), uSheenK * smoothstep(.85, .25, nv));
          outgoingLight += diffuseColor.rgb * uGlow;
          float sp = pow(clamp(dot(normal, normalize(uL + vv)), 0., 1.), uGloss);
          outgoingLight += uSpec * smoothstep(.35, .6, sp) * vec3(1., .98, .9);
          outgoingLight += uRim * uRimK * smoothstep(.55, .95, 1. - nv) * clamp(normal.y * .6 + .55, 0., 1.);
          #include <opaque_fragment>`);
    };
    mats.push(m);
    return m;
  }
  function inkMat(hex, w) {
    const m = new THREE.MeshBasicMaterial({ color: hex, side: THREE.BackSide });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(4)};`);
    };
    m.customProgramCacheKey = () => 'ink' + w.toFixed(4);
    inks.push(m);
    return m;
  }
  function mesh(geo, mat, ink = '#2a1a22', w = 0.016) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    if (ink) { const o = new THREE.Mesh(geo, inkMat(ink, w)); o.userData.ink = true; m.add(o); }
    return m;
  }

  /* ---------- geometry ---------- */
  function build(pos, col, idx, uv) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return weld(g);
  }
  // smooth normals, also across seams and poles where points coincide
  function weld(g) {
    g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, map = new Map(), keys = [];
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 5e3) + '_' + Math.round(p.getY(i) * 5e3) + '_' + Math.round(p.getZ(i) * 5e3);
      keys.push(k);
      const a = map.get(k) || [0, 0, 0];
      a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); map.set(k, a);
    }
    for (let i = 0; i < p.count; i++) {
      const a = map.get(keys[i]), l = Math.hypot(...a) || 1;
      n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l);
    }
    return g;
  }
  // turn triangles so that they face away from the middle of the shape
  function outward(pos, idx) {
    const c = [0, 0, 0], n = pos.length / 3; let vol = 0;
    for (let i = 0; i < pos.length; i++) c[i % 3] += pos[i] / n;
    const q = (i, k) => pos[i * 3 + k] - c[k];
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, d] = [idx[i], idx[i + 1], idx[i + 2]];
      vol += q(a, 0) * (q(b, 1) * q(d, 2) - q(b, 2) * q(d, 1)) - q(a, 1) * (q(b, 0) * q(d, 2) - q(b, 2) * q(d, 0)) + q(a, 2) * (q(b, 0) * q(d, 1) - q(b, 1) * q(d, 0));
    }
    if (vol < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  }
  // closed skin: fn(u, v) -> Vector3, u runs round and v runs along, both 0..1
  function skin(fn, nu, nv, col, open) {
    nu = q(nu, 5); nv = q(nv, 4);
    const pos = [], uv = [], cs = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = fn(u, v), c = col.isColor ? col : col(u, v, p);
      pos.push(p.x, p.y, p.z); uv.push(u, v); cs.push(c.r, c.g, c.b);
    }
    const w = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    if (!open) outward(pos, idx);
    return build(pos, cs, idx, uv);
  }
  // a surface with real thickness and closed edges; the front faces cross(dv, du)
  function sheetArrays(fn, nu, nv, th) {
    const P = [], N = [], e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = fn(u, v);
      const uu = clamp(u, e, 1 - e), vv = clamp(v, e * 4, 1 - e);
      const n = fn(uu, vv + e).sub(fn(uu, vv - e)).cross(fn(uu + e, vv).sub(fn(uu - e, vv))).normalize();
      P.push(p); N.push(n);
    }
    // where the near edge shrinks to one point, give that point one normal
    if (P[0].distanceTo(P[nu >> 1]) < 1e-6) {
      const m = V(); for (let i = 0; i <= nu; i++) m.add(N[i]);
      m.normalize(); for (let i = 0; i <= nu; i++) N[i] = m;
    }
    const pos = [];
    for (const s of [1, -1]) P.forEach((p, k) => {
      const t = typeof th === 'function' ? th((k % (nu + 1)) / nu, Math.floor(k / (nu + 1)) / nv) : th;
      pos.push(p.x + N[k].x * s * t / 2, p.y + N[k].y * s * t / 2, p.z + N[k].z * s * t / 2);
    });
    return pos;
  }
  // round: u closes on itself, so only the far edge needs a rim
  function sheet(fn, nu, nv, th, col, colBack, round, uvf) {
    nu = q(nu, 5); nv = q(nv, 4);
    const pos = sheetArrays(fn, nu, nv, th), uv = [], cs = [], idx = [], w = nu + 1, m = w * (nv + 1);
    for (const back of [0, 1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const f = back && colBack ? colBack : col, c = f.isColor ? f : f(i / nu, j / nv);
      cs.push(c.r, c.g, c.b); uv.push(...(uvf ? uvf(i / nu, j / nv, back) : [i / nu, j / nv]));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
      idx.push(a, c, b, b, c, d, a + m, b + m, c + m, b + m, d + m, c + m);
    }
    const edge = (a, b) => idx.push(a, b, a + m, b, b + m, a + m);
    for (let i = 0; i < nu; i++) { if (!round) edge(i, i + 1); edge(nv * w + i + 1, nv * w + i); }
    if (!round) for (let j = 0; j < nv; j++) { edge((j + 1) * w, j * w); edge(j * w + nu, (j + 1) * w + nu); }
    return build(pos, cs, idx, uv);
  }
  // rounded limb through points, with a radius at each; flat < 1 squashes it
  function limb(pts, radii, col, o = {}) {
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), nv = q(o.nv || pts.length * 5, 4), nu = q(o.nu || 10, 5);
    const r = curve(radii.map((x, i) => [i / (radii.length - 1), x]));
    const up = o.up || V(0, 1, 0.01), frames = [];
    for (let j = 0; j <= nv; j++) {
      const t = cv.getTangentAt(j / nv), s = V().crossVectors(t, up).normalize();
      frames.push({ p: cv.getPointAt(j / nv), t, s, n: V().crossVectors(s, t) });
    }
    return skin((u, v) => {
      const cap = o.cap === undefined ? 0.06 : o.cap;
      const f = frames[Math.round(v * nv)], end = cap ? Math.sqrt(clamp(1 - (1 - clamp(Math.min(v, 1 - v) / cap)) ** 2)) : 1;
      const R = Math.max(0.0005, r(v) * end), a = u * TAU;
      return f.p.clone().addScaledVector(f.s, Math.cos(a) * R).addScaledVector(f.n, Math.sin(a) * R * (o.flat || 1));
    }, nu / K.Q, nv / K.Q, col);
  }
  function ball(r, col, sx = 1, sy = 1, sz = 1, n = 20) {
    return skin((u, v) => V(Math.cos(u * TAU) * Math.sin(v * Math.PI) * r * sx, Math.cos(v * Math.PI) * r * sy, -Math.sin(u * TAU) * Math.sin(v * Math.PI) * r * sz), n, Math.round(n * 0.7), col);
  }
  function at(g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
    return g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s)));
  }
  function join(list) {
    const pos = [], nor = [], col = [], idx = []; let off = 0;
    for (const g of list) {
      const a = g.attributes;
      for (const x of a.position.array) pos.push(x);
      for (const x of a.normal.array) nor.push(x);
      for (const x of a.color.array) col.push(x);
      for (const i of g.index.array) idx.push(i + off);
      off += a.position.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }

  /* ---------- the round playing-piece base every model stands on ---------- */
  function puck(R, top, topDark, side, seed) {
    const g = new THREE.Group(), r = rng(seed), ph = [r() * 6, r() * 6, r() * 6];
    const A = C(top), B = C(topDark), S = C(side), S2 = S.clone().multiplyScalar(0.62);
    const prof = [[0, 0], [0.5, 0], [0.86, -0.01], [0.95, -0.05], [0.985, -0.12], [1, -0.2], [1, -0.42], [0.96, -0.5], [0, -0.5]];
    const n = 40;
    const px = curve(prof.map((p, i) => [i / 8, p[0]])), py = curve(prof.map((p, i) => [i / 8, p[1]]));
    g.add(mesh(skin((u, v) => {
      const a = u * TAU, k = clamp(px(v), 0, 1) * R;
      const x = Math.cos(a) * k, z = -Math.sin(a) * k;
      const bump = v < 0.26 ? 0.035 * Math.sin(x * 2.3 + ph[0]) * Math.sin(z * 2.7 + ph[1]) * (1 - smooth(0.1, 0.26, v)) : 0;
      return V(x, py(v) + bump - 0.02, z);
    }, 72, n, (u, v, p) => {
      if (v > 0.56) return S2;
      if (v > 0.4) return S;
      return mix(A, B, smooth(-0.2, 0.5, Math.sin(p.x * 3.1 + ph[2]) * Math.cos(p.z * 2.6 + ph[0])));
    }), paint({ rimK: 0.12 }), '#2a1a22', 0.022));
    return g;
  }
  function pebbles(list, col) {
    return mesh(join(list.map(([x, z, r], i) => at(ball(r, C(col[i % col.length]), 1.15, 0.7, 0.95, 12), x, r * 0.3, z, 0, i * 1.7))), paint({ rimK: 0.15 }), '#2a1a22', 0.012);
  }

  /* ================= FIGEATER BEETLE, Cotinis mutabilis ================= */
  function beetle() {
    const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
    const ink = '#0d1f1a';
    const green = C('#3f8f3a'), deep = C('#1c6340'), tan = C('#c98f4a'), tanLt = C('#dfae66');
    const metal = C('#17805a'), metalLt = C('#46b56b'), black = C('#123a30');
    const velvet = paint({ spec: 0.16, gloss: 14, sheen: '#c9b23c', sheenK: 0.34, rim: '#f7ffb0', rimK: 0.3 });
    const shiny = paint({ spec: 0.75, gloss: 38, sheen: '#e0b23a', sheenK: 0.4, rim: '#c9ffd0', rimK: 0.4 });

    // underside and abdomen: metallic green with overlapping plates
    const bw = curve([[0, 0.02], [0.05, 0.36], [0.2, 0.78], [0.45, 0.98], [0.62, 0.98], [0.8, 0.84], [0.95, 0.5], [1, 0.05]]);
    body.add(mesh(skin((u, v) => {
      const a = u * TAU, plate = v < 0.52 ? 0.035 * Math.abs(Math.sin(v * 9.5 * Math.PI / 0.9)) : 0.02;
      const w = bw(v) * (0.94 + plate), s = Math.sin(a);
      return V(Math.cos(a) * w, 0.78 + (s > 0 ? s * w * 0.5 : s * w * 0.47), lerp(-1.72, 1.36, v));
    }, 40, 60, (u, v) => mix(metal, metalLt, 0.5 + 0.5 * Math.cos(v * 9.5 * TAU / 0.9))), shiny, ink));

    // wing covers: velvety green, tan along the outer edge and tip
    const ew = curve([[0, 0.98], [0.1, 1.1], [0.2, 1.1], [0.32, 1.045], [0.6, 1.0], [0.8, 0.86], [0.93, 0.6], [1, 0.36]]);
    const eh = curve([[0, 0.5], [0.12, 0.6], [0.4, 0.64], [0.7, 0.54], [0.9, 0.32], [1, 0.1]]);
    // each cover has a scooped notch low on its side: closed, it is a dark slit under a tan lip; in flight the hind wing comes out of it
    const notch = v => smooth(0.08, 0.2, v) * smooth(0.64, 0.44, v);
    for (const s of [1, -1]) {
      const fn = (u, v) => {
        const a = u * (1.72 - 0.27 * notch(v)), w = ew(v), h = eh(v);
        const x = Math.pow(Math.abs(Math.sin(Math.min(a, Math.PI / 2))), 0.82) * w - Math.max(0, a - Math.PI / 2) * 0.12;
        const y = (a < Math.PI / 2 ? Math.pow(Math.cos(a), 0.72) : -(a - Math.PI / 2) * 1.1) * h - 0.05 * Math.exp(-u * 26);
        return V(s * (x + 0.012), 0.84 + y, 0.42 - v * 2.02 + 0.1 * u * (1 - v) - 0.12 * Math.sin(u * 2.2) * smooth(0.8, 1, v));
      };
      const col = (u, v) => {
        const wob = 0.06 * Math.sin(v * 17) + 0.04 * Math.sin(v * 31 + 1);
        const edge = smooth(0.5, 0.74, u + wob * 0.8 + 0.18 * v), tip = smooth(0.78, 0.95, v + wob * 0.3 + 0.12 * u);
        const c = mix(green, deep, 0.35 + 0.65 * smooth(0.42, 0.05, u) + 0.15 * Math.sin(v * 9));
        return mix(c, mix(tan, tanLt, u), Math.max(edge, tip) * 0.95);
      };
      const f2 = s > 0 ? fn : (u, v) => fn(1 - u, v), c2 = s > 0 ? col : (u, v) => col(1 - u, v);
      body.add(mesh(sheet(f2, 26, 60, 0.07, c2), velvet, ink));
      const along = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
      // the pocket behind the slit, then the raised lip that frames it
      body.add(mesh(limb(along(9, q => { const v = lerp(0.08, 0.64, q), p = fn(1, v); return V(p.x - s * 0.085, 0.83, p.z); }), [0.03, 0.15, 0.17, 0.15, 0.03], (u, v) => mix(C('#1a1210'), C('#33201a'), 0.5 + 0.5 * Math.sin(v * 40)), { nu: 12, nv: 30, flat: 1 }), paint({ rimK: 0.05 }), null));
      body.add(mesh(limb(along(15, q => { const p = fn(1, lerp(0.05, 0.68, q)); return V(p.x + s * 0.025, p.y, p.z); }), [0.02, 0.05, 0.056, 0.05, 0.02], tanLt, { nu: 9, nv: 44 }), shiny, ink, 0.01));
    }

    // thorax shield: trapezoid, with the rear lobe that hides the little triangle between the wings
    const pw = curve([[0, 0.9], [0.08, 1.03], [0.25, 1.05], [0.6, 0.86], [0.85, 0.62], [0.96, 0.5], [1, 0.4]]);
    const ph = curve([[0, 0.58], [0.15, 0.63], [0.5, 0.58], [0.85, 0.38], [1, 0.22]]);
    body.add(mesh(sheet((u, v) => {
      const q = 1 - 2 * u, a = q * 1.75, sg = Math.sign(a), b = Math.abs(a), w = pw(v), h = ph(v);
      const x = Math.pow(Math.sin(Math.min(b, Math.PI / 2)), 0.85) * w - Math.max(0, b - Math.PI / 2) * 0.16;
      const y = b < Math.PI / 2 ? Math.pow(Math.cos(b), 0.7) * h : -(b - Math.PI / 2) * h;
      return V(sg * x, 0.84 + y, lerp(0.36, 1.42, v) - 0.26 * Math.exp(-((q / 0.3) ** 2)) * (1 - v) * (1 - v) + 0.06 * q * q * (1 - v));
    }, 44, 24, 0.08, (u, v) => {
      const q = Math.abs(1 - 2 * u), wob = 0.05 * Math.sin(v * 14 + (u > 0.5 ? 1 : 0));
      const c = mix(green, C('#5c9d3b'), smooth(0.5, 0, q) * 0.7);
      return mix(mix(c, deep, smooth(0.35, 0.6, q) * 0.5), mix(tan, tanLt, v), smooth(0.56, 0.72, q + wob));
    }), velvet, ink));

    // head: a flat square shovel with a turned-up lip and a horn, for breaking fruit skin
    const head = new THREE.Group(); head.position.set(0, 0.82, 1.3); body.add(head);
    const hw = curve([[0, 0.3], [0.25, 0.43], [0.5, 0.38], [0.8, 0.31], [0.94, 0.31], [1, 0.05]]);
    const hh = curve([[0, 0.28], [0.3, 0.31], [0.6, 0.21], [0.9, 0.11], [1, 0.02]]);
    const sq = (c, p) => Math.sign(c) * Math.pow(Math.abs(c), p);
    head.add(mesh(skin((u, v) => {
      const a = u * TAU;
      return V(sq(Math.cos(a), 0.62) * hw(v), sq(Math.sin(a), 0.75) * hh(v) + 0.1 * smooth(0.7, 1, v) - 0.13 * v, v * 0.76 - 0.06);
    }, 36, 26, (u, v) => mix(metalLt, metal, smooth(0.2, 0.9, v))), shiny, ink));
    head.add(mesh(limb([V(0, 0.14, 0.2), V(0, 0.22, 0.42), V(0, 0.44, 0.62)], [0.12, 0.085, 0.03], metalLt, { cap: 0.12 }), shiny, ink, 0.012));
    head.add(mesh(limb([V(-0.29, 0.04, 0.66), V(-0.14, 0.03, 0.71), V(0.14, 0.03, 0.71), V(0.29, 0.04, 0.66)], [0.028, 0.034, 0.034, 0.028], metal, { cap: 0.15 }), shiny, ink, 0.012));
    const eyeM = paint({ spec: 1, gloss: 60, rim: '#9fe0ff', rimK: 0.55 }), glint = paint({ glow: 1.2, rimK: 0 });
    for (const s of [1, -1]) {
      head.add(mesh(at(ball(0.2, C('#1b1218'), 0.85, 1, 1, 24), s * 0.4, 0.07, 0.17), eyeM, ink, 0.012));
      head.add(mesh(at(ball(0.05, C('#ffffff'), 1, 1, 1, 10), s * 0.505, 0.18, 0.29), glint, null));
      // antenna: short stalk ending in a club of three leaves
      const an = new THREE.Group(); an.position.set(s * 0.26, 0.06, 0.42); head.add(an); an.userData.s = s;
      const parts = [limb([V(0, 0, 0), V(s * 0.17, 0.08, 0.1), V(s * 0.28, 0.17, 0.27)], [0.045, 0.032, 0.03], black, { cap: 0.1 })];
      for (const k of [-1, 0, 1]) parts.push(limb([V(s * 0.28, 0.17, 0.27), V(s * (0.37 + k * 0.04), 0.23 + k * 0.05, 0.42), V(s * (0.42 + k * 0.09), 0.28 + k * 0.11, 0.55)], [0.025, 0.05, 0.035], metal, { cap: 0.18 }));
      an.add(mesh(join(parts), shiny, ink, 0.01)); (head.userData.ant ||= []).push(an);
    }

    // legs: thigh, toothed shin, five-bead foot, two claws
    const legs = [];
    const plan = [
      { r: [0.5, 0.56, 0.92], k: [1.12, 0.72, 1.26], a: [1.36, 0.16, 1.62], f: [1.5, 0.05, 1.96], t: 0.13 },
      { r: [0.62, 0.52, 0.28], k: [1.38, 0.74, 0.34], a: [1.68, 0.16, 0.22], f: [2.0, 0.05, 0.3], t: 0.13 },
      { r: [0.55, 0.52, -0.3], k: [1.26, 0.72, -0.86], a: [1.52, 0.16, -1.36], f: [1.7, 0.05, -1.7], t: 0.15 },
    ];
    plan.forEach((L, i) => { for (const s of [1, -1]) {
      const g = new THREE.Group(), M = p => V(p[0] * s, p[1], p[2]), r = M(L.r), k = M(L.k), a = M(L.a), f = M(L.f);
      g.position.copy(r); [k, a, f].forEach(p => p.sub(r)); const o = V(0, 0, 0);
      const midF = o.clone().lerp(k, 0.5).add(V(0, 0.05, 0)), parts = [];
      parts.push(limb([o, midF, k], [L.t * 0.9, L.t * 1.15, L.t * 0.72], metal, { cap: 0.12 }));
      const midT = k.clone().lerp(a, 0.55);
      parts.push(limb([k, midT, a], [0.075, 0.1, 0.115], black, { cap: 0.1 }));
      const out = k.clone().sub(a).normalize().cross(V(0, 1, 0)).normalize().multiplyScalar(i === 0 ? -s : s);
      if (i === 0) out.multiplyScalar(-1);
      for (const q of i === 0 ? [0.5, 0.75, 0.97] : [0.6, 0.97]) {
        const p = k.clone().lerp(a, q);
        parts.push(limb([p, p.clone().addScaledVector(out, 0.13).add(V(0, -0.04, 0))], [0.055, 0.012], black, { nv: 5, cap: 0.1 }));
      }
      for (let b = 0; b < 5; b++) { const p = a.clone().lerp(f, (b + 0.7) / 5.2); parts.push(at(ball(0.052, black, 1, 1, 1, 10), p.x, p.y - 0.02, p.z)); }
      const d = f.clone().sub(a).setY(0).normalize(), sd = V(-d.z, 0, d.x);
      for (const c of [1, -1]) parts.push(limb([f, f.clone().addScaledVector(d, 0.09).addScaledVector(sd, c * 0.06).add(V(0, 0.04, 0)), f.clone().addScaledVector(d, 0.17).addScaledVector(sd, c * 0.08).add(V(0, -0.02, 0))], [0.03, 0.024, 0.008], black, { nv: 8, nu: 6 }));
      g.add(mesh(join(parts), shiny, ink, 0.012)); g.userData = { s, i }; body.add(g); legs.push(g);
    } });

    // flight wings: they slide out from under closed covers, as in real flower chafers
    const wings = [], wm = paint({ opacity: 0.62, rimK: 0.5, rim: '#ffe9b0', double: true });
    for (const s of [1, -1]) {
      const g = new THREE.Group(); g.position.set(s * 0.92, 0.865, -0.12);
      const wfn = (u, v) => {
        const lead = 0.22 * Math.sin(v * Math.PI * 0.85), ch = curve([[0, 0.24], [0.1, 0.27], [0.32, 0.7], [0.65, 0.88], [0.9, 0.55], [1, 0.12]])(v);
        return V(s * v * 2.35, 0.12 * Math.sin(v * 3) - 0.05 * Math.sin(u * 9), lead - u * ch - 0.35 * v * v);
      };
      const vein = (u, v) => mix(C('#d9a05a'), C('#7b4a26'), Math.max(smooth(0.1, 0, u), smooth(0.9, 1, Math.abs(Math.cos(u * 10 - v * 2.4))) * 0.8));
      const w = mesh(sheet(s > 0 ? wfn : (u, v) => wfn(1 - u, v), 24, 24, 0.015, s > 0 ? vein : (u, v) => vein(1 - u, v)), wm, null);
      w.castShadow = false; g.add(w);
      // the stout amber hinge that ties the wing's front edge into the slit
      g.add(mesh(limb([V(-s * 0.06, 0, -0.03), V(s * 0.2, 0.02, 0.0), V(s * 0.62, 0.07, 0.1), V(s * 1.15, 0.12, 0.17)], [0.07, 0.06, 0.036, 0.012], (u, v) => mix(C('#6b3a1c'), C('#c98a48'), v), { nu: 8, nv: 20 }), shiny, ink, 0.008)); g.visible = false; g.userData.s = s; body.add(g); wings.push(g);
    }

    // base: garden soil and half a ripe fig
    const base = puck(2.55, '#8a5a3c', '#6f4430', '#e8b04a', 11);
    const figSkin = C('#5b2b57'), figGreen = C('#8a9a45');
    const fr = curve([[0, 0.02], [0.08, 0.3], [0.28, 0.56], [0.5, 0.56], [0.72, 0.34], [0.88, 0.14], [1, 0.09]]);
    const fig = new THREE.Group();
    fig.add(mesh(skin((u, v) => { const a = Math.PI + u * Math.PI, R = fr(v) * (1 + 0.02 * Math.cos(a * 14)); return V(Math.cos(a) * R, Math.sin(a) * R, v * 1.45 - 0.6); }, 40, 30,
      (u, v) => mix(mix(figSkin, C('#7d3c6c'), 0.5 + 0.5 * Math.cos(u * 44)), figGreen, smooth(0.6, 0.95, v))), paint({ spec: 0.2, gloss: 18 }), '#2a1024'));
    fig.add(mesh(sheet((u, v) => V((u * 2 - 1) * fr(v), 0.006 - 0.05 * Math.exp(-(((u * 2 - 1) * 2.4) ** 2 + ((v - 0.38) * 5) ** 2)), v * 1.45 - 0.6), 40, 40, 0.02, (u, v) => {
      const q = Math.abs(u * 2 - 1), e = Math.max(q, Math.abs(v - 0.42) / 0.46);
      const seed = Math.sin(u * 61) * Math.sin(v * 73) > 0.62 ? 1 : 0;
      const flesh = mix(C('#c93a52'), C('#ef7d74'), smooth(0.2, 0.72, e));
      return e > 0.93 ? figSkin : e > 0.76 ? C('#fbe9c6') : seed ? C('#ffe0a0') : flesh;
    }), paint({ spec: 0.35, gloss: 24, rimK: 0.1 }), null));
    fig.position.set(1.86, 0.36, 1.12); fig.rotation.set(0.3, 0.95, 0.12, 'YXZ'); fig.scale.setScalar(0.74); base.add(fig);
    base.add(pebbles([[1.7, -1.3, 0.13], [1.9, -1.05, 0.08], [-1.9, -0.7, 0.12], [0.75, 2.1, 0.1], [-0.6, -2.1, 0.09]], ['#a9815f', '#c6a27c']));
    G.add(base);

    let fly = 0, want = 0, until = 0, now = 0;
    return {
      group: G, base, get acting() { return want > 0; },
      act(d) { want = want ? 0 : 1; until = now + (d || 5); },
      update(t, dt) {
        now = t; if (want && t > until) want = 0;
        fly += (want - fly) * (1 - Math.exp(-dt * 3.2));
        if (fly < 0.002) fly = 0;
        const up = smooth(0.25, 1, fly);
        body.position.set(0, up * 0.95 + up * Math.sin(t * 3.1) * 0.07 + (1 - up) * Math.sin(t * 1.9) * 0.012, 0);
        body.rotation.set(-0.2 * up, 0, Math.sin(t * 2.2) * 0.05 * up);
        head.rotation.set(Math.sin(t * 1.1) * 0.04, Math.sin(t * 0.7) * 0.1, 0);
        head.userData.ant.forEach((a, i) => { const s = a.userData.s; a.rotation.set(Math.sin(t * 2.3 + i) * 0.12, s * Math.sin(t * 1.7 + i * 2) * 0.12, 0); });
        legs.forEach(g => { const { s, i } = g.userData; g.rotation.set((i === 2 ? 0.35 : i === 0 ? -0.1 : 0.1) * up, 0, -s * 0.28 * up + Math.sin(t * 5 + i) * 0.03 * up); });
        wings.forEach(g => {
          const s = g.userData.s, k = smooth(0.02, 0.5, fly);
          g.visible = k > 0.01; g.scale.set(Math.max(0.01, k), 1, lerp(0.25, 1, k));
          g.rotation.set(0, s * (1 - k) * 1.1, s * (0.18 + Math.sin(t * 46) * 0.5 * up));
        });
      },
    };
  }

  /* ================= CALIFORNIA POPPY, Eschscholzia californica ================= */
  function poppy() {
    const G = new THREE.Group(), ink = '#5a1d10', inkG = '#143a38';
    const leafA = C('#5f9f8c'), leafB = C('#8cc4a6'), stemC = C('#79b08f');
    const petalM = paint({ spec: 0.12, gloss: 12, rim: '#fff0a0', rimK: 0.35, glow: 0.12, sheen: '#ffb52e', sheenK: 0.2 });
    const greenM = paint({ rim: '#e6fff0', rimK: 0.25 }), goldM = paint({ glow: 0.25 }), pinkM = paint({});
    const heads = [], stems = [];

    function flower(size, maxOpen) {
      const g = new THREE.Group();
      // the pink rim (torus) under the petals: this species' giveaway
      g.add(mesh(skin((u, v) => {
        const a = u * TAU, R = curve([[0, 0.03], [0.35, 0.11], [0.55, 0.17], [0.68, 0.34], [0.78, 0.35], [0.88, 0.2], [1, 0.02]])(v);
        return V(Math.cos(a) * R, curve([[0, -0.36], [0.35, -0.24], [0.55, -0.1], [0.68, -0.02], [0.78, 0.02], [0.88, 0.03], [1, 0.03]])(v), Math.sin(a) * R);
      }, 28, 24, (u, v) => mix(stemC, C('#e8736a'), smooth(0.45, 0.68, v))), pinkM, ink, 0.012));
      const petals = [], nu = q(18, 5), nv = q(16, 4), rO = curve([[0, 0.05], [0.25, 0.4], [0.55, 0.84], [0.8, 1.16], [1, 1.42]]), yO = curve([[0, 0.02], [0.25, 0.14], [0.55, 0.44], [0.8, 0.68], [1, 0.8]]);
      const rC = curve([[0, 0.05], [0.25, 0.23], [0.55, 0.3], [0.8, 0.22], [1, 0.07]]);
      for (let k = 0; k < 4; k++) {
        const outer = k % 2;
        const fn = o => (u, v) => {
          const q = u * 2 - 1, vv = v * (1 - 0.2 * Math.pow(Math.abs(q), 2.6) * v);
          const spO = lerp(0.5, 0.98, smooth(0, 0.35, v)), th = k * Math.PI / 2 + q * lerp(1.15, spO, o) + (1 - o) * vv * 1.5;
          const wave = 0.05 * Math.sin(q * 7 + k * 2) * v * v * o + (0.03 * Math.cos(q * 13 + k)) * v ** 6 * o;
          const R = lerp(rC(vv) + 0.035 * q, rO(vv) * (1 + 0.05 * outer), o) + outer * 0.03;
          return V(Math.cos(th) * R, lerp(vv * 1.4, yO(vv) - outer * 0.07 * vv + 0.12 * q * q * v, o) + wave + 0.02, Math.sin(th) * R);
        };
        const col = (u, v) => { const q = u * 2 - 1; return mix(mix(C('#e84e0c'), C('#ff8a12'), smooth(0.05, 0.5, v)), C('#ffb52a'), smooth(0.55, 1, v) * 0.85 - 0.12 * (0.5 + 0.5 * Math.cos(q * 24)) * (1 - v)); };
        const geo = sheet(fn(1), nu / K.Q, nv / K.Q, 0.035, col);
        const m = mesh(geo, petalM, ink, 0.013); g.add(m); petals.push({ geo, fn });
      }
      // many stamens round a pistil with thread-like stigma lobes
      const st = [], r = rng(7);
      for (let i = 0; i < 20; i++) {
        const a = i / 20 * TAU + r() * 0.2, q = i % 2 ? 0.2 : 0.3, h = i % 2 ? 0.52 : 0.4;
        const p = V(Math.cos(a) * q, h, Math.sin(a) * q);
        st.push(limb([V(Math.cos(a) * 0.07, 0.03, Math.sin(a) * 0.07), p], [0.016, 0.016], C('#ff9a1c'), { nv: 3, nu: 5 }));
        st.push(limb([p, p.clone().add(V(Math.cos(a) * 0.05, 0.22, Math.sin(a) * 0.05))], [0.04, 0.034], C('#ffd84a'), { nv: 6, nu: 7, cap: 0.3 }));
      }
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; st.push(limb([V(0, 0.05, 0), V(0, 0.5, 0), V(Math.cos(a) * 0.12, 0.76, Math.sin(a) * 0.12), V(Math.cos(a) * 0.27, 0.8, Math.sin(a) * 0.27)], [0.04, 0.035, 0.022, 0.012], C('#ffe9a0'), { nu: 6 })); }
      const inner = mesh(join(st), goldM, '#8a3a08', 0.008); g.add(inner);
      g.scale.setScalar(size);
      let last = -1;
      const h = { g, maxOpen, set(o) {
        if (Math.abs(o - last) < 0.002) return; last = o;
        for (const p of petals) { p.geo.attributes.position.array.set(sheetArrays(p.fn(o), nu, nv, 0.035)); p.geo.attributes.position.needsUpdate = true; p.geo.computeVertexNormals(); p.geo.attributes.normal.needsUpdate = true; p.geo.computeBoundingSphere(); }
        const q = lerp(0.42, 1, o); inner.scale.set(q, 1, q);
      } };
      h.set(maxOpen); heads.push(h); return g;
    }
    // each stalk sways from the ground
    function stalk(x, z, pts, top, tilt, foot, rad = 0.052) {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const P = pts.map(p => V(...p)); g.add(mesh(limb(P, P.map((_, i) => lerp(rad * 1.25, rad, i / (P.length - 1))), stemC, { cap: 0 }), greenM, inkG, 0.012));
      const end = P[P.length - 1]; top.rotation.set(tilt[0], tilt[1], tilt[2], 'YXZ'); top.position.copy(end).add(V(0, foot * 0.93, 0).applyEuler(top.rotation)); g.add(top);
      g.userData.ph = x * 2 + z * 3; G.add(g); stems.push(g);
    }
    const f1 = flower(1, 1); stalk(0.1, 0.1, [[0, 0, 0], [0.05, 0.8, -0.05], [-0.04, 1.6, 0], [0, 2.1, 0.08]], f1, [0.42, 0.3, 0], 0.36);
    const f2 = flower(0.72, 0.62); stalk(-0.35, 0.25, [[0, 0, 0], [-0.25, 0.6, 0.12], [-0.72, 1.15, 0.28], [-0.92, 1.5, 0.35]], f2, [0.22, 0, 0.34], 0.26);
    const f3 = flower(0.62, 0.82); stalk(0.3, -0.25, [[0, 0, 0], [0.3, 0.6, -0.25], [0.72, 1.1, -0.62], [0.9, 1.42, -0.78]], f3, [-0.3, 0, -0.32], 0.223);

    // bud: petals still under the pointed sleeping cap
    const bud = new THREE.Group();
    bud.add(mesh(skin((u, v) => { const R = curve([[0, 0.03], [0.1, 0.17], [0.16, 0.18], [0.2, 0.13], [0.38, 0.19], [0.62, 0.14], [0.86, 0.04], [1, 0.004]])(v), a = u * TAU; return V(Math.cos(a) * R, v * 0.98 - 0.12, -Math.sin(a) * R); }, 22, 34,
      (u, v) => v < 0.19 && v > 0.06 ? C('#e8736a') : mix(C('#86bd92'), C('#d2b98a'), smooth(0.5, 1, v))), greenM, inkG, 0.013));
    stalk(0.35, 0.35, [[0, 0, 0], [0.2, 0.5, 0.2], [0.52, 0.95, 0.42], [0.62, 1.25, 0.46]], bud, [0.2, 0, -0.25], 0.12, 0.042);
    // seed capsule: long, slim and ribbed
    const cap = new THREE.Group();
    cap.add(mesh(skin((u, v) => { const a = u * TAU, R = curve([[0, 0.03], [0.05, 0.15], [0.09, 0.15], [0.12, 0.075], [0.5, 0.09], [0.85, 0.06], [1, 0.006]])(v) * (1 + 0.12 * Math.cos(a * 10) * smooth(0.1, 0.2, v)); return V(Math.cos(a) * R + 0.1 * v * v, v * 1.35 - 0.06, -Math.sin(a) * R); }, 40, 34,
      (u, v) => v < 0.105 ? C('#e0857a') : mix(C('#9cc58c'), C('#cbb27c'), smooth(0.3, 1, v))), greenM, inkG, 0.012));
    stalk(-0.2, -0.35, [[0, 0, 0], [-0.2, 0.4, -0.25], [-0.45, 0.8, -0.55], [-0.55, 1.05, -0.65]], cap, [-0.3, 0, 0.25], 0.06, 0.04);

    // blue-green leaves, cut again and again into threes
    function leaf(len, seed) {
      const r = rng(seed), parts = [], bend = t => V(0, len * (0.75 * t - 0.42 * t * t), len * (0.92 * t));
      const L = (a, b, w, c) => parts.push(limb([a, a.clone().lerp(b, 0.55).add(V(0, 0.025, 0)), b], [w * 0.55, w, w * 0.5], c, { nv: 7, nu: 6, flat: 0.45, cap: 0.2 }));
      parts.push(limb([0, 0.25, 0.5, 0.75, 1].map(bend), [0.034, 0.03, 0.028, 0.026, 0.02], leafA, { nv: 12, nu: 6 }));
      [[0.36, 0.5], [0.56, 0.46], [0.75, 0.34], [0.9, 0.22]].forEach(([t, w]) => { for (const s of [1, -1]) {
        const p = bend(t), l = len * w * (0.92 + r() * 0.16), q = p.clone().add(V(s * l * 0.62, 0.03, l * 0.36)); L(p, q, 0.04, leafA);
        for (const f of [-0.62, 0.05, 0.72]) { const d = V(s * Math.cos(f), 0.12, Math.sin(f) + 0.5).normalize(); L(q, q.clone().addScaledVector(d, l * (f > 0 && f < 0.1 ? 0.55 : 0.45)), 0.05, leafB); }
        L(p.clone().lerp(q, 0.5), p.clone().lerp(q, 0.5).add(V(s * 0.03, 0.04, l * 0.36)), 0.043, leafB);
      } });
      const e = bend(1); for (const f of [-0.6, 0, 0.6]) L(e, e.clone().add(V(Math.sin(f) * 0.2, -0.02, Math.cos(f) * 0.24)), 0.048, leafB);
      return join(parts);
    }
    const lv = [], r = rng(5);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + r() * 0.25, g = mesh(leaf(1.45 + r() * 0.45, 20 + i), greenM, inkG, 0.011); g.position.set(Math.sin(a) * 0.12, 0.02, Math.cos(a) * 0.12); g.rotation.set(i % 2 ? -0.32 : 0.02, a, 0, 'YXZ'); g.userData = { a, x: g.rotation.x }; G.add(g); lv.push(g); }

    const base = puck(2.35, '#d9b877', '#c79d5c', '#f28a1e', 3);
    base.add(pebbles([[1.6, 1.1, 0.14], [1.8, 0.8, 0.08], [-1.7, 1.05, 0.11], [-1.2, -1.6, 0.15], [1.0, -1.75, 0.1]], ['#b3a58e', '#d8cbb2']));
    G.add(base);

    let open = 1, want = 1;
    return {
      group: G, base, get acting() { return want === 0; },
      ready() { open = want = 0; }, // closed, about to bloom
      act(d) { if (d) { open = 0; want = 1; } else want = want ? 0 : 1; }, // with a time: bloom from closed
      update(t, dt) {
        open += clamp(want - open, -dt * 0.6, dt * 0.6);
        const o = smooth(0, 1, open);
        heads.forEach(h => h.set(h.maxOpen * o));
        stems.forEach(g => { const p = g.userData.ph; g.rotation.set(Math.sin(t * 1.1 + p) * 0.028, 0, Math.sin(t * 0.9 + p * 1.7) * 0.035); });
        lv.forEach((g, i) => { g.rotation.x = g.userData.x + Math.sin(t * 1.2 + i * 1.3) * 0.02; });
      },
    };
  }

  /* ================= SPRINGTIME AMANITA, Amanita velosa ================= */
  function amanita() {
    const G = new THREE.Group(), ink = '#4a2418';
    const capM = paint({ spec: 0.4, gloss: 26, rim: '#fff0d0', rimK: 0.3 }), whiteM = paint({ rim: '#ffffff', rimK: 0.2 });
    const cream = C('#fff6e6'), shade = C('#ecd6bf'), salmon = C('#f0a068'), buff = C('#f9c795'), white = C('#fffaf0'), dirt = C('#8a6247');
    const shrooms = [];

    // o: cap radius R, cap height H, flat (0 egg .. 1 open), stem height S, stem width W, patch size
    function shroom(o) {
      const g = new THREE.Group(), top = new THREE.Group(); top.position.y = o.S; g.userData.top = top;
      const N = 60, capY = r => o.H * Math.pow(Math.max(0, 1 - Math.pow(r, lerp(2.0, 2.5, o.flat))), lerp(0.62, 0.72, o.flat));
      // cap skin with the grooved (striate) margin
      top.add(mesh(skin((u, v) => {
        const a = u * TAU, q = v < 0.86 ? Math.sin(v / 0.86 * Math.PI / 2) : 1 - 0.07 * smooth(0.86, 1, v);
        const groove = 0.011 * o.R * Math.cos(a * N) * smooth(0.72, 0.97, q);
        const y = v < 0.86 ? capY(q) : -0.09 * o.R * smooth(0.86, 0.96, v) + 0.03 * o.R * smooth(0.95, 1, v);
        const R = q * o.R * (1 + 0.012 * Math.sin(a * 3 + 1));
        return V(Math.cos(a) * R, y + groove, -Math.sin(a) * R);
      }, N * 4, 38, (u, v) => {
        const q = Math.sin(Math.min(1, v / 0.86) * Math.PI / 2);
        const c = mix(salmon, buff, smooth(0.6, 1, q)); if (v > 0.93) return cream;
        return mix(c, C('#d98550'), 0.45 * smooth(0.8, 0.96, q) * (0.5 - 0.5 * Math.cos(u * TAU * N)));
      }), capM, ink, 0.018));
      // gills: every fin is real geometry
      const F = o.flat > 0.5 ? 56 : 40;
      top.add(mesh(skin((u, v) => {
        const a = u * TAU, q = lerp(0.95, o.W / o.R * 0.8, v), fin = 0.5 + 0.5 * Math.cos(a * F);
        const y = -0.045 * o.R + (o.flat * 0.12) * o.R * smooth(0.95, 0.3, q) - 0.13 * o.R * Math.pow(fin, 0.8) * smooth(0.95, 0.75, q) * smooth(0.1, 0.35, q);
        return V(Math.cos(a) * q * o.R, y, -Math.sin(a) * q * o.R);
      }, F * 6, 12, u => mix(shade, white, 0.5 + 0.5 * Math.cos(u * TAU * F)), true), whiteM, null));
      // cottony white patch: the torn top of the veil the mushroom hatched from
      if (o.patch) top.add(mesh(sheet((u, v) => {
        const a = -u * TAU, edge = o.patch * (1 + 0.1 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 7 + 2) + 0.04 * Math.sin(a * 13));
        const q = v * edge; return V(Math.cos(a) * q * o.R, capY(q) + 0.035 + 0.018 * Math.sin(a * 5 + q * 14) * smooth(0.15, 0.6, v), -Math.sin(a) * q * o.R);
      }, 64, 18, (u, v) => 0.085 * (1 - 0.55 * smooth(0.75, 1, v)), (u, v) => mix(white, shade, smooth(0.35, 0.9, Math.sin(u * TAU * 6) * Math.sin(v * 19 + Math.sin(u * TAU))) * 0.7), null, true), whiteM, ink, 0.013));
      g.add(top);
      // stem: no ring in this species, a few shaggy scales low down
      const sw = curve([[0, 1.5], [0.12, 1.42], [0.35, 1.08], [0.75, 0.92], [1, 1.0]]);
      g.add(mesh(skin((u, v) => {
        const a = u * TAU, sc = 0.055 * Math.max(0, Math.sin(v * 34 + Math.sin(a * 3) * 1.4)) * smooth(0.95, 0.5, v), R = o.W * (sw(v) + sc);
        return V(Math.cos(a) * R, v * (o.S + 0.06 * o.R), -Math.sin(a) * R);
      }, 30, 50, (u, v) => mix(white, shade, smooth(0.2, 1, Math.sin(v * 34 + Math.sin(u * TAU * 3) * 1.4 + 2.2)) * 0.6 * smooth(1, 0.4, v))), whiteM, ink));
      // volva: the thick torn cup at the foot
      const cw = curve([[0, 0.6], [0.2, 1.75], [0.55, 1.85], [0.85, 1.8], [1, 2.05]]);
      g.add(mesh(sheet((u, v) => {
        const a = u * TAU, R = o.W * cw(v) * (1 + 0.05 * Math.sin(a * 2 + 1)), h = o.cup * (1 + 0.2 * Math.sin(a * 3 + 0.5) + 0.12 * Math.sin(a * 7));
        return V(Math.cos(a) * R, -0.06 + v * h, Math.sin(a) * R);
      }, 48, 16, 0.07 + o.W * 0.1, (u, v) => mix(mix(dirt, shade, smooth(0, 0.35, v)), white, smooth(0.3, 0.7, v + 0.12 * Math.sin(u * TAU * 5))), null, true), whiteM, ink, 0.015));
      g.rotation.set(o.tilt[0], o.turn || 0, o.tilt[1]); g.position.set(o.x, 0, o.z); g.userData.ph = o.x * 3; g.userData.rot = g.rotation.clone();
      G.add(g); shrooms.push(g); return g;
    }
    const big = shroom({ x: 0.15, z: -0.3, R: 1.5, H: 0.72, flat: 1, S: 2.0, W: 0.25, patch: 0.5, cup: 0.62, tilt: [0.1, -0.05] });
    shroom({ x: -1.15, z: 0.75, R: 0.72, H: 0.72, flat: 0.2, S: 0.95, W: 0.2, patch: 0.72, cup: 0.42, tilt: [0.08, 0.12], turn: 1 });
    // the newest one, still mostly inside its white egg
    const egg = new THREE.Group(); egg.position.set(1.08, 0, 1.12); egg.rotation.set(0.1, 0.4, -0.12);
    egg.add(mesh(at(ball(0.4, (u, v) => mix(salmon, buff, v * 1.4), 1, 1.12, 1, 28), 0, 0.5, 0), capM, ink));
    egg.add(mesh(at(sheet((u, v) => { const a = -u * TAU, m = 0.75 + 0.16 * Math.sin(a * 3) + 0.08 * Math.sin(a * 7 + 1), p = v * m; return V(Math.cos(a) * Math.sin(p) * 0.44, Math.cos(p) * 0.49, -Math.sin(a) * Math.sin(p) * 0.44); }, 48, 12, 0.055, white, null, true), 0, 0.5, 0), whiteM, ink, 0.012));
    egg.add(mesh(sheet((u, v) => { const a = u * TAU, R = curve([[0, 0.25], [0.3, 0.46], [0.65, 0.5], [1, 0.47]])(v); return V(Math.cos(a) * R, -0.06 + v * (0.5 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 8)), Math.sin(a) * R); }, 48, 14, 0.08, (u, v) => mix(mix(dirt, shade, smooth(0, 0.35, v)), white, smooth(0.25, 0.6, v)), null, true), whiteM, ink, 0.014));
    G.add(egg);

    // base: oak woodland floor, with cupped, spine-toothed coast live oak leaves and an acorn
    const base = puck(2.4, '#6d4a38', '#583a30', '#7f9a52', 8);
    function oak(x, z, ry, s, c1, c2, y = 0.05, rx = 0, rz = 0) {
      const w = curve([[0, 0.03], [0.12, 0.2], [0.4, 0.36], [0.7, 0.3], [0.92, 0.12], [1, 0.02]]);
      const geo = sheet((u, v) => { const q = u * 2 - 1, tooth = 1 + 0.16 * Math.max(0, Math.cos(v * TAU * 5)) * smooth(0.6, 1, Math.abs(q)) * smooth(1, 0.9, v); return V(q * w(v) * tooth, 0.12 - 0.3 * q * q * w(v) - 0.32 * (v - 0.5) ** 2, v * 1.15 - 0.57); }, 12, 40, 0.03,
        (u, v) => mix(C(c1), C(c2), Math.max(smooth(0.09, 0.02, Math.abs(u - 0.5)), smooth(0.8, 1, Math.cos((v - Math.abs(u - 0.5) * 0.5) * 44)) * 0.5)), C(c2));
      const st = limb([V(0, 0.04, -0.55), V(0.02, 0.03, -0.7), V(0.05, 0.05, -0.82)], [0.022, 0.018, 0.02], C(c2), { nu: 6 });
      const m = mesh(join([geo, st]), paint({ spec: 0.22, gloss: 20 }), '#2f1a12', 0.012);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); m.scale.setScalar(s); base.add(m);
    }
    oak(-0.35, 1.75, 1.2, 0.95, '#c98a45', '#e6b777'); oak(1.75, 0.15, 0.2, 0.9, '#b06f3a', '#d9a468', 0.05, 0.05);
    oak(-1.75, -0.35, 2.7, 0.95, '#4f7f3c', '#a9c86a', 0.06, -0.06, 0.1); oak(-0.8, -1.6, 0.9, 0.9, '#a5673a', '#d3a066'); oak(1.05, -1.5, 2.2, 0.95, '#d09a55', '#efc78a', 0.05, 0.04, -0.08);
    oak(0.35, 0.72, 2.3, 0.8, '#8e5733', '#c58f5a', 0.04);
    const ac = new THREE.Group();
    ac.add(mesh(limb([V(0, 0, 0), V(0, 0, 0.25), V(0, 0, 0.52), V(0, 0, 0.62)], [0.13, 0.145, 0.07, 0.012], (u, v) => mix(C('#c07a34'), C('#7b431f'), v), { nv: 24, nu: 16, up: V(0, 1, 0) }), paint({ spec: 0.5, gloss: 30 }), '#2f1a12', 0.012));
    ac.add(mesh(at(skin((u, v) => { const a = u * TAU, R = curve([[0, 0.02], [0.3, 0.13], [0.8, 0.175], [1, 0.165]])(v) + 0.012 * Math.sin(a * 9 + v * 9) * Math.sin(v * 22); return V(Math.cos(a) * R, Math.sin(a) * R, v * 0.24 - 0.12); }, 30, 14, C('#a98a62')), 0, 0, 0), paint({ double: true }), '#2f1a12', 0.012));
    ac.position.set(0.28, 0.17, 1.72); ac.rotation.set(0.08, 1.1, 0, 'YXZ'); base.add(ac);
    G.add(base);

    // spores: white dust that drops from the gills and drifts
    const BEATS_ = 4, n = 420, sp = new Float32Array(n * 3), seeds = [], rr = rng(77);
    for (let i = 0; i < n; i++) seeds.push([rr() * TAU, Math.sqrt(0.08 + rr() * 0.85) * 1.4, Math.floor(rr() * BEATS_) * 0.78 + 0.42 + rr() * 0.16, 0.7 + rr() * 0.8, rr() * 6]);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sm = new THREE.PointsMaterial({ color: '#fffdf2', size: 0.07, transparent: true, opacity: 0, depthWrite: false });
    const dust = new THREE.Points(sg, sm); dust.frustumCulled = false; dust.visible = false; G.add(dust);

    // the ripe cap beats like a slow bellows; every beat squeezes out a puff of spores
    const BEAT = 0.78, BEATS = 5, beat = e => { const n = Math.floor(e / BEAT), q = e / BEAT - n; return e < 0 || n >= BEATS ? 0 : (q < 0.36 ? -0.45 * Math.sin(q / 0.36 * Math.PI) : Math.sin((q - 0.36) / 0.64 * Math.PI) * (1 - 0.25 * q)) * (1 - n * 0.09); };
    let start = -99, now = 0;
    return {
      group: G, base, get acting() { return now - start < 4.6; },
      act() { start = now; },
      update(t) {
        now = t; const e = t - start, on = e < 4.6, kick = e < 1.1 ? Math.sin(e * 17) * Math.exp(-e * 4.5) : 0;
        shrooms.forEach((g, i) => {
          const b = Math.sin(t * 1.5 + g.userData.ph) * 0.008 - kick * (i ? 0.05 : 0.09), r = g.userData.rot, p = beat(e) * (i ? 0.25 : 1);
          g.userData.top.scale.set((1 - b * 0.7) * (1 + 0.13 * p), (1 + b * 1.6) * (1 - 0.3 * p), (1 - b * 0.7) * (1 + 0.13 * p));
          g.rotation.set(r.x + Math.sin(t * 0.8 + i) * 0.012, r.y, r.z + Math.cos(t * 0.7 + i * 2) * 0.012);
        });
        egg.scale.set(1, 1 + Math.sin(t * 1.7) * 0.012 + kick * 0.05, 1);
        dust.visible = on;
        if (on) {
          for (let i = 0; i < n; i++) {
            const [a, r, d, s, ph] = seeds[i], k = Math.max(0, e - d), y = 1.9 - 0.1 * (1 - Math.exp(-k * 6)) - k * s * 0.62;
            const w = k * 0.32, R = r * (1 + 0.28 * (1 - Math.exp(-k * 3))); sp.set([0.15 + Math.cos(a + k * 0.35) * R + w + Math.sin(k * 2 + ph) * 0.1, k ? Math.max(0.05, y) : -9, -0.12 + Math.sin(a + k * 0.35) * R + Math.cos(k * 1.7 + ph) * 0.1], i * 3);
          }
          sg.attributes.position.needsUpdate = true; sm.opacity = 0.95 * smooth(4.6, 3.2, e);
        }
      },
    };
  }

  /* ---------- more shared tools for the group files ---------- */
  // painted picture for wings and patterned bodies
  function tex(w, h, draw) {
    const c = document.createElement('canvas'), k = Math.max(0.5, K.Q); c.width = w * k; c.height = h * k;
    const x = c.getContext('2d'); x.scale(k, k); draw(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  // picture for a rounded body: x runs round (0.5 = top midline, 0 and 1 = underside), y runs from the waist (0) to the tip (1)
  const pic = draw => tex(512, 512, x => { x.scale(512, 512); x.lineCap = x.lineJoin = 'round'; draw({
    x, fill(c) { x.fillStyle = c; x.fillRect(0, 0, 1, 1); return this; },
    grad(a, b, y0, y1) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 1, 1); return this; },
    dot(c, X, Y, r, ry) { x.fillStyle = c; for (const s of X === 0.5 ? [0] : [1, -1]) { x.beginPath(); x.ellipse(0.5 + s * Math.abs(X - 0.5), Y, r, ry || r, 0, 0, TAU); x.fill(); } return this; },
    poly(c, p, both = 1) { x.fillStyle = c; for (const s of both ? [1, -1] : [1]) { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(0.5 + s * (a - 0.5), b) : x.moveTo(0.5 + s * (a - 0.5), b)); x.fill(); } return this; },
    line(c, w, p) { x.strokeStyle = c; x.lineWidth = w; for (const s of [1, -1]) { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(0.5 + s * (a - 0.5), b) : x.moveTo(0.5 + s * (a - 0.5), b)); x.stroke(); } return this; },
    speck(cs, n, r, y0 = 0, y1 = 1, seed = 3) { const q = rng(seed); for (let i = 0; i < n; i++) { x.fillStyle = cs[i % cs.length]; const X = 0.5 + q() * 0.5, Y = lerp(y0, y1, q()), R = r * (0.5 + q()); for (const s of [1, -1]) { x.beginPath(); x.ellipse(0.5 + s * (X - 0.5), Y, R, R * 1.4, q(), 0, TAU); x.fill(); } } return this; },
  }); });

  // soft pointed hairs over a surface fn(u, v), swept toward `sweep`
  function fuzz(fn, n, len, wide, col, o = {}) {
    const r = rng(o.seed || 9), pos = [], cs = [], idx = [], e = 1e-3; n = q(n, 8);
    const mid = o.mid || V(0, 0, 0), sweep = o.sweep || V(0, 0, -0.6);
    for (let i = 0; i < n; i++) {
      const u = lerp(...(o.u || [0, 1]), r()), v = lerp(...(o.v || [0.04, 0.96]), r()), p = fn(u, v);
      const du = fn(u + e, v).sub(p), dv = fn(u, Math.min(1, v + e)).sub(p), nrm = du.cross(dv).normalize();
      if (nrm.dot(p.clone().sub(mid)) < 0) nrm.negate();
      const L = len * (0.65 + r() * 0.6), tip = p.clone().addScaledVector(nrm.clone().add(sweep).normalize(), L);
      const a = V().crossVectors(nrm, sweep.lengthSq() ? sweep : V(0, 0, 1)).normalize().multiplyScalar(wide / K.Q ** 0.5), b = V().crossVectors(nrm, a);
      const c = col.isColor ? col : col(u, v, p), dk = c.clone().multiplyScalar(0.72), k = pos.length / 3;
      p.addScaledVector(nrm, -len * 0.12);
      [p.clone().add(a), p.clone().sub(a).addScaledVector(b, 0.8), p.clone().addScaledVector(b, -0.9), tip].forEach((z, m) => { pos.push(z.x, z.y, z.z); const cc = m === 3 ? c : dk; cs.push(cc.r, cc.g, cc.b); });
      idx.push(k, k + 1, k + 3, k + 1, k + 2, k + 3, k + 2, k, k + 3);
    }
    outwardTips(pos, idx); return build(pos, cs, idx);
  }
  function outwardTips(pos, idx) { // each hair is its own little cone
    for (let i = 0; i < idx.length; i += 9) {
      const k = Math.floor(idx[i] / 4) * 4, P = j => V(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]);
      const c = P(k).add(P(k + 1)).add(P(k + 2)).add(P(k + 3)).multiplyScalar(0.25);
      const a = P(idx[i]), n = P(idx[i + 1]).sub(a).cross(P(idx[i + 2]).sub(a));
      if (n.dot(a.sub(c)) < 0) for (let j = i; j < i + 9; j += 3) [idx[j + 1], idx[j + 2]] = [idx[j + 2], idx[j + 1]];
    }
  }
  // turns act(seconds) into a 0..1 swell plus the time since it began
  function actor(dur) {
    let t0 = -99, d = dur, now = 0;
    return { start(x) { t0 = now; d = x || dur; }, at(t) { now = t; const e = t - t0; return { e, k: e < d ? smooth(0, 0.3, e) * smooth(d, d - 0.35, e) : 0, on: e < d }; }, get on() { return now - t0 < d; } };
  }
  function eye(r, n = 18) { return { m: paint({ spec: 1, gloss: 60, rim: '#9fe0ff', rimK: 0.5 }), g: (c, x, y, z, sx = 1, sy = 1, sz = 1) => at(ball(r, C(c), sx, sy, sz, n), x, y, z) }; }
  const glintM = () => paint({ glow: 1.2, rimK: 0 });

  const list = {}, reg = (id, fn) => { list[id] = fn; };
  reg(57665, beetle); reg(48225, poppy); reg(51314, amanita);
  // one jointed leg from the hip (0,0,0) to a foot at f, with a raised knee, a claw pair and optional spines
  function leg(f, kn, R, col, o = {}) {
    const P = (k, y) => V(f.x * k, y, f.z * k), pts = [V(0, 0, 0), P(0.24, kn * 0.6), P(0.5, kn), P(0.6, lerp(kn, f.y, 0.3)), P(0.85, f.y * 0.9), P(0.94, f.y + 0.01), P(1.1, f.y)], rad = (o.r || [0.85, 1.15, 0.8, 0.7, 0.58, 0.42, 0.3]).map(q => q * R), d = f.clone().setY(0).normalize();
    const parts = [limb(pts, rad, (u, v) => C(typeof col === 'function' ? col(v) : col), { nv: 40, nu: 8, cap: 0.03 })], cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    for (const c of [1, -1]) parts.push(limb([pts[6], pts[6].clone().addScaledVector(d, 0.07).add(V(-d.z * c * 0.045, 0, d.x * c * 0.045))], [R * 0.26, 0.004], C(o.claw || '#17131a'), { nu: 5, nv: 3 }));
    for (let i = 0; i < (o.spines || 0); i++) { const p = cv.getPointAt(0.45 + i / o.spines * 0.4); parts.push(limb([p, p.clone().add(V(0, -0.02, 0)).addScaledVector(d, 0.09).add(V(-d.z * 0.05 * (i % 2 ? 1 : -1), 0, d.x * 0.05 * (i % 2 ? 1 : -1)))], [0.014, 0.003], C(o.claw || '#17131a'), { nu: 4, nv: 2 })); }
    return join(parts);
  }
  Object.assign(K, { V, C, clamp, lerp, smooth, mix, TAU, rng, curve, paint, mesh, skin, sheet, limb, ball, at, join, puck, pebbles, weld, build, tex, pic, fuzz, actor, eye, glintM, leg });
  window.Species3D = { beetle, poppy, amanita, LIGHT, mats, inks, K, reg, list, make: id => list[id] && list[id]() };
})();
