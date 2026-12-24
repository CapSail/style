if(typeof document!=='undefined'&&!document.querySelector('meta[name=style-build]')){window.stop();document.body.innerHTML='<p style="position:fixed;inset:0;margin:0;display:grid;place-content:center;text-align:center;padding:24px;background:#1c0a1f;color:#ffe9d2;font:20px/1.4 sans-serif">Getting the test version. About 20 MB, just this once.</p>';navigator.serviceWorker.register('sw.js').then(r=>{const w=r.installing||r.waiting||r.active,go=()=>w.state==='activated'?location.reload():w.state==='redundant'&&(document.body.firstChild.textContent='The download was interrupted. Close this page and open it again.');w.addEventListener('statechange',go);go()});throw new Error('switching to the test version')}
// STYLE: the body, the room and time. Pure and deterministic, no drawing here.
// Units are metres and seconds. y is up, floor is 0. Angles: 0 hangs down, positive swings forward.
const Sim = (() => {
  const G = 9.81, DT = 1 / 120, TH = .44, SH = .43, FT = .15, TO = .46, UA = .28, FA = .33, HEAD = .25, NECK = .52;
  const STAND = .9, ANK = .045, D = Math.PI / 180, LEG = TH + SH - .004;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a };
  // near leg, far leg, near arm, far arm
  const HN = 0, KN = 1, PN = 2, HF = 3, KF = 4, PF = 5, SN = 6, EN = 7, SF = 8, EF = 9, NK = 10;
  const KS = [150, 185, 210, 150, 185, 210, 140, 105, 140, 105, 90], KD = [21.5, 24, 25, 21.5, 24, 25, 19.5, 14.5, 19.5, 14.5, 17];
  const PW = [330, 520, 420, 330, 520, 420, 420, 620, 420, 620, 160], SP = [13, 21, 16, 13, 21, 16, 16, 24, 16, 24, 7];
  const REST = [6, 8, 0, -6, 6, 0, 38, 28, -30, 22, 0].map(v => v * D);
  const deg = o => o.map(v => v * D);
  // nobody waiting in a bank stands like a dancer: arms hang close, one knee soft
  const EASY = deg([-3, 3, 0, 9, 17, 0, 9, 40, -6, 30, 2]), WAIT = deg([-4, 4, 0, 10, 18, 0, 4, 28, -8, 24, 0]);
  // One pose list serves both lives: the dancer's line is the fighter's line.
  const POSES = {
    offer: deg([14, 10, 0, -14, 6, 0, 92, 4, -48, 14, 0]),
    guard: deg([18, 24, 0, -16, 20, 0, 48, 104, 34, 112, 4]),
    high: deg([10, 6, 0, -22, 6, 30, 158, 20, 118, 30, -6]),
    lunge: deg([48, 52, 0, -34, 6, 30, 100, 10, -78, 8, 0]),
    kick: deg([98, 6, 70, -4, 8, 0, 72, 20, -70, 14, -4]),
    passe: deg([72, 122, 70, -2, 4, 0, 120, 50, 128, 46, 0]),
    back: deg([-2, 6, 0, -88, 8, 70, 118, 8, -52, 8, 4]),
    leap: deg([82, 6, 75, -72, 8, 75, 74, 8, 142, 14, -6]),
  };
  // on the stage every one of them holds out one hand to be taken, and only one: the other arm is out of the way behind her
  const DANCE = { ...POSES, high: deg([10, 6, 0, -22, 6, 30, 126, 14, -46, 16, -6]), passe: deg([72, 122, 70, -2, 4, 0, 108, 14, -40, 24, 0]) };
  const v2 = (x, y) => ({ x, y });

  // ab: how far each limb opens sideways, out of the plane she travels in (near leg, far leg, near arm, far arm)
  const FLAT = [0, 0, 0, 0];
  function fk(x, y, rot, lean, a, dir = 1, ab = FLAT) {
    const R = rot + lean, up = v2(Math.sin(R), Math.cos(R)), pel = v2(x, y);
    const add = (p, q, l) => v2(p.x + Math.sin(q) * l * dir, p.y - Math.cos(q) * l);
    const ch = v2(x + up.x * TO * dir, y + up.y * TO), HR = R + a[NK];
    const hn = R + a[NK] * NECK, hd = v2(ch.x + Math.sin(hn) * HEAD * dir, ch.y + Math.cos(hn) * HEAD); // a neck is seven bones and a skull that nods on top: about half the bend is low in the neck, the rest is up under the ears. Hinged only at the bottom she looks like a turtle
    const leg = i => {
      const c = Math.cos(ab[i / 3]), k = add(pel, a[i] - rot, TH * c), s = a[i] - a[i + 1] - rot, n = add(k, s, SH * c);
      return [k, n, add(n, s + Math.PI / 2 - a[i + 2], FT)];
    };
    const arm = i => { const c = Math.cos(ab[i / 2 - 1]), e = add(ch, a[i] - R, UA * c); return [e, add(e, a[i] + a[i + 1] - R, FA * c)] };
    const [kN, aN, tN] = leg(0), [kF, aF, tF] = leg(3), [eN, hN] = arm(6), [eF, hF] = arm(8);
    return { pel, ch, hd, kN, aN, tN, kF, aF, tF, eN, hN, eF, hF, R, HR, dir };
  }
  const KEYS = ['pel', 'ch', 'hd', 'kN', 'aN', 'tN', 'kF', 'aF', 'tF', 'eN', 'hN', 'eF', 'hF'];

  const ease = u => u * u * (3 - 2 * u);
  function ik(dx, dy, u, l, sign) { // sign +1: joint leads (knee), -1: joint trails (elbow)
    const d = clamp(Math.hypot(dx, dy), Math.abs(u - l) + .06, u + l - .002), phi = Math.atan2(dx, -dy);
    const A = Math.acos(clamp((u * u + d * d - l * l) / (2 * u * d), -1, 1));
    const B = Math.PI - Math.acos(clamp((u * u + l * l - d * d) / (2 * u * l), -1, 1));
    return [phi + sign * A, B];
  }
  const pts = h => { const P = fk(h.x, h.y, h.rot, h.lean, h.a, h.dir || 1, h.ab); P.yaw = h.yaw || 0; P.tw = h.tw || 0; P.ab = h.ab.slice(); return P };

  // Put a leg on a toe position. The heel rises on its own when the hips are too high: demi, then pointe.
  function plantLeg(h, i, tx, ty, lift) {
    const o = i * 3; let f = lift, ax, ay, d;
    for (; ; f += 4 * D) {
      ax = tx - FT * Math.cos(f); ay = ty + ANK * (1 - f / 1.6) + FT * Math.sin(f);
      d = Math.hypot(ax - h.x, ay - h.y);
      if (f > 82 * D) break; if (d > LEG) continue;
      const [q_, k_] = ik(ax - h.x, ay - h.y, TH, SH, 1); if (q_ - k_ + h.rot * 0 + f > -.60 || f > 62 * D) break; // an ankle folds 35 degrees; past that the heel comes up
    }
    for (let j = 0; j < 3 && f > lift + .5 * D; j++) { // the heel rises smoothly, not in notches
      const g = f - D, bx = tx - FT * Math.cos(g), by = ty + ANK * (1 - g / 1.6) + FT * Math.sin(g), e = Math.hypot(bx - h.x, by - h.y); if (e > LEG) break;
      const [q_, k_] = ik(bx - h.x, by - h.y, TH, SH, 1); if (q_ - k_ + g <= -.60) break; f = g; ax = bx; ay = by; d = e;
    }
    const [q, k] = ik(ax - h.x, ay - h.y, TH, SH, 1), hip = v => wrap(v - .42) + .42, old = [hip(h.a[o]), h.a[o + 1], h.a[o + 2]]; // a hip has a front and a back and nothing in between overhead: a raised leg always comes down the way it went up
    // a joint can only turn so fast, so a landing blends in instead of popping
    const go = (was, to) => was + clamp(to - was, h.gait ? -.19 : -.14, h.gait ? .19 : .14), want = [clamp(hip(q + h.rot), -1.75, 2.65), k, clamp((q - k) + f, -.75, 1.5)], pt = h.pt[i];
    for (let j = 0; j < 3; j++) { // whatever the leg was doing is carried into the step and melts away: no joint ever starts or stops dead
      const n = o + j, jump = pt ? pt[j] - want[j] : old[j] - want[j]; if (!pt) { h.of[n] = jump; h.ov[n] = h.v[n] } else if (Math.abs(jump) > (h.gait ? .1 : .05)) h.of[n] += jump;
      const W = h.gait ? 44 : 30; h.ov[n] += (-W * W * h.of[n] - 2 * W * h.ov[n]) * DT; h.of[n] += h.ov[n] * DT;
      h.a[n] = go(old[j], want[j] + h.of[n]);
    }
    h.pt[i] = want; if (h.a[o + 1] < 0) h.a[o + 1] = 0;
    for (let j = 0; j < 3; j++) h.v[o + j] = clamp((h.a[o + j] - old[j]) / DT, -14, 14);
    return d - LEG;
  }

  // Everyone else on the floor has a body too: joints, a lean, a state of mind.
  const freshWho = (w, bank) => ({ a: (w.nap && bank !== 0 && w.life !== 0 ? NAP : bank && w.pose !== 'offer' ? WAIT : (bank ? POSES : DANCE)[w.pose]).slice(), v: REST.map(() => 0), lean: 0, st: 'idle', stT: 0, hp: w.tough || 1, vx: 0, ph: 0, n: 0, last: -9, hitT: -1, rag: null, next: w.shoot ? 1e9 : 0 });
  const palm = (Q, d) => (Q.hN.x - Q.hF.x) * d > 0 ? Q.hN : Q.hF; // the hand she holds out
  function whoPts(w) { const Q = fk(w.x, 0, 0, w.lean, w.a, w.dir), lo = Math.min(Q.tN.y, Q.tF.y, Q.aN.y - ANK, Q.aF.y - ANK); return fk(w.x, -lo, 0, w.lean, w.a, w.dir) }
  function make(take) {
    return {
      strict: take.strict || false, opt: take.opt || null, fl: take.flip || 'always', mood: take.mood || null, sore: take.sore || 0, acts: take.acts || null, part: take.part || null, pals: take.pals || [], np: 1, home: take.world || 0, pal: take.pal != null ? makePal(take.pal, take.stay) : null, obs: (take.obs || []).map(o => ({ ...o })), t: 0, mir: 1, world: take.world || 0, g: 0, hits: 0, done: -1, ev: [], bul: [], things: (take.things || []).map(q => ({ vx: 0, vy: 0, by: -1, fly: 0, ...q })), marks: take.marks.map(m => ({ ...m, hit: false })),
      who: take.who.map(w => ({ ...w, ...freshWho(w) })), groups: take.groups,
      h: {
        pt: [null, null], of: [0, 0, 0, 0, 0, 0], ov: [0, 0, 0, 0, 0, 0], hx: 0, hy: STAND, dir: 1, about: 0, x: 0, y: STAND, vx: 0, vy: 0, rot: 0, L: 0, lean: 0, lv: 0, lt: 0, low: 0, tx: 0, ty: STAND, a: (take.world === 1 ? EASY : REST).slice(), v: REST.map(() => 0), t: (take.world === 1 ? EASY : REST).slice(), e: (take.world === 1 ? EASY : REST).slice(),
        grip: [null, null], will: [null, null], vault: null, ev: REST.map(() => 0), pir: null, ground: true, launch: null, deep: 0, dead: -1, rag: null, air: 0, user: [0, 0, 0, 0], aim: [null, null, null, null], str: [null, null, null, null], strain: [0, 0, 0, 0], ab: [0, 0, 0, 0], abt: [0, 0, 0, 0], yaw: 0, tw: 0, twt: 0, twv: 0, turn: 0, tip: 0, hold: 0, hurt: 0, hurtT: -9,
        feet: (P => [{ m: 'pin', x: P.tN.x }, { m: 'pin', x: P.tF.x }])(fk(0, STAND, 0, 0, take.world === 1 ? EASY : REST))
      }
    };
  }
  const cloneRag = r => r && { ...r, p: r.p.map(q => ({ ...q })) };
  function clone(S, light) {
    const h = S.h;
    return {
      pal: S.pal && { ...S.pal, a: S.pal.a.slice(), v: S.pal.v.slice() }, t: S.t, mir: S.mir, strict: S.strict, opt: S.opt, fl: S.fl, mood: S.mood, sore: S.sore, acts: S.acts, part: S.part, pals: S.pals, np: S.np, home: S.home, world: S.world, g: S.g, T: S.T, gt: S.gt, t0: S.t0, hits: S.hits, done: S.done, ev: [], groups: S.groups,
      bul: S.bul.map(b => ({ ...b })), things: S.things.map(q => ({ ...q })), marks: S.marks.map(m => ({ ...m })), obs: S.obs.map(o => ({ ...o })),
      tok: S.tok, who: S.who.map(w => ({ ...w, a: w.a.slice(), v: w.v.slice(), rag: light ? null : cloneRag(w.rag) })),
      h: { ...h, pt: h.pt.slice(), of: h.of.slice(), ov: h.ov.slice(), a: h.a.slice(), v: h.v.slice(), t: h.t.slice(), e: h.e.slice(), ev: h.ev.slice(), pir: h.pir && { ...h.pir }, grip: h.grip.map(q => q && { ...q }), will: h.will.map(q => q && { ...q }), vault: h.vault && { ...h.vault }, user: h.user.slice(), aim: h.aim.map(q => q && { ...q }), ab: h.ab.slice(), abt: h.abt.slice(), str: h.str.map(q => q && { ...q }), strain: h.strain.slice(), launch: h.launch && { ...h.launch }, way: h.way && { ...h.way }, gait: h.gait && { ...h.gait }, feet: h.feet.map(f => ({ ...f })), rag: light ? null : cloneRag(h.rag) }
    };
  }

  const LINKS = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [0, 6], [6, 7], [7, 8], [1, 9], [9, 10], [1, 11], [11, 12], [0, 2]];
  function ragdoll(P, vx, vy, hitAt) {
    const p = KEYS.map(k => {
      const q = P[k], near = hitAt ? Math.exp(-(((q.x - hitAt.x) ** 2) + ((q.y - hitAt.y) ** 2)) * 2.2) : 1;
      const f = .45 + .75 * near;
      return { x: q.x, y: q.y, ox: q.x - vx * f * DT, oy: q.y - vy * f * DT };
    });
    p.len = LINKS.map(([a, b]) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y));
    return { p, len: p.len, dir: P.dir || 1 };
  }
  // a limp body still has joints: [a, b, c, middle, half range] of the bend at b, in degrees, forward positive
  const JOINTS = [[1, 0, 3, 45, 80], [1, 0, 6, 45, 80], [0, 3, 4, -69, 69], [0, 6, 7, -69, 69], [3, 4, 5, 62, 46], [6, 7, 8, 62, 46], [0, 1, 2, 0, 42], [0, 1, 9, 62, 120], [0, 1, 11, 62, 120], [1, 9, 10, 72, 72], [1, 11, 12, 72, 72]];
  function joints(p, dir) {
    const an = (a, b) => Math.atan2((b.x - a.x) * dir, a.y - b.y), turn = (q, b, d) => { const x = (q.x - b.x) * dir, y = q.y - b.y, c = Math.cos(d), s = Math.sin(d); q.x = b.x + (x * c - y * s) * dir; q.y = b.y + x * s + y * c };
    for (const [i, j, k, mid, half] of JOINTS) {
      const a = p[i], b = p[j], c = p[k], base = i === 0 && j === 1 && k > 2 ? an(b, a) : an(a, b), r = wrap(an(b, c) - base - mid * D), e = r > half * D ? r - half * D : r < -half * D ? r + half * D : 0;
      if (e) { turn(c, b, -e * .22); turn(a, b, e * .08) }
    }
  }
  const boxes = (S, x) => S.world === 1 ? S.obs.filter(o => o.k === 'desk').map(o => ({ x: o.x, w: o.w, h: o.h, s: x < o.x ? -1 : 1 })) : null;
  function stepRag(r) {
    const p = r.p;
    if (!r.len) r.len = [TO, HEAD, TH, SH, FT, TH, SH, FT, UA, FA, UA, FA, TO + HEAD];
    for (const q of p) {
      let vx = clamp((q.x - q.ox) * .9985, -7 * DT, 7 * DT), vy = clamp((q.y - q.oy) * .9985, -9 * DT, 2.6 * DT); /* being pushed out of a desk is not being thrown by it */
      if (q.y < .05) vx *= .9;
      q.ox = q.x; q.oy = q.y; q.x += vx; q.y += vy - G * DT * DT;
    }
    if (r.top == null) r.top = p.reduce((s, q) => s + q.oy, 0) / p.length + .30;
    joints(p, r.dir || 1);
    for (let n = 0; n < 7; n++) {
      LINKS.forEach(([i, j], k) => {
        const a = p[i], b = p[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
        if (k === 12 && d > r.len[k] * .86) return;
        const s = (d - r.len[k] * (k === 12 ? .86 : 1)) / d * .5;
        a.x += dx * s; a.y += dy * s; b.x -= dx * s; b.y -= dy * s;
      });
      p.forEach((q, i) => { const f = i === 2 ? .11 : i < 2 ? .08 : .035; if (q.y < f) q.y = f });
      if (r.box) for (const b of r.box) for (const [i, q] of p.entries()) { const m = i < 3 ? .12 : .05, d = b.w / 2 + m - Math.abs(q.x - b.x); if (d <= 0 || q.y >= b.h + m) continue; if (b.h + m - q.y < Math.min(d, .16)) { q.y = b.h + m; q.oy = Math.max(q.oy, q.y) } else { q.x = b.x + b.s * (b.w / 2 + m); q.ox = q.x } } // he slumps against a desk, never through it
    }
    const high = p.reduce((s, q) => s + q.y, 0) / p.length - r.top; if (high > 0) for (const q of p) { q.y -= high; q.oy = Math.max(q.oy - high, q.y) } // the middle of a body rises only as far as it was thrown
  }
  const ragPts = (r, dir) => {
    const o = { dir }; KEYS.forEach((k, i) => o[k] = v2(r.p[i].x, r.p[i].y));
    o.R = Math.atan2((o.ch.x - o.pel.x) * dir, o.ch.y - o.pel.y); o.HR = Math.atan2((o.hd.x - o.ch.x) * dir, o.hd.y - o.ch.y);
    return o;
  };

  // ---- what a thumb can ask for ----
  // Real ranges, in degrees. Past them she strains, and past that she has to move something else.
  const LIM = { back: -92, front: 140, shBack: -62, shUp: 186, elbow: 145, knee: 140 };
  // Asleep on his feet: no fighter, nothing to walk into. A hand on his shoulder and he sits down; walk by and he dreams on; land hard near him and he is awake
  const NAP = deg([6, 12, 0, -5, 7, 0, 10, 26, 4, 30, 40]), NAPL = .10, napPts = w => fk(w.x, STAND, 0, NAPL, NAP, w.dir);
  function sleeping(S, w, m, P) {
    const Q = whoPts(w); if (S.h.ground && (S.h.x - w.x) * S.mir > .62) { w.nap = 2; strike(S, null, m, 0, 1.2, false); return } // she went by and he never knew
    for (const k of ['hN', 'hF']) if (S.h.user[k === 'hN' ? 2 : 3] && Math.hypot(P[k].x - m.x, P[k].y - m.y) < .25 || S.h.user[k === 'hN' ? 2 : 3] && segD(P[k], Q.ch, Q.pel) < .15) { w.nap = 0; S.zone = 'hush'; strike(S, w, m, 0, 0, false); w.hush = 1; return }
    for (const k of ['tN', 'tF']) if (S.h.user[k === 'tN' ? 0 : 1] && Math.min(Math.hypot(P[k].x - Q.hd.x, P[k].y - Q.hd.y) - .03, segD(P[k], Q.ch, Q.pel)) < .17) { w.nap = 0; S.zone = 'body'; strike(S, w, m, S.h.vx + Math.sign(w.x - S.h.x) * S.mir * 2, .5, false); return } // not kind, but it works
  }
  function heard(S, x, loud) { // how a landing sounds: 0 is snow, 1 is a dropped trunk
    for (const m of S.marks) if (m.via === 'soft' && !m.hit && m.g === S.g && (m.part == null || m.part === S.part[S.g]) && Math.abs(m.x - x) < .85) { if (loud < .5) strike(S, null, m, 0, 1.2, false); else S.ev.push(['loud', x, loud]) }
    if (S.world && loud >= .5) S.who.forEach((w, i) => { if (w.nap !== 1 || w.hitT >= 0 || w.g > S.g + 1 || gone(S, w) || Math.abs(w.x - x) > 2.6) return; w.nap = 0; w.next = S.t + 1.2; const m = S.marks.find(m => m.who === i); if (m) { m.by = null; m.nap = 0; m.y = whoPts(w).hd.y } S.ev.push(['woke', w.x, loud]) });
  }
  const away = (S, w) => !!w.nap || gone(S, w), gone = (S, w) => w.life != null && (w.life !== S.world || (w.part != null && S.part && w.part !== S.part[Math.min(S.g, S.groups - 1)])); // someone who belongs to her other life is simply not in this room
  const foeNear = (S, x, y) => S.world === 1 && S.who.some(w => w.hitT < 0 && !away(S, w) && Math.abs(w.x - (S.h.half && S.h.mx != null ? 2 * S.h.mx - x : x)) < .42 && y > .15 && y < 1.95);
  const GUARD = [54, 112, 40, 118].map(v => v * D);
  const rival = S => S.world !== 1 ? null : S.who.reduce((b, w) => w.hitT < 0 && !w.shoot && !away(S, w) && w.g <= S.g && Math.abs(w.x - S.h.x) < 2.2 && (!b || Math.abs(w.x - S.h.x) < Math.abs(b.x - S.h.x)) ? w : b, null);
  // a blow is the whole body: weight goes in, hips turn over, the other hand stays home
  function commit(S, li, x, y, k) { const h = S.h, f = rival(S); h.aim[li] = { k: k || ['tN', 'tF', 'hN', 'hF'][li], z: y > 1.42 ? 'head' : y > .84 ? 'body' : 'legs', x, y, w: f ? S.who.indexOf(f) : -1, ox: f ? (h.half && h.mx != null ? 2 * h.mx - x : x) - f.x : 0 }; if (!f || !h.ground || h.launch) return; const s0 = Math.sign(f.x - h.x) || 1, s = h.half ? -s0 : s0, rear = li % 2, close = k ? .37 : f.st !== 'idle' && f.st !== 'wind' && f.st !== 'hit' && li > 1 ? .50 : 0; if (close && Math.abs(f.x - h.x) < 1.15) { h.tx = f.x - s0 * close; h.far = true } h.lt = s * (li < 2 ? -.16 : rear ? .20 : .12); h.twt = s * (li < 2 ? .34 : .62) * (rear ? -1 : 1); if (li > 1 && !close) h.tx += s0 * (rear ? .13 : .08); h.ty = Math.min(h.ty, li < 2 ? .89 : y < 1.15 ? .80 : .86) }
  function shoulder(h, i, q) { while (q < -118 * D) q += 2 * Math.PI; while (q > 242 * D) q -= 2 * Math.PI; const c = clamp(q, LIM.shBack * D, LIM.shUp * D); h.strain[2 + i] = Math.abs(q - c); return c }
  function open(h, n, z, d, lo, hi) { const q = Math.atan2(z || 0, Math.max(d, .22)), c = clamp(q, lo, hi); h.abt[n] = c; h.strain[n] = Math.max(h.strain[n], Math.abs(q - c)); return Math.cos(c) }
  function reachHand(S, i, x, y, ghost, z) {
    const h = S.h; let dx = x - ghost.ch.x, dy = y - ghost.ch.y; const co = open(h, 2 + i, z, Math.hypot(dx, dy), -.45, 1.25); dx /= co; dy /= co; const [s, e] = ik(dx, dy, UA, FA, -1), o = 6 + i * 2;
    h.t[o] = shoulder(h, i, s + ghost.R); h.t[o + 1] = clamp(e, 0, LIM.elbow * D); h.user[2 + i] = 1; h.strain[2 + i] += Math.max(0, Math.hypot(dx, dy) - UA - FA);
    const W = h.will[i], f = rival(S);
    if (W && W.k === 'grab') { h.str[2 + i] = { t: 0, k: 1.6 }; const w = S.who[W.i]; if (w && h.ground && !h.launch) { h.tx = w.x - Math.sign(w.x - h.x || 1) * .54; h.ty = .84 } }
    else if (W && W.k === 'throw') h.str[2 + i] = { t: h.grip[i] && h.grip[i].k === 'who' ? .06 : .20, k: 3 }; // drawn back, then let fly
    else if (W && W.k !== 'hit') { }
    else if (foeNear(S, x, y)) { h.str[2 + i] = { t: i ? .11 : .07, k: 3.1 }; commit(S, 2 + i, x, y) } // chambered, then thrown
  }
  // the forearm rides on the upper arm and the shin on the thigh: move the joint and the end goes with it, bent exactly as it was. `end` is a hand or foot placed afterwards: it only turns about that joint
  function reachElbow(S, i, x, y, ghost, bend, end) { const h = S.h, o = 6 + i * 2; h.t[o] = shoulder(h, i, Math.atan2(x - ghost.ch.x, -(y - ghost.ch.y)) + ghost.R); { const q = h.t[o] - ghost.R, ex = ghost.ch.x + Math.sin(q) * UA, ey = ghost.ch.y - Math.cos(q) * UA; let b = bend != null ? bend : h.a[o + 1]; if (end) { b = wrap(Math.atan2(end.x - ex, -(end.y - ey)) - q); if (b < -1.4) b = LIM.elbow * D } h.t[o + 1] = clamp(b, 0, LIM.elbow * D) } h.user[2 + i] = 1; if (foeNear(S, x, y)) { h.str[2 + i] = { t: .07, k: 3 }; commit(S, 2 + i, x, y, i ? 'eF' : 'eN') } }
  function hipTo(h, i, q) { while (q < -150 * D) q += 2 * Math.PI; while (q > 210 * D) q -= 2 * Math.PI; const c = clamp(q, LIM.back * D, LIM.front * D); h.strain[i] = Math.abs(q - c); return c }
  function lift(S, i) { // which leg is she standing on now?
    const h = S.h, F = h.feet[i], O = h.feet[1 - i]; if (!h.ground || h.launch) return;
    F.m = 'free'; if (O.m === 'free') swing(h, 1 - i, h.x + .06); const N = h.feet[1 - i];
    if (h.far) swing(h, 1 - i, h.tx + .07); else h.tx = (N.m === 'swing' ? N.to : N.x) - .07;
  }
  function reachKnee(S, i, x, y, ghost, grounded, bend, end) {
    const h = S.h, o = i * 3, q = hipTo(h, i, Math.atan2(x - ghost.pel.x, -(y - ghost.pel.y)) + (grounded ? 0 : h.rot));
    h.t[o] = q; { const r = grounded ? 0 : h.rot, kx = ghost.pel.x + Math.sin(q - r) * TH, ky = ghost.pel.y - Math.cos(q - r) * TH; let b = bend != null ? bend : clamp(q < 0 ? .5 - q * .5 : q + .12, .1, LIM.knee * D); if (end) { b = wrap(q - r - Math.atan2(end.x - kx, -(end.y - ky))); if (b < -1.4) b = LIM.knee * D } h.t[o + 1] = clamp(b, 0, LIM.knee * D) } h.t[o + 2] = 1.2; h.user[i] = 1; if (foeNear(S, x, y)) { h.str[i] = { t: .07, k: 2.8 }; commit(S, i, x, y, i ? 'kF' : 'kN') } lift(S, i);
  }
  function reachFoot(S, i, x, y, ghost, grounded, z) {
    const h = S.h, o = i * 3; let dx = x - ghost.pel.x, dy = y - ghost.pel.y;
    if (grounded && y < .13) { swing(h, i, clamp(x, ghost.pel.x - .7, ghost.pel.x + .7)); h.strain[i] = Math.max(0, Math.abs(dx) - .7); h.user[i] = 1; return }
    { const co = open(h, i, z, Math.hypot(dx, dy), -.3, 1.15); dx /= co; dy /= co }
    const L2 = SH + FT * .93, [q, k] = ik(dx, dy, TH, L2, 1);
    h.t[o] = hipTo(h, i, q + (grounded ? 0 : h.rot)); h.t[o + 1] = clamp(k, 0, LIM.knee * D); h.t[o + 2] = 76 * D; h.user[i] = 1; h.strain[i] += Math.max(0, Math.hypot(dx, dy) - TH - L2);
    const big = Math.abs(h.t[o]) > .75; // a kick is thrown from the knee. A developpe is unfolded from it.
    h.str[i] = foeNear(S, x, y) ? (commit(S, i, x, y), { t: .12, k: 3.1 }) : S.world === 0 && big && h.ground ? { t: .13, k: 1.7, soft: 1 } : null;
    if (h.ground && !h.launch) {
      // port de bras: arms you haven't placed answer the leg. On stage she also rises over the standing foot.
      const behind = h.t[o] < -.25, high = h.t[o] > .9, arm = (n, s, e) => { if (!h.user[2 + n]) { h.t[6 + n * 2] = s * D; h.t[7 + n * 2] = e * D } };
      if (rival(S)) { arm(i, 28, 96); arm(1 - i, 52, 108) } else if (S.world === 1 && (behind || high)) { arm(i, behind ? 46 : -34, 82); arm(1 - i, behind ? -36 : 52, 78) /* alone, she runs and vaults: elbows bent, arms against the legs */ } else if (behind) { arm(i, -58, 8); arm(1 - i, 104, 6) } else if (high) { arm(i, -54, 10); arm(1 - i, 146, 22) }
      if (S.world === 0 && (behind || high) && h.ty > .85) h.ty = Math.max(h.ty, .985);
      lift(S, i);
    }
  }
  function turnBy(S, n) { // a pirouette on stage, a spinning strike in the other life
    const h = S.h; n = clamp(Math.round(n * 2) / 2, -60, 60); if (!n) return; h.half = Math.abs(n * 2) % 2; if (!h.turn) h.spun = h.spun0 = 0; h.pir = null; h.turn = n * 2 * Math.PI - wrap(h.yaw); /* whatever she had begun, she always finishes square */
    if (h.half && Math.abs(n) < 1) { if (h.ground && !h.launch) { swing(h, 1, h.x + .10); h.ty = Math.max(h.ty, Math.min(.96, STAND + .02)) } return } // about face: she steps round, nothing more
    const legs = !h.user[0] && !h.user[1], arms = [!h.user[2], !h.user[3]];
    if (h.ground && !h.launch) { // nobody spins from nothing: she sinks and winds the other way, pushes, gathers in to go faster, and opens to stop
      const q = !!rival(S), N = Math.abs(n), p = { a: h.turn, d: Math.sign(n), t: 0, w: q ? .14 : .34, s: Math.min(N, 3) * (q ? .36 : N > 1.6 ? .46 : .52) + Math.max(0, N - 3) * .30 + .22, /* once she is whirling the turns come quicker */ e: q ? .14 : .30, legs, arms, up: false }; p.T = p.w + p.s + p.e; h.pir = p; h.user[1] = legs ? 1 : h.user[1]; h.feet.forEach((f, i) => legs && f.m === 'free' && swing(h, i, h.x + (i ? -.20 : .12))); return
    }
    if (arms[0]) { h.t[SN] = 62 * D; h.t[EN] = 78 * D } if (arms[1]) { h.t[SF] = 66 * D; h.t[EF] = 74 * D }
  }
  // a drag across the floor is a walk, even when the thumb drifts upward on the way. To leap she has to be pulled up as well as along; at something to jump over, or in her partner's arms, a small lift is enough
  function lifts(S, dx, dy) { const h = S.h, s = Math.sign(dx); if (dy <= .17) return false; if (S.pal && S.pal.on) return true; if (S.obs.some(o => o.k !== 'gate' && !o.gone && (o.x - h.x) * s > 0 && Math.abs(o.x - h.x) < Math.abs(dx) + (o.w || .2) / 2 + .5)) return true; return dy > .17 + .17 * Math.abs(dx) }
  function moveHips(S, dx, dy, own) { // own: nobody took hold of her hips, she only leans after a hand or a foot
    const h = S.h; if (!h.ground) return; if (own && h.low) dy = Math.min(dy, 0) + h.low - STAND; const up = lifts(S, dx, dy); if (!up && dy > .05 && Math.abs(dx) > .6) dy = .05;
    h.launch = null; if (!own) h.low = up || STAND + dy > .80 ? 0 : Math.max(.42, STAND + dy);
    if (up) {
      h.launch = { t: 0, vx: clamp(dx * 2.7, -2.7, 3.0), vy: clamp(2.2 + (dy - .17) * 3, 2.2, 3.25) + h.deep * .3 };
      if (S.pal && S.pal.on) { h.launch.vx = clamp(h.launch.vx, -1.2, 1.6); h.launch.vy = clamp(h.launch.vy, 3, 3.9) }
      h.tx = h.x + clamp(dx * .1, -.1, .1); h.ty = .66; prepare(S, h.launch);
    } else { const f_ = rival(S), far = f_ && !((f_.x - h.x) * Math.sign(dx) > 0 && Math.abs(dx) > Math.abs(f_.x - h.x) + .2) || (S.pal && S.pal.on) ? 0 : 1.3; h.tx = h.x + clamp(dx, -1.1 - far, 1.3 + far); /* pull her further and she walks further */ if (!S.world) for (const w of S.who) if (w.hitT < 0 && !away(S, w)) { const e = h.tx - w.x; if (Math.abs(e) < .56 && Math.abs(h.x - w.x) > .3) h.tx = w.x + (Math.abs(h.x - w.x) > .5 ? Math.sign(h.x - w.x) : Math.sign(e) || 1) * .56 } if (S.world) for (const w of S.who) if (w.hitT < 0 && w.g <= S.g && !away(S, w)) { const s = Math.sign(w.x - h.x) || 1; if ((h.tx - h.x) * s > 0 && (h.tx - w.x) * s > -.52 && (h.x - w.x) * s < 0) if ((h.tx - w.x) * s > .12) { h.tx = w.x + s * Math.max(.62, (h.tx - w.x) * s); h.by = S.t + 1.4 } else h.tx = (h.x - w.x) * s > -.52 ? h.x : w.x - s * .52 } /* pulled at him she stops in front of him; pulled past him she slips round behind him */ h.far = Math.abs(dx) > .1; h.ty = clamp(STAND + dy, .42, 1.03); if (Math.abs(dx) > .12) h.feet.forEach((f, i) => f.m === 'free' && swing(h, i, h.tx + .15)) }
  }
  // ---- how she travels. Hips move evenly over feet that stay where they are put; every step is planned before she takes it ----
  // a jump is always prepared: she runs into it if it travels, she sinks, then she pushes. Nobody leaves the floor out of nowhere
  function prepare(S, l) {
    const h = S.h, s = Math.sign(l.vx), quick = !!rival(S), low = clamp((STAND - h.y) / .24, 0, 1), moving = h.vx * s > .9; let a = Math.abs(l.vx) > 1.1 && !(S.pal && S.pal.on) ? (quick ? .22 : .34 + Math.abs(l.vx) * .07) : 0;
    if (S.world === 1) for (const o of S.obs) { const d = (o.x - h.x) * s - (o.w || .2) / 2 - .24; if (o.k !== 'gate' && d > -.3 && d < a + .1) a = Math.max(0, d - .1) }
    if (a < .16) a = 0; const n = !a ? 0 : moving || quick ? 1 : 2, sink = quick ? .20 : .34 - low * .16; l.t = n * (quick ? .2 : .26) + (n ? .08 : sink); l.T = l.t; l.run = a; l.n = n;
  }
  function travel(S, base, T) { // called when every order is in: how long is this walk, and which foot arrives last?
    const h = S.h; h.way = null; S.rest = 0; if (!h.ground) return T; if (h.launch) return h.launch.T + (T - .15);
    const dx = h.tx - h.x, d = Math.abs(dx), foe = rival(S), up = h.feet.findIndex((f, i) => f.m === 'free' && h.user[i] && !(h.turn && !h.half)); if (d < .2 || (h.turn && !h.half) || h.feet.some((f, i) => h.user[i] && f.m === 'swing') || (S.pal && S.pal.on && d < .3)) return T;
    if (up >= 0 && d < .34) return T;
    const n = Math.max(1, Math.round(d / (S.world ? .66 : d > 1.7 ? .52 : .45))), ts = foe ? .29 : S.world ? .33 : d > 1.7 ? .34 : .37, wait = h.half ? .40 : 0; let t = Math.max(T, n * ts + (Math.abs(h.vx) < .3 && !foe ? .08 : 0)); t = Math.round(t / DT) * DT;
    h.way = { x1: h.tx, n, t, up: up >= 0 ? up : -1, foe: !!foe }; if (up >= 0) h.feet = base.h.feet.map(f => ({ ...f, ...(f.m === 'free' ? { m: 'free' } : {}) }));
    S.rest = S.world || foe || up >= 0 || cl_(h) ? 0 : .42; return Math.max(T, wait + t + (up >= 0 ? .36 : 0)); // rest: time to bring her feet together, if nothing follows
  }
  const cl_ = h => h.user[0] || h.user[1]; // a leg she was given to hold is not brought in
  function face(S, x0, x1) { // a walk that would end inside a desk, or on the far side of it, ends in front of it
    if (S.world !== 1) return x1; const s = Math.sign(x1 - x0) || 1; for (const o of S.obs) if (o.k === 'desk') { const x = o.x - s * (o.w / 2 + OB.reach); if ((o.x - x0) * s > 0 && (x1 - x) * s > 0) x1 = (x - x0) * s > 0 ? x : x0 } return x1;
  }
  function setOff(S, x1, T, n, up, vEnd) { // lay the steps out on the floor
    const h = S.h, x0 = h.x, s = Math.sign(x1 - x0) || 1, v0 = clamp(h.vx, -2.6, 2.6), d = x1 - x0, v1 = vEnd != null ? vEnd : d / T * .8, P = pts(h), at = [P.tN.x, P.tF.x];
    let i = h.feet[0].m === 'pin' && h.feet[1].m !== 'pin' ? 1 : h.feet[1].m === 'pin' && h.feet[0].m !== 'pin' ? 0 : (at[0] - at[1]) * s > .03 ? 1 : (at[0] - at[1]) * s < -.03 ? 0 : 1; if (up >= 0 && (i + n - 1) % 2 === up) i ^= 1;
    const g = h.gait = { x0, x1, v0, v1, T, t: 0, n, i, k: -1, up, y0: h.y, vy0: h.vy }; if (h.feet[1 - i].m !== 'pin') h.feet[1 - i] = { m: 'pin', x: at[1 - i], late: Math.max(0, i ? P.tN.y : P.tF.y) }; return g;
  }
  const along = (g, t) => { const T = g.T, u = clamp(t / T, 0, 1), a = u * u, b = a * u; return [(2 * b - 3 * a + 1) * g.x0 + (b - 2 * a + u) * T * g.v0 + (3 * a - 2 * b) * g.x1 + (b - a) * T * g.v1, ((6 * a - 6 * u) * g.x0 + (6 * u - 6 * a) * g.x1) / T + (3 * a - 4 * u + 1) * g.v0 + (3 * a - 2 * u) * g.v1] };
  function walk(S) { // one moment of it: which foot is in the air, and where are the hips
    const h = S.h, g = h.gait, ts = g.T / g.n; g.t += DT; const k = Math.min(g.n - 1, Math.floor((g.t - 1e-6) / ts));
    if (k !== g.k && g.t < g.T) { g.k = k; const i = (g.i + k) % 2, [xe, ve] = along(g, (k + 1) * ts), s = Math.sign(g.x1 - g.x0) || 1; let to = xe + clamp(Math.abs(ve) * ts * .5 + .05, .08, .36) * s; if (g.up >= 0 && k === g.n - 1) to = g.x1 + .06; to -= S.world ? .05 * s : 0; if (g.jump && k === g.n - 1) to = xe + .20 * s; if (h.feet[i].m !== 'swing' || !h.feet[i].gait) { swing(h, i, to); Object.assign(h.feet[i], { gait: 1, T: ts * .94, t: 0, s }) } }
    let [x, v] = along(g, g.t); if (g.stop != null && (x - g.stop) * Math.sign(g.x1 - g.x0) > 0) { x = g.stop; v = 0 } // held is held: the plan never runs on without her
    const q = g.t / ts % 1, bob = (g.jump ? 0 : S.world ? .022 : .010) * -Math.cos(2 * Math.PI * q), base = Math.min(h.ty, g.up >= 0 || h.ty < .86 ? h.ty : S.world ? .875 : .905) - (S.world ? .012 : .004);
    h.vx = (x - h.x) / DT; h.hx = h.tx = x + v * .1; h.x = x; const to = g.jump ? g.y0 + (.68 - g.y0) * ease(clamp((g.t / g.T - .3) / .7, 0, 1)) : base + bob; h.vy += ((to - h.y) * 230 - h.vy * 27) * DT; h.hy = h.y;
    if (g.t >= g.T - 1e-6) { h.gait = null; if (!S.world && !g.jump && g.up < 0 && !h.aim.some(Boolean) && !h.low) { const i = (g.i + g.n) % 2, s = Math.sign(g.x1 - g.x0) || 1; h.tx = h.x + .10 * s; swing(h, i, (h.feet[1 - i].x ?? h.x) - .13 * s); h.feet[i].close = 1 } /* the back foot is drawn in, pointed, and she stands */ if (g.up >= 0) { h.feet[g.up] = { m: 'free' }; h.tx = g.x1; h.hx = h.x } }
  }
  function tiltHead(S, dx) { S.h.t[NK] = clamp(dx * 2.4, -.6, .7) }
  function moveHead(S, dx) {
    const h = S.h;
    if (h.ground && !h.launch) h.lt = clamp(dx * 1.7, -.75, 1.15);
    else if (h.launch) h.launch.spin = clamp(dx * 9, -11, 11);
    else h.spin = clamp(dx * 9, -11, 11);
  }
  function swing(h, i, to) {
    const f = h.feet[i], P = pts(h), q = i ? P.tF : P.tN;
    h.feet[i] = { m: 'swing', fx: q.x, fy: Math.max(0, q.y), to, t: 0, x0: h.x };
    for (let n = i * 3; n < i * 3 + 3; n++) h.ov[n] = clamp(h.ov[n], -7, 7); // she changed her mind mid-step: the old step must not fling the leg past the new one
  }
  function beginTurn(S) {
    const h = S.h, held = [0, 1, 2, 3].map(i => h.user[i] && !h.aim[i] && !h.turn); S.gt = S.g; S.t0 = S.t; h.will = [null, null]; h.user = [0, 0, 0, 0]; h.aim = [null, null, null, null]; h.mx = null; h.spin = 0; h.far = false; h.strain = [0, 0, 0, 0]; h.abt = [0, 0, 0, 0]; h.t[NK] = 0; h.gait = h.way = null; if (h.ground && (h.low || h.ty < STAND) && !(h.soak > 0)) h.ty = tall(h);
    const foe = rival(S); h.twt = 0; h.guard = !!foe; if (foe && h.ground && !h.launch) { // she fights from a stance, not from a line: knees soft, hands home, chin down, feet under her
      GUARD.forEach((q, i) => { if (!held[2 + (i >> 1)]) h.t[6 + i] = q }); /* an arm that was placed stays where it was put */ h.t[NK] = .10; h.ty = Math.min(tall(h), .845); h.lt = .06 * Math.sign(foe.x - h.x); h.feet.forEach((f, i) => { if (f.m === 'free') swing(h, i, h.x + (i ? -.17 : .19)) }) }
    if (S.world && !foe && h.ground && !h.launch) h.feet.forEach((f, i) => f.m === 'free' && swing(h, i, h.x + (i ? -.10 : .13))); // a robber stands on two feet
    if (h.ground) h.tx = h.feet.some(f => f.m === 'free') ? h.tx : h.x + h.vx * .22;
  }
  // the arms she wasn't asked about still belong to the dance: they answer the arm that reaches, frame a raised leg, gather in a plie
  function portDeBras(S, cmd) {
    const h = S.h, m = S.mood || {}, up = m.up || 0, soft = m.soft || 0; if (S.world || !h.ground || h.launch || h.turn) return; const set = (i, s, e) => { if (!h.user[2 + i]) { h.t[6 + i * 2] = clamp(s, -58, 172) * D; h.t[7 + i * 2] = (e + soft) * D } };
    const leg = h.feet[0].m === 'free' ? 0 : h.feet[1].m === 'free' ? 1 : -1, q = leg < 0 ? 0 : h.t[leg * 3], one = h.user[2] ? 0 : h.user[3] ? 1 : -1, a = one < 0 ? 0 : h.t[6 + one * 2] / D; let nod = 0;
    if (one >= 0) { if (a > 60) set(1 - one, -44 - up * .3, 12); else if (a > 15) set(1 - one, one ? 66 : 118 + up, 26); /* the arm nearest the house never crosses her face */ else set(1 - one, 84 + up, 16); nod = a > 120 ? -.14 : a < 30 ? .12 : 0 }
    else if (leg >= 0 && q < -.45) { set(1 - leg, 104 + up, 8); set(leg, -46, 8); nod = -.12 }
    else if (leg >= 0 && q > .55) { set(1, 150 + up, 24); set(0, 62 + up * .3, 14); nod = -.08 }
    else if (cmd.hip && cmd.hip.y < -.1) { set(0, 36, 44); set(1, 30, 46); nod = .20 }
    else if (cmd.hip && Math.abs(cmd.hip.x) > .25) { const o = Math.round(S.t / .66) & 1; set(o, 76 + (o ? up : 0), 18); set(1 - o, -34, 14) }
    else { set(0, 38 + up * .5, 30); set(1, -20, 24); nod = .04 }
    if (!cmd.head) h.t[NK] = nod - (m.back || 0);
  }
  // the last picture. On the stage she opens to the house and holds it; in the other life she just lets her hands down
  function finale(S) {
    const h = S.h; if (!h.ground || h.dead >= 0) return; h.user = [0, 0, 1, 1]; h.guard = false; h.lt = 0; h.low = 0;
    if (S.world) { h.t[SN] = 8 * D; h.t[EN] = 30 * D; h.t[SF] = -6 * D; h.t[EF] = 26 * D; return }
    h.t[SF] = 132 * D; h.t[EF] = 12 * D; h.t[SN] = -52 * D; h.t[EN] = 8 * D; h.abt = [0, 0, .30, .42]; h.t[NK] = -.16; h.ty = .93;
    h.feet.forEach((f, i) => { if (f.m === 'free') swing(h, i, h.x + (i ? -.24 : .10)) });
  }
  const beat = S => S.h.ground ? (S.world ? .5 : .66) : .36; // dance breathes; a robbery does not

  const tall = h => h.low || STAND; // where her hips go home to: up, unless she was put down low. Then she stays there until her hips are moved
  const slice = S => S.T || beat(S); // a walk or a prepared jump takes as long as it takes

  // How long a turn lasts, in one place: the live game, a line of moves planned ahead and the tests all count the same way
  function pace(S, r) { // call after each step; r = { t, T }
    r.t += DT; if (S.ev.some(e => e[0] === 'cross')) r.c = r.t; if (S.h.dead >= 0) return 'dead'; if (S.done >= 0) return 'done';
    if (r.c != null && r.t < r.c + 1.3 && !(S.h.ground && r.t > r.c + 1)) { if (r.t >= r.T - 1e-6) { if (S.h.ground) beginTurn(S); r.T = r.t + .5 } return '' } // crossing: she finishes the move and lands in the new room before anyone takes hold of her
    return r.t >= r.T - 1e-6 ? 'turn' : '';
  }
  function perform(S, T) { const r = { t: 0, T }; for (let i = 0; i < Math.max(1200, T / DT + 600); i++) { step(S); const e = pace(S, r); if (e) return e } return 'turn' } // the same turn, played in no time

  // Turn what the thumb asked for into orders. If a hand or foot can't get there, the rest of her goes too.
  function order(S, cmd) {
    if (S.h.dir > 0) return orderR(S, cmd);
    const B = clone(S, true); mirror(B); const f = q => q && { ...q, x: -q.x }, r = orderR(B, { ...cmd, hip: f(cmd.hip), head: -cmd.head, chest: -(cmd.chest || 0), limb: cmd.limb.map(f), joint: cmd.joint && cmd.joint.map(f) });
    mirror(r.D); if (r.P.end.mir !== r.D.mir) mirror(r.P.end); mP(r.P.ghost); r.P.path = r.P.path.map(q => ({ ...q, x: -q.x })); return r;
  }
  // what a hand can do where it has been put: the first is what it will do unless she is told otherwise
  function offer(S, i, x, y) {
    const h = S.h, g = h.grip[i], out = [];
    if (g && g.k === 'thing') { const far = Math.hypot(x - h.x, y - (h.y + TO)) > .46; return far ? [{ k: 'throw' }, { k: 'keep' }, { k: 'drop' }] : [{ k: 'keep' }, { k: 'throw' }, { k: 'drop' }] }
    if (g && g.k === 'who') return [{ k: 'throw', i: g.i }, { k: 'keep', i: g.i }, { k: 'drop' }];
    S.things.forEach((q, j) => { if (q.w === S.world && q.by < 0 && !q.fly && Math.hypot(q.x - x, q.y - y) < .22) out.push({ k: 'take', i: j }) });
    if (S.world === 1) {
      S.obs.forEach((o, j) => { if (o.k === 'desk' && Math.abs(x - o.x) < o.w / 2 + .10 && Math.abs(y - o.h) < .20) out.push({ k: 'plant', i: j, x: clamp(x, o.x - o.w / 2 + .05, o.x + o.w / 2 - .05) }) });
      S.who.forEach((w, j) => { if (w.hitT < 0 && !away(S, w) && Math.abs(w.x - x) < .34 && y > .75 && y < 1.75) { const near = Math.abs(w.x - h.x) < 1.5; out.push({ k: 'hit', i: j }); if (near) out.push({ k: 'grab', i: j }) } });
    } return out;
  }
  // over a desk with a hand on it. The arm carries part of her: her hips rise and fall slower than in a jump, and the hand does not move until she has gone past it
  function vaultFrom(S, li) {
    const h = S.h, W = h.will[li] || h.grip[li], o = S.obs[W.i], s = Math.sign(o.x - h.x) || 1, edge = o.x - s * (o.w / 2 + .36), run = Math.max(0, (edge - h.x) * s); h.launch = null; h.way = null;
    const n = run < .12 ? 0 : run < .7 ? 1 : 2, a = n ? n * .27 : 0; h.vault = { i: W.i, li, hx: W.x, s, t: 0, a, n, p: .20, T: Math.max(.58, Math.abs(o.x + s * (o.w / 2 + .40) - (n ? edge : h.x)) / 2.55), x0: n ? edge : h.x, x1: o.x + s * (o.w / 2 + .40), run: n > 0, y0: 0, vx: 0 }; h.user[2 + li] = 1; return a + .20 + h.vault.T + .30;
  }
  const holdAt = (h, li, x, y, r) => { const P = pts(h), q = { x: x - P.ch.x, y: y - P.ch.y }, [s, e] = ik(q.x, q.y, UA, FA, -1), o = 6 + li * 2, u = 1 - Math.exp(-(r || 30) * DT), to = [shoulder(h, li, s + P.R), clamp(e, 0, LIM.elbow * D)]; for (let j = 0; j < 2; j++) { const was = h.a[o + j]; h.a[o + j] += (to[j] - was) * u; h.t[o + j] = h.e[o + j] = to[j]; h.ev[o + j] = 0; h.v[o + j] = clamp((h.a[o + j] - was) / DT, -12, 12) } return Math.hypot(q.x, q.y) };
  function stepVault(S) { // true while the desk has her
    const h = S.h, v = h.vault, o = S.obs[v.i]; if (!v) return false; v.t += DT;
    if (v.run) { v.run = false; setOff(S, v.x0, v.a, v.n, -1, 1.5 * v.s).jump = 1 }
    if (v.t < v.a) return false; const t = v.t - v.a;
    if (t < v.p) { // the hand goes down, the knees load
      if (!v.set) { v.set = 1; h.gait = null; h.ty = .80; h.tx = h.x + v.s * .05; h.lt = .34; S.ev.push(['plant', v.hx, o.h]) } holdAt(h, v.li, v.hx, o.h + .02, 22); h.grip[v.li] = { k: 'desk', i: v.i, x: v.hx }; return false }
    const u = (t - v.p) / v.T; if (!v.off) { v.off = 1; v.x0 = h.x; v.y0 = h.y; h.ground = false; h.push = 0; h.air = 0; h.flipped = true; h.L = 0; h.launch = null; S.ev.push(['leap']) }
    const H = o.h + .33 - (v.y0 + .92) / 2, e = u * (1 + .25 * (1 - u) * (1 - 2 * u)), x = v.x0 + (v.x1 - v.x0) * e, y = v.y0 + (.92 - v.y0) * u + 4 * H * u * (1 - u); h.vx = (x - h.x) / DT; h.vy = (y - h.y) / DT; h.x = x; h.y = y; h.rot *= 1 - 8 * DT; h.pt = [null, null];
    const set = (i, a) => { if (!h.user[i]) a.forEach((q, j) => h.t[i * 3 + j] = q * D) }, late = u > .66; h.lt = late ? .10 : .62; set(0, late ? [22, 24, 50] : [92, 26, 60]); set(1, late ? [-14, 40, 50] : [78, 40, 60]); h.abt[0] = h.abt[1] = late ? 0 : v.li ? -.25 : .45;
    if (!h.user[3 - v.li]) { h.t[8 - v.li * 2] = 70 * D; h.t[9 - v.li * 2] = 30 * D }
    if (u < .60 && holdAt(h, v.li, v.hx, o.h + .02, 60) < UA + FA + .02) { } else if (h.grip[v.li]) { h.grip[v.li] = null; h.t[6 + v.li * 2] = -40 * D; h.t[7 + v.li * 2] = 20 * D }
    if (u >= 1) { h.vault = null; h.grip[v.li] = null; h.vy = Math.max(h.vy, -2.6); h.vx = v.s * 1.9; h.go = h.vx; h.pose0 = null } return true;
  }
  function hands(S, P, B) { // what her hands have hold of, and what they are on their way to
    const h = S.h; for (let i = 0; i < 2; i++) {
      const W = h.will[i], q = P[i ? 'hF' : 'hN'], b = B[i ? 'hF' : 'hN'], g = h.grip[i], v = { x: (q.x - b.x) / DT, y: (q.y - b.y) / DT };
      if (g && g.k === 'desk' && !h.vault) { if (holdAt(h, i, g.x, S.obs[g.i].h + .02, 26) > UA + FA + .06 || (h.user[2 + i] && !(W && W.k === 'plant'))) h.grip[i] = null }
      if (g && g.k === 'thing') { const T = S.things[g.i]; T.x = q.x; T.y = q.y; T.vx = v.x; T.vy = v.y; if (!h.str[2 + i] || h.str[2 + i].t <= 0) g.t = (g.t || 0) + (W && W.k === 'throw' ? DT : 0); if (W && W.k === 'drop') { T.by = -1; T.fly = 1; T.vx *= .3; T.vy = 0; h.grip[i] = null } else if (W && W.k === 'throw' && g.t > .05 && (Math.hypot(v.x, v.y) > 4.2 || g.t > .12)) { loose(S, T, W, h); h.grip[i] = null; S.ev.push(['throw', q.x, q.y]) } continue }
      if (g && g.k === 'who') { const w = S.who[g.i]; g.t += DT;
        if (w.hitT >= 0 || Math.abs(w.x - h.x) > 1.05 || S.world !== 1 || (W && W.k === 'drop')) { h.grip[i] = null; if (w.st === 'held') { w.st = 'idle'; w.next = S.t + .9 } continue }
        const thrown = (W && W.k === 'throw' && (!h.str[2 + i] || h.str[2 + i].t <= 0) && Math.hypot(v.x, v.y) > 2.2) || (h.turn && (h.spun || 0) > 1.6);
        if (thrown) { const m = S.marks.find(m => m.who === g.i), d = h.turn ? -Math.sign(w.x - h.x || 1) : Math.sign(v.x || 1); if (m) { m.x = q.x; m.y = q.y; w.hp = 0; S.zone = 'throw'; S.move = 'Throw'; strike(S, w, m, d * 4.2, 3.4, false) } h.grip[i] = null; h.vx -= d * .5; continue }
        if (g.t > 2.6) { h.grip[i] = null; w.st = 'open'; w.stT = .4; w.next = S.t + .8; h.vx -= Math.sign(w.x - h.x || 1) * .8; S.ev.push(['broke', q.x, q.y]); continue } // nobody can be held for ever
        const s = Math.sign(w.x - h.x) || 1; w.st = 'held'; w.stT = .2; w.vx += (clamp((q.x + s * .16 - w.x) * 9, -2.4, 2.4) - w.vx) * 14 * DT; h.vx -= clamp((q.x + s * .16 - w.x) * 2, -1, 1) * DT * 4; if (!h.user[2 + i]) { h.t[6 + i * 2] = 62 * D; h.t[7 + i * 2] = 42 * D } continue }
      if (!W) continue;
      if (W.k === 'take') { const T = S.things[W.i]; if (T && T.by < 0 && Math.hypot(q.x - T.x, q.y - T.y) < .16) { T.by = i; T.fly = 0; h.grip[i] = { k: 'thing', i: W.i, t: 0 }; h.will[i] = null; S.ev.push(['take', q.x, q.y, T.k]); const m = S.marks.find(m => m.thing === W.i && !m.hit); if (m && m.g <= S.g) strike(S, null, m, 0, 1, false) } }
      else if (W.k === 'plant' && !h.vault) { const o = S.obs[W.i]; if (Math.hypot(q.x - W.x, q.y - o.h) < .13) { h.grip[i] = { k: 'desk', i: W.i, x: W.x }; h.will[i] = null; S.ev.push(['plant', W.x, o.h]) } }
      else if (W.k === 'grab') { const w = S.who[W.i]; if (w && w.hitT < 0) { const Q = whoPts(w); if (segD(q, Q.pel, Q.ch) < .19 || segD(q, Q.ch, Q.eN) < .12 || segD(q, Q.ch, Q.eF) < .12) { if (S.tok === W.i) S.tok = -1; h.grip[i] = { k: 'who', i: W.i, t: 0 }; h.will[i] = null; w.st = 'held'; S.ev.push(['grab', q.x, q.y, W.i]) } } }
    }
  }
  function loose(S, T, W, h) { // it leaves her hand the way the hand was going, at somebody if somebody is there
    const dx = W.x - h.x, dy = W.y - (h.y + TO), l = Math.hypot(dx, dy) || 1; let vx = dx / l * 7, vy = dy / l * 6 + 1; const s = Math.sign(vx) || 1; let best = null; if (S.world === 1 && dy < .75) for (const w of S.who) if (w.hitT < 0 && !away(S, w) && (w.x - h.x) * s > .5 && (w.x - h.x) * s < 6.5 && (!best || Math.abs(w.x - h.x) < Math.abs(best.x - h.x))) best = w;
    if (best) { const d = best.x - T.x, t = Math.max(.12, Math.abs(d) / 7.5); vx = d / t; vy = (1.34 - T.y) / t + G * t / 2 } T.vx = vx; T.vy = vy; T.by = -1; T.fly = 1; T.hot = 1;
  }
  function stepThings(S) {
    for (const [j, T] of S.things.entries()) { if (!T.fly) continue; T.vy -= G * DT; T.x += T.vx * DT; T.y += T.vy * DT; T.spin = (T.spin || 0) + T.vx * 1.6 * DT;
      if (T.hot && S.world === 1) S.who.forEach((w, i) => { if (!T.hot || w.hitT >= 0 || away(S, w)) return; const Q = whoPts(w), hd = Math.hypot(T.x - Q.hd.x, T.y - Q.hd.y) < .20; if (!hd && segD(T, Q.pel, Q.ch) > .20) return; const m = S.marks.find(m => m.who === i); w.hp -= hd ? 1.2 : .8; T.hot = 0; if (m && w.hp <= 0) { m.x = T.x; m.y = T.y; S.zone = hd ? 'head' : 'body'; S.move = 'Thrown'; strike(S, w, m, T.vx, 1.5, false) } else { w.st = hd ? 'reel' : 'fold'; w.stT = .9; w.vx = clamp(T.vx * .2, -2, 2); w.next = S.t + 1.2; S.ev.push(['crack', T.x, T.y, T.vx, T.vy, .8, i, 'Thrown']) } T.vx *= -.18; T.vy = 1 });
      let fl = .07; if (S.world === 1) for (const o of S.obs) if (o.k === 'desk' && Math.abs(T.x - o.x) < o.w / 2 && T.y > o.h - .12) fl = o.h + .07; if (T.y < fl) { T.y = fl; if (T.vy < -1.2) S.ev.push(['thud', T.x, T.y]); T.vy *= -.28; T.vx *= .5; T.hot = 0; if (Math.abs(T.vy) < .4) { T.fly = 0; T.vx = T.vy = 0 } } }
  }
  // ---- the steps she knows by name. Angles in degrees: leg [hip, knee, ankle, opened to the side], arm [shoulder, elbow, opened] ----
  // `w` is the working leg. Everything can still be moved by hand afterwards
  const A2 = [[66, 16, 1.0], [58, 16, 1.05]], A5 = [[164, 30, .10], [160, 34, .12]], A1 = [[40, 74, .40], [42, 72, .42]], LOW = [[24, 34, .15], [20, 36, .15]];
  const STEPS = [
    ['Tendu', 0, { w: [30, 0, 76, .10], arms: [[58, 16, .9], [120, 24, .3]] }], ['Pli\u00e9', 0, { hip: { x: 0, y: -.32 }, arms: LOW, nk: 6 }], ['Relev\u00e9', 0, { hip: { x: 0, y: .12 }, arms: A5, nk: -6 }],
    ['Pass\u00e9', 0, { w: [70, 124, 76, .85], arms: [[62, 16, .95], [162, 32, .12]], up: 1 }], ['D\u00e9velopp\u00e9', 0, { w: [100, 3, 76, .15], arms: [[60, 14, .8], [156, 24, .15]], up: 1 }], ['\u00c0 la seconde', 0, { w: [104, 2, 76, 1.05], arms: A2, up: 1 }],
    ['Arabesque', 0, { w: [-92, 3, 76, 0], arms: [[-42, 6, .5], [106, 5, 0]], up: 1, nk: -8, other: 1 }], ['Attitude', 0, { w: [-80, 66, 76, .30], arms: [[62, 14, .9], [160, 32, .1]], up: 1, nk: -10 }], ['Pench\u00e9', 0, { w: [-112, 2, 76, 0], arms: [[-40, 6, .5], [84, 5, 0]], lt: .62, nk: -20, other: 1 }],
    ['Pirouette', 0, { turn: 1 }], ['Chass\u00e9', 0, { hip: { x: 1.2, y: 0 }, arms: A2 }], ['Saut\u00e9', 0, { hip: { x: 0, y: .62 }, air: [[4, 2, 76, 0], [-4, 2, 76, 0]], arms: LOW }], ['Sissonne', 0, { hip: { x: .62, y: .56 }, air: [[48, 3, 76, 0], [-62, 4, 76, 0]], arms: [[96, 8, .2], [-46, 8, .6]] }],
    ['Grand jet\u00e9', 0, { hip: { x: 1.05, y: .62 }, air: [[86, 3, 76, 0], [-80, 4, 76, 0]], arms: [[-50, 8, .6], [118, 8, 0]], nk: -6 }], ['Tour en l\u2019air', 0, { hip: { x: 0, y: .66 }, turn: 1, air: [[2, 2, 76, 0], [-2, 2, 76, 0]], arms: A1 }], ['R\u00e9v\u00e9rence', 0, { hip: { x: 0, y: -.16 }, lt: .62, nk: 14, arms: [[60, 14, 1.0], [30, 22, .9]] }],
    ['Run', 1, { hip: { x: 2.3, y: 0 } }], ['Vault', 1, { near: 'desk' }], ['Slide low', 1, { hip: { x: 1.2, y: -.46 } }], ['Hurdle', 1, { hip: { x: 1.05, y: .5 } }], ['Block', 1, { arms: [[74, 116, 0], [70, 112, 0]] }], ['Front kick', 1, { foe: [2, 1.12] }], ['High kick', 1, { foe: [2, 1.56] }], ['Low sweep', 1, { foe: [2, .42] }], ['Cross', 1, { foe: [1, 1.52] }], ['Spin kick', 1, { foe: [2, 1.5], turn: 1 }], ['Grab', 1, { foe: [0, 1.25], use: 'grab' }]];
  function stepCmd(S, name, side) { // what the named step means here and now, as the same orders a thumb would give. null: not possible from here
    let sw = side ? 1 : 0; const q = STEPS.find(q => q[0] === name)[2], h = S.h, d = h.dir, N = [null, null, null, null], c = { hip: q.hip ? { x: q.hip.x * d, y: q.hip.y } : null, head: 0, chest: 0, turn: q.turn ? q.turn * (1 + (side || 0) % 3) : 0, limb: N.slice(), joint: N.slice(), bend: N.slice(), use: [], pose: null };
    if (q.w || q.arms || q.air || q.lt) c.pose = { ...q, sw: q.w || q.air ? sw : 0 };
    if (q.near) { if (h.grip[sw] && h.grip[sw].k === 'thing') sw ^= 1; let j = -1; S.obs.forEach((o, i) => { const e = (o.x - h.x) * d; if (o.k === 'desk' && e > .2 && e < 1.7 && (j < 0 || e < Math.abs(S.obs[j].x - h.x))) j = i }); if (j < 0) return null; const o = S.obs[j]; c.limb[sw] = { x: o.x - d * .10, y: o.h + .02 }; c.use[sw] = 'plant'; c.hip = { x: (o.x - h.x) * 1.5, y: .45 } }
    if (q.foe) { let f = null; for (const w of S.who) if (w.hitT < 0 && !away(S, w) && Math.abs(w.x - h.x) < 2.1 && (!f || Math.abs(w.x - h.x) < Math.abs(f.x - h.x))) f = w; if (!f) return null; const s = Math.sign(f.x - h.x) || 1, l = q.foe[0] >= 2 ? 2 + sw : sw ^ (q.foe[0] === 1 ? 1 : 0); c.limb[l] = { x: f.x - s * (q.use ? .06 : .02), y: q.foe[1] }; if (l < 2) c.use[l] = q.use || 'hit'; if (Math.abs(f.x - h.x) > 1.0 && l > 1) c.hip = { x: f.x - s * .86 - h.x, y: 0 } }
    return c;
  }
  function strikePose(S, q, half) {
    const h = S.h; if (h.ground && !h.launch && h.low && q.w && !q.hip) { h.low = 0; h.ty = STAND } const leg = (i, v) => { v.slice(0, 3).forEach((a, j) => h.t[i * 3 + j] = a * D); h.abt[i] = v[3] || 0; h.user[i] = 1; if (v[0] < -40 || v[0] > 60) h.str[i] = h.ground && !h.launch ? { t: .13, k: 1.5, soft: 1 } : null };
    let w = q.sw ? 1 : 0; if (half) w ^= 1; if (q.air) { leg(w, q.air[0]); leg(1 - w, q.air[1]) } if (q.w) { leg(w, q.w); lift(S, w) }
    if (q.arms) { const s = (q.other ? w : 0) ^ (half ? 1 : 0); q.arms.forEach((v, i) => { const k = i ^ s; h.t[6 + k * 2] = v[0] * D; h.t[7 + k * 2] = v[1] * D; h.abt[2 + k] = v[2]; h.user[2 + k] = 1 }) }
    if (q.up && h.ground && !h.launch) h.ty = Math.max(h.ty, .985); if (q.lt) h.lt = q.lt; if (q.nk) h.t[NK] = q.nk * D;
  }
  // does the shape she is about to make have a name?
  function named(h, w) {
    if (w || !h.ground) return ''; const up = h.feet.findIndex(f => f.m === 'free'); if (h.pir || h.launch) return ''; const T = h.t; let best = '', bd = 22; if (up < 0) return '';
    for (const [n, k, q] of STEPS) if (!k && q.w) { const d = Math.abs(T[up * 3] / D - q.w[0]) * .8 + Math.abs(T[up * 3 + 1] / D - q.w[1]) * .5 + Math.abs(h.abt[up] - q.w[3]) * 18; if (d < bd) { bd = d; best = n } } return best;
  }
  function orderR(S, cmd) {
    const T0 = beat(S), g0 = S.h.ground, base = clone(S, true); base.T = 0; let T = T0, D, hip = cmd.hip, P;
    for (let pass = 0; pass < 4; pass++) {
      D = clone(base, true); beginTurn(D); const use = cmd.use || [], ask = cmd.limb.slice(0, 2).map((q, i) => { if (!q || (cmd.joint && cmd.joint[i])) return null; const L = offer(base, i, q.x, q.y), p = L.find(o => o.k === use[i]) || L[0]; return p ? { ...p, x: p.x != null ? p.x : q.x, y: q.y } : null }); if (hip) moveHips(D, hip.x, hip.y, !cmd.hip); if (cmd.chest) moveHead(D, cmd.chest); else if (g0 && !D.h.launch) cmd.limb.slice(0, 2).forEach((q, i) => { if (!q || q.y >= .66) return; const pick = ask[i] && ask[i].k === 'take'; D.h.lt = Math.max(D.h.lt, pick ? clamp((.98 - q.y) * 1.25, 0, 1.1) : clamp((.66 - q.y) * .5, 0, .13)); D.h.ty = Math.min(D.h.ty, pick ? clamp(.52 + q.y * .5, .5, .84) : clamp(.72 + q.y * .2, .72, .86)) }); /* something low: her knees go first and her back stays long. Only to pick a thing off the floor does she fold */ if (cmd.head) tiltHead(D, cmd.head);
      const foe = rival(D); let tn = cmd.turn; if (!tn && g0 && !D.h.launch && ((foe && foe.x < D.h.x - .30 && !S.who.some(w => w.hitT < 0 && !w.shoot && !away(S, w) && w.g <= S.g && w.x > D.h.x + .1 && w.x < D.h.x + 1.5) && !cmd.limb.some(q => q && q.x > D.h.x + .15) || foe && foe.x < D.h.x - .12 && [...cmd.limb, ...(cmd.joint || [])].some(q => q && Math.abs(q.x - foe.x) < .45 && q.x < D.h.x - .1)) || (!foe && hip && hip.x < -.5))) tn = .5; const half = Math.abs(Math.round(tn * 2)) % 2; if (half) turnBy(D, tn); if (cmd.pose) strikePose(D, cmd.pose, half); ask.forEach((q, i) => { if (q) D.h.will[half ? i ^ 1 : i] = q }); // she turns to whoever is behind her, and to walk the other way
      // when she ends up facing the other way, the hand under the finger is her other hand, and its place is seen in the mirror
      const seen = (q, i) => { const g = look(D, T).ghost; if (!half || g.dir > 0) return [g, q, i]; const X = v => 2 * g.pel.x - v; D.h.mx = g.pel.x; return [{ ...g, ch: { x: X(g.ch.x), y: g.ch.y } }, { ...q, x: X(q.x) }, i ^ 1] };
      for (let n = 0; n < 2; n++) cmd.limb.forEach((q, i) => { if (!q || (cmd.joint && cmd.joint[i])) return; let g; [g, q, i] = seen(q, i); i < 2 ? reachHand(D, i, q.x, q.y, g, q.z) : reachFoot(D, i - 2, q.x, q.y, g, g0 && !D.h.launch, q.z) });
      if ((!g0 || D.h.launch) && cmd.limb.slice(2).some(q => q && q.y < .5)) D.h.quiet = 1; // a foot sent down to the floor before she gets there: that is the whole secret
      if (cmd.joint) cmd.joint.forEach((q, i) => { if (!q) return; const b = cmd.bend && cmd.bend[i], e = cmd.limb[i] && seen(cmd.limb[i], i)[1]; let g; [g, q, i] = seen(q, i); i < 2 ? reachElbow(D, i, q.x, q.y, g, b, e) : reachKnee(D, i - 2, q.x, q.y, g, g0 && !D.h.launch, b, e) });
      if (tn && !half) turnBy(D, tn); portDeBras(D, cmd); let vT = 0; if (g0 && cmd.hip) for (let i = 0; i < 2 && !vT; i++) { const W = (D.h.will[i] && D.h.will[i].k === 'plant' && D.h.will[i]) || (!D.h.will[i] && D.h.grip[i] && D.h.grip[i].k === 'desk' && D.h.grip[i]), o = W && S.obs[W.i]; if (o && Math.sign(cmd.hip.x) === Math.sign(o.x - D.h.x) && Math.abs(o.x - D.h.x) < 1.6 && (cmd.hip.y > .12 || (D.h.x + cmd.hip.x - o.x) * Math.sign(o.x - D.h.x) > -.1)) vT = vaultFrom(D, i) } { // a big move takes longer than a small one
        let far = 0; if (g0 && !D.h.aim.some(Boolean) && !D.h.guard) for (const i of [HN, HF, SN, SF]) if (i > 5 || D.h.feet[i / 3].m === 'free') far = Math.max(far, Math.abs(D.h.t[i] - D.h.a[i])); D.h.pace = clamp(.40 + far * (S.world ? .20 : .30), D.h.will.some(q => q && q.k === 'throw') ? .64 : T0, S.world ? .85 : 1.15);
        T = vT ? Math.round(vT / DT) * DT : travel(D, base, Math.round(Math.max(D.h.pace, D.h.pir ? D.h.pir.T : 0) / DT) * DT); T = arrives(D, T); D.T = T }
      P = look(D, T); if (cmd.hip || !g0) break;
      let ex = 0, ey = 0; cmd.limb.forEach((q, i) => { if (!q || (cmd.joint && cmd.joint[i])) return; const O = P.ghost.ch; if (i < 2 && !foeNear(base, q.x, q.y) && Math.hypot(q.x - O.x, q.y - O.y) < UA + FA + .02) return; /* within reach it is the arm's own business */ const e = P.ghost[['hN', 'hF', 'tN', 'tF'][i]], dx = q.x - e.x, dy = q.y - e.y; if (Math.hypot(dx, dy) > Math.hypot(ex, ey)) { ex = dx; ey = dy } });
      if (Math.hypot(ex, ey) < .06) break; const was = hip || { x: 0, y: 0 };
      if (!g0 || cmd.limb[2] || cmd.limb[3] || cmd.limb.some(q => q && foeNear(base, q.x, q.y))) hip = { x: clamp(was.x + ex * 1.05, -1.1, 1.3), y: clamp(was.y + ey * .7, -.42, .12) }; /* at a man she steps in with the blow, and a foot needs her weight moved */ else { const m = .15; hip = { x: clamp(was.x + ex * .5, -m, m), y: clamp(was.y + ey * .35, -m, .05) } }
    }
    P.T = T; P.rest = D.rest || 0; return { D, P };
  }

  // ---- a tap on something: the simplest move that gets it, as the same orders a thumb would give. She finds her own way there; dragging is for doing it better ----
  function reach(S, i) { const g = reaching(S, i); for (;;) { const q = g.next(); if (q.done) return q.value } }
  function* reaching(S, i) { // one idea at a time, so a phone never stops to think
    const m = S.marks[i], h = S.h, N = () => [null, null, null, null], base = () => ({ hip: null, head: 0, chest: 0, turn: 0, limb: N(), joint: N(), bend: N(), use: [], pose: null }), dx = m.x - h.x, s = Math.sign(dx) || h.dir, L = [], add = q => L.push({ ...base(), ...q }), lim = (k, x, y) => { const a = N(); a[k] = { x, y }; return a };
    const foe = S.world === 1 && m.who >= 0 && !S.who[m.who].nap ? S.who[m.who] : null, near = Math.min(Math.abs(dx), 2.4) * s;
    if (foe) {
      const d = Math.abs(foe.x - h.x), to = foe.x - s * .8 - h.x; if (d < 2.6) for (const n of ['High kick', 'Front kick', 'Cross', 'Spin kick', 'Low sweep']) for (const sw of [0, 1]) { const c = stepCmd(S, n, sw); if (c) L.push(c) }
      for (const [k, y] of [[2, 1.5], [3, 1.15], [0, 1.6], [1, 1.5]]) add({ limb: lim(k, foe.x, y), hip: d > 1 ? { x: to, y: 0 } : null }); if (d > 1.2) { add({ hip: { x: to, y: 0 } }); add({ hip: { x: Math.min(d - .5, 1.1) * s, y: .5 }, limb: lim(2, foe.x, 1.4) }) }
      add({ hip: { x: -s * .5, y: 0 } }); add({ hip: { x: 0, y: -.36 } }); add({ limb: [{ x: h.x + s * .34, y: 1.56 }, null, null, null] });
    } else if (m.via === 'soft') { // a small jump that comes down there. If she is far, she walks closer first
      const point = lim(2, h.x + .12 * s, .04); if (!h.ground) { add({ limb: point }); add({}) } else { if (Math.abs(dx) > 1.0) { add({ hip: { x: dx - s * .45, y: 0 } }) } for (const f of [1, .7, 1.3, .4]) for (const y of [.26, .36, .5]) add({ hip: { x: clamp(dx * f, -1.2, 1.2) || .1, y }, limb: y > .3 ? point : N() }) } }
    else if (m.via === 'civ') { const go = dx - s * .36; if (Math.abs(dx) < .75) add({ turn: m.turn * h.dir }); add({ hip: { x: go, y: 0 } }); add({ hip: { x: go, y: 0 }, turn: m.turn * h.dir }) }
    else if (m.turn) add({ turn: Math.max(1, Math.ceil(m.turn - (m.sp || 0) / 6.1 - .02)) * h.dir });
    else if (m.via === 'desk') { const v = Math.sign(dx) === h.dir && stepCmd(S, 'Vault', 0); if (v) L.push(v); add({ hip: { x: dx * 1.1 + s * .2, y: .5 } }); add({ hip: { x: 1.05 * s, y: .6 } }); if (Math.abs(dx) > 1) add({ hip: { x: dx - s * .85, y: 0 } }) }
    else if (m.via === 'gate') { add({ hip: { x: dx + s * .7, y: -.46 } }); add({ hip: { x: 1.2 * s, y: -.46 } }); add({ hip: { x: .6 * s, y: -.48 } }); if (Math.abs(dx) > 1.3) add({ hip: { x: dx - s * .9, y: 0 } }) }
    else if (m.thing != null) { add({ limb: lim(0, m.x, m.y) }); add({ limb: lim(1, m.x, m.y) }); for (const k of [0, 1]) add({ limb: lim(k, m.x, m.y), hip: { x: dx - s * .45, y: 0 } }) }
    else if (m.by && m.by[0] === 'pel') { add({ hip: { x: dx, y: m.y - .9 } }); add({ hip: { x: dx, y: m.y - .98 } }) }
    else {
      const P = pts(h), ks = ['hN', 'hF', 'tN', 'tF'], ok = (m.by || ks).slice().sort((a, b) => (Math.hypot(P[a].x - m.x, P[a].y - m.y) + (a[0] === 't' ? .7 : 0)) - (Math.hypot(P[b].x - m.x, P[b].y - m.y) + (b[0] === 't' ? .7 : 0))).slice(0, 3);
      for (const k of ok) { const j = ks.indexOf(k); add({ limb: lim(j, m.x, m.y) }); add({ limb: lim(j, m.x, m.y), hip: { x: dx - s * (j > 1 ? .7 : .42), y: 0 } }) }
      for (const k of ok) for (const x of [-.3, .3, 0, -.55, .55]) add({ limb: lim(ks.indexOf(k), m.x, m.y), hip: { x: x || .05, y: x ? 0 : m.y < .7 ? -.25 : .08 } }); // a small step first, or up on her toes, or down to it: her hand no longer drags her there
      if (m.who >= 0 && !S.world) { const w = S.who[m.who], k = Math.sign(m.x - w.x) || 1; if ((h.x - w.x) * k < 0) for (const g of [.42, .62]) add({ hip: { x: m.x + k * g - h.x, y: 0 } }); add({ hip: { x: m.x + k * .42 - h.x, y: 0 }, limb: lim(0, m.x, m.y) }) } // she holds her hand out the other way: walk round to her face
      if (m.y > 1.9 || S.fl === 'always') for (const k of ok.slice(0, 2)) for (const f of [.75, 1.05]) for (const y of [.3, .55, .8]) add({ limb: lim(ks.indexOf(k), m.x, m.y), hip: { x: clamp(dx * f, -1.3, 1.3), y } });
    }
    const gun = S.who.find(w => w.shoot && w.hitT < 0 && !away(S, w) && w.g <= S.g); if (gun || S.bul.length) { // under it, over it, or something heavy straight back at him
      const g = gun ? gun.x - h.x : dx, k = Math.sign(g) || 1, w = h.grip.findIndex(q => q && q.k === 'thing'); if (foe && w >= 0) L.unshift({ ...base(), limb: lim(w, h.x + k * .55, 1.55), use: w ? [, 'throw'] : ['throw'] });
      for (const x of [Math.min(Math.abs(g) - .7, 1.3), .7, 0, -.4]) add({ hip: { x: x * k, y: -.46 } }); if (h.ground && k !== h.dir) add({ turn: .5 }); add({ hip: { x: .45 * k, y: 0 } }); for (const x of [1.2, .8]) for (const y of [.5, .85]) add({ hip: { x: x * k, y } }) }
    const wallD = h.ground && S.world === 1 && !S.bul.length && S.obs.find(o => o.k === 'desk' && m.via !== 'desk' && (o.x - h.x) * s > .1 && (m.x - o.x) * s > (o.w || 0) / 2 + .1 && Math.abs(o.x - h.x) < 5); // a desk in the way: over it first, or up to it
    if (wallD) { const e = Math.abs(wallD.x - h.x), v = s === h.dir && stepCmd(S, 'Vault', 0), W = []; if (e < 1.7) { if (v) W.push(v); W.push({ ...base(), hip: { x: (e * 1.1 + .2) * s, y: .5 } }, { ...base(), hip: { x: 1.05 * s, y: .6 } }, { ...base(), hip: { x: 1.3 * s, y: .75 } }, { ...base(), hip: { x: -.5 * s, y: 0 } }) } else W.push({ ...base(), hip: { x: (e - .9) * s, y: 0 } }); L.push(...W) }
    if (h.ground && Math.abs(dx) > 1.1 && !foe) { add({ hip: { x: dx - s * .8, y: 0 } }); add({ hip: { x: near, y: 0 } }) }
    if (!h.ground) { L.forEach(q => { q.hip = null }); add({}) }
    let best = null, bs = -1e9; const hp0 = foe && foe.hp; for (const [n, c] of L.entries()) {
      yield; const { P } = order(S, c); if (P.danger && P.when < P.T) continue; const g = P.ghost, q = P.end, e = q.marks[i], hit = P.hits.includes(i), gap = Math.hypot(foe ? Math.max(0, Math.abs(e.x - q.h.x) - .8) : e.x - g.pel.x, 0);
      const v = (hit ? 100 : 0) + (P.hits.length - (hit ? 1 : 0)) * 4 + (foe ? (hp0 - P.hp[m.who]) * 30 : 0) + (m.hold ? (e.p || 0) * 40 : 0) + (m.turn ? Math.min(m.turn, (e.sp || 0) / 6.1) * 10 : 0) - (P.struck ? 14 : 0) - (P.danger ? 60 : 0) - gap * 6 - n * .05; if (v > bs) { bs = v; best = c } if (hit && !foe && !P.struck) break }
    return best;
  }

  // ---- the one who holds her: Luca on the stage, Teo in the other life ----
  const PAL_W = [30, 34, 0, -22, 20, 26, 40, 60, 40, 60, 0].map(q => q * D);
  function makePal(x, stay) { const a = REST.slice(); a[SN] = 62 * D; a[EN] = 8 * D; a[SF] = -24 * D; return { x, stay: stay || 4, y: 0, vx: 0, a, v: a.map(() => 0), dir: -1, on: false, lean: 0, until: 99, ph: 0, lift: 0, P: null } }
  function palPts(p) {
    const Q = fk(p.x, 0, 0, p.lean, p.a, p.dir), lo = Math.min(Q.tN.y, Q.tF.y, Q.aN.y - ANK, Q.aF.y - ANK); return fk(p.x, -lo, 0, p.lean, p.a, p.dir);
  }
  function stepPal(S) {
    const p = S.pal, h = S.h, t = p.a.slice(); let want = p.x, k = 34, lean = 0;
    if (p.on && (S.g >= p.until || h.dead >= 0) && h.ground) { p.on = false; p.left = true; p.home = h.x - .95; S.ev.push(['letgo']) }
    if (p.on) { want = h.x - (h.ground ? .37 : .16); k = h.ground ? 62 : 130; if (p.x < h.x - .05) p.dir = 1; lean = clamp(.1 + h.lean * .5 + (h.ground ? clamp((STAND - h.y) * 1.3, 0, .38) : 0), -.1, .62) } else if (p.left) want = p.home;
    p.vx += ((want - p.x) * k - p.vx * 2 * Math.sqrt(k) * .92) * DT; p.x += p.vx * DT; p.lean += (lean - p.lean) * 7 * DT;
    const sp = clamp(Math.abs(p.vx) / 1.8, 0, 1); p.ph += p.vx * p.dir * DT * 4.1; const s = Math.sin(p.ph), c = Math.cos(p.ph), pl = p.on && h.ground ? clamp((STAND - h.y) * 1.6, 0, .9) : 0;
    t[HN] = (6 * D + pl * .75) * (1 - sp) + s * .62 * sp; t[HF] = (-6 * D + pl * .55) * (1 - sp) - s * .62 * sp; t[KN] = (8 * D + pl * 1.5) * (1 - sp) + (.25 + Math.max(0, c) * .95) * sp; t[KF] = (6 * D + pl * 1.4) * (1 - sp) + (.25 + Math.max(0, -c) * .95) * sp; t[PN] = .1; t[PF] = .1;
    let held = false;
    if (p.on) {
      const P = palPts(p), wx = h.x + Math.sin(h.rot + h.lean) * .1, wy = h.y + .1; t[NK] = .12;
      for (const [o, dx] of [[SN, .05], [SF, -.06]]) {
        const tx = (wx + dx - P.ch.x) * p.dir, ty = wy - P.ch.y, d = Math.hypot(tx, ty), [q, e] = ik(tx, ty, UA, FA * .9, -1);
        if (d < .78) held = true; t[o] = q + p.lean; t[o + 1] = clamp(e, 0, 2.6);
      }
    } else { t[SN] = p.left ? -.2 : 62 * D; t[EN] = p.left ? .35 : 8 * D; t[SF] = p.left ? -.35 : -24 * D; t[EF] = .3 }
    for (let i = 0; i < 11; i++) { const st = p.on && i > 5 ? 420 : 150; p.v[i] += ((t[i] - p.a[i]) * st - p.v[i] * 2 * Math.sqrt(st) * .95) * DT; p.a[i] += p.v[i] * DT }
    p.held = held && p.on;
// he takes her weight. She stays up for as long as he can hold her, moving at his pace, then he sets her down
    if (p.on && !h.ground && h.dead < 0 && Math.abs(p.x - h.x) < .8) {
      if (p.lift < 1.15) {
        p.lift += DT; const e = clamp(p.lift / .3, 0, 1), top = 1.93;
        if (h.y > 1.5 || h.vy < 0) { h.vy += ((top - h.y) * 42 - h.vy * 11 + G) * e * DT; h.vx += (clamp(h.vx, -.9, 1.25) - h.vx) * 5 * e * DT }
      } else { if (h.vy < -1.9) h.vy = -1.9; h.vx += (clamp(h.vx, -.7, .9) - h.vx) * 5 * DT }
      h.L *= 1 - 4 * DT; h.rot *= 1 - 5 * DT;
    } else if (h.ground) p.lift = 0;
  }

  // what each part of a woman weighs, as a share of the whole, and where along the part that weight sits (de Leva 1996)
  const SEG = [['pel', 'ch', .4257, .47], ['ch', 'hd', .0668, .92], ['pel', 'kN', .1478, .36], ['pel', 'kF', .1478, .36], ['kN', 'aN', .0481, .44], ['kF', 'aF', .0481, .44], ['aN', 'tN', .0129, .4], ['aF', 'tF', .0129, .4], ['ch', 'eN', .0255, .57], ['ch', 'eF', .0255, .57], ['eN', 'hN', .0194, .55], ['eF', 'hF', .0194, .55]];
  const bits = P => SEG.map(([a, b, m, u]) => ({ m, x: P[a].x + (P[b].x - P[a].x) * u, y: P[a].y + (P[b].y - P[a].y) * u }));
  function body(P) { let x = 0, y = 0; for (const q of bits(P)) { x += q.m * q.x; y += q.m * q.y } return { x, y } } // her centre of mass
  function com(h) { return body(pts(h)).x }
  // how much turning a change of shape carries, clockwise positive like h.rot, per unit of her weight
  function churn(P0, P1, only) { const A = bits(P0), B = bits(P1), c0 = body(P0), c1 = body(P1); let L = 0; B.forEach((q, i) => { if (only && !only(i)) return; const x = q.x - c1.x, y = q.y - c1.y, vx = (x - A[i].x + c0.x) / DT, vy = (y - A[i].y + c0.y) / DT; L += q.m * (y * vx - x * vy) }); return L }
  function inertia(h) {
    const P = pts(h), c = body(P); let I = .022; for (const q of bits(P)) I += q.m * ((q.x - c.x) ** 2 + (q.y - c.y) ** 2); return I;
  }
  function fall(S, vx, vy, why) {
    if (S.opt && S.opt.safe) { // the empty room, with falling turned off: she always gets her feet back under her
      const h = S.h; h.hurt = 0; h.rot = clamp(h.rot, -.5, .5); h.L *= .2; h.tip = 0; if (h.y < .5) { h.y = .5; h.vy = Math.max(0, h.vy) } h.ty = STAND; return
    }
    const h = S.h; if (h.dead >= 0) return;
    h.dead = S.t; h.rag = ragdoll(pts(h), vx, vy); h.rag.box = boxes(S, h.x); S.ev.push([why]);
  }
  function strike(S, w, m, vx, vy, chain) {
    if (m.hit) return; if (m.who === -2) { S.pal.on = true; S.pal.until = S.g + S.pal.stay; S.ev.push(['hold']) } m.hit = true; m.hitT = S.t; S.hits++;
    S.ev.push(['hit', m.x, m.y, vx, vy, chain, w ? 1 : 0, S.marks.indexOf(m), S.zone || '', S.move || '']); const thrown = S.zone === 'throw'; S.zone = S.move = ''; if (S.tok >= 0 && S.who[S.tok] === w) S.tok = -1;
    if (w) {
      w.hitT = S.t; w.next = 1e9;
      const s = Math.hypot(vx, vy) || 1, p = clamp(s, 1.6, 3.4) / s;
      w.rag = ragdoll(whoPts(w), vx * p, thrown ? 2.2 : clamp(vy * p * .25, 0, .5) + .55, m); w.rag.box = boxes(S, w.x);
    }
  }

  // ---- fighting. A touch is nothing. Weight and speed are everything ----
  const FIGHT = {
    guard: deg([20, 26, 0, -18, 22, 0, 46, 108, 36, 116, 3]), wind: deg([8, 30, 0, -30, 26, 20, -48, 118, 52, 112, 4]), high: deg([42, 40, 0, -34, 8, 34, 96, 2, 20, 120, 2]), low: deg([50, 62, 0, -38, 14, 34, 62, 4, 24, 120, 2]),
    load: deg([64, 104, 20, -10, 26, 0, 52, 104, 34, 112, 4]), boot: deg([84, 6, -10, -6, 20, 10, 30, 96, 20, 110, -8]),
    reel: deg([-4, 14, 0, 26, 30, 30, 66, 58, 38, 72, -26]), fold: deg([34, 62, 0, -6, 58, 20, 36, 84, 30, 92, 24]), trip: deg([62, 40, 20, -10, 70, 20, 96, 30, 110, 24, 8]), open: deg([10, 20, 0, -28, 20, 20, 138, 26, -44, 20, -8]), held: deg([26, 40, 0, -22, 34, 16, 62, 70, 20, 84, 16])
  };
  const LEAN = { load: -.12, boot: -.26, guard: .07, wind: -.16, high: .3, low: .42, reel: -.42, fold: .72, trip: .5, open: -.22, held: .30 };
  const segD = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, u = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a.x + dx * u - p.x, a.y + dy * u - p.y) };
  const LB = [['tN', 0, .72], ['tF', 1, .72], ['kN', 0, 1.7], ['kF', 1, 1.7], ['hN', 2, .92], ['hF', 3, 1.05], ['eN', 2, 1.6], ['eF', 3, 1.6]];
  function touch(S, w, wi, P, B) {
    const h = S.h; if (S.t - w.last < .26) return; const Q = whoPts(w);
    if (h.turn && w.st !== 'idle' && w.st !== 'wind' && w.st !== 'hit') for (const li of [2, 3]) { // the turn she dances is the turn that takes him over her hip
      const p = P[li === 2 ? 'hN' : 'hF'], m = S.marks.find(m => m.who === wi); if (!m || !h.aim[li] || (h.str[li] && h.str[li].t > 0) || Math.hypot(p.x - Q.ch.x, p.y - Q.ch.y) > .42) continue;
      w.hp = 0; m.x = p.x; m.y = p.y; S.zone = 'throw'; S.move = 'Throw'; strike(S, w, m, -Math.sign(w.x - h.x || 1) * 3.4, 4, false); return }
    for (const [k, li, mass] of LB) {
      const A = h.aim[li], st = h.str[li]; if (!h.user[li] || (st && st.t > .015) || (A ? A.k !== k : k[0] === 'e' || k[0] === 'k')) continue; // only the limb she threw, once it is on its way
      if (li > 1 && ((h.will[li - 2] && h.will[li - 2].k !== 'hit') || (h.grip[li - 2] && h.grip[li - 2].k === 'who'))) continue; let p = P[k]; const vx = (p.x - B[k].x) / DT, vy = (p.y - B[k].y) / DT, s = Math.hypot(vx, vy); if (s < 1.5 || s > 40) continue;
      const zoneAt = p => Math.hypot(p.x - Q.hd.x, p.y - Q.hd.y) < .185 ? 'head' : segD(p, Q.pel, Q.ch) < .175 ? 'body' : Math.min(segD(p, Q.pel, Q.kN), segD(p, Q.kN, Q.aN), segD(p, Q.pel, Q.kF), segD(p, Q.kF, Q.aF)) < .1 ? 'legs' : null; let zone = zoneAt(p);
      if (k[0] === 't' && A && A.w === wi && zone !== A.z) { const a = P['a' + k[1]], n = P['k' + k[1]], late = st && st.t < -.09, on = (f, t, u) => ({ x: f.x + (t.x - f.x) * u, y: f.y + (t.y - f.y) * u }); let q = [on(p, a, .5), a, ...(late ? [on(a, n, .3)] : [])]; q = q.find(q => zoneAt(q) === A.z) || (late && !zone && q.find(zoneAt)); if (q) { p = q; zone = zoneAt(q) } } // a kick lands with the whole foot, not with the tip of a toe
      if (!zone || vx * (w.x - h.x) < -1.5 || (A && zone !== A.z && Math.hypot(p.x - A.x, p.y - A.y) > .17 && !(k[0] === 't' && zone !== 'legs' && st && st.t < -.09))) continue; w.last = S.t;
      let pw = mass * s + Math.max(0, h.vx * Math.sign(w.x - h.x)) * .7; if (h.turn) pw *= 1.45;  if (w.st === 'open' || w.st === 'reel' || w.st === 'fold' || w.st === 'trip' || w.st === 'held') pw *= 1.5; if (zone === 'head') pw *= 1.15;
      const spin = !!h.turn, air = !h.ground, name = li < 2 ? (k[0] === 'k' ? (air ? 'Flying knee' : 'Knee') : spin ? 'Spinning kick' : air ? 'Flying kick' : zone === 'legs' ? 'Sweep' : Math.abs(h.ab[li]) > .4 ? 'Roundhouse' : zone === 'head' ? 'High kick' : 'Front kick') : k[0] === 'e' ? 'Elbow' : spin ? 'Backfist' : Math.abs(w.x - h.x) < .56 && vy > 0 ? 'Uppercut' : li === 2 ? 'Jab' : 'Cross';
      const m = S.marks.find(m => m.who === wi); if (air) pw *= 1.25; if (name === 'High kick') pw += 2.6;
      if (w.mem === name && (w.tough || 1) > 1 && w.st === 'idle' && !spin && !air) { w.mem = ''; w.vx = clamp(vx * .12, -.8, .8); h.v[li < 2 ? li * 3 + 1 : 7 + (li - 2) * 2] += 3; h.str[li] = null; w.next = Math.min(w.next, S.t + .35); S.ev.push(['guarded', p.x, p.y, wi]); return } // the same blow twice, and he is waiting for it
      w.mem = name; const dmg = clamp((pw - 1.4) / 5, .34, 1.4); w.hp -= dmg;
      // what she gives, she feels: the limb gives back and her body stops against theirs
      const o = li < 2 ? li * 3 : 6 + (li - 2) * 2; h.v[o] *= -.25; h.v[o + 1] = Math.abs(h.v[o + 1]) * .5 + 3; h.str[li] = null; h.vx *= .72;
      if (w.hp <= 0 || !m) { if (m) { m.x = p.x; m.y = p.y; const boost = clamp(pw / 6, .7, 1.5); S.zone = zone; S.move = name; strike(S, w, m, vx * boost, zone === 'legs' ? 1.4 : vy * boost, false) } return }
      w.st = zone === 'head' ? 'reel' : zone === 'body' ? 'fold' : 'trip'; w.stT = .42 + dmg * .7; w.vx = clamp(vx * .32, -2.6, 2.6); if (S.tok === wi) S.tok = -1; w.next = S.t + 1.1; S.ev.push(['crack', p.x, p.y, vx, vy, dmg, wi, name]); return;
    }
  }
  function stepWho(S, w, i, light) {
    const h = S.h, d = h.x - w.x, ad = Math.abs(d); if (light && ad > 3.4) return;
    let pose = S.world && w.pose !== 'offer' ? WAIT : w.a0 || (w.a0 = (S.world ? POSES : DANCE)[w.pose]), lean = 0, k = 90, sp = 0; const live = S.world === 1 && w.g <= S.g && h.dead < 0;
    if (w.nap && S.world) { pose = NAP; lean = NAPL + Math.sin(S.t * .9 + i) * .03; k = 60; w.st = 'idle'; w.vx *= .9; if (S.tok === i) S.tok = -1 }
    else if (!S.world || (S.opt && S.opt.calm)) { w.st = 'idle'; w.vx *= .9; if (S.tok === i) S.tok = -1 }
    else if (live && w.shoot && w.st === 'idle') { w.dir = d > 0 ? 1 : -1 }
    else if (live || w.st !== 'idle') {
      if (w.st === 'idle' || w.st === 'wind') { w.dir = d > 0 ? 1 : -1 } w.stT -= DT; let want = 0;
      if (w.st === 'idle') {
        pose = FIGHT.guard; lean = LEAN.guard; if (ad > 1.12 && ad < 3.4) want = w.dir * (S.tok === i || S.tok == null || S.tok < 0 ? 1.15 : ad > 2.3 ? .8 : ad < 1.75 ? -.7 : 0); else if (ad < .50) want = -w.dir * .4;
        if (!w.next) w.next = S.t + .9 + i % 3 * .35;
        if (ad < 1.28 && S.t > w.next && h.ground && !(S.tok >= 0 && S.tok !== i)) { S.tok = i; w.st = 'wind'; w.stT = .56; w.kind = ['high', 'low', 'high', 'boot'][(w.n++ + i) % 4]; S.ev.push(['wind', w.x]) }
      } else if (w.st === 'wind') { const lo = w.kind === 'boot'; pose = lo ? FIGHT.load : FIGHT.wind; lean = lo ? LEAN.load : LEAN.wind; if (ad > .95) want = w.dir * .9; if (w.stT <= 0) { w.st = 'hit'; w.stT = .24; w.done = 0; S.ev.push(['swing', w.x]) } }
      else if (w.st === 'hit') {
        pose = FIGHT[w.kind]; lean = LEAN[w.kind]; k = 520; want = w.dir * 1.5;
        if (!w.done && w.stT < .17) {
          const Q = whoPts(w), P = pts(h), boot = w.kind === 'boot', f = boot ? Q.tN : Q.hN, arm = Math.min(segD(f, P.eN, P.hN), segD(f, P.eF, P.hF), h.feet[0].m === 'free' ? segD(f, P.kN, P.aN) : 1, h.feet[1].m === 'free' ? segD(f, P.kF, P.aF) : 1);
          const on = Math.hypot(f.x - P.hd.x, f.y - P.hd.y) < .19 || segD(f, P.pel, P.ch) < (boot ? .20 : .17);
          if (arm < .13 && (on || Math.abs(f.x - P.ch.x) < .55) && h.user.some(Boolean)) { w.done = 1; w.st = 'open'; w.stT = .95; w.vx = -w.dir * 1.2; S.tok = -1; w.next = S.t + 1.5; S.ev.push(['block', f.x, f.y]) }
          else if (on && !h.turn) {
            w.done = 1; h.hurt = S.t - h.hurtT > 5 ? 1 : h.hurt + 1; h.hurtT = S.t; h.vx += w.dir * 1.7; h.lv += w.dir * (w.kind === 'high' ? 6.5 : -4); h.launch = null; h.str = [null, null, null, null]; h.tx = h.x + w.dir * .3; h.feet.forEach((q, j) => q.m === 'free' && swing(h, j, h.x + w.dir * .3)); S.ev.push(['struck', f.x, f.y, w.dir]);
            if (h.hurt >= 3) fall(S, w.dir * 2.6, 1.6, 'beaten');
          }
        }
        if (w.stT <= 0) { w.st = 'idle'; w.next = S.t + 1.25; if (S.tok === i) S.tok = -1 }
      } else { pose = FIGHT[w.st] || FIGHT.reel; lean = LEAN[w.st] || 0; k = 210; if (w.stT <= 0) { w.st = 'idle'; w.stT = 0 } }
      if (w.st === 'idle' || w.st === 'wind' || w.st === 'hit') w.vx += (want - w.vx) * 7 * DT; else w.vx *= 1 - 3.2 * DT;
      for (const o of S.who) if (o !== w && o.hitT < 0 && !away(S, o) && Math.abs(o.x - w.x) < 1.05 && S.tok !== i) w.vx += Math.sign(w.x - o.x || 1) * (6 + 10 * (1.05 - Math.abs(o.x - w.x))) * DT;
      if (ad < .40 && h.ground && !(h.by > S.t)) { w.vx += -Math.sign(d || 1) * 9 * DT; w.x -= Math.sign(d || 1) * (.40 - ad) * 9 * DT } sp = clamp(Math.abs(w.vx) / 1.3, 0, 1);
    }
    w.x += w.vx * DT; w.ph += w.vx * w.dir * DT * 4.4; const s = Math.sin(w.ph), c = Math.cos(w.ph), walk = (w.st === 'idle' || w.st === 'wind') && S.world ? sp : 0;
    w.tw = (w.tw || 0) + ((w.st === 'hit' && w.kind !== 'boot' ? .6 : w.st === 'wind' ? -.45 : 0) - (w.tw || 0)) * (w.st === 'hit' ? 22 : 9) * DT;
    w.lean += (lean - w.lean) * Math.min(1, Math.sqrt(k) * 1.1 * DT);
    for (let j = 0; j < 11; j++) { let to = pose[j]; if (walk > .05 && j < 6) to = to * (1 - walk) + walk * [s * .5, .3 + Math.max(0, c) * .7, 0, -s * .5, .3 + Math.max(0, -c) * .7, 0][j]; w.v[j] += ((to - w.a[j]) * k - w.v[j] * 2 * Math.sqrt(k) * .86) * DT; w.a[j] += w.v[j] * DT }
    const m = S.marks.find(m => m.who === i); if (m && !m.hit) { const Q = whoPts(w), q = S.world ? Q.hd : palm(Q, w.dir); m.x = q.x; m.y = q.y }
  }

  // Everyone takes up room. Where two would share a spot, the second passes behind: how far upstage each must stand
  const TR = [['pel', 'ch'], ['ch', 'hd'], ['pel', 'kN'], ['pel', 'kF']];
  function room(list, R = .36) {
    const z = []; list.forEach((P, i) => { let zi = 0; for (let j = 0; j < i; j++) { const Q = list[j]; if (Math.abs(P.pel.x - Q.pel.x) > 1.3) continue; let d = 9; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { if (a > 1 && b > 1) continue; const [p, q] = TR[a], [r, s] = TR[b], m = Math.min(segD(P[p], Q[r], Q[s]), segD(P[q], Q[r], Q[s]), segD(Q[r], P[p], P[q]), segD(Q[s], P[p], P[q])); d = Math.min(d, m + (a > 1 || b > 1 ? .10 : 0)) } const need = Math.sqrt(Math.max(0, R * R - d * d)); if (need > 0 && zi > z[j] - need) zi = z[j] - need } z.push(zi) }); return z;
  }

  // ---- the bank is not an empty floor. A desk to go over, a shutter to go under, a stranger to go around ----
  // Only the body is stopped. Hands and feet are free to reach past, and she helps: she tucks, ducks and slides by herself.
  const OB = { reach: .16, clear: .16 };
  function obstacles(S, was) {
    const h = S.h; for (const [i, o] of S.obs.entries()) {
      if (o.k === 'gate') { const Q = was; o.y += (Math.max(Math.abs(Q.hd.x - o.x) < .5 ? Q.hd.y + .13 : 0, S.g >= o.g ? o.low : 2.7) - o.y) * 2.6 * DT; if (o.y > 2 && Math.abs(Q.hd.x - o.x) < .3) o.y = Math.max(o.y, Q.hd.y + .13); if (S.g >= o.g && !o.fell) { o.fell = 1; S.ev.push(['gate', o.x]) } }
      if (o.k === 'civ') { const m = S.marks.find(m => m.civ === i), go = (m && m.hit) || (h.turn && Math.abs(o.x - h.x) < .62); if (go) o.gone = 1; o.out += ((o.gone ? 1 : 0) - o.out) * 5 * DT }
      if (S.world !== 1) continue;
      const w = (o.w || 0) / 2, d = h.x - o.x, side = was.pel.x < o.x ? -1 : 1, ad = Math.abs(d); if (ad > 1.6) continue;
      const wall = r => { const x = o.x + side * r; if ((h.x - x) * side >= 0) return; if (Math.abs(h.vx) > .9 && !(h.gait && h.gait.stop != null)) S.ev.push(['bump', o.x, h.y]); if (h.gait) h.gait.stop = x; h.x = x; h.vx *= h.ground ? 0 : -.15; if (h.ground && (h.tx - x) * side < 0) h.tx = x };
      if (o.k === 'desk') { if (h.vault && h.vault.i === i) continue;
        if (h.ground) { const e = o.x + side * (w + .03), f_ = side < 0 ? e - .19 : e; h.feet.forEach((f, j) => { if (f.m === 'swing' && (f.to - f_) * side < 0) f.to = f_; if (f.m === 'pin' && (f.x - f_) * side < -.02) swing(h, j, f_); if (f.m === 'free') { const T = j ? was.tF : was.tN; if (T.y < o.h && (T.x - e) * side < 0 && h.v[j * 3] * -side > 0) h.v[j * 3] *= .3 } }) }
        const R = w + OB.reach, way = Math.abs(h.vx) > .3 ? Math.sign(h.vx) : Math.abs(h.go || 0) > .2 ? Math.sign(h.go) : 0, to = -Math.sign(d) * way; // touching the desk takes her speed, never her mind: she still goes the way she jumped
        if (!h.ground && ad < R + .55 && to > 0) { if (h.vy > 0 && !o.on && h.air < .1) { h.vy = Math.max(h.vy, 3.1); if (Math.abs(h.vx) < 2.2) h.vx = way * 2.2 } // over it like a hurdle: one leg long in front, one folded behind
          const f = h.vx >= 0 ? 0 : 3, b = 3 - f; if (!h.user[f / 3]) { h.t[f] = 92 * D; h.t[f + 1] = 8 * D } if (!h.user[b / 3]) { h.t[b] = -58 * D; h.t[b + 1] = 74 * D }
        }
        if (ad < R) {
          const top = o.h + OB.clear, up = !h.ground && h.vy > 0 && h.y < top - .03;
          if (!o.on && up) { h.x = o.x + side * R; } // going up beside it: rise first, then across
          else if (h.ground || h.y < o.h - .04) { if (!o.on) wall(R) }
          else { o.on = 1; const s = Math.sign(h.vx) || -side; if (h.y < top) { h.y = Math.min(top, h.y + 3 * DT); if (h.vy < 0) { h.vy = 0; if (!o.slid) { o.slid = 1; S.ev.push(['slide', o.x]) } } } if (Math.abs(h.vx) < 2.1) h.vx += (s * 2.1 - h.vx) * 9 * DT; h.L *= 1 - 6 * DT; h.rot *= 1 - 7 * DT }
        } else { o.on = 0; o.slid = 0 }
      } else if (o.k === 'gate' && o.y < 2.2) {
        const P = pts(h), low = h.ty < .74 || h.y < .72; if (h.ground && ad < .95 && low) h.lt = 1.0 * (h.tx >= h.x ? 1 : -.2); // a low body folds forward by itself
        const top = Math.max(P.hd.y + .11, P.ch.y + .10), hit = Math.abs(P.hd.x - o.x) < .20 || Math.abs(P.ch.x - o.x) < .20 || (was.hd.x - o.x) * (P.hd.x - o.x) < 0;
        if (ad < .62 && low && h.ground) { h.ty = Math.min(h.ty, .50); h.tw *= .9 }
        if (hit && top > o.y) { const s = was.hd.x < o.x ? -1 : 1, over = top - o.y, gapx = Math.min((P.hd.x - o.x) * s - .19, (P.ch.x - o.x) * s - .12); if (Math.abs(h.vx) > 1.1) S.ev.push(['bump', o.x, o.y]);
          if (h.ground && low) { h.y = Math.max(.40, h.y - 1.8 * DT); h.lean += clamp(1.15 - h.lean, 0, 3.6 * DT) } else h.lean += clamp(-h.lean, -2 * DT, 2 * DT);
          if (gapx < 0) h.x += s * Math.min(-gapx, .05); h.vx = s * Math.max(0, h.vx * s) * .4; if (!low && h.ground && (h.tx - h.x) * s < 0) h.tx = h.x;
          const N = pts(h); if (Math.abs(N.hd.x - o.x) < .16 || Math.abs(N.ch.x - o.x) < .12) o.y = Math.max(o.y, Math.min(N.hd.y, top) + .02) } // caught right under it: it rides up on her
      } else if (o.k === 'civ' && !o.gone) wall(.40);
    }
    if (S.world === 1) for (const w of S.who) if (w.hitT < 0) for (const o of S.obs) if (o.k !== 'civ') { const r = (o.w || .2) / 2 + .26, e = w.x - o.x; if (Math.abs(e) < r) { w.x = o.x + (e < 0 ? -r : r); w.vx = 0 } }
  }

  // a hand or a foot is never drawn inside the furniture: it goes on top, or stays in front
  function clear(P, obs) {
    if (!obs) return P; for (const o of obs) if (o.k === 'desk') { const w = o.w / 2 + .05, top = o.h + .05; if (Math.abs(P.pel.x - o.x) > 1.4) continue; const s = P.pel.x < o.x ? -1 : 1, over = P.pel.y > o.h + .10 && Math.abs(P.pel.x - o.x) < w + .45;
      const fix = (q, r) => { const d = w + r - Math.abs(q.x - o.x), u = top + r - q.y; if (d <= 0 || u <= 0) return q; return over || u < d * .8 ? { x: q.x, y: q.y + u } : { x: o.x + s * (w + r), y: q.y } };
      const Q = { ...P }; for (const i of ['N', 'F']) { const a = fix(P['a' + i], .05), t = fix(P['t' + i], .01), dx = a.x - P['a' + i].x, dy = a.y - P['a' + i].y; Q['a' + i] = a; Q['t' + i] = dy > 0 || dx ? fix({ x: P['t' + i].x + dx, y: P['t' + i].y + dy }, .01) : t; Q['k' + i] = fix(P['k' + i], .05); Q['h' + i] = fix(P['h' + i], .02) } P = Q } return P
  }

  // ---- which way she faces. The physics always thinks she faces right; when she faces left the whole room is held up to a mirror for that step ----
  const mrag = r => { if (!r) return; for (const q of r.p) { q.x = -q.x; q.ox = -q.ox } r.dir = -(r.dir || 1); if (r.box && !r.box.m) r.box = r.box.map(b => ({ ...b, x: -b.x, s: -b.s })) };
  function mirror(S) {
    const h = S.h; S.mir = -S.mir; h.dir = -h.dir; h.x = -h.x; h.vx = -h.vx; h.tx = -h.tx; h.hx = -h.hx; h.go = -(h.go || 0); h.ax = -(h.ax || 0); if (h.launch) h.launch.vx = -h.launch.vx; if (h.way) h.way.x1 = -h.way.x1; if (h.gait) { const g = h.gait; g.x0 = -g.x0; g.x1 = -g.x1; g.v0 = -g.v0; g.v1 = -g.v1; if (g.stop != null) g.stop = -g.stop } mrag(h.rag);
    for (const f of h.feet) { f.x = -f.x; f.fx = -f.fx; f.to = -f.to; f.x0 = -f.x0 } h.aim = h.aim.map(q => q && { ...q, x: -q.x, ox: -(q.ox || 0) });
    for (const m of S.marks) m.x = -m.x; for (const o of S.obs) o.x = -o.x; for (const b of S.bul) { b.x = -b.x; b.vx = -b.vx } for (const q of S.things) { q.x = -q.x; q.vx = -q.vx } for (const q of h.grip) if (q && q.x != null) q.x = -q.x; for (const q of h.will) if (q && q.x != null) q.x = -q.x; if (h.vault) { const v = h.vault; v.x0 = -v.x0; v.x1 = -v.x1; v.hx = -v.hx; v.s = -v.s }
    for (const w of S.who) { w.x = -w.x; w.vx = -w.vx; w.dir = -w.dir; mrag(w.rag) }
    if (S.pal) { const p = S.pal; p.x = -p.x; p.vx = -p.vx; p.dir = -p.dir; if (p.home != null) p.home = -p.home }
  }
  const mev = e => { if (typeof e[1] === 'number' && e[0] !== 'group') e[1] = -e[1]; if (e[0] === 'hit' || e[0] === 'crack') e[3] = -e[3]; return e };
  const mP = P => { for (const k of KEYS) if (P[k]) P[k] = { ...P[k], x: -P[k].x }; P.dir = -(P.dir || 1); return P };
  // half way round: her other side is towards us now, so near and far change places
  function aboutFace(h) {
    h.about = 0; h.dir = -h.dir; h.yaw = 0; h.pt = [null, null]; const X = q => 2 * h.x - q, sw = (a, i, j) => { const q = a[i]; a[i] = a[j]; a[j] = q };
    for (const a of [h.a, h.v, h.t, h.e, h.ev]) { sw(a, 0, 3); sw(a, 1, 4); sw(a, 2, 5); sw(a, 6, 8); sw(a, 7, 9) }
    for (const a of [h.user, h.str, h.strain, h.ab, h.abt, h.aim]) { sw(a, 0, 1); sw(a, 2, 3) } h.aim = h.aim.map(q => q && { ...q, x: q.w >= 0 && h.mx != null ? 2 * h.mx - q.x : X(q.x), k: q.k[0] + (q.k[1] === 'N' ? 'F' : 'N') });
    sw(h.grip, 0, 1); sw(h.will, 0, 1); for (const q of h.grip) if (q && q.k === 'thing') q.sw = 1; if (h.vault) h.vault.li ^= 1; if (h.way && h.way.up >= 0) h.way.up ^= 1; if (h.gait && h.gait.up >= 0) h.gait.up ^= 1; sw(h.feet, 0, 1); for (const f of h.feet) { f.x = X(f.x); f.fx = X(f.fx); f.to = X(f.to); f.x0 = X(f.x0) } h.tw = -h.tw; h.twt = -h.twt; h.twv = -h.twv;
  }
  function step(S, light) {
    if (S.h.dir < 0 && S.h.dead < 0) { mirror(S); stepR(S, light); mirror(S); S.ev.forEach(mev) } else stepR(S, light);
    if (S.h.about && S.h.dead < 0) aboutFace(S.h);
    if (S.g < S.groups && S.pals[S.np] && S.pal && !S.pal.on && S.pal.left && S.g >= S.pals[S.np].g - 2) { const q = S.pals[S.np++]; S.pal = makePal(q.x, q.stay) } // he is already waiting where she will need him next
    if (S.acts && S.g < S.groups && S.acts[S.g] !== S.world && S.h.dead < 0) { S.world = S.acts[S.g]; S.tok = -1; S.ev.push(['cross', S.h.x, S.h.y, S.world]) } // the whole of her goes over, and she stays until that part is done
  }

  // he moves while she winds up. She keeps her eyes on him: the blow goes to the same place on his body, wherever he has got to
  function follow(S) {
    const h = S.h; if (!h.ground || h.launch || h.turn) return; let P = null;
    const W0 = h.gait || h.way, A0 = W0 && h.aim.find(A => A && A.w >= 0 && S.who[A.w].hitT < 0); // she stops where the blow will reach him, not where it would have reached him
    if (A0) { const w = S.who[A0.w]; if (A0.gap == null) { A0.gap = W0.x1 - w.x; if (A0.k[0] === 't' && Math.abs(A0.gap) < 0.96) A0.gap = Math.sign(A0.gap || -1) * 0.96 } const to = clamp(w.x + A0.gap, W0.x1 - .03, W0.x1 + .03); if (h.gait) h.gait.x1 = to; if (h.way) h.way.x1 = to; h.tx = to }
    for (let i = 0; i < 4; i++) { const A = h.aim[i], st = h.str[i], w = A && A.w >= 0 && S.who[A.w]; if (!w || !st || st.t < -.34 || w.hitT >= 0 || (i > 1 && h.will[i - 2] && h.will[i - 2].k !== 'hit')) continue;
      A.x = w.x + A.ox; if (i > 1 || A.z === 'head' || st.t > .05 || A.k[0] === 'e' || A.k[0] === 'k' || (i < 2 && h.feet[i].m !== 'free')) continue;
      P = P || pts(h); const o = i < 2 ? i * 3 : 6 + (i - 2) * 2, B = i < 2 ? P.pel : P.ch, co = Math.max(.5, Math.cos(h.abt[i] || 0)), dx = (A.x - B.x) / co, dy = (A.y - B.y) / co;
      if (i < 2) { const [q, k] = ik(dx, dy, TH, SH + FT * .93, 1); h.t[o] = hipTo(h, i, q); h.t[o + 1] = clamp(k, 0, LIM.knee * D) } else { const [q, e] = ik(dx, dy, UA, FA, -1); h.t[o] = shoulder(h, i - 2, q + P.R); h.t[o + 1] = clamp(e, 0, LIM.elbow * D) } }
  }
  // a move is not over while the blow she threw is still in the air
  function arrives(D, T) {
    if (!D.h.aim.some(q => q && q.w >= 0)) return T; const q = clone(D, true); for (let t = DT; t < T + .62; t += DT) { step(q, true); if (q.h.dead >= 0 || q.ev.some(e => e[0] === 'struck')) return T; if (q.ev.some(e => e[0] === 'hit' || e[0] === 'crack' || e[0] === 'guarded')) return t > T - .24 ? Math.round((t + .26) / DT) * DT : T } return T
  }
  const LIMB_OF = { tN: 0, tF: 1, hN: 2, hF: 3 };
  function stepR(S, light) {
    const h = S.h; S.ev = []; S.t += DT;
    const before = h.dead < 0 ? pts(h) : null; if (h.dead < 0 && (h.ground || !h.pose0 || h.about0 !== h.dir)) h.pose0 = { a: h.a.slice(), lean: h.lean, ab: h.ab.slice() }; h.about0 = h.dir;
    if (h.dead < 0) {
      follow(S);      const air = !h.ground, over_ = h.vault ? stepVault(S) : false;
      if (S.world && h.ground && !h.launch && !h.guard && !h.turn && !(S.pal && S.pal.held)) { // walking or running, her arms swing against her legs; they are never left hanging in the air
        const go = Math.min(1, Math.abs(h.vx) / 1.6), sw = clamp(h.a[HN] - h.a[HF], -1.1, 1.1) * .42 * go; if (!h.user[2]) { h.t[SN] = .14 - sw; h.t[EN] = .62 + go * .75 } if (!h.user[3]) { h.t[SF] = -.06 + sw; h.t[EF] = .55 + go * .75 } }
      for (let i = 0; i < 11; i++) {
        if (h.ground && i < 6 && h.feet[i / 3 | 0].m !== 'free') continue;
        // the hand arrives after the elbow, the elbow after the shoulder
        const drag = i === SN || i === SF ? .62 : i === EN || i === EF ? .3 : i === HN || i === HF ? .16 : 0, q = h.a[i] - h.rot - (i > 5 ? h.lean : 0);
        const pull = drag * (-(h.ax || 0) * Math.cos(q) - (h.ay || 0) * Math.sin(q)) / .3;
const li = i < 6 ? i / 3 | 0 : i < 10 ? 2 + (i - 6 >> 1) : -1, st = li >= 0 ? h.str[li] : null;
let tt = h.t[i]; if (h.ground && i > 5 && i < 10 && !(h.str[2] || h.str[3])) { // arms belong to the step: gathered low in the plie, then thrown up with the jump. In a walk they breathe against the legs
          if (h.launch && h.launch.t > .13 && !(S.pal && S.pal.on)) tt = (S.world ? [-34, 66, -46, 60] : [34, 34, 14, 36])[i - 6] * D; else if (h.gait && !S.world && i % 2 === 0 && !(S.pal && S.pal.on)) tt += clamp(h.a[HN] - h.a[HF], -1, 1) * (i === 6 ? -.13 : .13) }
        { const w = st || h.aim.some(Boolean) || h.guard ? 60 : !h.ground ? 17 : h.launch ? 20 : clamp(7.3 / (h.pace || .66), S.world ? 14 : 7, 16); h.ev[i] += (w * w * (tt - h.e[i]) - 2 * w * h.ev[i]) * DT; h.e[i] += h.ev[i] * DT } // a muscle takes a moment to pull: she eases into everything
let to = h.e[i], ks = KS[i], kd = KD[i];
        if (st) {
          if (st.t > 0) { if (i === KN || i === KF) to = 2; else if (i === HN || i === HF) to *= st.soft ? .72 : .8; else if (i === SN || i === SF) to -= .75; else if (i === EN || i === EF) to = 2.1; ks *= 2.2; kd *= 1.45 } else { ks *= st.k; kd *= Math.sqrt(st.k) * (st.soft ? 1 : .82) }
        }
        h.v[i] = clamp(h.v[i] + (clamp((to - h.a[i]) * ks, -PW[i], PW[i]) - h.v[i] * kd + clamp(pull, -26, 26)) * DT, -SP[i], SP[i]); h.a[i] += h.v[i] * DT;
      }
      // a raised leg is paid for by the spine
      h.str.forEach((s, i) => { if (s && !(h.half && h.turn && h.aim[i]) && ((!h.gait && !h.way) || (i > 1 && h.will[i - 2] && h.will[i - 2].k === 'throw'))) s.t -= DT });
      for (let i = 0; i < 4; i++) { const to = i < 2 && h.ground && h.feet[i].m !== 'free' ? 0 : h.abt[i]; h.ab[i] += clamp((to - h.ab[i]) * 9, -7, 7) * DT }
      let bal = 0; if (h.ground) h.feet.forEach((f, i) => { if (f.m === 'free') { const q = h.a[i * 3]; bal += q < -.55 ? (-q - .55) * .24 : q > 1.35 ? -(q - 1.35) * .22 : 0 } });
      if (h.pir && !h.ground) h.pir = null;
      if (h.pir) {
        const p = h.pir; p.t += DT; const set = (i, s, e, z) => { if (p.arms[i]) { h.t[6 + i * 2] = s * D; h.t[7 + i * 2] = e * D; h.abt[2 + i] = z } };
        if (p.t < p.w) { h.ty = S.world ? .80 : .78; h.twt = -p.d * .30; set(0, 74, 22, .15); set(1, -14, 30, .75) }
        else {
          if (!p.up) { p.up = true; h.twt = 0; if (p.legs) { h.t[HF] = 62 * D; h.t[KF] = 122 * D; h.t[PF] = 1.3; h.abt[1] = .75; h.user[1] = 1; h.feet[1] = { m: 'free' }; if (h.feet[0].m === 'pin') h.tx = h.feet[0].x - .07 } if (S.world === 0) h.ty = .985 }
          const u = clamp((p.t - p.w) / p.s, 0, 1), F = v => v < .22 ? v * v / .44 / .71 : v < .64 ? (v - .11) / .71 : 1 - (1 - v) ** 2 / .72 / .71, y = F(u) * p.a; h.spun = (h.spun || 0) + Math.abs(y - (p.y || 0)); h.yaw = wrap(h.yaw + y - (p.y || 0)); p.y = y; h.turn = p.a - y;
          if (u < .80) { set(0, 58, 74, .10); set(1, 62, 72, .10) } else { set(0, 78, 14, .35); set(1, -34, 12, .75) }
          if (u >= 1) { h.turn = 0; if (h.half) { h.about = 1; h.half = 0; h.yaw = Math.PI * p.d } else h.yaw = 0; h.pir = null; if (p.legs) h.feet.forEach((f, i) => f.m === 'free' && swing(h, i, h.x + (i ? -.22 : .14))); h.ty = h.low || (S.world ? STAND : .84); h.soak = .22 }
        }
      } else if (h.turn) { const d = Math.sign(h.turn), w = d * (h.half && Math.abs(h.turn) + (h.spun || 0) < 3.3 ? (h.ground ? 4 : 5.5) + 8 * Math.sin(Math.min(Math.PI, Math.abs(h.turn))) : Math.min(15, 6 + Math.abs(h.turn) * 5)); /* an about-face gathers and settles */ if (Math.abs(h.turn) <= Math.abs(w * DT)) { h.turn = 0; if (h.half) { h.about = 1; h.half = 0; h.yaw = Math.PI * d } else h.yaw = 0; if (h.ground) h.feet.forEach((f, i) => f.m === 'free' && !(h.aim[i] && h.str[i]) && swing(h, i, h.x + (i ? -.06 : .14))) } else { h.turn -= w * DT; h.yaw += w * DT } h.spun = (h.spun || 0) + Math.abs(w * DT) }
      h.twv += ((h.twt + (h.gait && !h.guard ? clamp(h.a[HN] - h.a[HF], -1, 1) * (S.world ? .13 : .09) : 0) - h.tw) * 260 - h.twv * 24) * DT; h.tw += h.twv * DT;
      if (h.ground) { // a thrown limb pushes back on the body that threw it, and she leans into every start and stop
        const A = h.pose0, L = churn(fk(0, 1, 0, h.lean, A.a), fk(0, 1, 0, h.lean, h.a), i => i > 7 || (i > 1 && h.feet[i % 2].m === 'free')), d = L - (h.churn || 0); h.churn = L; h.lv -= clamp(d / .11 * .42, -.6, .6);
        bal += clamp((h.ax || 0) * .034, -.15, .15) } else { h.churn = 0; bal -= clamp(h.rot, -.6, .6) * .55 }
      h.lv += ((h.lt + clamp(bal, -.30, .30) - h.lean) * 74 - h.lv * 16.5) * DT; const vx0 = h.vx, vy0 = h.vy; h.lean += h.lv * DT;
      if (over_) { h.gait = null } else if (h.ground) {
        const w = h.L; h.L += (-h.rot * 80 - w * 15) * DT; h.rot += h.L * DT;
        let rising = false;
        if (h.launch) {
          const l_ = h.launch; if (l_.run && !l_.off) { l_.off = 1; const T = Math.round((l_.t - .08) / DT) * DT, s = Math.sign(l_.vx); setOff(S, h.x + l_.run * s, T, l_.n, -1, Math.min(Math.abs(l_.vx) * .7, 1.9) * s).jump = 1 }
          h.launch.t -= DT;
          if (h.launch.t <= 0) {
            h.gait = null;
            const l = h.launch; h.vx = l.vx; h.go = l.vx; h.vy = l.vy; h.launch = null; h.push = l.spin || 1e-9; h.deep = 0; S.ev.push(['leap']);
            const lead = Math.abs(l.vx) > 1.1 && !h.user[0] && !h.user[1] && !(S.pal && S.pal.on) ? ((f => (f[0].x ?? f[0].to) < (f[1].x ?? f[1].to))(h.feet) === (l.vx > 0) ? 0 : 1) : -1; if (lead >= 0 && h.feet[1 - lead].m === 'pin') h.feet[lead] = { m: 'free' }; // off one foot: the other leg brushes through and goes up in front
            const big = Math.abs(l.vx) > 1.3, u = h.user, F_ = [80, 5, 76], B_ = [-66, 8, 76], fwd = lead === 1 ? 1 : 0, set = (o, v) => v.forEach((q, j) => h.t[o + j] = q * D);
            if (!u[0]) set(0, big ? ((fwd === 0) === (l.vx > 0) ? F_ : B_) : [58, 112, 76]);
            if (!u[1]) set(3, big ? ((fwd === 1) === (l.vx > 0) ? F_ : B_) : [-6, 4, 76]);
            if (!u[2]) set(6, big ? [-62, 10] : [118, 44]);
            if (!u[3]) set(8, big ? [128, 12] : [124, 40]);
            h.lt = big ? .06 : 0;
          }
        }
        if (h.way && !h.turn && !h.about && !h.launch) { /* not until she has come right round: a step planned a moment too early is planned for the other foot */ const w = h.way; h.way = null; w.x1 = face(S, h.x, w.x1); setOff(S, w.x1, w.t, w.n, w.up, w.up >= 0 ? 0 : w.foe ? (w.x1 - h.x) / w.t * .4 : null) }
        if (h.soak > 0) { h.soak -= DT; if (h.soak <= 0 && h.ty < STAND) h.ty = tall(h) }
        if (h.push) rising = true;
        else if (h.gait) { walk(S); h.tip = 0 }
        else {
          let sh = 0; const fr = h.feet.findIndex(f => f.m === 'free'), su = fr < 0 ? null : h.feet[1 - fr];
          if (su && su.m === 'pin' && !(S.pal && S.pal.on)) { // her weight has to stay over that one foot
            const off = com(h) - (su.x - .05); sh = clamp(-off, -.17, .17); h.tip = Math.abs(off) > .15 && !h.turn ? h.tip + DT : Math.max(0, h.tip - DT * 2);
            if (h.y > .95) { h.hold += DT; if (h.hold > 2.6 && h.ty > STAND) h.ty = STAND } else h.hold = 0;
            if (h.tip > .55) { h.tip = 0; swing(h, fr, com(h) + Math.sign(off) * .12); h.ty = .8; h.tx = h.x + Math.sign(off) * .12; h.lv += Math.sign(off) * 1.6; S.ev.push(['stumble']) }
          } else { h.tip = 0; h.hold = 0 }
          const lg = h.aim.some(Boolean) ? 1.9 : 1; const tx = h.way && h.turn && !h.way.foe && !h.aim.some(Boolean) ? h.x + clamp(h.tx - h.x, -.05, .05) : h.tx; /* she turns first, on her spot, and then she walks */ h.hx += (tx - h.hx) * (1 - Math.exp(-(h.aim.some(Boolean) ? 22 : 13) * DT)); h.hy += (h.ty - h.hy) * (1 - Math.exp(-16 * DT)); h.vx += ((h.hx + sh - h.x) * 66 * lg - h.vx * 14.5 * Math.sqrt(lg)) * DT;
          h.vy += ((h.hy - h.y) * 78 - h.vy * 14.5) * DT;
          if (h.ty < .7 && h.y < .72 && !h.launch) h.deep = .5;
          else if (!h.launch) h.deep = Math.max(0, h.deep - DT);
        }
        const gw = h.gait || h.onGait; h.onGait = h.gait; if (!gw) h.x += h.vx * DT; h.y = Math.max(.38, h.y + h.vy * DT);
        let over = -1;
        h.feet.forEach((f, i) => {
          if (f.m === 'free') { h.pt[i] = null; return }
          let x = f.x, y = 0, lift = 0;
          if (f.m === 'swing') {
            if (!f.gait && !f.close) { const c = h.x + h.vx * .12; f.to += (clamp(f.to, c - .46, c + .5) - f.to) * (1 - Math.exp(-22 * DT)) } // she steps to where she is going to be, not to where she was when she decided
            f.t = Math.min(1, f.t + DT / (f.gait ? f.T : clamp(.19 + Math.abs(f.to - f.fx) * .16, .2, h.aim.some(Boolean) ? .24 : .34) + (f.close ? .08 : 0))); const q = Math.max(0, f.t), s = f.gait ? q * q * q * (10 + q * (6 * q - 15)) : q * q * (3 - 2 * q);
            const from = f.fx + (h.x - f.x0) * Math.min(1, f.fy / .4); /* a leg in the air travels with her hips; it is not nailed to the spot where it left off */ x = from + (f.to - from) * s; y = f.fy * (1 - s) ** 1.7 + (f.gait ? (S.world ? .13 * Math.sin(Math.PI * q ** .8) ** 1.3 : .050 * Math.sin(Math.PI * q ** .75) ** 1.2) : Math.sin(Math.PI * q) * (f.close ? .015 : .07)); lift = f.gait ? (S.world ? .8 : 1.12) * (1 - ease(clamp((q - .18) / .82, 0, 1))) : S.world ? (1 - q) * 1.1 : 1.22 * (1 - q * q * q); /* a dancer's foot is pointed until the toe finds the floor, then rolls down through it */
            if (f.t >= 1) { h.feet[i] = { m: 'pin', x: f.to }; S.ev.push(['tap']); if (S.sore && !S.world && i === (h.dir > 0 ? 1 : 0)) { h.vy -= .55 * S.sore; h.vx *= 1 - .12 * S.sore; S.ev.push(['ache', h.x, .1, S.sore]) } } // the bad foot: she gives a little every time she stands on it, and only in the life where it hurts
          }
          const o = plantLeg(h, i, x, y, lift); if (f.m === 'pin') over = Math.max(over, o);
          if (f.m === 'pin' && o > .02 && !rising && !h.gait) swing(h, i, h.x + h.vx * .16 + (h.vx > 0 ? .16 : -.1));
        });
        if (rising && (over > 0 || h.y > 1.06)) {
          h.ground = false; h.L = (h.push > 1e-8 || h.push < 0 ? h.push : 0) * inertia(h); h.push = 0; h.air = 0; h.flipped = false; h.v[NK] = 0;
        } else if (!rising) {
          const free = h.feet.some(f => f.m === 'free'), mv = h.feet.some(f => f.m === 'swing');
          if (!mv && !h.gait && !h.way && !(h.launch && h.launch.run)) {
            const px = h.x + h.vx * .14, A = h.feet[0], B = h.feet[1];
            if (free) { if (Math.abs(h.tx - h.x) > .8) h.feet.forEach((f, i) => f.m === 'free' && swing(h, i, h.tx + .1)) }
            else if (Math.abs((A.x + B.x) / 2 - .07 - px) > .24) {
              const s = px > (A.x + B.x) / 2 ? 1 : -1, i = (A.x < B.x) === (s > 0) ? 0 : 1;
              swing(h, i, clamp(h.tx, h.x - .4, h.x + .4) + (s > 0 ? .2 : -.12));
            }
          }
        }
      } else {
        const I = inertia(h);
        if (h.spin) { h.L += h.spin * I * .75; h.spin = 0 }
        h.air += DT; h.pt = [null, null]; h.hx = h.x + h.vx * .2; h.hy = STAND; const was = h.vy; h.vy -= G * (S.opt && S.opt.g || 1) * DT;
        { // her weight flies the arc, not her hips: they hang from it. What the limbs swing one way, the trunk pays for the other way
          const A = h.pose0, now = fk(h.x, h.y, h.rot, h.lean, h.a, 1, h.ab), old = A ? fk(h.x, h.y, h.rot, A.lean, A.a, 1, A.ab) : now, c0 = body(old), c1 = body(now), Lr = churn(old, now);
          h.x += h.vx * DT - (c1.x - c0.x); h.y += h.vy * DT - (c1.y - c0.y); const w = clamp((h.L - Lr) / I, -14, 14) * DT, n2 = fk(h.x, h.y, h.rot + w, h.lean, h.a, 1, h.ab), c2 = body(n2), c3 = { x: c1.x + h.x - now.pel.x, y: c1.y + h.y - now.pel.y }; h.rot += w; h.x -= c2.x - c3.x; h.y -= c2.y - c3.y; h.pose0 = { a: h.a.slice(), lean: h.lean, ab: h.ab.slice() };
        }
        if (was > 0 && h.vy <= 0 && !h.flipped) { h.flipped = true; if (S.fl !== 'none') { S.world ^= 1; S.ev.push(['flip', h.x, h.y]) } }
        const r = wrap(h.rot), eta = h.vy < 0 ? (h.y - .84) / -h.vy : 9;
        if (eta < .27 && Math.abs(r) < 1.3) { // she reaches for the floor
          const P = pts(h), i = h.vx > .8 ? (P.tN.x > P.tF.x ? 0 : 1) : (P.tN.y < P.tF.y ? 0 : 1), o = i * 3, b = (1 - i) * 3;
          h.t[o] = 13 * D + r; h.t[o + 1] = 9 * D; h.t[o + 2] = 55 * D;
          if (!h.user[1 - i]) { h.t[b] = -34 * D + r; h.t[b + 1] = 26 * D }
          h.ev[o] = 0; h.e[o] += (h.t[o] - h.e[o]) * 14 * DT; h.v[o] += (h.t[o] - h.a[o]) * 110 * DT;
        }
        const P = pts(h), lo = P.tN.y < P.tF.y ? 0 : 1, tip = lo ? P.tF : P.tN;
        if (h.vy < 0 && (tip.y <= .02 || h.y < .74)) {
          if (Math.abs(r) > 1 || Math.min(P.hd.y, P.ch.y) < .3) fall(S, h.vx, h.vy * .4, 'fall');
          else {
            const vd = h.vy; h.ground = true; h.rot = r; h.L = clamp(h.L / I, -4, 4);
            const x = clamp(tip.x, h.x - .15, h.x + .42);
            h.feet[lo] = { m: 'swing', fx: tip.x, fy: Math.max(0, tip.y), to: x, t: .6, x0: h.x };
            h.feet[1 - lo] = { m: 'free' }; const q = lo ? P.tN : P.tF;
            h.feet[1 - lo] = { m: 'swing', fx: q.x, fy: Math.max(0, q.y), to: h.x + h.vx * .2 + (h.vx >= 0 ? .1 : -.12), t: -.35, x0: h.x };
            h.tx = h.x + h.vx * .26; h.ty = .72; h.soak = .24; h.lt = 0; /* she comes down through the foot into a plie, and out of it */ h.vy *= .8; h.air = 0;
            if (!h.user[2]) { h.t[SN] = 72 * D; h.t[EN] = 16 * D } if (!h.user[3]) { h.t[SF] = -58 * D; h.t[EF] = 10 * D }
            { const loud = clamp((-vd - 2.05) / 1.9, 0, 1) * (h.quiet ? .30 : 1); S.ev.push(['land', h.x, loud]); h.quiet = 0; heard(S, h.x, loud) } if (S.fl === 'air' && S.world !== S.home) { S.world = S.home; S.ev.push(['flip', h.x, h.y]) }
          }
        } else if (h.y < .3 || P.hd.y < .12) fall(S, h.vx, 0, 'fall');
      }
      h.ax = (h.ax || 0) * .8 + (h.vx - vx0) / DT * .2; h.ay = h.ground ? (h.ay || 0) * .8 + clamp((h.vy - vy0) / DT, -40, 40) * .2 : 0;
    } else if (h.rag && !light) stepRag(h.rag);
    if (S.obs.length && h.dead < 0) obstacles(S, before); if (S.things.length) stepThings(S);
    if (S.pal) stepPal(S);

    // hands and feet against the marks
    if (h.dead < 0) {
      const P = pts(h);
for (const m of S.marks) {
        if (m.hit || (m.bank && S.world !== 1) || (S.world && m.who >= 0 && !(S.who[m.who].nap === 1 && !gone(S, S.who[m.who]))) || (m.part != null && m.part !== S.part[S.g]) || (m.g > S.g && (S.strict || m.hold || m.turn || m.by))) continue;
        if (S.world && m.who >= 0) { sleeping(S, S.who[m.who], m, P); continue } if (m.via === 'soft') continue;
        if (m.turn) { // turning is counted wherever she turns, and two single turns are two turns. Only a stranger has to be turned round where he stands
          if (m.via) { if (Math.abs(m.x - h.x) < .75 && (h.spun || 0) > m.turn * 6.1) { strike(S, null, m, 0, 1.5, false); h.spun = 0 } m.sp = h.spun || 0; continue }
          m.x = h.x; m.sp = (m.sp || 0) + Math.max(0, (h.spun || 0) - (h.spun0 || 0)); if (m.sp > m.turn * 6.1) strike(S, null, m, 0, 1.5, false); continue }
        let on = null; for (const k of m.by || ['hN', 'hF', 'tN', 'tF']) {
          const li = LIMB_OF[k]; if (li != null && Math.abs(h.ab[li]) > .5) continue; const q = P[k], r = m.who < 0 ? m.r || (m.hold ? .27 : .23) : .2;
          if ((m.past && (q.x - m.x) * S.mir > m.past) || (q.x - m.x) ** 2 + (q.y - m.y) ** 2 < r * r) { on = k; break }
        }
        if (m.hold) { m.p = clamp((m.p || 0) + (on ? DT : -DT * .7), 0, m.hold); if (m.p < m.hold - 1e-6) continue }
        if (on) { const b = before[on], q = P[on]; strike(S, S.who[m.who], m, (q.x - b.x) / DT, (q.y - b.y) / DT, false) }
      }
      h.spun0 = h.spun || 0; hands(S, P, before);
      if (S.world) S.who.forEach((w, i) => { if (w.hitT < 0 && !away(S, w) && Math.abs(w.x - h.x) < 2) touch(S, w, i, P, before) });
      for (const b of S.bul) {
        b.x += b.vx * DT;
        const seg = (p, q, r) => { const dx = q.x - p.x, dy = q.y - p.y, u = clamp(((b.x - p.x) * dx + (b.y - p.y) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(p.x + dx * u - b.x, p.y + dy * u - b.y) < r };
        if (seg(P.pel, P.ch, .11) || Math.hypot(P.hd.x - b.x, P.hd.y - b.y) < .125) { b.x = 1e6; fall(S, b.vx * .7, 1.6, 'shot') }
      }
    } else for (const b of S.bul) b.x += b.vx * DT;
    S.bul = S.bul.filter(b => Math.abs(b.x - h.x) < 9);

    S.who.forEach((w, i) => { if (w.hitT < 0 && !gone(S, w)) stepWho(S, w, i, light) });
    for (const w of S.who) {
      if (w.rag && !light) {
        stepRag(w.rag); const c = w.rag.p[1], sp = Math.hypot(c.x - c.ox, c.y - c.oy) / DT;
        if (sp > 2.4 && S.t - w.hitT < .8) S.who.forEach((o, i) => {
          if (o !== w && o.hitT < 0 && !away(S, o) && Math.abs(o.x - c.x) < .42 && c.y < 1.9) { const m = S.marks.find(m => m.who === i); if (m) strike(S, o, m, (c.x - c.ox) / DT, (c.y - c.oy) / DT, true) }
        });
      }
      if (w.hitT < 0 && w.shoot && !(S.opt && S.opt.calm) && !away(S, w) && w.g <= Math.min(S.g, S.gt == null ? S.g : S.gt)) { // nobody opens fire on her in the middle of a move that was already under way
        if (w.next > 1e8) w.next = S.t + .5;
        if (!h.ground || h.turn && h.half) w.next = Math.max(w.next, S.t + .45); // never while she's helpless in the air, or with her back to him, turning round
        const lands = S.t + (Math.abs(h.x - w.x) - .62) / 4.4, end = (S.t0 || 0) + (S.T || 0); if (S.t >= w.next && h.dead < 0 && Math.abs(h.x - w.x) > 2.1 && (!S.T || S.t > end || lands < end - .05 || lands > end + .48)) { // and a shot either lands inside the move she can see coming, or leaves her time to answer it. Inside his gun he cannot use it: no shot she has no answer to
          w.next = S.t + 1.5; w.dir = h.x > w.x ? 1 : -1;
          S.bul.push({ x: w.x + w.dir * .62, y: 1.36, vx: w.dir * 4.4 }); S.ev.push(['fire', w.x]);
        }
      }
    }
    while (S.g < S.groups && S.marks.every(m => m.g !== S.g || m.hit)) {
      S.g++; if (S.g === S.groups) { S.done = S.t; S.ev.push(['done']) } else S.ev.push(['group', S.g]);
    }
  }

  // Look ahead without touching the real thing.
  function look(S, T) {
    const q = clone(S, true), arc = [], does = [], path = [], hits = [], cracks = [], names = {}; let struck = false, when = 9; let ghost = null, danger = false, landed = false, loud = null, woke = false;
    for (let t = 0, i = 0; t < (q.things.some(T => T.hot) ? 2.6 : Math.max(T + .75, S.pal && S.pal.on ? 2.2 : 1.35)); t += DT, i++) {
      if (!ghost && t >= T - 1e-6) ghost = { ...pts(q.h), rot: q.h.rot, yaw: q.h.yaw, ground: q.h.ground };
      if (ghost && (q.h.dead >= 0 || (q.h.ground && t > T + .16 && !q.things.some(T => T.hot) && !(t < T + .8 && q.h.will.some((W, i) => W && W.k === 'throw' && q.h.grip[i]))))) break;
      step(q, true);
      for (const e of q.ev) { if (e[0] === 'hit' && !ghost) { hits.push(e[7]); names[e[7]] = e[9] } if (e[0] === 'crack' && !ghost) cracks.push([e[6], e[5], e[7]]); if (e[0] === 'guarded' && !ghost) cracks.push([e[3], 0, 'He is waiting for that']); if (e[0] === 'struck') struck = true; if (!ghost && ['take', 'grab', 'plant', 'throw'].includes(e[0])) does.push(e); if (e[0] === 'fall' || e[0] === 'shot' || e[0] === 'beaten') danger = e[0]; if (e[0] === 'land') { landed = true; if (loud == null) loud = e[2] } if (e[0] === 'woke') woke = true }
      if (i % 5 === 0 && (!q.h.ground)) path.push(v2(q.h.x, q.h.y)); if (i % 3 === 0) for (const T of q.things) if (T.hot) arc.push(v2(T.x, T.y));
      if (danger) { when = t; ghost = ghost || { ...pts(q.h), rot: q.h.rot, ground: false }; break }
    }
    return { when, hp: q.who.map(w => w.hitT >= 0 ? 0 : w.hp), end: q, ghost: ghost || { ...pts(q.h), rot: q.h.rot, ground: q.h.ground }, path, arc, does, hits, cracks, names, struck, strain: S.h.strain, danger, landed, loud, woke };
  }

  // ---- a hand-staged scene. Each group is a list of: ['light',x,y,{by,hold}] ['hips',x,y] ['turn',x,n] ['who',x,pose,shoot] ['hand',x] ----
  const GAP = { who: .64, desk: .62, civ: .58, hand: .66, gate: .5 };
  function spread(G) { // nobody stands in anybody's lap: along the whole scene, whoever is too close to the one before is moved on, and everything after with them
    const all = G.flat().filter(q => GAP[q[0]] && !(q[0] === 'who' && q[2] === undefined)).sort((a, b) => a[1] - b[1]), cuts = []; let sh = 0; for (let i = 1; i < all.length; i++) { const need = GAP[all[i][0]] + GAP[all[i - 1][0]] - (all[i][1] - all[i - 1][1]); if (need > .001) { sh += need; cuts.push([(all[i][1] + all[i - 1][1]) / 2, sh]) } }
    const at = x => { let s = 0; for (const [c, v] of cuts) if (x > c) s = v; return Math.round((x + s) * 100) / 100 }; return cuts.length ? G.map(g => g.map(q => q[0] === 'life' ? q : [q[0], at(q[1]), ...q.slice(2)])) : G;
  }
  function stage(q) {
    if (!q.asis) q = { ...q, stage: spread(q.stage) };
    const marks = [], who = [], obs = [], pals = [], acts = [], things = []; let pal = null, stay = q.stay;
    q.stage.forEach((G, g) => { acts[g] = g ? acts[g - 1] : q.world || 0; G.forEach(([k, x, y, o]) => {
      if (k === 'life') { acts[g] = x; return } // from here on she is in this life, until a later group says otherwise
      if (k === 'desk') { obs.push({ k, x, w: .56, h: .92, g, kind: y | 0 }); marks.push({ x, y: 1.50, g, who: -1, by: ['pel'], r: .30, past: .46, via: k }) }
      else if (k === 'gate') { obs.push({ k, x, w: .16, y: 2.7, low: 1.28, g }); marks.push({ x: x + .12, y: .55, g, who: -1, by: ['pel'], r: .24, past: .40, via: k }) }
      else if (k === 'exit') obs.push({ k, x, g });
      else if (k === 'civ') { marks.push({ x, y: 1.2, g, who: -1, turn: 1, via: k, civ: obs.length }); obs.push({ k, x, g, kind: y | 0, out: 0, gone: 0 }) }
      else if (k === 'thing') { things.push({ x, y: y || .07, k: o || 'bag', w: acts[g], g }) } else if (k === 'take') { marks.push({ x, y, g, who: -1, thing: things.length, by: [] }); things.push({ x, y, k: o || 'bag', w: acts[g], g }) }
      else if (k === 'light') marks.push({ x, y, g, who: -1, ...(o || {}) }); else if (k === 'soft') marks.push({ x, y: .07, g, who: -1, via: k, by: [] }); else if (k === 'hips') marks.push({ x, y, g, who: -1, by: ['pel'] });
      else if (k === 'turn') marks.push({ x, y: 1.2, g, who: -1, turn: y }); else if (k === 'hand') { if (pal == null) pal = x; pals.push({ x, g, stay: y || q.stay }); const P = fk(x, STAND, 0, 0, makePal(x).a, -1); marks.push({ x: P.hN.x, y: P.hN.y, g, who: -2 }) }
      else { who.push({ x, dir: -1, pose: y, shoot: o === 1, tough: o && o.tough, nap: o && o.nap ? 1 : 0, g }); const nap = o && o.nap, P = nap ? napPts({ x, dir: -1 }) : fk(x, STAND, 0, 0, (acts[g] ? POSES : DANCE)[y], -1), q = nap ? P.ch : acts[g] ? P.hd : palm(P, -1); marks.push({ x: q.x, y: q.y, g, who: who.length - 1, ...(nap ? { nap: 1, by: ['hN', 'hF'] } : {}) }) }
    }) });
    const part = []; acts.forEach((w, g) => part[g] = g ? part[g - 1] + (acts[g] !== acts[g - 1]) : 0); if (part[part.length - 1]) { marks.forEach(m => m.part = part[m.g]); who.forEach(w => { w.life = acts[w.g]; w.part = part[w.g] }) } // nothing in the next part can be touched before she gets there
    return { marks, who, obs, things, groups: q.stage.length, pal, pals, acts, part, stay: pals.length ? pals[0].stay : stay, world: acts[0], look: q.look || null, flip: q.flip, mood: q.mood, sore: q.sore, strict: q.bare };
  }

  // ---- the empty room: anything, anywhere, in any order ----
  const FP_ = ['high', 'guard', 'back', 'lunge', 'passe', 'kick'], WIDE = { light: 0, bag: 0, dancer: .34, roses: .34, hand: .40, desk: .62, civ: .42, gate: .40 };
  const MOODS = { quiet: { up: -16, soft: 10 }, proud: { up: 6, soft: 2 }, tender: { up: -6, soft: 14, back: .06 }, wild: { up: 12, soft: 0, back: .10 } };
  function spotFor(items, k, x) { // nothing is ever put inside something else, or on top of her
    const r = WIDE[k] || 0, solid = items.filter(q => WIDE[q[0]]), ok = v => !r || (Math.abs(v) >= r + .30 && solid.every(q => Math.abs(q[1] - v) >= r + WIDE[q[0]])); x = clamp(x, -14, 40); for (let d = 0; d < 12; d += .1) for (const v of [x + d, x - d]) if (ok(v)) return Math.round(v * 100) / 100; return x;
  }
  function roomStage(R) {
    const o = R.opt || {}, it = [], seen = {}; let hand = false;
    (R.items || []).forEach(([k, x, y], i) => { if (!(k in WIDE) || !Number.isFinite(x)) return; if (k === 'hand') { if (hand) return; hand = true }
      it.push(k === 'light' ? ['light', x, clamp(y || 1.8, .3, 3.1)] : k === 'dancer' ? ['who', x, FP_[i % 6]] : k === 'roses' ? ['who', x, 'offer', 1] : k === 'hand' ? ['hand', x, 9] : k === 'bag' ? ['thing', x, (R.items || []).some(q => q[0] === 'desk' && Math.abs(q[1] - x) < .30) ? .97 : .12, 'bag'] : [k, x, 0]) });
    const t = stage({ asis: 1, world: R.world ? 1 : 0, stage: [it], flip: o.leap === false ? 'none' : 'always', mood: MOODS[o.mood] || null, sore: o.sore || 0 }); t.groups = 0; t.part = t.acts = null; t.marks.forEach(m => { if (m.via) m.bank = 1 }); t.things = (t.things || []).flatMap(q => [{ ...q, w: 1, k: 'bag' }, { ...q, w: 0, y: .12, k: 'rose' }]); // desks, shutters and strangers belong to the bank
     t.opt = { calm: !!o.calm, safe: !!o.safe, g: clamp(o.g || 1, .4, 1.3) }; return t;
  }

  // ---- takes ----
  function take(n) {
    let s = n * 7919 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const marks = [], who = []; let g = 0;
    let pal = null;
    // a small pas de deux: take his hand, a long arabesque while he holds her, then the lift
    const duet = x => { pal = x; const P = fk(x, STAND, 0, 0, makePal(x).a, -1); marks.push({ x: P.hN.x, y: P.hN.y, g, who: -2 }); g++; lamp(x - 1.62, 1.42); g++; lamp(x + .85, 2.45); g++ };
    const lamp = (x, y) => marks.push({ x, y, g, who: -1 });
    const body = (x, pose, shoot) => {
      who.push({ x, dir: -1, pose, shoot: !!shoot, g }); const P = fk(x, STAND, 0, 0, POSES[pose], -1);
      marks.push({ x: P.hd.x, y: P.hd.y, g, who: who.length - 1 });
    };
    if (n === 1) {
      lamp(.5, 1.86); g++; body(1.12, 'high'); g++; duet(2.55);
      body(5.6, 'guard'); body(6.25, 'lunge'); g++; body(9.4, 'offer', 1); g++;
      lamp(11.1, 2.32); body(12.7, 'high'); g++; body(14, 'lunge'); body(14.6, 'guard'); body(15.2, 'high'); g++;
    } else {
      let x = .3; const names = ['guard', 'high', 'lunge', 'kick', 'back', 'passe'], pick = () => names[rnd() * names.length | 0], len = Math.min(5 + (n >> 1), 9);
      for (let i = 0; i < len; i++) {
        if (i === 2) { x += 1.9; duet(x); x += 2.6 }
        const k = i === 0 ? 0 : rnd();
        if (k < .25) { x += .9; body(x, pick()); lamp(x - .55, 1.95) }
        else if (k < .5) { x += 2.3 + rnd() * .5; lamp(x, 2.12 + rnd() * .24); x += .8 }
        else if (k < .72) { x += 1.3; body(x, pick()); body(x + .62, pick()); x += .4 }
        else { x += 3.2; body(x, 'offer', 1); if (n > 3) { body(x + 1, pick()) } }
        g++; x += .5;
      }
      x += 1.2; body(x, pick()); body(x + .6, pick()); body(x + 1.2, pick()); g++;
    }
    return { n, marks, who, groups: g, pal };
  }
  return { reach, reaching, STEPS, stepCmd, named, offer, SEG, body, roomStage, spotFor, MOODS, WIDE, clear, EASY, WAIT, room, rival, order, whoPts, freshWho, LIM, UA, FA, TH, SH, FT, palPts, DT, KEYS, POSES, REST, STAND, fk, pts, ragPts, beat, make, clone, step, pace, perform, look, slice, finale, beginTurn, reachHand, reachFoot, moveHips, moveHead, take, stage, clamp, wrap };
})();
if (typeof module !== 'undefined') module.exports = Sim;
