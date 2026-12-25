// node dev/dispatch.mjs: two complete drives, then failures, saves and reward checks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSim, newGame } from '../js/sim.js';
import { dispatchHUD, dispatchSummary } from '../js/dispatch.js';
import { STATIONS } from '../js/route.js';
import { rng } from '../js/config.js';

const fresh = () => ({ ...newGame('Test', 'turret', 11), haz: [], nextOn: 1e9 });
const sim = S => createSim(S, undefined, rng(13));
const stops = STATIONS.filter(s => s.kind === 'safe' || s.kind === 'end');
const parked = (T, st) => {
  Object.assign(T.S, { s: st.s + T.len() / 2, spd: 0, brake: 1 });
  T.step(.1);
};

// Real throttle, generator, points, supplies and brakes. Random encounters are covered by bot.mjs.
function journey(risk) {
  const S = fresh(), T = sim(S), D = T.dispatch, d = S.dispatch;
  T.driving = true;
  T.toggleGen(); T.startEngine();
  function driveTo(st) {
    const target = st.s + T.len() / 2;
    for (let n = 0; n < 12000; n++) {
      const dist = target - S.s;
      if (dist < 85 && T.stopped()) break;
      S.want = +(risk && S.s < STATIONS[1].s);
      S.sw.climate = T.region() === 3 || T.region() === 5;
      S.sw.radar = !(risk && d.leg === 3);
      S.gen = S.battery < 80 || (S.gen && S.battery < 200);
      if (S.hunger < 35) T.eat(true);
      if (d.leg === 5 && S.s > 45000) D.horn();
      if (S.spd > 12.8) S.thr = 0;
      if (S.spd < 11) S.thr = 1;
      S.brake = dist < 10 + S.spd ** 2 / 2.6 ? 1.5 : 0;
      if (S.brake) S.thr = 0;
      T.step(.1);
      assert.ok(!S.over && S.fuel > 0, `Drive failed near ${S.s}`);
    }
    assert.ok(T.stopped() && Math.abs(target - S.s) < 85, `Missed ${st.name} at ${S.s}`);
    T.step(.1);
  }
  for (let i = 0; i < 6; i++) {
    assert.equal(d.leg, i);
    if (risk) assert.ok(D.choose(true));
    const cash = S.money;
    if (i === 1) {
      driveTo(STATIONS[risk ? 5 : 4]);
      if (risk) {
        T.loot('crate', '5-0'); T.loot('tool', '5-1'); T.step(.1);
        assert.equal(d.amount, 2);
      }
    }
    if (i === 4 && risk) {
      assert.equal(D.aid(), false);
      driveTo(STATIONS[13]);
      const food = S.items.food;
      assert.ok(D.aid());
      assert.equal(S.items.food, food - 2);
      assert.equal(S.items.med, 0);
      assert.equal(D.aid(), false);
    }
    driveTo(stops[i + 1]);
    assert.equal(S.money - cash, risk ? 210 : 90, `Leg ${i + 1}: ${JSON.stringify(d)}`);
    assert.equal(d.done, i + 1);
    assert.equal(d.pending[i], 1);
    assert.ok(dispatchHUD(S, T).ready);
    if (i < 5) {
      S.visited.push(stops[i + 1].i);
      while (S.fuel < 790 && T.buy('fuel', 50));
      if (S.items.food < 4) T.buy('food', 2);
    }
  }
  assert.equal(dispatchHUD(S, T).progress, 1);
  assert.match(dispatchSummary(S), /Hearthstead · 6 orders filled/);
  assert.equal(D.choose(false), false);
  return T;
}

test('six standard orders, perk selection and reload', () => {
  const T = journey(false), D = T.dispatch;
  assert.equal(D.claim(0, 'union'), false);
  for (const [i, id] of ['injectors', 'rations', 'insulation', 'patch', 'buffers', 'motors'].entries()) {
    assert.ok(D.claim(i, id)); assert.equal(D.claim(i, 'kit'), false);
  }
  assert.equal(T.mod.fuel, .85);
  const saved = T.pack(), U = sim(saved);
  assert.deepEqual(T.mod, U.base());
  assert.equal(U.mod.hunger, .8); assert.equal(U.mod.pull, 1.1);
  saved.s = 24000; saved.sw.climate = false; saved.exp = 100; U.live(19);
  assert.equal(saved.exp, 93.5);
  saved.ehp = 50; U.repair(); assert.equal(saved.ehp, 68);
  saved.haz = [{ type: 'wreck', lane: 0, s: saved.s }];
  saved.spd = 10; U.move(0);
  assert.equal(saved.ehp, 68 - .85 * 31);
});

test('six risk orders, endless carries parts and unclaimed rewards, not progress', () => {
  const T = journey(true);
  for (const [i, id] of ['brakes', 'latches', 'dynamo', 'aerial', 'baffles'].entries()) assert.ok(T.dispatch.claim(i, id));
  const S = Object.assign(T.pack(), { loop: 1, endless: true, visited: [0], s: 472, looted: {} });
  const U = sim(S);
  assert.equal(S.dispatch.leg, 0); assert.equal(S.dispatch.done, 0);
  assert.equal(S.dispatch.perks.length, 5); assert.equal(S.dispatch.pending[5], 1);
  assert.ok(U.dispatch.claim(5, 'union'));
  assert.equal(U.mod.brake, 1.2); assert.equal(U.mod.door, .75); assert.equal(U.mod.genfuel, .75);
  assert.equal(U.mod.radar, 1.25); assert.equal(U.mod.noise, .8); assert.equal(U.mod.pay, 1.2);
  S.jobs = [{ to: 3, pay: 100 }]; assert.equal(U.deliver(STATIONS[3]).pay, 120);
  S.dispatch.pending[0] = 1;
  assert.equal(U.dispatch.claim(0, 'brakes'), false);
  const { ammo, food, scrap } = S.items;
  assert.ok(U.dispatch.claim(0, 'kit'));
  assert.deepEqual(S.items, { ...S.items, ammo: ammo + 12, food: food + 2, scrap: scrap + 6 });
  assert.equal(U.dispatch.claim(0, 'kit'), false);
});

test('no order credit for idling, walking or autopilot; switching resets and locks', () => {
  const S = fresh(), T = sim(S);
  T.driving = true; T.step(10);
  S.spd = 10; T.driving = false; T.step(.1);
  T.driving = true; S.auto = true; T.step(.1);
  assert.equal(S.dispatch.amount, 0);
  S.auto = false; T.step(.1); assert.ok(S.dispatch.amount > 0);
  assert.ok(T.dispatch.choose(true)); assert.equal(S.dispatch.amount, 0);
  S.s = 920; assert.equal(T.dispatch.choose(false), false);
  S.s = 3300; T.step(.1);
  assert.match(S.dispatch.missed, /Gull Point/);
  parked(T, STATIONS[3]);
  assert.equal(S.money, 120); assert.equal(S.dispatch.done, 0);
  assert.equal(S.dispatch.leg, 1);
});

test('a partial order survives packing; passing the destination banks nothing', () => {
  const S = fresh(), T = sim(S);
  T.dispatch.choose(true); T.driving = true;
  S.s = 3299; S.lane = 1; S.spd = 12; T.step(.1);
  const U = sim(T.pack());
  U.driving = true;
  assert.equal(U.S.dispatch.amount, 1);
  U.S.s = 6099; U.S.lane = 0; U.step(.1);
  assert.match(dispatchHUD(U.S, U).text, /Stop at Millrace/);
  U.S.s = 9600; U.step(.1);
  assert.equal(U.S.dispatch.leg, 1);
  assert.equal(U.S.money, 120);
  assert.equal(U.dispatch.claim(0, 'kit'), false);
});

test('old saves join at the right leg; fridge adds load only in heat and fails closed', () => {
  const S = Object.assign(fresh(), { s: 19645, visited: [0, 6] });
  const T = sim(S);
  assert.equal(S.dispatch.leg, 2);
  assert.ok(T.dispatch.choose(true)); assert.equal(T.dispatch.load(), 0);
  S.sw.climate = true; T.step(.1);
  const base = T.P.want;
  S.s = 23210; T.step(.1);
  assert.equal(T.P.want, base + 60);
  S.battery = 0; T.step(.1);
  assert.ok(T.P.short); assert.equal(T.dispatch.load(), 0);
  assert.match(S.dispatch.missed, /power/);
  parked(T, STATIONS[9]); assert.equal(S.dispatch.leg, 3); assert.equal(S.dispatch.done, 0);
});

test('no automatic lamp credit, free relief, off-bridge horn or speeding credit', () => {
  const S = Object.assign(fresh(), { s: 36940, visited: [0, 12] }), T = sim(S);
  const U = sim(T.pack());
  S.s = 38100; T.step(.1);
  assert.match(S.dispatch.missed, /Tunnel/);
  U.dispatch.choose(true); parked(U, STATIONS[13]);
  U.S.items.food = 1; assert.equal(U.dispatch.aid(), false);
  assert.equal(U.S.items.med, 1);
  parked(T, STATIONS[14]); T.dispatch.choose(true); T.dispatch.horn();
  assert.equal(S.dispatch.horn, false);
  T.driving = true; S.s = 44910; S.spd = 20; T.step(.1);
  assert.equal(S.dispatch.amount, 0);
  T.dispatch.horn(); assert.ok(S.dispatch.horn);
  S.s = 45710; T.step(.1); assert.ok(S.dispatch.missed);
  parked(T, STATIONS[15]); assert.equal(S.dispatch.done, 0);
});

test('sandbox, death and won states do not mutate orders', () => {
  for (const flag of ['admin', 'over', 'won']) {
    const S = Object.assign(fresh(), { [flag]: true }), T = sim(S);
    const before = T.pack().dispatch;
    assert.equal(T.dispatch.choose(true), false);
    parked(T, STATIONS[3]);
    assert.deepEqual(S.dispatch, before);
  }
});
