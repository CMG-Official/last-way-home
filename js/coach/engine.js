// The engine: a cab (engine-cab.js) and a machine room (engine-room.js), dressed for its type (engine-parts.js). K.type is d1 d2 wap7 wap8 speed nuke.
// This file makes the controls do something: levers that brake, a speed hold, air, heat, and the small bonuses and costs.
import { THREE } from '../kit.js';
import { clamp, damp, LANE, REGIONS } from '../config.js';
import { STATIONS, nextPoints } from '../route.js';
import { STYLE, KIND, due, lane } from './engine-parts.js';
import { buildCab } from './engine-cab.js';
import { buildRoom } from './engine-room.js';
const GL = new THREE.Color(), HOLD = [0, 30, 50, 70, 90];

export default {
  build(K) {
    const st = K.type, kind = KIND[st], C = STYLE[st], e = K.eng = { air: 1, temp: .3, vt: 0, test: 0, mute: 0, rt: 60, rpm: 0, own: 0, sand: x => x.store.sandn ?? 100 };
    buildCab(K, C, e); buildRoom(K, C, e);
    K.wearSheet?.finish();
    // the big actions
    K.use('drive', [0, 1.95, -6.6], x => x.U.seat ? null : { text: 'Drive', tap: 1, act: () => x.play.sit('drive') }, { an: .6, reach: 2.6 });
    K.use('eng', [.4, 2.25, -1.2], x => { const q = x.T.E(), dry = !x.S.running && q.kind === 'diesel' && !x.S.gen; return { text: x.S.running ? 'Hold to shut the engine down' : dry ? 'Needs the generator running to start' : 'Hold to start the engine', no: dry, t: x.S.running ? .7 : 1.4, act: () => x.T.startEngine() }; });
    K.use('fix', [.3, 2.0, 2.4], x => { if (x.S.ehp >= 97) return null; const k = x.T.has('workshop') ? 2 : 4; return { text: 'Hold to repair the engine', note: `${k} scrap`, no: x.S.items.scrap < k, t: 1.5, act: () => x.T.repair() }; });
    if (kind === 'nuclear') K.use('cool', [.3, 2.6, 1.0], x => x.S.cool < 85 ? { text: 'Hold to pour in water', note: '1 water', no: x.S.items.water < 1, t: 1, act: () => { x.S.items.water--; x.S.cool = Math.min(100, x.S.cool + 45); x.sound('pour'); } } : null);
    K.mesh(new THREE.Object3D(), (x, dt) => frame(x, dt, e));
  },
  tick(x, dt) {
    const e = x.kit.eng, S = x.S, T = x.T, v = x.v, m = x.mod, kind = KIND[x.type]; if (!e) return; if ((e.seen = (e.seen || 0) + dt) > .5) work(x, dt, e);       // nobody near: the brakes still have to hold
    // what is on your track within sight of the radar
    const cur = lane(S), pt = nextPoints(S.s); e.haz = T.P.radar && S.haz.some(h => h.s > S.s && h.s < S.s + 900 && h.lane === (h.s > pt ? S.want : cur)); e.mute = Math.max(0, e.mute - dt); if (e.haz && v('alarm') && x.power && !e.mute && S.spd > 1 && (e.bz = (e.bz || 0) - dt) <= 0) { e.bz = 3.5; x.sound('warn'); }
    const st = STATIONS.find(t => t.s > S.s && t.s - S.s < 420); if (st && v('horn2') && x.power && S.spd > 5 && e.hs !== st.i) { e.hs = st.i; x.horn(); }
    if (v('marker') && S.on && !S.on.hit && S.on.s - S.s < 1500 && S.on.v > 9) S.on.v -= dt * .35;
    if (v('chan') && v('vol') && x.power) { m('load', 2); if ((e.rt -= dt) < 0) { e.rt = 110; if (x.U.f === 0) e.radio(x); } }
    // air, heat
    const comp = v('comp'), shut = (v('acock') ? 0 : 1) + (v('bcock') ? 0 : 1); e.air = clamp(e.air + dt * ((comp && x.power ? .05 : -.0025) - .012 * clamp(S.brake) * (1 + shut * 1.5)), .15, 1); if (e.air < .8) m('brake', .6 + .5 * e.air); if (!comp) m('load', -6); if (comp === 2) { m('load', 8); m('brake', 1.04); }
    let hot = S.running ? .3 + .42 * S.thr : .1; if (kind === 'diesel') hot += [.16, 0, -.12][v('shutr')] + (v('rfan') ? 0 : .22); if (kind === 'electric') hot += (v('tap') === 2 ? .14 : 0) + (v('blow1') ? 0 : .14) + (v('blow2') ? 0 : .14) + (v('oilp') ? 0 : .18) - (v('ocool') ? .12 : 0); if (kind === 'nuclear') hot += rods(v) * .05; if (v('vent')) { hot -= .06; m('load', 5); } if (v('shutv')) { hot -= .05; m('drag', 1.01); } if (!S.running) hot = .1; e.temp = damp(e.temp, clamp(hot, .05, 1.1), .03, dt); if (e.temp > .95 && S.running) { S.ehp = Math.max(1, S.ehp - dt * .06); if (!e.hotT || x.time - e.hotT > 40) { e.hotT = x.time; x.toast('The engine is running hot', true); } }
    // power, pull and quiet
    if (v('sand') && e.sand(x) > 0) { m('brake', 1.08); m('pull', 1.03); if (S.brake > 0 || S.thr > .5) x.store.sandn = Math.max(0, e.sand(x) - dt * .5); } if (v('head') === 1 && x.night > .4) m('spawn', .95); const r = v('range'); if (S.sw.radar && r !== 1) { m('radar', r ? 1.1 : .7); m('load', r ? 25 : -15); }
    for (const k of ['tr1', 'tr2']) if (!v(k)) { m('pull', .7); m('fuel', .95); } if (v('econ') && x.night > .3 && S.sw.lights) m('load', -8); if (v('marker')) m('load', 2); if (v('hold')) m('load', 3); if (v('jet')) m('load', 1); if (v('wheat')) m('load', 6); if (v('fan')) m('load', v('fan')); if (v('pan2') === 0 && x.kit.byId.pan2) { m('feed', .52); m('drag', .98); }
    if (v('vig')) m('pay', 1.05); if (v('seats')) m('hunger', .98); if (v('hush')) { m('noise', .92); m('pull', .97); } if (v('heatc') && S.running) { m('pull', .97); if (S.sw.climate) m('load', -12); } for (const k of ['lwin', 'rwin']) if (v(k)) m('drag', 1.01); if (x.night > .5) for (const k of ['lbl', 'rbl']) if (v(k)) m('spawn', .98);
    if (due(x, 'filt')) m('pull', 1.03); if (due(x, 'axle')) m('drag', .96);
    // comfort in the cab
    const cold = REGIONS[T.region()].temp, here = x.U.f === 0 && !x.U.roof, h = x.power ? v('heat') : 0; if (h) { m('load', h * 20); if (here && cold < 0) h === 2 ? m('warm', 1) : S.exp = Math.min(100, S.exp + dt * .26); } if (here && cold > 0 && (v('lwin') || v('rwin') || v('fan'))) S.exp = Math.min(100, S.exp + dt * (.08 * ((v('lwin') ? 1 : 0) + (v('rwin') ? 1 : 0)) + .07 * v('fan')));
    if (kind === 'diesel') { const g = v('gov'); if (g === 0) { m('pull', .94); m('fuel', .92); } if (g === 2) { m('pull', 1.06); m('fuel', 1.12); m('noise', 1.05); } if (v('shutr') === 0) m('fuel', .98); if (v('shutr') === 2) m('noise', 1.02); if (!v('rfan')) m('load', -4); if (due(x, 'oil')) m('fuel', .97); if (due(x, 'bleed')) m('pull', 1.02); for (let i = 0; i < 4; i++) if (v('cyl' + i)) m('pull', .97); if (!v('fcock') && S.running && (e.dry = (e.dry || 0) + dt) > 3) { e.dry = 0; T.startEngine(); x.toast('No fuel is getting through', true); } }
    if (kind === 'electric') { const t = v('tap'); if (t === 0) { m('pull', .96); m('load', -15); } if (t === 2) { m('pull', 1.05); m('load', 30); } for (const k of ['blow1', 'blow2']) if (!v(k)) { m('noise', .97); m('load', -6); } if (!v('oilp')) m('load', -4); if (v('ocool')) m('load', 5); if (due(x, 'bus')) m('feed', 1.04); if (v('batc')) { m('feed', 1.03); m('load', 12); } for (let i = 0; i < 6; i++) if (!v('mod' + i)) { m('pull', .97); m('load', -5); } if (v('earth')) { if (S.pans) { S.pans = false; x.toast('Earthed. The pantograph stays down', true); } if (S.spd < .1) m('repair', .02); } }
    if (kind === 'nuclear') { const k = rods(v); m('pull', 1 + k * (k > 0 ? .008 : .04)); if (S.running) m('cool', -.012 * k); for (let i = 0; i < 3; i++) if (!v('cv' + i)) { m('load', -4); if (S.running) m('cool', -.015); } if (v('pump2')) { m('load', 30); if (S.running) m('cool', .012); } if (due(x, 'bear')) m('pull', 1.03); }
  },
};
const rods = v => v('rod0') + v('rod1') + v('rod2') - 6;                    // 0 as she comes, up to +6 with every bank out
// how hard your own levers brake, in m/s2
function braking(x, e) { const v = x.v, S = x.S; let d = [0, .2, .4, .62, .82][v('tbrake')] * (.4 + .6 * e.air) + [0, .08, .16, .24][v('lbrake')]; if (v('emerg')) d += 1.3; if (v('park')) d += .3; if (v('dyn') && S.spd > 2 && S.running) d += v('dyn') * .09; if (e.vt > 60) d += .8; if (e.over) d += .25; return d * x.T.mod.brake; }
function work(x, dt, e) {
  const S = x.S, st = x.store; if (S.auto && !e.was) { let n = 0; for (const k of ['tbrake', 'lbrake', 'dyn', 'park', 'emerg']) if (st[k]) { st[k] = 0; n++; } st.hold = 0; e.vt = 0; if (n) x.toast('Autopilot let the brakes off'); } e.was = S.auto;
  const d = braking(x, e); if (S.auto) { e.own = 0; return; }
  // main.js clears S.brake every frame while you drive, so the levers slow the train here. If it was not cleared, the rules have used it already
  if (d > 0) { if (!(e.own && Math.abs(S.brake - e.own) < 1e-6)) S.spd = Math.max(0, S.spd - d * dt); e.own = Math.min(1, d / .78); S.brake = Math.max(S.brake, e.own); if (KIND[x.type] === 'electric' && x.v('dyn') && S.spd > 3 && S.running) S.battery = Math.min(x.T.P.cap, S.battery + x.v('dyn') * .05 * dt); if (S.thr > .3 && S.spd < .6 && S.running && !((e.nag = (e.nag || 0) - dt) > 0)) { e.nag = 9; x.toast('A brake is still on', true); } } else { if (e.own && S.brake === e.own) S.brake = 0; e.own = 0; }
}
function frame(x, dt, e) {
  const S = x.S, st = x.store, U = x.U, P = x.T.P, sk = U.seat === 'drive' && U.seatKeys || {}; e.seen = 0; e.test = Math.max(0, e.test - dt); e.rpm = damp(e.rpm, S.running && x.v('fcock') !== undefined ? 7 + 16 * S.thr : 0, .9, dt);
  // the controls show what the train is doing, whoever did it
  st.thr = Math.round(clamp(S.thr) * 8); st.lane = S.want; st.auto = +!!S.auto; st.gen = +!!S.gen; st.radar = +!!S.sw.radar; st.clim = +!!S.sw.climate; st.key = +!!S.running; if (x.kit.byId.pan) st.pan = +!!S.pans; const h = x.v('head'); if (!S.sw.lights) { if (h) st.head0 = h; st.head = 0; } else if (!h) st.head = st.head0 || 2; S.headK = [0, .5, 1][x.v('head')]; for (let i = 0; i < 9; i++) st['c' + (i + 1)] = S.carts[i] ? +!!S.carts[i].on : 0;
  if (x.v('dirn') === 0 && S.thr > 0 && !S.auto) { S.thr = 0; if (!((e.nd = (e.nd || 0) - dt) > 0)) { e.nd = 1; x.toast('The direction lever is in neutral', true); } } if (S.auto && x.v('dirn') === 0) st.dirn = 1; if (x.v('emerg') && !S.auto) S.thr = 0;
  // speed hold: the same trick the autopilot uses, without its eyes
  const k = x.v('hold'); e.over = false; if (k) { if (sk.up || sk.down || sk.brake || S.auto || x.v('tbrake') || x.v('emerg')) { st.hold = 0; x.toast('Speed hold off'); } else if (S.running) { const d = HOLD[k] / 3.6 - S.spd; S.thr = clamp(d * .35 + .1); e.over = d < -1; } }
  // the watch: touch anything at least once a minute
  if (x.v('vig') && S.spd > 1 && S.running && !S.auto && x.power) { const was = e.vt; if (U.fire || U.use || sk.up || sk.down || sk.brake) { if (e.vt < 60) e.vt = 0; } else e.vt += dt; if (e.vt > 45 && (e.vt | 0) !== (was | 0)) x.sound('beep', 990); if (e.vt > 60 && was <= 60) { S.thr = 0; x.toast('No answer. The brakes are on', true); } } else if (S.spd < .1 && e.vt) e.vt = 0;
  if (x.v('shed') && !S.auto && S.battery < P.cap * .12 && P.make < P.need - 1) { if (S.sw.climate || S.sw.radar) { if (S.sw.climate) S.sw.climate = false; else S.sw.radar = false; x.toast('Load shed'); } }
  // dial faces glow softly in the dark, in the colour the driver picked
  if ((e.gk = (e.gk || 0) - dt) < 0) { e.gk = .3; const D = x.kit.inst.dial, g = x.power ? x.night * [0, 1, 1, 1, 1][x.v('dashc')] * .07 : 0; if (D) for (const o of D) x.kit.glow(o, GL.copy(e.dash.c).multiplyScalar(g)); }
  const L = x.car.U.uLamp.value; L.w *= (x.v('mach') ? 1 : .1) * (x.v('econ') ? .5 : 1);
  work(x, dt, e);
}
