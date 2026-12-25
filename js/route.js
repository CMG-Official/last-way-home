// The railway: a fixed centreline, and everything placed along it. (s, u): metres along the line, metres to its right.
// Track 0 is at u = 0, track 1 at u = LANE. The line runs roughly toward -Z.
import { TOTAL, LANE, REGIONS, regionAt, clamp, keys, smooth, rng } from './config.js';
export const STATIONS = [
  { s: 420, name: 'Port Amber', kind: 'safe', home: true }, { s: 3300, name: 'Gull Point', kind: 'empty' }, { s: 6100, name: 'Saltmouth', kind: 'overrun' },
  { s: 9400, name: 'Millrace', kind: 'safe', shop: ['wap7', 'd2'] }, { s: 12700, name: 'Harrow', kind: 'empty' }, { s: 16700, name: 'Fernhollow', kind: 'overrun' }, { s: 19600, name: 'Two Rivers', kind: 'safe', shop: ['d2', 'wap7', 'wap8'] },
  { s: 22200, name: 'Mosswick', kind: 'empty' }, { s: 25600, name: 'Cinder Halt', kind: 'empty' }, { s: 28400, name: 'Oasis Nine', kind: 'safe', shop: ['d2', 'wap8', 'speed'] }, { s: 30900, name: 'Glasspan', kind: 'overrun' },
  { s: 34100, name: 'Rusk', kind: 'overrun' }, { s: 36900, name: 'Anvil', kind: 'safe', shop: ['wap8', 'speed', 'nuke'] }, { s: 40600, name: 'Coldwater', kind: 'empty' }, { s: 43400, name: 'Last Lamp', kind: 'safe', shop: ['speed', 'nuke'] }, { s: 46900, name: 'Hearthstead', kind: 'end' }];
STATIONS.forEach((t, i) => { t.i = i; t.region = regionAt(t.s); });
export const BRIDGES = [[4650, 4950, 16], [14150, 14500, 24], [18000, 18420, 34], [21150, 21400, 22], [27000, 27260, 26], [35300, 35620, 48], [42000, 42300, 36], [44900, 45700, 95]].map(([a, b, d]) => ({ a, b, d }));
export const TUNNELS = [[17250, 17520], [32700, 33150], [35850, 36150], [37900, 38300], [41150, 41550]].map(([a, b]) => ({ a, b }));
// stretches with live overhead wire. kwh: what the last working substation can still give before the wire dies
export const WIRES = [[5200, 9900], [9900, 14900], [14900, 20100], [20100, 24200], [28000, 32200], [32200, 37400], [38600, 43900], [43900, 47200]].map(([a, b], i) => ({ i, a, b, kwh: (b - a) * .85 }));
export const wireAt = s => WIRES.find(w => s >= w.a && s < w.b) || null, tunnelAt = s => TUNNELS.find(t => s > t.a && s < t.b) || null, bridgeAt = s => BRIDGES.find(t => s > t.a && s < t.b) || null;
const S0 = -900, S1 = TOTAL + 2600, D = 4, N = Math.round((S1 - S0) / D) + 1, H = new Float32Array(N), X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N);
const EL = [[-900, 5], [7000, 6], [11000, 22], [15000, 30], [19000, 62], [23000, 58], [28000, 74], [32200, 96], [36000, 175], [39400, 210], [43500, 286], [49600, 292]], BEND = [.5, .45, .9, .55, 1.1, .85];
const near = (s, r) => { let k = 1; for (const t of STATIONS) k = Math.min(k, smooth(170, 170 + r, Math.abs(s - t.s))); return k; };
for (let i = 0, x = 0, z = 0, h = 0; i < N; i++) {                  // heading comes from curvature, which is zero through stations so platforms are straight
  const s = S0 + i * D, r = regionAt(s), w = Math.sin(s / 410 + 1) + .7 * Math.sin(s / 173 + r) + .5 * Math.sin(s / 890 + 2); let c = w * .00052 * BEND[r] * near(s, 160); c -= h * .0007 * near(s, 160);
  h += c * D; if (i) { x += Math.sin(h) * D; z -= Math.cos(h) * D; } H[i] = h; X[i] = x; Y[i] = keys(EL, s); Z[i] = z;
}
{ const i0 = -S0 / D, x0 = X[i0], z0 = Z[i0]; for (let i = 0; i < N; i++) { X[i] -= x0; Z[i] -= z0; } }
const at = (A, s) => { const f = clamp((s - S0) / D, 0, N - 1.001), i = f | 0; return A[i] + (A[i + 1] - A[i]) * (f - i); };
export const track = { sMin: S0, sMax: S1, heading: s => at(H, s), grade: s => (at(Y, s + 8) - at(Y, s - 8)) / 16, height: s => at(Y, s), curve: s => (at(H, s + 6) - at(H, s - 6)) / 12,
  pos(s, u, up, out) { const h = at(H, s); out.x = at(X, s) + Math.cos(h) * u; out.y = at(Y, s) + up; out.z = at(Z, s) + Math.sin(h) * u; return out; },
  project(x, z, s, out = {}) { for (let k = 0; k < 4; k++) { const h = at(H, s); s = clamp(s + (x - at(X, s)) * Math.sin(h) - (z - at(Z, s)) * Math.cos(h), S0, S1); } const h = at(H, s); out.s = s; out.u = (x - at(X, s)) * Math.cos(h) + (z - at(Z, s)) * Math.sin(h); return out; } };
// places where a train can change track: a scissors crossing, 90 m long
export const POINTS = []; for (let s = 900; s < TOTAL - 600; s += 480) { let q = s; const bad = q => STATIONS.some(t => Math.abs(q + 45 - t.s) < 215) || BRIDGES.some(b => q + 100 > b.a && q - 10 < b.b) || TUNNELS.some(b => q + 100 > b.a && q - 10 < b.b); for (let k = 0; k < 12 && bad(q); k++) q += 40; if (!bad(q) && (!POINTS.length || q - POINTS[POINTS.length - 1] > 200)) POINTS.push(q); }
export const PLEN = 90;
export const nextPoints = s => { let a = 0, b = POINTS.length; while (a < b) { const m = a + b >> 1; POINTS[m] > s ? b = m : a = m + 1; } return POINTS[a] ?? 1e9; };
// what is lying on the line this time. Always leaves a way through, or something you can clear by hand
export function hazards(seed, loop = 0) {
  const r = rng(seed), L = []; let id = 1;
  for (let s = 1900; s < TOTAL - 900; s += 60) { const st = STATIONS.some(t => Math.abs(s - t.s) < 330), br = BRIDGES.some(b => s > b.a - 130 && s < b.b + 60), tu = TUNNELS.some(b => s > b.a - 130 && s < b.b + 60), pt = POINTS.some(p => s > p - 40 && s < p + PLEN + 40); if (st || br || tu || pt) continue; const gap = (520 + r() * 900) / (1 + loop * .3);
    const reg = regionAt(s), k = r(), lane = r() < .5 ? 0 : 1; let type = k < .34 ? 'wreck' : k < .72 ? 'horde' : 'rubble'; if (reg === 5 && type === 'rubble') type = 'snow'; if (reg === 3 && type === 'rubble') type = 'sand';
    const both = type !== 'wreck' && type !== 'horde' && r() < .42; L.push({ id: id++, s, lane, type, n: type === 'horde' ? 10 + r() * 14 * (1 + reg * .12) | 0 : 0 }); if (both) L.push({ id: id++, s: s + 3, lane: 1 - lane, type, n: 0 }); s += gap; }
  return L;
}
export { regionAt, REGIONS };
