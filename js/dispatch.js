// Dispatch runs alongside freight and the story. No order can block the line.
import { clamp, LANE, REGIONS } from './config.js';
import { STATIONS, BRIDGES, TUNNELS } from './route.js';

const stops = STATIONS.filter(s => s.kind === 'safe' || s.kind === 'end');
const bridge = BRIDGES.at(-1), tunnels = TUNNELS.slice(-2), heat = REGIONS[3].s;
const pay = risk => risk ? 210 : 90;
const orders = [
  [
    ['Road test', 'Drive 1 km yourself. Take the seat and leave autopilot off.', 1000],
    ['Signal relay', 'Drive past Gull Point on the right track, then Saltmouth on the left. Cross both by hand at 30 km/h or more.', 2],
  ],
  [
    ['Mail stop', 'Stop at Harrow so the post can go out. Autopilot skips it.', 1],
    ['Lost manifest', 'Search two containers at Fernhollow. The station is overrun. Stop there to collect the manifest.', 2],
  ],
  [
    ['Heat shield', 'Run heating and cooling on live power for 2 km in the Red Waste. Use the power panel in the engine.', 2000],
    ['Cold chain', 'Keep 4 km cool in the Red Waste. The medicine fridge draws another 60 kW in the heat until then. One blackout spoils it.', 4000],
  ],
  [
    ['Quiet miles', 'Coast for 400 m in total. Drive by hand, throttle and brakes off. Build up speed first.', 400],
    ['Radio silence', 'Switch off radar and drive 3 km by hand. Watch for oncoming trains. You can switch it back on between stretches.', 3000],
  ],
  [
    ['Tunnel lamps', 'Drive by hand with powered headlights at the middle of both tunnels, before and after Coldwater.', 2],
    ['Snow relief', 'Stop at Coldwater. Send 2 food and 1 medkit to the stranded crew from this panel.', 1],
  ],
  [
    ['Answer Tam', 'Sound the horn on the last bridge. Tam is listening from home.', 1],
    ['Bridge patrol', 'Sound the horn on the last bridge and drive at 35 to 55 km/h by hand for 500 m of its 800 m span.', 500],
  ],
];

// Pick one per completed leg. A later lap can earn the other, never a duplicate.
const perks = [
  [['injectors', 'Fine injectors', 'Diesel engines use 15% less fuel.'], ['brakes', 'Air brakes', '20% stronger braking.']],
  [['rations', 'Field kitchen', 'Hunger builds 20% slower.'], ['latches', 'Crossbars', 'Doors take 25% less damage.']],
  [['insulation', 'Thermal lining', 'Heat and cold drain exposure 35% slower.'], ['dynamo', 'Lean generator', 'The generator uses 25% less fuel.']],
  [['patch', 'Repair jigs', 'Repair 18 engine points instead of 12 per patch.'], ['aerial', 'High aerial', '25% more powered radar range.']],
  [['buffers', 'Buffers', '15% less damage from collisions.'], ['baffles', 'Baffles', '20% less running noise.']],
  [['motors', 'New windings', '10% more pulling power.'], ['union', 'Guild card', '20% higher freight and passenger pay.']],
];
const factors = {
  injectors: ['fuel', .85], brakes: ['brake', 1.2], rations: ['hunger', .8], latches: ['door', .75],
  dynamo: ['genfuel', .75], aerial: ['radar', 1.25], baffles: ['noise', .8], motors: ['pull', 1.1], union: ['pay', 1.2],
};

const resetOrder = d => Object.assign(d, { risk: false, amount: 0, missed: '', horn: false });
const at = (S, T, station) => Math.abs(S.s - T.len() / 2 - station.s) < 85 && T.stopped();
const passed = (S, T, station) => S.s - T.len() / 2 >= station.s + 85;
const canChange = (S, d) => d.leg < orders.length && !complete(d) && S.s < stops[d.leg].s + 500;
const active = d => orders[d.leg][+d.risk];
const complete = d => d.amount >= active(d)[2] && (d.leg !== 5 || d.horn);
const available = S => !S.admin && !S.over && !S.won;

export function createDispatch(S, T, emit) {
  const old = S.dispatch;
  if (!old || old.loop !== S.loop) {
    // Old saves join at the next unvisited stop, without back-paying skipped legs.
    let leg = 0;
    while (leg < orders.length && (S.visited.includes(stops[leg + 1].i) || passed(S, T, stops[leg + 1]))) leg++;
    S.dispatch = resetOrder({ loop: S.loop, leg, done: 0, log: [], perks: old?.perks || [], pending: old?.pending || orders.map(() => 0) });
  }
  const d = S.dispatch;
  const notify = (text, bad = false) => emit('dispatch', { text, bad });
  const has = id => !S.admin && d.perks.includes(id);
  // Train rebuilds the modifier sheet every coach tick. Start each one from these bonuses.
  function modifiers(m, ids = d.perks) {
    if (!S.admin) for (const id of ids) {
      const f = factors[id];
      if (f) m[f[0]] *= f[1];
    }
    return m;
  }
  function choose(risk) {
    if (!available(S) || typeof risk !== 'boolean' || d.risk === risk || !canChange(S, d)) return false;
    resetOrder(d).risk = risk;
    return true;
  }
  function claim(leg, id) {
    if (!available(S) || !d.pending[leg] || !Number.isInteger(leg)) return false;
    if (id === 'kit') {
      S.items.food += 2; S.items.scrap += 6; S.items.ammo += 12;
    } else {
      if (has(id) || !perks[leg].some(p => p[0] === id)) return false;
      d.perks.push(id);
      // Apply immediately in the rules-only game too. Keep existing coach effects.
      modifiers(T.mod, [id]);
    }
    d.pending[leg]--;
    return true;
  }
  function aid() {
    if (!available(S) || d.leg !== 4 || !d.risk || d.missed || complete(d) || !at(S, T, STATIONS[13]) || S.items.food < 2 || !S.items.med) return false;
    S.items.food -= 2; S.items.med--; d.amount = 1;
    return true;
  }
  function horn() {
    if (!available(S) || d.leg !== 5 || d.horn || d.missed || S.s < bridge.a || S.s > bridge.b) return;
    d.horn = true;
    if (!d.risk) d.amount = 1;
    notify('Tam heard you. A flag is waving.');
  }
  function load() {
    return available(S) && d.leg === 2 && d.risk && !d.missed && !complete(d) && S.s >= heat ? 60 : 0;
  }
  function finish(stopped) {
    const to = stops[d.leg + 1], ok = stopped && !d.missed && complete(d);
    d.log[d.leg] = { risk: d.risk, ok };
    if (ok) {
      const n = pay(d.risk);
      S.money += n; d.done++; d.pending[d.leg]++;
      notify(`${to.name}: +${n} coins. Choose a dispatch reward.`);
    } else if (!d.missed) notify(`Order missed at ${to.name}. No penalty.`);
    d.leg++;
    resetOrder(d);
  }
  function step(s0, manual) {
    if (!available(S) || d.leg >= orders.length) return;
    // Only distance physically travelled on this tick counts. Never count time parked.
    const ds = Math.max(0, S.s - s0), speed = S.spd * 3.6;
    const to = stops[d.leg + 1];
    if (!d.missed && !complete(d)) {
      const [name, , goal] = active(d);
      switch (d.leg) {
        case 0: {
          if (!d.risk) { if (manual) d.amount += ds; break; }
          const st = STATIONS[1 + d.amount];
          if (S.s >= st.s) {
            const right = T.uAt(st.s) > LANE / 2;
            if (manual && right === (d.amount === 0) && speed >= 30) d.amount++;
            else d.missed = `Relay missed at ${st.name}`;
          }
          break;
        }
        case 1: {
          const st = STATIONS[d.risk ? 5 : 4];
          if (at(S, T, st)) d.amount = d.risk ? Object.keys(S.looted).filter(k => k.startsWith(`${st.i}-`)).length : 1;
          if (passed(S, T, st)) d.missed = `Passed ${st.name}`;
          break;
        }
        case 2:
          if (S.s >= heat) {
            if (T.P.short && d.risk) d.missed = 'Fridge lost power';
            else if (S.sw.climate && !T.P.short) d.amount += S.s - Math.max(heat, s0);
          }
          break;
        case 3:
          if (manual && (d.risk ? !S.sw.radar : !S.thr && !S.brake)) d.amount += ds;
          break;
        case 4: {
          if (d.risk) { if (passed(S, T, STATIONS[13])) d.missed = 'Passed Coldwater'; break; }
          const t = tunnels[d.amount];
          if (S.s >= (t.a + t.b) / 2) {
            if (manual && S.sw.lights && !T.P.short) d.amount++;
            else d.missed = 'Tunnel signal missed';
          }
          break;
        }
        case 5:
          if (d.risk && manual && speed >= 35 && speed <= 55) d.amount += Math.max(0, Math.min(S.s, bridge.b) - Math.max(s0, bridge.a));
          if (S.s > bridge.b && !complete(d)) d.missed = 'Bridge signal missed';
          break;
      }
      d.amount = Math.min(goal, d.amount);
      if (d.missed) notify(`${d.missed}. No penalty.`, true);
      else if (complete(d)) notify(`${name}: stop at ${to.name} to collect.`);
    }
    if (at(S, T, to)) finish(true);
    else if (passed(S, T, to)) finish(false);
  }
  return { step, choose, claim, horn, aid, load, has, modifiers };
}

const legTitle = i => `Leg ${i + 1}/${orders.length} · ${stops[i + 1].name}`;
const count = n => `${n} order${n === 1 ? '' : 's'} filled`;
export function dispatchSummary(S) {
  if (!S) return `${legTitle(0)} · Drive 1 km by hand`;
  if (S.admin) return 'Sandbox';
  const d = S.dispatch;
  if (!d) return 'Dispatch available on board';
  const where = d.leg < orders.length ? legTitle(d.leg) : 'Hearthstead';
  return `${where} · ${count(d.done)}`;
}

const metres = n => n > 999 ? `${(n / 1000).toFixed(1)} km` : `${Math.ceil(Math.max(0, n))} m`;
function hint(S, T, d) {
  const left = metres(active(d)[2] - d.amount);
  const stop = st => `Stop at ${st.name}`;
  if (d.missed) return `Next: ${stops[d.leg + 1].name}`;
  if (complete(d)) return `${stop(stops[d.leg + 1])} · +${pay(d.risk)}`;
  switch (d.leg) {
    case 0:
      if (!d.risk) return `Drive ${left} by hand`;
      return `${d.amount ? 'Saltmouth left' : 'Gull Point right'} · 30+ km/h`;
    case 1: {
      const st = STATIONS[d.risk ? 5 : 4];
      return d.risk && at(S, T, st) ? `Search containers · ${d.amount}/2` : stop(st);
    }
    case 2: return S.s < heat ? `Climate on in ${metres(heat - S.s)}` : `${T.P.short ? 'Restore power' : 'Climate on'} · ${left}`;
    case 3: return `${d.risk ? 'Radar off' : 'Coast'} by hand · ${left}`;
    case 4: {
      if (d.risk) return at(S, T, STATIONS[13]) ? 'Send aid in Dispatch' : stop(STATIONS[13]);
      const t = tunnels[d.amount];
      return `Drive with lights · ${metres((t.a + t.b) / 2 - S.s)}`;
    }
    case 5:
      if (S.s < bridge.a) return `${d.risk ? 'Horn + 35–55' : 'Horn on bridge'} · ${metres(bridge.a - S.s)}`;
      return d.risk ? `${d.horn ? '' : 'Horn + '}35–55 km/h · ${left}` : 'Sound horn now';
  }
}
export function dispatchHUD(S, T) {
  const d = S.dispatch, i = d.leg, ready = d.pending.some(Boolean);
  if (i >= orders.length) return { title: 'Hearthstead', text: 'Meet your family', progress: 1, ready };
  const start = stops[i].s, end = stops[i + 1].s;
  return {
    title: `${i + 1}/${orders.length} · ${d.missed ? 'Order missed' : active(d)[0]}`,
    text: hint(S, T, d), progress: clamp((S.s - start) / (end - start)), ready,
  };
}

// Use the game's modal, controls and text-only DOM helpers. Opening a panel pauses time.
export function dispatchPanel(S, T, close, ui, save) {
  const { el, item, btn, dis, open } = ui, d = S.dispatch, i = d.leg;
  const h = text => el('h3', '', text), note = text => el('p', 'dim', text);
  const card = (...body) => el('div', 'card', ...body);
  if (S.admin) return open('Dispatch', close, null, card(h('Sandbox'), note('Orders and rewards are off in the sandbox.')));
  const change = f => () => {
    if (f() && stops.some(st => at(S, T, st))) save?.();
    dispatchPanel(S, T, close, ui, save);
  };
  const a = card(), b = card();
  if (i < orders.length) {
    const to = stops[i + 1], choose = canChange(S, d), [name, , goal] = active(d);
    const meter = el('div', 'meter', el('u'));
    meter.firstChild.style.transform = `scaleX(${clamp(d.amount / goal)})`;
    a.append(h(legTitle(i)), el('strong', '', d.missed || hint(S, T, d)), meter);
    if (i === 4 && d.risk && !complete(d) && at(S, T, STATIONS[13])) {
      a.append(item('Coldwater relief', `On hand: ${S.items.food} food, ${S.items.med} medkits`,
        dis(btn('Send aid', change(T.dispatch.aid), 'on'), S.items.food < 2 || !S.items.med)));
    }
    if (choose) a.append(note('Pick one before the 500 m mark. Switching resets progress.'));
    for (const risk of [false, true]) {
      const [title, detail] = orders[i][+risk];
      if (!choose && title !== name) continue;
      const selected = d.risk === risk;
      const action = selected ? el('span', 'own', 'Active') : btn('Switch', change(() => T.dispatch.choose(risk)));
      a.append(item(`${title} · ${pay(risk)} coins`, detail, choose ? action : null));
    }
    a.append(note(`Finish the order and stop at ${to.name} for coins and a reward. Orders are optional. Missing one costs nothing.`));
  } else a.append(h('Hearthstead'), el('p', '', 'Go to the station and find your family.'));

  const reward = d.pending.findIndex(n => n > 0);
  if (reward >= 0) {
    const pick = id => change(() => T.dispatch.claim(reward, id));
    a.append(h(`${stops[reward + 1].name} reward`), note('Choose one. Fitted parts stay with you on harder runs.'));
    for (const [id, name, detail] of perks[reward]) {
      if (!d.perks.includes(id)) a.append(item(name, detail, btn('Fit', pick(id), 'on')));
    }
    a.append(item('Supply box', '2 food, 6 scrap and 12 bullets now.', btn('Take', pick('kit'))));
  }
  b.append(h(`Line book · ${count(d.done)}`));
  orders.forEach((pair, j) => {
    const log = d.log[j], st = stops[j + 1];
    const status = j > i ? `${(st.s / 1000).toFixed(1)} km` : j === i ? 'Now' : log?.ok ? `+${pay(log.risk)}` : 'Passed';
    const names = log ? pair[+log.risk][0] : pair.map(o => o[0]).join(' or ');
    b.append(item(st.name, names, el('span', 'own', status)));
  });
  if (d.perks.length) {
    b.append(h('Fitted parts'));
    for (const [id, title, detail] of perks.flat()) if (d.perks.includes(id)) b.append(item(title, detail));
  }
  open('Dispatch', close, S.money, el('div', 'cols', a, b));
}
