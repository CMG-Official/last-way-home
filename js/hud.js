// The driver's instruments, on foot and in the cab.
import { REGIONS, WEAPONS, LANE, TOTAL, clamp } from './config.js';
import { STATIONS, nextPoints, POINTS, PLEN, WIRES, TUNNELS } from './route.js';

const $ = s => document.querySelector(s);
function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...children);
  return e;
}
const n0 = v => Math.round(v).toLocaleString('en-IN');
const distance = v => v > 950 ? (v / 1000).toFixed(1) + ' km' : Math.max(0, v / 10 | 0) * 10 + ' m';
const lane = S => S.trans.at(-1)?.to ?? S.lane;
const ivory = '#f6f1e2', mint = '#77e5be', orange = '#ff692e', red = '#ff674e', amber = '#ffc570';

const paths = {
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  moon: 'M20.5 14A9 9 0 0 1 10 3a9.1 9.1 0 1 0 10.5 11Z',
  pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  dispatch: 'm2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2ZM8 3v15m8-12v15',
  bag: 'M4 20V9a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v11c0 1-1 1-2 1H6c-1 0-2 0-2-1ZM9 4V2h6v2M8 21v-8h8v8M9 9h6',
  objective: 'm12 2 10 10-10 10L2 12ZM9 12h6m-3-3v6',
  signal: 'M2 12h2m3-4v8m3-13v18m4-15v12m3-9v6m3-4v2',
  radar: 'M21 10a9 9 0 1 1-7-7m3 9a5 5 0 1 1-5-5m0 5 9-9',
  hp: 'M12 21 3.5 12.5C-2 6 6 0 12 6.5 18 0 26 6 20.5 12.5Z',
  food: 'M4 3v6c0 3 7 3 7 0V3M7.5 3v18M19 21V3c-3 2-4 6-4 11h4',
  exp: 'M9 14V5a3 3 0 0 1 6 0v9a4.5 4.5 0 1 1-6 0ZM12 9v9m6-13h2m-2 4h2',
  bat: 'M2 6h17v12H2zM22 10v4M6 9v6m4-6v6m4-6v6',
  fuel: 'M3 21h12M5 21V3h8v18M5 10h8m0 3h2c4 0 0 6 4 6 1 0 1.5-1 1.5-2V8L17 4m1.5 3v3h2',
  eng: 'M5 8h3l2-2h5v2h3v4l4-2v9l-4-2v2H9l-3-3H5ZM2 10v6m0-3h3m4-10h7m-4 0v3',
  track: 'M5 21V3m5 18V3m4 18V3m5 18V3M3 7h18M3 17h18',
  alert: 'M12 2 1 21h22ZM12 9v5m0 3v.5',
  bolt: 'M14 2 4 14h7l-1 8 10-12h-7Z',
  horn: 'M3 10h5l8-6v16l-8-6H3ZM20 8q3 4 0 8',
  auto: 'M4 17a9 9 0 1 1 16 0M12 14l5-6m-5-3v2M5 12h2m10 0h2M8 20h8',
  exit: 'M12 4H4v16h8m-2-8h12m-5-5 5 5-5 5',
  start: 'M6 5a9 9 0 1 0 12 0M12 2v10',
  bar: 'M3 20 16 4q3-3 6 0l-2 3-1-1-1 .5L5 21l-3 1Z',
  pistol: 'M2 6h20v4H12l-2 4H8l-1 5H2l2-9H2ZM4 10h8M6 6v2m-2-2v2',
  shotgun: 'M2 17v-5l6-2h7V8h7v3h-3v1h-8l-1 2H7Z',
  gun: 'M2 13V8h11v2h9m-7 2h6m-11 1H2m5 0-3 7m4-7 4 7',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('hud-icon');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}

// Use CSS pixels so lane symbols stay legible at any field of view and pixel ratio.
function lineDisplay(canvas) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0;
  new ResizeObserver(([entry]) => {
    W = Math.round(entry.contentRect.width);
    H = Math.round(entry.contentRect.height);
  }).observe(canvas);
  function stroke(x, y, u, v, color, size = 1) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(u, v);
    g.strokeStyle = color; g.lineWidth = size; g.stroke();
  }
  function dot(x, y, radius, color) {
    g.beginPath(); g.arc(x, y, radius, 0, 7); g.fillStyle = color; g.fill();
  }
  function arrow(x, y, dir, color) {
    g.fillStyle = color; g.beginPath(); g.moveTo(x, y);
    g.lineTo(x - dir * 8, y - 5); g.lineTo(x - dir * 21, y - 5);
    g.lineTo(x - dir * 21, y + 5); g.lineTo(x - dir * 8, y + 5);
    g.closePath(); g.fill();
    g.fillStyle = '#132225'; g.fillRect(x - dir * 10, y - 3, -dir * 3, 6);
  }
  return (S, T, time) => {
    if (!W || !H) return;
    const d = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) {
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const R = T.range(), A = S.s - 60, E = S.s + R;
    const X = s => 39 + (s - S.s) / R * (W - 47);
    const y = [H - 9, H < 43 ? 9 : 15], switchWidth = Math.max(6, X(S.s + PLEN) - 39);
    const last = lane(S), pt = nextPoints(S.s);
    g.font = 'bold 10px monospace'; g.textBaseline = 'middle';
    for (const k of [0, 1]) {
      g.fillStyle = last === k ? ivory : '#a2b3af'; g.fillText(k ? 'R' : 'L', 2, y[k]);
    }
    g.save(); g.beginPath(); g.rect(14, 0, W - 14, H); g.clip();
    const step = R < 500 ? 50 : R < 3000 ? 250 : 500;
    for (let s = Math.ceil(S.s / step) * step; s < E; s += step) {
      const x = Math.round(X(s)) + .5;
      stroke(x, y[1] - 5, x, y[0] + 5, '#cedfd52a');
      stroke(x, y[1] - 6, x, y[1] - 3, '#cedfd57a');
    }
    for (const w of WIRES) if (w.b > A && w.a < E) {
      stroke(X(w.a), y[1] - 8, X(w.b), y[1] - 8, S.wires[w.i] > 0 ? '#70cef0' : '#62747a', 2);
    }
    for (const t of TUNNELS) if (t.b > A && t.a < E) {
      g.fillStyle = '#f0ecd22e'; g.fillRect(X(t.a), y[1] - 5, X(t.b) - X(t.a), y[0] - y[1] + 10);
    }
    for (const k of [0, 1]) stroke(14, y[k], W, y[k], '#a3b2af', 1.5);
    for (const p of POINTS) if (p + PLEN > A && p < E) {
      for (const k of [0, 1]) stroke(X(p), y[k], X(p) + switchWidth, y[1 - k], '#94a5a2', 1.5);
    }
    const turn = S.want !== last && pt < E;
    stroke(39, y[last], turn ? X(pt) : W, y[last], mint, 2);
    if (turn) {
      stroke(X(pt), y[last], X(pt) + switchWidth, y[S.want], orange, 3);
      stroke(X(pt) + switchWidth, y[S.want], W, y[S.want], mint, 2);
    }
    for (const t of STATIONS) if (t.s > A && t.s < E) {
      const x = X(t.s);
      // An unmodified receiver occasionally misreads the state of a deserted station.
      const kind = S.up.radar || t.kind === 'safe' || t.kind === 'end' || (t.i * 7 + S.seed) % 4 ? t.kind : t.kind === 'empty' ? 'overrun' : 'empty';
      const color = kind === 'overrun' ? red : kind === 'empty' ? ivory : mint;
      stroke(x - 10, y[0] + 6, x + 10, y[0] + 6, color, 3);
      if (T.P.radar && H > 42) {
        g.fillStyle = '#0e1b1d'; g.fillRect(x - 4, y[1] - 4, 8, 8);
        dot(x, y[1], 3, color);
        g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'top';
        g.fillText(t.name, clamp(x, 46, W - 34), 0);
      }
    }
    for (const h of S.haz) if (h.s > A && h.s < E) {
      const x = X(h.s), Y = y[h.lane];
      if (h.type === 'horde') {
        dot(x, Y, 5, '#38201b');
        for (let i = 0; i < 4; i++) dot(x - 4 + i * 3, Y - 2 + (i & 1) * 4, 2.4, red);
      } else {
        g.fillStyle = amber; g.beginPath(); g.moveTo(x, Y - 8);
        g.lineTo(x + 8, Y + 6); g.lineTo(x - 8, Y + 6); g.fill();
        g.fillStyle = '#2a2016'; g.fillRect(x - 1, Y - 3, 2, 4); g.fillRect(x - 1, Y + 2.5, 2, 2);
      }
    }
    const o = S.on;
    if (o && !o.hit && o.s < E) arrow(X(o.s), y[o.lane], -1, Math.sin(time * 7) > 0 ? red : '#ffb29c');
    arrow(39, y[0] + (y[1] - y[0]) * T.uAt(S.s) / LANE, 1, orange);
    g.restore();
  };
}

// These are textures on the two physical cab screens, not the overlay.
function dash({ S, T, time, dash: D, radar: Q }) {
  const g = D.g, W = D.c.width, H = D.c.height, P = T.P;
  g.setTransform(W / 368, 0, 0, H / 184, 0, 0);
  g.fillStyle = '#0c1719'; g.fillRect(0, 0, 368, 184);
  g.fillStyle = ivory; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = 'bold 81px sans-serif'; g.fillText(S.spd * 3.6 | 0, 10, 94, 124);
  g.font = 'bold 19px sans-serif'; g.fillStyle = orange; g.fillText('KM/H', 17, 120);
  const row = (y, name, value, k, bad) => {
    g.fillStyle = bad ? red : mint; g.fillText(name, 146, y);
    g.textAlign = 'right'; g.fillText(value, 356, y); g.textAlign = 'left';
    g.fillStyle = '#23393a'; g.fillRect(146, y + 7, 210, 6);
    g.fillStyle = bad ? red : mint; g.fillRect(146, y + 7, 210 * clamp(k), 6);
  };
  row(30, 'Motors', `${(P.trac / 1000).toFixed(2)} MW`, P.trac / T.E().kw);
  row(72, 'Battery', `${S.battery / P.cap * 100 | 0}%`, S.battery / P.cap, S.battery < P.cap * .2);
  row(114, 'Diesel', `${n0(S.fuel)} L`, S.fuel / T.tank(), S.fuel < 120);
  row(156, 'Engine', `${S.ehp | 0}%`, S.ehp / 100, S.ehp < 40);
  D.t.needsUpdate = true;
  const q = Q.g, w = Q.c.width;
  q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = '#071914'; q.fillRect(0, 0, w, w);
  if (P.radar) {
    q.strokeStyle = '#1f5a44'; q.lineWidth = 2;
    for (const r of [.3, .6, .9]) { q.beginPath(); q.arc(w / 2, w - 20, w * r, 3.4, 6.03); q.stroke(); }
    const R = T.range(), Y = s => w - 24 - (s - S.s) / R * (w - 50);
    q.strokeStyle = mint;
    for (const x of [-14, 14]) { q.beginPath(); q.moveTo(w / 2 + x, w); q.lineTo(w / 2 + x, 0); q.stroke(); }
    for (const h of S.haz) if (h.s > S.s && h.s < S.s + R) {
      q.fillStyle = h.type === 'horde' ? red : amber;
      q.beginPath(); q.arc(w / 2 + (h.lane ? 14 : -14), Y(h.s), 7, 0, 7); q.fill();
    }
    if (S.on && !S.on.hit && S.on.s < S.s + R) {
      q.fillStyle = red; q.fillRect(w / 2 + (S.on.lane ? 8 : -20), Y(S.on.s) - 26, 12, 30);
    }
    q.font = 'bold 18px sans-serif';
    for (const t of STATIONS) if (t.s > S.s && t.s < S.s + R) {
      q.fillStyle = ivory; q.fillRect(w / 2 - 46, Y(t.s) - 4, 20, 8); q.textAlign = 'right';
      q.fillText(t.name, w / 2 - 50, Y(t.s) + 7, w / 2 - 54);
    }
    q.strokeStyle = '#58e0a099';
    const a = -1.57 + Math.sin(time * 1.4) * 1.2;
    q.beginPath(); q.moveTo(w / 2, w - 20); q.lineTo(w / 2 + Math.cos(a) * w, w - 20 + Math.sin(a) * w); q.stroke();
  }
  Q.t.needsUpdate = true;
}

function bar(box, id, name) {
  const u = el('u'), b = el('b'), label = el('span', '', name);
  const d = el('div', 'hud-meter', icon(id), label, b, el('i', '', u));
  box.append(d);
  let prev;
  return (v, text, low, title = name, charging = false) => {
    if (d.hidden !== (v == null)) d.hidden = v == null;
    if (v == null) return;
    const key = text + title + low + charging + (v * 100 | 0);
    if (prev === key) return;
    prev = key; b.textContent = text; label.textContent = title;
    d.title = `${title}: ${text}`;
    u.style.transform = `scaleX(${clamp(v).toFixed(3)})`;
    d.classList.toggle('low', low); d.classList.toggle('charging', charging);
  };
}

function touchControls(H) {
  const stick = $('#stick'), t = $('#thr'), level = $('#thr u'), value = $('#thr b');
  for (const b of document.querySelectorAll('#hud [data-pad]')) {
    const set = down => ev => {
      ev.preventDefault(); b.classList.toggle('dn', down); H.pad?.(b.dataset.pad, down);
    };
    b.addEventListener('pointerdown', set(true));
    for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, set(false));
  }
  for (const b of document.querySelectorAll('#hud [data-tap]')) b.onclick = () => H.tap?.(b.dataset.tap);
  const move = ev => {
    const r = t.getBoundingClientRect();
    H.throttle?.(clamp(1 - (ev.clientY - r.top - 14) / (r.height - 28)));
  };
  t.addEventListener('pointerdown', ev => { ev.preventDefault(); t.setPointerCapture(ev.pointerId); move(ev); });
  t.addEventListener('pointermove', ev => { if (t.hasPointerCapture(ev.pointerId)) move(ev); });
  t.setAttribute('aria-orientation', 'vertical');
  t.append(el('span', '', 'Throttle'));
  let throttle;
  return ({ U, S, can }) => {
    const k = U.stick;
    stick.classList.toggle('on', !!k);
    if (k) {
      stick.style.transform = `translate(${k.x0}px,${k.y0}px)`;
      const d = Math.hypot(k.x - k.x0, k.y - k.y0) || 1, m = Math.min(d, 52) / d;
      stick.firstChild.style.transform = `translate(${(k.x - k.x0) * m}px,${(k.y - k.y0) * m}px)`;
    }
    if (U.seat === 'drive' && throttle !== S.thr) {
      throttle = S.thr;
      t.setAttribute('aria-valuenow', throttle * 100 | 0);
      value.textContent = throttle ? `${throttle * 100 | 0}%` : 'Off';
      level.style.transform = `scaleY(${throttle.toFixed(3)})`;
    }
    $('#ui').classList.toggle('melee', S.gun === 'bar');
    $('#ui').classList.toggle('can', !!can);
  };
}

function drivingControls(H, coarse) {
  const drv = $('#drive'), guide = el('div', 'hud-guide'), thr = el('u'), brake = el('u');
  const throttle = el('div', 'thr', el('span', '', el('kbd', '', 'W'), el('kbd', '', 'S'), 'Throttle'),
    el('i', '', thr, brake), el('span', '', el('kbd', '', 'Space'), 'Brake'));
  const slider = $('#thr');
  drv.append(throttle); $('#hud').append(guide);
  const button = (key, name, glyph, action = 'Key' + key) => {
    const text = el('span', '', name), node = el('button', '', coarse ? icon(glyph) : el('kbd', '', key), text);
    node.tabIndex = -1;
    node.onclick = () => H.key?.(typeof action === 'function' ? action() : action);
    drv.append(node);
    return { node, text };
  };
  let want;
  const engine = button('R', 'Start engine', 'start'), gen = button('G', 'Generator', 'bolt');
  const pan = button('T', 'Pantograph', 'bolt'), track = button('A D', 'Track', 'track', () => want ? 'KeyA' : 'KeyD');
  const auto = button('X', 'Autopilot', 'auto');
  button('H', 'Horn', 'horn'); button('E', 'Stand up', 'exit');
  const update = (b, on, text) => {
    if (text && b.text.textContent !== text) b.text.textContent = text;
    b.node.classList.toggle('on', !!on);
    if (b.node.ariaPressed !== String(!!on)) b.node.ariaPressed = String(!!on);
  };
  let prev, step, prevThr, prevBrake;
  return (S, T, e) => {
    const pt = nextPoints(S.s), cur = lane(S), dist = distance(pt - S.s);
    const key = [S.running, S.pans, S.auto, S.want, cur, dist, S.engine, S.gen].join();
    if (prev !== key) {
      prev = key; want = S.want;
      pan.node.hidden = !e.pans; drv.classList.toggle('electric', !!e.pans);
      update(engine, S.running, S.running ? 'Shut down' : 'Start engine');
      update(gen, S.gen, S.gen ? 'Generator on' : 'Generator off');
      update(pan, S.pans, S.pans ? 'Pan up' : 'Pan down');
      pan.node.title = S.pans ? 'Lower pantograph' : 'Raise pantograph';
      const side = want ? 'Right' : 'Left';
      update(track, want !== cur, want === cur ? `${side} track` : pt > 1e8 ? 'No switch' : `${side} in ${dist}`);
      update(auto, S.auto);
    }
    if (prevThr !== S.thr) { prevThr = S.thr; thr.style.transform = `scaleX(${S.thr})`; }
    if (prevBrake !== S.brake) { prevBrake = S.brake; brake.style.transform = `scaleX(${clamp(S.brake)})`; }

    // Only coach the departure from Port Amber. The same controls remain usable later.
    const first = !S.admin && !S.loop && S.stats.km < .15 && !S.auto && !S.over;
    const next = !first ? '' : !S.running ? e.kind === 'diesel' && !S.gen ? 'G' : 'R'
      : e.pans && !S.pans ? 'T' : S.thr <= 0 && S.spd < .5 ? 'W' : '';
    if (step === next) return;
    step = next;
    guide.hidden = !step;
    gen.node.classList.toggle('cue', step === 'G');
    engine.node.classList.toggle('cue', step === 'R');
    pan.node.classList.toggle('cue', step === 'T');
    (coarse ? slider : throttle).classList.toggle('cue', step === 'W');
    if (!step) return;
    guide.replaceChildren();
    if (!coarse) guide.append(el('kbd', '', step));
    if (step === 'W') {
      guide.append(coarse ? 'Slide throttle up' : 'Hold to accelerate', el('small', '', 'or'));
      if (!coarse) guide.append(el('kbd', '', 'X'));
      guide.append('Autopilot');
    } else guide.append({ G: 'Start the generator', R: 'Start the engine', T: 'Raise the pantograph' }[step]);
  };
}

export function createHUD({ coarse, H }) {
  const ui = $('#ui'), root = $('#hud'), radio = $('#radio'), ret = $('#ret'), line = $('#line');
  const prompt = $('#prompt'), toast = $('#toast'), circle = $('#ret circle');
  const clock = $('#clock'), where = $('#where'), next = $('#next'), kmh = $('#kmh'), state = $('#state');
  const body = $('#body'), power = $('#power'), gun = $('#gun'), gunName = $('#gun span'), ammo = $('#gun b');
  const cache = new Map();
  function set(node, value) {
    if (cache.get(node) === value) return;
    cache.set(node, value); node.textContent = value;
  }
  const sun = icon('sun'), moon = icon('moon');
  $('#tl').replaceChildren(sun, moon, clock, icon('pin'), where);
  const dispatch = el('button', '', icon('dispatch'), 'Dispatch');
  dispatch.id = 'dispatch';
  if (!coarse) dispatch.append(el('kbd', '', 'M'));
  dispatch.onclick = () => H.dispatch?.();
  const title = el('strong'), hint = el('span'), progress = el('u');
  const goal = el('div', 'hud-goal', el('div', 'hud-leg', icon('pin'), title), hint, el('i', '', progress));
  goal.setAttribute('aria-live', 'polite');
  const obj = el('div', 'hud-objective', goal, dispatch);
  const range = el('span'), radarLabel = el('span', '', 'Line'), radarHead = el('div', 'hud-radar-head', icon('track'), radarLabel, next, range);
  const radar = el('div', 'hud-radar', radarHead, line);
  const speed = el('u'), tr = $('#tr'), bag = $('#bagb'), admin = $('#admb');
  tr.append(el('i', '', speed));
  bag.prepend(icon('bag'));
  if (!coarse) { bag.append(el('kbd', '', 'Tab')); admin.append(el('kbd', '', 'O')); }
  const tools = el('div', 'hud-tools', admin, bag, $('#pz'));
  const meters = el('div', 'hud-meters', body, power);
  root.append(obj, radar, tools, meters);
  const hp = bar(body, 'hp', 'Health'), food = bar(body, 'food', 'Food'), temp = bar(body, 'exp', 'Warmth');
  const battery = bar(power, 'bat', 'Battery'), fuel = bar(power, 'fuel', 'Diesel'), engine = bar(power, 'eng', 'Engine');
  const weapon = icon('bar');
  gun.prepend(weapon);
  const drawLine = lineDisplay(line), drive = drivingControls(H, coarse);
  const touch = touchControls(H);
  let promptKey = '', radioT = 0, lt = 0, prevWeapon, prevLeg, prevSpeed, prevDark;
  function instruments({ S, T, U, time, dash: dashboard, radar: receiver }) {
    const P = T.P, e = T.E(), h = T.hour(), region = REGIONS[T.region()];
    set(clock, `Day ${T.day()}  ${String(h | 0).padStart(2, '0')}:${(h % 1) * 6 | 0}0`);
    set(where, region.name);
    if (prevDark !== T.dark()) {
      prevDark = T.dark(); sun.toggleAttribute('hidden', prevDark); moon.toggleAttribute('hidden', !prevDark);
    }
    const st = STATIONS.find(t => t.s > S.s - T.len());
    const dist = st ? st.s + T.len() / 2 - S.s : 0;
    set(next, !st ? '' : dist < 95 ? st.name : `${st.name} · ${distance(dist)}`);
    set(range, distance(T.range()));
    set(radarLabel, P.radar ? 'Line' : 'Line dark');
    radar.classList.toggle('off', !P.radar);
    drawLine(S, T, time);
    if (dashboard) dash({ S, T, time, dash: dashboard, radar: receiver });
    const v = S.spd * 3.6 + .3 | 0;
    set(kmh, v);
    if (prevSpeed !== v) {
      prevSpeed = v; speed.style.transform = `scaleX(${clamp(v / 160)})`;
    }
    set(state, P.short ? 'Blackout' : S.auto ? 'Autopilot on' : !S.running ? 'Engine off'
      : e.pans && !S.pans ? 'Pantograph down' : e.pans && !P.live ? 'No live wire'
      : S.brake > 0 && S.spd > .1 ? 'Braking' : S.thr > 0 ? `Throttle ${S.thr * 100 | 0}%`
      : S.spd > .5 ? 'Coasting' : 'Engine idling');
    tr.classList.toggle('live', S.running && !P.short);
    tr.classList.toggle('warn', !!(P.short || S.running && e.pans && (!S.pans || !P.live)));
    hp(S.hp / 100, `${Math.ceil(S.hp)}`, S.hp < 35);
    food(S.hunger / 100, `${Math.ceil(S.hunger)}`, S.hunger < 22);
    temp(region.temp || S.exp < 99 ? S.exp / 100 : null, `${Math.ceil(S.exp)}`, S.exp < 40, region.temp > 0 ? 'Cool' : 'Warmth');
    battery(S.battery / P.cap, `${S.battery / P.cap * 100 | 0}%`, S.battery < P.cap * .2, 'Battery', P.make >= P.need - 1);
    fuel(S.fuel / T.tank(), `${n0(S.fuel)} L`, S.fuel < 110 && e.kind === 'diesel');
    const cooling = e.kind === 'nuclear' && S.cool < 60, health = cooling ? S.cool : S.ehp;
    engine(health / 100, `${health | 0}%`, S.ehp < 40 || cooling && S.cool < 30, cooling ? 'Coolant' : 'Engine');
    ui.classList.toggle('admin', !!S.admin);
    if (!S.admin) {
      const open = [S.eopen, ...S.carts.map(c => c.open)].flat().filter(v => v === 1).length;
      const doors = open ? `${open} door${open > 1 ? 's' : ''} open` : 'Doors shut';
      const left = st ? Math.max(0, st.s - S.s) : 0;
      set(title, st ? st.name : 'Hearthstead');
      set(hint, st && left < 90 ? `${doors} · Stop here` : `${doors} · ${distance(left)} to go`);
      obj.classList.toggle('ready', !!(S.dispatch?.pending?.some(Boolean)));
      const leg = clamp(S.s / TOTAL).toFixed(3);
      if (prevLeg !== leg) { prevLeg = leg; progress.style.transform = `scaleX(${leg})`; }
    }
    const g = WEAPONS[S.gun], roof = U.seat === 'gun', id = roof ? 'gun' : S.gun;
    if (id !== prevWeapon) { prevWeapon = id; weapon.firstChild.setAttribute('d', paths[id]); }
    set(gunName, roof ? 'Roof gun' : g.name);
    set(ammo, roof ? `${S.items.ammo}` : !g.mag ? '' : U.load > 0 ? 'Loading' : `${S.mags[S.gun]} / ${S.items[g.use]}`);
  }
  const api = {
    driving: on => ui.classList.toggle('driving', on),
    say(t, who) {
      radio.append(el('p', '', icon('signal'), el('b', '', who), t));
      while (radio.children.length > 2) radio.firstChild.remove();
      radioT = Math.max(8, 4 + t.length * .07);
    },
    toast(t, bad) {
      const d = el('div', bad ? 'bad' : '', icon(bad ? 'alert' : 'signal'), t);
      toast.append(d);
      while (toast.children.length > 4) toast.firstChild.remove();
      setTimeout(() => d.remove(), 2800);
    },
    clear() {
      radio.replaceChildren(); toast.replaceChildren();
      api.prompt([]); api.hold(0); radioT = lt = 0;
    },
    prompt(list) {
      const k = list.map(o => o.key + o.text + o.note + o.no).join('|');
      if (k === promptKey) return;
      promptKey = k; prompt.replaceChildren(); ret.classList.toggle('target', !!list.length && !list[0].no);
      for (const o of list) {
        const b = el('button', o.no ? 'no' : '');
        if (o.key) b.append(el('kbd', '', o.key));
        else if (o.no) b.append(icon('alert'));
        const text = el('span', '', o.text);
        if (o.note) text.append(el('em', '', o.note));
        b.append(text);
        if (o.act && !o.no) b.onclick = o.act;
        else b.disabled = true;
        b.tabIndex = -1; prompt.append(b);
      }
    },
    hold(k) {
      const v = (163.4 * (1 - k)).toFixed(1);
      if (cache.get(circle) !== v) { cache.set(circle, v); circle.style.strokeDashoffset = v; }
    },
    mark(k) {
      const m = $('#ret em'); m.className = ''; void m.offsetWidth; m.className = 'on' + (k ? ' k' : '');
    },
    hud(dt, o) {
      if (coarse) touch(o);
      if (o.U.seat === 'drive') drive(o.S, o.T, o.T.E());
      if ((lt -= dt) <= 0) { lt = .08; instruments(o); }
      if (radioT > 0 && (radioT -= dt) <= 0) radio.replaceChildren();
    },
  };
  return api;
}
