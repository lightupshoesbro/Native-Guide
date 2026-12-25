/* Capture pop-up for the Competition game: the capturing species rises out of its card, performs, and sinks back.
   window.CMP3D = { has(id), preload(ids), pop(id, { rect, ms }), cancel() }
   Nothing loads until preload() or pop() is called. three.js and the models are fetched from this folder. */
(function () {
  const DIR = (document.currentScript && document.currentScript.src || 'm3d/').replace(/[^/]*$/, '');
  // which file holds which species (iNaturalist ids)
  const FILES = {
    'butterflies.js': [48662, 47226, 428606, 56832, 67560, 48548, 58532, 53843, 50931, 59119, 55521, 59152, 48550, 1457202, 59195, 50340],
    'spiders.js': [53809, 47382, 67707, 123713, 339382, 81579, 85034, 58421, 424292, 60075, 230433, 221218, 153855, 126780],
    'bees.js': [1594041, 124420, 244216, 154298, 309390, 119073, 53995, 54031, 61355, 85362, 120147, 300584, 121821, 266194, 300022, 322357, 469063, 244378, 425250, 295091, 68993],
    'kit.js': [57665, 48225, 51314],
  };
  // how large a species stands on its card, and which way it turns (default: 1, 0.45)
  const POSE = { 48225: [0.86, 0.3], 51314: [0.86, 0.3], 339382: [0.85, 0.4], 67707: [0.85, 0.4], 57665: [0.95, 0.95], 47382: [0.9, 0.12], 60075: [0.82, 0.4], 153855: [0.86, 0.4], 85034: [0.88, 0.4], 126780: [0.88, 0.4], 424292: [0.9, 0.4], 53995: [0.9, 0.5], 54031: [0.9, 0.5] };
  const FILE = {}; for (const f in FILES) for (const id of FILES[f]) FILE[id] = f;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), scripts = {}, models = new Map();
  let gl, scene, cam, sun, canvas, card, glow, run = null, dead = false;

  const script = f => f === 'three.min.js' && window.THREE ? Promise.resolve() : scripts[f] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + f; s.onload = ok; s.onerror = () => { delete scripts[f]; s.remove(); no(new Error(f)); }; document.head.append(s); });
  async function setup() {
    if (dead) return false; if (gl) return true;
    await script('three.min.js'); await script('kit.js'); if (gl) return true;
    canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9000;display:none';
    try { gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { dead = true; return false; }
    canvas.addEventListener('webglcontextlost', () => { dead = true; cancel(); });
    document.body.append(canvas);
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    // anything still below the face of the card is cut away, so the creature seems to come out of it
    gl.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.03)];
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 1, 0.5, 90);
    scene.add(new THREE.HemisphereLight('#fff6e8', '#b98fa8', 1.5));
    sun = new THREE.DirectionalLight('#fff3dc', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0006;
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); scene.add(sun);
    card = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ color: '#1c1020', opacity: 0.32 })); card.rotation.x = -Math.PI / 2; card.receiveShadow = true; scene.add(card);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,250,225,.95)'); g.addColorStop(0.45, 'rgba(255,236,170,.55)'); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    glow = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.005; scene.add(glow);
    return true;
  }
  const rest = () => new Promise(r => setTimeout(r, 30));
  async function model(id) {
    if (models.has(id)) return models.get(id);
    await script(FILE[id]); if (models.has(id)) return models.get(id);
    const K = Species3D.K, q = K.Q; K.Q = 0.62; let m; try { m = Species3D.make(id); } finally { K.Q = q; }
    m.group.remove(m.base); drop(m.base); models.set(id, m); return m;
  }
  function drop(o) { o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); }
  const has = id => !dead && !calm.matches && FILE[id] !== undefined;

  // Loads and builds the models for a match, one at a time so that the page stays smooth. Never throws.
  async function preload(ids) {
    try {
      const want = [...new Set(ids.map(Number))].filter(has); if (!want.length || !await setup()) return;
      for (const [id, m] of models) if (!want.includes(id) && !(run && run.m === m)) { drop(m.group); models.delete(id); }
      for (const id of want) { const m = await model(id); if (!run) { size(); aim({ left: 0, top: 0, width: 80, height: 80 }, 1); scene.add(m.group); m.update(0, 0.016); gl.compile(scene, cam); scene.remove(m.group); } await rest(); }
    } catch (e) { console.warn('3D models did not load', e); }
  }
  function size() { gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(innerWidth, innerHeight, false); }
  // put the model's feet at the middle of the card, at the card's size on screen
  function aim(r, scale) {
    const W = innerWidth, H = innerHeight, cx = r.left + r.width / 2, cy = r.top + r.height * 0.55;
    const px = Math.max(38, Math.min(r.width * 0.55, W * 0.18, H * 0.12)) * scale, d = H / (2 * Math.tan(Math.PI / 12)) / px, ph = 1.12;
    cam.aspect = W / H; cam.near = d * 0.3; cam.far = d * 3; cam.position.set(0, Math.cos(ph) * d, Math.sin(ph) * d); cam.lookAt(0, 0, 0);
    cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); cam.updateMatrixWorld();
    sun.position.set(-4.5, 8, 5.5); Species3D.LIGHT.value.copy(sun.position).normalize().transformDirection(cam.matrixWorldInverse);
  }
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function pop(id, o = {}) {
    id = Number(id); cancel(); if (!has(id)) return Promise.resolve();
    const job = run = {}; let done; const p = new Promise(r => { done = r; });
    job.end = () => { if (job.over) return; job.over = true; cancelAnimationFrame(job.raf); if (job.m) scene.remove(job.m.group); if (canvas) { canvas.style.display = 'none'; } if (run === job) run = null; done(); };
    (async () => {
      if (!await setup() || job.over) return job.end();
      const m = await model(id); if (job.over) return; job.m = m;
      const ms = Math.max(1400, o.ms || 2600), rect = o.rect || { left: innerWidth / 2 - 50, top: innerHeight / 2 - 50, width: 100, height: 100 }, [sc, turn] = POSE[id] || [1, 0.45];
      size(); aim(rect, sc); scene.add(m.group); if (m.ready) m.ready(); canvas.style.display = 'block';
      const up = Math.min(480, ms * 0.2), down = Math.min(380, ms * 0.16), clock0 = 5 + (id % 7); let t0 = 0, last = 0, acted = false;
      const step = now => {
        if (job.over) return; if (!t0) { t0 = last = now; }
        const t = now - t0, dt = Math.min(0.05, (now - last) / 1000); last = now; if (t >= ms) return job.end();
        if (!acted && t > up * 0.7) { acted = true; m.act((ms - down - up * 0.7) / 1000); }
        const a = ease(0, up, t), z = ease(ms - down, ms, t), out = a * (1 - z), over = Math.sin(Math.min(1, t / (up * 1.5)) * Math.PI) * 0.12;
        m.group.position.y = -2.9 * (1 - out); m.group.scale.setScalar((0.55 + 0.45 * out) * (1 + over * a * (1 - z)));
        m.group.rotation.y = turn - 0.7 * (1 - a) + 0.12 * Math.sin(t / 700); glow.material.opacity = (0.35 + 0.5 * Math.sin(Math.min(1, t / up) * Math.PI)) * Math.min(1, t / 160) * (1 - z); card.material.opacity = 0.32 * out;
        m.update(clock0 + t / 1000, dt); gl.render(scene, cam); job.raf = requestAnimationFrame(step);
      };
      job.raf = requestAnimationFrame(step);
    })().catch(e => { console.warn('3D pop-up failed', e); job.end(); });
    return p;
  }
  function cancel() { if (run) run.end(); }
  window.CMP3D = { has, preload, pop, cancel, ids: Object.keys(FILE).map(Number) };
})();
