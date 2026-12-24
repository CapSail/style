// STYLE: touch, time, camera, replay, story and the empty room.
{
  const $ = i => document.getElementById(i), cv = $('c'), c = cv.getContext('2d'), V = Draw.V, cl = Sim.clamp, lerp = (a, b, t) => a + (b - a) * t;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let joy = 0, pain = 0; let S, draft, hist = [], film = [], mode = 'tale', chap = 0, free = false, seen, cmd, peek, run = null, rep = null, back = null, slow = 0, cam = { x: .4, y: 0, z: 1, ox: 0, oy: 0, k: 1, yaw: .16, pitch: .07, ty: .16, tp: .07 }, gsk = null, shake = 0, stop = 0, punch = 0, dpr = 1, shown = 0, flipT = 1, flipAt = { x: 0, y: 1 }, wake = 0, erupt = 0, holdGo = false, grab = null, line = [], phrase = [], reel = [], dirty = false, dcap = 3, lag = 0, tool = null, after = null, lastTick = -1, custom = null, sc = 0, veil = 1, lite = false;
  const YAW = .16, PITCH = .07, store = { get(k, d) { try { return JSON.parse(localStorage.getItem('style.' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('style.' + k, JSON.stringify(v)) } catch { } } };
  seen = store.get('open', 0);
  const LIMBS = ['hN', 'hF', 'tN', 'tF'], JOINTS = ['eN', 'eF', 'kN', 'kF'], HANDLES = [...LIMBS, ...JOINTS, 'pel', 'ch', 'hd', 'spin'];
  const NAME = { hN: 'Right hand', hF: 'Left hand', tN: 'Right foot', tF: 'Left foot', eN: 'Right elbow', eF: 'Left elbow', kN: 'Right knee', kF: 'Left knee', pel: 'Hips', ch: 'Chest', hd: 'Head', spin: 'Turn' };

  // ---- scenes ----
  const SC = () => STORY[chap].scenes ? STORY[chap].scenes[sc] : STORY[chap];
  function begin(i, words = true, k = 0) {
    takeOn = null; $('film').hidden = true;
    chap = i; sc = STORY[i].scenes ? Math.min(k, STORY[i].scenes.length - 1) : 0; free = false; tool = null; const q = SC(); let t; if (q.stage) t = Sim.stage(q); else { t = Sim.take(q.seed); t.world = q.world } setup(t); $('tools').hidden = true;
    if (words) { talk(q.open, () => { veil = 1; pose() }, true) } else { veil = 1; pose() } store.set('at', i); store.set('sc', sc); if (i < OPEN) store.set(i ? 'scmax' + i : 'scmax', Math.max(sc, store.get(i ? 'scmax' + i : 'scmax', 0)));
  }
  // the empty room: Cap's floor, any way they like it
  const ROOM0 = { world: 0, items: [['light', 1, 2.1], ['dancer', 2.4, 0], ['dancer', 3.1, 0], ['light', 4.6, 2.5]], opt: {} };
  function beginFree() { free = true; custom = store.get('room', null) || copy(ROOM0); custom.opt = custom.opt || {}; tool = null; buildFree(); $('tools').hidden = false; toolbar(); pose() }
  function buildFree(keep) {
    const old = keep && S; setup(Sim.roomStage(custom), old); if (!old) return;
    S.h = old.h; S.h.grip = S.h.grip.map(q => q && q.k === 'thing' ? null : q); S.h.will = [null, null]; S.world = old.world; S.t = old.t; S.hits = old.hits; shown = S.world; flipT = 1; for (const m of S.marks) if (old.marks.some(q => q.hit && q.x === m.x && q.y === m.y)) { m.hit = true; if (m.who >= 0) { const w = old.who.find(q => q.x === m.x || Math.abs(q.x - S.who[m.who].x) < .01); if (w) S.who[m.who] = w } }
  }
  function relight() { // everything has been touched: the room can start over around her
    if (!free || !custom.opt.again || !S.marks.length || S.marks.some(m => !m.hit && !(m.bank && S.world !== 1))) return; for (const m of S.marks) m.hit = false; S.who = Sim.make(Sim.roomStage(custom)).who; S.tok = -1;
  }
  function setup(t, keep) {
    clearTimeout(curtain); line = []; phrase = [];
    Stage.rooms(t.look || null); S = Sim.make(t); hist = []; if (!keep) film = []; run = rep = back = null; shown = S.world; flipT = 1; wake = 0; erupt = 0; slow = 0; lastTick = -1; if (!keep) { cam.ox = cam.oy = 0; cam.z = 1 } after = null; $('end').hidden = true; if (!keep) { film.push(shot()); cam.x = S.h.x + .5 } theme(); document.body.classList.remove('film');
  }
  const pale = w => { const r = Stage.rm(w); return r === 1 || r === 3 }, OPEN = 2; // rooms where the words are dark; and how many chapters are finished
  function theme() { const r = Stage.rm(shown | 0), L = document.body.classList; L.toggle('w1', pale(shown | 0)); for (const k of [3, 4, 5]) L.toggle('r' + k, r === k) }

  // ---- posing: `draft` is the same moment with her new orders in it ----
  function pose() {
    mode = 'pose'; shown = S.world; theme(); Sound.room(S.world); clearCmd(); $('tale').hidden = true; $('end').hidden = true; $('bar').hidden = false; $('top').hidden = false; hint(); buttons(); Sound.open(false);
  }
  function clearCmd() { cmd = { pose: null, use: [], bend: [null, null, null, null], hip: null, head: 0, chest: 0, turn: 0, limb: [null, null, null, null], joint: [null, null, null, null] }; plan() }
  function plan() {
const o = Sim.order(S, cmd); draft = o.D; peek = o.P; peek.edit = !!(cmd.hip || cmd.head || cmd.chest || cmd.turn || cmd.limb.some(Boolean) || cmd.joint.some(Boolean) || cmd.pose); peek.name = Sim.named(draft.h, S.world); gsk = Stage.skeleton(peek.ghost, { world: S.world, air: !peek.ghost.ground }); nowSk = null; buttons();
  }
  const THOUGHTS = {
    fall: ['Again.', 'From the pickup.', 'Nobody saw that. I saw that.', 'Ilse would say nothing. That\u2019s how you\u2019d know.', 'The floor is honest. I\u2019ll give it that.', 'Once more, and this time don\u2019t be brave, be accurate.', 'I have fallen in better shoes than these.'],
    shot: ['Too tall. Everyone always tells me I\u2019m too tall.', 'He told me with his shoulder. I wasn\u2019t listening.', 'Under it. Or over it. Not through it, Style.', 'Teo would have a joke here. I\u2019d like to live long enough to hear it.'],
    flow: ['There it is. Nobody\u2019s driving. There it is.', 'My hands got there before I did.', 'This. This is the only quiet I know.', 'If it always felt like this I\u2019d never have needed anyone.'],
    hold: ['He puts his hand where the breath is.', 'You can\u2019t lie to someone who\u2019s holding you up.'],
    struck: ['That\u2019s going to be a colour tomorrow.', 'He led with it. I watched him lead with it. I stood there.', 'Breathe out when it lands. Breathe out. There.', 'Hands up. Hands. Up.'],
    block: ['Forearm. Now he\u2019s open. Now, now.', 'He gave me the count. I\u2019m taking it.', 'Thank you. My turn.'],
    bump: ['Not through it. Over, under or around.', 'Solid. All right. There\u2019s always another way out.', 'Wood is not a partner.'],
    stumble: ['My weight went for a walk without me.', 'Too far off the foot. Come back over it.', 'Nobody can hold that. I\u2019ve tried for years.'],
    deep: ['Thighs burning. Good. Hello. Still here.'],
    loud: ['Too loud. A foot first. Point it at the floor on the way down.', 'That, the whole house heard. Smaller, or softer.', 'Let the toe get there before the rest of me.'],
    woke: ['He\u2019s awake. That was me. That was my heel.', 'Good morning. Sorry.', 'Snow, I said. That was a piano.'],
    idle: ['I could stay in this second for a while.', 'Take your time. I never got to.', 'The dust is very pretty from inside it.']
  };
  let aside = '', used = {}, streak = 0, idleT = 0;
  const think = k => { const l = THOUGHTS[k], n = used[k] = (used[k] ?? -1) + 1; aside = l[n % l.length] };
  function hint() {
    const m = !free && SC().mid, i = S.g; const said = hint.g !== i || !aside; let q = free ? aside : said ? (m[i] || aside) : aside, who = ''; if (Array.isArray(q)) [who, q] = q; $('say').textContent = q; $('say').dataset.who = who; hint.g = i; aside = ''; $('say').classList.toggle('on', !!$('say').textContent);
  }
  function buttons() { const key = S.world + ' ' + !!S.h.ground; if (stepRow.key !== key) { stepRow.key = key; stepOn = ''; if (!$('steps').hidden) stepRow() } const ed = !!(peek && peek.edit), n = line.length + (ed && line.length ? 1 : 0); $('back').disabled = !(hist.length || line.length || ed); $('back').textContent = ed ? 'Clear pose' : line.length ? 'Take back' : 'Rewind'; $('then').hidden = mode !== 'pose' || !ed || peek.danger || line.length > 10 || S.done >= 0; $('go').innerHTML = n > 1 ? `Go<small>${n} moves</small>` : 'Go'; $('look').hidden = !(cam.ox || cam.oy || cam.z !== 1 || Math.abs(cam.ty - YAW) > .02 || Math.abs(cam.tp - PITCH) > .02) }

  // ---- a line of moves: pose one, add it, pose the next from where it leaves her. Go dances the whole line live, without a stop ----
  const copy = q => JSON.parse(JSON.stringify(q));
  function carry() { const rags = S.who.map(w => w.rag), hr = S.h.rag; hist.push({ S: Sim.clone(S), n: film.length }); if (hist.length > 80) hist.shift(); S = draft; S.who.forEach((w, i) => w.rag = rags[i]); S.h.rag = hr }
  function addMove() {
    if (mode !== 'pose' || !S) return; if (dirty) { dirty = false; plan() } if (!peek.edit || peek.danger || S.done >= 0) return;
    const was = S, E = Sim.clone(draft); Sim.clone(S).who.forEach((w, i) => E.who[i].rag = w.rag); const end = Sim.perform(E, peek.T + (peek.rest || 0)); if (end === 'dead') { think('fall'); hint(); return }
    line.push({ cmd: copy(cmd), S: was }); S = E; Sound.fx.pick(); buzz(8); const w = S.world; if (w !== shown) flipT = 1; pose(); if (S.done >= 0) { $('say').textContent = 'That is the end of the scene. Press Go.'; $('say').classList.add('on') }
  }
  $('then').onclick = addMove;
  // ---- steps she knows by name. A tap makes the whole shape; every limb can still be moved after it ----
  let stepOn = '', stepSide = 0;
  function stepRow(show) {
    if (show != null) $('steps').hidden = !show; $('stepb').setAttribute('aria-expanded', !$('steps').hidden); if ($('steps').hidden) return; if (stepRow.w !== S.world) { $('steps').scrollLeft = 0; stepRow.w = S.world }
    $('steps').replaceChildren(...Sim.STEPS.filter(q => q[1] === S.world).map(([n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.className = n === stepOn ? 'on' : ''; b.disabled = !S.h.ground && !['Run'].includes(n); b.onclick = () => doStep(n); return b }));
  }
  function doStep(n) {
    if (mode !== 'pose' || !S.h.ground) return; stepSide = n === stepOn ? stepSide + 1 : 0; const q = Sim.stepCmd(S, n, n === 'Pirouette' ? stepSide : stepSide % 2); if (!q) { $('say').textContent = n === 'Vault' ? 'I need a desk in front of me for that.' : 'Nobody is close enough for that.'; $('say').classList.add('on'); return }
    stepOn = n; Object.assign(cmd, q); Sound.start(); Sound.fx.pick(); buzz(6); plan(); const y = $('steps').scrollLeft; stepRow(); $('steps').scrollLeft = y;
  }
  $('stepb').onclick = () => { if (mode === 'pose') stepRow($('steps').hidden) };
  // ---- a hand that could do more than one thing asks, right beside the hand ----
  const DO = { hit: 'Hit', grab: 'Grab', take: 'Take it', plant: 'Lean on it', throw: 'Throw', keep: 'Keep hold', drop: 'Let go' }; let asked = '';
  function askHands() {
    const box = $('hands'); if (mode !== 'pose' || tool || (grab && grab.k !== 'look') || !peek) { if (asked) { box.replaceChildren(); asked = '' } return }
    const L = []; for (let i = 0; i < 2; i++) { const q = cmd.limb[i]; if (!q || cmd.joint[i]) continue; const o = Sim.offer(S, i, q.x, q.y).map(e => e.k).filter((k, j, a) => a.indexOf(k) === j); if (o.length > 1) L.push([i, o, o.includes(cmd.use[i]) ? cmd.use[i] : o[0]]) }
    const key = JSON.stringify(L); if (key !== asked) { asked = key; box.replaceChildren(...L.map(([i, o, now]) => { const g = document.createElement('div'); g.dataset.i = i; for (const k of o) { const b = document.createElement('button'); b.type = 'button'; b.textContent = DO[k]; b.className = k === now ? 'on' : ''; b.setAttribute('aria-pressed', k === now); b.onclick = () => { cmd.use[i] = k; Sound.fx.pick(); plan() }; g.append(b) } return g })) }
    for (const g of box.children) { const [x, y] = at(LIMBS[+g.dataset.i]), W = g.offsetWidth; g.style.transform = `translate(${cl(x - W / 2, 8, V.w - W - 8) | 0}px,${g._y = cl(at('hd')[1] - 104 - (box.children.length > 1 && g === box.children[0] ? 58 : 0), V.h > V.w ? 136 : 62, V.h - 230) | 0}px)`; c.strokeStyle = S.world ? '#3b2230' : '#fff6e8'; c.lineWidth = 2; c.globalAlpha = .6; c.setLineDash([2, 6]); c.lineCap = 'round'; c.beginPath(); c.moveTo(cl(x, W / 2 + 8, V.w - W / 2 - 8), g._y + 54); c.lineTo(x, y - 9); c.stroke(); c.setLineDash([]); c.globalAlpha = 1 }
  }
  function nextMove() { cmd = phrase.shift(); plan(); carry(); run = { evs: run ? run.evs : [], T: peek.T + (phrase.length ? 0 : peek.rest || 0), t: 0, acc: run ? run.acc : 0 } }
  const idle = { g: -1, n: 0 };
  function go() {
    if (mode !== 'pose' || !S) return; if (dirty) { dirty = false; plan() } Sound.start(); Sound.open(true); store.set('line', 1);
    if (line.length) { goFrom = film.length - 1; phrase = line.map(q => q.cmd); if (peek.edit) phrase.push(copy(cmd)); S = line[0].S; line = []; shown = S.world; flipT = 1; theme(); if (Math.abs(cam.x - S.h.x) > .9) { cam.x = S.h.x + .5; veil = .8 } run = null; nextMove(); mode = 'run'; $('say').classList.remove('on'); $('say').textContent = ''; buttons(); $('back').disabled = true; return }
    if (!peek.edit && !free && !holdGo) { if (idle.g === S.g && ++idle.n >= (S.world === 1 && S.who.some(w => w.hitT < 0 && !w.shoot && w.g === S.g) ? 4 : 2)) { let b = -1, d = 9; S.marks.forEach((m, i) => { const q = Math.abs(m.x - S.h.x); if (!m.hit && m.g === S.g && !(m.bank && S.world !== 1) && q < d) { d = q; b = i } }); if (b >= 0) { idle.n = 0; propose(b); return } } else if (idle.g !== S.g) { idle.g = S.g; idle.n = 1 } } else idle.n = 0; // Go, and Go again, with nothing asked of her: she offers a move of her own
    goFrom = film.length - 1; carry();
    stepOn = ''; $('steps').hidden = true; settle = live && Math.abs(live[7] - S.h.x) < .30 ? 1 : 0; goal = !settle && peek.edit && !peek.danger ? { sk: gsk, w: shown, a: 1 } : null; run = { T: peek.T + (phrase.length ? 0 : peek.rest || 0), t: 0, acc: 0 }; mode = 'run'; $('say').classList.remove('on'); $('say').textContent = ''; buttons(); $('back').disabled = true;
  }
  const packP = P => { const o = [P.R, P.HR, P.yaw || 0, ...(P.ab || [0, 0, 0, 0])]; for (const k of Sim.KEYS) o.push(P[k].x, P[k].y); o.push(P.tw || 0, P.dir || 1); return o };
  const unpack = (a, b, u) => { if (a[34] !== b[34]) a = b; const o = { dir: a[34] || 1, R: lerp(a[0], b[0], u), HR: lerp(a[1], b[1], u) }; if (Math.abs(a[0] - b[0]) > 3) { o.R = b[0]; o.HR = b[1] } o.tw = lerp(a[33], b[33], u); o.yaw = Math.abs(a[2] - b[2]) > 2 ? b[2] : lerp(a[2], b[2], u); o.ab = [0, 1, 2, 3].map(i => lerp(a[3 + i], b[3 + i], u)); Sim.KEYS.forEach((k, i) => o[k] = { x: lerp(a[7 + i * 2], b[7 + i * 2], u), y: lerp(a[8 + i * 2], b[8 + i * 2], u) }); return o };
  const herP = () => S.h.rag ? Sim.ragPts(S.h.rag, S.h.rag.dir || 1) : Sim.pts(S.h);
  function shot(ev) {
    return { p: packP(herP()), t: S.t, w: S.world, g: S.g, air: !S.h.ground, hits: S.hits, dead: S.h.dead >= 0, pal: S.pal && { p: packP(Sim.palPts(S.pal)), dir: S.pal.dir, on: S.pal.on, held: S.pal.held }, things: S.things.map(q => ({ x: q.x, y: q.y, k: q.k, w: q.w, by: q.by, spin: q.spin || 0 })), grip: S.h.grip.map(g => g && { k: g.k, i: g.i, x: g.x }), obs: S.obs.map(o => ({ ...o })), bul: S.bul.map(b => ({ x: b.x, y: b.y, vx: b.vx })), who: S.who.map(w => ({ x: w.x, dir: w.dir, lean: w.lean, a: w.a.slice(), shoot: w.shoot, g: w.g, hitT: w.hitT, tw: w.tw, st: w.st, hp: w.hp, life: w.life, rag: w.rag && { p: w.rag.p.map(q => ({ x: q.x, y: q.y })) } })), ev: ev || [] };
  }
  const buzz = p => { if (mode === 'run' && navigator.vibrate && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(p) } catch { } };
  function happen(e, w) {
    const f = Sound.fx; switch (e[0]) {
      case 'hit': if (e[8] === 'hush') { f.brush(); f.letgo(); buzz(8); joy = .6; Draw.burst(e[1], e[2], 0, 0, 5, false); break } joy = 1; if (mode === 'run' && ++streak % 5 === 0) think('flow'); Draw.burst(e[1], e[2], e[3], e[4], w ? 14 : 22, w); if (w) { shake = .7; if (e[8]) { stop = e[8] === 'throw' ? .06 : .11; punch = 1; f.crack(1.2) } } f.hit(w, wake | 0); wake++; slow = w && e[8] ? .42 : .2; buzz(w ? 32 : 12); break;
      case 'flip': shown = w; flipT = 0; flipD = .6; flipAt = { x: e[1], y: e[2] + .3 }; theme(); f.flip(); Sound.room(w); break;
      case 'cross': shown = w; flipT = 0; flipD = 1.7; flipAt = { x: e[1], y: e[2] + .3 }; theme(); f.flip(); Sound.room(w); joy = 1; slow = Math.max(slow, .9); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, r = .95 + Math.random() * .5; Draw.burst(e[1] + Math.cos(a) * r, e[2] + .3 + Math.sin(a) * r, Math.cos(a) * 3, Math.sin(a) * 3, 3, w, true) } buzz([10, 60, 24]); break; // the long way over: the new room opens out from her while she is still moving
      case 'crack': Draw.burst(e[1], e[2], e[3], e[4], 5, true); f.crack(e[5]); stop = .035 + .07 * Math.min(1, e[5]); slow = Math.min(.2, .06 + e[5] * .14); shake = .3 + e[5] * .5; punch = Math.max(punch, .35 + e[5] * .5); buzz(10 + 22 * e[5]); break;
      case 'guarded': f.block(); shake = .2; stop = .03; Draw.burst(e[1], e[2], 0, 0, 3, true); break;
      case 'struck': pain = 1.3; f.struck(); shake = .9; stop = .09; slow = .16; punch = .6; buzz([18, 30, 40]); streak = 0; if (mode === 'run') think('struck'); break;
      case 'block': f.block(); stop = .05; buzz(14); Draw.burst(e[1], e[2], 0, 0, 4, true); slow = .22; if (mode === 'run') think('block'); break;
      case 'ache': pain = Math.max(pain, .75 * e[3]); break;
      case 'stumble': pain = .7; f.stumble(); if (mode === 'run') think('stumble'); break;
      case 'done': erupt = 1; joy = 2.5; f.cheer(w); for (let i = 0; i < 7; i++) Draw.burst(V.x + (Math.random() - .5) * 4, 2 + Math.random() * 2, 0, 0, 18); break;
      case 'fall': case 'shot': case 'beaten': f.fall(); if (mode === 'run') { think(e[0] === 'beaten' ? 'struck' : e[0]); streak = 0 } break;
      case 'bump': f.stumble(); shake = .25; if (mode === 'run') think('bump'); break;
      case 'land': f.land(w, e[2]); break; case 'loud': shake = .22; if (mode === 'run') think('loud'); break; case 'woke': f.wind(); shake = .25; if (mode === 'run') think('woke'); break;
      case 'gate': f.shutter(); break; case 'slide': f.brush(); break;
      case 'plant': f.brush(); buzz(10); break; case 'grab': f.block(); shake = .15; buzz(20); break; case 'take': f.pick(); buzz(8); if (e[3] === 'box') f.box(); break; case 'throw': f.brush(); break; case 'thud': f.stumble(); break; case 'broke': f.struck(); shake = .3; break;
      case 'hold': f.pick(); if (mode === 'run') think('hold'); break;
      default: f[e[0]] && f[e[0]](w)
    }
  }
  function advance(dt) { // run the real thing
    run.acc += dt; let evs = run.evs || [], n = 0; /* what happened on a moment that is not filmed goes on the next one that is: it is never lost */
    while (run.acc >= Sim.DT && n++ < 24) {
      run.acc -= Sim.DT; Sim.step(S); const beat = S.done >= 0 ? (run.t += Sim.DT, 'done') : Sim.pace(S, run); const k = Math.floor(S.t * 4); if (k !== lastTick) { lastTick = k; Sound.tick(k, S.world) }
      for (const e of S.ev) { evs.push(e); happen(e, S.world); }
      run.k = (run.k || 0) + 1; if (run.k % 2 === 0) { film.push(shot(evs)); evs = [] } run.evs = evs;
      if (S.h.dead >= 0 && S.t - S.h.dead > .75) { startBack(1); return }
      if (S.done >= 0) { if (S.t - S.done > 1.5 && S.h.ground) { if (evs.length) film.push(shot(evs)); finish(); return } if (run.t >= run.T) { Sim.beginTurn(S); Sim.finale(S); run.T = run.t + .5 } }
      else if (beat === 'turn') { if (phrase.length) { nextMove(); continue } if (evs.length) film.push(shot(evs)); run = null; relight(); pose(); if (holdGo) go(); else if (free && custom.opt.each) watch(goFrom); return }
    }
  }
  function startBack() { phrase = []; if (!hist.length) return; const q = hist.pop(); back = { q, i: film.length - 1, to: Math.max(1, q.n), sp: Math.max(60, (film.length - q.n) / .45) }; mode = 'back'; $('back').disabled = true; Sound.open(false) }
  function doBack(dt) { back.i -= back.sp * dt; if (back.i <= back.to - 1) { film.length = back.to; S = back.q.S; shown = S.world; flipT = 1; theme(); wake = S.hits; erupt = 0; lastTick = Math.floor(S.t * 4); back = null; pose() } }

  // ---- replay ----
  let curtain = 0, goFrom = 0, snap = false;
  function finish() { run = null; $('bar').hidden = true; $('say').textContent = ''; $('say').classList.remove('on'); mode = 'wait'; if (!free && SC().film === false) { curtain = setTimeout(() => $('next').onclick(), 900); return } if (!store.get('replay', true)) { curtain = setTimeout(() => { mode = 'end'; $('endt').textContent = SC().name; $('end').hidden = false; $('next').textContent = 'Go on' }, 500); return } curtain = setTimeout(() => watch(), 500) }
  function watch(from) {
    const F = from > 0 ? film.slice(from) : film; if (F.length < 4) return; mode = 'film'; reel = tape(F); look.hold = false; $('film').hidden = false; $('fkeep').textContent = 'Keep'; $('fkeep').disabled = !!takeOn; filmBar(); rep = { i: 0, cut: -1, z: 1, sp: 1, cam: track(reel) }; shown = reel[0].w; flipT = 1; theme(); wake = 0; erupt = 0; lastTick = -1; $('bar').hidden = true; $('tools').hidden = true; $('end').hidden = true; $('top').hidden = true; Sound.start(); Sound.open(true);
    rep.line = lines(reel); rep.beats = []; reel.forEach((f, i) => f.ev.forEach(e => (e[0] === 'flip' || e[0] === 'cross') && rep.beats.push(i))); { const h = reel.findLastIndex(f => f.ev.some(e => e[0] === 'hit')); if (h > 0) rep.beats.push(h) } // time bends for the crossings and the last touch. Everything else is danced at full speed
  }
  // The recording is cleaned before it is shown: even frames in time, everybody moving between them, and the tremor of single frames taken out
  const mixWho = (a, b, u) => !b || a.dir !== b.dir || !a.rag !== !b.rag ? (u < .5 || !b ? a : b) : { ...a, x: lerp(a.x, b.x, u), lean: lerp(a.lean, b.lean, u), tw: lerp(a.tw || 0, b.tw || 0, u), a: a.a.map((v, i) => lerp(v, b.a[i], u)), rag: a.rag && { p: a.rag.p.map((q, i) => ({ x: lerp(q.x, b.rag.p[i].x, u), y: lerp(q.y, b.rag.p[i].y, u) })) } };
  const flat = (a, b, u) => a[34] !== b[34] || Math.abs(a[2] - b[2]) > 2 || Math.abs(a[0] - b[0]) > 3 ? (u < .5 ? a : b) : a.map((v, i) => lerp(v, b[i], u));
  const mixThing = (A, B, u) => (A || []).map((q, i) => { const r = B && B[i]; return r && r.w === q.w && Math.abs(r.x - q.x) < 1 ? { ...q, x: lerp(q.x, r.x, u), y: lerp(q.y, r.y, u), spin: lerp(q.spin, r.spin, u) } : q });
  function tape(F) {
    const out = [], t0 = F[0].t, n = Math.max(2, Math.round((F.at(-1).t - t0) * 60)); let j = 0;
    for (let k = 0; k <= n; k++) { const t = t0 + k / 60; while (j < F.length - 2 && F[j + 1].t <= t + 1e-6) j++; const a = F[j], b = F[j + 1] || a, u = cl((t - a.t) / (b.t - a.t || 1), 0, 1), near = u < .5 ? a : b; out.push({ ...near, t, w: a.w, things: mixThing(a.things, b.things, u), bul: near.bul.map(b => ({ ...b, x: b.x + b.vx * (t - near.t) })), p: flat(a.p, b.p, u), who: a.who.map((w, i) => mixWho(w, b.who[i], u)), pal: a.pal && b.pal && a.pal.dir === b.pal.dir ? { ...a.pal, p: flat(a.pal.p, b.pal.p, u) } : near.pal, ev: [] }) }
    for (const f of F) if (f.ev.length) out[cl(Math.round((f.t - t0) * 60), 0, n)].ev.push(...f.ev);
    const G = [0, 1, 2, 3, 4, 5, 6, 7].map(i => Math.exp(-i * i / 11)), smooth = (get, set) => { const src = out.map(get); src.forEach((p, i) => { if (!p) return; const acc = p.slice(); let w = 1; for (const s of [-1, 1]) for (let d = 1, last = p; d < 8; d++) { const q = src[i + s * d]; if (!q || q[34] !== last[34] || Math.abs(q[2] - last[2]) > 1.2 || Math.abs(q[0] - last[0]) > 1.5 || Math.abs(q[7] - last[7]) > .3) break; last = q; const o = src[i - s * d]; if (!o || o[34] !== p[34] || Math.abs(o[2] - p[2]) > 2.5 || Math.abs(o[0] - p[0]) > 2) break; w += G[d]; for (let e = 0; e < acc.length; e++) acc[e] += q[e] * G[d] } set(out[i], w === 1 ? p : acc.map(v => v / w)) }) };
    smooth(f => f.dead ? null : f.p, (f, p) => { p[34] = f.p[34]; f.p = p }); smooth(f => f.pal && f.pal.p, (f, p) => { p[34] = f.pal.p[34]; f.pal = { ...f.pal, p } }); return out;
  }
  // how long a line is held: at the top of a leap and at the full stretch of a leg the film breathes, down to seven tenths, and gives the time back in between
  function lines(F) {
    const N = Sim.KEYS, at = k => 7 + N.indexOf(k) * 2, raw = F.map((f, i) => { const p = f.p, a = F[Math.max(0, i - 3)].p, b = F[Math.min(F.length - 1, i + 3)].p, leg = Math.max(p[at('tN') + 1], p[at('tF') + 1]) - p[at('pel') + 1] + .9; let v = 0; for (const k of ['hN', 'hF', 'tN', 'tF']) v = Math.max(v, Math.hypot(b[at(k)] - a[at(k)], b[at(k) + 1] - a[at(k) + 1]) * 10); const split = Math.abs(p[at('tN')] - p[at('tF')]), hi = cl((Math.max(leg, 0) + split - 1.0) / .7, 0, 1), top = f.p[8] > 1.15 && split > .7 ? cl(1 - Math.abs(b[8] - a[8]) * 8, 0, 1) : 0; return Math.max(hi * cl(1.4 - v * .5, 0, 1), top) });
    return raw.map((_, i) => { let s = 0, w = 0; for (let d = -12; d <= 12; d++) { const q = raw[cl(i + d, 0, raw.length - 1)], g = Math.exp(-d * d / 60); s += q * g; w += g } s /= w; return 1.06 - .36 * s });
  }
  function track(F) { // where the camera goes is worked out ahead, like a dolly on rails: it never chases her
    const n = F.length, box = F.map(f => { let a = 9e9, b = -9e9, t = 0; for (let i = 0; i < 13; i++) { a = Math.min(a, f.p[7 + i * 2]); b = Math.max(b, f.p[7 + i * 2]); t = Math.max(t, f.p[8 + i * 2]) } return [a, b, t, f.p[7], f.p[8], f.p[34] || 1] });
    const wide = F.map((_, i) => { const o = [0, 0]; for (let k = Math.max(0, i - 26); k <= Math.min(n - 1, i + 26); k++) { o[0] = Math.max(o[0], box[k][1] - box[k][0]); o[1] = Math.max(o[1], box[k][2] - Math.max(0, box[k][4] - 1.05) * .55) } return [box[i][3] * .4 + (box[i][0] + box[i][1]) * .3 + .12 * box[i][5], Math.max(0, box[i][4] - 1.05) * .55, o[0], o[1]] });
    return wide.map((_, i) => { const o = [0, 0, 0, 0]; for (let d = -36; d <= 36; d++) { const q = wide[cl(i + d, 0, n - 1)], g = [Math.exp(-d * d / 180), Math.exp(-d * d / 500)]; for (let e = 0; e < 4; e++) { const z = g[e < 1 ? 0 : 1]; o[e] += q[e] * z } } const s0 = track.s0 || (track.s0 = [180, 500].map(v => { let s = 0; for (let d = -36; d <= 36; d++) s += Math.exp(-d * d / v); return s })); return o.map((v, e) => v / s0[e < 1 ? 0 : 1]) });
  }
  function playFilm(dt) {
    const near = rep.beats.some(b => rep.i > b - 20 && rep.i < b + 16), pace = PACES[look.pace][0], sp = rep.sp = look.hold ? 0 : lerp(rep.sp || pace, near ? Math.min(.5, pace) : pace * (reel[rep.i | 0].air ? .62 : 1) * (rep.line ? rep.line[rep.i | 0] || 1 : 1), 1 - Math.exp(-dt * 3.2)); rep.near = near; /* time bends, it never jerks */ const was = rep.i | 0; rep.i += dt * 60 * sp;
    for (let i = was + 1; i <= Math.min(rep.i | 0, reel.length - 1); i++) { const f = reel[i], k = Math.floor(f.t * 4); if (k !== lastTick) { lastTick = k; Sound.tick(k, f.w) } for (const e of f.ev) happen(e, f.w); slow = 0 }
    { const f = reel[cl(rep.i | 0, 0, reel.length - 1)]; if (shown !== f.w) { shown = f.w; Sound.room(shown); if (look.hold) flipT = 1; else { flipT = 0; flipD = 1.2; flipAt = { x: f.p[7], y: f.p[8] + .3 } } theme() } } // the room is always the one she was in, also when the film is wound by hand
    if (document.activeElement !== $('fat') || !look.hold) $('fat').value = rep.i / (reel.length - 1) * 1000;
    if (rep.i >= reel.length - 1) { rep.i = reel.length - 1; mode = 'end'; Sound.open(false); $('film').hidden = true; if (takeOn) { $('top').hidden = false; $('endt').textContent = takeOn.name; $('end').hidden = false; $('next').textContent = 'Close'; return } if (free) { rep = null; $('tools').hidden = false; S.t = film.at(-1).t; pose(); return } $('endt').textContent = SC().name; $('end').hidden = false; $('next').textContent = 'Go on' }
  }
  const inTab = () => mode === 'tale' && Draw.TB.cam;
  const viewFilm = (i, F = film) => { const a = F[Math.min(i | 0, F.length - 1)], b = F[Math.min((i | 0) + 1, F.length - 1)], u = i % 1; return { P: unpack(a.p, b.p, u), who: a.who.map((w, i) => mixWho(w, b.who[i], u)), pal: a.pal && { P: { ...unpack(a.pal.p, b.pal.p, a.pal.dir === b.pal.dir ? u : 0), dir: a.pal.dir }, on: a.pal.on, held: a.pal.held }, obs: a.obs, things: mixThing(a.things, b.things, u), grip: a.grip, bul: a.bul, t: a.t, g: a.g, dead: a.dead, w: a.w } };

  // ---- words ----
  function talk(lines, then, cut) { mode = 'tale'; Sound.tale(true); veil = 1; Draw.direct(null, cut); Draw.feel(null, true); $('bar').hidden = true; $('top').hidden = true; $('end').hidden = true; $('say').textContent = ''; $('say').classList.remove('on'); $('tale').hidden = false; after = { lines, i: -1, then }; nextLine() }
  function nextLine() {
    const a = after; if (!a) return; if (a.typing && a.n < a.txt.length) { a.n = a.txt.length; $('line').textContent = a.txt; return }
    a.i++; if (a.i >= a.lines.length) { after = null; $('tale').hidden = true; a.then(); return }
    const [w, t, shot, face] = a.lines[a.i]; Draw.feel(face); if (Draw.direct(shot)) { veil = 1; shown = Draw.TB.at; theme() } if (Draw.TB.cam) Sound.room(Draw.TB.at); if (shot && shot.sound) Sound.fx[shot.sound](); $('who').textContent = w; $('line').className = w ? '' : 'in'; a.txt = t; a.n = calm ? t.length : 0; a.typing = true; $('line').textContent = calm ? t : '';
  }
  $('tale').onclick = () => { Sound.start(); nextLine() };
  $('again').onclick = () => watch();
  $('next').onclick = () => { if (takeOn) { leaveTake(); return } $('end').hidden = true; talk(SC().close, () => { if (STORY[chap].scenes && sc < STORY[chap].scenes.length - 1) { begin(chap, true, sc + 1); return } const n = chap + 1; if (n >= OPEN) { seen = Math.max(seen, OPEN - 1); store.set('open', seen); sheet(); return } if (n < STORY.length) { seen = Math.max(seen, n); store.set('open', seen); begin(n) } else { seen = STORY.length; store.set('open', seen); sheet() } }, true) };

  // ---- chapters and the empty room ----
  function sheet() { $('sheet').hidden = false; $('freplay').textContent = store.get('replay', true) ? 'On' : 'Off'; $('freplay').setAttribute('aria-pressed', store.get('replay', true)); takeList($('takes')); $('list').replaceChildren(...STORY.slice(0, Math.min(seen, OPEN - 1) + 2).map((q, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; const on = i <= seen && i < OPEN; b.textContent = on ? q.name : i < OPEN ? 'Finish the chapter before this one' : 'The rest of the story is still to come'; b.disabled = !on; b.onclick = () => { $('sheet').hidden = true; begin(i) }; li.append(b); if (q.scenes && on) { const ol = document.createElement('ol'), far = i < seen ? 99 : store.get(i ? 'scmax' + i : 'scmax', 0); q.scenes.forEach((z, k) => { const e = document.createElement('li'), y = document.createElement('button'); y.type = 'button'; y.textContent = k <= far ? z.name : 'Not yet'; y.disabled = k > far; y.onclick = () => { $('sheet').hidden = true; begin(i, true, k) }; e.append(y); ol.append(e) }); li.append(ol) } return li })) }
  $('book').onclick = () => { if (takeOn) { leaveTake() } sheet(); $('sheet').scrollTop = 0 }; $('shut').onclick = () => { $('sheet').hidden = true; if (mode === 'tale' && !after) begin(chap, false) }; $('free').onclick = () => { $('sheet').hidden = true; takeOn = null; beginFree() }; $('freplay').onclick = () => { store.set('replay', !store.get('replay', true)); sheet() };
  const THINGS = [['light', 'Light'], ['dancer', 'Dancer or guard'], ['roses', 'Roses or gunman'], ['hand', 'A partner'], ['desk', 'Desk'], ['bag', 'Something to throw'], ['civ', 'Bystander'], ['gate', 'Shutter']], SOLO = { hand: 1 };
  const CHOICES = [
    ['world', 'Where she is', [[0, 'The stage'], [1, 'The bank']]], ['calm', 'The others', [[false, 'Fight back'], [true, 'Stay calm']]], ['safe', 'Falling', [[false, 'She can fall'], [true, 'She never falls']]], ['leap', 'A big leap', [[true, 'Changes lives'], [false, 'Stays here']]],
    ['g', 'Her weight', [[1, 'True'], [.75, 'Light'], [.5, 'Feather']]], ['pace', 'Time', [[1, 'True'], [.6, 'Slow'], [.35, 'Very slow']]], ['mood', 'How she dances', [['', 'Plain'], ['quiet', 'Quiet'], ['proud', 'Proud'], ['tender', 'Tender'], ['wild', 'Wild']]], ['sore', 'Her foot', [[0, 'Sound'], [.45, 'Sore'], [.9, 'Bad']]],
    ['each', 'After every Go', [[false, 'Play on'], [true, 'Show it again']]], ['again', 'When all is touched', [[false, 'Leave it'], [true, 'Start it over']]]];
  const READY = [
    ['The studio', { world: 0, items: [], opt: { leap: false, safe: true } }],
    ['Full company', { world: 0, items: [['light', 1, 2.1], ['dancer', 2.4, 0], ['dancer', 3.3, 0], ['light', 4.4, 2.5], ['dancer', 5.6, 0], ['dancer', 6.5, 0], ['light', 7.8, 2.6], ['roses', 9.2, 0]], opt: { leap: false, mood: 'proud' } }],
    ['Pas de deux', { world: 0, items: [['hand', 1.6, 0], ['light', .2, 1.42], ['light', 2.4, 2.8]], opt: { leap: false, mood: 'tender' } }],
    ['The vault', { world: 1, items: [['dancer', 2, 0], ['desk', 3.9, 0], ['dancer', 5.6, 0], ['roses', 8.6, 0], ['desk', 10.4, 0], ['dancer', 12.2, 0]], opt: { leap: false } }],
    ['The way out', { world: 1, items: [['desk', 1.9, 0], ['civ', 3.7, 0], ['desk', 5.4, 0], ['dancer', 7.3, 0], ['gate', 9.4, 0], ['light', 11, 2.4], ['bag', 5.4, 1]], opt: { leap: false } }],
    ['Both lives', ROOM0]];
  const el = (tag, txt, cls, fn) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; if (tag === 'button') { e.type = 'button'; e.onclick = fn } return e };
  const say = t => { $('say').textContent = t; $('say').dataset.who = ''; $('say').classList.toggle('on', !!t) };
  const keepRoom = () => store.set('room', custom);
  function toolbar() {
    const b = tool ? [['Done', () => { tool = null; say(''); toolbar() }], ...(tool !== 'erase' && tool !== 'move' ? [['Take one away', () => useTool('erase')]] : [])] : [['The room', openRoom], ['Watch', () => mode === 'pose' && watch()], ['Switch lives', () => useTool('flip')], ['Start over', () => { if (mode === 'pose') { buildFree(); pose() } }]];
    $('tools').replaceChildren(...b.map(([n, f]) => el('button', n, '', f)));
  }
  function useTool(k) {
    if (mode !== 'pose') return; if (k === 'flip') { S.world ^= 1; if (S.t === 0) { custom.world = S.world; keepRoom() } happen(['flip', S.h.x, S.h.y], S.world); film.push(shot([['flip', S.h.x, S.h.y]])); clearCmd(); return }
    tool = k; say(k === 'erase' ? 'Tap what should go.' : k === 'move' ? 'Tap what you want to move.' : 'Tap where it goes.'); toolbar();
  }
  let carried = false;
  function place(x, y) {
    let note = '';
    if (tool === 'erase' || tool === 'move') {
      let b = -1, d = .8; custom.items.forEach((q, i) => { const e = Math.hypot(q[1] - x, (q[0] === 'light' ? q[2] : Math.min(1.1, Math.max(.2, y))) - y); if (e < d) { d = e; b = i } }); if (b < 0) return; const it = custom.items.splice(b, 1)[0]; buildFree(true); if (tool === 'move') { useTool(it[0]); carried = true }
    } else {
      if (custom.items.length >= 40) { say('The room is full. Take something away first.'); return } if (SOLO[tool]) custom.items = custom.items.filter(q => q[0] !== tool);
      custom.items.push([tool, Math.round(Sim.spotFor(custom.items, tool, x) * 100) / 100, Math.round(cl(y, .3, 3.1) * 100) / 100]); buildFree(true); if (S.world !== 1 && ['desk', 'civ', 'gate'].includes(tool)) note = 'It is waiting in the bank. Switch lives to see it.'; if (carried) { carried = false; useTool('move') }
    }
    Sound.fx.pick(); keepRoom(); const h = note || $('say').textContent; pose(); say(h);
  }
  function openRoom() {
    if (mode !== 'pose') return; const box = $('roomin'), redo = () => { const y = $('room').scrollTop; openRoom(); $('room').scrollTop = y }, close = () => { $('room').hidden = true }; line = []; $('room').hidden = false;
    const put = el('div', null, 'chips'); THINGS.forEach(([k, n]) => put.append(el('button', n, '', () => { close(); useTool(k) }))); put.append(el('button', 'Move something', 'plain', () => { close(); useTool('move') }), el('button', 'Take something away', 'plain', () => { close(); useTool('erase') }), el('button', 'Empty the floor', 'plain', () => { custom.items = []; keepRoom(); buildFree(); pose(); close() }));
    const how = el('div', null, 'rows'); CHOICES.forEach(([k, n, vs]) => { const now = k === 'world' ? custom.world : custom.opt[k] ?? vs[0][0], r = el('div', null, 'row'), g = el('div', null, 'chips'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', n); vs.forEach(([v, t]) => { const b = el('button', t, v === now ? 'on' : '', () => { if (k === 'world') custom.world = v; else custom.opt[k] = v; keepRoom(); if (k === 'world') buildFree(); else if (k !== 'pace' && k !== 'each' && k !== 'again') buildFree(true); pose(); redo() }); b.setAttribute('aria-pressed', v === now); g.append(b) }); r.append(el('span', n), g); how.append(r) });
    const ready = el('div', null, 'chips'), load = q => { custom = copy(q); custom.opt = custom.opt || {}; keepRoom(); buildFree(); pose(); close() }; READY.forEach(([n, q]) => ready.append(el('button', n, '', () => load(q))));
    const mine = store.get('rooms', []), kept = el('div', null, 'rows'); mine.forEach((q, i) => { const r = el('div', null, 'take'); r.append(el('button', q.name, 'name', () => load(q)), el('button', 'Remove', 'plain', () => { mine.splice(i, 1); store.set('rooms', mine); redo() })); kept.append(r) });
    kept.append(el('button', 'Keep this room', 'plain', () => { const n = 1 + Math.max(0, ...mine.map(q => +(q.name.match(/\d+/) || [0])[0])); mine.push({ ...copy(custom), name: 'My room ' + n }); store.set('rooms', mine.slice(-20)); redo() }));
    const tk = el('div', null, 'rows'); takeList(tk); box.replaceChildren(el('h3', 'Put on the floor'), put, el('h3', 'How it behaves'), how, el('h3', 'Rooms to start from'), ready, el('h3', 'Your rooms'), kept, el('h3', 'Your takes'), tk);
  }
  $('roomshut').onclick = () => { $('room').hidden = true };

  // ---- takes worth keeping: the whole recording, on this phone ----
  const mem = []; let takeOn = null;
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('style', 1); r.onupgradeneeded = () => r.result.createObjectStore('takes', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
  const inDb = async (how, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('takes', how), q = f(t.objectStore('takes')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error) }) } finally { d.close() } };
  const allTakes = async () => { try { return [...await inDb('readonly', o => o.getAll()), ...mem] } catch { return mem.slice() } };
  async function keepTake() {
    const L = await allTakes(), T = film.at(-1).t - film[0].t, base = takeOn ? takeOn.name : (free ? 'The empty room' : SC().name) + ', take ' + (1 + L.filter(q => q.free === free && (free || (q.chap === chap && q.sc === sc))).length), t = JSON.parse(JSON.stringify({ id: Date.now(), name: base, secs: Math.round(T), free, chap, sc, room: free ? custom : null, marks: S.marks, film }));
    try { await inDb('readwrite', o => o.put(t)) } catch { mem.push(t) } return t;
  }
  async function dropTake(id) { const i = mem.findIndex(q => q.id === id); if (i >= 0) mem.splice(i, 1); try { await inDb('readwrite', o => o.delete(id)) } catch { } }
  async function takeList(box) {
    const L = (await allTakes()).sort((a, b) => b.id - a.id); box.replaceChildren(...(L.length ? L.map(t => { const r = el('div', null, 'take'); r.append(el('button', t.name + ', ' + t.secs + (t.secs === 1 ? ' second' : ' seconds'), 'name', () => playTake(t)), el('button', 'Remove', 'plain', async () => { await dropTake(t.id); takeList(box) })); return r }) : [el('p', 'Press Keep while a replay is running and it stays here.')]));
  }
  function playTake(t) {
    const from = takeOn ? takeOn.from : { free, chap, sc }; $('room').hidden = $('sheet').hidden = $('tale').hidden = true; after = null; free = t.free; if (free) { custom = copy(t.room); setup(Sim.roomStage(custom)) } else { chap = t.chap; sc = t.sc; const q = SC(); setup(q.stage ? Sim.stage(q) : Sim.take(q.seed)) }
    film = t.film; S.marks = t.marks; const z = film.at(-1); S.h.x = z.p[7]; takeOn = { name: t.name, from }; $('say').textContent = ''; watch();
  }
  function leaveTake() { const f = takeOn.from; takeOn = null; $('end').hidden = true; if (f.free) beginFree(); else begin(f.chap, false, f.sc) }

  // ---- while a replay runs ----
  const PACES = [[1, 'True speed'], [.5, 'Half speed'], [.25, 'Quarter speed']], VIEWS = [['drift', 'Camera drifts'], ['front', 'From the front'], ['left', 'From one side'], ['right', 'From the other'], ['near', 'Close']]; let look = { pace: 0, view: 0, hold: false };
  function filmBar() { $('fhold').textContent = look.hold ? 'Play' : 'Pause'; $('fpace').textContent = PACES[look.pace][1]; $('fview').textContent = VIEWS[look.view][1] }
  $('fhold').onclick = () => { look.hold = !look.hold; filmBar() }; $('fpace').onclick = () => { look.pace = (look.pace + 1) % PACES.length; filmBar() }; $('fview').onclick = () => { look.view = (look.view + 1) % VIEWS.length; filmBar() };
  $('fdone').onclick = () => { if (mode === 'film') { look.hold = false; rep.i = reel.length - 1.01; snap = true } };
  $('fkeep').onclick = async () => { const b = $('fkeep'); b.disabled = true; await keepTake(); b.textContent = 'Kept' };
  $('fat').oninput = e => { if (mode !== 'film') return; rep.i = e.target.value / 1000 * (reel.length - 1.01); look.hold = true; filmBar() };

  // ---- thumbs: take hold of her, and only her ----
  const pt = new Map(); let pinch = 0, mid = null;
  const onPlane = e => { const q = Stage.unproj(e.clientX, e.clientY, [S.h.x, 1, 0], [0, 0, 1]); return { x: q[0], y: q[1] } };
  // where each part of her will be when this moment ends
  function spot(k) {
    if (!peek.edit && S.h.ground && !nowSk) nowSk = Stage.skeleton(herP(), { world: S.world }); const g = (!peek.edit && S.h.ground ? nowSk : gsk).J; /* what the finger takes hold of is always on the body it sees, also while she is still drifting */ if (k === 'pel') return g.pel; if (k === 'spin') return [g.pel[0], .02, .62]; if (k === 'hd') return [g.hd[0], g.hd[1] + .02, g.hd[2]]; if (k === 'ch') return [g.ch[0], g.ch[1] - .06, g.ch[2] + .05]; return g[k];
  }
  const at = k => Stage.proj(...spot(k));
  const can = k => !(k === 'pel' && !S.h.ground) && !(k === 'spin' && !S.h.ground && Math.abs(S.h.turn) > 0);
  const REACH = { hN: 1, hF: 1.08, tN: 1, tF: 1.08, eN: 1.9, eF: 2.1, kN: 1.7, kF: 1.9, pel: 1.05, ch: 1.35, hd: 1.15, spin: 1 }; // hands and feet first: a joint only when the finger is right on it
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); Sound.start(); if (mode === 'film') { look.hold = !look.hold; filmBar(); return } if (mode !== 'pose' || !Stage.cam.R) return;
    try { cv.setPointerCapture(e.pointerId) } catch { } pt.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pt.size === 2) { const [a, b] = [...pt.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; grab = null; return } if (pt.size > 2) return;
    if (tool) { const w = onPlane(e); place(w.x, w.y); return }
    let best = null, d = 64; for (const k of HANDLES) { if (!can(k)) continue; const [x, y] = at(k), q = Math.hypot(x - e.clientX, y - e.clientY) * REACH[k]; if (q < d) { d = q; best = k } }
    if (!best) { grab = { k: 'look', at: performance.now(), id: e.pointerId, sx: e.clientX, sy: e.clientY, a: cam.ty, b: cam.tp }; return }
    const p = spot(best).slice(), side = Math.abs(cam.yaw) > .38, n = side ? [Math.sin(cam.yaw), 0, Math.cos(cam.yaw)] : [0, 0, 1], l = LIMBS.indexOf(best), j = JOINTS.indexOf(best), G = peek.ghost;
    const G_ = !peek.edit && S.h.ground ? herP() : G, now = l >= 0 && cmd.limb[l] ? cmd.limb[l] : j >= 0 && cmd.joint[j] ? cmd.joint[j] : G_[best] || { x: 0, y: 0 };
    grab = { eye: (({ R, px, py, f, eye }) => ({ R, px, py, f, eye }))(Stage.cam), was: copy(cmd), sy: e.clientY, at: performance.now(), k: best, id: e.pointerId, p, n, o: Stage.unproj(e.clientX, e.clientY, p, n), s: { x: now.x, y: now.y, z: now.z || 0 }, hip: cmd.hip ? { ...cmd.hip } : { x: G.pel.x - S.h.x, y: S.h.ground ? 0 : 0 }, head: cmd.head, chest: cmd.chest, turn: cmd.turn, sx: e.clientX, l, j, bend: j >= 0 ? cmd.joint[j] ? cmd.bend[j] : draft.h.t[[7, 9, 1, 4][j]] : null }; if (best === 'pel' && !cmd.hip) grab.hip = { x: 0, y: S.h.low ? S.h.low - Sim.STAND : 0 }; grab.y0 = S.h.low ? S.h.low - Sim.STAND : 0; Sound.fx.pick();
  });
  cv.addEventListener('pointermove', e => {
    if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pt.size === 2) { const [a, b] = [...pt.values()], n = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; cam.z = cl(cam.z * n / (pinch || n), .5, 4); cam.ox = cl(cam.ox - (m.x - mid.x) / V.s, -5, 5); cam.oy = cl(cam.oy + (m.y - mid.y) / V.s, -.6, 2.6); pinch = n; mid = m; buttons(); return }
    if (!grab || grab.id !== e.pointerId || mode !== 'pose') return;
    if (grab.k === 'look') { cam.ty = cl(grab.a - (e.clientX - grab.sx) * .006, -1.25, 1.25); cam.tp = cl(grab.b + (e.clientY - grab.sy) * .004, .01, .75); buttons(); return }
    if (grab.k === 'spin') { const q = e.clientX - grab.sx; if (Math.abs(q) > 10) grab.moved = 1; if (!grab.moved) return; grab.q = q; grab.cx = e.clientX; wind(0); return }
    const q = Stage.unproj(e.clientX, e.clientY, grab.p, grab.n, grab.eye), dx = q[0] - grab.o[0], dy = q[1] - grab.o[1], dz = q[2] - grab.o[2];
    if (grab.k === 'pel') { cmd.hip = { x: grab.hip.x + dx, y: grab.hip.y + dy }; if (Math.hypot(cmd.hip.x, cmd.hip.y - grab.y0) < .04) cmd.hip = null }
    else if (grab.k === 'hd') cmd.head = grab.head + dx; else if (grab.k === 'ch') cmd.chest = grab.chest + dx;
    else { const i = grab.l >= 0 ? grab.l : grab.j, out = i % 2 ? -1 : 1, o = { x: grab.s.x + dx, y: Math.max(grab.s.y + dy, .02), z: grab.s.z + dz * out }; if (grab.l >= 0) { cmd.limb[i] = o; const J = cmd.joint[i]; if (J && Math.hypot(o.x - J.x, o.y - J.y) > (i < 2 ? Sim.FA : Sim.SH + Sim.FT) + .20) cmd.joint[i] = null /* pulled well away: the whole arm goes */ } else { cmd.joint[i] = o; cmd.bend[i] = grab.bend; cmd.limb[i] = null } }
    dirty = true;
  });
  // pull further, more turns. At the edge of the glass it keeps winding for as long as the finger stays
  function wind(dt) { if (!grab || grab.k !== 'spin' || !grab.moved) return; const q = grab.q; if (grab.cx < 40 && q < 0 || grab.cx > V.w - 40 && q > 0) grab.more = (grab.more || 0) + dt * 3; else if (!dt && grab.more && Math.abs(q) < 40) grab.more = 0; const n = Math.abs(q) < 16 ? 0 : Math.sign(q) * Math.min(60, 1 + Math.floor((Math.abs(q) - 16) / 42 + (grab.more || 0))); if (n !== cmd.turn) { cmd.turn = n; dirty = true; buzz(4) } }
  const up = e => { pt.delete(e.pointerId); if (grab && grab.id === e.pointerId) { const g = grab, still = e.type === 'pointerup' && mode === 'pose' && !tool && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 9 && performance.now() - g.at < 420; const asks = S.marks.some(m => m.turn && !m.hit && m.g === S.g && !(m.bank && S.world !== 1) && (!m.via || Math.abs(m.x - S.h.x) < .75)); if (still && (g.k !== 'spin' || asks)) { if (g.was) { cmd = g.was; dirty = false; plan() } grab = null; tapAt(e.clientX, e.clientY); return } if (grab.k === 'spin' && !grab.moved && e.type === 'pointerup') { cmd.turn = cmd.turn ? 0 : .5; dirty = true } grab = null } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('go').addEventListener('pointerdown', e => { e.preventDefault(); holdGo = false; go(); clearTimeout(go.h); go.h = setTimeout(() => { holdGo = true }, 260) });
  for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { clearTimeout(go.h); if (holdGo && run && S.done < 0) run.T = Math.min(run.T, Math.max(run.t, .1)); holdGo = false });
  $('go').addEventListener('click', e => { if (e.detail === 0) go() });
  $('back').onclick = () => { if (mode !== 'pose') return; if (peek.edit) clearCmd(); else if (line.length) { S = line.pop().S; flipT = 1; pose() } else startBack() };
  $('look').onclick = () => { cam.ox = cam.oy = 0; cam.z = 1; cam.ty = YAW; cam.tp = PITCH; buttons() };
  $('snd').onclick = () => { Sound.start(); const o = Sound.toggle(); $('snd').textContent = o ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', o) };
  addEventListener('keydown', e => { if (e.target.tagName === 'BUTTON') return; if (e.code === 'Space') { e.preventDefault(); mode === 'tale' ? nextLine() : go() } });

  // ---- frame ----
  function size() { dpr = Math.min(devicePixelRatio || 1, 2.75, dcap); V.w = innerWidth; V.h = innerHeight; cv.width = V.w * dpr; cv.height = V.h * dpr; if (Stage.ready) Stage.resize(V.w, V.h, dpr) } addEventListener('resize', size); size();
  function camera(dt, v) {
    const port = V.h > V.w; const fd = v.P.dir || 1; let x0 = v.P.pel.x - (fd > 0 ? .55 : .75), x1 = v.P.pel.x + (fd > 0 ? .75 : .55), top = v.P.pel.y + 1.2; const fit = P => { for (const k of Sim.KEYS) { x0 = Math.min(x0, P[k].x - .28); x1 = Math.max(x1, P[k].x + .28) } }; const act = mode === 'pose' || mode === 'run' && !phrase.length; if (mode === 'run' || mode === 'pose') { fit(v.P); if (peek && act) fit(peek.ghost); if (v.pal && Math.abs(v.pal.P.pel.x - v.P.pel.x) < 2) x0 = Math.min(x0, v.pal.P.pel.x - .3) }
    if (act && peek) { x0 = Math.min(x0, peek.ghost.pel.x - .7); x1 = Math.max(x1, peek.ghost.pel.x + .9); top = Math.max(top, peek.ghost.pel.y + 1.1); for (const p of peek.path) { x1 = Math.max(x1, Math.min(p.x + .6, S.h.x + 4.6)); top = Math.max(top, p.y + .9) } }
    if (mode !== 'film' && mode !== 'tale') for (const m of S.marks) if (!m.hit && !(m.turn && !m.via) && !(m.bank && S.world !== 1) && m.g === v.g && Math.abs(m.x - v.P.pel.x) < 4.2) { x0 = Math.min(x0, m.x - .32); x1 = Math.max(x1, m.x + .32); top = Math.max(top, m.y + .4) }
    const wmax = act && peek && port ? Math.max(3.0, Math.min(5.4, Math.abs(peek.ghost.pel.x - v.P.pel.x) + 1.75)) : port ? 3.0 : 6.5; /* where she will land is always in the picture */ if (x1 - x0 > wmax) { const px = v.P.pel.x, live = S.marks.find(m => !m.hit && m.g === v.g), dir = live && live.x < px ? -1 : 1; if (dir > 0) { x0 = Math.max(x0, px - .95); x1 = Math.min(x1, x0 + wmax) } else { x1 = Math.min(x1, px + .95); x0 = Math.max(x0, x1 - wmax) } }
    let k = Math.min(V.w / (x1 - x0), V.h * (port ? .58 : .62) / top, V.h / (port ? 2.95 : 3.1)), x = (x0 + x1) / 2, y = 0;
    if (mode === 'pose' || mode === 'run') { const q = camera.k; camera.k = !q || k < q || k > q * 1.32 || Math.abs(camera.w - V.w) > 1 ? k : q; camera.w = V.w; k = camera.k } else camera.k = 0; /* she is not zoomed at with every breath: the picture opens when it has to and closes only when there is far too much room */
    if (mode === 'tale' || mode === 'end') { k = Math.min(V.w / 2.3, V.h / 3.3); x = v.P.pel.x + .1 } if (mode === 'film') { // the replay keeps all of her in the picture, fingertips to pointed toes, and looks where she is going
      const q = Math.min(rep.i | 0, rep.cam.length - 1), A = rep.cam[q], B = rep.cam[Math.min(q + 1, rep.cam.length - 1)], m = A.map((e, i) => lerp(e, B[i], rep.i % 1)), w = Math.max(port ? 1.9 : 3, m[2] * 1.12 + .25), tall = port ? .52 : .60; x = m[0]; y = m[1]; k = Math.min(V.w / w, V.h * tall / Math.max(1.75, m[3] + .14)) * (VIEWS[look.view][0] === 'near' ? 1.5 : 1); if (VIEWS[look.view][0] === 'near') y += .35; cam.x = x; cam.y = y; cam.k = k }
    if ((mode === 'film' && rep.i < 2) || snap) { snap = false; cam.x = x; cam.y = y; cam.k = k } const lost = grab && grab.k !== 'look' && peek && Stage.cam.R && ['pel', 'hd', 'tN', 'tF', 'hN', 'hF'].some(k => { const [a, b] = Draw.P2(peek.ghost[k].x, peek.ghost[k].y); return a < 26 || a > V.w - 26 || b < 40 }); /* the finger measures from where the camera was when it came down, so the picture may follow her */ const r = grab && grab.k !== 'look' && !lost ? 0 : 1 - Math.exp(-dt * (mode === 'film' ? 7 : mode === 'run' ? 8 : lost ? 3.4 : 6)); cam.k = lerp(cam.k === 1 ? k : cam.k, k, r * (mode === 'film' ? .8 : k < cam.k ? .6 : .32)); cam.x = lerp(cam.x, x, r); cam.y = lerp(cam.y, y, r);
    punch = Math.max(0, punch - dt * 2.4); V.s = cam.k * cam.z * (1 + (calm ? 0 : .11 * punch * punch)); V.x = cam.x + cam.ox; V.y = cam.y + cam.oy; V.floor = V.h * (mode === 'tale' ? .56 : port ? (V.h < 700 ? .64 : .7) : .78);
    let ya = cam.ty, pi = cam.tp; if (mode === 'film' || mode === 'end') { const q = rep ? rep.i / 60 : 0; ya = .62 * Math.sin(q * .33 + .5) + (rep && rep.near ? .12 : 0); pi = .07 + .06 * Math.sin(q * .21); if (mode === 'film' && look.view) { ya = [0, 0, -.95, .95, .28][look.view]; pi = .05 } } else if (mode === 'tale') { ya = .30; pi = .03 } else if (mode === 'run' && Math.abs(cam.ty) < .38) ya = cam.ty + cl(S.h.vx * .03, -.1, .1);
    const e = 1 - Math.exp(-dt * (grab && grab.k === 'look' ? 16 : 3.2)); cam.yaw = lerp(cam.yaw, ya, e); cam.pitch = lerp(cam.pitch, pi, e); shake = Math.max(0, shake - dt * 2.6); const sh = calm ? 0 : shake * shake * .035; V.x += Math.sin(tm * 71) * sh; V.y += Math.cos(tm * 83) * sh; Stage.look(V, cam.yaw, cam.pitch);
  }
  // ---- she moves in your hand. While a move is being made the woman herself takes the pose, and a pale trace stays where she is standing. Go: she is back on the trace, and does it ----
  let drawnG = null; let goal = null; /* where she is going, still there for a moment after Go */ let live = null, settle = 0, nowSk = null, idea = null;
  /* a leap or a long walk is shown by the pale one ahead: she herself waits on her spot, so on Go she sets off instead of jumping back to begin */ const goes = () => !!(draft && draft.h.launch || peek && Math.abs(peek.ghost.pel.x - S.h.x) > .5);
  const inHand = () => mode === 'pose' && peek && peek.edit && !peek.danger && !tool && !goes();
  function handP(P, dt) {
    const now = packP(P); if (mode === 'run' && settle > 0 && live) { settle = Math.max(0, settle - dt / .15); return unpack(live, now, 1 - settle * settle) }
    if (mode !== 'pose') { live = now; return P } const to = inHand() ? packP(peek.ghost) : now; live = live && Math.abs(live[7] - to[7]) < 3 && live[34] === to[34] && Math.abs(live[2] - to[2]) < 2 ? flat(live, to, calm ? 1 : 1 - Math.exp(-dt * 17)) : to; if (!inHand() && Math.abs(live[7] - now[7]) + Math.abs(live[8] - now[8]) + Math.abs(live[15] - now[15]) + Math.abs(live[19] - now[19]) < .01) { live = now; return P } return unpack(live, live, 0);
  }
  // a tap on a light, a person, a desk: she works out the simplest way there. Another tap, or Go, and she does it
  function tapAt(x, y) {
    let b = -1, d = 62; S.marks.forEach((m, i) => { if (m.hit || m.g !== S.g || (m.bank && S.world !== 1)) return; const near = (X, Y, k = 1) => { const [a, c_] = Draw.P2(X, Y), q = Math.hypot(a - x, c_ - y) * k; if (q < d) { d = q; b = i } }; if (m.turn && !m.via) { for (const h of [.02, .5, .95, 1.4, 1.65]) near(S.h.x, h, .8); return } near(m.x, m.y); { const [a, e] = Draw.P2(m.x, m.y); if (a < 14 || a > V.w - 14) { const q = Math.hypot((a < 14 ? 24 : V.w - 24) - x, cl(e, V.h * .2, V.h * .72) - y); if (q < d) { d = q; b = i } } } /* or the arrow that points to it */ const w = m.who >= 0 && S.who[m.who]; if (w) { const P = Sim.whoPts(w); for (const k of ['hd', 'ch', 'pel', 'kN', 'kF']) near(P[k].x, P[k].y) } if (m.via) for (const h of [.4, .9, 1.4]) near(m.x, h) });
    if (b < 0) return false; if (idea) return true; if (peek.edit && tapAt.b === b && tapAt.S === S && !peek.danger) { go(); return true } propose(b); return true;
  }
  function propose(b) { clearCmd(); tapAt.b = b; tapAt.S = S; idea = { g: Sim.reaching(S, b), S }; Sound.fx.pick(); buzz(6) }
  function ponder() { if (!idea) return; if (mode !== 'pose' || idea.S !== S || grab && grab.k !== 'look') { idea = null; return } const t0 = performance.now(); let q; do q = idea.g.next(); while (!q.done && performance.now() - t0 < 9); if (q.done) { idea = null; if (q.value) { Object.assign(cmd, q.value); cmd.use = cmd.use || []; plan() } } }
  let hang = 1, last = 0, tm = 0, flipD = .6, flipR = [0, 0, 1];
  const limit = k => { const i = LIMBS.indexOf(k) >= 0 ? LIMBS.indexOf(k) : JOINTS.indexOf(k); return i < 0 || !peek.strain ? 0 : peek.strain[[2, 3, 0, 1][i]] };
  function frame(now) {
    requestAnimationFrame(frame); const dt = cl((now - last) / 1000 || .016, 0, .05); /* a clock can step back; time in the game never does */ last = now; tm += dt; lag = lerp(lag, dt, .02); if (tm > 4 && lag > .026) { if (dpr > 2.05) { dcap = 2; size() } else if (dcap > 1.5) { dcap = 1.4; size() } else if (!lite) lite = true; else if (dcap > .9) { dcap = Math.max(.9, dcap - .25); size() } if (lite) Stage.shadows(1024); if (dcap < 1) Stage.shadows(0); lag = 0; tm = 0 }
    if (after && after.typing && after.n < after.txt.length) { after.n = Math.min(after.txt.length, after.n + dt * 46); $('line').textContent = after.txt.slice(0, after.n | 0) }
    wind(dt); if (dirty) { dirty = false; if (mode === 'pose') plan() }
    let rate = 0; if (mode === 'run') { slow = Math.max(0, slow - dt); const left = S.done >= 0 || phrase.length || holdGo ? 1 : (run.T - run.t); stop = Math.max(0, stop - dt); hang = lerp(hang, S.h.ground ? S.h.launch ? .86 : 1 : S.world && Sim.rival(S) ? .74 : .58, 1 - Math.exp(-dt * 11)); /* a jump hangs: time stretches while she is off the floor */ rate = stop > 0 ? 0 : slow > 0 ? .3 : S.done >= 0 ? .75 : cl(.35 + left * 5, .35, 1) * hang; advance(dt * rate * (free ? custom.opt.pace || 1 : 1)) } else if (mode === 'back') doBack(dt); else if (mode === 'film') { playFilm(dt); rate = rep && rep.sp || 1 }
    const v = mode === 'back' && back ? viewFilm(Math.max(0, back.i)) : (mode === 'film' || mode === 'end') && rep ? viewFilm(rep.i, reel) : { P: herP(), pal: S.pal && { P: Sim.palPts(S.pal), on: S.pal.on, held: S.pal.held }, who: S.who, obs: S.obs, things: S.things, grip: S.h.grip, bul: S.bul, t: S.t, g: S.g, dead: S.h.dead >= 0 };
    joy = Math.max(0, joy - dt * 1.1); pain = Math.max(0, pain - dt * .9); veil = Math.max(0, veil - dt * 1.5); if (inTab()) { drawTale(dt); return }
    camera(dt, v); ponder(); document.body.classList.toggle('held', !!(grab && grab.k !== 'look')); { const P = v.P; if (mode === 'pose' || mode === 'run') { v.P = handP(P, dt); if (inHand()) { v.now = P; v.grip = (v.grip || []).map(g => g && g.k === 'thing' ? g : null) } } else live = null } Draw.stepBits(dt * (rate || .3)); flipT = Math.min(1, flipT + dt / (calm ? .01 : flipD));
    const w = shown = Math.min(1, shown), hot = grab && grab.k !== 'look' ? grab.k : null, lim = hot && limit(hot), o = { bare: free ? !custom.items.some(q => q[0] !== 'light' && q[0] !== 'hand') : SC().bare, lite, wake, erupt, dt: dt * (mode === 'run' ? Math.max(rate, .35) : mode === 'film' ? rep.sp : 1), hi: null, joy: mode === 'film' ? 0 : joy, pain: S.h.dead >= 0 && mode !== 'film' ? 1 : pain };
    if (mode === 'pose' || mode === 'run') { // her eyes go where her body is about to go
      const foe = w ? Sim.rival(S) : null, hand = hot && hot !== 'spin' && peek && peek.ghost[hot], m = S.marks.filter(m => !m.hit && m.g === S.g).sort((a, b) => Math.abs(a.x - S.h.x) - Math.abs(b.x - S.h.x))[0];
      o.near = !!foe; o.nerve = Math.max((mode === 'pose' && peek && peek.strain ? Math.max(...peek.strain) : Math.max(...S.h.strain)) * 2.6, S.h.tip * 1.6); o.eye = foe && !(hand && hot[0] !== 't') ? [foe.x, 1.62, .05] : hand && hot !== 'pel' && hot !== 'hd' ? [hand.x, hand.y, .35] : m ? [m.x, m.y, .35] : null }
    if (mode === 'run' && goal && goal.w === w && goal.a > 0) { goal.a -= dt / .55; o.ghost = { back: 1, mesh: w ? 'rob' : 'bal', sk: goal.sk, col: [...(w ? [.45, .20, .24] : [1, .84, .72]), .34 * Math.max(0, goal.a)], hi: null, hiC: [0, 0, 0] } }
    if (mode === 'pose' && peek) { const G = peek.ghost, N_ = v.now || v.P, far = Sim.KEYS.reduce((m, k) => Math.max(m, Math.hypot(G[k].x - N_[k].x, G[k].y - N_[k].y)), 0), side = Math.max(...G.ab.map((q, i) => Math.abs(q - N_.ab[i]))), show = (peek.edit || !S.h.ground || peek.danger) && (far > .05 || side > .08 || cmd.turn), hc = lim > .16 ? [1, .32, .25, 1] : w ? [.92, .33, .16, 1] : [1, .86, .55, 1];
      if (inHand()) { if (far > .10) { nowSk = nowSk || Stage.skeleton(N_, { world: w, air: !S.h.ground }); o.ghost = { back: 1, mesh: w ? 'rob' : 'bal', sk: nowSk, col: w ? [.45, .20, .24, .30] : [1, .84, .72, .34], hi: null, hiC: hc } } if (hot && hot !== 'spin') { o.hi = q => Stage.mask(q, hot); o.hiC = hc } }
      else if (show) { const a = peek.danger ? .62 : .50; o.ghost = { mesh: w ? 'rob' : 'bal', sk: gsk, col: peek.danger ? [.95, .16, .22, a] : w ? [.93, .46, .28, a] : pale(w) ? [.86, .30, .48, a] : [1, .80, .62, a], hi: hot && hot !== 'spin' ? Stage.mask(gsk, hot) : null, hiC: hc } } else if (hot && hot !== 'spin') { o.hi = q => Stage.mask(q, hot); o.hiC = hc } }
    drawnG = o.ghost || null;
    if (flipT < 1) { const e = 1 - (1 - flipT) ** 2.4, R = e * Math.hypot(V.w, V.h) * 1.1, [fx, fy] = Draw.P2(flipAt.x, flipAt.y); Draw.scene(w ^ 1, v, { ...o, dt: 0, ghost: null }, [fx, fy, R, -1], true); Draw.scene(w, v, o, [fx, fy, R, 1], false); flipR = [fx, fy, R] } else Draw.scene(w, v, o, null, true);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, V.w, V.h); if (!free && chap === 0 && mode === 'tale' && !film[2]) Draw.title(c, w, 1); marks(w, v); Draw.drawBits(c, w);
    if (flipT < 1) { c.beginPath(); c.arc(...flipR, 0, 7); c.lineWidth = 16 * (1 - flipT); c.strokeStyle = '#fff6e2'; c.stroke() }
    if (mode === 'pose') overlay(w); askHands(); if (mode === 'film') { const b = V.h > V.w ? V.h * .07 : V.h * .08; c.fillStyle = '#1c0a1f'; c.fillRect(0, 0, V.w, b); c.fillRect(0, V.h - b, V.w, b) }
    drawVeil(); if (mode === 'back') { c.fillStyle = w ? 'rgba(255,240,220,.28)' : 'rgba(40,10,35,.3)'; c.fillRect(0, 0, V.w, V.h) }
  }
  function drawTale(dt) {
    Draw.TB.say = after && after.typing && after.n < after.txt.length ? after.lines[after.i][0] : '';
    const [x, y, m, ya, pi] = Draw.tableauCam(dt), wide = V.w > V.h, sway = calm ? 0 : Math.sin(tm * .23) * .03; V.s = V.h / m * (wide ? 1.15 : 1); V.floor = V.h * .62; V.x = x + (wide ? .0 : 0); V.y = y - (V.floor - V.h * (wide ? .42 : .36)) / V.s; cam.yaw = ya + sway; cam.pitch = pi; Stage.look(V, cam.yaw, cam.pitch); const w = Draw.tableau(dt, tm);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, V.w, V.h); Draw.snow(c, dt, x); if (chap === 0 && sc === 0 && after && after.i === 0 && after.lines === SC().open) Draw.title(c, 0, 1); drawVeil();
    cam.x = S.h.x + .5; cam.k = 1;
  }
  function drawVeil() { if (veil > 0) { c.globalAlpha = Math.min(1, veil * 1.2); c.fillStyle = '#140814'; c.fillRect(0, 0, V.w, V.h); c.globalAlpha = 1 } }
  function marks(w, v) {
    const story = mode === 'film' || mode === 'end' || mode === 'tale';
    for (const m of S.marks) {
      if (m.bank && w !== 1) continue; m.spun = m.sp || 0; if (m.turn && !m.via && !m.hit) m.x = v.P.pel.x; m.hp = m.who >= 0 && S.who[m.who] ? S.who[m.who].hp / (S.who[m.who].tough || 1) : null; m.to = m.hp != null && mode === 'pose' && peek && peek.edit && peek.hp ? peek.hp[m.who] / (S.who[m.who].tough || 1) : null; if (Math.abs(m.x - V.x) > V.w / V.s || (story && m.who !== -1) || (m.hit && !(story && v.t < m.hitT))) continue;
      Draw.mark(c, m, w, !story && m.g === v.g, mode === 'pose' && peek && (peek.hits.includes(S.marks.indexOf(m)) || peek.cracks.some(q => q[0] === m.who && m.who >= 0)), tm);
    }
  }
  function overlay(w) {
    const ink = pale(w) ? '#3b2230' : '#fff6e8', hot = peek.danger ? '#ff3b4e' : ['#ffd9a6', '#d9482f', '#ffd9a6', '#c23a63', '#d8ecff', '#ff8a5c'][Stage.rm(w)], held = grab && grab.k !== 'look' ? grab.k : null;
    if (peek.path.length > 1) { c.fillStyle = hot; peek.path.forEach((p, i) => { const [x, y] = Draw.P2(p.x, p.y); c.globalAlpha = .85 - i / peek.path.length * .55; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill() }); c.globalAlpha = 1 }
    let told = false; const tag = (s, x, y, bad) => { if (held) told = true; y = Math.max(y, V.h > V.w ? 222 : 96); c.font = '500 16px Jost,system-ui,sans-serif'; const w_ = c.measureText(s).width + 26; x = cl(x, w_ / 2 + 8, V.w - w_ / 2 - 8); c.fillStyle = bad ? 'rgba(178,24,46,.94)' : 'rgba(59,34,48,.86)'; c.beginPath(); c.roundRect(x - w_ / 2, y - 16, w_, 32, 16); c.fill(); c.fillStyle = '#fff3e2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + 1); c.textBaseline = 'alphabetic' };
    if (w === 1) { for (const i of peek.hits) { const m = S.marks[i]; if (m && m.nap) { const [x, y] = Draw.P2(m.x, m.y + .72), q = S.who[m.who]; tag(Math.abs(peek.ghost.pel.x - q.x) > .62 && (peek.ghost.pel.x > q.x) !== (S.h.x > q.x) ? 'He sleeps on' : 'Goodnight', x, y) } else if (m && m.who >= 0) { const [x, y] = Draw.P2(m.x, m.y + .52); tag((peek.names[i] ? peek.names[i] + ': h' : 'H') + 'e goes down', x, y) } } for (const [i, d, nm] of peek.cracks) { const q = S.who[i], P = q && Sim.whoPts(q); if (P) { const [x, y] = Draw.P2(P.hd.x, P.hd.y + .52); tag(d ? nm + (d > .8 ? ', hard' : '') : nm, x, y, !d) } } if (peek.struck) { const [x, y] = Draw.P2(peek.ghost.hd.x, peek.ghost.hd.y + .40); tag('He hits you here', x, y, true) }
      for (const q of S.who) if (q.hitT < 0 && q.st === 'wind') { const P = Sim.whoPts(q), [x, y, k] = Draw.P2(...(q.kind === 'boot' ? [P.tN.x, P.tN.y] : [P.hN.x, P.hN.y])); c.strokeStyle = '#d3122e'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, (.13 + .03 * Math.sin(tm * 9)) * V.s * k, 0, 7); c.stroke() } }
    if (peek.loud != null && (S.marks.some(m => m.via === 'soft' && !m.hit && m.g === S.g) || w === 1 && S.who.some(q => q.nap === 1 && q.hitT < 0 && Math.abs(q.x - peek.end.h.x) < 3.4 && (q.life == null || q.life === w)))) { const [x, y] = Draw.P2(peek.end.h.x, .42); tag(peek.woke ? 'Loud. He wakes up' : peek.loud >= .5 ? 'A loud landing' : 'A soft landing', x, y, peek.loud >= .5) }
    // quiet beads on her joints: bright on the side nearest you, hollow on the far side
    for (const m of S.marks) if (!m.hit && !(m.turn && !m.via) && m.g === S.g && !(m.bank && w !== 1)) { const [x, y] = Draw.P2(m.x, m.y); if (x > 14 && x < V.w - 14) continue; const R = x > V.w / 2, X = R ? V.w - 24 : 24, Y = cl(y, V.h * .2, V.h * .72), n = R ? 1 : -1, b = Math.sin(tm * 4) * 3 * n; c.strokeStyle = hot; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(X - 6 * n + b, Y - 13); c.lineTo(X + 6 * n + b, Y); c.lineTo(X - 6 * n + b, Y + 13); c.stroke(); break }
    // where her weight will be: a ring on the floor under the hips she is about to have
    if (!tool && (peek.edit || held)) { const G = peek.ghost, [x, y, k] = Draw.P2(G.pel.x, .01), [hx, hy] = Draw.P2(G.pel.x, G.pel.y), R = .24 * V.s * k; c.save(); c.globalAlpha = .75; c.strokeStyle = hot; c.lineWidth = 2; c.setLineDash([3, 6]); c.beginPath(); c.moveTo(hx, hy + 12); c.lineTo(x, y); c.stroke(); c.setLineDash([]); c.translate(x, y); c.scale(1, .32); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.restore() }
    // every touch that is going to happen is joined to the limb that will do it; the one she is nearest to shows how far there is to go
    if (!tool) { const live = S.marks.filter(m => !m.hit && m.g <= S.g && !m.turn && !(m.by && !m.by.length) && !(m.bank && w !== 1) && (m.part == null || m.part === S.part[S.g])), done = new Set(peek.hits);
      for (const m of live) { if (w && m.who >= 0) continue; /* a guard is joined to her by the blow, not by a line */ const i = S.marks.indexOf(m), sure = done.has(i), ks = m.by || ['hN', 'hF', 'tN', 'tF']; let b = null, d = 9; for (const k of ks) { const g = peek.ghost[k], e = Math.hypot(g.x - m.x, g.y - m.y); if (e < d) { d = e; b = k } } if (!sure && !(d < .75 && (peek.edit || held))) continue; const [x0, y0] = Draw.P2(peek.ghost[b].x, peek.ghost[b].y), [x1, y1] = Draw.P2(m.x, m.y); if (d < .75) { c.strokeStyle = hot; c.globalAlpha = sure ? .95 : .55; c.lineWidth = sure ? 4 : 2; c.setLineDash(sure ? [] : [2, 7]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]) } c.globalAlpha = 1; if (sure && (m.who < 0 || !w)) tag(m.who === -2 ? 'He takes it' : ({ h: 'Hand touches', t: 'Foot touches', p: m.via === 'desk' ? 'Over it' : m.via === 'gate' ? 'Under it' : 'Hips there' })[b[0]], x1, y1 - 40) } }
    if (peek.arc && peek.arc.length) { c.fillStyle = hot; peek.arc.forEach((p, i) => { const [x, y] = Draw.P2(p.x, p.y); c.globalAlpha = Math.max(.2, .95 - i / peek.arc.length * .6); c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill() }); c.globalAlpha = 1 }
    const hand_ = held === 'hN' || held === 'hF'; if (hand_ && w === 1) for (const o of S.obs) if (o.k === 'desk' && Math.abs(o.x - S.h.x) < 1.9) { const [a, b] = Draw.P2(o.x - o.w / 2, o.h + .02), [d] = Draw.P2(o.x + o.w / 2, o.h + .02); c.strokeStyle = hot; c.lineWidth = 6; c.lineCap = 'round'; c.globalAlpha = .65 + .3 * Math.sin(tm * 6); c.beginPath(); c.moveTo(a, b); c.lineTo(d, b); c.stroke(); c.globalAlpha = 1 }
    if (hand_) for (const q of S.things) if (q.w === w && q.by < 0) { const [x, y] = Draw.P2(q.x, q.y); c.strokeStyle = hot; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 20 + 2 * Math.sin(tm * 6), 0, 7); c.stroke() }
    if (!held && !tool) for (const k of HANDLES) {
      if (!can(k)) continue; const [x, y] = at(k), far = k[1] === 'F' && k.length === 2, big = LIMBS.includes(k) || k === 'pel'; if (k === 'spin') { turnMark(x, y, ink, hot, 0); continue }
      const r = big ? 7 : 4; c.globalAlpha = big ? 1 : .75; c.beginPath(); k === 'pel' ? c.roundRect(x - 15, y - 7, 30, 14, 7) : c.arc(x, y, r, 0, 7); /* the hips are a belt, never mistaken for a hand */ c.fillStyle = far ? (w ? 'rgba(255,244,226,.35)' : 'rgba(60,16,48,.35)') : w ? 'rgba(255,248,235,.92)' : 'rgba(255,236,214,.92)'; c.fill(); c.lineWidth = big ? 2.5 : 1.6; c.strokeStyle = far ? (w ? 'rgba(59,34,48,.6)' : 'rgba(255,236,214,.85)') : w ? '#a8432e' : '#7a2a4a'; c.stroke(); c.globalAlpha = 1;
    }
    if (held) {
      const [x, y] = at(held), lim = limit(held); if (held === 'spin') turnMark(x, y, ink, hot, cmd.turn);
      else { if (held === 'pel' && cmd.hip && !inHand()) { const [a, b] = Draw.P2(S.h.x, S.h.y), [p, q] = Draw.P2(S.h.x + cmd.hip.x, S.h.y + cmd.hip.y); c.strokeStyle = c.fillStyle = hot; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(a, b); c.lineTo(p, q); c.stroke(); c.beginPath(); c.arc(p, q, 7, 0, 7); c.fill() }
        const i = LIMBS.indexOf(held); if (i >= 0) { const J = gsk.J, S_ = 'NF'[i % 2], [a, b, z] = Stage.proj(...J[(i < 2 ? 's' : 'q') + S_]), R = (i < 2 ? .61 : .93) * V.s * z; c.strokeStyle = lim > .16 ? 'rgba(255,90,80,.75)' : w ? 'rgba(217,72,47,.35)' : 'rgba(255,226,180,.35)'; c.lineWidth = lim > .16 ? 3 : 1.5; const an = Math.atan2(y - b, x - a); c.beginPath(); c.arc(a, b, R, an - .7, an + .7); c.stroke() }
        c.beginPath(); c.arc(x, y, 13, 0, 7); c.lineWidth = 3.5; c.strokeStyle = lim > .16 ? '#ff5a50' : hot; c.stroke() }
      const wants = LIMBS.includes(held) && S.marks.find(m => !m.hit && m.g === S.g && m.by && m.by.length && !(m.bank && w !== 1) && !m.by.includes(held) && Math.hypot(peek.ghost[held].x - m.x, peek.ghost[held].y - m.y) < .34), no = wants && (wants.via === 'desk' ? 'Take my hips over it' : wants.via === 'gate' ? 'Take my hips under it' : wants.by[0] === 'pel' ? 'My hips, for this one' : 'A foot, for this one');
      if (!told || no) { const txt = no ? no : peek.name && held !== 'spin' && held !== 'pel' && held !== 'hd' ? peek.name : held === 'spin' ? (cmd.turn ? (q => q === .5 ? 'Face the other way' : `${q | 0}${q % 1 ? '\u00bd' : ''} turn${q > 1 ? 's' : ''}`)(Math.abs(cmd.turn)) : 'Slide to spin') : held === 'pel' ? (cmd.hip && cmd.hip.y > .17 ? 'Leap' : cmd.hip && cmd.hip.y < -.12 ? 'Pli\u00e9' : 'Hips') : NAME[held] + (lim > .16 ? ', at its limit' : '');
      c.font = '500 17px Jost,system-ui,sans-serif'; const tw = c.measureText(txt).width + 26, tx = cl(x, tw / 2 + 8, V.w - tw / 2 - 8), ty = held === 'pel' ? y + 52 : Math.max(28, y - 78); c.fillStyle = w ? 'rgba(59,34,48,.88)' : 'rgba(40,12,34,.82)'; c.beginPath(); c.roundRect(tx - tw / 2, ty - 16, tw, 32, 16); c.fill(); c.fillStyle = '#fff3e2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, tx, ty + 1); c.textBaseline = 'alphabetic' }
    }
  }
  function turnMark(x, y, ink, hot, n) { c.save(); c.translate(x, y); c.scale(1, .42); c.globalAlpha = n ? 1 : .75; c.strokeStyle = n ? hot : ink; c.lineWidth = n ? 5 : 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 30, .3, Math.PI - .3); c.stroke(); for (const s of n ? [Math.sign(n)] : [1, -1]) { const a = s > 0 ? .3 : Math.PI - .3, X = Math.cos(a) * 30, Y = Math.sin(a) * 30; c.beginPath(); c.moveTo(X - 9 * s, Y - 4); c.lineTo(X + 2 * s, Y - 6); c.lineTo(X + 3 * s, Y + 16); c.stroke() } c.restore(); c.globalAlpha = 1 }
  window.__style = { get s() { return { mode, shown, S, peek, cmd, film: film.length, V, chap, hist: hist.length, spot: k => at(k).slice(0, 2), cam, shot: dt => drawTale(dt), seen: (() => { const G = peek && peek.ghost, g = drawnG && !drawnG.back; return { ghost: !!g, back: !!(drawnG && drawnG.back), off: live && G ? Math.max(live[34] === (G.dir || 1) ? 0 : 9, ...Sim.KEYS.map((k, i) => Math.hypot(live[7 + i * 2] - G[k].x, live[8 + i * 2] - G[k].y))) : 9 } })() } }, begin, beginFree, plan, watch, tape, get film() { return film }, get reel() { return reel }, get rep() { return rep }, lite(v) { lite = v } };
  setup({ ...Sim.take(1), world: 0 });
  Draw.load(v => $('load').style.setProperty('--p', v), SKIN, SKIN_FACES).then(() => { Stage.ready = true; $('load').remove(); Stage.cv.id = 'gl'; document.body.prepend(Stage.cv); size(); requestAnimationFrame(frame); begin(Math.min(store.get('at', 0), OPEN - 1), true, store.get('sc', 0)) }).catch(() => { $('say').textContent = 'Her picture did not load. Close this and open it again.'; $('say').classList.add('on') });
}
