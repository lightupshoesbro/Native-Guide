/* 3D pet models for the Pets tab. Built from species-3d by pets3d/build.py; edit the sources, not this file. */
/* Species models, built in code with three.js (UMD global THREE).
   PetLib3D.make(id) returns { group, base, update(t, dt), act(seconds), acting } in one shared style.
   This file holds the shared look and shape tools (PetLib3D.K) and the first three species.
   Each group file (butterflies.js, spiders.js ...) adds species with PetLib3D.reg(id, build).
   PetLib3D.K.Q is the mesh detail: 1 for the turntable, lower for the pop-up on phones.
   chunky closed shapes, painted vertex colours, soft three-step shading, a tinted ink line.
   Y is up and the ground is y = 0. */
(function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const C = h => new THREE.Color(h);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a.clone().lerp(b, clamp(t));
  const TAU = Math.PI * 2, K = { Q: 1, now: null, tune: {} };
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
  /* Fine surface detail drawn by the shader, so it stays sharp at any size: paint({ tex: 'bark', ts: 1, tk: 1, ax: [1, 1, 1] }).
     ts makes the grain finer, tk stronger, and ax stretches it (a small number along the grain). leaf and petal follow the shape's own length. */
  const TEX = { none: 0, bark: 1, leaf: 2, shell: 3, cut: 4, stone: 5, crumb: 6, petal: 7, frond: 8, skin: 9, net: 10 };
  const TEXSRC = `
    uniform float uTex, uTs, uTk; uniform vec3 uAx; varying vec3 vO; varying vec2 vT;
    float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float cells(vec3 p) { vec3 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), q = g + vec3(h31(i + g), h31(i + g + 7.3), h31(i + g + 13.7)) - f; float d = dot(q, q); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
    float grain; // height of the surface, for the shading
    vec3 detail(vec3 c) {
      vec3 p = vO * uAx * uTs; grain = 0.; float k = uTk;
      if (uTex < 1.5) { vec3 w = p * 5. + 1.3 * n3(p * 2.2); float r = 1. - abs(2. * n3(w) - 1.), r2 = 1. - abs(2. * n3(w * 2.3 + 9.) - 1.), f = n3(p * vec3(34.)); float cr = smoothstep(.72, .97, r) + .55 * smoothstep(.78, .98, r2); grain = -cr * .9 + f * .25; c *= 1. - k * (.5 * min(cr, 1.) - .16 * (1. - min(cr, 1.)) * n3(w * 1.7 + 4.) - .22 * (f - .5)); }
      else if (uTex < 2.5 || (uTex > 7.5 && uTex < 8.5)) { float x = uTex < 2.5 ? vT.x * 2. - 1. : cos(vT.x * 6.2832), a = abs(x), v = vT.y; float mid = smoothstep(.075, .02, a * (1. - .3 * v)); float s = fract(v * 9. - a * 1.5 * (1. - v * .4) + .1 * sin(a * 9.)), side = smoothstep(.12, .03, min(s, 1. - s)) * smoothstep(1., .75, a) * smoothstep(0., .1, v); float net = smoothstep(.09, .0, cells(vO * 26. * uTs)); float m = n3(vO * 7. * uTs) - .5; grain = -.8 * mid - .5 * side - .15 * net; vec3 vein = mix(c, vec3(.9, .96, .66), .42); c = mix(c * (1. + k * (.3 * m)), vein, k * clamp(mid * .95 + side * .62, 0., 1.)); c *= 1. - k * .13 * net * (1. - mid) - k * .1 * smoothstep(.06, .2, min(s, 1. - s)) * smoothstep(.5, .1, min(s, 1. - s)); }
      else if (uTex < 3.5) { float a = n3(p * 21.), b = n3(p * 6.), d = cells(p * 15.), pit = smoothstep(.22, .02, d); grain = -pit * .12; c *= 1. + k * (.12 * (a - .5) + .42 * (b - .5) - .1 * pit); c += k * .035 * smoothstep(.35, .75, d) * vec3(1., .96, .9); }
      else if (uTex < 4.5) { float a = n3(p * vec3(30.)), b = n3(p * vec3(9.)); grain = a * .3; c *= 1. + k * (.3 * (a - .5) + .24 * (b - .5)); }
      else if (uTex < 5.5) { float a = n3(p * 3.) * .6 + n3(p * 8.) * .4, b = n3(p * 40.), cr = smoothstep(.05, .0, abs(n3(p * 2.6 + 3.) - .5)); grain = a * .8 + b * .25 - cr * .7; c *= 1. + k * (.55 * (a - .5) + .3 * (b - .5) - .35 * cr); c = mix(c, vec3(.93, .92, .88), k * .5 * smoothstep(.83, .92, b)); }
      else if (uTex < 6.5) { float d = cells(p * 15.), e = cells(p * 34. + 5.), a = n3(p * 60.); grain = smoothstep(0., .5, d) * .9 + smoothstep(0., .5, e) * .35; c *= 1. + k * (.5 * (smoothstep(0., .4, d) - .62) + .24 * (smoothstep(0., .4, e) - .6) + .16 * (a - .5)); }
      else if (uTex < 7.5) { float x = vT.x * 2. - 1., v = vT.y, s = n3(vec3(x * 26. * uTs, v * 2.2, 1.)), t = n3(vec3(x * 60., v * 4., 5.)); grain = s * .3; c *= 1. + k * (.26 * (s - .5) + .13 * (t - .5)); }
      else if (uTex > 9.5) { float n1 = smoothstep(.1, .015, cells(vO * 9. * uTs)), n2 = smoothstep(.13, .02, cells(vO * 27. * uTs + 4.)), m = n3(vO * 2.6) * .6 + n3(vO * 8.) * .4; grain = -.75 * n1 - .4 * n2; c *= 1. + k * (.34 * (m - .5)); c = mix(c, c * vec3(1.12, 1.16, .9) + vec3(.045, .06, .015), k * clamp(n1 * .6 + n2 * .28, 0., 1.)); }
      else { float a = n3(p * 26.), d = cells(p * 34.); grain = a * .25; c *= 1. + k * (.2 * (a - .5) + .28 * (n3(p * 6.) - .5) - .12 * smoothstep(.2, .0, d)); }
      return c;
    }
    vec3 bumped(vec3 N, vec3 P, float h, float face) { vec3 sx = dFdx(P), sy = dFdy(P), r1 = cross(sy, N), r2 = cross(N, sx); float d = dot(sx, r1) * face; vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * N - g); }
`;
  function paint(o = {}) {
    if (o.tex === 'shell' && o.bump === undefined) o = { ...o, bump: 0.008 };
    const now = K.now;
    if (now) { o = { ...o }; const pt = now.parts && o.tex === undefined && !o.map && now.parts[o.part]; if (pt) Object.assign(o, pt); if (now.maps && o.map && o.tex === undefined && !o.opacity) Object.assign(o, now.maps); const sh = o.sh === undefined ? now.sh : o.sh; if (!o.keep && sh !== undefined) { o.gloss = lerp(12, o.gloss || 30, Math.sqrt(sh)); o.spec = (o.spec || 0) * sh; o.rimK = (o.rimK === undefined ? 0.28 : o.rimK) * lerp(0.45, 1, sh); } if (o.tex === undefined && now.tex && !o.map && !o.opacity && !o.glow) { o.tex = now.tex; o.ts = now.ts; o.tk = now.tk; if (o.bump === undefined) o.bump = now.bump || (o.tex === 'shell' ? 0.008 : undefined); } }
    const tx = TEX[o.tex] || 0;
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
    if (tx) Object.assign(u, { uTex: { value: tx }, uTs: { value: o.ts || 1 }, uTk: { value: o.tk === undefined ? 1 : o.tk }, uAx: { value: V(...(o.ax || [1, 1, 1])) } });
    m.userData.u = u;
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
      if (tx) {
        s.vertexShader = 'varying vec3 vO;varying vec2 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vT = uv;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', TEXSRC + 'void main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = max(vec3(0.), detail(diffuseColor.rgb));').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, grain * ${(o.bump === undefined ? 0.02 : o.bump).toFixed(4)}, 1.);`);
      }
    };
    m.customProgramCacheKey = () => tx ? 'tex' + (o.bump === undefined ? 0.02 : o.bump).toFixed(4) : 'plain';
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
    const pos = [], nor = [], col = [], idx = [], uv = []; let off = 0;
    for (const g of list) {
      const a = g.attributes;
      for (const x of a.position.array) pos.push(x);
      for (const x of a.normal.array) nor.push(x);
      for (const x of a.color.array) col.push(x);
      if (a.uv) for (const x of a.uv.array) uv.push(x); else for (let i = 0; i < a.position.count; i++) uv.push(0.5, 0.5);
      for (const i of g.index.array) idx.push(i + off);
      off += a.position.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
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
    }), paint({ rimK: 0.12, tex: 'none' }), '#2a1a22', 0.022));
    g.children.forEach(m => { m.userData.part = 'disc'; });
    return g;
  }
  function pebbles(list, col) {
    const m = mesh(join(list.map(([x, z, r], i) => at(ball(r, C(col[i % col.length]), 1.15, 0.7, 0.95, 12), x, r * 0.3, z, 0, i * 1.7))), paint({ rimK: 0.15 }), '#2a1a22', 0.012); m.userData.part = 'pebbles'; return m;
  }

  /* ================= FIGEATER BEETLE, Cotinis mutabilis ================= */
  function beetle() {
    const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
    const ink = '#0d1f1a';
    const green = C('#2f7530'), deep = C('#124a30'), tan = C('#ab7438'), tanLt = C('#c49050');
    const metal = C('#0f6446'), metalLt = C('#319556'), black = C('#123a30');
    const velvet = paint({ spec: 0.06, gloss: 14, sheen: '#c9b23c', sheenK: 0.24, rim: '#f7ffb0', rimK: 0.24 });
    const shiny = paint({ spec: 0.12, gloss: 16, sheen: '#e0b23a', sheenK: 0.16, rim: '#c9ffd0', rimK: 0.2 });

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
      const c = mix(green, C('#468430'), smooth(0.5, 0, q) * 0.7);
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
    const eyeM = paint({ spec: 1, gloss: 60, rim: '#9fe0ff', rimK: 0.55, tex: 'none' }), glint = paint({ glow: 1.2, rimK: 0, tex: 'none' });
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
        // heavy and clumsy: it wallows from side to side, sinks, and catches itself
        const dip = Math.max(0, Math.sin(t * 1.35 + 0.7)) ** 5;
        body.position.set((Math.sin(t * 1.7) * 0.26 + Math.sin(t * 2.9 + 1) * 0.07) * up, up * (0.98 - 0.26 * dip + Math.sin(t * 3.1) * 0.09) + (1 - up) * Math.sin(t * 1.9) * 0.012, Math.sin(t * 1.15 + 2) * 0.12 * up);
        body.rotation.set((-0.2 + 0.16 * dip + Math.sin(t * 2.6) * 0.06) * up, Math.sin(t * 1.25) * 0.14 * up, (-Math.cos(t * 1.7) * 0.17 + Math.sin(t * 3.7) * 0.05) * up);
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
    const petalM = paint({ part: 'petal', spec: 0.12, gloss: 12, rim: '#fff0a0', rimK: 0.35, glow: 0.12, sheen: '#ffb52e', sheenK: 0.2 });
    const greenM = paint({ part: 'wood', rim: '#e6fff0', rimK: 0.25 }), goldM = paint({ glow: 0.25 }), pinkM = paint({});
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
          const b = Math.sin(t * 1.5 + g.userData.ph) * 0.008 - kick * (i ? 0.05 : 0.09), r = g.userData.rot, p = beat(e - i * 0.1) * (i ? 0.75 : 1);
          g.userData.top.scale.set((1 - b * 0.7) * (1 + 0.13 * p), (1 + b * 1.6) * (1 - 0.3 * p), (1 - b * 0.7) * (1 + 0.13 * p));
          g.rotation.set(r.x + Math.sin(t * 0.8 + i) * 0.012, r.y, r.z + Math.cos(t * 0.7 + i * 2) * 0.012);
        });
        const jig = on ? smooth(0.3, 0.6, e) * smooth(4.5, 3.8, e) * (0.35 + 0.65 * Math.max(0, Math.sin(e * 4))) : 0; egg.scale.set(1, 1 + Math.sin(t * 1.7) * 0.012 + kick * 0.02, 1); egg.rotation.set(0.1 + Math.sin(e * 5.2) * 0.012 * jig, 0.4, -0.12 + Math.sin(e * 6.4) * 0.022 * jig); // the button only stirs a little
       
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
      const L = len * (0.65 + r() * 0.6), tip = p.clone().addScaledVector(nrm.clone().add(sweep).normalize(), L); if (o.not && (o.not(p) || o.not(tip) || o.not(p.clone().lerp(tip, 0.5)))) continue;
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
  function eye(r, n = 18) { return { m: paint({ spec: 1, gloss: 60, rim: '#9fe0ff', rimK: 0.5, tex: 'none' }), g: (c, x, y, z, sx = 1, sy = 1, sz = 1) => at(ball(r, C(c), sx, sy, sz, n), x, y, z) }; }
  const glintM = () => paint({ glow: 1.2, rimK: 0, tex: 'none' });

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
  Object.assign(K, { inkMat, V, C, clamp, lerp, smooth, mix, TAU, rng, curve, paint, mesh, skin, sheet, limb, ball, at, join, puck, pebbles, weld, build, tex, pic, fuzz, actor, eye, glintM, leg });
  window.PetLib3D = { beetle, poppy, amanita, LIGHT, mats, inks, K, reg, list, make: id => {
    if (!list[id]) return list[id];
    const was = K.now, Q = K.Q, t = K.tune[id] || {}, up = was && was.sh !== undefined ? was.sh : 1, sh = t.sh === undefined ? 1 : t.sh;
    K.now = { ...t, sh: Math.min(up, sh) }; if (K.now.sh === 1) delete K.now.sh; if (t.q && !was) K.Q = Q * t.q;
    try { return list[id](); } finally { K.now = was; K.Q = Q; }
  } };
})();

/* Movement and scene tools for the group files: jointed legs that plant their feet, little helper animals,
   parts that pop into growth, and simple effects (bits, smoke, fire, scent waves). */
(function () {
  const S = window.PetLib3D, K = S.K, { V, C, clamp, lerp, smooth, TAU, rng, paint, mesh, limb, ball, at, join } = K;
  const Z = V(0, 0, 1);

  // value over time from [time, value] pairs, easing in and out of each
  const tl = keys => e => { if (e <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (e <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], e)); return keys[keys.length - 1][1]; };
  // 0 to 1 with a springy overshoot; x in seconds
  const spring = (x, f = 13, d = 6) => x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(f * x);
  // growth in quick successive pops at the given times
  const pops = (e, at) => at.reduce((s, a) => s + spring(e - a), 0) / at.length;
  const actor = K.actor;

  /* ---- a jointed leg: straight thigh, shin and foot, posed by where the foot stands ---- */
  function ikLeg(o) {
    const hip = o.hip, rest = o.foot, r = o.r || 0.06, m = o.m, ink = o.ink || '#17131a', D = hip.distanceTo(rest), k = o.bend || 1.3, ra = o.ratio || 0.5, L1 = D * k * ra, L2 = D * k * (1 - ra), L3 = o.toe === undefined ? D * 0.28 : o.toe;
    const col = o.col, c = i => { const q = Array.isArray(col) ? col[Math.min(i, col.length - 1)] : col; return typeof q === 'function' ? (u, v) => C(q(v)) : C(q); }, sh = o.shape || [0.75, 1.15, 1, 0.72], sb = o.shin || [0.68, 0.72, 0.62, 0.5];
    const line = (L, rs, q, nv = 10) => limb(rs.map((_, i) => V(0, 0, L * i / (rs.length - 1))), rs.map(x => x * r), q, { nv, nu: o.nu || 8, cap: 0.05, up: V(0, 1, 0.01) });
    const A = new THREE.Group(), B = new THREE.Group(), F = new THREE.Group(), w = o.w || 0.009;
    const fi = o.fine || 1; A.add(mesh(line(L1, sh, c(0), 14 * fi), m, ink, w)); if (o.brush1) A.add(o.brush1(L1, r));
    const shin = [line(L2, sb, c(1), 18 * fi), ball(r * 0.74, c(1).isColor ? c(1) : C(typeof col[1] === 'function' ? col[1](0) : col), 1, 1, 1, 9)];
    for (let i = 0; i < (o.spines || 0); i++) { const z = L2 * lerp(0.3, 0.95, i / Math.max(1, o.spines - 1)), a = i * 2.4; shin.push(limb([V(0, 0, z), V(Math.cos(a) * r * (o.sl || 1.9), Math.sin(a) * r * (o.sl || 1.9), z + r * 1.4)], [r * 0.24, 0.003], C(o.claw || ink), { nu: 4, nv: 2 })); }
    B.add(mesh(join(shin), m, ink, w));
    const toe = []; { const n = o.beads || 4; for (let i = 0; i < n; i++) toe.push(limb([V(0, 0, L3 * i / n), V(0, 0, L3 * (i + 0.95) / n)], [r * 0.34 * (1 - i * 0.06), r * 0.46 * (1 - i * 0.06)], c(2), { nu: 6, nv: 4, cap: 0.12, up: V(0, 1, 0.01) })); for (const s of [1, -1]) toe.push(limb([V(0, 0, L3 * 0.96), V(s * r * 0.45, r * 0.2, L3 + r * 0.6), V(s * r * 0.6, -r * 0.2, L3 + r * 1.0)], [r * 0.2, r * 0.15, 0.003], C(o.claw || ink), { nu: 5, nv: 5 })); }
    F.add(mesh(join(toe), m, ink, w * 0.8));
    const g = new THREE.Group(); g.add(A, B, F); if (o.brush) B.add(o.brush(L2, r));
    const kn = V(0, 0, 0), d = V(0, 0, 0), p = V(0, 0, 0), qq = V(0, 0, 0);
    return { g, A, B, F, hip, rest, L1, L2, L3, pole: o.pole || V(0, 1, 0), s: Math.sign(rest.x) || 1, o,
      // a: ankle place, pole: where the knee points, dir: where the foot points (all in the parent's space)
      pose(a, pole, dir) {
        d.copy(a).sub(hip); let L = d.length(); if (L < 1e-4) { d.set(0, -1, 0); L = 1e-4; } d.divideScalar(L); const l = clamp(L, Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.004);
        const x = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)); p.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 1, 0); p.normalize();
        kn.copy(hip).addScaledVector(d, x).addScaledVector(p, h); A.position.copy(hip); A.quaternion.setFromUnitVectors(Z, qq.copy(kn).sub(hip).normalize());
        B.position.copy(kn); qq.copy(hip).addScaledVector(d, l).sub(kn).normalize(); B.quaternion.setFromUnitVectors(Z, qq); F.position.copy(kn).addScaledVector(qq, L2); F.quaternion.setFromUnitVectors(Z, qq.copy(dir).normalize());
      } };
  }
  /* A set of legs on a body. root moves over the ground and body tilts and bobs inside root; the feet stay planted and step by themselves.
     tuck 0..1 folds them up for flight. feet[i] can hold a place (in root space) that one foot reaches for. */
  function legSet(root, body, list, o = {}) {
    body.updateMatrix(); const legs = list.map((q, i) => { const L = ikLeg({ ...o, ...q }); body.add(L.g); L.row = q.row === undefined ? Math.floor(i / 2) : q.row; L.gang = (L.row + (L.s > 0 ? 0 : 1)) % 2;
      L.home = L.rest.clone().applyMatrix4(body.matrix); if (!q.air) L.home.y = q.y === undefined ? o.floor || 0.03 : q.y; const out = V(L.rest.x - L.hip.x, 0, L.rest.z - L.hip.z).normalize(); L.toe = q.toeDir || V(out.x, -0.12, out.z); L.fold = q.fold || V(L.hip.x * 1.1, L.hip.y - L.L2 * 0.35, L.hip.z + (L.row === 0 ? 0.35 : -0.35) * L.L1); L.foldPole = q.foldPole || V(L.s * 0.6, -0.5, L.row === 0 ? 1 : -1); L.foldToe = q.foldToe || V(0, -0.15, L.row === 0 ? 0.6 : -1); L.at = null; L.sw = null; return L; });
    const w = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), pl = V(0, 0, 0), td = V(0, 0, 0), inv = new THREE.Matrix4(), rot = new THREE.Matrix4(), last = V(0, 0, 0), vel = V(0, 0, 0); let lt = null;
    const step = o.step || 0.3, lift = o.lift || 0.16;
    function update(t, q = {}) {
      root.updateMatrix(); body.updateMatrix(); inv.copy(body.matrix).invert(); rot.extractRotation(inv); const dt = lt === null ? 0 : t - lt, tuck = q.tuck || 0; lt = t;
      if (dt > 0 && dt < 0.2) { vel.copy(root.position).sub(last).divideScalar(dt); } else vel.set(0, 0, 0); last.copy(root.position); const sp = vel.length(), snap = dt <= 0 || dt > 0.2 || q.snap;
      const swinging = [0, 0]; for (const L of legs) if (L.sw) swinging[L.gang]++;
      for (const L of legs) {
        w.copy(L.home).applyMatrix4(root.matrix); if (q.ground) w.y += q.ground(w.x, w.z); if (q.fit) q.fit(w, L); // where the foot would like to stand
        if (!L.at || snap || tuck > 0.5) { L.at = w.clone(); L.sw = null; } if (tuck > 0 && !L.sw) L.at.y = w.y;
        const err = Math.hypot(L.at.x - w.x, L.at.z - w.z);
        if (!L.sw && ((err > step && !swinging[1 - L.gang]) || err > step * 2.2 || (sp < 0.05 && err > 0.05 && !swinging[1 - L.gang]))) { L.sw = { f: L.at.clone(), k: 0, d: clamp(step * 0.8 / Math.max(sp, 0.5), 0.07, o.swing || 0.2) }; swinging[L.gang]++; }
        if (L.sw) { const z = L.sw; z.k = Math.min(1, z.k + dt / z.d); b.copy(w).addScaledVector(vel, z.d * 0.5); b.x += clamp(vel.x, -1.5, 1.5) * step * 0.3 / Math.max(sp, 0.4); b.z += clamp(vel.z, -1.5, 1.5) * step * 0.3 / Math.max(sp, 0.4); if (q.fit) q.fit(b, L); L.at.lerpVectors(z.f, b, smooth(0, 1, z.k)); L.at.y = lerp(z.f.y, w.y, smooth(0, 1, z.k)) + Math.sin(z.k * Math.PI) * lift; if (z.k >= 1) L.sw = null; }
        // stage space to root space to body space
        a.copy(L.at); if (tuck > 0) a.lerp(w, smooth(0, 0.45, tuck)); a.applyMatrix4(rm.copy(root.matrix).invert()); const free = q.feet && q.feet[legs.indexOf(L)]; let fr = 0; if (free) { fr = free.k === undefined ? 1 : free.k; if (free.dir) { b.copy(L.hip).applyMatrix4(body.matrix).addScaledVector(free.dir, (L.L1 + L.L2) * (free.reach || 0.95)); a.lerp(b, fr); } else a.lerp(free.p, fr); }
        a.applyMatrix4(inv); pl.copy(L.pole).applyMatrix4(rot); td.copy(L.toe).applyMatrix4(rot); if (free && free.toe) td.lerp(b.copy(free.toe).applyMatrix4(rot), fr); if (free && free.pole) pl.lerp(b.copy(free.pole).applyMatrix4(rot), fr);
        const tk = L.o.noTuck ? 0 : tuck; if (tk > 0) { a.lerp(L.fold, tk); pl.lerp(L.foldPole, tk); td.lerp(L.foldToe, tk); }
        L.pose(a, pl, td); if (L.o.shrink) { const s = lerp(1, L.o.shrink, tk); L.g.scale.setScalar(s); L.g.position.copy(L.hip).multiplyScalar(1 - s); }
      }
    }
    const rm = new THREE.Matrix4(); update(0); lt = null; return { legs, update };
  }
  // a body that travels: path(e) gives [x, z, heading]
  const walk = (keys) => { const x = tl(keys.map(k => [k[0], k[1]])), z = tl(keys.map(k => [k[0], k[2]])), h = tl(keys.map(k => [k[0], k[3]])); return (root, e) => { root.position.x = x(e); root.position.z = z(e); root.rotation.y = h(e); }; };

  // walks smoothly through [x, z] points and back to the start, facing the way it goes; stops: [[time, share of the way], …]
  K.loop = (pts, stops, k = 1) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0] / k, 0, p[1] / k)), true, 'centripetal'), w = tl(stops), p = V(0, 0, 0), q = V(0, 0, 0); return (root, e) => { const u = clamp(w(e), 0, 1) % 1; c.getPointAt(u, p); c.getTangentAt(u, q); root.position.x = p.x; root.position.z = p.z; root.rotation.y = Math.atan2(q.x, q.z); }; };

  // another species' model as a small helper in the scene, without its base
  function mini(id, scale, q = 0.4) { const Q = K.Q; K.Q = Math.min(Q, q); let m; try { m = S.make(id); } finally { K.Q = Q; } m.group.remove(m.base); m.group.scale.setScalar(scale); const g = new THREE.Group(); g.add(m.group); return { g, m, act: d => m.act(d), update: t => m.update(t, 0.016) }; }

  // quiets a helper animal down: its colors drift toward one tone, without shine and with a lighter outline
  K.soften = (g, col, k, ink) => { const c = C(col), done = new Set(); g.traverse(m => { if (!m.isMesh) return; if (m.userData.ink) { if (ink) m.material = K.inkMat(ink, 0.012); return; } const u = m.material.userData.u; if (u) { u.uSpec.value *= 0.1; u.uRimK.value *= 0.5; u.uSheenK.value = 0; } const A = m.geometry.attributes.color; if (A && !done.has(A)) { done.add(A); for (let i = 0; i < A.count; i++) A.setXYZ(i, lerp(A.getX(i), c.r, k), lerp(A.getY(i), c.g, k), lerp(A.getZ(i), c.b, k)); A.needsUpdate = true; } }); return g; };

  /* ---- parts that pop out one by one: each closed piece of a joined shape scales from its first point ---- */
  function popper(geo, birth, tuck) { // tuck: pieces that are not out yet wait inside the base, so their outlines leave no specks
    const P = geo.attributes.position, n = P.count, base = P.array.slice(), id = new Int32Array(n).map((_, i) => i), find = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; }, ix = geo.index.array;
    for (let i = 0; i < ix.length; i += 3) { const a = find(ix[i]), b = find(ix[i + 1]), c = find(ix[i + 2]), m = Math.min(a, b, c); id[a] = id[b] = id[c] = m; }
    const of = new Int32Array(n), roots = [], map = new Map(); for (let i = 0; i < n; i++) { const r = find(i); if (!map.has(r)) { map.set(r, roots.length); const p = V(base[r * 3], base[r * 3 + 1], base[r * 3 + 2]); roots.push({ p, b: birth(p, roots.length), k: 1 }); } of[i] = map.get(r); }
    let last = null;
    // f(birth, piece) gives the size of a piece, 1 when grown
    return f => { let ch = false; for (const r of roots) { const k = f === null ? 1 : Math.max(0.0001, f(r.b, r)); if (Math.abs(k - r.k) > 1e-4) { r.k = k; ch = true; } } if (!ch && last !== null) return; last = 1; const a = P.array; for (let i = 0; i < n; i++) { const r = roots[of[i]], j = i * 3; if (r.k <= 1e-4 && tuck) { a[j] = a[j + 2] = 0; a[j + 1] = -0.12; continue; } a[j] = r.p.x + (base[j] - r.p.x) * r.k; a[j + 1] = r.p.y + (base[j + 1] - r.p.y) * r.k; a[j + 2] = r.p.z + (base[j + 2] - r.p.z) * r.k; } P.needsUpdate = true; };
  }

  /* ---- bits: many copies of one small shape, each placed by fn(i, e, t, o) with o.p, o.r and o.s (0 hides it) ---- */
  function bits(geo, mat, n, fn, o = {}) {
    const m = new THREE.InstancedMesh(geo, mat, n), D = new THREE.Object3D(), q = { p: D.position, r: D.rotation, s: 1, sv: null }; m.frustumCulled = false; m.castShadow = o.shadow !== false; m.receiveShadow = false; m.visible = false;
    const seed = Array.from({ length: n }, (() => { const r = rng(o.seed || 77); return () => [r(), r(), r(), r()]; })());
    return { m, update(e, t, on = true) { m.visible = on; if (!on) return; for (let i = 0; i < n; i++) { q.s = 1; q.sv = null; D.rotation.set(0, 0, 0); fn(i, e, t, q, seed[i]); if (q.sv) D.scale.copy(q.sv); else D.scale.setScalar(Math.max(0.0001, q.s)); D.updateMatrix(); m.setMatrixAt(i, D.matrix); } m.instanceMatrix.needsUpdate = true; } };
  }
  const flat = (hex, op) => new THREE.MeshBasicMaterial({ color: hex, vertexColors: true, transparent: !!op, opacity: op || 1, depthWrite: !op });
  // rising puffs of smoke or gas; src(i, seed) gives where each starts
  function smoke(o) { const L = o.life || 1.5; return bits(ball(1, C('#ffffff'), 1, 1, 1, 10), flat(o.col || '#ffffff', o.op || 0.4), o.n || 16, (i, e, t, q, s) => { const c = e - i / o.n * (o.span || L), k = c < 0 ? -1 : o.once ? (c > L ? -1 : c / L) : (c % L) / L; if (k < 0) { q.s = 0; return; } const p = o.src(i, s); q.p.set(p.x + Math.sin(k * 5 + s[0] * 6) * (o.curl === undefined ? 0.12 : o.curl) + (o.dx || 0) * k, p.y + k * (o.rise || 1), p.z + Math.cos(k * 4 + s[1] * 6) * (o.curl === undefined ? 0.12 : o.curl) + (o.dz || 0) * k); if (o.push) o.push(q.p, k, s); q.s = (o.r || 0.16) * (0.4 + k) * (0.7 + s[2] * 0.6) * smooth(1, 0.55, k) * smooth(0, 0.12, k); }, { shadow: false, seed: o.seed }); }
  // a cartoon fire: soft flame shapes that shrink as they rise
  function fire(o) { const g = new THREE.Group(), geo = K.skin((u, v) => { const r = Math.sin(v * Math.PI) ** 0.7 * (1 - v * 0.55) * 0.62; return V(Math.cos(u * TAU) * r, v * 2 - 0.4, -Math.sin(u * TAU) * r); }, 10, 10, C('#ffffff')), R = o.r || 1, H = o.h || 1.6, L = [['#e8391c', 1, 26], ['#ff8a1c', 0.74, 24], ['#ffd84a', 0.48, 20]].map(([c, s, n], j) => bits(geo, flat(c), n, (i, e, t, q, sd) => { const life = 0.55 + sd[3] * 0.3, k = ((t + sd[0] * life) % life) / life, a = sd[1] * TAU, rr = Math.sqrt(sd[2]) * R * (1 - j * 0.16); q.p.set(o.x + Math.cos(a) * rr * (1 - k * 0.5), o.y + k * H * (1 - rr / R * 0.45) * o.k() - 0.1, o.z + Math.sin(a) * rr * (o.flat || 0.5) + j * 0.12 * (o.front || 1)); q.r.set(0, 0, Math.sin(t * 9 + i) * 0.2); q.s = (o.size || 0.42) * s * smooth(1, 0.2, k) * smooth(0, 0.15, k) * o.k(); }, { shadow: false, seed: 5 + j }));
    L.forEach(b => g.add(b.m)); return { g, update(t, on) { L.forEach(b => b.update(0, t, on)); } }; }
  // see-through ribbons that ripple through the air, for scents
  function waves(o) {
    const g = new THREE.Group(), U = { t: { value: 0 }, k: { value: 0 } }, cs = o.cols, n = o.n || 3;
    for (let i = 0; i < n; i++) {
      const geo = new THREE.PlaneGeometry(1, 1, 60, 6), a = C(cs[i % cs.length]), b = C(cs[(i + 1) % cs.length]);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: U.t, k: U.k, a: { value: a }, b: { value: b }, ph: { value: i * 2.1 }, w: { value: o.w || 2.6 }, h: { value: o.h || 1.1 }, r: { value: (o.r || 0.7) + i * (o.dr === undefined ? 0.28 : o.dr) }, y0: { value: (o.y || 1.6) + i * (o.dy || 0.16) }, rise: { value: o.rise || 0.5 }, op: { value: o.op || 0.75 }, rb: { value: o.rainbow ? 1 : 0 } },
        vertexShader: 'uniform float t,ph,w,h,r,y0,k,rise;varying vec2 q;void main(){q=uv;float a=(uv.x-.5)*w+ph+t*.35;float rr=r+.22*sin(uv.x*9.+t*1.7+ph);vec3 p=vec3(cos(a)*rr,y0+(uv.y-.3)*h*(.7+.3*sin(uv.x*7.+t*2.+ph))+.16*sin(uv.x*11.-t*2.3+ph)+rise*k,sin(a)*rr);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader: 'uniform vec3 a,b;uniform float t,k,op,ph,rb;varying vec2 q;vec3 hue(float x){return clamp(abs(mod(x*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}void main(){vec3 c=mix(a,b,.5+.5*sin(q.x*8.+t+ph));if(rb>.5){float s=floor(clamp(q.y,0.,.999)*6.)/6.;c=mix(vec3(1.),hue(s*.82),.72);}float e=smoothstep(0.,.18,q.x)*smoothstep(1.,.82,q.x);float v=rb>.5?smoothstep(0.,.05,q.y)*smoothstep(1.,.95,q.y):smoothstep(0.,.12,q.y)*pow(1.-q.y,.8)*1.25;float s2=rb>.5?1.:.72+.28*sin(q.x*46.+t*3.+ph);gl_FragColor=vec4(c,e*v*s2*op*k);\n#include <colorspace_fragment>\n}' });
      const s = new THREE.Mesh(geo, m); s.frustumCulled = false; s.userData.fx = 1; s.renderOrder = 5; g.add(s);
    }
    g.position.set(o.x || 0, 0, o.z || 0); g.visible = false; return { g, update(t, k) { U.t.value = t; U.k.value = k; g.visible = k > 0.01; } };
  }
  Object.assign(K, { tl, spring, pops, ikLeg, legSet, walk, mini, popper, bits, flat, smoke, fire, waves });
})();
/* A belly that can really curl: bend(c) rolls the tube downward by c radians over its length, from z0 back to z0 - len. */
PetLib3D.K.bender = function (geo, z0, len, y0) {
  const P = geo.attributes.position, N = geo.attributes.normal, p = P.array.slice(), n = N.array.slice(), cy = y0 || 0; let last = 0;
  return { bend(c) {
    if (Math.abs(c - last) < 0.002) return; last = c; const a = P.array, m = N.array;
    for (let i = 0; i < p.length; i += 3) {
      const s = z0 - p[i + 2], q = Math.min(1.1, Math.max(0, s / len)), th = c * q, r = p[i + 1] - cy, sn = Math.sin(th), cs = Math.cos(th), k = Math.abs(c) < 1e-4 ? 0 : len / c;
      const dz = k ? k * sn : s, dy = k ? k * (1 - cs) : 0, ex = s > 0 && s <= len * 1.1 ? 1 : 0, ZZ = ex ? z0 - dz - r * sn : p[i + 2], YY = ex ? cy - dy + r * cs : p[i + 1];
      a[i + 1] = YY; a[i + 2] = ZZ; m[i + 1] = n[i + 1] * cs + n[i + 2] * sn; m[i + 2] = n[i + 2] * cs - n[i + 1] * sn;
    } P.needsUpdate = N.needsUpdate = true; },
  // where a point s along the middle ends up, with its angle
  tip(c, s) { const k = Math.abs(c) < 1e-4 ? 0 : len / c, th = c * s / len; return { y: cy - (k ? k * (1 - Math.cos(th)) : 0), z: z0 - (k ? k * Math.sin(th) : s), a: -th }; } };
};
/* Small scene pieces shared by several species. */
(function () {
  const K = PetLib3D.K, { V, C, mix, lerp, smooth, TAU, paint, mesh, limb, ball, at, join, skin } = K;
  K.twig = (pts, rad, o = {}) => mesh(limb(pts, rad, o.col || ((u, v) => mix(C(o.a || '#6f5238'), C(o.b || '#a07c50'), 0.5 + 0.5 * Math.sin(v * 50 + Math.cos(u * TAU) * 2.2))), { nv: o.nv || 50, nu: o.nu || 12, cap: 0.03 }), paint(o.bark ? { rimK: 0.12, tex: 'bark', ax: o.bark, ts: 1.5, bump: 0.02 } : { rimK: 0.2 }), o.ink || '#2c2018', 0.012);
  // a simple leaf along +Z
  K.frond = (L, W, a, b, o = {}) => skin((u, v) => { const q = Math.sin(Math.min(1, v * 1.03) * Math.PI) ** (o.p || 0.8) * W, t = u * TAU; return V(Math.cos(t) * q, Math.sin(t) * 0.02 + (o.bend || -0.15) * v * v * L + (o.fold || 0.35) * Math.abs(Math.cos(t)) * q, v * L); }, o.nu || 14, o.nv || 14, (u, v) => mix(C(a), C(b), Math.abs(Math.cos(u * TAU)) < 0.22 ? 1 : v * 0.5));
  // an aphid that can shuffle about
  // R: radius of the round stem it stands on, so all six feet reach down to the surface
  K.aphid = (r, col, R) => { const g = new THREE.Group(), m = paint({ spec: 0.12, rimK: 0.2, tex: 'skin' }), c = C(col || '#b8d84a'), c2 = c.clone().offsetHSL(0.02, 0.05, -0.12), body = new THREE.Group(), lm = C('#6b7a2c'), lk = C('#3d4a18'), drop = x => R ? Math.sqrt(R * R - x * x) - R : 0;
    const p = [skin((u, v) => { const a = u * TAU, w = Math.sin(Math.min(1, v * 0.97 + 0.02) * Math.PI) ** 0.6 * (0.62 + 0.5 * v) * (1 + 0.035 * Math.cos(v * 40)); return V(Math.cos(a) * w * r * 0.82, r * 0.78 + Math.sin(a) * w * r * 0.72 + 0.12 * r * v, lerp(0.75, -1.35, v) * r); }, 22, 34, (u, v) => mix(c, c2, 0.5 + 0.5 * Math.cos(v * 40) * 0.6)), at(ball(r * 0.44, c, 1, 0.88, 0.9, 14), 0, r * 0.68, r * 1.0)];
    for (const s of [1, -1]) p.push(limb([V(s * r * 0.2, r * 0.95, r * 1.25), V(s * r * 0.5, r * 1.45, r * 1.35), V(s * r * 0.75, r * 1.55, r * 0.7), V(s * r * 0.85, r * 1.45, r * 0.1)], [r * 0.08, r * 0.055, r * 0.045, 0.003], (u, v) => mix(lm, lk, v), { nu: 6, nv: 14 }), limb([V(s * r * 0.35, r * 1.25, -r * 0.85), V(s * r * 0.45, r * 1.65, -r * 1.25)], [r * 0.1, r * 0.075], lk, { nu: 7, nv: 4 }), at(ball(r * 0.12, C('#2a1418'), 1, 1, 1, 8), s * r * 0.38, r * 0.8, r * 1.2)); body.add(mesh(join(p), m, '#33431a', 0.007)); g.add(body);
    const legs = []; for (const s of [1, -1]) [[0.62, 1.25], [0.12, 0.2], [-0.4, -1.25]].forEach(([z, fz], i) => { const h = new THREE.Group(), hip = V(s * r * 0.45, r * 0.55, z * r), fx = s * r * 1.45, foot = V(fx, drop(fx) + 0.006, fz * r), kn = V(s * r * 1.12, r * 1.02, lerp(z, fz, 0.55) * r), q = v => v.clone().sub(hip), an = foot.clone().lerp(kn, 0.2), claw = foot.clone().add(V(-s * r * 0.12, -r * 0.05, (i === 2 ? -1 : 1) * r * 0.2)); h.position.copy(hip); h.add(mesh(join([limb([q(hip), q(kn)], [r * 0.1, r * 0.085], lm, { nu: 7, nv: 5 }), at(ball(r * 0.09, lm, 1, 1, 1, 7), ...q(kn).toArray()), limb([q(kn), q(an)], [r * 0.075, r * 0.055], (u, v) => mix(lm, lk, v), { nu: 7, nv: 5 }), limb([q(an), q(foot), q(claw)], [r * 0.05, r * 0.055, r * 0.02], lk, { nu: 6, nv: 6 })]), m, '#33431a', 0.005)); body.add(h); legs.push({ h, s, g: (i + (s > 0 ? 0 : 1)) % 2 }); });
    // a walk of three legs at a time; kick: caught and struggling; curl: legs drawn in
    g.userData.step = (ph, k, kick = 0, curl = 0, t = 0) => { legs.forEach((l, i) => { const a = ph + l.g * Math.PI; l.h.rotation.set(Math.sin(a) * k * 0.9 + kick * 0.35 * Math.sin(i * 2.3), -l.s * Math.cos(a) * k * 0, l.s * (Math.max(0, Math.cos(a)) * k * 0.6 + curl * 0.35 + kick * 0.3 * Math.cos(i * 1.7))); }); body.position.y = Math.sin(t * 2.2) * r * 0.03; };
    return g; };
  // a caterpillar made of rings that ripples as it crawls along +Z
  K.grub = o => { const g = new THREE.Group(), n = o.n || 9, segs = [], m = paint({ spec: 0.3, gloss: 18, rimK: 0.3 }), R = o.r || 0.16, L = o.len || 1.3; for (let i = 0; i < n; i++) { const v = i / (n - 1), r = R * (i ? lerp(1.05, 0.72, Math.max(0, v - 0.6) / 0.4) : 0.95), p = [skin((u, w) => { const a = u * TAU, q = Math.sin(w * Math.PI) ** 0.45 * r; return V(Math.cos(a) * q, Math.sin(a) * q, lerp(0.62, -0.62, w) * L / n); }, 16, 12, (u, w) => i ? C(o.col(w, Math.sin(u * TAU))) : C(o.head || o.col(0.5, 0)))]; if (!i) for (const s of [1, -1]) p.push(at(ball(r * 0.2, C('#17131a'), 1, 1, 1, 8), s * r * 0.6, r * 0.25, r * 0.62)); else for (const s of [1, -1]) if (i < 4 || i > 5) p.push(limb([V(s * r * 0.45, -r * 0.6, 0), V(s * r * 0.6, -r * 1.15, 0.01)], [r * 0.28, r * 0.2], C(o.foot || '#2a2224'), { nu: 6, nv: 3 })); if (o.horn && (i === 1 || i === n - 1)) for (const s of [1, -1]) p.push(limb([V(s * r * 0.4, r * 0.8, 0), V(s * r * 0.7, r * (i === 1 ? 2.2 : 1.5), i === 1 ? r * 0.8 : -r * 0.6)], [r * 0.14, 0.004], C('#17131a'), { nu: 5, nv: 4 })); const s = new THREE.Group(); s.add(mesh(join(p), m, o.ink || '#241a18', 0.009)); s.userData.z = L * (0.5 - v); g.add(s); segs.push(s); }
    return { g, segs, R, update(t, k = 1, sp = 6) { segs.forEach((s, i) => { const w = Math.max(0, Math.sin(i * 0.8 - t * sp)) * k; s.position.set(0, R * 1.15 + w * R * 0.45, s.userData.z + w * 0.02); s.rotation.set(Math.cos(i * 0.8 - t * sp) * 0.18 * k, 0, 0); }); } }; };
})();
/* Wood to stand on. */
(function () {
  const K = PetLib3D.K, { V, C, mix, smooth, TAU, paint, mesh, skin, rng } = K;
  // a thick round cut from a tree: rings and drying cracks on top, bark round the side
  K.slab = (R, o = {}) => { const g = new THREE.Group(), ed = a => 1 + 0.022 * Math.sin(a * 5 + 1) + 0.014 * Math.sin(a * 11 + 2) + 0.009 * Math.sin(a * 23), cr = [0.7, 2.3, 3.6, 5.2], cx = 0.32, cz = -0.22, crack = (a, k) => cr.reduce((s, c, i) => { let d = Math.abs(((a - c - 0.09 * Math.sin(k * 9 + i) + Math.PI) % TAU + TAU) % TAU - Math.PI) * k; return Math.max(s, smooth(0.032 * k, 0.006, d) * smooth(0.3 + i * 0.13, 0.62 + i * 0.09, k)); }, 0);
    g.add(mesh(skin((u, v) => { const a = u * TAU, k = v * ed(a); return V(Math.cos(a) * k * R * 1.0, -0.012 - 0.05 * crack(a, v) - 0.05 * smooth(0.965, 1, v), -Math.sin(a) * k * R * 0.985); }, 200, 60, (u, v, p) => { const a = u * TAU, d = Math.hypot(p.x - cx * (1 - v), p.z - cz * (1 - v)) / R * (1 + 0.03 * Math.sin(a * 3) + 0.018 * Math.sin(a * 7 + 1)), w = 0.5 + 0.5 * Math.sin(d * 62 + 5 * Math.sin(d * 7)); return mix(mix(mix(C('#dcb67c'), C('#b98a52'), w * w), C('#8f6238'), 0.55 * smooth(0.62, 0.3, d)), C('#4a3020'), Math.max(crack(a, v) * 0.9, smooth(0.955, 0.985, v))); }), paint({ rimK: 0.05, tex: 'cut', bump: 0.012 }), null));
    g.add(mesh(skin((u, v) => { const a = u * TAU, q = 0.03 * Math.abs(Math.sin(a * 19 + 1.2 * Math.sin(a * 7) + v * 2)) + 0.012 * Math.sin(a * 47 + v * 9), k = (ed(a) + q * smooth(0, 0.12, v) - 0.02 * smooth(0.85, 1, v)) * R; return V(Math.cos(a) * k, -0.05 - v * 0.46, -Math.sin(a) * k); }, 260, 14, (u, v) => { const a = u * TAU, q = Math.abs(Math.sin(a * 19 + 1.2 * Math.sin(a * 7) + v * 2)); return mix(C('#3a271c'), C('#8a6848'), q); }, true), paint({ rimK: 0.1, tex: 'bark', ax: [1.1, 0.5, 1.1], ts: 1.2, bump: 0.035 }), '#2a1a14', 0.018));
    return g; };
  // a rough bark skin: plates between deep, winding cracks. h(a, x) is the height, 0 in a crack and 1 on a plate
  K.plates = (seed, n = 9, L = 0.9) => { const r = rng(seed), pt = []; for (let i = 0; i < 400; i++) pt.push([r() * n, r() * 40 - 20]); const grid = new Map(); pt.forEach((p, i) => { const k = Math.floor(p[0]) + ',' + Math.floor(p[1]); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
    return (a, x) => { let u = ((a / TAU) % 1 + 1) % 1 * n + 0.35 * Math.sin(x * 2.2 + a * 3); u = ((u % n) + n) % n; const w = x / L + 0.12 * Math.sin(a * 9); let d1 = 9, d2 = 9, id = 0; for (let i = -1; i <= 1; i++) for (let j = -2; j <= 2; j++) { const cu = ((Math.floor(u) + i) % n + n) % n; for (const q of grid.get(cu + ',' + (Math.floor(w) + j)) || []) { let du = Math.abs(pt[q][0] - u); du = Math.min(du, n - du); const d = Math.hypot(du, pt[q][1] - w); if (d < d1) { d2 = d1; d1 = d; id = q; } else if (d < d2) d2 = d; } } return [smooth(0.02, 0.24, d2 - d1), (id * 0.618) % 1]; }; };
})();

/* Plant parts: leaves, petals, trumpets, stems and trees, plus the shared swaying, blooming and dropping. */
(function () {
  const S = window.PetLib3D, K = S.K, { V, C, clamp, lerp, smooth, mix, TAU, rng, curve, paint, mesh, skin, sheet, ball, at, join, puck, pebbles, actor } = K, limb0 = K.limb;
  const Y = V(0, 1, 0), Z = V(0, 0, 1), M = () => new THREE.Matrix4();
  // upright limbs need a sideways reference, or their rings flip over halfway
  const limb = (p, r, c, o = {}) => { const d = p[p.length - 1].clone().sub(p[0]).normalize(); return limb0(p, r, c, o.up || Math.abs(d.y) < 0.7 ? o : { ...o, up: V(0.02, 0.01, 1) }); };
  // copy a part so that its +Z points along d, with its face toward up
  function put(g, p, d, s = 1, roll = 0, up = Y) {
    const z = d.clone().normalize(); let x = new THREE.Vector3().crossVectors(up, z); if (x.lengthSq() < 1e-4) x = new THREE.Vector3().crossVectors(V(0.3, 0, 1), z); x.normalize(); const y = new THREE.Vector3().crossVectors(z, x);
    const m = M().makeBasis(x, y, z); if (roll) m.multiply(M().makeRotationZ(roll)); m.scale(s.isVector3 ? s : V(s, s, s)).setPosition(p); return g.clone().applyMatrix4(m);
  }
  const pol = (a, e) => V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
  const SH = { lance: [[0, 0.12], [0.2, 0.75], [0.42, 1], [0.7, 0.68], [0.9, 0.24], [1, 0.02]], line: [[0, 0.3], [0.15, 0.9], [0.5, 1], [0.85, 0.7], [1, 0.03]], oval: [[0, 0.1], [0.15, 0.62], [0.42, 1], [0.7, 0.9], [0.9, 0.5], [1, 0.03]], egg: [[0, 0.15], [0.12, 0.8], [0.3, 1], [0.6, 0.78], [0.85, 0.36], [1, 0.02]], spoon: [[0, 0.16], [0.2, 0.3], [0.5, 0.75], [0.75, 1], [0.93, 0.66], [1, 0.05]], petal: [[0, 0.14], [0.25, 0.5], [0.6, 0.96], [0.8, 1], [0.94, 0.72], [1, 0.12]], tri: [[0, 0.2], [0.07, 0.92], [0.2, 1], [0.5, 0.66], [0.8, 0.26], [1, 0.02]] };
  // a leaf or petal lying along +Z, face up
  function blade(o) {
    const L = o.L || 1, W = (o.W || 0.3) / 1, sh = curve(o.shape ? (SH[o.shape] || o.shape) : SH.oval), a = C(o.col || '#7fb04a'), b = C(o.tip || o.col || '#7fb04a'), r = C(o.root || o.col || '#7fb04a'), vc = o.vein && C(o.vein), ec = o.edge && C(o.edge), bend = o.bend || 0, fold = o.fold || 0;
    const fn = (u, v) => { const q = u * 2 - 1; let w = sh(v) * W, z = v; if (o.teeth) w *= 1 + o.teeth[1] * (((v * o.teeth[0]) % 1) - 0.5) * smooth(0, 0.1, v) * smooth(1, 0.9, v); if (o.lobes) w *= 1 - o.lobes[1] * (0.5 + 0.5 * Math.cos(v * o.lobes[0] * TAU)) * smooth(0.02, 0.15, v) * smooth(1, 0.85, v); if (o.notch) z -= o.notch * Math.exp(-((q / 0.35) ** 2)) * smooth(0.7, 1, v); if (o.heart) z -= o.heart * Math.abs(q) * smooth(0.35, 0, v);
      const k = bend * v, ang = k, y = bend ? (1 - Math.cos(ang)) / bend : 0, zz = bend ? Math.sin(ang) / bend : v; return V(q * w, (y + (z - v) * 0) * L + fold * Math.abs(q) * w + (o.wave || 0) * Math.sin(v * 17 + q * 2) * Math.abs(q), (zz + z - v) * L); };
    const col = (u, v) => { const q = Math.abs(u * 2 - 1); let c = mix(r, a, smooth(0, 0.35, v)); c = mix(c, b, smooth(0.5, 1, v)); if (vc) c = mix(c, vc, Math.max(smooth(0.2, 0.06, q), o.ribs ? smooth(0.75, 1, Math.cos((v - q * 0.28) * o.ribs * TAU)) * 0.7 : 0)); if (ec) c = mix(c, ec, smooth(0.72, 0.95, q)); return c; };
    return sheet(fn, o.nu || 6, o.nv || 9, o.th || 0.022, col, o.back ? C(o.back) : null);
  }
  // a leaf given by its reach in each direction (stars, hearts, hands), stalk at the origin
  function palm(o) { const a = o.sweep || 2.75, c0 = C(o.col), c1 = C(o.tip || o.col), vc = C(o.vein || o.col), ls = o.lobesAt || []; return sheet((u, v) => { const t = lerp(-a, a, u), r = o.R(t) * v; return V(Math.sin(t) * r, (o.cup || 0) * v * v + (o.wave || 0) * Math.sin(t * 9) * v, Math.cos(t) * r); }, o.nu || 40, o.nv || 6, o.th || 0.024, (u, v) => { const t = lerp(-a, a, u), k = Math.max(0, ...ls.map(l => smooth(0.09 / (v + 0.15), 0.02, Math.abs(t - l)))); return mix(mix(c0, c1, v * v), vc, k * 0.8); }, o.back ? C(o.back) : null); }
  const star = (ls, base, sig = 0.26) => t => Math.max(base, ...ls.map(([a, l]) => base * 0.7 + (l - base * 0.7) * Math.exp(-(((t - a) / sig) ** 2))));
  // leaflets on a stalk, and leaflets from one point
  function pinnate(o) { const L = o.L || 1, n = o.pairs, p = [], bd = o.droop || 0.25, P = t => V(0, L * (0.16 * t - bd * t * t), L * t); p.push(limb([0, 0.35, 0.7, 1].map(P), [0.028, 0.024, 0.02, 0.012].map(q => q * (o.r || 1)), C(o.stalk || o.leafCol || '#8fae5a'), { nu: 5, nv: 9 })); for (let i = 0; i < n; i++) { const t = lerp(o.from || 0.28, 0.9, n > 1 ? i / (n - 1) : 0.4); for (const s of [1, -1]) p.push(put(o.leaf, P(t), V(s * 1, 0.05, o.lean === undefined ? 0.45 : o.lean), (o.ls ? o.ls(t) : 1))); } if (o.end !== 0) p.push(put(o.leaf, P(0.98), V(0, -bd, 1), o.end || 1.1)); return join(p); }
  function digit(o) { const p = []; if (o.stalk) p.push(limb([V(0, 0, 0), V(0, o.stalk * 0.12, o.stalk * 0.6), V(0, 0, o.stalk)], [0.024, 0.02, 0.02], C(o.stalkCol || '#8fae5a'), { nu: 5, nv: 7 })); for (let i = 0; i < o.n; i++) { const a = (i - (o.n - 1) / 2) / o.n * (o.sweep || TAU); p.push(put(o.leaf, V(0, 0, o.stalk || 0), V(Math.sin(a), o.rise === undefined ? 0.25 : o.rise, Math.cos(a)), o.ls ? o.ls(i) : 1)); } return join(p); }
  // flowers face +Z
  function petals(o) { const p = [], b = o.g || blade(o); for (let i = 0; i < o.n; i++) { const a = i / o.n * TAU + (o.turn || 0), e = o.e === undefined ? 0.35 : o.e, d = V(Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)); p.push(put(b, V(Math.cos(a) * (o.r0 || 0.02), Math.sin(a) * (o.r0 || 0.02), o.z || 0), d, o.ls ? o.ls(i) : 1, 0, Z)); } return join(p); }
  function tube(o) { const pr = curve(o.p), len = o.p[o.p.length - 1][0], n = o.lobes || 0, a = C(o.col), b = C(o.rim || o.col), inn = C(o.inside || o.rim || o.col), k = o.depth || 0, fold = o.fold || 0, nu = o.nu || 24, nv = o.nv || 22, w = o.wall || 0.02; return skin((u, v) => { const t = v < 0.56 ? v / 0.56 : 1 - (v - 0.56) / 0.44 * 0.92, th = -u * TAU, r = Math.max(0.005, pr(t * len) - (v > 0.56 ? w : 0)), f = smooth(0.55, 1, t), lb = n ? Math.abs(Math.cos(th * n / 2)) ** 0.7 : 1, m = 1 - k * (1 - lb) * f; return V(Math.cos(th) * r * m * (1 + fold * Math.cos(th * (n || 5)) * f), Math.sin(th) * r * m * (1 + fold * Math.cos(th * (n || 5)) * f) * (o.flat || 1), t * len * (1 - (o.back || 0) * k * (1 - lb) * f) + (o.lip || 0) * -Math.sin(th) * f + (v > 0.56 ? w * 0.5 : 0)); }, nu, nv, (u, v) => v > 0.56 ? mix(inn, b, smooth(0.75, 0.57, v)) : mix(a, b, smooth(0.25, 0.5, v)), true); }
  // a very light little flower for heads with hundreds of them: one star-shaped cap, front and back
  function dot(o) { const n = o.n || 5, L = o.L, k = o.in === undefined ? 0.5 : o.in, up = o.cup || 0.25, pos = [], col = [], idx = [], a = C(o.col), b = C(o.root || o.col), m = o.mid && C(o.mid); const pt = (r, t, z, c) => { pos.push(Math.cos(t) * r, Math.sin(t) * r, z); col.push(c.r, c.g, c.b); }; for (const s of [0, -0.018]) { const f = pos.length / 3; pt(0, 0, s + (m ? L * 0.25 : 0), m || b); for (let i = 0; i < n * 2; i++) { const t = i / n * Math.PI, r = i % 2 ? L * k : L; pt(r, t, r * up + s, i % 2 ? b : a); } for (let i = 0; i < n * 2; i++) { const p = f + 1 + i, q = f + 1 + (i + 1) % (n * 2); s ? idx.push(f, q, p) : idx.push(f, p, q); } } for (let i = 0; i < n * 2; i++) { const j = (i + 1) % (n * 2), A = 1 + i, B = 1 + j, D = A + n * 2 + 1, E = B + n * 2 + 1; idx.push(A, D, B, B, D, E); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  // very light threads and beads, for hundreds of stamens
  function hair(a, b, r0, r1, c0, c1) { const d = b.clone().sub(a).normalize(), x = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : Y).normalize(), y = new THREE.Vector3().crossVectors(d, x), pos = [], col = [], c = [C(c0), C(c1 || c0)], idx = []; [[a, r0], [b, r1]].forEach(([p, r], j) => { for (let i = 0; i < 4; i++) { const t = i / 4 * TAU, q = p.clone().addScaledVector(x, Math.cos(t) * r).addScaledVector(y, Math.sin(t) * r); pos.push(q.x, q.y, q.z); col.push(c[j].r, c[j].g, c[j].b); } }); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(i, j, i + 4, j, j + 4, i + 4); } idx.push(4, 5, 6, 4, 6, 7); return raw(pos, col, idx); }
  const raw = (pos, col, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  function bead(r, col) { const c = C(col), pos = [r, 0, 0, -r, 0, 0, 0, r, 0, 0, -r, 0, 0, 0, r, 0, 0, -r].map(x => x * 1.15), cs = []; for (let i = 0; i < 6; i++) cs.push(c.r, c.g, c.b); return raw(pos, cs, [0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5]); }
  // solid turned around +Z
  const turned = (pr, col, nu = 14, nv = 14) => skin((u, v) => { const [r, z] = pr(v, u * TAU), a = -u * TAU; return V(Math.cos(a) * r, Math.sin(a) * r, z); }, nu, nv, col);
  const threads = (n, len, r, col, tip, o = {}) => { const p = [], q = rng(o.seed || 7); for (let i = 0; i < n; i++) { const a = i / n * TAU + q() * 0.4, e = (o.spread || 0.35) * (0.6 + q() * 0.7), d = V(Math.cos(a) * Math.sin(e), Math.sin(a) * Math.sin(e), Math.cos(e)), l = len * (0.8 + q() * 0.4), s = d.clone().multiplyScalar(o.from || 0); p.push(hair(s, d.clone().multiplyScalar(l), r, r * 0.7, col)); if (tip) p.push(at(bead(r * (o.tr || 2.6), tip), d.x * l, d.y * l, d.z * l)); } return join(p); };
  const berry = (r, col, o = {}) => ball(r, C(col), o.sx || 1, o.sy || 1, o.sz || 1, o.n || 8);
  // parts spread over a ball: pom-poms and heads
  const pom = (g, n, R, o = {}) => { const p = [], q = rng(o.seed || 3), to = o.to === undefined ? -0.35 : o.to; for (let i = 0; i < n; i++) { const y = lerp(1, to, (i + 0.5) / n), r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, Math.sin(a) * r, y); p.push(put(Array.isArray(g) ? g[i % g.length] : g, d.clone().multiply(V(R, R, R * (o.flat || 1))), d, (o.s || 1) * (0.85 + q() * 0.3), q() * 6)); } return join(p); };
  // a flower spike along +Z
  const spike = (g, rings, per, L, o = {}) => { const p = [], q = rng(o.seed || 5); if (o.core !== 0) p.push(limb([V(0, 0, 0), V(0, 0, L * 0.5), V(0, 0, L)], (o.cr || [0.05, 0.05, 0.02]), C(o.core || '#7fa04a'), { nu: 7, nv: 10 })); for (let i = 0; i < rings; i++) for (let j = 0; j < per; j++) { const t = (i + (o.spiral ? j / per : 0)) / rings, a = j / per * TAU + i * (o.twist || 0.5), e = o.e === undefined ? 0.35 : o.e, R = (o.R || 0.05), s = o.ls ? o.ls(t) : 1; if (s <= 0) continue; p.push(put(Array.isArray(g) ? g[Math.min(g.length - 1, Math.floor(t * g.length))] : g, V(Math.cos(a) * R, Math.sin(a) * R, t * L), V(Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)), s * (0.9 + q() * 0.2), 0, Z)); } return join(p); };

  /* Opening shapes: a flower drawn at several stages, from open (0) to closed (1). build(c) gives the shape at stage c. */
  const stages = (build, n = 12) => { const f = []; for (let i = 0; i <= n; i++) f.push(build(i / n)); return f; };
  // closes a flower like an umbrella: everything past r0 turns up toward the front, with an optional twist
  const furled = (geo, q = {}) => stages(c => { const g = geo.clone(), P = g.attributes.position, a = P.array, r0 = q.r0 || 0.04, z0 = q.z0 || 0, an = c * (q.a || 1.3); for (let i = 0; i < a.length; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2], R = Math.hypot(x, y), th = Math.atan2(y, x), over = Math.max(0, R - r0), w = z < z0 ? 0 : 1, R2 = R - over * (1 - Math.cos(an)) * w * (q.pinch || 1), z2 = z + over * Math.sin(an) * w * (q.up || 1), tw = c * (q.twist || 0) * Math.max(0, z2 - z0); a[i] = Math.cos(th + tw) * R2; a[i + 1] = Math.sin(th + tw) * R2; a[i + 2] = z2; } g.computeVertexNormals(); return g; });
  // blends between the two nearest drawn stages, so an opening never steps
  const setStage = (m, c) => { const U = m.userData, f = U.frames, x = clamp(c, 0, 1) * (f.length - 1), i = Math.min(f.length - 2, Math.floor(x)), k = x - i; if (U.at !== undefined && Math.abs(U.at - x) < 0.004) return; U.at = x;
    if (!U.own) { U.own = f[0].clone(); m.geometry = U.own; for (const q of m.children) if (q.userData.ink) q.geometry = U.own; }
    for (const n in U.own.attributes) { if (n === 'color') continue; const A = f[i].attributes[n].array, B = f[i + 1].attributes[n].array, O = U.own.attributes[n].array; for (let j = 0; j < O.length; j++) O[j] = A[j] + (B[j] - A[j]) * k; U.own.attributes[n].needsUpdate = true; } };

  function plant(id, o, make) {
    S.reg(id, () => {
      const X = (K.scenes && K.scenes[id]) || {}; o = { ...o, ...X.o }; make = X.make || make;
      const G = new THREE.Group(), H = new THREE.Group(), r = rng(id % 997 + 7), stems = [], blooms = [], falls = [], spins = [], ink = o.ink || '#1f3018';
      const leafM = paint({ rimK: 0.24, rim: o.rim || '#f4ffd8', spec: o.spec || 0.08, gloss: 16, part: 'leaf' }), woodM = paint({ rimK: 0.2, part: 'wood' }), flM = paint({ part: 'petal', rimK: 0.25, glow: o.glow === undefined ? 0.1 : o.glow, spec: o.fspec || 0.05 });
      const T = { ways: [], G, H, X, o, r, falls, leafM, woodM, flM, ink, rr: (a, b) => lerp(a, b, r()), pick: a => a[Math.floor(r() * a.length) % a.length],
        stem(x = 0, z = 0, parent) { const g = new THREE.Group(); g.position.set(x, 0, z); (parent || H).add(g); const s = { g, leaf: [], wood: [], fl: [], ph: x * 2.1 + z * 1.7 + stems.length * 0.7, k: 1 }; stems.push(s); return s; },
        way(s, pts, r0, r1, col, op = {}) { const P = pts.map(p => p.isVector3 ? p : V(...p)); s.wood.push(limb(P, P.map((_, i) => lerp(r0, r1, i / (P.length - 1))), typeof col === 'function' ? col : C(col), { nu: op.nu || 8, nv: op.nv || P.length * 5, cap: op.cap || 0.02 })); const cv = new THREE.CatmullRomCurve3(P, false, 'centripetal'), ix = stems.indexOf(s); (T.ways[ix] = T.ways[ix] || []).push(cv); return cv; },
        // leaves along a stem: alt, opp (crossed pairs), or a number per ring
        dress(s, c, lf, q = {}) { const n = q.n || 10, a0 = r() * 6, gs = Array.isArray(lf) ? lf : [lf], per = q.per || (q.opp ? 2 : 1); for (let i = 0; i < n; i++) { const t = lerp(q.from || 0.1, q.to || 0.97, n > 1 ? i / (n - 1) : 0.5), p = c.getPointAt(t), tg = c.getTangentAt(t), e = q.e === undefined ? 0.5 : q.e; let ax = new THREE.Vector3().crossVectors(tg, Math.abs(tg.y) > 0.9 ? V(1, 0, 0) : Y).normalize(); for (let j = 0; j < per; j++) { const a = a0 + (q.opp ? i * Math.PI / 2 : i * (q.flat ? Math.PI : 2.4)) + j / per * TAU + (r() - 0.5) * 0.3, side = ax.clone().applyAxisAngle(tg, a), d = side.multiplyScalar(Math.cos(e)).addScaledVector(tg, Math.sin(e)); d.y -= q.sag || 0; (q.into || s.leaf).push(put(gs[Math.floor(r() * gs.length) % gs.length], p, d, (q.s ? q.s(t) : 1) * (0.88 + r() * 0.24), (r() - 0.5) * 0.4)); } } return s; },
        proto(g, m, w = 0.009, ik) { return mesh(g, m || flM, ik || o.pink || o.fink || '#5a2a3a', w); },
        bloom(s, pr, p, d, sc = 1, lag = r() * 0.35) { const g = new THREE.Group(), z = d.clone().normalize(); g.quaternion.setFromUnitVectors(Z, z); g.position.copy(p); g.add(pr.clone()); (s.g || s).add(g); if (X.furl || pr.userData.frames) { const m = g.children[0]; m.userData.frames = pr.userData.frames || (pr.userData.frames = furled(pr.geometry, X.furl)); } const B = { g, s: sc, lag, stem: s, i: blooms.length, m: g.children[0] }; blooms.push(B); if (T.tag) B.tag = T.tag; g.scale.setScalar(sc); return g; },
        fall(s, pr, p, d, sc = 1, y0 = 0.06) { const g = new THREE.Group(); g.quaternion.setFromUnitVectors(Z, d.clone().normalize()); g.position.copy(p); g.scale.setScalar(sc); g.add(pr.clone()); (s.g || s).add(g); falls.push({ g, p: p.clone(), q: g.quaternion.clone(), s: sc, lag: r() * 0.5, y0, dx: (r() - 0.5) * 0.9, dz: (r() - 0.5) * 0.9, base: s.g ? s.g.position : V(0, 0, 0) }); return g; },
        spin(g, f) { spins.push([g, f]); }, stems, blooms, base: null };
      G.add(H); H.scale.setScalar(o.k || 1.2); make(T);
      for (const s of stems) { if (s.wood.length) s.g.add(mesh(join(s.wood), woodM, ink, o.wink || 0.011)); if (s.leaf.length) s.g.add(mesh(join(s.leaf), leafM, ink, o.lw || 0.009)); if (s.fl.length) s.g.add(mesh(join(s.fl), flM, o.fink || '#5a2a3a', 0.008)); }
      T.birth = (s, f) => { const m = s.g.children.find(c => c.geometry && c.material === leafM); if (m) { const g = m.geometry; s.pop = K.popper(g, f); } };
      const base = T.base = puck(o.puck || 2.35, o.top || '#b9a06c', o.top2 || '#a18a59', o.side || '#7fa04a', id % 89 + 3); base.add(pebbles([[1.75, 0.95, 0.12], [-1.8, 0.7, 0.1], [-1.1, -1.75, 0.11], [1.2, -1.65, 0.09]], ['#a9987c', '#cdbf9f'])); if (T.onBase) T.onBase(base); G.add(base); if (X.setup) X.setup(T);
      const A = actor(o.dur || 3.4), act = o.act || (blooms.length ? 'bloom' : falls.length ? 'fall' : 'sway'), amp = o.sway || 0.03; let ready = false, tEnd = -99, was = false; const Zs = { T };
      return { group: G, base, leave: o.leave, get acting() { return A.on; }, ready() { ready = act === 'bloom' || !!X.start; }, act(d) { ready = false; A.start(d); }, update(t) {
        const at0 = A.at(t); if (was && !at0.on) tEnd = t; was = at0.on; const k = at0.k, on = ready || at0.on, e = ready ? 0 : at0.e; Object.assign(Zs, { t, k, e, on, dur: o.dur || 3.4, back: at0.on ? 1 : smooth(0, 0.6, t - tEnd), out: at0.on ? smooth((o.dur || 3.4) - 0.6, o.dur || 3.4, e) : 0 });
        const wind = X.wind ? X.wind(Zs) : act === 'sway' ? k : act === 'fall' ? k * 0.7 : k * 0.25;
        for (const s of stems) s.g.rotation.set(Math.sin(t * 1.25 + s.ph) * amp * s.k + Math.sin(e * 4.2 + s.ph) * amp * 3.2 * wind * s.k, 0, Math.sin(t * 0.95 + s.ph * 1.6) * amp * s.k + (Math.sin(e * 3.3 + s.ph * 0.6) * 3.4 + 1.6) * amp * wind * s.k);
        if (X.pose || X.grow) stems.forEach((s, i) => { if (X.grow) { const q = on ? X.grow(s, e, i, Zs) : 1; Array.isArray(q) ? s.g.scale.set(...q.map(x => Math.max(0.0001, x))) : s.g.scale.setScalar(Math.max(0.0001, q)); } if (X.pose) X.pose(s, Zs, i); });
        if (X.bloom || X.open) for (const b of blooms) { const q = X.bloom ? (on ? X.bloom(b, e, Zs) : 1) : 1, f = b.fat || X.fat || 1; if (q !== undefined) b.g.scale.set(Math.max(0.0001, b.s * q * f), Math.max(0.0001, b.s * q * f), Math.max(0.0001, b.s * q)); if (b.m.userData.frames) setStage(b.m, on ? 1 - (X.open ? X.open(b, e, Zs) : q) : X.rest || 0); }
        else if (act === 'bloom') for (const b of blooms) { const q = ready ? 0 : A.on ? smooth(0.05 + b.lag, 1.15 + b.lag, e) : 1, pop = 1 + 0.12 * Math.sin(q * Math.PI); b.g.scale.set(b.s * lerp(0.22, 1, q) * pop, b.s * lerp(0.22, 1, q) * pop, b.s * lerp(0.55, 1, q)); }
        if (!X.falls) for (const f of falls) { const on = act === 'fall' && A.on, q = on ? clamp((e - f.lag - 0.25) / 1.0, 0, 1) : 0, back = on ? smooth(0.55, 0, k) * (e > 1.6 ? 1 : 0) : 0, fl = o.float; if (!on || !q) { f.g.position.copy(f.p); f.g.quaternion.copy(f.q); f.g.scale.setScalar(f.s); continue; } const y = lerp(f.p.y, f.y0, fl ? q : q * q); f.g.position.set(f.p.x + f.dx * q + (fl ? Math.sin(q * 9 + f.lag * 9) * 0.18 : 0), y, f.p.z + f.dz * q); f.g.rotation.set(q * 5 + f.lag * 9, q * (fl ? 14 : 4), q * 3); f.g.scale.setScalar(f.s * (1 - back)); }
        for (const [g, f] of spins) f(g, t, k, e);
        if (X.tick) X.tick(T, Zs);
      } };
    });
  }
  // several stems from one root, each dressed with leaves and topped
  function shrub(T, o) { const n = o.n || 5; for (let i = 0; i < n; i++) { const a = i / n * TAU + T.rr(-0.3, 0.3) + (o.turn || 0.5), mid = i === 0 && o.mid !== 0, h = (o.h || 2) * (mid ? 1.12 : T.rr(0.72, 0.95)), sp = (o.spread || 0.9) * (mid ? 0.12 : 1) * T.rr(0.85, 1.1), s = T.stem(Math.cos(a) * 0.1, Math.sin(a) * 0.1), q = o.arch || 0, tip = V(Math.cos(a) * sp, h, Math.sin(a) * sp);
      const c = T.way(s, [V(0, -0.05, 0), V(Math.cos(a) * sp * (0.2 + q), h * 0.33, Math.sin(a) * sp * (0.2 + q)), V(Math.cos(a) * sp * (0.55 + q), h * 0.7, Math.sin(a) * sp * (0.55 + q)), tip], o.r || 0.055, (o.r || 0.055) * 0.55, o.bark || '#8a7a5a'); if (o.leaf) T.dress(s, c, o.leaf, { ...o.dress });
      for (let j = 0; j < (o.sub || 0); j++) { const t = lerp(0.4, 0.86, (j + T.r() * 0.5) / o.sub), p = c.getPointAt(t), b = a + (j % 2 ? 1 : -1) * T.rr(0.8, 1.6), l = (o.subL || 0.6) * T.rr(0.8, 1.15), e = p.clone().add(V(Math.cos(b) * l * 0.62, l * (o.subUp || 0.8), Math.sin(b) * l * 0.62)), c2 = T.way(s, [p, p.clone().lerp(e, 0.5).add(V(0, -l * 0.06, 0)), e], (o.r || 0.055) * 0.62, (o.r || 0.055) * 0.4, o.bark || '#8a7a5a', { nu: 6 }); if (o.leaf) T.dress(s, c2, o.leaf, { ...o.dress, n: o.subN || 5, from: 0.2 }); if (o.top) o.top(s, e, c2.getTangentAt(1), i, j + 1, c2); }
      if (o.top) o.top(s, tip, c.getTangentAt(1), i, 0, c); if (o.each) o.each(s, c, i); } }
  // trunk, limbs and rounded clumps shingled with leaves that show the species' own leaf shape
  function tree(T, o) { const s = T.stem(); s.k = 0.25; const H = o.h || 1.5, R = o.tr || 0.26, bark = o.bark; T.way(s, o.trunk || [V(0, -0.05, 0), V(0.05, H * 0.35, 0.03), V(-0.05, H * 0.7, 0), V(0, H, 0)], R * 1.25, R * 0.72, bark, { nu: 14, nv: 30 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; s.wood.push(limb([V(Math.cos(a) * R * 0.25, 0.42, Math.sin(a) * R * 0.25), V(Math.cos(a) * R * 1.25, 0.07, Math.sin(a) * R * 1.3), V(Math.cos(a) * R * 2, -0.04, Math.sin(a) * R * 2)], [R * 0.45, R * 0.4, R * 0.15], typeof bark === 'function' ? bark : C(bark), { nu: 8, nv: 8 })); }
      (o.clumps || []).forEach(([x, y, z, cr, fy], i) => { const c = T.stem(0, 0); c.k = 0.35; const from = V(o.trunk ? 0 : 0, H * (fy || 0.75), 0), to = V(x, y, z); T.way(c, [from, from.clone().lerp(to, 0.45).add(V(0, o.bow === undefined ? 0.12 : o.bow, 0)), to], R * 0.5, R * 0.2, bark, { nu: 9 }); if (o.core !== 0) c.leaf.push(at(ball(cr * 0.74, C(o.core || '#3f6a30'), 1, 0.8, 1, 14), x, y, z));
        const n = Math.round((o.dens || 60) * cr * cr / 0.5); for (let j = 0; j < n; j++) { const yy = lerp(1, -0.72, (j + 0.5) / n), rr = Math.sqrt(1 - yy * yy), a = j * 2.39996 + i, d = V(Math.cos(a) * rr, yy, Math.sin(a) * rr), p = to.clone().add(V(d.x * cr * 0.84, d.y * cr * 0.7, d.z * cr * 0.84)), hang = o.hang === undefined ? 0.35 : o.hang; const out = V(d.x + T.rr(-0.25, 0.25), d.y * 0.35 + 0.12 - hang * (0.4 + T.r()), d.z + T.rr(-0.25, 0.25)); c.leaf.push(put(T.pick(o.leaf), p, out, (o.ls || 1) * T.rr(0.85, 1.15), T.rr(-0.3, 0.3), d.clone().add(V(0, 0.6, 0)).normalize())); }
        if (o.each) o.each(c, to, cr, i); }); return s; }
  // tuft of grass blades
  function tuft(T, o) { const s = []; for (let q = 0; q < (o.groups || 4); q++) { const st = T.stem(); s.push(st); for (let i = 0; i < o.n / (o.groups || 4); i++) { const a = T.r() * TAU, l = o.h * T.rr(0.6, 1.05), sp = o.spread * T.rr(0.3, 1), r0 = T.r() * (o.root || 0.18), p = V(Math.cos(a) * r0, -0.03, Math.sin(a) * r0), e = V(Math.cos(a) * (r0 + sp), l * (1 - (o.flop || 0) * T.r()), Math.sin(a) * (r0 + sp)); st.leaf.push(limb([p, V(lerp(p.x, e.x, 0.25), l * 0.45, lerp(p.z, e.z, 0.25)), V(lerp(p.x, e.x, 0.62), l * 0.82, lerp(p.z, e.z, 0.62)), e], [o.w, o.w * 0.95, o.w * 0.7, 0.004], (u, v) => mix(C(o.col), C(o.tip || o.col), v * v), { nu: 6, nv: 9, flat: o.flat || 0.35 })); } } return s; }
  K.flora = { stages, furled, setStage, limb, dot, turned, hair, bead, put, pol, blade, palm, star, pinnate, digit, petals, tube, threads, berry, pom, spike, plant, shrub, tree, tuft, SH, Y, Z };
})();

PetLib3D.K.solo = 1;
/* How each model is finished: sh = how much shine is left (1 = all), q = mesh detail, tex/ts/tk = fine surface detail for the whole model */
(function () {
  const T = PetLib3D.K.tune, set = (sh, ids, more) => ids.forEach(id => { T[id] = { ...T[id], sh, ...more }; });
  const shell = { tex: 'shell', ts: 1.2, tk: 0.8 };
  set(0, [129671, 49348], shell);
  set(0.12, [322927, 339382, 424292, 244407, 55556, 120147, 322357], shell);
  set(0.25, [124420, 1594041, 244216, 243750, 345140, 48987, 557774, 56240, 67737, 295091, 448980, 52158, 126780, 127669, 1497673, 261351, 62045, 121821, 300022, 61355, 53762], shell);
  set(0.25, [47590, 85034, 123713, 53809], shell); set(0.4, [221218], shell); set(0.1, [557774], shell);
  set(0.2, [354697, 430157, 902551, 351508, 120154, 479943, 54134, 54573, 58768, 76955, 58331, 63047]);
  set(0.6, [78928]);
  T[244216].sh = 0.06; T[244216].maps = { tex: 'shell', ts: 1.5, tk: 0.55, bump: 0.006 };
  T[322927].maps = T[52158].maps = { tex: 'shell', ts: 1.5, tk: 0.5, bump: 0.006 }; T[52158].sh = 0.06;
  Object.assign(T[322357], { q: 1.4 }); Object.assign(T[1497673], { q: 1.5 }); Object.assign(T[244407], { q: 1.4 });
})();
/* The finish picked on the before and after page: matte, with detail that matches what each part is made of */
(function () {
  const T = PetLib3D.K.tune, leaf = { tex: 'leaf', tk: 1, bump: 0.02 }, petal = { tex: 'petal', tk: 1.4 }, bark = { tex: 'bark', ax: [1.1, 0.3, 1.1], bump: 0.03 }, stem = { tex: 'skin', tk: 0.7 }, frond = { tex: 'frond', tk: 0.7 };
  const give = (o, ids) => ids.forEach(id => { T[id] = { ...o }; });
  give({ sh: 0.05, tex: 'shell', ts: 1.2, tk: 1.05, bump: 0.014, maps: { tex: 'shell', ts: 1.6, tk: 0.8, bump: 0.006 } }, [48662, 47226, 48548, 59152, 50340, 61505, 121612, 121823, 317913, 121716, 154298, 309390, 68993, 244378, 320335, 53497, 47382, 209624]);
  give({ sh: 0.1, parts: { leaf, petal, wood: bark } }, [64122, 53405, 143799, 58362, 57137, 51080, 79122, 161945, 78630, 64121, 47850, 58231, 64132, 47726, 54503, 76290]);
  give({ sh: 0.1, parts: { leaf, petal, wood: stem } }, [48225, 56759, 51813, 56851, 64133, 58137, 53051, 56752, 77959, 53200, 48244, 78423, 77762, 59040, 59936, 154156, 63886, 78453]);
  give({ sh: 0.07, parts: { leaf: { tex: 'petal', tk: 0.7, ts: 1.2 }, petal: { tex: 'crumb', tk: 0.55, ts: 2.2, bump: 0.006 }, wood: { tex: 'petal', tk: 0.8 } } }, [48685]);
  give({ sh: 0.1, parts: { leaf: frond, petal, wood: stem } }, [52681, 120000]);
  give({ sh: 0.05, tex: 'skin', ts: 1, tk: 1.4, bump: 0.025 }, [51314, 58693, 1525558, 55474, 118379, 206090, 47392, 128521, 344482, 48494, 118073, 117938]);
  Object.assign(T[55474], { tk: 0.8 }); Object.assign(T[209624], { sh: 0.3 });
  T[1525548] = { sh: 1.5, tex: 'skin', ts: 1, tk: 0.9, bump: 0.003 }; // blewit: textured, but as glossy as before
  T[57665] = { sh: 0.5, tex: 'shell', ts: 1.2, tk: 0.55, bump: 0.007 }; // figeater: halfway between the two looks
  T[78266] = { parts: { petal: { ...petal, sh: 0.1 } } }; // pricklypear: only the pears
})();

/* Pet models: the creature alone. Each path is a part of the viewer's scene that stays out (child numbers from the top). */
(function () {
  const S = PetLib3D, K = S.K, CUT = { 55556: ['1', '2'], 244407: ['0'], 58331: ['0.7'], 47850: ['0.6', '0.7', '0.8', '0.9', '0.10', '0.11', '0.12'], 54503: ['0.10', '0.11'], 56851: ['0.0.3', '0.0.4', '0.1.3', '0.2.3', '0.2.4', '0.3.3', '0.4.3'], 47392: ['0.10', '0.1', '0.3', '0.5', '0.7', '0.9'], 54134: ['0.21', '0.22', '0.23', '0.24', '0.25', '0.26', '0.27'], 53359: ['0.13'] };
  // pet(id, detail) returns { g, box, update(t) }: feet on y = 0, centered
  S.pet = function (id, q) {
    const Q = K.Q; K.Q = q || 1; let m; try { m = S.make(id); } finally { K.Q = Q; }
    m.group.remove(m.base);
    // the ink caps stand still in the viewer, so here each one sways and breathes on its own foot
    const caps = id === 47392 ? [0, 2, 4, 6, 8].map(i => m.group.children[0].children[i]) : null, up = m.update;
    if (caps) m.update = (t, dt) => { up.call(m, t, dt); caps.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.15 + i * 1.7) * 0.05; c.rotation.x = Math.sin(t * 0.9 + i * 2.3) * 0.035; const b = Math.sin(t * 1.6 + i) * 0.014; c.scale.set(1 - b, 1 + b, 1 - b); }); };
    const gone = (CUT[id] || []).map(p => p.split('.').reduce((o, i) => o && o.children[+i], m.group)); gone.forEach(o => { if (o) { o.removeFromParent(); o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); } });
    // the milkweed bug climbs a pod in the viewer, so here it's leveled to stand flat
    const pose = new THREE.Group(); pose.add(m.group); if (id === 55556) pose.rotation.set(0.37, 0, -0.05);
    const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, box = new THREE.Box3(), b = new THREE.Box3();
    for (let i = 0; i < 6; i++) { m.update(i * 0.35, 0.016); pose.updateMatrixWorld(true); m.group.traverse(o => { if (o.isMesh && seen(o)) box.union(b.setFromObject(o, true)); }); if (i === 0 && box.isEmpty()) break; }
    const c = box.getCenter(new THREE.Vector3()), g = new THREE.Group(); pose.position.set(-c.x, -box.min.y, -c.z); g.add(pose); box.translate(pose.position);
    return { g, box, update: t => m.update(t, 0.016) };
  };
  // points a camera at a pet so that it fits at every turn; th = turn, ph = height angle, zoom 1 = fits
  S.look = function (cam, box, th, ph, zoom, pad) {
    const w = Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)) * 0.88, h = (box.max.y - box.min.y) / 2, t = Math.tan(cam.fov * Math.PI / 360), y = box.min.y + h;
    const d = (Math.max((h * Math.sin(ph) + w * Math.abs(Math.cos(ph))) / t, w / (t * cam.aspect)) * (pad || 1.08) + w * 0.6) / zoom;
    cam.position.set(Math.sin(th) * Math.sin(ph) * d, y + Math.cos(ph) * d, Math.cos(th) * Math.sin(ph) * d); cam.near = Math.max(0.05, d - w * 3 - h * 2); cam.far = d + w * 4 + h * 4; cam.updateProjectionMatrix(); cam.lookAt(0, y, 0);
  };
  S.POSE = { th: 0.55, ph: 1.2, fov: 28 };
  S.light = function (scene) { scene.add(new THREE.HemisphereLight('#fff6e8', '#b98fa8', 1.5)); const s = new THREE.DirectionalLight('#fff3dc', 2.5); s.position.set(-4.5, 8, 5.5); scene.add(s); };
})();
