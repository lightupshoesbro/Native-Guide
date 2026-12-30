/* The bag: 16 items found in trail caches and rewards, their effects, and the 3D cache opening (Roman, Dec 30 2026; ten more items the same day).
   index.html hands over the app's own functions with NGBag.init(app) and lets this file wrap drop(), wCacheRoll(), incAdd(), buddyXP(), wSpot() and the quiz screen.
   The app also asks NGBag.plus(key) how many extra swaps, rerolls or ranked quizzes today's items gave.
   Counts live in META.items as totals that only grow (g = got, s = used), so syncing two phones can't bring back a used item.
   For other features (map stops, challenges):
     NGBag.give(key, n, source)                      put items in the bag
     NGBag.roll(level 1-3)                           pick an item key; higher levels favor rarer items
     NGBag.loot({ level, items, extra, el, src })    grant a whole reward (items, and with chance `extra` a card or an egg/seed); returns the list
     NGBag.grant({ src, xp, items, weights, seed, plant })   the same for map stops: saves, never a card; returns { xp, got }
     NGBag.name(entry), NGBag.pic(key)               a reward's name, and an item's picture address
     NGBag.open({ tier, el, xp, item: { ty: "loot", got } }, { title, button })   play the 3D cache for something already granted
   Models: bag3d.js (loaded only while a cache opens). Pictures: bag/<key>.webp, bag/cache1-3.webp. */
(function () {
  const DIR = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  const ITEMS = {
    lens: { n: 'Hand Lens', r: 1, d: 'Missed a question? Take a second look and try again.', use: 'Works in ID quizzes and Study quizzes. When you miss, the quiz offers it before showing the answer.' },
    mix: { n: 'Trail Mix', r: 1, d: 'Gives your buddy 50 XP right away.', btn: 'Give to' },
    sage: { n: 'Sage Sprig', r: 1, d: 'Clears two wrong answers from a quiz question.', use: 'Works in ID quizzes and Study quizzes. Look for the sage button under the answers.' },
    feather: { n: 'Quail Feather', r: 1, d: 'One more target swap on every hunt today.', btn: 'Use it today' },
    fluff: { n: 'Milkweed Fluff', r: 1, d: 'One more reroll of today\'s daily challenges.', btn: 'Use it today', use: 'Works until you claim a daily challenge. The reroll button is on the Goals tab.' },
    // from here on some keys keep an earlier item's name (poppy, gall, monkey, buckeye, stone, stash, ceanothus, amber), so what people already own carries over
    poppy: { n: 'Leaf Litter', r: 1, pic: 'litter', d: 'Something\'s hiding under there. Your next trail clue is worth 30 more XP.', btn: 'Save it for the next clue' },
    compass: { n: 'Leaf Compass', r: 2, d: 'Your next trail marker is sure to have a cache.', btn: 'Set the compass' },
    nest: { n: 'Moss Nest', r: 2, d: 'Your hatching egg or seed counts double for the next 2 km.', btn: 'Tuck it in' },
    gall: { n: 'Resin Jar', r: 2, pic: 'resin', d: 'Seals in the good stuff. Your next trail cache is silver or better.', btn: 'Save it for the next cache' },
    monkey: { n: 'Golden Pollen', r: 2, pic: 'pollen', d: 'Your buddy earns double XP for 20 minutes.', btn: 'Untie the bag' },
    buckeye: { n: 'Whirlybird Seed', r: 2, pic: 'whirly', d: 'Give it another spin: one more ranked ID quiz and Study quiz today.', btn: 'Let it spin' },
    comb: { n: 'Honeycomb', r: 3, d: 'Double XP from everything for 10 minutes.', btn: 'Start 10 minutes' },
    amber: { n: 'Monarch Chrysalis', r: 3, pic: 'chrysalis', d: 'Raises an egg or seed in your bay by one rarity, up to Rare.', btn: 'Choose an egg or seed' },
    stone: { n: 'Century Seed', r: 3, pic: 'century', d: 'It waited a hundred years, so you don\'t have to. Finishes the walk your hatching egg or seed is on.', btn: 'Finish the walk' },
    stash: { n: 'Lucky Sprout', r: 3, pic: 'sprout', d: 'Four leaves for luck. Your next trail cache holds 2 more items.', btn: 'Save it for the next cache' },
    ceanothus: { n: 'Rainbow Vial', r: 3, pic: 'rainbow', d: 'Your hatching egg or seed is sure to hatch in a rare color.', btn: 'Pour it over the egg or seed', use: 'If the hatch can\'t take a new color, you get the vial back.' } };
  const WXI = window.NGBagWx; if (WXI) Object.assign(ITEMS, WXI.ITEMS); // the weather items (bagwx.js): rarity 4, found only at weather drops on the map
  const KEYS = Object.keys(ITEMS), RN = ['', 'Common', 'Uncommon', 'Rare', 'Weather'], CHANCE = { 1: [78, 20, 2], 2: [50, 40, 10], 3: [20, 50, 30] };
  const COMB_MS = 10 * 60000, NEST_KM = 2, MIX_XP = 50, MONKEY_MS = 20 * 60000, POPPY_XP = 30;
  let A = null, wrapDrop0 = null;
  const pic = k => `${DIR}bag/${ITEMS[k] && ITEMS[k].pic || k}.webp`, img = (k, s) => `<img src="${pic(k)}" width="${s}" height="${s}" alt="" decoding="async">`;
  const fx = k => { try { window.NGS && NGS.fx(k); } catch (e) {} };
  const calm = () => document.documentElement.classList.contains('aero-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => A.esc(s), $ = (s, r) => (r || document).querySelector(s);

  /* ---------- what's in the bag */
  function I() {
    const M = A.META; let b = M.items; if (!b) b = M.items = {}; for (const k of ['g', 's', 'f']) b[k] = b[k] || {};
    if (!b.w) { b.w = 1; b.g.lens = (b.g.lens || 0) + 2; b.g.mix = (b.g.mix || 0) + 1; b.f.lens = b.f.mix = Date.now(); b.nw = 1; } // a small starter kit
    return b;
  }
  const have = k => Math.max(0, (I().g[k] || 0) - (I().s[k] || 0));
  const spend = k => { const b = I(); b.s[k] = (b.s[k] || 0) + 1; };
  const nestLeft = () => Math.max(0, (I().s.nest || 0) * NEST_KM - (I().nS || 0));
  const compassOn = () => (I().s.compass || 0) > (I().cS || 0);
  const combLeft = () => Math.max(0, (I().cE || 0) - Date.now());
  // used but not yet spent on anything: poppy, gall and stash wait for the next clue or cache. b.sp counts the ones that did their job
  const waiting = k => (I().s[k] || 0) > ((I().sp || {})[k] || 0);
  const settle = k => { const b = I(); b.sp = b.sp || {}; b.sp[k] = (b.sp[k] || 0) + 1; };
  const monkeyLeft = () => Math.max(0, (I().mE || 0) - Date.now());
  // items that last for the day: how many were used today
  const dayId = k => k + '|' + (k === 'feather' ? A.todayKey() : A.dailyKey());
  const own = k => { try { return A && (I().d || {})[dayId(k)] || 0; } catch (e) { return 0; } };
  const plus = k => own(k) + (WX && WX.FROST[k] ? own('frostfern') * WX.FROST[k] : 0);
  const addDay = k => { const b = I(), d = b.d = b.d || {}, id = dayId(k); d[id] = (d[id] || 0) + 1; };
  function give(k, n, src) { if (!ITEMS[k]) return; const b = I(); b.g[k] = (b.g[k] || 0) + (n || 1); if (!b.f[k]) b.f[k] = Date.now(); b.nw = 1; A.hist('🎒', `Got ${n > 1 ? n + ' × ' : ['poppy', 'monkey', 'fluff', 'mix'].includes(k) ? '' : 'a '}${ITEMS[k].n}${src ? ' from ' + src : ''}`.replace(/^Got a (?=[AEIO])/, 'Got an ')); paintBtn(); }
  function roll(level, not) { const w = CHANCE[level] || CHANCE[1]; let k; for (let i = 0; i < 12; i++) { const r = A.rollR(w), L = KEYS.filter(x => ITEMS[x].r === r); k = L[Math.floor(Math.random() * L.length)]; if (!not || !not.includes(k)) break; } return k; }

  /* ---------- rewards */
  // a card or an egg/seed, picked for the habitat and tier like the first caches did
  function extra(level, el, src) {
    if (Math.random() < .5) { const cap = level === 3 && Math.random() < .15 ? 4 : level, own = A.CMPS.own; let pool = A.CMP_CARDS.filter(c => c.e === el && c.t === cap && !own[c.id]); if (!pool.length) pool = A.CMP_CARDS.filter(c => c.e === el && c.t <= cap && !own[c.id]);
      if (pool.length) { const c = pool[Math.floor(Math.random() * pool.length)]; own[c.id] = Date.now(); A.cmpSave(); A.hist('🃏', `New Competition card: ${A.gmName(c.id)} (${A.CMP_T[c.t]}) from ${src}`); return { ty: 'card', id: c.id, t: c.t }; } }
    const k = Math.random() < (el === 'M' || el === 'S' ? .65 : .35) ? 'p' : 'a', r = A.rollR(level === 1 ? [85, 15, 0, 0] : level === 2 ? [40, 50, 10, 0] : [0, 40, 50, 10]), it = A.wDropK(src, r, k);
    return it ? { ty: k === 'a' ? 'egg' : 'seed', r } : { ty: 'bxp', n: 50 };
  }
  function loot(o) { const got = [], seen = [], src = o.src || 'a cache'; for (let i = 0; i < (o.items == null ? 1 : o.items); i++) { const k = roll(o.level, seen); seen.push(k); give(k, 1, src); got.push({ ty: 'item', k }); } if (Math.random() < (o.extra || 0)) got.push(extra(o.level || 1, o.el || 'M', src)); return got; }
  const TIER_LOOT = { 1: () => ({ items: Math.random() < .3 ? 2 : 1, extra: .12 }), 2: () => ({ items: 2, extra: .25 }), 3: () => ({ items: 3, extra: .5 }) };
  function cacheRoll(force) {
    const W = A.WALK; if (!W) return; W.dry = W.dry || 0; const bolt = !!(WX && WX.bolt()), fog = !bolt && !!(WX && WX.fogLeft()), led = !bolt && !fog && compassOn(), ch = .3 + .2 * W.dry; if (!force && !led && !bolt && !fog && Math.random() >= ch) { W.dry++; return; } W.dry = 0; if (led) { I().cS = (I().cS || 0) + 1; A.hist('🧭', 'The Leaf Compass led to a trail cache'); } if (fog) { WX.fogUse(); A.hist('🎒', 'The Fog Lantern lit up a trail cache'); } if (bolt) { settle('fulgurite'); A.hist('⚡', 'Lightning struck: a golden trail cache'); }
    const x = Math.random(), gall = !bolt && !fog && waiting('gall'), tier = bolt || x < .07 ? 3 : x < .32 || gall || fog ? 2 : 1, stash = waiting('stash'), el = A.wElem(), xp = A.WC_XP[tier], T = A.WC_T[tier], L0 = Object.assign({ level: tier, el, src: `a ${T.toLowerCase()} trail cache` }, TIER_LOOT[tier]());
    if (gall) { settle('gall'); A.hist('🎒', 'The Resin Jar brought a better trail cache'); } if (bolt) L0.items += 2; if (stash) { settle('stash'); L0.items += 2; A.hist('🎒', 'The Lucky Sprout added 2 items to a trail cache'); } const got = loot(L0);
    for (const g of got) if (g.ty === 'egg' || g.ty === 'seed') W.eggs++; W.caches++; W.xp += xp; A.bonusXP(xp, 'Trail cache'); A.buddyXP(Math.round(xp / 2), true);
    const L = W.path[W.path.length - 1], rec = { t: Date.now(), la: L ? L[0] : null, lo: L ? L[1] : null, tier, el, xp, item: { ty: 'loot', got } }; W.cacheL = W.cacheL || []; W.cacheL.push(rec);
    A.hist('🎁', `Found a ${T.toLowerCase()} trail cache in ${A.CMP_EL[el][0].toLowerCase()} habitat`); A.fjWR('🎁', T + ' cache'); A.saveMeta(); A.checkRewards(); open(rec);
  }
  // one call for places on the map: rolls, saves, and returns { xp, got }. weights = [common, uncommon, rare]; seed = chance of a common or uncommon egg or seed; never a card. key = one sure item instead of a roll (weather drops)
  function grant(o) {
    const got = [], seen = [], src = o.src || 'the trail'; for (let i = 0; i < (o.key ? 0 : o.items == null ? 1 : o.items); i++) { const r = A.rollR(o.weights || CHANCE[1]), L = KEYS.filter(k => ITEMS[k].r === r && !seen.includes(k)), k = L[Math.floor(Math.random() * L.length)] || roll(1); seen.push(k); give(k, 1, src); got.push({ ty: 'item', k }); }
    if (o.key && ITEMS[o.key]) { give(o.key, 1, src); got.push({ ty: 'item', k: o.key }); }
    if (Math.random() < (o.seed || 0)) { const k = Math.random() < (o.plant == null ? .5 : o.plant) ? 'p' : 'a', r = A.rollR([85, 15]), it = A.wDropK(src, r, k); got.push(it ? { ty: k === 'a' ? 'egg' : 'seed', r } : { ty: 'bxp', n: 50 }); }
    if (o.xp) A.bonusXP(o.xp, o.why || 'Map stop'); A.saveMeta(); A.checkRewards(); return { xp: o.xp || 0, got };
  }
  const gotName = g => g.ty === 'item' ? ITEMS[g.k].n : g.ty === 'card' ? `${A.CMP_T[g.t]} card: ${A.gmName(g.id)}` : g.ty === 'bxp' ? `${g.n} buddy XP` : `${A.RAR[g.r]} ${g.ty}`;
  const itemTxt = (it, old) => it && it.ty === 'loot' ? it.got.map(gotName).join(', ') : it && it.ty === 'item' ? gotName(it) : old(it);
  // chance rewards: half the eggs and cards they used to give, and items about three times as often as those
  function wrapDrop(fn) { return function (src, w, chance) { if (chance == null) return fn(src, w); const it = fn(src, w, chance * .5);
    try { if (!A.firstCheck && Math.random() < 1 - Math.pow(1 - Math.min(1, chance), 3)) { const k = roll(w && w[0] >= 50 ? 1 : w && w[0] > 0 ? 2 : 3); give(k, 1, src); setTimeout(() => A.toast(img(k, 34), ITEMS[k].n, `From ${src}. It's in your bag.`), it ? 2200 : 700); } } catch (e) { console.error(e); } return it; }; }

  /* ---------- effects */
  function wrapInc(fn) { return function (km) { try { const e = A.META.pet.inc, s = e && !e.ready && e.plan[e.st], left = nestLeft(); if (km > 0 && left > 0 && s && s.w) { const b = Math.min(km, left, Math.max(0, s.w - (e.km || 0) - km)); if (b > 0) { I().nS = (I().nS || 0) + b; km += b; if (left - b < .005) A.toast(img('nest', 34), 'Moss Nest used up', 'Walking counts as normal again.'); } } } catch (e) {} return fn(km); }; }
  // Honeycomb: whatever the XP total gains while it runs is added once more
  // Golden Pollen: everything the buddy earns while it runs counts twice
  function wrapBuddy(fn) { const w = function (x, quiet) { return fn(monkeyLeft() ? x * 2 : x, quiet); }; A.buddyXP = w; return w; }
  // Leaf Litter: a bonus on the next trail clue that gets spotted
  function wrapSpot(fn) { return function () { const W = A.WALK, c = W && W.clue, open = c && c.st === 'open'; const out = fn.apply(this, arguments); try { if (open && c.st === 'got' && waiting('poppy')) { settle('poppy'); W.xp += POPPY_XP; A.bonusXP(POPPY_XP, 'Leaf Litter'); A.hist('🎒', `Leaf Litter: +${POPPY_XP} XP for a trail clue`); A.saveMeta(); setTimeout(() => A.toast(img('poppy', 34), 'Leaf Litter', `+${POPPY_XP} XP for that clue`), 1800); } } catch (e) { console.error(e); } return out; }; }
  // Rainbow Vial: hatch() asks for a rare color, and reports back if the pet already had one
  function dye(muts) { const L = Object.entries(muts); let x = Math.random() * L.reduce((s, [, m]) => s + m.w, 0); for (const [k, m] of L) { x -= m.w; if (x <= 0) return k; } return L[0][0]; }
  const undye = () => { give('ceanothus', 1, 'a hatch that already had a rare color'); setTimeout(() => A.toast(img('ceanothus', 34), 'Rainbow Vial returned', 'That one already has a rare color.'), 1500); };
  let fresh = true;
  function combTick() { const b = I(); if (!b.cE) return; const now = Date.now(), over = now >= b.cE; const x = A.xpNow();
    if (fresh || b.cL == null) { fresh = false; b.cL = Math.max(b.cL || 0, x); if (!over) return; }
    if (x > b.cL && now < b.cE + 6000) { const d = Math.round(x - b.cL); A.bonusXP(d, ITEMS[b.cK || 'comb'].n); b.cT = (b.cT || 0) + d; b.cL = x + d; A.saveMeta(); }
    if (over) { const t = b.cT || 0; const ck = b.cK || 'comb'; b.cE = 0; b.cL = null; b.cT = 0; b.cK = 'comb'; A.hist(ck === 'comb' ? '🍯' : '☀️', `${ITEMS[ck].n} finished: +${t} extra XP`); A.saveMeta(); A.toast(img(ck, 34), `${ITEMS[ck].n} finished`, t ? `It earned you ${t} extra XP.` : 'No XP came in this time.'); } paintBtn(); }
  function wrapCheck(fn) { return function () { try { if (A.D) combTick(); } catch (e) { console.error(e); } return fn.apply(this, arguments); }; }
  setInterval(() => { if (!A || document.hidden || !A.D) return; try { if (I().cE) combTick(); if (sheet) strip(); } catch (e) {} }, 1000);

  const startDouble = (k, ms) => { const b = I(); b.cK = k; b.cL = A.xpNow(); b.cT = 0; fresh = false; b.cE = Date.now() + ms; };
  const can = { lens: () => 'Used from inside a quiz', mix: () => { const P = A.META.pet; return P.buddy && P.pets[P.buddy] ? '' : 'You need a buddy first. Hatch an egg or seed on the Pets tab.'; }, compass: () => compassOn() ? 'A compass is already set.' : '',
    nest: () => { const P = A.META.pet; return !P.inc ? 'Start hatching an egg or seed on the Pets tab first.' : P.inc.ready ? 'Your egg or seed is ready to hatch.' : nestLeft() > 0 ? `One is already in use, with ${nestLeft().toFixed(1)} km left.` : ''; }, comb: () => combLeft() ? 'One is already running.' : '', sage: () => 'Used from inside a quiz', feather: () => '', buckeye: () => '', fluff: () => A.dailyClaimed() ? 'You already claimed one of today\'s challenges, so they can\'t be rerolled.' : '',
    poppy: () => waiting('poppy') ? 'One is already waiting for your next clue.' : '', gall: () => waiting('gall') ? 'One is already waiting for your next cache.' : '', stash: () => waiting('stash') ? 'One is already waiting for your next cache.' : '',
    monkey: () => monkeyLeft() ? 'One is already running.' : can.mix(),
    stone: () => { const P = A.META.pet; if (!P.inc || P.inc.ready) return !P.inc ? 'Start hatching an egg or seed on the Pets tab first.' : 'Your egg or seed is ready to hatch.'; const s = P.inc.plan[P.inc.st]; return s && s.w ? '' : 'It\'s on a species task right now. Save the seed for the next walk.'; },
    ceanothus: () => { const P = A.META.pet; return !P.inc ? 'Start hatching an egg or seed on the Pets tab first.' : P.inc.ready ? 'Your egg or seed is ready to hatch.' : P.inc.dye ? 'This one already had a vial poured over it.' : ''; }, amber: () => A.META.pet.bag.some(b => b.r < 3) ? '' : 'You need a Common or Uncommon egg or seed in your bay.' };
  const WX = WXI && WXI.init({ get A() { return A; }, I, spend, img, addDay, own, waiting, combLeft, dye, startDouble }); if (WX) Object.assign(can, WX.can);
  function use(k, arg) {
    if (!have(k) || (can[k] && can[k]())) return false; const b = I(), P = A.META.pet;
    if (ITEMS[k].r === 4) WX.use(k);
    if (k === 'mix') { spend(k); const n = P.pets[P.buddy].name; A.hist('🎒', `Shared Trail Mix with ${n}`); A.buddyXP(MIX_XP); P.u = Date.now(); A.toast(img(k, 34), `${n} loved it`, `+${MIX_XP} buddy XP`); }
    if (k === 'compass') { spend(k); A.hist('🧭', 'Set a Leaf Compass'); A.toast(img(k, 34), 'Compass set', 'Your next trail marker will have a cache.'); }
    if (k === 'nest') { spend(k); A.hist('🎒', 'Tucked a Moss Nest around the hatching ' + (P.inc.k === 'a' ? 'egg' : 'seed')); A.toast(img(k, 34), 'Snug and warm', `The next ${NEST_KM} km of hatching count double.`); }
    if (k === 'comb') { startDouble(k, COMB_MS); spend(k); A.hist('🍯', 'Started a Honeycomb: double XP for 10 minutes'); A.toast(img(k, 34), 'Double XP', 'For the next 10 minutes.'); }
    if (k === 'amber') { const e = P.bag.find(x => x.u === arg); if (!e || e.r >= 3) return false; spend(k); const was = A.RAR[e.r]; e.r++; e.id = A.pickSpecies(e.k, e.r); P.u = Date.now(); A.hist('🎒', `A Monarch Chrysalis turned a ${was.toLowerCase()} ${A.kindWord(e.k)} into ${A.aRar(e.r)} one`); A.toast(A.eggSVG(e.k, e.r, 34), `Now ${A.RAR[e.r]}!`, `Your ${A.kindWord(e.k)} went up from ${was}.`); }
    if (k === 'feather' || k === 'fluff' || k === 'buckeye') { spend(k); addDay(k); const m = { feather: ['One more swap', 'On every hunt today.', 'Used a Quail Feather: one more hunt swap today'], fluff: ['One more reroll', 'For today\'s daily challenges, on the Goals tab.', 'Used Milkweed Fluff: one more daily reroll'], buckeye: ['One more ranked quiz', 'Of each kind, for today.', 'Used a Whirlybird Seed: one more ranked quiz of each kind today'] }[k]; A.hist('🎒', m[2]); A.toast(img(k, 34), m[0], m[1]); }
    if (k === 'poppy' || k === 'gall' || k === 'stash') { spend(k); const m = { poppy: ['Leaf Litter ready', `Your next trail clue gives ${POPPY_XP} more XP.`], gall: ['Resin Jar ready', 'Your next trail cache is silver or better.'], stash: ['Lucky Sprout ready', 'Your next trail cache holds 2 more items.'] }[k]; A.hist('🎒', `Used ${ITEMS[k].n}. ${m[1]}`); A.toast(img(k, 34), m[0], m[1]); }
    if (k === 'monkey') { spend(k); b.mE = Date.now() + MONKEY_MS; const n = P.pets[P.buddy].name; A.hist('🎒', `Opened a bag of Golden Pollen: double buddy XP for 20 minutes`); A.toast(img(k, 34), `Double XP for ${n}`, 'For the next 20 minutes.'); }
    if (k === 'stone') { spend(k); const e = P.inc; e.km = e.plan[e.st].w; P.u = Date.now(); A.hist('🎒', `A Century Seed finished a walk for the hatching ${A.kindWord(e.k)}`); A.toast(img(k, 34), 'A hundred years in a moment', 'That walk is finished.'); A.checkInc(); }
    if (k === 'ceanothus') { spend(k); P.inc.dye = 1; P.u = Date.now(); A.hist('🎒', `Poured a Rainbow Vial over the hatching ${A.kindWord(P.inc.k)}`); A.toast(img(k, 34), 'A rare color is coming', `You'll see it when the ${A.kindWord(P.inc.k)} hatches.`); }
    fx('levelup'); A.saveMeta(); paintBtn(); try { if (A.ui.view === 'goals') A.renderGoals(); else if (['hunt', 'pets'].includes(A.ui.view)) A.renderHunt(); } catch (e) {} return true;
  }

  /* ---------- Hand Lens in quizzes: a miss waits before the answer shows */
  function miss(q, v, redraw) { const free = WX && WX.silver(); if (q.lens || q.ty === 'nat' || !free && !have('lens') || v === '') return false; q.lens = free ? { v, on: 1 } : { v }; if (free) A.toast(img('silver', 34), 'Not quite. Try again', 'Your Silver Lining gives you a second try.'); q.pick = null; q.ok = null; redraw(); return true; }
  // Sage Sprig: takes two wrong answers off the screen, always leaving at least two to pick from
  function sageRow(B, q) { const box = $('.qzopts', B); if (!box || q.ty === 'type' || q.ty === 'nat') return; const L = q.lens, all = [...box.querySelectorAll('.qzopt')], at = b => q.opts[+b.dataset.i];
    if (q.sage) { for (const b of all) if (q.sage.includes(at(b))) { b.disabled = true; b.classList.add('ngb-out'); } return; }
    const wrong = q.opts.filter(o => o !== q.ans && !(L && o === L.v)), n = Math.min(2, wrong.length - 1); if (n < 1 || !have('sage')) return;
    const b = document.createElement('button'); b.className = 'ngb-sage'; b.innerHTML = `${img('sage', 34)}<span><b>Use a Sage Sprig</b><small>Clears ${n === 2 ? 'two wrong answers' : 'a wrong answer'}. You have ${have('sage')}.</small></span>`; box.insertAdjacentElement('afterend', b);
    b.onclick = () => { if (!have('sage') || q.sage) return; spend('sage'); q.sage = wrong.map(o => [Math.random(), o]).sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]); A.saveMeta(); fx('levelup'); paintBtn(); A.renderHunt(); }; }
  function wrapQuiz(fn) { return function (B) { fn(B); try { const R = A.QRUN; if (!R || R.done) return; const q = R.qs[R.i], L = q.lens; if (q.pick == null && (!L || L.on)) sageRow(B, q); if (!L) return;
    if (q.pick != null) { const r = $('.qzres', B); if (r && L.on && q.ok) r.textContent = '✓ Got it on the second look!'; return; }
    const o = q.ty === 'type' ? null : [...B.querySelectorAll('.qzopts .qzopt')]; if (o) for (const b of o) { if (q.opts[+b.dataset.i] === L.v) { b.disabled = true; b.classList.add('no', 'ngb-out'); } else if (!L.on) b.disabled = true; }
    if (L.on) return; const box = document.createElement('div'); box.className = 'ngb-ask'; box.innerHTML = `${img('lens', 52)}<span><b>Not quite. Look again?</b><small>Use a Hand Lens for a second try. You have ${have('lens')}.</small></span><div><button class="primary sm" data-y>Use a lens</button><button class="ghost sm" data-n>Show the answer</button></div>`;
    const f = $('#qzF', B); if (f) f.style.display = 'none'; const sk = $('#qzSkip', B); if (sk) sk.style.display = 'none'; ($('.qzopts', B) || f).insertAdjacentElement('beforebegin', box); const y = box.getBoundingClientRect(); if (y.top < 70 || y.bottom > innerHeight - 90) box.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    $('[data-y]', box).onclick = () => { if (!have('lens')) return; spend('lens'); L.on = 1; A.saveMeta(); fx('levelup'); paintBtn(); A.renderHunt(); }; $('[data-n]', box).onclick = () => { q.pick = L.v; q.ok = false; A.renderHunt(); };
  } catch (e) { console.error(e); } }; }

  /* ---------- the bag button and the bag */
  // a little backpack in color, so it stands out from the app's line icons
  const BAG = '<svg viewBox="0 0 32 32" aria-hidden="true" data-noicon><g stroke="#4a2a12" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M12 7V5.6a4 4 0 0 1 8 0V7" fill="none" stroke-width="2.2"/><path d="M6.5 17H4.6A1.6 1.6 0 0 0 3 18.600v6A1.6 1.6 0 0 0 4.600 26.200h2zM25.500 17h1.900a1.600 1.600 0 0 1 1.600 1.600v6a1.600 1.600 0 0 1-1.600 1.600h-2z" fill="#a8602c"/><path d="M6 15.500a10 9.500 0 0 1 20 0V26a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#5f9a4e"/><path d="M6.300 13.500A10 9.500 0 0 1 25.700 13.500c0 3-4.300 4.500-9.700 4.500s-9.700-1.500-9.700-4.500z" fill="#8cc46a"/><path d="M10 21h12v5.500a1.500 1.500 0 0 1-1.500 1.500h-9a1.500 1.500 0 0 1-1.500-1.500z" fill="#d9974c"/><path d="M14.300 16h3.400v4h-3.400z" fill="#ffd75e"/></g></svg>';
  function btn(cls) { const b = document.createElement('button'); b.className = 'ngb-btn ' + cls; b.setAttribute('aria-label', 'Open your bag'); b.innerHTML = BAG + '<span>Bag</span><i hidden></i>'; b.onclick = show; return b; }
  // it sits beside the Map button and hides whenever that one does
  function place() { const m = $('#vMap'), b = $('.ngb-fab'); if (m && b && m.offsetWidth) b.style.setProperty('--mapw', m.offsetWidth + 'px'); }
  function mapBtn() { const v = $('#vMap'); if (v && !$('.ngb-fab')) { v.before(btn('mapfab ngb-fab')); place(); paintBtn(); if (window.ResizeObserver) new ResizeObserver(place).observe(v); }
     const m = $('#mapOv .mapbar'); if (m && !$('.ngb-btn', m)) { m.appendChild(btn('ngb-map')); paintBtn(); } }
  function paintBtn() { if (!A) return; const L = combLeft(), n = I().nw; document.querySelectorAll('.ngb-btn i').forEach(i => { i.hidden = !L && !n; i.className = L ? 'tm' : 'dot'; i.textContent = L ? clock(L) : ''; }); }
  const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  let sheet = null, sel = null, choosing = false, from = null;
  function show() { if (sheet) return; from = document.activeElement; sel = null; choosing = false; I().nw = 0; A.saveMeta(); paintBtn(); sheet = document.createElement('div'); sheet.className = 'ngb-bg'; sheet.innerHTML = '<div class="ngb" role="dialog" aria-modal="true" aria-label="Your bag" tabindex="-1"></div>'; sheet.onclick = e => { if (e.target === sheet) hide(); }; document.body.appendChild(sheet); paint(); $('.ngb', sheet).focus({ preventScroll: true }); fx('open'); }
  function hide() { if (!sheet) return; sheet.remove(); sheet = null; fx('back'); if (from && from.isConnected) from.focus({ preventScroll: true }); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) { if (sel) { sel = null; paint(); } else hide(); } });
  function strip() { const s = sheet && $('.ngb-on', sheet); if (!s) return; const L = []; if (combLeft()) L.push([I().cK || 'comb', 'Double XP', clock(combLeft()) + ' left']); if (nestLeft() > 0) L.push(['nest', 'Hatching ×2', nestLeft().toFixed(1) + ' km left']); if (compassOn()) L.push(['compass', 'Compass set', 'Next marker has a cache']);
    if (monkeyLeft()) L.push(['monkey', 'Buddy XP ×2', clock(monkeyLeft()) + ' left']); if (waiting('gall')) L.push(['gall', 'Resin Jar', 'Next cache is silver or better']); if (waiting('stash')) L.push(['stash', 'Lucky Sprout', 'Next cache has 2 more items']); if (waiting('poppy')) L.push(['poppy', 'Leaf Litter', `Next clue +${POPPY_XP} XP`]);
    const inc = A.META.pet.inc; if (inc && inc.dye) L.push(['ceanothus', 'Rainbow Vial', 'Rare color when it hatches']); if (own('feather')) L.push(['feather', 'Quail Feather', `+${own('feather')} hunt swap${own('feather') > 1 ? 's' : ''} today`]); if (own('fluff')) L.push(['fluff', 'Milkweed Fluff', `+${own('fluff')} daily reroll${own('fluff') > 1 ? 's' : ''}`]); if (own('buckeye')) L.push(['buckeye', 'Whirlybird Seed', `+${own('buckeye')} ranked quiz${own('buckeye') > 1 ? 'zes' : ''} today`]);
    if (WX) L.push(...WX.strip());
    const h = L.map(([k, a, b]) => `<span>${img(k, 30)}<b>${a}<small>${b}</small></b></span>`).join(''); if (s.dataset.h !== h) { s.dataset.h = h; s.innerHTML = h; } s.hidden = !L.length; }
  function paint() {
    const el = $('.ngb', sheet), b = I();
    if (sel) { const t = ITEMS[sel], n = have(sel), no = n ? can[sel]() : 'You don\'t have one right now.', bud = A.META.pet.pets[A.META.pet.buddy];
      const eggs = choosing ? A.META.pet.bag.filter(x => x.r < 3) : [];
      el.innerHTML = `<div class="ngb-h"><button class="ngb-x" data-b aria-label="Back to the bag">‹</button><b>${t.n}</b><button class="ngb-x" data-c aria-label="Close">×</button></div><div class="ngb-one r${t.r}"><div class="ngb-big">${img(sel, 190)}</div><span class="ngb-r">${t.w || RN[t.r]}</span><p class="ngb-n">You have <b>${n}</b></p><p>${t.d}</p>${t.use ? `<p class="cap">${t.use}</p>` : ''}
        ${choosing ? `<div class="ngb-eggs">${eggs.map(x => `<button data-egg="${x.u}">${A.eggSVG(x.k, x.r, 54)}<b>${A.RAR[x.r]} → ${A.RAR[x.r + 1]}</b><small>${A.kindWord(x.k)}</small></button>`).join('')}</div>` : t.btn ? `<button class="primary ngb-use" ${no ? 'disabled' : ''}>${sel === 'mix' && bud ? `Give to ${esc(bud.name)}` : sel === 'mix' ? 'Give to your buddy' : t.r === 4 && WX.btn(sel) ? esc(WX.btn(sel)) : t.btn}</button>${no ? `<p class="cap">${no}</p>` : ''}` : ''}</div>`;
      $('[data-b]', el).onclick = () => { if (choosing) choosing = false; else sel = null; paint(); }; $('[data-c]', el).onclick = hide;
      el.querySelectorAll('[data-egg]').forEach(x => x.onclick = () => { if (use('amber', x.dataset.egg)) done(); }); const u = $('.ngb-use', el); if (u) u.onclick = () => { if (sel === 'amber') { choosing = true; paint(); } else if (use(sel)) done(); };
      return; }
    const kinds = KEYS.filter(k => b.f[k]).length;
    el.innerHTML = `<div class="ngb-h"><b>Bag</b><small>${kinds} of ${KEYS.length} kinds found</small><button class="ngb-x" data-c aria-label="Close">×</button></div><div class="ngb-on" hidden></div>` + [1, 2, 3, 4].map(r => `<h3 class="ngb-row r${r}">${RN[r]}${r === 4 ? ' <small>only from weather drops on the map</small>' : ''}</h3><div class="ngb-g">${KEYS.filter(k => ITEMS[k].r === r).map(k => { const n = have(k), f = b.f[k]; return `<button class="ngb-t r${r}${f ? n ? '' : ' none' : ' unk'}" data-k="${k}"${f ? '' : ' disabled'} aria-label="${f ? `${ITEMS[k].n}, ${n}` : (ITEMS[k].w ? ITEMS[k].w + ' item: ' : '') + 'not found yet'}">${f ? `<i>×${n}</i>` : ''}${img(k, 88)}<b>${f ? ITEMS[k].n : ITEMS[k].w || '???'}</b></button>`; }).join('')}</div>`).join('') + '<p class="cap">Items turn up in trail caches, challenges, hunts and quizzes.</p>';
    $('[data-c]', el).onclick = hide; el.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { sel = x.dataset.k; choosing = false; paint(); fx('pop'); }); strip();
  }
  function done() { choosing = false; const b = sheet && $('.ngb-big', sheet); if (!b || calm()) { sel = null; if (sheet) paint(); return; } b.classList.add('go'); setTimeout(() => { if (!sheet) return; sel = null; paint(); }, 650); }

  /* ---------- opening a cache */
  const scripts = {}; const script = f => scripts[f] || (scripts[f] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + f; s.onload = ok; s.onerror = () => { delete scripts[f]; s.remove(); no(new Error(f)); }; document.head.append(s); }));
  async function lib() { if (!window.THREE) await script('m3d/three.min.js'); if (!window.Species3D) await script('m3d/kit.js'); if (!window.NGBag3D) await script('bag3d.js'); }
  const Q = []; let cur = null;
  function row(g) {
    if (g.ty === 'item') { const t = ITEMS[g.k]; return `<li class="r${t.r}">${img(g.k, 46)}<span><b>${t.n}</b><small>${t.d}</small></span><em>${RN[t.r]}</em></li>`; }
    if (g.ty === 'card') { const s = A.D.sp[g.id]; let p = ''; if (s && s.ph && s.ph.t != null) { const [bg, pos] = A.thumbPos(s.ph.t); p = `<i class="wcpic" style="background-image:${bg};background-position:${pos}"></i>`; } return `<li class="r${g.t}">${p}<span><b>${esc(A.gmName(g.id))}</b><small>New card for your Competition collection</small></span><em>${A.CMP_T[g.t]}</em></li>`; }
    if (g.ty === 'bxp') return `<li><span><b>+${g.n} buddy XP</b><small>Your bay was full, so the egg or seed became XP</small></span></li>`;
    return `<li class="r${g.r}">${A.eggSVG(g.ty === 'egg' ? 'a' : 'p', g.r, 46)}<span><b>${g.ty === 'egg' ? 'Bug egg' : 'Plant seed'}</b><small>It's in your bay on the Pets tab</small></span><em>${A.RAR[g.r]}</em></li>`;
  }
  function open(rec, o) {
    if (cur) { Q.push([rec, o]); return; } o = o || {}; const got = rec.item && rec.item.got || [], E = A.CMP_EL[rec.el], d = document.createElement('div'); d.className = 'ngb-cache t' + rec.tier; cur = d;
    d.innerHTML = `<div class="ngb-cin" role="dialog" aria-modal="true" aria-label="Trail cache"><div class="ngb-ch"><small>${E ? esc(E[0]) + ' habitat' : ''}</small><h3>${esc(o.title || A.WC_T[rec.tier] + ' trail cache')}</h3></div><div class="ngb-st"><canvas aria-hidden="true"></canvas><img class="ngb-still" src="${pic('cache' + rec.tier)}" alt="" hidden></div><p class="ngb-hint" aria-live="polite">Something's under the leaves…</p><button class="ngb-skip">Skip</button>
      <div class="ngb-res" hidden><p class="ngb-xp">+${rec.xp} XP</p><ul>${got.map(row).join('')}</ul><div class="jrow"><button class="ghost" data-bag>Open bag</button><button class="primary" data-ok>${esc(o.button || (A.WALK ? 'Keep walking' : 'Done'))}</button></div></div></div>`;
    document.body.appendChild(d); let scene = null, shown = false; const skip = $('.ngb-skip', d), hint = $('.ngb-hint', d);
    const results = () => { if (shown) return; shown = true; $('.ngb-res', d).hidden = false; hint.hidden = true; skip.hidden = true; d.classList.add('done'); $('[data-ok]', d).focus({ preventScroll: true }); };
    const shut = () => { if (scene) scene.stop(); d.remove(); cur = null; const n = Q.shift(); if (n) setTimeout(() => open(n[0], n[1]), 250); };
    $('[data-ok]', d).onclick = shut; $('[data-bag]', d).onclick = () => { shut(); show(); }; skip.onclick = () => { if (scene) scene.skip(); results(); }; skip.focus({ preventScroll: true });
    const plain = () => { const s = $('.ngb-still', d); $('canvas', d).hidden = true; s.hidden = false; hint.textContent = 'Tap to open it'; s.onclick = () => { fx('win'); results(); }; };
    lib().then(() => { if (!d.isConnected || shown) return; scene = play(d, rec, got, t => { hint.textContent = t; }, results); }).catch(e => { console.warn('cache', e); if (d.isConnected && !shown) plain(); });
  }
  const HUE = ['#fff6cf', '#a6e08a', '#8dbcff', '#ffd75e', '#c99bff'];
  const rar = g => g.ty === 'item' ? ITEMS[g.k].r : g.ty === 'card' ? g.t : g.r || 1;
  // the parts that aren't 3D models (cards, eggs) fly out as pictures
  async function face(g) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), load = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
    if (g.ty === 'card') { x.fillStyle = '#33211c'; x.beginPath(); x.roundRect(42, 8, 172, 240, 22); x.fill(); x.fillStyle = HUE[g.t]; x.beginPath(); x.roundRect(48, 14, 160, 228, 18); x.fill(); const s = A.D.sp[g.id], t = s && s.ph && s.ph.t; x.save(); x.beginPath(); x.roundRect(60, 28, 136, 150, 12); x.clip(); x.fillStyle = '#7fae7a'; x.fillRect(60, 28, 136, 150); if (t != null) { const i = await load(`${DIR}img/t${Math.floor(t / 100)}.jpg`); if (i) { const j = t % 100, w = i.width / 10, h = i.height / 10; x.drawImage(i, (j % 10) * w, Math.floor(j / 10) * h, w, h, 53, 28, 150, 150); } } x.restore();
      x.fillStyle = '#33211c'; x.font = '800 20px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(A.gmName(g.id).slice(0, 15), 128, 208, 140); }
    else if (g.ty === 'bxp') { x.fillStyle = '#33211c'; x.beginPath(); x.arc(128, 128, 92, 0, 7); x.fill(); x.fillStyle = '#ffd75e'; x.beginPath(); x.arc(128, 128, 85, 0, 7); x.fill(); x.fillStyle = '#5b3b10'; x.font = '900 60px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('+' + g.n, 128, 150); }
    else { const E = window.NGEgg, uk = () => E && E.url(g.ty === 'egg' ? 'a' : 'p', g.r, 0); if (E && !uk()) { E.want(); for (let i = 0; i < 20 && !uk(); i++) await new Promise(r => setTimeout(r, 150)); } const u = uk(); const i = u && await load(u); if (i) x.drawImage(i, 8, 8, 240, 240); else { x.fillStyle = HUE[g.r]; x.strokeStyle = '#33211c'; x.lineWidth = 8; x.beginPath(); x.ellipse(128, 132, 76, 98, 0, 0, 7); x.fill(); x.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.setScalar(2.1); s.renderOrder = 6; return s;
  }
  function play(d, rec, got, say, finish) {
    const B3 = NGBag3D, box = $('.ngb-st', d), cv = $('canvas', d), S = B3.stage(cv), { gl, sc, cam } = S, W = box.clientWidth, H = box.clientHeight, soft = calm();
    gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(W, H, false); cam.aspect = W / H; cam.fov = 30; const far = Math.max(10.4, 9.6 * 1.02 / Math.min(1, W / H)); cam.position.set(far * .09, far * .34, far * .95); cam.lookAt(0, 1.36, 0); cam.updateProjectionMatrix();
    const C = B3.cache(rec.tier, rec.el), root = C.group; sc.add(root);
    // light spilling out, sparks, and the things inside
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const x = gc.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64), h = ['', '255,226,150', '214,234,255', '255,214,90'][rec.tier]; g.addColorStop(0, `rgba(${h},.95)`); g.addColorStop(.4, `rgba(${h},.45)`); g.addColorStop(1, `rgba(${h},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    const gt = new THREE.CanvasTexture(gc), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, transparent: true, opacity: 0, depthTest: false })); glow.position.set(0, 1.3, .2); glow.renderOrder = 4; sc.add(glow);
    const inner = new THREE.PointLight(['', '#ffd98a', '#d6eaff', '#ffcf4a'][rec.tier], 0, 6); inner.position.set(0, .7, 0); C.chest.add(inner);
    const N = 70, ps = new Float32Array(N * 3), pc = new Float32Array(N * 3), pv = [], pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(ps, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3)); for (let i = 0; i < N; i++) { pv.push({ life: 0 }); ps[i * 3 + 1] = -99; }
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .5, map: gt, vertexColors: true, transparent: true, depthWrite: false, depthTest: false })); pts.frustumCulled = false; pts.renderOrder = 5; sc.add(pts); let pi = 0;
    const burst = (x, y, z, n, col, sp) => { const c = new THREE.Color(col); for (let i = 0; i < n; i++) { const p = pv[pi], k = pi * 3; pi = (pi + 1) % N; const a = Math.random() * 6.28, u = Math.random(); Object.assign(p, { life: .7 + Math.random() * .6, vx: Math.cos(a) * sp * u, vy: sp * (.6 + Math.random()), vz: Math.sin(a) * sp * u * .6 }); ps.set([x, y, z], k); pc.set([c.r, c.g, c.b], k); } };
    const things = got.map((g, i) => { const h = new THREE.Group(); h.visible = false; sc.add(h); const t = { g, h, i }; if (g.ty === 'item') { h.add(B3.item(g.k)); h.traverse(m => { m.castShadow = false; }); } else face(g).then(s => h.add(s)); return t; });
    const slots = things.length, gap = Math.min(1.5, 4.3 / slots), size = slots > 4 ? .36 : slots > 3 ? .42 : .5;
    const leaves = C.leaves.map((o, i) => ({ o, p: o.position.clone(), r: o.rotation.clone(), ph: i * 1.7, v: null })); let phase = 'leaves', t0 = performance.now(), tp = t0, taps = 0, need = soft ? 1 : 3, rattle = 0, lidK = 0, stop = false, last = t0, touch = t0, latchV = null, ended = false, prev = null, swish = 0;
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v3 = new THREE.Vector3(); const secs = () => (performance.now() - tp) / 1000;
    const go = p => { phase = p; tp = performance.now(); };
    const blow = (l, dx, dy) => { if (l.v) return; l.v = { x: (dx || 0) * 3 + l.p.x * 1.4 + (Math.random() - .5) * 2, y: 2.2 + Math.random() * 2 - (dy || 0) * 2, z: 2 + Math.random() * 2, s: (Math.random() - .5) * 9, t: 0 }; const n = performance.now(); if (n - swish > 90) { swish = n; fx('flip'); } };
    const cleared = () => leaves.filter(l => l.v).length;
    function brush(e, tap) { if (stop) return; touch = performance.now(); const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = 1 - (e.clientY - b.top) / b.height * 2, dx = prev ? x - prev[0] : 0, dy = prev ? prev[1] - y : 0; prev = [x, y];
      if (phase === 'leaves' && secs() > .35) { const near = leaves.filter(l => !l.v).map(l => { v3.copy(l.o.position).project(cam); return [Math.hypot((v3.x - x) * W / H, v3.y - y), l]; }).sort((a, b) => a[0] - b[0]); const hit = tap ? near.slice(0, 4) : near.filter(n => n[0] < .2); hit.forEach(n => blow(n[1], Math.max(-1, Math.min(1, dx * 14)), Math.max(-1, Math.min(1, dy * 14)))); if (cleared() >= leaves.length * .7) { leaves.forEach(l => blow(l)); go('latch'); fx('find'); say(need > 1 ? 'Tap the acorn to loosen it' : 'Tap to open it'); } }
      else if (phase === 'latch' && tap && secs() > .3) { taps++; rattle = 1; fx(taps < need ? 'slam' : 'slamH'); try { navigator.vibrate && navigator.vibrate(25); } catch (er) {} if (taps >= need) { latchV = { x: 1.6, y: 4.6, z: 3 }; say(''); go('open'); setTimeout(() => { if (!stop) fx('levelup'); }, 420); } else say(taps === 1 ? 'It moved. Again!' : 'One more!'); } }
    cv.onpointerdown = e => { prev = null; try { cv.setPointerCapture(e.pointerId); } catch (er) {} brush(e, true); }; cv.onpointermove = e => { if (e.pointerType === 'mouse' && !e.buttons) return; brush(e, false); };
    if (soft) { leaves.forEach(l => { l.o.visible = false; l.v = { t: 9 }; }); go('latch'); say('Tap to open it'); } else say('Brush the leaves away');
    const back = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }, cl = x => Math.max(0, Math.min(1, x));
    function frame() {
      if (stop) return; const now = performance.now();
      if (now - touch > 20000 && !(phase === 'open' && !ended)) { setTimeout(() => requestAnimationFrame(frame), 700); last = now; if (now - touch > 60000) return; } else requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000), t = (now - t0) / 1000, e = secs(); last = now;
      const inn = soft ? 1 : cl(t / .55); root.scale.setScalar(.7 + .3 * back(inn)); root.rotation.y = -.12 + .04 * Math.sin(t * .8) * (soft ? 0 : 1);
      for (const l of leaves) { if (!l.v) { l.o.rotation.z = l.r.z + Math.sin(t * 2.2 + l.ph) * .05; continue; } if (l.v.t > 1.6) { l.o.visible = false; continue; } const q = l.v; q.t += dt; q.y -= 3.6 * dt; l.o.position.x += q.x * dt; l.o.position.y += q.y * dt; l.o.position.z += q.z * dt; l.o.rotation.x += q.s * dt; l.o.rotation.z += q.s * .7 * dt; l.o.scale.setScalar(Math.max(.01, cl((1.6 - q.t) / .5))); }
      rattle *= Math.pow(.002, dt); const sh = soft ? 0 : rattle; C.chest.rotation.z = Math.sin(now * .05) * .05 * sh; C.chest.position.y = Math.abs(Math.sin(now * .03)) * .1 * sh;
      if (phase === 'latch') { C.latch.rotation.z = -taps * .32 + Math.sin(now * .06) * .25 * sh + (soft ? 0 : Math.sin(t * 5) * .03); lidK += (taps * .025 - lidK) * .3; C.open(lidK); inner.intensity = taps * 3; glow.material.opacity = taps * .12; glow.scale.setScalar(2.4); }
      if (latchV) { latchV.y -= 11 * dt; const o = C.latch; o.position.x += latchV.x * dt; o.position.y += latchV.y * dt; o.position.z += latchV.z * dt; o.rotation.z -= 9 * dt; o.rotation.x += 6 * dt; if (o.position.y < -3) { o.visible = false; latchV = null; } }
      if (phase === 'open') {
        const sq = cl(e / .35), up = cl((e - .35) / .55); C.chest.scale.set(1 + .06 * Math.sin(sq * 3.14), 1 - .1 * Math.sin(sq * 3.14), 1 + .06 * Math.sin(sq * 3.14)); lidK = Math.max(lidK, up > 0 ? back(up) : 0); if (up >= 1) lidK = 1; C.open(lidK);
        if (up > 0) { inner.intensity = 14; glow.material.opacity = .85 * cl(up * 2) * (1 - .45 * cl((e - 1.4) / 1.5)); glow.scale.setScalar(2.4 + 2.6 * up); } if (up > 0 && !C.b0) { C.b0 = 1; burst(0, 1.2, .2, 26, HUE[rec.tier === 1 ? 0 : rec.tier === 2 ? 2 : 3], 2.6); }
        things.forEach(o => { const s = .85 + o.i * .62, k = cl((e - s) / .7); if (k <= 0) return; if (!o.h.visible) { o.h.visible = true; const r = rar(o.g); fx(r >= 3 ? 'win' : r === 2 ? 'find' : 'done'); } const x1 = (o.i - (slots - 1) / 2) * gap, b = back(k), y1 = 3.3; o.h.position.set(x1 * k, .8 + (y1 - .8) * b + (k >= 1 && !soft ? Math.sin(t * 1.8 + o.i) * .05 : 0), .2 + 1.1 * k); o.h.scale.setScalar(Math.max(.01, size * b)); o.h.rotation.y = (1 - k) * (soft ? 0 : 5); if (k > .55 && !o.b) { o.b = 1; burst(x1, y1, 1.2, rar(o.g) >= 3 ? 16 : 9, HUE[rar(o.g)], 1.5); } });
        if (!ended && e > .85 + Math.max(0, slots - 1) * .62 + 1.25) { ended = true; touch = now; finish(); } }
      for (let i = 0; i < N; i++) { const p = pv[i]; if (p.life <= 0) continue; p.life -= dt; const k = i * 3; if (p.life <= 0) { ps[k + 1] = -99; continue; } p.vy -= 3 * dt; ps[k] += p.vx * dt; ps[k + 1] += p.vy * dt; ps[k + 2] += p.vz * dt; } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
      gl.render(sc, cam);
    }
    requestAnimationFrame(frame);
    return { skip() { leaves.forEach(l => { l.v = { t: 9 }; l.o.visible = false; }); C.latch.visible = false; touch = performance.now(); phase = 'open'; ended = true; tp = performance.now() - 6000; things.forEach(o => { o.h.visible = true; o.b = 1; }); fx('win'); },
      stop() { stop = true; sc.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); gl.dispose(); try { gl.forceContextLoss(); } catch (e) {} }, get phase() { return phase; } };
  }

  /* ---------- look */
  const css = `.ngb-btn{position:relative;display:flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.6);border-radius:999px;color:#3b2408;font:700 15px/1 inherit;font-family:inherit;background:linear-gradient(180deg,#ffe28c,#f5b335);cursor:pointer}.ngb-btn svg{width:26px!important;height:26px!important;flex:none}.ngb-btn:active{transform:scale(.96)}.ngb-btn.ngb-fab{position:fixed;right:calc(24px + var(--mapw,88px));padding:5px 14px 5px 9px;min-height:41px;background:linear-gradient(180deg,#ffe28c,#f5b335);border:1px solid rgba(255,255,255,.6);color:#3b2408;font-weight:700;animation:none;box-shadow:0 5px 16px rgba(190,120,10,.38),inset 0 1px 0 rgba(255,255,255,.7)}body:has(#huntView:not([hidden]) .cmpboard) .ngb-fab{display:none}.ngb-btn.ngb-fab{min-height:43px;box-sizing:border-box}@media(max-width:900px){:root.aero-tabs body:not(.mapon) .toasts{bottom:calc(var(--tabh) + 74px + env(safe-area-inset-bottom))}}.ngb-btn.ngb-map{padding:3px 12px 3px 8px;min-height:36px;flex:none;box-shadow:0 2px 8px rgba(190,120,10,.3)}.ngb-btn i{position:absolute;font:700 10px/1 system-ui,sans-serif;font-style:normal}.ngb-btn i[hidden]{display:none!important}.ngb-btn i.dot{top:-3px;right:1px;width:12px;height:12px;border-radius:50%;background:#e0503a;border:2px solid var(--surface,#fff)}.ngb-btn i.tm{bottom:-7px;left:50%;transform:translateX(-50%);background:#4a2a12;color:#ffe9a8;border-radius:9px;padding:3px 6px;font-variant-numeric:tabular-nums}.ngb-map{margin-left:auto}
.ngb-bg{position:fixed;inset:0;z-index:9650;background:rgba(10,30,20,.5);backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;animation:wrIn .2s ease}
.ngb{background:linear-gradient(180deg,#eaf6df,#fbfaf0 60%);color:#22352a;width:min(460px,100%);max-height:92dvh;overflow:auto;border-radius:26px 26px 0 0;padding:14px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px rgba(0,0,0,.25);outline:0;animation:wrUp .32s cubic-bezier(.2,.9,.3,1.15)}
@media(min-width:600px){.ngb-bg{align-items:center}.ngb{border-radius:26px}}
.ngb .cap{color:#5b6f61;text-align:center;margin:12px 0 0}.ngb-h{display:flex;align-items:center;gap:10px;min-height:40px}.ngb-h>b{font-size:22px}.ngb-h>small{color:#5b6f61;flex:1}.ngb-h>b:nth-child(2){flex:1;text-align:center}
.ngb-x{width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.85);box-shadow:0 1px 4px rgba(30,60,40,.2);font-size:24px;line-height:1;color:#22352a;flex:none}
.ngb-row{margin:12px 2px 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--rc)}
.ngb .r1,.ngb-res .r1{--rc:#3d7f34;--rb:#6fb35e;--ra:#dff2d2}.ngb .r2,.ngb-res .r2{--rc:#2f65b0;--rb:#5b93dd;--ra:#dbeafb}.ngb .r4{--rc:#5b3fb0;--rb:#9a86e6;--ra:#e8e6ff}.ngb-row small{letter-spacing:0;text-transform:none;font-weight:500;color:#5b6f61;font-size:12.5px;margin-left:4px}.ngb .r3,.ngb-res .r3{--rc:#8f6206;--rb:#e3a92c;--ra:#fff0c4}.ngb-res .r4{--rc:#6c35b4;--rb:#9a63e0;--ra:#eedfff}
.ngb-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.ngb-t{position:relative;border:2px solid var(--rb);background:radial-gradient(circle at 50% 38%,#fff 0,var(--ra) 75%);border-radius:18px;padding:9px 4px 8px;display:flex;flex-direction:column;align-items:center;gap:3px;color:#22352a;font:inherit}.ngb-t img{width:min(88px,86%);height:auto}
.ngb-t b{font-size:13.5px;line-height:1.2;text-align:center;min-height:2.4em;display:grid;place-items:center}.ngb-sage{display:flex;align-items:center;gap:10px;width:100%;margin-top:9px;padding:7px 12px;text-align:left;border:1.5px dashed #8a78dc;background:#f3f0fd;color:#2b2550;border-radius:14px;font:inherit;font-size:14px}.ngb-sage small{display:block;color:#5d5686;font-size:12px}.ngb-t i{position:absolute;top:7px;right:7px;background:var(--rc);color:#fff;font:800 13px/1 system-ui,sans-serif;border-radius:10px;padding:4px 7px}.ngb-t.none img{opacity:.45}.ngb-t.none i{background:#6f7d74}.ngb-t.unk{border-style:dashed;border-color:#a9b8ac;background:rgba(255,255,255,.4)}.ngb-t.unk img{filter:brightness(0);opacity:.16}.ngb-t.unk b{color:#5b6f61}.ngb-t:not(:disabled):active{transform:scale(.97)}
.ngb-on{display:flex;gap:8px;overflow-x:auto;margin:8px 0 2px}.ngb-on[hidden]{display:none}.ngb-on span{display:flex;gap:6px;align-items:center;background:#fff;border:1.5px solid #e3c069;border-radius:14px;padding:5px 11px 5px 6px;flex:none;font-size:13px}.ngb-on small{display:block;font-weight:500;color:#5b6f61;font-variant-numeric:tabular-nums}
.ngb-one{text-align:center;padding:4px 4px 0}.ngb-one p{margin:8px 0;font-size:16px}.ngb-one .cap{font-size:13.5px;margin:8px auto 0;max-width:330px}.ngb-big{margin:4px auto;width:220px;height:216px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle,#fff 0,var(--ra) 60%,transparent 72%)}.ngb-r{display:inline-block;background:var(--ra);border:1.5px solid var(--rb);color:var(--rc);font-weight:700;font-size:12.5px;border-radius:10px;padding:3px 10px}.ngb-n{color:#5b6f61}.ngb-use{width:100%;margin-top:6px;min-height:46px}.ngb-use:disabled{opacity:.4;filter:grayscale(.7);box-shadow:none}
.ngb-big.go img{animation:ngbgo .65s cubic-bezier(.3,1.4,.5,1) forwards}@keyframes ngbgo{30%{transform:scale(1.18) rotate(-6deg)}100%{transform:scale(.1) translateY(-260px) rotate(20deg);opacity:0}}
.ngb-eggs{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-top:10px}.ngb-eggs button{display:flex;flex-direction:column;align-items:center;gap:3px;border:1.5px solid #cfdccb;background:#fff;border-radius:16px;padding:10px 6px;color:#22352a;font:inherit}.ngb-eggs b{font-size:13px}.ngb-eggs small{color:#5b6f61}
.ngb-ask{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;background:#fff8df;color:#3b2f10;border:2px solid #e3c069;border-radius:18px;padding:10px 12px;margin:10px 0}.ngb-ask small{display:block;opacity:.8}.ngb-ask>div{grid-column:1/-1;display:flex;gap:8px}.ngb-ask>div button{flex:1;min-height:42px}.ngb-ask .ghost{color:#3b2f10;border-color:#cbb36a;background:#fff}.qzopt.ngb-out{opacity:.5;text-decoration:line-through}
.toast .ti img{display:block}
.ngb-cache{position:fixed;inset:0;z-index:9700;background:radial-gradient(circle at 50% 42%,rgba(74,120,72,.97) 0,rgba(16,38,28,.99) 75%);display:flex;align-items:center;justify-content:center;color:#fffdf2;animation:wrIn .3s ease;overscroll-behavior:none}.ngb-cache.t2{background:radial-gradient(circle at 50% 42%,rgba(82,118,140,.97) 0,rgba(16,34,44,.99) 75%)}.ngb-cache.t3{background:radial-gradient(circle at 50% 42%,rgba(150,112,40,.97) 0,rgba(42,28,14,.99) 75%)}
.ngb-cin{position:relative;width:min(460px,100%);height:100%;max-height:860px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top) + 12px) 12px calc(env(safe-area-inset-bottom) + 14px)}
.ngb-ch{text-align:center}.ngb-ch h3{margin:2px 0 0;font-size:25px;color:#fffdf2}.ngb-ch small{opacity:.85}.ngb-st{position:relative;width:100%;height:min(56dvh,470px);flex:0 0 auto;min-height:230px}@media(max-height:760px){.ngb-cache.done .ngb-st{height:min(40dvh,300px)}}.ngb-st canvas{width:100%;height:100%;display:block;touch-action:none;cursor:pointer}.ngb-st canvas[hidden],.ngb-still[hidden]{display:none}.ngb-still{position:absolute;inset:0;margin:auto;width:240px;cursor:pointer}
.ngb-hint{font-size:18px;font-weight:700;min-height:28px;margin:4px 0;text-align:center}.ngb-hint[hidden],.ngb-skip[hidden]{display:none}.ngb-skip{border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fffdf2;border-radius:16px;min-height:40px;padding:0 22px;font:600 15px system-ui,sans-serif}
.ngb-res{width:100%;background:#fbfaf0;color:#22352a;border-radius:22px;padding:12px 14px 14px;animation:wrUp .35s cubic-bezier(.2,.9,.3,1.2);display:flex;flex-direction:column;flex:0 1 auto;min-height:190px}.ngb-res[hidden]{display:none}.ngb-res .jrow{flex:none}.ngb-xp{margin:0 0 6px;text-align:center;font-weight:800;font-size:18px;color:#3d7f34}.ngb-res ul{list-style:none;margin:0;padding:0;display:grid;gap:7px;overflow:auto;min-height:0}.ngb-res li{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,var(--ra,#eef3ea),#fff);border:1.5px solid var(--rb,#cfdccb);border-radius:15px;padding:6px 10px}.ngb-res li span{flex:1;min-width:0}.ngb-res li b,.ngb-res li small{display:block}.ngb-res li small{color:#4c5f52;font-size:13px;line-height:1.3}.ngb-res li em{font:700 12px system-ui,sans-serif;color:var(--rc)}.ngb-res li>img,.ngb-res li>.egg2,.ngb-res li>i{flex:none}.ngb-res .jrow{display:flex;gap:8px;margin-top:10px}.ngb-res .jrow button{flex:1;min-height:46px}.ngb-res .ghost{color:#22352a;background:#fff;border-color:#b9c9b6}`;

  window.NGBag = { ITEMS, have, give, roll, loot, grant, name: g => gotName(g), open, show, use, itemTxt, miss, pic, plus, dye, undye,
    init(app) {
      A = app; const st = document.createElement('style'); st.textContent = css; document.head.append(st);
      mapBtn(); addEventListener('resize', place); new MutationObserver(mapBtn).observe(document.body, { childList: true }); paintBtn();
      return { cacheRoll, wrapDrop, wrapInc, wrapCheck, wrapQuiz, wrapBuddy, wrapSpot };
    } };
})();
