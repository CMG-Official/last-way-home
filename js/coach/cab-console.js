// Silk-screened legends, glass dial faces and light pipes share a single sheet.
// Keeping the shadows and little pools of backlight here costs no extra lamps.
import { THREE, canvas, tex } from '../kit.js';
import { clamp } from '../config.js';
import { STATIONS, nextPoints } from '../route.js';
import { panel, lane } from './engine-parts.js';

const black = '#0b151a', orange = '#ff7026', cream = '#ffedc0', mint = '#73f4e3';
const rad = a => a * Math.PI / 180;
export function instruments(K, C, e) {
  const W = 2048, H = 1024, [sheet, g] = canvas(W, H), pos = [], uv = [], index = [];
  function print(P, u, v, w, width, height, x, y, sx, sy) {
    const base = pos.length / 3;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      pos.push(...P.at(u + (i - .5) * width, v + (j - .5) * height, w));
      uv.push((x + 1 + i * (sx - 2)) / W, 1 - (y + 1 + (1 - j) * (sy - 2)) / H);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  function disc(r, color) { g.fillStyle = color; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); }
  function word(t, x, y, size, color, width) {
    g.font = `bold ${size}px Arial,sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillStyle = color; g.fillText(t, x, y, width);
  }
  function dial(P, i, label, value, w) {
    const u = [-.894, -.713, -.564, -.92, -.77, -.62][i], v = i === 0 ? .077 : i < 3 ? .092 : -.096;
    const r = i === 0 ? .088 : C.dial * .94, limit = [140, 100, 10, 10, 100, 100][i];
    // The existing physical needle moves above the new printed face, at 0.17 r.
    K.gauge(label, P.at(u, v, w), P.n, r, value, { up: P.up, label: false });
    P.geo('metal', new THREE.TorusGeometry(r * 1.065, .005, 5, 28), C.trim, u, v, w + r * .125);
    g.save(); g.translate(i * 256 + 128, 128);
    const warm = K.type === 'd1' || K.type === 'wap7', light = warm && (i === 0 || i === 2 || i === 3);
    const ink = light ? '#201b17' : cream, edge = light ? '#dc8737' : '#774620';
    const shade = g.createRadialGradient(0, 0, 4, 0, 0, 119);
    shade.addColorStop(0, light ? '#fff3c7' : '#182c31'); shade.addColorStop(.73, light ? '#ffdc8c' : '#0d1c21');
    shade.addColorStop(.97, edge); shade.addColorStop(1, '#060c0c');
    disc(126, '#121715'); disc(120, shade);
    const mid = i === 0 ? 7 : 5;
    for (let j = 0; j <= mid * 5; j++) {
      const a = rad(-130 + j * 260 / (mid * 5)), major = j % 5 === 0;
      g.save(); g.rotate(a); g.fillStyle = j > mid * 4 && i !== 2 && i !== 3 ? '#f25727' : ink;
      g.fillRect(major ? -3 : -1.5, -111, major ? 6 : 3, major ? 19 : 10); g.restore();
      if (major) word(Math.round(j * limit / (mid * 5)), Math.sin(a) * 72, -Math.cos(a) * 72, 21, ink, 42);
    }
    word(label, 0, 56, 22, ink, 104);
    g.fillStyle = light ? '#a6481b' : mint; g.fillRect(-20, 79, 40, 4);
    const gloss = g.createLinearGradient(-22, -104, 15, 28);
    gloss.addColorStop(0, '#ceeaff55'); gloss.addColorStop(.59, '#ffffff10'); gloss.addColorStop(.6, '#ffffff00');
    disc(118, gloss); g.restore();
    print(P, u, v, w + r * .148, r * 2.06, r * 2.06, i * 256, 0, 256, 256);
  }
  // Recessed switch wells. A fixed label width keeps long words off the next switch.
  let cell = 0;
  function legend(P, u, v, w, title, kind, overhead) {
    const x = cell % 13 * 156, y = 256 + Math.floor(cell++ / 13) * 192;
    const round = kind === 'button' || kind === 'toggle' || kind === 'knob';
    g.save(); g.translate(x + 78, y + 72);
    const shadow = g.createRadialGradient(0, 5, 20, 0, 5, 66);
    shadow.addColorStop(0, '#000000ff'); shadow.addColorStop(.6, '#000000b8'); shadow.addColorStop(1, '#00000000');
    disc(66, shadow);
    g.strokeStyle = '#ffe5a878'; g.lineWidth = 2; g.beginPath();
    if (round) g.arc(0, 0, kind === 'knob' ? 61 : 49, 0, 6.29);
    else g.roundRect(-48, -51, 96, 102, 8);
    g.stroke();
    g.fillStyle = '#040d10ad'; g.beginPath(); g.roundRect(-74, 69, 148, 42, 5); g.fill();
    word(title, 0, 91, 29, cream, 138); g.restore();
    const width = overhead ? .147 : .106;
    print(P, u, v - .016, w + .001, width, overhead ? .18 : .13, x, y, 156, 192);
  }
  // A recessed luminous tube behind the rolled lip, with a soft reflected edge.
  const tube = g.createLinearGradient(0, 0, 0, 96);
  for (const [stop, color] of [[0, '#090f11'], [.19, '#b15d23'], [.24, '#ffca65'], [.34, '#fff5cd'], [.47, '#ffad43'], [.53, '#914310'], [1, '#61210400']]) tube.addColorStop(stop, color);
  g.fillStyle = tube; g.fillRect(1536, 0, 512, 96);
  for (let i = 0; i < 512; i += 32) { g.fillStyle = '#512c1366'; g.fillRect(1536 + i, 19, 2, 29); }
  const strip = (P, u, v, w, length, h = .028) => print(P, u, v, w, length, h, 1536, 0, 512, 96);
  function finish() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
    const m = new THREE.MeshBasicMaterial({ map: tex(sheet, true, false), transparent: true, depthWrite: false, toneMapped: false });
    const o = new THREE.Mesh(geo, m); o.renderOrder = 2;
    K.mesh(o, x => {
      const mode = x.power && x.v('dashc');
      m.color.set(mode ? [null, '#ffffff', '#d6ecff', '#6affac', '#ff503d'][mode] : '#989fa1');
      if (!mode) m.color.multiplyScalar(1 - .84 * x.night);
    });
  }
  return { legend, dial, strip, finish };
}

// Cross grips, collars and ivory end stops ride the same pivots as the levers.
export function quadrant(K, P, control, u, accent) {
  const { size, parts, w, N } = control, V = (...a) => new THREE.Vector3(...a);
  function grip(x, z, width, h, depth, color) {
    const local = { off: V(x, 0, z - depth / 2), sv: V(width, h, depth) };
    parts.push(K.put('front', parts[0].base, local, 1, color, control));
  }
  const z = size * 1.02;
  grip(0, z, .092, .04, .032, accent); grip(0, z - .031, .03, .026, .02, '#c2985b');
  for (const s of [-1, 1]) {
    grip(s * .036, z, .006, .041, .033, black);
    grip(s * .047, z, .005, .036, .028, cream);
    P.box('metal', '#b79766', u + s * .034, .02, w + .006, [.006, size * 1.27, .014]);
    for (let j = 0; j < N; j++) {
      const y = .02 + (j / (N - 1) - .5) * size * .98;
      P.box('flat', j === N - 1 ? orange : cream, u + s * .047, y, w + .002, [.012, .004, .005]);
    }
  }
}

// An independent route repeater. This is advice only: it never sets the brakes
// or the points, and assumes full service braking on level track.
export function repeater(K, C) {
  const P = panel(K, [1.186, 2.193, -7.166], [-.53, .62, .58]);
  P.box('rubber', black, 0, 0, -.06, [.318, .29, .12], .016);
  P.plate('metal', C.face, 0, 0, .306, .276, .012);
  const modes = ['Station', 'Points', 'Braking'];
  const s = P.screen('routeMeter', 0, .042, .263, .134, (g, W, H, x) => {
    const { S, T } = x, mode = x.v('routeView'), at = S.s - T.len() / 2;
    const station = STATIONS.find(t => t.s > at + 1);
    const distance = mode === 0 ? station?.s - at : mode === 1 ? nextPoints(S.s) - S.s : S.spd ** 2 / (2 * .78 * T.mod.brake);
    const title = mode === 0 ? station?.name || 'End of line' : mode === 1 ? `${S.want ? 'Right' : 'Left'} • ${S.want === lane(S) ? 'Stay' : 'Cross'}` : 'Est. service stop';
    g.fillStyle = '#061a20'; g.fillRect(0, 0, W, H); if (!x.power) return;
    g.textAlign = 'left'; g.font = 'bold 22px Arial'; g.fillStyle = mint; g.fillText(title, 9, 27, W - 18);
    g.font = 'bold 43px monospace'; g.fillStyle = cream;
    g.fillText(Number.isFinite(distance) ? distance < 1000 ? `${Math.max(0, Math.round(distance))} m` : `${(distance / 1000).toFixed(1)} km` : '--', 8, 77, W - 16);
    for (let i = 0; i < 3; i++) { g.fillStyle = mode === i ? orange : '#27515b'; g.fillRect(9 + i * (W - 14) / 3, H - 14, (W - 28) / 3, 6); }
  }, { w: .019, res: 800, fps: 4, casing: null });
  s.m.material.color.set('#ecffff');
  P.ctl('knob', 'routeView', 'Route display', -.088, -.078, { states: modes, size: .048, color: C.knob, w: .014, on: x => x.sound('beep'), note: () => 'Braking estimate assumes a level track' });
  P.text('Route', .03, -.075, .026, { color: cream, w: .015 });
}
