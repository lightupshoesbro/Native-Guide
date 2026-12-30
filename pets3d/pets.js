/* Pets tab: a collection menu, and a room for each pet with its 3D model.
   index.html calls NGPets.paint(app) after it has drawn the Pets tab. This file then swaps the Buddy and Collection cards for the menu,
   and moves the incubator and the bay to their own section. Without this file the tab works as it did before.
   Models: core.js, bugs.js and plants.js (built from the species viewer), loaded only when a room opens. t/<id>.webp are pictures of the same models. */
(function () {
  const DIR = (document.currentScript && document.currentScript.src || 'pets3d/').replace(/[^/]*$/, '');
  // pets with a finished 3D model: which file holds it
  const BUGS = [48662, 52158, 50340, 123713, 57665, 55556, 154298, 244216, 47590, 244407, 53762, 1497673, 322927, 339382];
  const PLANTS = [58331, 53359, 55544, 48225, 47850, 143799, 56759, 58138, 53405, 58231, 54503, 52120, 56851, 47392, 164673, 58137, 54134, 59040, 48244, 78266];
  const FILE = {}; BUGS.forEach(id => FILE[id] = 'bugs.js'); PLANTS.forEach(id => FILE[id] = 'plants.js');
  // these two are built with parts from the other file
  const BOTH = [55556, 56851];
  const has3D = id => !!FILE[id], $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const calm = () => document.documentElement.classList.contains('aero-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fx = k => { try { window.NGS && NGS.fx(k); } catch (e) {} };
  let A = null, tab = 'pets', query = '';

  // how the menu was left, kept on this device
  const pref = Object.assign({ sort: 'new', kind: 'all', unk: false }, (() => { try { return JSON.parse(localStorage.getItem('ng-pets')) || {}; } catch (e) { return {}; } })());
  const keep = () => { try { localStorage.setItem('ng-pets', JSON.stringify(pref)); } catch (e) {} };
  const SORTS = { new: ['Recent', (a, b) => (b.ts || 0) - (a.ts || 0)], name: ['Name', (a, b) => a.name.localeCompare(b.name)], lvl: ['Level', (a, b) => (b.xp || 0) - (a.xp || 0)], rar: ['Rarity', (a, b) => b.r - a.r || a.name.localeCompare(b.name)] };

  const pets = () => A.META.pet, owned = () => Object.values(pets().pets);
  // the kind shown for a pet id: a = animal, p = plant or fungus
  const kindOf = id => A.D.sp[id] && A.D.sp[id].k === 'a' ? 'a' : 'p';
  // mutation and event colors, as a filter for a picture or the 3D view
  function tint(p) { const f = A.trFilter(p), rb = p && p.mut === 'rainbow'; return f || rb ? `class="evf${rb ? ' rbw' : ''}" style="--evf:${f || 'brightness(1)'};${f ? `filter:${f}` : ''}"` : ''; }
  const pic = (id, p, size) => has3D(id) ? `<span ${tint(p)}><img src="${DIR}t/${id}.webp" width="${size}" height="${size}" alt="" loading="lazy" decoding="async"></span>` : A.petSVG(id, p ? A.petStage(p) : 4, size, p ? '' : 'sil', p);
  const pct = p => { const l = A.lvlOf(p), lo = A.LV[l - 1], hi = A.LV[l]; return hi ? Math.round(100 * ((p.xp || 0) - lo) / (hi - lo)) : 100; };

  /* ---------- the menu ---------- */
  function paint(app) {
    A = app; const B = $('#hBody'), seg = $('#pSeg'); if (!B || !seg) return;
    const P = pets(), waiting = P.bag.length + (P.inc ? 1 : 0), ready = P.inc && P.inc.ready;
    const [mine, ev] = seg.children; mine.textContent = 'Pets';
    const eggs = document.createElement('button'); eggs.dataset.p = 'eggs'; eggs.innerHTML = `Eggs &amp; seeds${waiting ? ` <span class="qcnt${ready ? ' p3rdy' : ''}">${waiting}</span>` : ''}`; seg.insertBefore(eggs, ev);
    const on = A.ui.ptab === 'ev' ? 'ev' : tab; [mine, eggs, ev].forEach(b => b.setAttribute('aria-pressed', b.dataset.p === on));
    mine.onclick = () => { tab = 'pets'; A.ui.ptab = 'pets'; A.renderHunt(); }; eggs.onclick = () => { tab = 'eggs'; A.ui.ptab = 'pets'; A.renderHunt(); };
    if (on === 'ev') return;
    // the cards index.html drew: Buddy, Incubator, bay, Collection
    const cards = [...B.children], grown = $('#petStage.charge', B); cards[0].remove(); cards[cards.length - 1].remove();
    if (tab === 'eggs') { const go = $('#goHatch'); if (go) go.addEventListener('click', () => { tab = 'pets'; }); }
    else { cards.slice(1, -1).forEach(c => c.remove()); menu(B, grown); }
    // a pet that was just hatched opens its room
    const fresh = A.ui.psel; if (fresh) { A.ui.psel = null; if (P.pets[fresh]) { tab = 'pets'; open(fresh); } }
    else if (room) info();
  }
  function menu(B, grown) {
    const P = pets(), bud = P.buddy && P.pets[P.buddy], total = Object.values(A.ROSTER).reduce((n, l) => n + l.length, 0);
    let h = '<div class="p3menu">';
    if (P.inc && P.inc.ready) h += `<button class="p3hatch" id="p3hatch">${A.eggSVG(P.inc.k, P.inc.r, 46, 0, 'ready')}<span><b>Ready to hatch!</b><small>Tap to open your ${A.RAR[P.inc.r].toLowerCase()} ${A.kindWord(P.inc.k)}</small></span><i>›</i></button>`;
    if (bud) { const bn = A.boonOf(bud); h += `<button class="p3bud r${bud.r}" id="p3bud" aria-label="Open your buddy ${esc(bud.name)}"><span class="p3budpic">${pic(bud.id, bud, 72)}</span><span class="p3budt"><small>Your buddy</small><b>${esc(bud.name)}</b><span class="bar"><i style="width:${pct(bud)}%"></i></span><small>Level ${A.lvlOf(bud)} · ✨ ${esc(bn.name)}</small></span><i>›</i>${grown ? `<em class="p3up">Level ${A.lvlOf(bud)}!</em>` : ''}</button>`; }
    else h += `<p class="p3none">No buddy yet. ${P.inc ? 'Walk and find species to hatch your first one. It becomes your buddy.' : 'Open Eggs & seeds and start hatching one. The first pet that hatches becomes your buddy.'}</p>`;
    h += `<div class="p3top"><h2>${owned().length}<small> / ${total}<span> pets</span></small></h2><label class="p3find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input id="p3q" type="search" placeholder="Search" aria-label="Search your pets" autocomplete="off" value="${esc(query)}"></label><select class="p3sort" id="p3sort" aria-label="Sort by">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}"${pref.sort === k ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></div>
      <div class="p3row"><div class="seg" id="p3kind" role="group" aria-label="Kind">${[['all', 'All'], ['a', 'Bugs'], ['p', 'Plants & fungi']].map(([k, l]) => `<button data-k="${k}" aria-pressed="${pref.kind === k}">${l}</button>`).join('')}</div></div>
      <div class="p3grid" id="p3grid"></div><button class="ghost p3more" id="p3unk"></button></div>`;
    B.insertAdjacentHTML('beforeend', h); grid();
    if ($('#p3hatch')) $('#p3hatch').onclick = A.openHatch; if (bud) $('#p3bud').onclick = () => open(bud.id);
    $('#p3q').oninput = e => { query = e.target.value; grid(); }; $('#p3sort').onchange = e => { pref.sort = e.target.value; keep(); grid(); };
    $$('#p3kind button').forEach(b => b.onclick = () => { pref.kind = b.dataset.k; keep(); $$('#p3kind button').forEach(x => x.setAttribute('aria-pressed', x === b)); grid(); });
    $('#p3unk').onclick = () => { pref.unk = !pref.unk; keep(); grid(); };
  }
  function list() {
    const q = query.trim().toLowerCase();
    return owned().filter(p => (pref.kind === 'all' || kindOf(p.id) === pref.kind) && (!q || [p.name, A.petNm(p.id), A.D.sp[p.id].s].some(t => String(t).toLowerCase().includes(q)))).sort((SORTS[pref.sort] || SORTS.new)[1]);
  }
  function grid() {
    const G = $('#p3grid'); if (!G) return; const P = pets(), L = list(), left = Object.entries(A.ROSTER).flatMap(([k, ids]) => ids.map(id => [id, +k[1]])).filter(([id]) => !P.pets[id] && (pref.kind === 'all' || kindOf(id) === pref.kind)).sort((a, b) => a[1] - b[1]);
    let h = L.map(p => `<button class="p3pet r${p.r}" data-id="${p.id}" aria-label="${esc(p.name)}, level ${A.lvlOf(p)}"><small>LV <b>${A.lvlOf(p)}</b></small><span class="p3pic">${pic(p.id, p, 96)}</span><b class="p3nm">${esc(p.name)}</b>${P.buddy === p.id ? '<i class="p3mark" title="Buddy">♥</i>' : ''}${A.hasTr(p) ? '<i class="p3mark p3tr" title="Rare colors">✨</i>' : ''}</button>`).join('');
    if (!L.length) h += `<p class="p3none">${owned().length ? 'No pets match that.' : 'Your pets will show up here once they hatch.'}</p>`;
    if (pref.unk && !query.trim()) h += left.map(([id, r]) => `<div class="p3pet p3unk r${r}"><small>${A.RAR[r]}</small><span class="p3pic">${pic(id, null, 96)}</span><b class="p3nm">???</b></div>`).join('');
    G.innerHTML = h; $$('.p3pet[data-id]', G).forEach(b => b.onclick = () => open(+b.dataset.id));
    const u = $('#p3unk'); u.hidden = !left.length || !!query.trim(); u.textContent = pref.unk ? 'Hide pets not found yet' : `Show ${left.length} not found yet`; u.setAttribute('aria-pressed', pref.unk);
  }

  /* ---------- the room ---------- */
  let room = null, view = null, renaming = false, sure = false, from = null;
  function open(id) {
    const P = pets(); if (!P.pets[id]) return; const was = room; renaming = sure = false;
    if (!was) { from = document.activeElement; const el = document.createElement('div'); el.className = 'p3room'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.tabIndex = -1; document.body.appendChild(el); room = { el }; document.documentElement.classList.add('p3lock'); try { history.pushState({ p3: id }, '', '#pet'); } catch (e) {} fx('open'); }
    stopView(); room.id = id; const p = P.pets[id], hab = (A.ART[id] || [])[4] || 'meadow';
    room.el.className = `p3room r${p.r}${was || calm() ? '' : ' p3in'}`; room.el.setAttribute('aria-label', p.name);
    room.el.innerHTML = `<div class="p3stage"><div class="p3hab">${A.habSVG(hab)}</div><div class="p3still${has3D(id) ? ' p3load' : ''}">${pic(id, p, 230)}</div>
      <button class="p3x" aria-label="Close">×</button><button class="p3nav p3prev" aria-label="Previous pet">‹</button><button class="p3nav p3next" aria-label="Next pet">›</button>${has3D(id) ? '<span class="p3hint">Drag to turn</span>' : ''}</div><div class="p3sheet"></div>`;
    $('.p3x', room.el).onclick = close; const L = list(), i = L.findIndex(x => x.id === id), many = i >= 0 && L.length > 1;
    [['.p3prev', -1], ['.p3next', 1]].forEach(([s, d]) => { const b = $(s, room.el); b.hidden = !many; b.onclick = () => open(L[(i + d + L.length) % L.length].id); });
    info(); if (!was) room.el.focus({ preventScroll: true }); if (has3D(id)) startView(id, p);
  }
  function close() {
    if (!room) return; stopView(); room.el.remove(); room = null; document.documentElement.classList.remove('p3lock'); fx('back');
    if (history.state && history.state.p3) history.back(); if (from && from.isConnected) from.focus({ preventScroll: true });
    if (A && A.ui.view === 'pets') { const y = scrollY; A.renderHunt(); scrollTo(0, y); }
  }
  addEventListener('popstate', e => { const s = e.state || {}; if (room && !s.p3 && !s.d) close(); });
  addEventListener('keydown', e => { if (!room || $('#detail.on') || document.querySelector('.hov')) return; if (e.key === 'Escape') close(); else if (e.target.tagName !== 'INPUT' && view && /^Arrow(Left|Right)$/.test(e.key)) { view.vel = e.key === 'ArrowLeft' ? -0.06 : 0.06; e.preventDefault(); } });

  function info() {
    const S = $('.p3sheet', room.el), P = pets(), p = P.pets[room.id]; if (!p) { close(); return; }
    const id = p.id, s = A.D.sp[id], l = A.lvlOf(p), hi = A.LV[l], bud = P.buddy === id, bn = A.boonOf(p), st = A.petStage(p), names = A.stageList(id), hab = (A.ART[id] || [])[4] || 'meadow', top = S.scrollTop;
    S.innerHTML = `<div class="p3name">${renaming ? `<form id="p3ren"><input maxlength="24" value="${p.named ? esc(p.name) : ''}" placeholder="Give it a name" aria-label="Name"><button class="primary sm">Save</button></form>` : `<h2>${esc(p.name)}</h2><button class="p3pen" aria-label="Rename"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/></svg></button>`}</div>
      <p class="p3sp">${p.name === A.petNm(id) ? '' : esc(A.petNm(id)) + ' · '}<i>${esc(s.s)}</i></p><p class="p3tags"><span class="tag rt r${p.r}">${A.RAR[p.r]}</span>${bud ? '<span class="tag p3isbud">♥ Your buddy</span>' : ''}${A.trTags(p)}</p>
      <div class="p3lv"><b>Level ${l}</b><span class="bar big"><i style="width:${pct(p)}%"></i></span><small>${hi ? `${Math.floor(p.xp || 0)} / ${hi} XP` : 'Fully grown'}</small></div>
      <dl class="p3facts"><div><dt>Lives in</dt><dd>${A.HABN[hab]}</dd></div><div><dt>Life stage</dt><dd>${esc(A.stageName(p))}</dd></div>${p.ts ? `<div><dt>Hatched</dt><dd>${new Date(p.ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</dd></div>` : ''}</dl>
      <section class="p3sec"><h3>Attack moves <small>Coming later</small></h3><div class="p3slots"><div class="p3slot"><span aria-hidden="true">+</span>Empty slot</div><div class="p3slot"><span aria-hidden="true">+</span>Empty slot</div></div></section>
      <section class="p3sec"><h3>Combat ability <small>Coming later</small></h3><div class="p3slots"><div class="p3slot"><span aria-hidden="true">+</span>Empty slot</div></div></section>
      <section class="p3sec"><h3>Buddy boon</h3><div class="boon"><b>✨ ${esc(bn.name)}</b><span>${esc(bn.txt)}.</span>${A.boonStatus(p, bn)}</div></section>
      <section class="p3sec"><h3>Growing up</h3><ol class="p3grow">${names.slice(0, 5).map((n, i) => `<li class="${i === st ? 'now' : i < st ? 'done' : ''}"${i === st ? ' aria-current="step"' : ''}>${A.petSVG(id, i, 46, '', p)}<small>${esc(n)}</small></li>`).join('')}</ol>
        <p class="cap">${bud ? 'Your buddy grows from everything you do: walking (1 XP per 100 steps), checking off species (+10), Daily Hunt finds (+20), full hunts (+60), notes (+15), finished sessions (+40), challenge claims (+30) and badges (+40).' : 'Only your buddy gains XP, and only its boon is active.'}${has3D(id) ? ' The 3D model always shows the grown form, and gets bigger with each level.' : ''}</p></section>
      <div class="p3act">${bud ? '' : '<button class="primary" id="p3mk">Make buddy</button>'}<button class="ghost" id="p3sp">Species page</button>${l >= 10 ? `<button class="ghost" id="p3rec">${sure ? 'Tap again to recycle' : `♻️ Recycle for ${A.aRar(p.r)} ${A.kindWord(p.k)}`}</button>` : ''}</div>`;
    S.scrollTop = top; if (A.decoratePets) A.decoratePets(S);
    if (renaming) { const f = $('#p3ren'), i = $('input', f); f.onsubmit = e => { e.preventDefault(); const v = i.value.trim(); if (v) { if (v !== p.name) A.hist('🏷️', `Named ${s.n || 'your pet'} “${v}”`); p.name = v; p.named = 1; P.u = Date.now(); A.saveMeta(); } renaming = false; info(); }; }
    else $('.p3pen', S).onclick = () => { renaming = true; info(); $('#p3ren input').focus(); };
    if (!bud) $('#p3mk').onclick = () => { P.buddy = id; P.u = Date.now(); A.hist('🤝', `${p.name} is now your buddy`); A.saveMeta(); A.toast('🤝', 'New buddy', `${p.name} will grow from now on, and its boon is active.`); info(); };
    $('#p3sp').onclick = () => A.openDetail(id);
    if ($('#p3rec')) $('#p3rec').onclick = () => {
      if (!sure) { sure = true; info(); return; } sure = false;
      if (A.recyclePet(id)) { const it = pets().bag[pets().bag.length - 1] || {}; A.toast('♻️', 'Recycled', `You got ${A.aRar(it.r || 1)} ${A.kindWord(it.k || 'a')} back.`); close(); } else { A.toast('🎒', 'Bay is full', 'Hatch or discard something first.'); info(); }
    };
  }

  /* ---------- the 3D view ---------- */
  const scripts = {}; let gl = null, dead = false;
  const script = f => scripts[f] || (scripts[f] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => { delete scripts[f]; s.remove(); no(new Error(f)); }; document.head.append(s); }));
  function renderer() {
    if (gl || dead) return gl;
    try { gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { dead = true; return null; }
    gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); stopView(); gl.dispose(); gl = null; if (room) $('.p3still', room.el).classList.remove('p3gone', 'p3load'); }); return gl;
  }
  async function startView(id, p) {
    const me = view = { id }, stage = $('.p3stage', room.el), still = $('.p3still', room.el), fail = () => { if (view === me) { view = null; still.classList.remove('p3load'); const h = $('.p3hint', stage); if (h) h.remove(); } };
    try { if (!window.THREE) await script(DIR + '../m3d/three.min.js'); await script(DIR + 'core.js'); for (const f of BOTH.includes(id) ? ['bugs.js', 'plants.js'] : [FILE[id]]) await script(DIR + f); await new Promise(r => setTimeout(r, 40)); } catch (e) { fail(); return; }
    if (view !== me) return; if (!renderer()) { fail(); return; }
    const L = window.PetLib3D, small = Math.min(innerWidth, innerHeight) < 600; let m; try { m = L.pet(id, small ? 0.75 : 1); } catch (e) { console.error(e); fail(); return; }
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(L.POSE.fov, 1, 0.5, 80), c = gl.domElement, k = 0.76 + 0.24 * (A.lvlOf(p) - 1) / 9; L.light(scene); scene.add(m.g); m.g.scale.setScalar(k);
    // a soft shadow under the pet, behind the 3D view so that mutation colors don't tint it
    const shade = document.createElement('i'), sz = m.box.getSize(new THREE.Vector3()), v = new THREE.Vector3(); shade.className = 'p3shade';
    const turn = new THREE.Group(); turn.add(m.g); scene.add(turn);
    const wrap = document.createElement('div'); wrap.className = 'p3gl'; const fl = A.trFilter(p); if (fl || p.mut === 'rainbow') { wrap.classList.add('evf'); if (p.mut === 'rainbow') wrap.classList.add('rbw'); wrap.style.setProperty('--evf', fl || 'brightness(1)'); if (fl) wrap.style.filter = fl; }
    wrap.append(c); still.after(shade, wrap); c.setAttribute('aria-label', '3D model of ' + A.petNm(id)); c.setAttribute('role', 'img');
    Object.assign(me, { m, scene, turn, wrap, shade, vel: 0, yaw: calm() ? 0 : -1.1, ph: L.POSE.ph, zoom: 1, intro: calm() ? 1 : 0 });
    const size = () => { const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; }; size(); me.ro = new ResizeObserver(() => { size(); draw(0); }); me.ro.observe(stage);
    const t0 = performance.now(); let last = 0;
    function draw(dt) {
      if (me.intro < 1) { me.intro = Math.min(1, me.intro + dt / 0.9); me.yaw = -1.1 * Math.pow(1 - me.intro, 3); }
      if (!me.held) { me.yaw += me.vel * dt * 60; me.vel *= Math.pow(0.94, dt * 60); if (Math.abs(me.vel) < 0.0004) me.vel = 0; }
      m.update((performance.now() - t0) / 1000 + 2); turn.rotation.y = me.yaw;
      // room for the buttons above, and the feet on the lower third of the scene
      L.look(cam, m.box, L.POSE.th, me.ph, me.zoom, 1.16); const r = stage.clientHeight; cam.setViewOffset(stage.clientWidth, r, 0, -r * 0.05, stage.clientWidth, r); gl.render(scene, cam);
      const W = stage.clientWidth, a = me.yaw - L.POSE.th, ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a)); v.set(0, 0, 0).project(cam); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * r; v.set(Math.cos(L.POSE.th), 0, -Math.sin(L.POSE.th)).project(cam);
      const u = ((v.x + 1) / 2 * W - x) * k * 0.95, w = Math.max(0.9, sz.x * ca + sz.z * sa) * u, h = Math.max(0.9, sz.x * sa + sz.z * ca) * u * Math.max(0.12, Math.cos(me.ph)); shade.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px)`;
    }
    function tick(now) { if (view !== me) return; me.raf = requestAnimationFrame(tick); if (now - last < 30 || document.hidden || document.body.classList.contains('mapon') || $('#detail.on')) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; draw(dt); }
    draw(0); still.classList.remove('p3load'); still.classList.add('p3gone'); me.raf = requestAnimationFrame(tick); drag(me, c, stage);
    window.__p3 = { get view() { return view; }, draw, cam };
  }
  function drag(me, c, stage) {
    const pts = new Map(); let px = 0, py = 0, gap = 0, t = 0;
    const hint = () => { const h = $('.p3hint', stage); if (h) h.classList.add('p3gone'); };
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); me.held = true; me.vel = 0; me.intro = 1; px = e.clientX; py = e.clientY; t = e.timeStamp; if (pts.size === 2) { const [a, b] = [...pts.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
    c.onpointermove = e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) me.zoom = Math.min(2.2, Math.max(0.8, me.zoom * g / gap)); gap = g; return; }
      const dx = (e.clientX - px) * 0.0105, dt = Math.max(8, e.timeStamp - t); me.yaw += dx; me.vel = me.vel * 0.4 + 0.6 * dx * 16 / dt; me.ph = Math.min(1.5, Math.max(0.75, me.ph - (e.clientY - py) * 0.005)); px = e.clientX; py = e.clientY; t = e.timeStamp; hint();
    };
    const up = e => { if (!pts.delete(e.pointerId)) return; gap = 0; if (pts.size) { [px, py] = [...pts.values()][0]; me.vel = 0; } else { me.held = false; if (e.timeStamp - t > 90) me.vel = 0; me.vel = Math.max(-0.35, Math.min(0.35, me.vel)); } };
    c.onpointerup = c.onpointercancel = up; c.onwheel = e => { e.preventDefault(); me.zoom = Math.min(2.2, Math.max(0.8, me.zoom * Math.exp(-e.deltaY * 0.0012))); };
  }
  function stopView() {
    const v = view; view = null; if (!v || !v.m) return; cancelAnimationFrame(v.raf); v.ro.disconnect(); v.wrap.remove(); v.shade.remove();
    v.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); }); if (gl) gl.renderLists.dispose();
  }

  window.NGPets = { paint, open, has3D, get room() { return room && room.id; } };
})();
