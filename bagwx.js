/* Weather items (Dec 30 2026): one for each kind of weather, found only at the weather drops on the map (map/wxdrops.js). Loads before bag.js, which takes
   these in as rarity 4 ("Weather"), so caches, rewards and rolls never hand them out. Pictures: bag/<key>.webp.
   Saved in META.items next to the other items: s.<key> = used, fogS = markers a Fog Lantern has lit, sp.fulgurite = strikes that landed,
   cK = which item started the double XP that's running. */
(function () {
  const ITEMS = {
    sunbeam: { n: 'Sunbeam Jar', w: 'Sunny', d: 'Double XP from everything for 30 minutes.', btn: 'Open the jar', use: 'A whole sunny half hour, saved for later. It lasts three times as long as a Honeycomb.' },
    ember: { n: 'Summer Ember', w: 'Heat wave', d: 'Finishes everything your hatching egg or seed still needs, walks and tasks alike.', btn: 'Warm it up', use: 'Insects grow faster in the heat, and this one skips straight to the end.' },
    silver: { n: 'Silver Lining', w: 'Cloudy', d: 'Every question you miss today gets a free second try.', btn: 'Use it today', use: 'Works in ID quizzes and Study quizzes, without using up a Hand Lens.' },
    lantern: { n: 'Fog Lantern', w: 'Foggy', d: 'Your next 3 trail markers are all sure to have a cache, silver or better.', btn: 'Light it', use: 'It shows you what the fog was hiding.' },
    windpollen: { n: 'Windblown Pollen', w: 'Windy', d: 'Blows a Rare plant seed into your bay, with a 1 in 5 chance of an Exotic one.', btn: 'Let it blow', use: 'You need a free spot in your bay.' },
    firstrain: { n: 'First Rain', w: 'Rainy', d: 'Your buddy grows a whole level.', btn: 'Water', use: 'Everything here grows after the first good rain.' },
    fulgurite: { n: 'Fulgurite', w: 'Thunderstorm', d: 'Your next trail marker is sure to have a golden cache, with 2 more items inside.', btn: 'Call the lightning', use: 'Real fulgurite is glass, made when lightning melts sand.' },
    dust: { n: 'Midnight Dust', w: 'Clear night', d: 'Gives your buddy a rare color right away. If it already has one, it changes to a different one.', btn: 'Sprinkle it on', use: 'Made of moonlight and moth wing scales.' },
    frostfern: { n: 'Frost Fern', w: 'Frosty', d: 'Slows today down: 2 more swaps on every hunt, 2 more daily rerolls, and 2 more ranked quizzes of each kind.', btn: 'Use it today', use: 'Rerolls work until you claim a daily challenge.' } };
  for (const k in ITEMS) ITEMS[k].r = 4;
  const FOG = 3, SUN_MS = 30 * 60000, FROST = { feather: 2, fluff: 2, buckeye: 2 };
  window.NGBagWx = { ITEMS, init(h) {
    const { I, spend, img, addDay, own } = h, A = () => h.A, fogLeft = () => Math.max(0, (I().s.lantern || 0) * FOG - (I().fogS || 0)), bolt = () => h.waiting('fulgurite');
    const buddy = () => { const P = A().META.pet; return P.buddy && P.pets[P.buddy]; }, need = () => buddy() ? '' : 'You need a buddy first. Hatch an egg or seed on the Pets tab.';
    const inc = () => { const P = A().META.pet; return !P.inc ? 'Start hatching an egg or seed on the Pets tab first.' : P.inc.ready ? 'Your egg or seed is ready to hatch.' : ''; };
    const word = k => A().kindWord(k), hist = (a, b) => A().hist(a, b), toast = (k, a, b) => A().toast(img(k, 34), a, b);
    // one whole level: keeps how far along it was. Bonuses that multiply buddy XP are measured first, so the jump comes out the same with or without them
    function grow(p) { const LV = A().LV, x0 = p.xp || 0, l = A().lvlOf(p), cur = LV[l - 1], nxt = LV[l], top = l + 1 < LV.length ? LV[l + 1] : nxt + 1; const to = l + 1 >= LV.length ? nxt : Math.min(top - 1, nxt + (x0 - cur) / (nxt - cur) * (top - nxt)); A().buddyXP(1, true); const m = (p.xp || 0) - x0; if (!(m > 0)) return false; if (to > p.xp) A().buddyXP((to - p.xp) / m + 1e-6); return true; }
    const CAN = { sunbeam: () => h.combLeft() ? 'Double XP is already running.' : '', ember: inc, silver: () => own('silver') ? 'One is already working today.' : '', lantern: () => fogLeft() ? `One is already lit, with ${fogLeft()} marker${fogLeft() > 1 ? 's' : ''} left.` : '',
      windpollen: () => A().META.pet.bag.length >= A().BAGMAX ? 'Your bay is full. Hatch or discard an egg or seed first.' : '', firstrain: () => need() || (A().lvlOf(buddy()) >= A().LV.length ? `${buddy().name} is already at the top level. Pick another buddy.` : ''),
      fulgurite: () => bolt() ? 'One is already waiting for your next marker.' : '', dust: need, frostfern: () => own('frostfern') ? 'One is already working today.' : '' };
    const USE = {
      sunbeam() { h.startDouble('sunbeam', SUN_MS); hist('☀️', 'Opened a Sunbeam Jar: double XP for 30 minutes'); toast('sunbeam', 'Double XP', 'For the next 30 minutes.'); },
      ember() { const P = A().META.pet, e = P.inc; e.st = e.plan.length; e.km = 0; P.u = Date.now(); hist('🔥', `A Summer Ember finished everything for the hatching ${word(e.k)}`); toast('ember', 'Warm all the way through', `Your ${word(e.k)} is ready to hatch.`); A().checkInc(); },
      silver() { addDay('silver'); hist('☁️', 'Used a Silver Lining: a free second try on every missed question today'); toast('silver', 'Every miss gets a second try', 'In all your quizzes, until the day ends.'); },
      lantern() { hist('🎒', 'Lit a Fog Lantern: the next 3 trail markers have caches'); toast('lantern', 'Lantern lit', 'Your next 3 trail markers all have a cache.'); },
      windpollen() { const P = A().META.pet, r = Math.random() < .2 ? 4 : 3; A().wDropK('Windblown Pollen', r, 'p'); P.u = Date.now(); A().toast(A().eggSVG('p', r, 34), `${A().RAR[r]} seed!`, 'The wind dropped it in your bay.'); },
      firstrain() { const p = buddy(); grow(p); A().META.pet.u = Date.now(); hist('🌧️', `First Rain helped ${p.name} grow to level ${A().lvlOf(p)}`); },
      fulgurite() { hist('⚡', 'Used a Fulgurite: the next trail marker has a golden cache'); toast('fulgurite', 'The air is buzzing', 'Your next trail marker has a golden cache.'); },
      dust() { const p = buddy(), M = Object.assign({}, A().MUTS); delete M[p.mut]; p.mut = h.dye(M); A().META.pet.u = Date.now(); hist('✨', `Midnight Dust turned ${p.name} ${A().MUTS[p.mut].n.toLowerCase()}`); toast('dust', `${p.name} is ${A().MUTS[p.mut].n.toLowerCase()} now`, 'See it on the Pets tab.'); },
      frostfern() { addDay('frostfern'); hist('❄️', 'Used a Frost Fern: more swaps, rerolls and ranked quizzes today'); toast('frostfern', 'The day slows down', '2 more swaps, rerolls and ranked quizzes.'); } };
    return { can: CAN, use(k) { spend(k); USE[k](); }, FROST, fogLeft, bolt, fogUse() { const b = I(); b.fogS = (b.fogS || 0) + 1; }, silver: () => !!own('silver'),
      strip() { const L = []; if (fogLeft()) L.push(['lantern', 'Fog Lantern', `${fogLeft()} marker${fogLeft() > 1 ? 's' : ''} left`]); if (bolt()) L.push(['fulgurite', 'Fulgurite', 'Next marker: golden cache']); if (own('silver')) L.push(['silver', 'Silver Lining', 'Free second tries today']); if (own('frostfern')) L.push(['frostfern', 'Frost Fern', '2 more of each today']); return L; },
      btn: k => { const b = buddy(); return k === 'firstrain' && b ? `Water ${b.name}` : k === 'dust' && b ? `Sprinkle it on ${b.name}` : ''; } };
  } };
})();
