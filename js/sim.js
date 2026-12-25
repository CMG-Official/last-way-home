// All rules that need no graphics: motors, power, fuel, time, hunger, trade, jobs, crew, what hits the train, saving.
import { clamp, damp, HOUR, TOTAL, LANE, CAR, ENGINES, CARTS, GEN_KW, LOADS, PRICES, REGIONS, regionAt, smooth, rng } from './config.js';
import { track, STATIONS, WIRES, POINTS, PLEN, nextPoints, hazards, wireAt, tunnelAt } from './route.js';
import { createDispatch } from './dispatch.js';
const EK = 20 / 3600;                                                  // seconds of play to kWh, sped up like the clock
export const UPGRADES = [{ id: 'plough', name: 'Snow plough', cost: 350, note: 'Halves the damage from things on the line' }, { id: 'doors', name: 'Door seals', cost: 300, note: 'An open door takes longer for the dead to climb' }, { id: 'tank', name: 'Bigger fuel tank', cost: 300, note: 'Half as much fuel again' }, { id: 'radar', name: 'Long radar', cost: 280, note: 'Sees twice as far and is never wrong' }, { id: 'quiet', name: 'Silencer', cost: 320, note: 'The train draws fewer of the dead' }];
export const cart = type => ({ type, on: true, hp: 100, open: [0, 0] });
export function newGame(name = 'Driver', fifth = 'turret', seed = Math.random() * 1e9 | 0) {
  return { v: 1, name, seed, loop: 0, s: STATIONS[0].s + 52, spd: 0, lane: 0, want: 0, trans: [], clock: 6.4, hp: 100, hunger: 88, exp: 100, money: 120, items: { food: 4, med: 1, scrap: 14, ammo: 24, shells: 0, water: 2 }, fuel: 620, battery: 170, cool: 100, engine: 'd1', ehp: 100, running: false, pans: false, gen: false, thr: 0, brake: 0, auto: false, sw: { radar: true, lights: true, climate: false }, carts: ['living', 'delivery', 'generator', fifth].map(cart), haz: hazards(seed), wires: WIRES.map(w => w.kwh), looted: {}, dead: {}, visited: [0], up: {}, guns: { bar: 1, pistol: 1 }, mags: { pistol: 12, shotgun: 0 }, gun: 'bar', jobs: [], crew: [], said: 0, met: {}, nextOn: 100, on: null, stats: { kills: 0, km: 0, loot: 0, people: 0, crashes: 0 }, grow: 0, brew: 0, over: false, won: false, endless: false };
}
export function createSim(S, emit = () => {}, rnd = Math.random) {
  const T = { S, P: { house: 0, make: 0, trac: 0, need: 0, wire: null, live: false, short: false, cap: 240, top: 0 }, speedup: 1 }, P = T.P;
  const E = () => ENGINES[S.engine], has = t => S.carts.some(c => c.type === t), crew = r => S.crew.some(c => c.role === r && !c.gone);
  T.E = E; T.has = has; T.crew = crew; T.len = () => (S.carts.length + 1) * CAR.P; T.mass = () => E().mass + S.carts.reduce((a, c) => a + CARTS[c.type].mass, 0) + S.jobs.reduce((a, j) => a + j.n * 5, 0); T.tank = () => E().tank * (S.up.tank ? 1.5 : 1); T.cap = () => 240 + 480 * S.carts.filter(c => c.type === 'battery').length;
  T.hour = () => S.clock % 24; T.day = () => 1 + (S.clock / 24 | 0); T.night = () => { const h = T.hour(); return h > 12 ? smooth(18.6, 20.2, h) : 1 - smooth(4.6, 6.2, h); }; T.dark = () => T.night() > .55; T.region = () => regionAt(S.s);
  // sideways place of the train at a point of the line, following the points it was sent through
  T.uAt = s => { let l = S.trans.length ? S.trans[0].from : S.lane, u = l * LANE; for (const t of S.trans) u += (t.to - t.from) * LANE * smooth(0, 1, (s - t.a) / PLEN); return u; };
  T.station = (r = 80) => STATIONS.find(t => Math.abs(S.s - T.len() / 2 - t.s) < r + 40) || null; T.stopped = () => S.spd < .15;
  T.dispatch = createDispatch(S, T, emit);
  // Coach controls modify a fresh copy of the train's lasting dispatch bonuses.
  T.base = () => T.dispatch.modifiers({ hunger: 1, heal: 0, fuel: 1, genfuel: 1, pull: 1, drag: 1, load: 0, feed: 1, repair: 0, grow: 1, door: 1, radar: 1, brake: 1, cool: 0, warm: 0, noise: 1, spawn: 1, pay: 1, tire: 1 }); T.mod = T.base(); const M = () => T.mod;
  T.can = { start() { const e = E(); if (e.kind !== 'diesel') return 1; if (S.running) return 0; return S.gen && S.fuel > 1 ? 1 : 0; } };
  T.startEngine = () => { const e = E(); if (S.running) { S.running = false; S.thr = 0; emit('engineoff'); return true; } if (e.kind === 'diesel' && !(S.gen && S.fuel > 1)) { emit('nostart'); return false; } S.running = true; emit('engineon'); return true; };
  T.toggleGen = () => { if (!S.gen && S.fuel < 1) { emit('nofuel'); return; } S.gen = !S.gen; emit(S.gen ? 'genon' : 'genoff'); };

  function power(dt) {
    const e = E(), sw = S.sw, auto = S.auto ? 2 : 1; let house = (sw.radar ? (S.spd > 1 ? LOADS.radar : 12) : 0) + (sw.lights && T.night() > .3 ? LOADS.lights : 0) + (sw.climate ? LOADS.climate : 0); for (const c of S.carts) if (c.on) house += CARTS[c.type].load; house += M().load + T.dispatch.load(); P.want = house;
    const w = wireAt(S.s); P.wire = w; const wl = w ? S.wires[w.i] : 0; P.live = !!w && wl > 0; const feed = e.pans && S.pans && P.live ? e.feed * M().feed : 0; let make = 0;
    if (e.kind === 'diesel' && S.running) make += e.alt; if (e.kind === 'nuclear' && S.running) make += e.alt;
    const cap = P.cap = T.cap(), store = S.battery > .05 ? Math.min(420, S.battery * 40) : 0, gen = S.gen ? GEN_KW : 0;
    // motors
    const v = Math.max(S.spd, 2.2), idle = S.running ? (e.kind === 'electric' ? 60 : 0) : 0; let pull = S.running ? Math.min(e.kw, e.force * v) * M().pull * clamp(S.thr) * clamp(S.ehp / 40, .35, 1) : 0, el = 0; if (e.kind === 'nuclear' && S.cool < 25) pull *= clamp(S.cool / 25);
    if (e.kind === 'electric') { const avail = Math.max(0, feed + gen + store - house - idle); el = Math.min(pull * 1.05 * auto, avail); pull = el / 1.05 / auto; el += idle; } else if (S.auto) { /* pays in fuel */ }
    if (e.kind === 'diesel') { if (S.running) { S.fuel -= e.burn * M().fuel * (.15 + 1.15 * pull / e.kw * auto) * dt; } } if (e.kind === 'nuclear') { S.cool = clamp(S.cool + ((S.running ? -(.02 + .13 * pull / e.kw * auto) : .05) + M().cool) * dt, 0, 100); if (S.cool < 6 && S.running) { S.ehp -= dt * .6; } }
    // balance: free power first, then wire, generator, battery
    let need = house + el, src = make; const fromWire = clamp(need - src, 0, feed); src += fromWire; let genUse = 0; if (gen) { genUse = clamp(need - src + (S.battery < cap ? 160 : 0), 0, gen); src += genUse; S.fuel -= M().genfuel * (.05 + .28 * genUse / GEN_KW) * dt; } let wireUse = fromWire; if (feed && S.battery < cap) { const c = Math.min(150, feed - fromWire); wireUse += c; src += c; }
    if (w && S.pans && feed) { S.wires[w.i] = Math.max(0, wl - wireUse * EK * dt); if (!S.wires[w.i]) emit('wiredead'); } S.battery = clamp(S.battery + (src - need) * EK * dt, 0, cap); const was = P.short; P.short = src < need - 1 && S.battery <= .05; if (P.short && !was) emit('blackout'); if (!P.short && was) emit('power');
    if (S.fuel <= 0) { S.fuel = 0; if (S.gen) { S.gen = false; emit('genoff'); emit('nofuel'); } if (S.running && e.kind === 'diesel') { S.running = false; emit('engineoff'); emit('nofuel'); } }
    P.house = P.short ? 0 : house; P.make = src; P.need = need; P.trac = pull; P.radar = sw.radar && !P.short; P.lights = !P.short; return pull;
  }
  // ---- autopilot: looks as far as the radar sees
  T.ahead = lane => { const r = T.range(), L = []; for (const h of S.haz) if (h.s > S.s - 5 && h.s < S.s + r && (lane == null || h.lane === lane)) L.push(h); return L; };
  T.range = () => P.radar ? (S.up.radar ? 5200 : 2600) * M().radar : 380;
  T.next = () => STATIONS.find(t => t.s > S.s - 60 && (t.kind === 'safe' || t.kind === 'end') && !S.visited.includes(t.i)) || null;
  const stopD = (v, a = .7) => v * v / (2 * a) + v * 1.2;
  function pilot() {
    if (!S.running || (E().kind === 'electric' && !S.pans)) { if (E().pans && !S.pans) S.pans = true; if (!S.running && !T.startEngine()) { S.auto = false; emit('autooff'); return; } }
    const pt = nextPoints(S.s + 5), pt2 = nextPoints(pt + 5); let lane = S.trans.length ? S.trans[S.trans.length - 1].to : S.lane; let limit = 99; const st = T.next();
    const cost = (l, a, b) => { let c = 0; for (const h of S.haz) if (h.lane === l && h.s > a && h.s < b && h.s < S.s + T.range()) c += h.type === 'horde' ? 2 : 6; if (S.on && S.on.lane === l && S.on.s + S.on.len > S.s - T.len() - 20 && S.on.s < S.s + T.range()) c += 30; if (st && l === 1 && st.s > a && st.s < b) c += 3; return c; };
    const far = Math.min(pt2, S.s + 2600) + 200; S.want = cost(1 - lane, pt, far) < cost(lane, pt, far) ? 1 - lane : lane;
    for (const h of S.haz) { if (h.s < S.s || h.s > S.s + T.range()) continue; const l = h.s > pt ? S.want : lane; if (h.lane !== l) continue; const d = h.s - S.s - 14; if (h.type === 'horde') { if (d < stopD(S.spd) + 60) limit = Math.min(limit, 15); } else limit = Math.min(limit, Math.sqrt(Math.max(0, 2 * .5 * (d - 12)))); }
    if (S.on && S.on.s > S.s) { const l = pt < S.on.s ? S.want : lane, close = S.on.s - S.s; if (S.on.lane === l && pt < S.on.s && (pt - S.s) / Math.max(4, S.spd) > (S.on.s - pt) / S.on.v - 6) limit = Math.min(limit, 6); if (S.on.lane === lane && lane === l && close < 500) limit = 0; }
    if (st) { const d = st.s + T.len() / 2 - S.s; if (d < 1800) { limit = Math.min(limit, Math.sqrt(Math.max(0, 2 * .45 * d))); if (d < 1.5 && S.spd < 1.2) { S.auto = false; S.thr = 0; S.brake = 1; emit('arrived', { st }); return; } if (d > 0 && d < 60) limit = Math.max(limit, .8); } }
    const e = limit - S.spd; S.thr = clamp(e * .35); S.brake = e < -.4 ? clamp(-e * .5) : 0;
  }
  // ---- things on the line
  const hurt = (d, why) => { if (S.up.plough && why !== 'train') d *= .5; if (T.dispatch.has('buffers')) d *= .85; S.ehp -= d; S.stats.crashes++; emit('crash', { d, why }); };
  function contacts() {
    const u = T.uAt(S.s), v = S.spd; for (let i = S.haz.length - 1; i >= 0; i--) { const h = S.haz[i]; if (h.s > S.s + 1.5) continue; if (h.s < S.s - 40) { if (h.s < S.s - 900) S.haz.splice(i, 1); continue; } if (h.s < S.s - 6 || Math.abs(h.lane * LANE - u) > 2.6) continue;
      if (h.type === 'horde') { if (v < 5) continue; S.haz.splice(i, 1); S.stats.kills += h.n; S.spd *= .86; hurt(1.5 + h.n * .22 * v / 18, 'horde'); emit('ram', { h }); }
      else { if (v < .6) { S.spd = 0; S.s = Math.min(S.s, h.s - 1.4); continue; } S.haz.splice(i, 1); hurt(h.type === 'wreck' ? 10 + 42 * v / 20 : h.type === 'snow' || h.type === 'sand' ? 3 + 15 * v / 20 : 7 + 28 * v / 20, h.type); S.spd *= h.type === 'wreck' ? .15 : .4; emit('smash', { h }); } }
    const o = S.on; if (o && o.s < S.s + 2 && o.s + o.len > S.s - T.len()) { let hit = false; for (let s = Math.max(o.s, S.s - T.len()); s <= Math.min(S.s, o.s + o.len); s += 9) if (Math.abs(T.uAt(s) - o.lane * LANE) < 2.9) { hit = true; break; } if (hit && !o.hit) { o.hit = true; hurt(62 + 60 * (v + o.v) / 60, 'train'); S.spd = 0; o.v = 0; emit('smash', { h: { type: 'train', s: S.s, lane: S.lane } }); } }
  }
  function oncoming(dt) {
    const o = S.on; if (o) { if (!o.hit) { const same = Math.abs(T.uAt(S.s) - o.lane * LANE) < 2.9, d = o.s - S.s; if (o.back) { o.v = Math.max(-34, o.v - dt * .7); if (d > 2600) { S.on = null; return; } } else if (same && S.spd < 4 && d > 0 && d < 1000) { o.v = Math.max(0, o.v - dt * .42); if (!o.v && (o.wait = (o.wait || 0) + dt) > 6) o.back = true; } o.s -= o.v * dt; } if (o.s + o.len < S.s - T.len() - 260 || (o.hit && (o.gone = (o.gone || 0) + dt) > 14)) S.on = null; return; }
    if (S.spd < 6 || S.s > TOTAL - 4200 || S.s < 1500) return; if ((S.nextOn -= dt) > 0) return; const meet = S.s + 2700 * S.spd / (S.spd + 16), pt = nextPoints(S.s + 160 + S.spd * 12); if (pt > meet - 260) { S.nextOn = 6; return; } S.nextOn = (95 + rnd() * 130) / (1 + S.loop * .3); const ds = S.s + 2700; if (T.next() && Math.abs(T.next().s - S.s) < 900) return; S.on = { s: ds, len: 72 + rnd() * 60, v: 13 + rnd() * 6, lane: rnd() < .65 ? S.lane : 1 - S.lane, k: rnd() * 3 | 0 }; emit('oncoming');
  }
  T.move = dt => {                                                       // one step of train and power
    if (S.auto) pilot(); const pull = power(dt), m = T.mass(), v = S.spd; let a = (S.running ? Math.min(E().force * M().pull, pull / Math.max(v, 2.2)) : 0) / m; const drag = (.06 + .002 * v + .00025 * v * v) * M().drag; const g = track.grade(S.s - 30) * 9.8 * .35; a -= g; if (S.brake > 0) a -= (.78 * clamp(S.brake) + (S.brake > 1 ? .6 : 0)) * M().brake; let nv = v + a * dt; nv = nv > 0 ? Math.max(0, nv - drag * dt) : 0; if (S.thr <= 0 && v < .3 && S.brake <= 0) nv = 0; if (E().max && S.carts.length + 1 > E().max) nv = Math.min(nv, 14); S.spd = nv; P.acc = (nv - v) / Math.max(dt, 1e-3);
    const s0 = S.s; S.s += nv * dt; S.stats.km += nv * dt / 1000; const p = POINTS.find(p => p > s0 && p <= S.s); const cur = S.trans.length ? S.trans[S.trans.length - 1].to : S.lane; if (p != null && S.want !== cur) { S.trans.push({ a: p, from: cur, to: S.want }); emit('points'); } while (S.trans.length && S.s - T.len() - 30 > S.trans[0].a + PLEN) { S.lane = S.trans.shift().to; } if (!S.trans.length) S.lane = cur;
    if (S.s > TOTAL + 60) { S.s = TOTAL + 60; S.spd = 0; } contacts(); oncoming(dt); if (S.ehp <= 0 && !S.over) { S.ehp = 0; S.over = true; emit('dead', { why: 'train' }); }
  };
  T.live = dt => {                                                       // body, clock, carts, crew
    const h0 = S.clock; S.clock += dt / HOUR; const n0 = T.night0, n = T.dark(); if (n0 !== undefined && n !== n0) emit(n ? 'nightfall' : 'dawn'); T.night0 = n; if ((h0 / 24 | 0) !== (S.clock / 24 | 0)) { if (has('clinic')) S.items.med++; }
    S.hunger = Math.max(0, S.hunger - dt * 100 / 1300 * (crew('cook') ? .6 : 1) * M().hunger); if (M().heal && S.hp < 100) S.hp = clamp(S.hp + M().heal * dt, 0, 100); if (M().repair && S.ehp < 100) S.ehp = Math.min(100, S.ehp + M().repair * dt); if (S.hunger <= 0) T.harm(.45 * dt, 'hunger'); else if (S.hunger > 45 && S.hp < 100) S.hp = Math.min(100, S.hp + .22 * dt);
    const temp = REGIONS[T.region()].temp, safe = T.aboard === false ? !!T.near : S.sw.climate && !P.short || M().warm > 0; S.exp = clamp(S.exp + (temp && !safe ? -100 / 190 * (T.dispatch.has('insulation') ? .65 : 1) : 100 / 25) * dt, 0, 100); if (S.exp <= 0) T.harm(.9 * dt, temp > 0 ? 'heat' : 'cold');
    for (const c of S.carts) { if (c.type === 'farm' && c.on && !P.short && (S.grow += dt / 95 * M().grow) >= 1) { S.grow = 0; S.items.food++; emit('grown'); } } if (crew('mechanic')) { if (S.ehp < 100) S.ehp = Math.min(100, S.ehp + dt * .035); for (const c of S.carts) if (c.hp < 100) c.hp = Math.min(100, c.hp + dt * .25); }
    for (const c of S.crew) if (c.bite && !c.gone && (c.bite -= dt) <= 0) { c.gone = true; c.bite = 0; emit('turned', { c }); }
    for (const j of S.jobs) if (!j.late && S.clock > j.due) { j.late = true; emit('late', { j }); }
  };
  T.harm = (d, why) => { if (S.over || S.won || S.god) return; S.hp -= d; T.lastHarm = why; if (S.hp <= 0) { S.hp = 0; S.over = true; emit('dead', { why }); } };
  T.step = dt => {
    if (S.over) return;
    const s0 = S.s, manual = T.driving && !S.auto;
    if (S.free) { S.fuel = T.tank(); S.battery = T.cap(); S.cool = 100; S.hunger = 100; S.exp = 100; const w = wireAt(S.s); if (w) S.wires[w.i] = Math.max(S.wires[w.i], 500); }
    if (S.god) S.ehp = Math.max(S.ehp, 60);
    T.move(dt); T.live(dt); T.dispatch.step(s0, manual);
  };
  // ---- things you do
  T.eat = cooked => { if (S.items.food < 1 || S.hunger > 97) return false; S.items.food--; S.hunger = Math.min(100, S.hunger + (cooked ? 55 : 32)); if (cooked) S.hp = Math.min(100, S.hp + 14); emit('ate'); return true; };
  T.heal = () => { if (S.items.med < 1 || S.hp > 98) return false; S.items.med--; S.hp = Math.min(100, S.hp + 60); emit('healed'); return true; };
  T.repair = () => { const c = has('workshop') ? 2 : 4; if (S.items.scrap < c || S.ehp >= 100) return false; S.items.scrap -= c; S.ehp = Math.min(100, S.ehp + (T.dispatch.has('patch') ? 18 : 12)); emit('fixed'); return true; }; T.fixDoor = c => { const k = has('workshop') ? 1 : 2; if (S.items.scrap < k) return false; S.items.scrap -= k; c.hp = 100; c.open = [0, 0]; emit('fixed'); return true; };
  T.addFuel = l => { const f = Math.min(l, T.tank() - S.fuel); S.fuel += f; return f; };
  T.buy = (id, n = 1) => { const c = Math.ceil(PRICES[id] * n * T.dear()); if (S.money < c) return false; if (id === 'fuel') { if (S.fuel > T.tank() - 5) return false; T.addFuel(n); } else S.items[id] += n; S.money -= c; emit('trade'); return true; }; T.dear = () => 1 + T.region() * .07; T.sell = (id, n = 1) => { if (S.items[id] < n) return false; S.items[id] -= n; S.money += Math.floor(PRICES[id] * n * .5); emit('trade'); return true; };
  T.worth = () => ENGINES[S.engine].price * .6 | 0; T.setEngine = id => { const c = ENGINES[id].price - T.worth(); if (S.money < c || id === S.engine) return false; S.money -= c; S.engine = id; S.running = false; S.pans = false; S.thr = 0; S.auto = false; S.ehp = 100; S.cool = 100; S.fuel = Math.min(S.fuel, T.tank()); emit('engine'); return true; };
  T.addCart = type => { const c = CARTS[type]; if (S.money < c.price || S.carts.length >= 9) return false; S.money -= c.price; S.carts.push(cart(type)); emit('carts'); return true; }; T.drop = (from = S.carts.length - 1) => { const c = S.carts[from]; if (!c || from < 1) return null; const n = S.carts.length - from; S.carts.splice(from); if (!has('generator')) S.gen = false; if (!has('delivery')) S.jobs = S.jobs.filter(j => j.people); if (!has('passenger')) S.jobs = S.jobs.filter(j => !j.people); emit('carts', { dropped: c.type, n }); return c; };
  T.upgrade = id => { const u = UPGRADES.find(q => q.id === id); if (S.up[id] || S.money < u.cost) return false; S.money -= u.cost; S.up[id] = 1; emit('trade'); return true; };
  // work on offer in a safe station: carry crates or people to a later one
  T.offers = st => { const r = rng(S.seed + st.i * 977 + T.day() * 31), L = [], to = STATIONS.filter(t => t.i > st.i && (t.kind === 'safe')).slice(0, 2); const WHAT = ['Medicine', 'Seed potatoes', 'Machine parts', 'Letters', 'Lamp oil', 'Blankets', 'Water filters', 'Salt fish', 'Copper wire', 'Books']; for (const t of to) { const km = (t.s - st.s) / 1000, n = 1 + (r() * 2 | 0), fast = r() < .4; L.push({ id: `${st.i}-${t.i}-${T.day()}`, what: WHAT[r() * WHAT.length | 0], n, to: t.i, due: S.clock + km * (fast ? 2.6 : 5) + 10, pay: Math.round((40 + km * 17) * (.75 + n * .35) * (fast ? 1.5 : 1) / 5) * 5 }); } if (has('passenger') && to[0]) L.push({ id: `${st.i}-p-${T.day()}`, people: true, what: 'Passengers', n: 3 + (r() * 5 | 0), to: to[0].i, due: S.clock + 200, pay: Math.round((to[0].s - st.s) / 1000 * 26 / 5) * 5 }); return L.filter(o => !S.jobs.some(j => j.id === o.id) && !(S.met.jobs || []).includes(o.id)); };
  T.take = o => { const used = S.jobs.filter(j => !!j.people === !!o.people).reduce((a, j) => a + j.n, 0), room = S.carts.filter(c => c.type === (o.people ? 'passenger' : 'delivery')).length * (o.people ? 8 : 4) - used; if (o.n > room) return false; S.jobs.push(o); (S.met.jobs ||= []).push(o.id); emit('trade'); return true; };
  T.deliver = st => { let pay = 0, n = 0; S.jobs = S.jobs.filter(j => { if (j.to !== st.i) return true; const p = Math.round((j.late ? j.pay * .5 : j.pay) * M().pay); pay += p; n++; if (j.people) S.stats.people += j.n; return false; }); S.money += pay; return { pay, n }; };
  T.loot = (kind, key, rich = 1) => { const r = rnd, reg = T.region(), out = {}; const add = (k, n) => { n = Math.round(n); if (n > 0) out[k] = (out[k] || 0) + n; }; const K = { crate: { food: .5, scrap: .55, ammo: .3, water: .2 }, locker: { ammo: .55, med: .2, shells: .35, money: .4 }, shelf: { food: .75, water: .35, med: .12 }, tool: { scrap: 1, shells: .12 }, fuel: { fuel: 1 }, till: { money: 1 }, safe: { money: 1, shells: .5, med: .4 } }[kind]; for (const k in K) if (r() < K[k]) add(k, { food: 1 + r() * 1.6, scrap: 3 + r() * 5, ammo: 5 + r() * 9, shells: 2 + r() * 4, med: 1, water: 1, fuel: 70 + r() * 110, money: (kind === 'safe' ? 120 : 14) + r() * (kind === 'safe' ? 120 : 34) }[k] * rich * (k === 'med' ? 1 / rich : 1)); if (!Object.keys(out).length) add('scrap', 2); for (const k in out) { if (k === 'fuel') out.fuel = Math.round(T.addFuel(out.fuel)); else if (k === 'money') S.money += out[k]; else S.items[k] += out[k]; } S.looted[key] = 1; S.stats.loot++; emit('loot', { out }); return out; };
  T.sleep = () => { const h = T.hour(), n = h < 6 ? 6 - h : 30 - h; S.clock += n; S.hp = Math.min(100, S.hp + n * 7); S.hunger = Math.max(8, S.hunger - n * 2.2); if (S.gen) S.fuel = Math.max(0, S.fuel - n * 3); if (S.running && E().kind === 'diesel') S.fuel = Math.max(0, S.fuel - n * 5); T.night0 = undefined; for (const c of S.crew) if (c.bite) c.bite = Math.max(1, c.bite - n * HOUR); return n; };
  T.blocked = () => S.haz.find(h => h.type !== 'horde' && h.s > S.s - 4 && h.s < S.s + 45 && Math.abs(h.lane * LANE - T.uAt(h.s)) < 2.6) || null; T.clear = h => { const i = S.haz.indexOf(h); if (i >= 0) S.haz.splice(i, 1); emit('cleared', { h }); };
  T.rescue = () => { S.clock += 24; T.addFuel(170); S.battery = Math.max(S.battery, 90); emit('rescue'); };
  T.stuck = () => { const e = E(); if (!T.stopped()) return false; if (e.kind === 'diesel') return S.fuel < 12; if (e.kind === 'electric') return !(wireAt(S.s) && S.wires[wireAt(S.s).i] > 5) && S.fuel < 12 && S.battery < 8; return S.cool < 8 && S.items.water < 1; };
  T.pack = () => JSON.parse(JSON.stringify(S));
  return T;
}
