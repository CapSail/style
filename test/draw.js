// STYLE: puts the people in the 3D world, and draws the light, petals and touch marks over it.
const Draw = (() => {
  const TAU = Math.PI * 2, cl = Sim.clamp, lerp = (a, b, t) => a + (b - a) * t, hex = Stage.hex;
  const V = { x: 0, y: 0, s: 110, w: 0, h: 0, floor: 0 }, P2 = (x, y, z = 0) => Stage.proj(x, y, z);
  const PAL = [{ ink: '#fff1e4', mark: '#ffe2a8' }, { ink: '#3b2230', mark: '#d9402a' }, { ink: '#fff1e4', mark: '#ffe2a8' }, { ink: '#3a2436', mark: '#c23a63' }, { ink: '#eef6ff', mark: '#d8ecff' }, { ink: '#fff1e4', mark: '#ff8a5c' }], pal = w => PAL[Stage.rm(w)]; // by the room she is in, not only by the life
  const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src }), load = (tell, ...src) => (typeof VIV === 'undefined' ? Promise.resolve() : pic('viv.webp').then(i => { Stage.vivImg = i }, () => { })).then(() => typeof MEN === 'undefined' ? 0 : pic('men.webp').then(i => { Stage.menImg = i }, () => { })).then(() => pic('mats.webp').then(i => { Stage.matImg = i }, () => { })).then(() => Promise.all([Stage.unpack(tell), ...src.map(pic)])).then(p => Stage.init(...p.slice(1)));
  const col = (h, a = 1) => [...hex(h), a];
  // everyone she meets, told apart by colour, never by a copy of her
  const CORPS = [{ bones: [-.3, .3, .3, 0], look: [0, 0, .5, 0], iris: [.42, .44, .30], hair: col('#3a211a'), skin: [1.10, 1.08, 1.06], cloth: [1.35, 1.0, .95], tint: [1.5, 1.15, 1.05] }, { bones: [.2, -.1, .8, 0], look: [0, 0, .6, 0], iris: [.34, .19, .11], hair: col('#160f12'), skin: [.62, .56, .54], cloth: [.95, 1.1, 1.15], tint: [.95, 1.1, 1.2] }, { bones: [-.5, 0, -.4, .4], look: [0, 0, .2, 0], iris: [.36, .50, .56], hair: col('#6b3d24'), skin: [1.16, 1.18, 1.18], cloth: [1.2, .85, 1.2], tint: [1.25, .9, 1.25] }, { bones: [.5, .5, .2, -.4], look: [0, 0, .8, 0], iris: [.40, .23, .12], hair: col('#1c1416'), skin: [.86, .84, .82], cloth: [1.5, 1.25, .9], tint: [1.6, 1.25, .9] }];
  const GUARD = [{ head: 'Dominic', bones: [.5, .7, .5, .1], look: [.45, .3, 2, 0], suit: 1, c90: col('#463b48'), c80: col('#372d38'), hair: col('#1a1212') }, { head: 'Bruce', bones: [-.6, -.3, -.2, .6], look: [.18, .6, 0, 0], iris: [.40, .48, .50], suit: 1, c90: col('#59424a'), c80: col('#3d2f38'), hair: col('#6a4a34'), skin: [1.1, 1.08, 1.05] }, { head: 'Cameron', bones: [.4, .4, .8, -.1], look: [.5, .1, 1, 0], iris: [.32, .18, .10], suit: 1, c90: col('#3d4250'), c80: col('#2f303c'), hair: col('#120d0c'), skin: [.66, .6, .58] }];
  const ghostly = (w, k) => Stage.rm(w) === 4 ? { ...k, cloth: [1.2, 1.75, 1.5], tint: [1.2, 3.1, 1.75] } : k; // the white act: her sisters are in white
  const HIM = [{ head: 'Orlando', feel: [.1, .35], bones: [-.7, -.6, -.5, .3], look: [.12, 0, 0, 0], iris: [.44, .40, .24], suit: 3, c90: col('#4b2238'), c80: col('#2c1626'), hair: col('#1d1315') }, { head: 'Victor', iris: [.40, .36, .22], bones: [0, .4, .2, -.2], look: [.6, .08, 2, 0], suit: 2, c90: col('#b5613f'), c80: col('#4d3a38'), hair: col('#4a2f22') }];
  const BOW = [52, 98, 0, -28, 74, 40, 40, 18, -62, 10, 22].map(q => q * Math.PI / 180);
  const foot = P => Math.min(P.tN.y, P.tF.y, P.aN.y - .045, P.aF.y - .045, P.kN.y - .055, P.kF.y - .055), stand = (x, y, lean, a, dir, ab) => { const P = Sim.fk(x, 0, 0, lean, a, dir, ab), l = foot(P), Q = Sim.fk(x, y - l, 0, lean, a, dir, ab); if (ab) Q.ab = ab; return Q };
  const air = P => foot(P) > .06;

  // stepping round someone takes a moment, it is never a jump
  const ZS = [], DN = []; function roomy(list, R, dt) { const live = list.filter(Boolean), z = Sim.room(live, R); let n = 0; return list.map((P, i) => { const to = P ? z[n++] : 0; return ZS[i] = (ZS[i] || 0) + (to - (ZS[i] || 0)) * (1 - Math.exp(-dt * 14)) }) }
  // what a face says while the body works. [brow, smile, shut, down, crooked, wide, pressed]
  const mixF = (a, b, u) => [0, 1, 2, 3, 4, 5, 6].map(i => lerp(a[i] || 0, b[i] || 0, u)), FM = {}, ease = (k, to, dt, r = 7) => FM[k] = mixF(FM[k] || to, to, 1 - Math.exp(-dt * r));
  function heroFeel(w, v, o) {
    const up = air(v.P), n = o.nerve || 0; // n: how hard the body is being asked to work, 0 to 1
    let f = w ? [-.30, .22, 0, 0, .55, 0, .1] : [.10, .34, 0, 0, 0, .05, 0];
    if (o.near) f = [-.62, .05, 0, 0, .30, 0, .35];
    if (up) f = w ? [-.35, .62, 0, 0, .55, .25, 0] : [.22, .82, 0, 0, 0, .35, 0];
    if (n > 0) f = mixF(f, w ? [-.95, -.15, .12, 0, .1, 0, .9] : [.55, -.05, .10, 0, 0, 0, .75], cl(n, 0, 1));
    if (o.joy > 0) f = mixF(f, w ? [-.1, .95, 0, 0, .7, 0, 0] : [.15, 1, .05, 0, 0, .1, 0], cl(o.joy, 0, 1));
    if (o.pain > 0) f = mixF(f, [.9, -.75, .75, 0, .2, 0, 0], cl(o.pain, 0, 1));
    return f;
  }
  let EY = null; const eyes = (to, dt) => { if (!to) return EY = null; EY = EY && Math.abs(EY[0] - to[0]) < 3 ? EY.map((q, i) => lerp(q, to[i], 1 - Math.exp(-dt * 6))) : to.slice(); return EY };
  function manFeel(q, v) {
    if (q.nap || q.hush) return [.15, .1, 1, .3, 0, 0, 0]; // fast asleep
    if (q.hitT >= 0) { const u = v.t - q.hitT; return u < .7 ? [1, -.7, 0, 0, 0, 1, 0] : [.3, -.3, 1, 0, 0, 0, 0] }
    return { wind: [-1, -.55, 0, 0, 0, .15, .5], hit: [-1, -.8, .1, 0, 0, .2, 0], open: [.7, -.4, 0, 0, 0, .9, 0], reel: [.9, -.8, .8, 0, .3, 0, 0], fold: [1, -.9, .85, 0, 0, 0, .3], trip: [.8, -.4, 0, 0, 0, 1, 0] }[q.st] || (q.hp != null && q.hp < .6 ? [.5, -.5, 0, 0, 0, .35, .3] : [-.75, -.3, 0, 0, .15, 0, .25]);
  }
  let heroSk = null; const row = [];
  // the room a bystander takes up, near enough: a standing body at her spot
  const civP = q => { const u = cl(q.out, 0, 1), x = q.x + .10 * u, z = -.92 * u, p = (dx, y, dz) => [x + dx, y, z + dz]; return { civ: { pel: p(0, .93, 0), ch: p(0, 1.36, 0), hd: p(0, 1.6, 0), qN: p(0, .9, .09), kN: p(0, .48, .09), aN: p(0, .08, .09), qF: p(0, .9, -.09), kF: p(0, .48, -.09), aF: p(0, .08, -.09) } } };
  // going over a desk, a hand finds the top of it
  const holds = (v, near, zs) => { const g = v.grip, o = {}; if (!g) return null; g.forEach((q, i) => { const k = 'NF'[i], s = i ? -1 : 1; if (!q) return; if (q.k === 'desk') { const D = v.obs[q.i]; o[k] = [q.x, D.h + .035, i ? -.02 : .24] } else if (q.k === 'who' && near[q.i]) { const P = near[q.i], d = Math.sign(P.ch.x - v.P.ch.x) || 1; o[k] = [P.ch.x - d * .13, P.ch.y - .03, (zs[q.i + 2] || 0) + s * .10] } }); return o.N || o.F ? o : null };
  const over = (w, v) => { if (!w || !v.obs || !air(v.P)) return null; const d = v.obs.find(q => q.k === 'desk' && Math.abs(q.x - v.P.ch.x) < .62 && v.P.ch.y < q.h + 1.05); return d ? { N: [cl(v.P.ch.x + .06, d.x - .2, d.x + .2), d.h + .03, .20] } : null };
  // Whoever she has woken dances with her: the same arms, the same plie, a breath later, each one a little later than the last. By the end the whole stage is moving to her.
  let ECHO = []; const ROW = { t: 0, m: {} };
  function echoIn(v) {
    const P = v.P, d = P.dir || 1, A = (a, b) => Math.atan2((b.x - a.x) * d, a.y - b.y), l = ECHO[ECHO.length - 1]; if (l && (v.t < l.t || v.t - l.t > 1)) ECHO = []; if (l && v.t === l.t) return;
    const R = q => { const s = A(P.ch, P['e' + q]), e = Sim.wrap(A(P['e' + q], P['h' + q]) - s); return [s < -1.6 ? s + 2 * Math.PI : s, cl(e, 0, 2.3)] }; ECHO.push({ t: v.t, a: [...R('N'), ...R('F'), cl(P.HR - P.R, -.4, .5), cl((.90 - P.pel.y) * 2.2, 0, .9), cl(P.pel.y - 1.05, 0, .5)] }); if (ECHO.length > 260) ECHO.shift();
  }
  const echoAt = t => { let i = ECHO.length - 1; while (i > 0 && ECHO[i].t > t) i--; return ECHO[i].a };
  // What a dancer does when her hand is taken. She keeps it, turns once under the two hands while she gives up the front of the stage, thanks her, and falls in behind. It is a phrase, so it is always danced to its end, also while the next move is being thought of
  const DG = q => q.map(v => v * Math.PI / 180), UNDER = DG([2, 3, 30, 52, 108, 62, 162, 16, 64, 62, -4]), CURTSY = DG([24, 52, 8, -20, 62, 44, 62, 18, -50, 14, 14]), AGE = {}, sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
  function since(i, q, v, dt) { const t = v.t - q.hitT; if (v.w != null) return t; const A = AGE[i]; if (!A || A.h !== q.hitT || A.t > 9e8) return (AGE[i] = { h: q.hitT, t: Math.max(0, t) }).t; return A.t = Math.max(A.t + dt, t) }
  function thanks(i, q, v, u, dt) {
    const a = sm(.12, .50, u), c = sm(1.20, 1.62, u), g = sm(2.0, 2.9, u), run = Math.sin(cl((u - 2) / 1.1, 0, 1) * Math.PI), D = dancing(q, i, v, dt), fl = Math.sin(u * 26) * .16 * run; let A = q.a.map((r, j) => lerp(lerp(lerp(r, UNDER[j], a), CURTSY[j], c), D[j], g)); A[0] += fl; A[3] -= fl; A[1] += Math.abs(fl) * .8; A[4] += Math.abs(fl) * .8; A[2] += run * .7; A[5] += run * .7;
    const P = stand(q.x + (i % 2 ? .26 : -.18) * sm(2.0, 3.1, u), .05 * a * (1 - c) + .03 * run, .22 * c * (1 - g), A, q.dir); P.yaw = -q.dir * Math.PI * 2 * sm(.34, 1.32, u); if (u > 1.32) P.yaw = 0; return P;
  }
  const WK = {}, WZ = {}; // each woken dancer's own arms, always easing
  function dancing(q, i, v, dt) {
    const e = echoAt(v.t - .22 - (i % 4) * .13), T = [.06 + e[5] * .75, .06 + e[5] * 1.45, .02, -.16 + e[5] * .6 - e[6] * .9, .10 + e[5] * 1.35, .35 + e[6], ...e.slice(0, 5)], K = WK[i] = WK[i] && WK[i].t <= v.t && v.t - WK[i].t < 1 ? WK[i] : { a: T.slice() }; K.t = v.t;
    K.a = K.a.map((r, j) => r + (T[j] - r) * (1 - Math.exp(-dt * 6.5))); return K.a;
  }
  // Hands that meet. A dancer sees her hand coming, offers her own, holds it a moment and lets it go
  const MEET = {};
  function meet(i, P, q, v, dt) {
    const m = MEET[i] || (MEET[i] = { w: 0, k: 'N', h: 'N' }), H = heroSk, u = q.hitT >= 0 ? q.since || 0 : -1, free = !H.J ? 0 : 1; let best = 9, bk = m.k, bh = m.h, z = P.z || 0;
    for (const h of ['N', 'F']) for (const k of ['N', 'F']) { const a = H.J['h' + h], d = Math.hypot(a[0] - P.ch.x, a[1] - P.ch.y, a[2] - z - (k === 'N' ? .15 : -.15)); if (d < best) { best = d; bk = k; bh = h } }
    if (m.w < .04) { m.k = bk; m.h = bh } const a = H.J['h' + m.h], d = Math.hypot(a[0] - P.ch.x, a[1] - P.ch.y, a[2] - z - (m.k === 'N' ? .15 : -.15)), want = free * (u > .95 ? 0 : 1) * cl((.86 - d) / .26, 0, 1); m.w += (want - m.w) * (1 - Math.exp(-dt * (want > m.w ? 7 : 4)));
    if (m.w < .02 || !m.f) return null; const n = m.f.map((s, j) => a[j] - s), l = Math.hypot(...n) || 1, e = m.w * m.w * (3 - 2 * m.w), t = [a[0] - n[0] / l * .035, a[1] - .022, a[2] - n[2] / l * .035];
    return { grab: { [m.k]: m.f.map((s, j) => lerp(s, t[j], e)) }, grip: { [m.k]: { n: [n[0] / l, .5, n[2] / l], w: e } } };
  }
  function people(w, v, o) {
    if (w && v.obs && v.obs.length && !v.dead) v = { ...v, P: Object.assign(Sim.clear(v.P, v.obs), { z: 0 }) };
    const out = [], now = performance.now() / 1000, dt = o.dt || 1 / 60; echoIn(v);
    const near = v.who.map(q => q.life != null && q.life !== w ? null : q.rag && w ? Sim.ragPts(q.rag, q.dir) : q.hitT >= 0 && !w ? null : Sim.whoPts(q)), pal = v.pal && Math.abs(v.pal.P.pel.x - V.x) < 7 ? v.pal.P : null, zs = roomy([v.P, pal, ...near], v.pal && v.pal.on ? .38 : .36, dt);
    const hero = heroSk = Stage.skeleton(v.P, { world: w, keep: arm('her' + w), dt, air: air(v.P), breath: Math.sin(now * 1.7), open: o.open, eye: eyes(o.eye, dt), tilt: Math.sin(now * .61) * .03, grab: holds(v, near, zs) || over(w, v), clear: [...(pal ? [{ ...pal, z: zs[1] }] : []), ...near.map((P, i) => P && !v.who[i].rag ? { ...P, z: zs[i + 2] } : null).filter(Boolean)].filter(P => Math.abs(P.pel.x - v.P.pel.x) < 1.4).concat((w && v.obs || []).filter(q => q.k === 'civ' && Math.abs(q.x - v.P.pel.x) < 1.4).map(civP)).flatMap(P => P.civ ? Stage.solidOf({ J: P.civ }) : Stage.trunkOf(P)) }), around = P => Math.abs(P.pel.x - v.P.pel.x) < 1.4 ? Stage.solidOf(hero) : null;
    const hc = Stage.cloth(w ? 'herR' : 'her', hero, dt, !!w);
    out.push({ mesh: w ? 'rob' : 'bal', sk: hero, opt: { ease: w ? loosen('her', o.near || o.nerve > .35 ? 0 : air(v.P) ? .6 : 1, dt, o.near ? 16 : 5) : 0, hi: o.hi && o.hi(hero), hiC: o.hiC, feel: ease('her' + w, heroFeel(w, v, o), dt), eye: o.eye || null }, mirror: true, skirt: w ? null : hc, tail: w ? hc : null });
    if (pal) { const P = { ...pal, z: zs[1] }; out.push({ mesh: 'man', sk: Stage.skeleton(P, { world: 1, keep: arm('pal'), dt, clear: around(P), eye: hero.O.head.o, grab: v.pal.held && Stage.waist(hero, P), open: v.pal.on ? .2 : 1, breath: Math.sin(now * 1.5 + 1) }), opt: { ...HIM[w], ease: v.pal.on ? .8 : 1, feel: ease('pal', v.pal.on ? (air(v.P) ? [-.2, .15, 0, 0, 0, .1, .8] : [.25, .35]) : w ? [.1, .75, 0, 0, .5] : [.2, .45], dt), eye: hero.O.head.o }, mirror: true }) }
    const props = [];
    v.who.forEach((q, i) => {
      if (q.life != null && q.life !== w) return; // each room has its own people
      if (Math.abs(q.x - V.x) > V.w / V.s * .75 + 2.2) return; let P;
      if (q.rag && w) P = Sim.ragPts(q.rag, q.dir);
      else if (q.hitT >= 0 && !w) { q = { ...q, since: since(i, q, v, dt) }; P = thanks(i, q, v, q.since, dt) }
      else { const b = Math.sin(now * 1.4 + q.x) * .025, me = !w && q.g === v.g ? Math.sin(now * 2.6) * .045 : 0; /* it is her turn: she beckons */ P = Sim.whoPts({ ...q, lean: (q.lean || 0) + b * .4 + Math.abs(me) * .5, a: q.a.map((r, j) => r + (j > 5 ? b : 0) + (j === 7 ? me * 1.6 : j === 6 ? me : 0)) }) }
      if (!q.rag && P.tw == null) P.tw = cl((q.a[6] - q.a[8]) * .30, -.45, .45); // the shoulder follows the fist
      const down = q.rag && w && P.ch.y < .55 && P.pel.y < .55 ? 1 : 0; DN[i] = q.rag ? (DN[i] || 0) + (down - (DN[i] || 0)) * (1 - Math.exp(-dt * 5)) : 0; // whoever is down lies clear of her feet
      P.z = Math.min(zs[i + 2] || 0, -(.46 + (i % 2) * .16) * DN[i]); if (!w && q.hitT >= 0) { P.z = lerp(WZ[i] || 0, -.72 - (i % 3) * .34, sm(.36, 1.5, q.since)) } else if (!w) WZ[i] = P.z = Math.max(-1.9, P.z); P.z = Math.max(-1.9, P.z); /* nobody ever stands in the curtain */ /* once she is awake she falls in behind: the front of the stage is Style's */ const mt = w ? null : meet(i, P, q, v, dt); const sk = Stage.skeleton(P, { ...(mt || {}), world: w, keep: q.rag ? null : arm('who' + i), dt, clear: q.rag ? null : around(P), wt: w && q.st === 'idle' && q.g > v.g ? .9 : .3, breath: Math.sin(now * 1.6 + i), eye: q.hitT >= 0 && w ? null : hero.O.head.o, tilt: Math.sin(now * .7 + i * 2) * .04 });
      if (!w) { const m = MEET[i], j = sk.J['h' + m.k]; m.f = mt ? m.f.map((s, a) => lerp(s, [P['h' + m.k].x, P['h' + m.k].y, (P.z || 0) + (m.k === 'N' ? .2 : -.2)][a], .1)) : j.slice() }
      const fe = { ease: loosen('w' + i, q.rag || ['reel', 'fold', 'trip', 'open'].includes(q.st) ? 1 : q.g > v.g ? .9 : 0, dt), feel: ease('w' + i + w, w ? manFeel(q, v) : q.hitT >= 0 ? [.3, 1, 0, 0, 0, .2] : [.15, .30 + .1 * (i % 3)], dt, 11), eye: hero.O.head.o };
      if (w) out.push({ mesh: 'man', sk, opt: o.lite ? { ...GUARD[i % 3], far: true } : { ...GUARD[i % 3], ...fe }, mirror: !o.lite && Math.abs(q.x - V.x) < 2.5 }); else { const k = ghostly(w, CORPS[i % 4]); out.push({ mesh: 'bal', sk, opt: o.lite ? { ...k, far: true } : { ...k, ...fe }, tint: k.tint, skirt: Stage.cloth('who' + i, sk, dt, false), mirror: false }) }
      if (q.shoot && q.hitT < 0) { const h = sk.J.hN; props.push({ k: w ? 'gun' : 'rose', p: [h[0] + q.dir * .04, h[1] + .01, h[2]], d: q.dir }) }
    });
    for (const [i, q] of (w ? v.obs || [] : []).entries()) { if (Math.abs(q.x - V.x) > V.w / V.s * .75 + 2.4) continue;
      if (q.k !== 'civ') { props.push({ ...q, p: [q.x, 0, 0] }); continue }
      // someone who only came in to the bank. Frightened until she goes round them, then turning to watch her go
      const u = cl(q.out, 0, 1), old = q.kind === 1, b = Math.sin(now * (3.2 - 1.8 * u) + i), P = stand(q.x + .10 * u, 0, -.06 + b * .006, TP.stand[0].map((r, j) => r + (j === 10 ? -.05 : 0)), -1); P.z = -.92 * u; P.yaw = u * Math.PI * .55 * (hero.J.pel[0] > q.x ? 1 : .3);
      const sk = Stage.skeleton(P, { world: 1, wt: .5, breath: b, eye: hero.O.head.o, hands: [[-.115, 1.325, .215], [.115, 1.300, .225]], hw: 1 - .35 * u }), fe = { ease: 1, feel: ease('civ' + i, [1 - .5 * u, -.45 + .6 * u, 0, 0, 0, 1 - .6 * u, 0], dt), eye: hero.O.head.o };
      out.push({ mesh: old ? 'man' : 'rob', sk, opt: { ...(old ? { head: 'Walter', bones: [-.3, .3, .5, .2], look: [.2, .9, 0, 0], suit: 0, c90: col('#7b8a78'), c80: col('#5a5148'), hair: col('#b9b0ac'), skin: [1.08, 1.02, 1] } : { suit: 9, bones: [.5, -.1, .4, -.2], look: [0, .25, .9, 0], iris: [.34, .42, .30], c90: col('#e8c9a8'), c80: col('#6c3f52'), hair: col('#6b3a22'), skin: [1.10, 1.06, 1.04] }), ...fe }, mirror: true });
      if (old) { const h = sk.O.head, o = [0, 1, 2].map(k => h.o[k] + h.y[k] * .125 - h.z[k] * .005); props.push({ k: 'hat', p: o, f: h }) }
    }
    for (const q of v.things || []) if (q.w === w && Math.abs(q.x - V.x) < V.w / V.s * .75 + 1) { const h = q.by >= 0 && v.grip ? v.grip.findIndex(g => g && g.k === 'thing' && v.things[g.i] === q) : -1, j = h >= 0 ? hero.J['NF'[h] === 'N' ? 'hN' : 'hF'] : null; props.push({ k: q.k === 'bag' || q.k === 'box' ? q.k : 'rose', p: j ? [j[0], j[1] - .13, j[2]] : [q.x, q.y, .12], d: 1, a: j ? 0 : q.spin || 0 }) }
    for (const b of v.bul) props.push({ k: w ? 'bullet' : 'rose', p: [b.x, b.y, .02], d: Math.sign(b.vx) });
    // the company, or the room at work: each cue you catch wakes one more of them
    const beat = v.t * 2, seq = ['passe', 'high', 'leap', 'back', 'lunge', 'high'];
    const SP_ = 3.5, n1 = Math.round(V.x / SP_), span = o.bare || Stage.rm(w) === 5 ? -1 : o.lite ? 1 : 2; for (let k = n1 - span; k <= n1 + span; k++) { const X = k * SP_ + .6, key = w + ':' + k, seen = Math.abs(X - V.x) < V.w / V.s * .62; if (v.t < ROW.t) ROW.m = {}; ROW.t = v.t; if (!seen || ROW.m[key] == null) ROW.m[key] = v.who.some(q => (q.life == null || q.life === w) && Math.abs(q.x - X) < 1.0) || (!w && v.pal && Math.abs(v.pal.P.pel.x - X) < 1.0); /* settled while nobody can see it: nobody ever pops in or out */ if (ROW.m[key]) continue; // the row behind never stands behind somebody's shoulder
      const id = ((k * 5) % 7 + 7) % 7, on = cl(o.wake - id, 0, 1), can = beat - (((k % 4) + 4) % 4) * .5, i = Math.floor(can / 2), f = can / 2 - i, u = cl(f * 1.8, 0, 1), e = u * u * (3 - 2 * u), at = j => Sim.POSES[seq[((j % 6) + 6) % 6]], R = Sim.REST;
      const idle = w ? ['stand', 'fold', 'pockets', 'stand'][((k % 4) + 4) % 4] : null, a = w ? TP[idle][0].map((r, j) => r + (j > 5 ? Math.sin(now * .8 + k) * .03 : 0)) : R.map((r, j) => lerp(r, lerp(at(i)[j], at(i + 1)[j], e), on)), up = on * (Math.max(0, Math.sin(cl(f, 0, 1) * Math.PI)) * (seq[(((i + 1) % 6) + 6) % 6] === 'leap' ? .45 : .03)) * (w ? 0 : 1) + (w ? 0 : o.erupt) * .22 * Math.abs(Math.sin(v.t * 7 + k)), P = stand(k * SP_ + .6, up, 0, a, ((k % 3) + 3) % 3 === 1 ? -1 : 1);
      const sk = Stage.skeleton(P, { world: w, breath: Math.sin(now + k), wt: w ? WT[idle] : null, hands: w ? TP[idle][3] : null, pocket: idle === 'pockets', hw: 1, eye: w ? hero.O.head.o : null }), dz = (w ? 2.35 : 2.45) + (((k % 2) + 2) % 2) * (w ? .4 : .2); /* in front of the velvet, never through it */ for (let j = 0; j < 27; j++) sk.m[j * 12 + 11] -= dz;
      for (const j in sk.O) { const o = sk.O[j]; sk.O[j] = { ...o, o: [o.o[0], o.o[1], o.o[2] - dz] } } for (const j in sk.J) sk.J[j] = [sk.J[j][0], sk.J[j][1], sk.J[j][2] - dz];
      const id4 = ((k % 4) + 4) % 4; if (w) out.push({ mesh: 'man_', sk, far: true, opt: { ...GUARD[id4 % 3], c90: col(['#a37a62', '#8f6a5c', '#b08a6a', '#94705f'][id4]), c80: col('#6d5148'), far: true } }); else out.push({ mesh: 'bal_', sk, far: true, opt: { ...ghostly(w, CORPS[id4]), far: true }, tint: ghostly(w, CORPS[id4]).tint, skirt: Stage.cloth('row' + (((k % 7) + 7) % 7), sk, dt, false) });
    }
    return { people: out, props };
  }
  const arms = {}, arm = k => arms[k] || (arms[k] = {}); // where everyone's arms were a moment ago
  function scene(w, v, o, clip, first) { const q = people(w, v, o); Stage.render(w, clip, { first, x: v.P.pel.x, t: v.t, erupt: o.erupt, ...q, ghost: o.ghost }) }

  // ---- tableaux: the cast, placed and posed by hand, while words are spoken ----
  const d = o => o.map(q => q * Math.PI / 180), TP = {
    // numbers from photographs of people standing, waiting, resting: one leg holds, the other knee is soft, arms hang close with a bend
    stand: [d([-4, 3, 0, 11, 19, 0, 1, 15, -6, 20, 2]), -.02, [0, 0, .10, .10]], ready: [d([14, 10, 0, -14, 6, 20, 34, 40, 22, 44, -6]), -.03], tie: [d([84, 92, 0, -2, 86, 60, 58, 24, 62, 34, -8]), 1.26, [0, 0, .20, .0], 'ribbon'], fold: [d([10, 17, 0, -4, 3, 0, 34, 104, 30, 108, 6]), .02, , [[.105, 1.190, .190], [-.125, 1.150, .165]]], give: [d([-3, 4, 0, 10, 18, 0, 40, 60, 36, 66, 16]), .04, , 'warmed'], warm: [d([-3, 4, 0, 10, 18, 0, 40, 60, 36, 66, 20]), .05, , 'warm'],
    offer: [d([14, 10, 0, -14, 6, 0, 92, 4, -48, 14, 0]), 0], lean: [d([-5, 3, 0, 12, 24, 0, 6, 16, 2, 22, 24]), .08], hold: [d([6, 8, 0, -8, 6, 0, 58, 46, 48, 56, 14]), .03, , 'steady'], spent: [d([24, 40, 0, 8, 28, 0, 30, 22, 24, 26, 20]), .52, , 'thigh'], cold: [d([4, 8, 0, 6, 12, 0, 30, 112, 26, 116, 12]), .06, , [[.120, 1.235, .180], [-.140, 1.205, .155]]], phone: [d([-4, 4, 0, 10, 18, 0, 24, 96, 30, 110, 10]), .04, , [[-.095, 1.175, .175], [.112, 1.512, .062]]], pockets: [d([-4, 3, 0, 13, 20, 0, -14, 44, -18, 48, 2]), .0, , [[-.150, .880, .022], [.150, .880, .022]]],
    reach: [d([24, 14, 0, -22, 10, 20, 66, 14, -18, 20, 4]), .08], laugh: [d([8, 16, 0, -8, 16, 0, 22, 70, 20, 60, 24]), .22], fight: [d([24, 28, 0, -22, 24, 10, 48, 104, 34, 112, 6]), .08], open: [d([6, 6, 0, -10, 6, 10, 62, 14, 40, 16, -10]), -.08, [0, 0, .95, 1.05]], bow: [d([26, 34, 0, -13, 34, 42, 52, 16, 30, 22, 26]), .34, [0, 0, .85, .95]], palm: [d([-3, 4, 0, 10, 18, 0, 44, 62, -4, 14, 30]), .06], chest: [d([-4, 3, 0, 11, 19, 0, -22, 142, -4, 16, 14]), .10, , [[.035, 1.275, .200], [.215, .830, .04]]]
  };
  // how loose the hands are in each: 1 asleep, 0 a fist
  const EZ = { tie: .55, spent: .7, warm: .75, hold: .6, ready: .55, fight: 0, reach: .8 }, fist = {}, loosen = (k, to, dt, r = 9) => fist[k] = fist[k] == null ? to : fist[k] + (to - fist[k]) * (1 - Math.exp(-dt * r));
  const WT = { warm: .7, stand: 1, fold: -1, pockets: .9, give: .8, lean: 1, palm: .8, chest: .9, cold: -.4, tie: 0, bow: 0, spent: .3 };
  const OLD = { bones: [-.6, .1, .2, .5], look: [0, 1, .35, 0], iris: [.38, .47, .52], hair: col('#b9b0ac'), skin: [1.02, .99, .97], c90: col('#3a2030'), c80: col('#2c1a26') };
  const CAST = { her: w => w ? { mesh: 'rob', opt: w === 2 ? { c90: col('#8c2f45'), c80: col('#2a2d4a') } : {} } : { mesh: 'bal', opt: {} }, luca: () => ({ mesh: 'man', opt: HIM[0] }), teo: w => ({ mesh: 'man', opt: w === 2 ? { ...HIM[1], c90: col('#a8663a') } : HIM[1] }), dov: () => ({ mesh: 'man', opt: { head: 'Trey', bones: [.3, .2, .7, -.1], look: [.8, .1, 1, 0], iris: [.32, .18, .10], suit: 2, c90: col('#5c6b4e'), c80: col('#3a322e'), hair: col('#17110f'), skin: [.66, .6, .58] } }), ilse: () => ({ mesh: 'old', opt: OLD, dir: 1 }), bird: () => ({ mesh: 'old', opt: { ...OLD, look: [0, 1, .1, 0], iris: [.30, .20, .12], hair: col('#d8d2cc'), skin: [.92, .84, .78], c90: col('#6b4a2c'), c80: col('#33404a') }, dir: 1 }), wren: () => ({ mesh: 'rob', opt: { suit: 9, bones: [-.5, 0, -.4, .4], look: [0, 0, .2, 0], iris: [.36, .50, .56], c90: col('#cfd8dc'), c80: col('#51607a'), hair: col('#6b3d24'), skin: [1.14, 1.12, 1.10] } }) };
  const TB = { st: {}, at: 0, snow: 0, cam: null, now: null };
  function direct(shot, cut) { // one shot of the story. People ease from pose to pose; a new place is a cut
    if (cut) { TB.st = {}; TB.hd = {}; TB.eye = {}; TB.at = 0; TB.snow = 0; TB.cam = TB.now = null } if (!shot) return false; const moved = shot.at != null && shot.at !== TB.at; if (moved) { TB.at = shot.at; TB.st = {}; TB.hd = {}; TB.eye = {}; TB.now = null } if (shot.snow != null) TB.snow = shot.snow; if (shot.at != null || shot.as != null) TB.as = shot.as;
    for (const k in CAST) if (k in shot) { if (!shot[k]) { delete TB.st[k]; continue } const [x, pose, turn = 0] = shot[k], [a, lean, ab = [0, 0, .12, .12], hands] = TP[pose], was = TB.st[k], face = k === 'her' ? -1 : (shot.her || TB.st.her) && (shot.her ? shot.her[0] : TB.st.her.to.x) < x ? -1 : 1, to = { pose, wt: WT[pose] == null ? .35 : WT[pose], a, lean, x, ab, hands, yaw: (k === 'her' ? turn : -turn * face) * Math.PI / 180 }; TB.st[k] = was && Math.abs(was.x - x) < .5 ? { ...was, to } : { x, a: a.slice(), ab: ab.slice(), lean, yaw: to.yaw, hands, hw: hands ? 1 : 0, to } }
    if (shot.cam) TB.cam = shot.cam; return moved;
  }
  // how they feel, and who is speaking
  // each of them has a face of their own at rest: he is warm, he is trouble, she is hard to please, he is scared
  const REST = { her: [.15, .3, 0, 0], luca: [.25, .4, 0, 0], teo: [-.1, .6, 0, 0, .7], ilse: [-.35, .05, .10, 0, -.25, 0, .4], dov: [.8, -.2, 0, 0, 0, .6], bird: [-.1, .35, .05, 0, .3, 0, .2], wren: [.5, .25, 0, 0, 0, .35] }, WAY = { teo: [0, 0, 0, 0, .55], ilse: [0, 0, .06, 0, -.22, 0, .25], dov: [0, 0, 0, 0, 0, .35], luca: [0, 0, 0, 0, .1] }, WHO = { Style: 'her', Luca: 'luca', Teo: 'teo', Ilse: 'ilse', Dov: 'dov', Bird: 'bird', Wren: 'wren' };
  function feel(f, cut) { if (cut || !TB.want) { TB.want = {}; TB.feel = {} } for (const k in f || {}) TB.want[k] = [0, 0, 0, 0, 0, 0, 0].map((_, i) => (f[k][i] || 0) + (WAY[k] ? WAY[k][i] || 0 : 0)) }
  const facing = (k, st) => { if (k === 'her') return 1; const h = TB.st.her; return h ? (h.x >= st.x ? 1 : -1) : 1 };
  // where hands go when they touch something. The point is taken from the body itself, so it is right in every pose
  const own = sk => ['N', 'F'].flatMap(k => [{ a: sk.J['q' + k], b: sk.J['k' + k], r: .070 }, { a: sk.J['k' + k], b: sk.J['a' + k], r: .048 }]);
  const v3 = (a, b, k = 1) => a.map((q, i) => q + b[i] * k), mid = (a, b, u) => a.map((q, i) => q + (b[i] - q) * u);
  function touch(kind, sk, k, all) {
    const J = sk.J, O = sk.O, near = ['N', 'F'], z = [1, -1], o = all.her === sk ? all.luca : all.her, out = f => { const r = near.map((n, i) => f(n, z[i], sk.S[n])); return { grab: { N: r[0][0], F: r[1][0] }, grip: { N: r[0][1], F: r[1][1] } } }, sg = S => S === 'L' ? 1 : -1;
    if (kind === 'ribbon') { const S = sk.S.N, sh = O['sh' + S], x = .088 * sg(S), o = sg(S); return out((n, s) => { const e = o * s, D = [-e * .42, -.72, -.55], L_ = Math.hypot(...D), t = [x + e * .010, s > 0 ? .146 : .134, .036]; /* her fingertips meet on the knot; the palm is a finger's length behind them */ return [Stage.place(sh, t.map((q, i) => q - D[i] / L_ * .098)), { n: sh.x.map(q => -q * e), d: v3(v3(sh.x.map(q => q * D[0]), sh.y, D[1]), sh.z, D[2]) }] }) }
    if (kind === 'thigh') return out((n, s, S) => { const t = O['th' + S]; return [Stage.place(t, [.088 * sg(S), .665, .092]), { n: t.z.map(q => -q), d: t.y.map(q => -q) }] });
    if (!o) return null;
    if (kind === 'warmed' || kind === 'warm') { const c = mid(J.ch, o.J.ch, .5), m = [c[0], (J.ch[1] + o.J.ch[1]) / 2 - .20, c[2]], r = kind === 'warm' ? .050 : .017; return out((n, s) => [[m[0] + (kind === 'warm' ? .015 : -.01) * (J.ch[0] < m[0] ? -1 : 1), m[1], m[2] + s * r], { n: [0, 0, -s] }]) }
    if (kind === 'steady') return out((n, s) => { const a = mid(o.J['s' + n], o.J['e' + n], .62); return [v3(a, [0, 0, s * .054]), { n: [0, 0, -s] }] });
    if (kind === 'rest') return out((n, s) => { const a = mid(o.J['e' + n], o.J['h' + n], .30); return [v3(a, [0, .050, 0]), { n: [0, -1, 0] }] });
    return null;
  }
  function tableauCam(dt) {
    if (!TB.cam) return; let c = TB.cam.slice(); const H = V.w / V.h;
    if (c[1] > .6 && !c[5] && TB.box) { // nobody is cut in half: the shot opens and slides until every head and hand that belongs in it is inside
      const co = Math.cos(c[3]), si = Math.sin(c[3]), wide = c[2] > 1.55 || (c[2] > 1.25 && Object.values(TB.st).filter(q => Math.abs(q.to.x - c[0]) < .7).length > 1), all = Object.keys(TB.box).filter(k => TB.st[k]).map(k => { const J = TB.box[k], P = wide ? [[J.hd, .15], [J.ch, .16], [J.hN, .11], [J.hF, .11], [J.eN, .07], [J.eF, .07], [J.aN, .10], [J.aF, .10], [J.tN, .06], [J.tF, .06]] : [[J.hd, .15]]; const X = P.map(([q, r]) => [(q[0] - c[0]) * co + (q[2] || 0) * si, r]); return { lo: Math.min(...X.map(q => q[0] - q[1])), hi: Math.max(...X.map(q => q[0] + q[1])), head: (J.hd[0] - c[0]) * co, top: J.hd[1] } });
      const use = wide ? all.filter(b => Math.abs(b.head) < 1.6) : all.sort((a, b) => Math.abs(a.head) - Math.abs(b.head)).slice(0, 1);
      if (use.length) { const lo = Math.min(...use.map(b => b.lo)), hi = Math.max(...use.map(b => b.hi)), need = (hi - lo + .16) / H / (V.w > V.h ? 1 : 1), m0 = c[2]; if (need > c[2]) c[2] = need; const half = c[2] * H / 2 - .05; const dx = hi > half ? hi - half : lo < -half ? lo + half : 0; c[0] += dx / Math.max(.6, co); const top = Math.max(...use.map(b => b.top)) + .17, up = c[1] - (c[2] - m0) * .10 + (V.w > V.h ? .42 : .36) * c[2] * (V.w > V.h ? 1 / 1.15 : 1); c[1] += Math.max(0, top - up) - (c[2] - m0) * .10 } }
    TB.now = TB.now ? TB.now.map((q, i) => q + (c[i] - q) * (1 - Math.exp(-dt * 1.7))) : c.slice(); return TB.now;
  }
  function tableau(dt, t) {
    const w = TB.at, out = [], e = 1 - Math.exp(-dt * 3.2), keys = Object.keys(TB.st), zz = Sim.room(keys.map(k => { const q = TB.st[k]; return stand(q.x, 0, q.lean, q.a, facing(k, q), q.ab) }), .30), H = TB.hd || (TB.hd = {}), E = TB.eye || (TB.eye = {}), F = TB.feel || (TB.feel = {}); let x0 = 0; const all = {}, job = {};
    keys.forEach((k, n) => {
      const q = TB.st[k], to = q.to, i = n + 1; q.a = q.a.map((v, j) => v + (to.a[j] - v) * (j === 2 || j === 5 ? Math.min(1, e * 4) : e)); q.ab = q.ab.map((v, j) => v + (to.ab[j] - v) * e); q.lean += (to.lean - q.lean) * e;
      if (to.hands) { const same = Array.isArray(to.hands) && Array.isArray(q.hands) && q.hw > .02; if (!same && q.hands && q.hands !== to.hands && q.hw > .08 && !(Array.isArray(to.hands) && Array.isArray(q.hands))) q.off = 1; else { q.off = 0; q.hands = same ? q.hands.map((h, a) => h.map((v, m) => v + (to.hands[a][m] - v) * e)) : to.hands } } // hands let go before they take hold of something else
      q.hw = (q.hw || 0) + ((to.hands && !q.off ? 1 : 0) - (q.hw || 0)) * (q.off ? 1 - Math.exp(-dt * 9) : e); q.x += (to.x - q.x) * e; q.yaw += (to.yaw - q.yaw) * e; q.wt = q.wt == null ? to.wt : q.wt + (to.wt - q.wt) * e; if (k === 'her') x0 = q.x;
      const br = Math.sin(t * 1.5 + i * 1.7), a = q.a.map((v, j) => v + (j > 5 ? br * .012 : 0)), P = stand(q.x, 0, q.lean + br * .008, a, facing(k, q), q.ab); P.yaw = q.yaw; P.z = zz[n];
      const sp = WHO[TB.say], ks = keys.filter(j => j !== k && H[j]), at = sp && sp !== k && H[sp] ? sp : sp === k ? ks.sort((a, b) => Math.abs(H[a][0] - q.x) - Math.abs(H[b][0] - q.x))[0] : null, tgt = at ? H[at] : [q.x + facing(k, q) * 2, 1.60, 1.5]; E[k] = E[k] ? E[k].map((v, j) => lerp(v, tgt[j], 1 - Math.exp(-dt * 4.5))) : tgt.slice(); const talk = sp === k ? 1 : 0, listen = at && sp !== k ? 1 : 0, c = CAST[k](k === 'her' && TB.as != null ? TB.as : w), held = typeof q.hands === 'string';
      job[k] = { P, c, at, br, held, q, ex: { wt: q.wt + Math.sin(t * .37 + i * 2.1) * .12, hands: held ? null : q.hands, pocket: to.pose === 'pockets', hw: q.hw, eye: E[k], nod: talk * Math.sin(t * 2.7) * .035 + listen * Math.max(0, Math.sin(t * .9 + i)) ** 6 * .07, tilt: Math.sin(t * .5 + i * 2) * .035 + listen * .05 * (i % 2 ? 1 : -1), tuck: to.pose === 'tie' ? 1 : 0, world: c.mesh === 'bal' ? 0 : 1, breath: br, open: k === 'her' ? 1 : .8 } }; all[k] = Stage.skeleton(P, job[k].ex);
    });
    const free = {}; for (const k of keys) free[k] = { N: all[k].J.hN, F: all[k].J.hF };
    for (let go = 0; go < 3; go++) for (const k of keys) { // everyone goes round everyone, and hands that hold something reach it
      const j = job[k], q = j.q, ex = { ...j.ex, clear: keys.filter(o => o !== k && Math.abs(TB.st[o].x - q.x) < 1.3).flatMap(o => Stage.solidOf(all[o])) }; if (!ex.clear.length) ex.clear = null;
      const T = j.held && q.hw > .01 ? touch(q.hands, all[k], k, all) : null; if (T) { const u = Math.min(1, q.hw * 1.03); ex.grab = { N: mid(free[k].N, T.grab.N, u), F: mid(free[k].F, T.grab.F, u) }; T.grip.N.w = T.grip.F.w = u; ex.grip = T.grip; if (q.hands === 'ribbon') { ex.limb = own(all[k]); ex.tuck = 1 } } all[k] = Stage.skeleton(j.P, ex); j.T = T }
    TB.box = {}; for (const k of keys) {
      const { c, q, at } = job[k], sk = all[k], cl_ = c.mesh === 'man' ? null : Stage.cloth('tb' + k + c.mesh, sk, dt, c.mesh !== 'bal'); H[k] = sk.O.head.o; TB.box[k] = sk.J;
      const to_ = (TB.want || {})[k] || REST[k]; F[k] = [0, 1, 2, 3, 4, 5, 6].map(j => { const v = (F[k] || REST[k])[j] || 0; return v + ((to_[j] || 0) - v) * (1 - Math.exp(-dt * (j > 1 ? 9 : 4))) });
      out.push({ mesh: c.mesh, sk, opt: { ...c.opt, ease: loosen('t' + k, EZ[q.to.pose] == null ? 1 : EZ[q.to.pose], dt, 6), feel: F[k], eye: at ? E[k] : null, say: WHO[TB.say] === k ? 1 : 0 }, mirror: true, skirt: c.mesh === 'bal' ? cl_ : null, tail: c.mesh === 'rob' && k === 'her' ? cl_ : null }) }
    TB.job = job; TB.all = all; Stage.render(w, null, { first: true, x: x0, t, erupt: 0, people: out, props: Object.keys(all).filter(k => TB.st[k].to.pose === 'phone' && TB.st[k].hw > .5).map(k => { const J = all[k].J, H = all[k].O.head, h = J.hF, d = [0, 1, 2].reduce((v, i) => v + (h[i] - H.o[i]) * H.x[i], 0), g = d < 0 ? -1 : 1, at = (x, y, z) => [0, 1, 2].map(i => H.o[i] + H.x[i] * x * g + H.y[i] * y + H.z[i] * z); return { k: 'handset', p: at(.088, .0, .012), q: at(.040, -.095, .098), o: H.x.map(v => v * g) } }) }); return w;
  }
  const flakes = Array.from({ length: 150 }, () => [Math.random() * 12 - 6, Math.random() * 7, Math.random() * 6 - 3.2, Math.random() * 7, .010 + Math.random() * .016]);
  function snow(c, dt, x0) { if (!TB.snow) return; c.fillStyle = '#eef3ff'; for (const f of flakes) { f[1] -= dt * (.55 + f[4] * 12); f[0] += Math.sin(f[3] + f[1] * 1.6) * dt * .22; if (f[1] < 0) { f[1] += 7 } const wx = x0 + ((f[0] + 600 - x0) % 12) - 6, [x, y, k] = P2(wx, f[1], f[2]), r = f[4] * V.s * k; if (r > 6 || x < -20 || x > V.w + 20) continue; c.globalAlpha = Math.min(.85, .5 + k * .2); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() } c.globalAlpha = 1 }

  function title(c, w, a) { if (a <= 0) return; c.globalAlpha = a; c.textAlign = 'center'; c.font = `500 ${Math.min(V.w * .3, V.h * .2)}px "Bodoni Moda",Didot,"Times New Roman",serif`; c.fillStyle = pal(w).ink; c.save(); c.shadowColor = 'rgba(48,8,34,.62)'; c.shadowBlur = V.w * .07; c.lineWidth = Math.max(1, V.w * .0032); c.strokeStyle = pal(w).ink; c.lineJoin = 'round'; c.fillText('Style', V.w / 2, V.h * .17); c.shadowBlur = V.w * .02; c.strokeText('Style', V.w / 2, V.h * .17); c.shadowColor = 'transparent'; c.fillText('Style', V.w / 2, V.h * .17); c.restore(); c.globalAlpha = 1 }
  function mark(c, m, w, live, sure, tm) {
    if (!live && (m.turn || m.hold || m.by)) return;
    const [x, y, k] = P2(m.x, m.y), s = V.s * k, foe = w && m.who >= 0 && !m.nap, r = (m.who < 0 ? .13 : .15) * s, pul = 1 + Math.sin(tm * 4) * .06; c.globalAlpha = live ? 1 : .35;
    if (foe) { // a person, not a target: two quiet brackets, and how much fight is left in them
      if (live) { c.strokeStyle = pal(w).mark; c.lineWidth = sure ? 5 : 3; c.lineCap = 'round'; for (const a of [-.6, Math.PI - .6]) { c.beginPath(); c.arc(x, y, r * 1.15 * pul, a, a + 1.2); c.stroke() } if (m.hp != null) { const Y = y - r * 1.8, X = q => x - 24 + 48 * Math.max(0, Math.min(1, q)), bar = (a, b, col, lw) => { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(X(a), Y); c.lineTo(X(b), Y); c.stroke() }; bar(0, 1, 'rgba(59,34,48,.85)', 10); if (m.hp > .02) bar(0, m.hp, '#ff6a4d', 6); if (m.to != null && m.to < m.hp - .01) { c.globalAlpha = .55 + .45 * Math.sin(tm * 9); bar(m.to, m.hp, '#fff4e0', 6) } } /* the pale part is what this move will take */ } c.globalAlpha = 1; return }
    if (m.via === 'soft') { // a place on the floor that wants to be landed on like snow
      const [fx, fy, fk] = P2(m.x, .01), R = .40 * V.s * fk; c.save(); c.translate(fx, fy); c.scale(1, .34); for (let i = 0; i < 3; i++) { const u = (tm * .35 + i / 3) % 1; c.globalAlpha = (1 - u) * .8; c.strokeStyle = pal(w).mark; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R * (.25 + u), 0, TAU); c.stroke() } c.globalAlpha = 1; c.lineWidth = sure ? 8 : 4; c.strokeStyle = pal(w).mark; c.beginPath(); c.arc(0, 0, R * .30, 0, TAU); c.stroke(); c.restore();
      c.font = '500 15px Jost,system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = pal(w).ink; c.fillText('Land softly', fx, fy + R * .62 + 12); c.globalAlpha = 1; return }
    if (m.who < 0 && !m.turn && !m.by) { const [tx, ty] = P2(m.x, 7); c.strokeStyle = w ? 'rgba(90,50,40,.35)' : 'rgba(255,226,168,.30)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y - r * .5); c.stroke() }
    if (m.turn) { const [fx, fy, fk] = P2(m.x, .01), n = Math.min(1, (m.spun || 0) / (m.turn * 6.1)), R = .46 * V.s * fk; c.save(); c.translate(fx, fy); c.scale(1, .34); c.lineWidth = 4; c.strokeStyle = w ? 'rgba(217,72,47,.4)' : 'rgba(255,226,168,.42)'; c.beginPath(); c.arc(0, 0, R * pul, 0, TAU); c.stroke(); c.lineWidth = 10; c.strokeStyle = pal(w).mark; c.beginPath(); c.arc(0, 0, R * pul, -1.57, -1.57 + TAU * n); c.stroke(); c.restore(); c.globalAlpha = 1; return }
    if (m.by && live) { c.font = '500 14px Jost,system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = pal(w).ink; c.fillText(m.nap ? 'Asleep' : m.via === 'desk' ? 'Over' : m.via === 'gate' ? 'Under' : !m.by.length ? 'Take it' : m.by[0][0] === 't' ? 'Foot' : 'Hips', x, y + r * 2.6) }
    if (m.hold && live) { c.lineWidth = 6; c.strokeStyle = w ? 'rgba(217,72,47,.25)' : 'rgba(255,226,168,.25)'; c.beginPath(); c.arc(x, y, r * 1.75, 0, TAU); c.stroke(); c.strokeStyle = pal(w).mark; c.lineCap = 'round'; if (m.p) { c.beginPath(); c.arc(x, y, r * 1.75, -1.57, -1.57 + TAU * m.p / m.hold); c.stroke() } }
    const g = c.createRadialGradient(x, y, 0, x, y, r * 2.8); g.addColorStop(0, w ? 'rgba(255,236,200,.95)' : 'rgba(255,240,205,.95)'); g.addColorStop(.25, w ? 'rgba(240,120,80,.55)' : 'rgba(255,214,150,.55)'); g.addColorStop(1, 'rgba(255,190,130,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.8, 0, TAU); c.fill();
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, r * .34 * pul, 0, TAU); c.fill(); if (live) { c.strokeStyle = pal(w).mark; c.lineWidth = sure ? 5 : 2; c.beginPath(); c.arc(x, y, r * pul * (sure ? 1.15 : 1), 0, TAU); c.stroke() } c.globalAlpha = 1;
  }

  // ---- petals, banknotes, bursts: they fall through the room, not across the glass ----
  const bits = [], rings = [];
  function burst(x, y, vx, vy, n, hard, plain) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, b = Math.random() * 2 - 1, q = 1 + Math.random() * 3; bits.push({ x, y, z: b * .1, vx: Math.cos(a) * q + vx * .3, vy: Math.sin(a) * q + vy * .2 + 1.2, vz: b * 2.4, r: Math.random() * TAU, w: (Math.random() - .5) * 9, l: 1.8 + Math.random() * 1.8, s: .024 + Math.random() * .03 }) } if (!plain) rings.push({ x, y, t: 0, hard }); if (bits.length > 240) bits.splice(0, bits.length - 240) }
  function stepBits(dt) { for (const b of bits) { const d = 1 - 1.5 * dt; b.vy -= 2.6 * dt; b.vx *= d; b.vy *= d; b.vz *= d; b.x += b.vx * dt + Math.sin(b.r) * dt * .3; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.w * dt; b.l -= dt; if (b.y < .01) { b.y = .01; b.vx *= .8; b.vz *= .8; b.w = 0 } } for (let i = bits.length - 1; i >= 0; i--) if (bits[i].l <= 0) bits.splice(i, 1); for (const r of rings) r.t += dt * 2.6; while (rings.length && rings[0].t > 1) rings.shift() }
  function drawBits(c, w) {
    for (const b of bits) { const [x, y, k] = P2(b.x, b.y, b.z), q = b.s * V.s * k, f = Math.cos(b.r * 1.6); c.save(); c.translate(x, y); c.rotate(b.r); c.globalAlpha = Math.min(1, b.l * 2); if (w) { c.fillStyle = b.s > .043 ? '#d98a5a' : '#fff3dd'; c.fillRect(-q, -q * .5 * f, q * 2, q * f) } else { c.fillStyle = b.s > .043 ? '#ffd9c2' : '#e9687a'; c.beginPath(); c.ellipse(0, 0, q, q * .55 * Math.abs(f) + .6, 0, 0, TAU); c.fill() } c.restore() }
    for (const r of rings) { const k = 1 - r.t, [x, y] = P2(r.x, r.y), s = V.s; c.globalAlpha = k; c.strokeStyle = pal(w).mark; c.lineWidth = (r.hard ? 9 : 4) * k; c.beginPath(); c.arc(x, y, (.1 + (1 - k * k) * (r.hard ? .55 : .4)) * s, 0, TAU); c.stroke(); if (r.hard) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r.x * 9, q = (.16 + (1 - k * k) * .5) * s; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); c.lineTo(x + Math.cos(a) * (q + .22 * s * k), y + Math.sin(a) * (q + .22 * s * k)); c.stroke() } } c.globalAlpha = 1;
  }
  const LOOKS = [['bal', {}], ['rob', {}], ...HIM.map(o => ['man', o]), ['man', CAST.dov().opt], ['old', OLD], ...GUARD.map(o => ['man', o]), ...CORPS.map(o => ['bal', o])].slice(0, 12);
  return { TP, WT, EZ, LOOKS, direct, feel, tableau, tableauCam, snow, TB, load, V, P2, PAL, scene, title, mark, burst, stepBits, drawBits, get hero() { return heroSk } };
})();
