import { track, POINTS, STATIONS, hazards, nextPoints, WIRES } from '../js/route.js'; import { TOTAL } from '../js/config.js';
let c = 0, g = 0, hm = 0, gap = 0; for (let s = 0; s < TOTAL; s += 10) { c = Math.max(c, Math.abs(track.curve(s))); g = Math.max(g, Math.abs(track.grade(s))); hm = Math.max(hm, Math.abs(track.heading(s))); }
for (let i = 1; i < POINTS.length; i++) gap = Math.max(gap, POINTS[i] - POINTS[i - 1]);
let st = 0; for (const t of STATIONS) st = Math.max(st, Math.abs(track.heading(t.s - 150) - track.heading(t.s + 150))); const o = { x: 0, y: 0, z: 0 }; track.pos(20000, 55, 0, o);
console.log({ radius: 1 / c | 0, grade: g.toFixed(4), heading: hm.toFixed(2), points: POINTS.length, gap, stationBend: st, project: track.project(o.x, o.z, 19900) });
for (const seed of [1, 2, 3]) { const L = hazards(seed); console.log(L.length, L.reduce((a, h) => (a[h.type] = (a[h.type] || 0) + 1, a), {})); let bad = 0; for (const h of L) if (h.type === 'wreck' && L.some(q => q !== h && q.lane !== h.lane && Math.abs(q.s - h.s) < 150 && q.type === 'wreck')) bad++; console.log('double wrecks', bad); }
