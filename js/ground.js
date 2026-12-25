// Height of the land at (s, u), relative to the top of the rails. No graphics, so walking and the dead use it too.
import { clamp, smooth, lerp, LANE, weights } from './config.js';
import { track, STATIONS, BRIDGES, TUNNELS, POINTS, PLEN } from './route.js';
const h2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; a *= .5; } return s / n; };
const ridge = (x, y, o) => { let s = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { const q = 1 - Math.abs(noise(x, y) * 2 - 1); s += a * q * q; n += a; x = x * 2.1 + 9.2; y = y * 2.1 + 3.1; a *= .5; } return s / n; };
// broken ledges: steps with sharp fronts, for the high country
const crag = (x, z) => { const q = noise(x / 41 + 3, z / 53) * 3.2, i = Math.floor(q), f = q - i; return (i + smooth(.35, .62, f)) / 3.2 - .5 + (noise(x / 13, z / 13) - .5) * .28; };
export const EDGE0 = -4.4, EDGE1 = LANE + 4.4;
const nearest = (L, s) => { let b = null, d = 1e9; for (const t of L) { const q = Math.abs(t.s - s); if (q < d) { d = q; b = t; } } return [b, d]; };
const wt = [0, 0, 0, 0, 0, 0], P = { x: 0, y: 0, z: 0 };
export const tunnelK = s => { let k = 0; for (const t of TUNNELS) if (s > t.a - 170 && s < t.b + 170) k = Math.max(k, smooth(t.a - 150, t.a + 4, s) * (1 - smooth(t.b - 4, t.b + 150, s))); return k; };
export const gorge = s => { for (const b of BRIDGES) if (s > b.a - 40 && s < b.b + 40) { const k = smooth(b.a - 14, b.a + 46, s) * (1 - smooth(b.b - 46, b.b + 14, s)); if (k > 0) return [k, b.d]; } return null; };
export function wild(s, u) {                     // the land without the railway cut through it
  track.pos(s, u, 0, P); const x = P.x, z = P.z, a = Math.abs(u - LANE / 2); weights(s, wt); let h = 0; const n = fbm(x / 170, z / 170, 4) - .5, m = noise(x / 34, z / 34) - .5;
  if (wt[0] > 0) { const sea = smooth(-46, -170, u), k = smooth(60, 420, u); h += wt[0] * (lerp(-1.2 + m * 2.2 + n * 5, -15, sea) + k * (n + .42) * 60); }
  if (wt[1] > 0) h += wt[1] * (-1.0 + m * 1.0 + n * 7 + smooth(160, 640, a) * (n + .4) * 30);
  if (wt[2] > 0) h += wt[2] * (-1 + m * 2 + n * 12 + smooth(34, 330, a) * (18 + fbm(x / 260, z / 260, 4) * 100) + (a > 320 ? smooth(320, 1100, a) * ridge(x / 700 + 3, z / 700, 3) * 150 : 0));
  if (wt[3] > 0) { const q = fbm(x / 300 + 40, z / 300, 4), t = smooth(.50, .56, q) * 26 + smooth(.60, .65, q) * 26; const dune = 1 - Math.abs(noise(x / 60 + z / 200, z / 150) * 2 - 1); h += wt[3] * (-1.2 + dune * 4.5 * smooth(10, 60, a) + m * .8 + t * smooth(46, 130, a)); }
  if (wt[4] > 0) h += wt[4] * (-.6 + m * 3 + smooth(16, 280, a) * (14 + ridge(x / 330, z / 330, 5) * 170) + (a > 60 ? smooth(60, 240, a) * crag(x, z) * 13 : 0) + (a > 300 ? smooth(300, 1100, a) * ridge(x / 800 + 1, z / 800, 3) * 190 : 0));
  if (wt[5] > 0) h += wt[5] * (-.8 + m * 1.8 + n * 7 + smooth(40, 420, a) * (10 + ridge(x / 420 + 7, z / 420, 5) * 270) + (a > 70 ? smooth(70, 300, a) * crag(x, z) * 16 : 0) + (a > 330 ? smooth(330, 1150, a) * ridge(x / 900 + 5, z / 900, 4) * 330 : 0));
  const [st, d] = nearest(STATIONS, s); if (d < 300) { const k = (1 - smooth(150, 290, d)) * (1 - smooth(38, 130, u < 0 ? -u - 22 : u + 6)); h = lerp(h, -.55, k); }
  const tk = tunnelK(s); if (tk > 0) h = lerp(h, 24 + n * 16 + m * 3, tk * (1 - .4 * smooth(90, 300, a)));
  const g = gorge(s); if (g) h = lerp(h, -g[1] + m * 3 + smooth(30, 400, a) * n * 12, g[0]); return h;
}
// level crossings: a lane meets the line. Kept away from stations, bridges, tunnels and points
export const CROSS = (() => { const L = []; let n = 0; for (let s = 1480; s < 45800; s += 900 + h2(n++, 5) * 1300) { let q = Math.round(s / 10) * 10; const bad = q => STATIONS.some(t => Math.abs(t.s - q) < 340) || BRIDGES.some(b => q > b.a - 130 && q < b.b + 130) || TUNNELS.some(b => q > b.a - 260 && q < b.b + 260) || POINTS.some(p => q > p - 45 && q < p + PLEN + 25); for (let k = 0; k < 14 && bad(q); k++) q += 40; if (!bad(q) && (!L.length || q - L[L.length - 1] > 500)) L.push(q); } return L; })();
const crossMap = new Map(); for (const c of CROSS) for (const q of [c - 12, c + 12]) crossMap.set(Math.floor(q / 24), c); export const crossAt = s => { const c = crossMap.get(Math.floor(s / 24)); return c !== undefined && Math.abs(s - c) < 12 ? c : null; };
export const roadY = (c, u) => { const e = u < EDGE0 ? EDGE0 - u : u > EDGE1 ? u - EDGE1 : 0; if (!e) return -.06; const w = wild(c, u); return lerp(-.06, w + .1, smooth(0, 9 + Math.abs(w) * 2.2, e)); };
export function rel(s, u, lid = false) {         // what you can stand on
  if (!lid) { const c = crossAt(s); if (c !== null) { const k = 1 - smooth(5.1, 11.9, Math.abs(s - c)); return lerp(land(s, u, lid), roadY(c, u), k); } } return land(s, u, lid);
}
function land(s, u, lid) {
  const w = wild(s, u); if (lid) return w; const e = u < EDGE0 ? EDGE0 - u : u > EDGE1 ? u - EDGE1 : 0; const g = gorge(s); if (g && g[0] > .02) return e > 0 ? w : lerp(-.5, w, g[0]);
  if (!e) return -.5; const reach = 7 + Math.abs(w) * .62; return lerp(-.5 - .7 * smooth(0, 2.2, e), w, smooth(1.2, reach, e));
}
export const walkY = (s, u) => { const g = gorge(s); if (g && g[0] > .02 && u > -3.4 && u < LANE + 3.4) return -.35; return rel(s, u); };
