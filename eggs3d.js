/* 3D eggs and seeds (Roman, Dec 28 2026): glossy speckled eggs and acorn-like seeds in the four rarity colors, with a glow.
   index.html's eggSVG() asks NGEgg.url(kind, rarity, cracks) for a picture; until the pictures are made it draws the old SVG,
   and this file swaps those for the 3D pictures once they are ready.
   The hatch screen (.hegg) gets a live 3D egg that rocks, cracks with each tap and flares on the last one.
   Needs three.js (m3d/three.min.js, shared with the 3D pets). Without WebGL everything stays as the old SVGs. */
(function () {
  const DIR = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  // rarity colors: [shell, spots / band, glow]
  const COL = { 1: ['#eef6e6', '#6fb35e', '#8fd07a'], 2: ['#e6f0fc', '#4f86d0', '#6aa8ff'], 3: ['#fff3d2', '#e0a020', '#ffd04a'], 4: ['#f3e8ff', '#8a4ad8', '#b77dff'] };
  const urls = {}; let T = null, dead = false, loading = null, primed = false;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function load() {
    if (loading) return loading;
    loading = new Promise(ok => {
      if (window.THREE) return ok(true);
      const s = document.createElement('script'); s.src = DIR + 'm3d/three.min.js'; s.onload = () => ok(!!window.THREE); s.onerror = () => ok(false); document.head.append(s);
    });
    return loading;
  }
  // a small seeded random, so each rarity always has the same spots
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- textures */
  function eggTex(r, crack) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); const [l, d] = COL[r];
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, l); g.addColorStop(1, shade(l, -10)); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    const R = rnd(r * 977 + 13);
    // bird-egg speckling: many small freckles, thicker around the wide end, and a few larger blotches
    for (let i = 0; i < 150; i++) { const py = 256 * Math.pow(R(), .7), px = R() * 512, s = 1.5 + R() * R() * 9; x.fillStyle = i % 5 ? d : shade(d, -22); x.globalAlpha = .55 + R() * .45;
      x.beginPath(); x.ellipse(px, py, s * (1 + R()), s, R() * 3, 0, 7); x.fill(); if (px > 490) { x.beginPath(); x.ellipse(px - 512, py, s * 1.4, s, 0, 0, 7); x.fill(); } }
    for (let i = 0; i < 5; i++) { const px = R() * 512, py = 150 + R() * 80, s = 8 + R() * 8; x.fillStyle = d; x.globalAlpha = .7; x.beginPath(); for (let j = 0; j < 9; j++) { const a = j / 9 * 7, rr = s * (.7 + R() * .5); x.lineTo(px + Math.cos(a) * rr * 1.4, py + Math.sin(a) * rr); } x.fill(); }
    x.globalAlpha = 1; cracks(x, crack, 128);
    return tex(c);
  }
  function seedTex(r, crack) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); const d = COL[r][1];
    x.fillStyle = '#d39a62'; x.fillRect(0, 0, 512, 256);
    x.strokeStyle = 'rgba(120,70,30,.35)'; x.lineWidth = 3; for (let i = 0; i < 512; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 6, 256); x.stroke(); }
    // the rarity band
    x.fillStyle = d; x.fillRect(0, 96, 512, 26); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 98, 512, 5);
    cracks(x, crack, 150);
    return tex(c);
  }
  function capTex(r) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); const d = COL[r][1];
    x.fillStyle = d; x.fillRect(0, 0, 256, 128); x.strokeStyle = shade(d, -28); x.lineWidth = 2.5;
    for (let i = -128; i < 256; i += 14) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.stroke(); x.beginPath(); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); }
    return tex(c);
  }
  // zigzag cracks on the side that faces the camera
  function cracks(x, n, y0) {
    const P = [[[150, -14], [176, 10], [198, -8], [222, 14], [246, -4]], [[246, -4], [270, 18], [292, 0], [318, 20], [340, 4]], [[222, 14], [228, 44], [252, 36], [262, 64]]];
    x.strokeStyle = '#2b2320'; x.lineJoin = 'round'; x.lineCap = 'round';
    for (let i = 0; i < Math.min(3, n); i++) for (const off of [-217, 295]) { for (const [w, a] of [[9, .25], [4.5, 1]]) { x.lineWidth = w; x.globalAlpha = a; x.beginPath(); P[i].forEach(([px, py], j) => j ? x.lineTo(px + off, y0 + py) : x.moveTo(px + off, y0 + py)); x.stroke(); } }
    x.globalAlpha = 1;
  }
  function tex(c) { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  function shade(hex, p) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, v + Math.round(2.55 * p))); return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0'); }
  function glowTex(hex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, hex + 'cc'); g.addColorStop(.45, hex + '55'); g.addColorStop(1, hex + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
  function starTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff';
    x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? 7 : 30; x.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } x.fill(); return new THREE.CanvasTexture(c);
  }

  /* ---------- models */
  function lathe(fn, n) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(fn(t)); } return new THREE.LatheGeometry(pts, 48); }
  function build(k, r, crack) {
    const G = new THREE.Group(), body = new THREE.Group(); G.add(body); const [, d, gl] = COL[r];
    if (k === 'a') {
      // egg: narrower at the top
      const geo = lathe(t => { const a = t * Math.PI; return new THREE.Vector2(Math.max(.001, Math.sin(a) * .74 * (1 + .14 * Math.cos(a))), -Math.cos(a)); }, 40);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: eggTex(r, crack), roughness: .32, metalness: 0 })); body.add(m);
    } else {
      // seed: a round nut with a patterned cap and a sprout that grows with each crack
      const geo = lathe(t => { const a = t * Math.PI * .62; return new THREE.Vector2(Math.max(.001, Math.sin(a) * .68), -Math.cos(a) * .82 + .05); }, 30);
      const nut = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: seedTex(r, crack), roughness: .55 })); body.add(nut);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(.74, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5), new THREE.MeshStandardMaterial({ map: capTex(r), roughness: .7 }));
      cap.scale.set(1, .62, 1); cap.position.y = .3; body.add(cap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.72, .07, 10, 40), new THREE.MeshStandardMaterial({ color: shade(d, -18), roughness: .7 })); ring.rotation.x = Math.PI / 2; ring.position.y = .3; body.add(ring);
      const grow = .75 + crack * .22;
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .7, 0), new THREE.Vector3(0, .95, 0), new THREE.Vector3(.12, 1.12, 0), new THREE.Vector3(.28, 1.12, 0), new THREE.Vector3(.27, 1.0, 0)]);
      const green = new THREE.MeshStandardMaterial({ color: '#5aa043', roughness: .6 });
      const st = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .045, 8, false), green); st.scale.setScalar(grow); st.position.y = .7 * (1 - grow); body.add(st);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 8), green); leaf.scale.set(1.6, .35, .8); leaf.position.set(-.13 * grow, (.94) * grow + .7 * (1 - grow), 0); leaf.rotation.z = .5; body.add(leaf);
      body.position.y = -.08;
    }
    // the glow is drawn by CSS behind the picture (see .egg3::before), so it blends cleanly on any background
    // sparkles for rare and exotic
    G.userData.stars = [];
    if (r >= 3) { const sm = new THREE.SpriteMaterial({ map: starTex(), color: r === 4 ? '#e8d4ff' : '#fff2a8', transparent: true, depthWrite: false });
      for (let i = 0; i < (r === 4 ? 7 : 4); i++) { const s = new THREE.Sprite(sm); s.userData.a = i / (r === 4 ? 7 : 4) * Math.PI * 2; s.userData.y = -.6 + (i % 3) * .55; G.add(s); G.userData.stars.push(s); } }
    G.userData.body = body; return G;
  }
  function stage() {
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#b9c7a8', 1.25));
    const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(-2, 3, 3); sc.add(key);
    const rim = new THREE.DirectionalLight('#ffffff', .8); rim.position.set(2.5, 1, -2); sc.add(rim);
    const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, .25, 5.2); cam.lookAt(0, 0, 0); return { sc, cam };
  }
  function place(G, t) {
    for (const s of G.userData.stars) { const a = s.userData.a + t * .9; s.position.set(Math.cos(a) * 1.05, s.userData.y + Math.sin(t * 2 + s.userData.a) * .08, Math.sin(a) * .6); s.scale.setScalar(.16 + .07 * Math.sin(t * 4 + s.userData.a * 3)); }
  }
  function dispose(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); }

  /* ---------- pictures for the bay, incubator and cards */
  let still = null;
  function picture(k, r, c) {
    if (!still) { const cv = document.createElement('canvas'); still = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); still.setSize(192, 192, false); still.setClearColor(0, 0); Object.assign(still, stage()); }
    const G = build(k, r, c); G.rotation.y = -.35; place(G, 1.3); still.sc.add(G); still.render(still.sc, still.cam); const u = still.domElement.toDataURL('image/png'); still.sc.remove(G); dispose(G); return u;
  }
  async function prime() {
    if (primed || dead) return; primed = true;
    if (!(await load())) { dead = true; return; }
    try { for (const k of ['a', 'p']) for (const r of [1, 2, 3, 4]) for (const c of [0, 1, 2, 3]) urls[k + r + c] = picture(k, r, c); }
    catch (e) { dead = true; return; }
    // swap any old egg pictures already on screen
    document.querySelectorAll('svg.egg2[data-k]').forEach(swap);
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches && n.matches('svg.egg2[data-k]')) swap(n); else n.querySelectorAll && n.querySelectorAll('svg.egg2[data-k]').forEach(swap); } }).observe(document.body, { childList: true, subtree: true });
  }
  function swap(svg) {
    const k = svg.dataset.k, r = +svg.dataset.r, c = +svg.dataset.c || 0, u = urls[k + r + c]; if (!u) return;
    const sz = svg.getAttribute('width'), sp = document.createElement('span'); sp.className = svg.getAttribute('class').replace('egg2', 'egg2 egg3'); sp.style.width = sp.style.height = sz + 'px'; sp.setAttribute('aria-hidden', 'true');
    sp.dataset.k = k; sp.dataset.r = r; sp.dataset.c = c; sp.innerHTML = `<img src="${u}" width="${sz}" height="${sz}" alt="">`; svg.replaceWith(sp);
  }

  /* ---------- live egg on the hatch screen */
  let live = null;
  function liveOn(host) {
    if (dead || !window.THREE) return;
    const k = host.dataset.k, r = +host.dataset.r, c = +host.dataset.c || 0, sz = parseInt(host.style.width) || 210;
    if (!live) {
      let gl; try { gl = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch (e) { return; }
      live = Object.assign({ gl, G: null, key: '', hit: 0, flare: 0, t0: performance.now() }, stage()); gl.setClearColor(0, 0);
      const loop = () => { if (!live) return; if (!document.body.contains(live.gl.domElement)) { live.gl.dispose(); if (live.G) dispose(live.G); live = null; return; }
        if (document.hidden || document.body.classList.contains('mapon')) { requestAnimationFrame(loop); return; }
        const t = (performance.now() - live.t0) / 1000, G = live.G; live.hit *= .9; live.flare *= .96;
        if (G) { const b = G.userData.body, q = calm() ? 0 : 1; const rock = Math.sin(t * 2.2) * .06 * q * (1 + live.key.slice(-1) * .6);
          b.rotation.z = rock + Math.sin(t * 40) * .18 * live.hit; b.rotation.y = -.35 + Math.sin(t * .7) * .25 * q; b.position.y = (G.userData.by || 0) + Math.abs(Math.sin(t * 2.2)) * .04 * q;
          const s = 1 + live.flare * .25; b.scale.setScalar(s);
          place(G, t); }
        live.gl.render(live.sc, live.cam); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    const key = k + r + c;
    if (live.key !== key) { const was = live.key; if (live.G) { live.sc.remove(live.G); dispose(live.G); } live.G = build(k, r, c); live.G.userData.by = live.G.userData.body.position.y; live.sc.add(live.G); live.key = key; if (was && was.slice(0, 2) === key.slice(0, 2)) { live.hit = 1; if (c >= 3) live.flare = 1; } }
    const dpr = Math.min(2, window.devicePixelRatio || 1); live.gl.setPixelRatio(dpr); live.gl.setSize(sz, sz, false);
    const cv = live.gl.domElement; cv.style.width = cv.style.height = sz + 'px'; cv.className = 'egg3live'; host.innerHTML = ''; host.append(cv);
  }
  // the hatch screen redraws its egg on every tap; give each new one the live view
  new MutationObserver(() => { const h = document.querySelector('.hegg > .egg3:not(.live), .hegg > svg.egg2[data-k]'); if (!h || dead || !window.THREE) return;
    let host = h; if (h.tagName.toLowerCase() === 'svg') { const sp = document.createElement('span'); sp.className = h.getAttribute('class').replace('egg2', 'egg2 egg3'); sp.style.width = sp.style.height = h.getAttribute('width') + 'px'; sp.dataset.k = h.dataset.k; sp.dataset.r = h.dataset.r; sp.dataset.c = h.dataset.c || 0; h.replaceWith(sp); host = sp; }
    host.classList.add('live'); liveOn(host); }).observe(document.documentElement, { childList: true, subtree: true });

  window.NGEgg = {
    url: (k, r, c) => urls[(k === 'a' ? 'a' : 'p') + (COL[r] ? r : 1) + Math.min(3, c | 0)] || null,
    want: () => { if (!primed) setTimeout(prime, 300); },
    ready: () => primed && !dead && !!urls.a10
  };
})();
