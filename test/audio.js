// STYLE: the sound of it. Recorded instruments and recorded bodies (sound/score.py, sound/effects.py), packed in music.js.
// One waltz never stops. Each life has a layer for thinking and a layer for moving; both always run, in step, so the tune opens up when she moves and settles when she waits.
const Sound = (() => {
  let ac, bus, music, fxb, on = true, place = 0, moving = false, story = true, ready = false, buf = {}, gain = {}, lp, air = null, fxBuf = null, duckT = 0, last = {};
  const now = () => ac.currentTime, set = (p, v, k) => p.setTargetAtTime(v, now(), k);
  const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u.buffer };
  const decode = s => new Promise((ok, no) => { const p = ac.decodeAudioData(bytes(s), ok, no); if (p && p.catch) p.catch(no) });
  // how loud each layer is: [stage at rest, stage moving, town at rest, town moving]
  function levels() {
    const m = moving ? 1 : 0, t = story ? .80 : 1, cold = place === 2 ? .9 : 1; return place === 0 ? [(1.7 - 1.0 * m) * t, 1.1 * m, 0, 0] : [0, 0, (1.6 - 1.0 * m) * t * cold, 1.1 * m];
  }
  function mixTo(k) { if (!ready) return; levels().forEach((v, i) => set(gain[i].gain, v, k == null ? (moving ? .22 : .9) : k)); set(lp.frequency, place === 2 ? 2600 : 15000, .5) }
  function room(p) { const was = place; place = p; mixTo(was === p ? null : .16); if (air) { const [f, g] = [[340, .012], [230, .007], [520, .030]][p] || [300, .008]; set(air.f.frequency, f, .4); set(air.g.gain, g, .8) } }
  function start(own) {
    if (ac) { if (!own && ac.state !== 'running' && !document.hidden) ac.resume(); return } const A = window.AudioContext || window.webkitAudioContext; if (!A && !own) return;
    ac = own || new A({ latencyHint: 'interactive' }); bus = ac.createGain(); bus.gain.value = on ? 1 : 0; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .16; bus.connect(lim); lim.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0; lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.value = 15000; music.connect(lp); lp.connect(bus); fxb = ac.createGain(); fxb.gain.value = .95; fxb.connect(bus);
    { const L = ac.sampleRate * 5 | 0, X = ac.sampleRate * .6 | 0, nb = ac.createBuffer(1, L, ac.sampleRate), d = nb.getChannelData(0), q = new Float32Array(L + X); let v = 0; for (let i = 0; i < L + X; i++) { v = v * .985 + (Math.random() * 2 - 1) * .06; q[i] = v } for (let i = 0; i < L; i++) d[i] = i < X ? q[i] * Math.sin(i / X * Math.PI / 2) + q[L + i] * Math.cos(i / X * Math.PI / 2) : q[i]; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = nb; n.loop = true; f.type = 'lowpass'; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(bus); n.start(); air = { f, g }; room(place) } // the air of the place, under everything
    const M = MUSIC; decode(M.fx).then(b => fxBuf = b).catch(() => { });
    return Promise.all(M.layers.map(decode)).then(B => {
      const t0 = now() + .06; B.forEach((b, i) => { const s = ac.createBufferSource(), g = gain[i] = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = M.pad; s.loopEnd = M.pad + M.loop; g.gain.value = 0; s.connect(g); g.connect(music); s.start(t0, M.pad) }); // all four begin on the same sample and stay there
      ready = true; mixTo(.5); set(music.gain, .85, .6) }).catch(() => { });
  }
  function play(name, v = 1, rate = 1, pan = 0) { // one recording from the strip
    const at = MUSIC.at[name]; if (!ac || !fxBuf || !at || !on) return; const t = now(); if (last[name] && t - last[name] < .045) return; last[name] = t; // never the same sound twice at once
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = fxBuf; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(fxb) } else g.connect(fxb); s.start(t, at[0] + MUSIC.lead, at[1] / 1); return s;
  }
  const bag = {}, one = (name, n, v = 1, wide = .04) => { let i = Math.random() * n | 0; if (n > 1 && i === bag[name]) i = (i + 1) % n; bag[name] = i; return play(name + i, v * (.92 + Math.random() * .16), 1 + (Math.random() - .5) * 2 * wide) }; // never the same take twice running
  function duck(k, d) { if (ready) { const g = music.gain; set(g, .85 * k, .03); clearTimeout(duckT); duckT = setTimeout(() => set(g, .85, .5), d * 1000) } } // the music steps back for something that matters
  const fx = {
    hit(w, n) { play((w ? 'deed' : 'light') + Math.max(0, Math.min(8, n | 0)), w ? .8 : 1) }, tap(w) { w ? one('step', 3, .8) : one('tap', 4) }, leap(w) { one('cloth', 3, w ? .7 : 1); one('swing', 3, .35, .1) }, land(w, loud) { if (loud == null) one(w ? 'landhard' : 'landsoft', 2); else if (loud < .5) one('landsoft', 2, .35 + loud * .9); else one(w ? 'landhard' : 'landsoft', 2, .8 + loud * .5) }, ring() { duck(.4, 5.4); play('ringing') }, box() { duck(.22, 10); play('musicbox') }, brush() { play('slide') }, letgo() { one('cloth', 3, .8) }, group() { play('light8', .7); one('cloth', 3, .8) },
    flip() { duck(.55, .7); play('flip') }, swing() { one('swing', 3, 1, .1) }, wind() { play('wind', 1, .95 + Math.random() * .1) }, block() { one('block', 2) },
    crack(p) { const k = Math.min(1.3, p || 0); if (k > .85) { duck(.6, .25); one('heavy', 3, .75 + .2 * k) } else one('blow', 6, .5 + .55 * k, .05) },
    struck() { duck(.4, .8); play('struck') }, stumble() { play('stumble') }, fall() { duck(.6, .6); play('fall') }, fire(w) { play(w ? 'bolt' : 'dart') }, pick() { play('pick') }, shutter() { play('shutter') }, heart() { duck(.45, 1.6); play('heart'); setTimeout(() => play('heart', .85), 950) },
    house() { duck(.5, 7); play('house') }, one() { play('one') }, cheer(w) { if (w) { play('deed8', .9); play('heart', .6) } else { duck(.7, 3); play('cheer') } }
  };
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume() }); // no music from a pocket
  return { start, tick() { }, fx, room, play, open(v) { moving = !!v; story = false; mixTo() }, tale(v) { story = !!v; moving = false; mixTo(.6) }, toggle() { on = !on; if (bus) set(bus.gain, on ? 1 : 0, .05); return on }, get state() { return { ready, fx: !!fxBuf, moving, story, place, ctx: ac && ac.state, now: ac && ac.currentTime } } };
})();
