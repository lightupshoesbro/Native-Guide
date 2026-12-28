/* Plays a capture's sound in step with its animation. The clips are made by species-3d/tools/sound/make.py: second 0 of a clip is
   the moment the creature starts out of its card. The same file runs in the 3D viewer and in the game.
   CardSound.src(id) gives a clip's data, CardSound.out() the audio context, where to connect, and how loud. */
(function () {
  const ids = new Set([49348, 48548, 48662, 557774, 123713, 48225, 58331, 54573, 244216, 154298, 124420, 1594041, 121716, 317913, 121823, 121612]), clips = new Map(), loading = new Map();
  let now = null; // the clip that is playing: { id, node, gain, t0, ctx }
  const S = window.CardSound = {
    ids, has: id => ids.has(Number(id)), src: null, out: () => null, onplay: null,
    // gets a clip ready; never throws
    load(id) {
      id = Number(id); if (!ids.has(id) || clips.has(id)) return Promise.resolve(); if (loading.has(id)) return loading.get(id);
      const o = S.out(); if (!o || !S.src) return Promise.resolve();
      const p = Promise.resolve(S.src(id)).then(b => new Promise((ok, no) => { const r = o.ctx.decodeAudioData(b, ok, no); if (r && r.catch) r.catch(no); })).then(b => { clips.set(id, b); }, e => console.warn('Capture sound did not load', e)).then(() => loading.delete(id));
      loading.set(id, p); return p;
    },
    // call on every frame with the seconds since the creature started out of its card: starts the clip, and puts it right if the picture falls behind
    at(id, e) {
      id = Number(id); if (!ids.has(id)) return; const b = clips.get(id), o = S.out(); if (!b) { S.load(id); return; }
      if (!o || !(o.vol > 0) || o.ctx.state !== 'running') return stop(0.05);
      if (now && now.id === id && Math.abs(o.ctx.currentTime - now.t0 - e) < 0.25) return; const again = now && now.id === id; stop(0.04, again); if (e >= b.duration - 0.1) return;
      const node = o.ctx.createBufferSource(), gain = o.ctx.createGain(), t = o.ctx.currentTime; node.buffer = b; gain.gain.setValueAtTime(e > 0.05 ? 0 : o.vol, t); gain.gain.linearRampToValueAtTime(o.vol, t + 0.04);
      node.connect(gain); gain.connect(o.to); node.start(t, Math.max(0, e)); const me = now = { id, node, gain, t0: t - e, ctx: o.ctx }; if (S.onplay && !again) S.onplay(true);
      node.onended = () => { if (now === me) { now = null; if (S.onplay) S.onplay(false); } };
    },
    stop, get playing() { return now && now.id; }, get time() { return now ? now.ctx.currentTime - now.t0 : -1; },
  };
  function stop(fade = 0.12, again = false) {
    if (!now) return; const { node, gain, ctx } = now, t = ctx.currentTime; now = null; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(0, t + fade);
    try { node.stop(t + fade + 0.02); } catch (e) { /* already over */ } if (S.onplay && !again) S.onplay(false);
  }
})();
