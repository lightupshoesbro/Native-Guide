/* Capture pop-up for the Competition game: the capturing species rises out of its card, performs, and sinks back.
   window.CMP3D = { has(id), preload(ids), left(ids), ready(id), stage(id, { board, cell }), pop(id, { rect, el, board, ms }), cancel() }
   stage() gives the board's transform for that species' camera. pop() keeps the creature on el, the card, if the page moves while it plays. ms is only used by the first models; the others end when their action does.
   left(ids) counts the species that still have to be built.
   ready(id) moves one species to the front of the line and resolves once it can play without a pause.
   Nothing loads until preload(), ready() or pop() is called. three.js and the models are fetched from this folder. */
(function () {
  const DIR = (document.currentScript && document.currentScript.src || 'm3d/').replace(/[^/]*$/, '');
  // The species whose cameras are locked in the 3D viewer: turn, height, zoom, size, sideways, up and down.
  // How each one plays (when it sinks back, what stays out of the card view) is in core.js, CardLib3D.CAPTURE.
  const CAM = {
    // butterflies and moths
    48662: [0.3, 1.2, 1, 0.88, 0, 0], 47226: [0.07, 1.396, 1, 1, 0, 0], 48548: [0.681, 1.12, 1, 1, 0, 0], 59152: [-0.541, 1.12, 1, 1, 0, 0], 50340: [0.593, 1.12, 1, 1, 0, 0],
    61505: [0.733, 1.1, 1, 0.88, 0, 0], 49348: [-0.052, 1.361, 1, 1, 0, 0], 121612: [0, 0.04, 1, 1, 0, 0], 121823: [-3.142, 0.04, 1, 1, 0, -18], 317913: [-0.332, 1.047, 1, 1, 0, 0], 121716: [0.698, 1.222, 1, 1, 0, 0],
    // spider, bees, beetle
    123713: [0.017, 1.431, 1.1, 0.88, 0, 0], 244216: [2.164, 1.204, 1, 1, 0, 0], 154298: [0.838, 1.05, 1, 1, 0, 0], 124420: [0.035, 1.344, 1, 1, 0, 0], 1594041: [0.419, 1.204, 1, 1, 0, 0], 557774: [0.401, 1.187, 1, 1, 0, 0],
    // plants and fungi
    48225: [-0.122, 1.12, 1, 0.86, 0, 0], 58331: [-0.332, 1.169, 1, 1, 0, 0], 54573: [-0.07, 1.1, 1, 1, 0, 0],
  };
  // these two still have their first models (kit.js) and the first camera: size on the card, and turn
  const FIRST = { 57665: [0.95, 0.95], 51314: [0.86, 0.3] };
  const TILT = 1.12, UNIT = 58, CELL = 85.3; // the starting camera height, and pixels per model unit on a square this wide
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), scripts = {}, models = new Map(), warm = new Set(), KEEP = 12;
  let gl, scene, cam, sun, canvas, card, glow, run = null, dead = false, zoomed = 1, line = [], busy = null, sharp = 1, VW = innerWidth, VH = innerHeight;

  const script = f => f === 'three.min.js' && window.THREE ? Promise.resolve() : scripts[f] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + f; s.onload = ok; s.onerror = () => { delete scripts[f]; s.remove(); no(new Error(f)); }; document.head.append(s); });
  async function setup() {
    if (dead) return false; if (gl) return true;
    await script('three.min.js'); await script('sound.js').then(wire, () => {}); if (gl) return true;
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
    size(); gl.render(scene, cam); // settles the lights and shadows, so the first model's shaders are made only once
    return true;
  }
  // the capture sounds play through the app's own audio, at its sound effects volume, with the music turned down meanwhile
  const snd = () => window.CardSound;
  function wire() {
    const s = snd(), app = window.NGS; if (!s || !app || s.src) return;
    s.src = id => fetch(DIR + 'snd/' + id + '.mp3').then(r => { if (!r.ok) throw new Error('sound ' + r.status); return r.arrayBuffer(); });
    s.out = () => { const ctx = app._ctx(), v = app.settings; return ctx && { ctx, to: ctx.destination, vol: v.sfx ? Math.min(1.2, v.sv * 1.4) : 0 }; }; s.onplay = on => { if (app.duck) app.duck(on); };
  }
  const rest = () => new Promise(r => setTimeout(r, 30));
  async function model(id) {
    if (models.has(id)) return models.get(id);
    if (CAM[id]) { await script('core.js'); await script('plants.js'); await script('bugs.js'); } else await script('kit.js');
    if (models.has(id)) return models.get(id);
    const S = CAM[id] ? window.CardLib3D : window.Species3D, K = S.K, q = K.Q; K.Q = CAM[id] ? 1 : 0.62; let m;
    try { m = CAM[id] && S.LIFELIKE.has(id) ? S.makeLife(id) : S.make(id); } finally { K.Q = q; }
    m.lib = S; if (CAM[id]) dress(m, id); else { m.group.remove(m.base); drop(m.base); }
    models.set(id, m); return m;
  }
  // on a card the plain disc and its pebbles go; webs, logs and leaves stay, except what the capture notes leave out
  function dress(m, id) {
    const g = m.lib.K.grounds || {}, hide = (m.lib.CAPTURE[id] || {}).hide || [];
    for (const c of m.base.children) if (c.userData.part) c.visible = !!g[id];
    m.base.traverse(c => { if (c.userData.cap) c.visible = !hide.includes(c.userData.cap); }); m.rise = g[id] ? 0.06 : 0;
  }
  function drop(o) { o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); }
  // an empty picture; the canvas is put on the page while the board leans in, and taken off once it is back, so neither falls on a busy frame
  function blank() { if (gl) { gl.setViewport(0, 0, VW, VH); gl.clear(); } }
  const has = id => !dead && !calm.matches && !!(CAM[id] || FIRST[id]);

  // Gets the models of a match ready, one at a time and never while a creature is performing, so that the page stays smooth. Never throws.
  function preload(ids) {
    const want = [...new Set(ids.map(Number))].filter(has);
    // models from earlier matches stay ready, up to a limit
    for (const [id, m] of models) if (models.size + want.filter(x => !models.has(x)).length > KEEP && !want.includes(id) && !(run && run.m === m) && busy !== id) { drop(m.group); models.delete(id); warm.delete(id); }
    line = want.filter(id => !warm.has(id));
    return work();
  }
  let worker = null;
  const work = () => worker ||= (async () => {
    await null; // so that worker is set before this can finish and clear it
    try { while (line.length) { if (run && run.m) { await rest(); continue; } const id = busy = line.shift(); if (!warm.has(id)) await prepare(id); busy = null; await rest(); } }
    catch (e) { console.warn('3D models did not load', e); }
    busy = null; worker = null;
  })();
  async function ready(id) {
    id = Number(id); if (!has(id)) return;
    while (!warm.has(id) && !dead) { if (busy !== id && line[0] !== id) line = [id, ...line.filter(x => x !== id)]; const w = work(); await Promise.race([w, rest()]); if (!worker && !warm.has(id)) return; }
  }
  // Builds a model, then draws it once out of sight with every part showing. The first drawing is the slow one: that is when
  // the graphics card receives its shapes, pictures and shaders. The shaders are made in the background first where the browser can.
  async function prepare(id) {
    if (!await setup()) return; if (snd()) snd().load(id); const m = await model(id); if (dead) return;
    const off = [], cull = [];
    const all = on => { if (on) m.group.traverse(o => { if (!o.visible) { off.push(o); o.visible = true; } if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } }); else { for (const o of off.splice(0)) o.visible = false; for (const o of cull.splice(0)) o.frustumCulled = true; } };
    const show = f => { size(); view(id, { left: innerWidth / 2 - 40, top: innerHeight / 2 - 40, width: 80, height: 80 }); scene.add(m.group); if (m.capture) m.capture(true); all(true); try { return f(); } finally { all(false); if (m.capture) m.capture(false); scene.remove(m.group); } };
    if (!run) { m.update(0, 0.016); await Promise.race([show(() => { if (gl.extensions.get('KHR_parallel_shader_compile')) return gl.compileAsync(scene, cam); gl.compile(scene, cam); }), new Promise(r => setTimeout(r, 8000))]); }
    while (run && run.m) await rest(); if (dead) return;
    show(() => { gl.setViewport(0, 0, Math.min(innerWidth, 96), Math.min(innerHeight, 160)); gl.render(scene, cam); });
    // hand the work over now, and wait until the graphics card says it is done
    const x = gl.getContext(), f = x.fenceSync && x.fenceSync(x.SYNC_GPU_COMMANDS_COMPLETE, 0); x.flush();
    if (f) { for (let i = 0; i < 300 && !dead && x.getSyncParameter(f, x.SYNC_STATUS) !== x.SIGNALED; i++) await rest(); x.deleteSync(f); }
    warm.add(id);
  }
  // the canvas's own size on the page, which on a phone isn't always the window's
  const fits = () => !canvas.clientWidth || (canvas.clientWidth === VW && canvas.clientHeight === VH);
  function size() {
    VW = canvas.clientWidth || document.documentElement.clientWidth || innerWidth; VH = canvas.clientHeight || innerHeight; const px = Math.min(devicePixelRatio || 1, 2) * sharp;
    if (canvas.width !== Math.floor(VW * px) || canvas.height !== Math.floor(VH * px) || gl.getPixelRatio() !== px) { gl.setPixelRatio(px); gl.setSize(VW, VH, false); } else gl.setViewport(0, 0, VW, VH);
  }
  // while a creature plays, it stays on its card even if the page scrolls, shifts or changes size
  function follow(id, o) {
    if (!o.el || !o.el.isConnected || (o.board && o.board.style.translate)) return; const r = o.el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, resized = !fits();
    if (!resized && o.at && Math.abs(o.at[0] - x) < 0.5 && Math.abs(o.at[1] - y) < 0.5) return;
    o.at = [x, y]; if (resized) size(); view(id, r);
  }
  // put the model's feet at the middle of the card, at the card's size on screen
  function aim(r, scale) {
    const W = VW, H = VH, cx = r.left + r.width / 2, cy = r.top + r.height * 0.55;
    const px = Math.max(38, Math.min(r.width * 0.55, W * 0.18, H * 0.12)) * scale, d = H / (2 * Math.tan(Math.PI / 12)) / px, ph = 1.12;
    cam.aspect = W / H; cam.near = d * 0.3; cam.far = d * 3; cam.position.set(0, Math.cos(ph) * d, Math.sin(ph) * d); cam.lookAt(0, 0, 0);
    cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); cam.updateMatrixWorld();
    sun.position.set(-4.5, 8, 5.5); light(window.Species3D);
  }
  const light = S => S.LIGHT.value.copy(sun.position).normalize().transformDirection(cam.matrixWorldInverse);
  // the camera as it was locked in the viewer, at the size this board has on screen
  function lens(id, r) {
    const [, ph0, zoom, sc] = CAM[id], W = VW, H = VH, u = UNIT * sc * zoom, px = u * zoomed, d = 844 / (2 * Math.tan(Math.PI / 12)) / u, ph = Math.max(0.02, ph0);
    cam.fov = 2 * Math.atan(H / (2 * px * d)) * 180 / Math.PI; cam.aspect = W / H; cam.near = d * 0.3; cam.far = d * 3; cam.position.set(0, Math.cos(ph) * d, Math.sin(ph) * d); cam.lookAt(0, 0, 0);
    cam.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + r.height / 2), W, H); cam.updateMatrixWorld();
    sun.position.set(-4.5, 8, 5.5); light(models.get(id).lib);
  }
  const view = (id, r) => CAM[id] ? lens(id, r) : (cam.fov = 30, aim(r, FIRST[id][0]));
  // how far the board slides sideways: to the middle on a phone, and on a wide screen only as far as the creature needs
  const across = (r, k) => { const W = innerWidth, x = r.left + r.width / 2, room = W < 600 ? W / 2 : Math.min(W / 2, Math.max(200, 230 * k)); return Math.min(W - room, Math.max(room, x)) - x; };
  // the board leans, zooms and slides with the species' camera, and moves its square to where the whole creature shows
  function stage(id, o) {
    if (gl && !dead && !run) { canvas.style.display = 'block'; size(); blank(); }
    const c = CAM[Number(id)], r = o.cell.getBoundingClientRect(), k = zoomed = Math.max(0.66, r.width / CELL), dx = across(r, k), y0 = r.top + r.height / 2, dy0 = Math.min(Math.max(180, innerHeight - 170), Math.max(180, y0)) - y0; if (!c) return `translate(${dx.toFixed(1)}px,${dy0.toFixed(1)}px) perspective(700px) rotateX(55deg) scale(1.25)`; const y = r.top + r.height / 2, H = innerHeight;
    const low = Math.min(232 * k, H * 0.6), high = Math.max(low, H - 170 * k), dy = Math.min(high, Math.max(low, y)) - y;
    return `translate(${(c[4] * k + dx).toFixed(1)}px,${(c[5] * k + dy).toFixed(1)}px) perspective(${(700 * k).toFixed(0)}px) rotateX(${(c[1] / TILT * 55).toFixed(2)}deg) scale(${(1.25 * c[2]).toFixed(3)})`;
  }
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function pop(id, o = {}) {
    id = Number(id); cancel(); if (!has(id)) return Promise.resolve();
    const job = run = {}; let done; const p = new Promise(r => { done = r; });
    job.end = () => { if (job.over) return; job.over = true; cancelAnimationFrame(job.raf); if (job.m) { scene.remove(job.m.group); if (job.m.capture) job.m.capture(false); } if (job.shake) job.shake(0); if (run === job) run = null; if (canvas) { blank(); setTimeout(() => { if (!run) canvas.style.display = 'none'; }, 700); } done(); };
    (async () => {
      if (!await setup() || job.over) return job.end();
      await ready(id); if (job.over) return; const m = await model(id); if (job.over) return; job.m = m; warm.add(id);
      if (CAM[id]) return perform(id, m, job, o);
      const ms = Math.max(1400, o.ms || 2600), rect = o.rect || { left: innerWidth / 2 - 50, top: innerHeight / 2 - 50, width: 100, height: 100 }, turn = FIRST[id][1];
      canvas.style.display = 'block'; size(); view(id, rect); scene.add(m.group); if (m.ready) m.ready();
      const up = Math.min(480, ms * 0.2), down = Math.min(380, ms * 0.16), clock0 = 5 + (id % 7); let t0 = 0, last = 0, acted = false;
      const step = now => {
        if (job.over) return; if (!t0) { t0 = last = now; }
        const t = now - t0, dt = Math.min(0.05, (now - last) / 1000); last = now; if (t >= ms) return job.end();
        if (!acted && t > up * 0.7) { acted = true; m.act((ms - down - up * 0.7) / 1000); }
        const a = ease(0, up, t), z = ease(ms - down, ms, t), out = a * (1 - z), over = Math.sin(Math.min(1, t / (up * 1.5)) * Math.PI) * 0.12;
        m.group.position.y = -2.9 * (1 - out); m.group.scale.setScalar((0.55 + 0.45 * out) * (1 + over * a * (1 - z)));
        m.group.rotation.y = turn - 0.7 * (1 - a) + 0.12 * Math.sin(t / 700); glow.material.opacity = (0.35 + 0.5 * Math.sin(Math.min(1, t / up) * Math.PI)) * Math.min(1, t / 160) * (1 - z); card.material.opacity = 0.32 * out;
        m.update(clock0 + t / 1000, dt); follow(id, o); gl.render(scene, cam); job.raf = requestAnimationFrame(step);
      };
      job.raf = requestAnimationFrame(step);
    })().catch(e => { console.warn('3D pop-up failed', e); job.end(); });
    return p;
  }
  // draws a little less sharply on a device that can't keep up, and remembers it for the next creature
  function watch() {
    let n = 0, sum = 0;
    return dt => { if (!dt) return; n++; sum += dt; if (n < 24) return; const slow = sum / n > 1 / 38, px = Math.min(devicePixelRatio || 1, 2) * sharp; n = sum = 0; if (slow && px > 1) { sharp *= Math.max(0.75, 1 / px); size(); } };
  }
  // the order the viewer's In game view plays: rise, act, and sink when the action (or its capture note) says so
  function perform(id, m, job, o) {
    const pace = watch();
    const plan = m.lib.CAPTURE[id] || {}, UP = 0.48, DOWN = 0.38, clock0 = 5 + (id % 7), th = -CAM[id][0], rect = o.rect || { left: innerWidth / 2 - 50, top: innerHeight / 2 - 50, width: 100, height: 100 };
    canvas.style.display = 'block'; size(); view(id, rect); scene.add(m.group); m.group.visible = false; if (m.capture) m.capture(true); if (m.ready) m.ready();
    // a heavy landing shakes the board and the creature together
    job.shake = j => { const v = j ? `${(Math.sin(e * 47 + 1) * j * 0.6).toFixed(1)}px ${(Math.sin(e * 61) * j).toFixed(1)}px` : ''; for (const x of [canvas, o.board]) if (x && x.style.translate !== v) x.style.translate = v; };
    let e = 0, last = 0, acted = 0, sink = 0;
    const step = now => {
      if (job.over) return; const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; e += dt; pace(dt); if (snd()) snd().at(id, e);
      if (!acted && e > UP * 0.7) { acted = e; const was = m.acting; m.act(); if (was && !m.acting && !m.ready) m.act(); }
      if (acted && !sink && (plan.end ? e - acted > plan.end : (e > 2.6 && !m.acting) || (m.leave && e > 0.34 + m.leave) || e > 20)) sink = e;
      if (sink && e - sink > DOWN) return job.end();
      const a = ease(0, UP, e), out = a * (1 - (sink ? ease(0, DOWN, e - sink) : 0)), over = Math.sin(Math.min(1, e / (UP * 1.5)) * Math.PI) * 0.12 * out;
      m.group.visible = out > 0.001; m.group.position.y = m.rise - 2.9 * (1 - out); m.group.scale.setScalar((0.55 + 0.45 * out) * (1 + over)); m.group.rotation.y = th + (plan.still ? 0 : -0.7 * (1 - a) + 0.12 * Math.sin(e / 0.7));
      glow.material.opacity = 0.35 * out; card.material.opacity = 0.32 * out; m.lib.K.jolt = 0; m.update(clock0 + e, Math.min(0.05, dt)); job.shake(m.lib.K.jolt * 11); follow(id, o); gl.render(scene, cam); job.raf = requestAnimationFrame(step);
    };
    job.raf = requestAnimationFrame(step);
  }
  function cancel() { if (run) { if (snd()) snd().stop(); run.end(); } }
  const left = ids => new Set(ids.map(Number).filter(id => has(id) && !warm.has(id))).size;
  window.CMP3D = { has, preload, left, ready, stage, pop, cancel, ids: [...Object.keys(CAM), ...Object.keys(FIRST)].map(Number) };
})();
