// Looks of the six engines, and a small helper to put controls on a tilted panel.
import { THREE, Parts, roomLit, matte } from '../kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CAR } from '../config.js';
import { wear } from './engine-wear.js';
export const F = -CAR.L / 2, KIND = { d1: 'diesel', d2: 'diesel', wap7: 'electric', wap8: 'electric', speed: 'electric', nuke: 'nuclear' };
// body: cabinets. desk: the desk itself. face: panels with switches on. trim: metal edges. sw, pb, base: which switch and push button this maker used, and the colour of its foot
export const STYLE = {
  d1: { body: '#666b5a', desk: '#4c4c42', face: '#3a3b35', trim: '#6b5b3c', knob: '#1f1c18', cap: '#c9bf9e', label: '#1f1b12', plate: '#9a834e', seat: '#4e3322', cloth: '#5c4a34', sw: 'toggle', pb: 'button', base: '#a88f5c', lev: '#1b1815', dial: .078, glow: '#ffae5c', no: 'V1, no. 114' },
  d2: { body: '#5b666d', desk: '#42484b', face: '#2f3437', trim: '#868b8b', knob: '#1b1e20', cap: '#cfcabb', label: '#1a1c1c', plate: '#a3a59c', seat: '#2e3338', cloth: '#3d4a55', sw: 'toggle', pb: 'button', base: '#b4b8b8', lev: '#1f2325', dial: .072, glow: '#ffc27a', no: 'V2, no. 271' },
  wap7: { body: '#a6a79c', desk: '#575b59', face: '#34383a', trim: '#8f9490', knob: '#1c1f20', cap: '#d6d1c2', label: '#1a1c1c', plate: '#aeb0a7', seat: '#33302e', cloth: '#57342f', sw: 'rocker', pb: 'button', base: '#ffffff', lev: '#1f2122', dial: .068, glow: '#ffd9a0', no: 'WAP7, no. 30' },
  wap8: { body: '#98a3a9', desk: '#4a545b', face: '#2c3338', trim: '#969c9e', knob: '#191d20', cap: '#c4c8c6', label: '#15181a', plate: '#a9aeae', seat: '#2a2e32', cloth: '#34485a', sw: 'rocker', pb: 'square', base: '#ffffff', lev: '#1d2124', dial: .064, glow: '#dbe6f2', no: 'WAP8, no. 12' },
  speed: { body: '#babdba', desk: '#2b2f32', face: '#17191b', trim: '#565c5f', knob: '#17191a', cap: '#4b5153', label: '#c9d0cf', plate: null, seat: '#222426', cloth: '#3a3f42', sw: 'square', pb: 'square', base: '#33383b', lev: '#1b1d1f', dial: .058, glow: '#bcd8ee', no: 'Arrow, no. 5' },
  nuke: { body: '#858b8a', desk: '#474c4c', face: '#2b2f30', trim: '#6a6144', knob: '#1a1c1d', cap: '#c2bda9', label: '#1b1b16', plate: '#a89c68', seat: '#34332a', cloth: '#4d4a38', sw: 'toggle', pb: 'square', base: '#a8996a', lev: '#22221c', dial: .066, glow: '#b8ecee', no: 'Atlas, no. 2 (no. 1 is a lake)' },
};
// engraved label plates: how far below each kind of control they sit
const UNDER = { slider: 2.7, breaker: 1.45, lever: .8 };
const V = a => new THREE.Vector3(...a), DIR = { x: [1, 0, 0], '-x': [-1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-z': [0, 0, -1] };
// a flat panel in the coach: o its middle, n where it faces, up which way its words stand. u runs right, v up, w out of the panel
export function panel(K, o, n, up = [0, 1, 0]) {
  const N = V(DIR[n] || n).normalize(), Y = V(up), X = new THREE.Vector3().crossVectors(Y, N).normalize(); Y.crossVectors(N, X); const nn = N.toArray(), uu = Y.toArray(), O = V(o), e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, N)), rot = [e.x, e.y, e.z];
  const at = (u, v, w = 0) => [O.x + X.x * u + Y.x * v + N.x * w, O.y + X.y * u + Y.y * v + N.y * w, O.z + X.z * u + Y.z * v + N.z * w];
  const P = { at, n: nn, up: uu, box(k, c, u, v, w, s, r = 0, q) { K.add(k, r ? new RoundedBoxGeometry(...s, 1, r) : new THREE.BoxGeometry(...s), c, at(u, v, w), rot, 1, q); return P; }, geo(k, g, c, u, v, w, q) { K.add(k, g, c, at(u, v, w), rot, 1, q); return P; },
    // a screwed-down plate; its top is at w = t, so controls on it use lift t
    plate(k, c, u, v, w, h, t = .012, screws = true) { P.box(k, c, u, v, t / 2, [w, h, t], Math.min(.006, t * .45)); P.wear('worn', u, v, w, h, t + .0002, (u * 7 | 0) & 1); if (screws) for (const a of [-1, 1]) for (const b of [-1, 1]) K.add('metal', new THREE.CylinderGeometry(.005, .005, .004, 6).rotateX(Math.PI / 2), '#9a9c98', at(u + a * (w / 2 - .012), v + b * (h / 2 - .012), t + .001), rot); return P; },
    ctl(kind, id, name, u, v, { label, ...q } = {}) { if (label) { const z = q.size || .04; K.text(label === true ? name : label, at(u, v - z * (UNDER[kind] || 1.12) - (UNDER[kind] ? 0 : .004), (q.w || 0) + .0012), nn, q.labelSize || .016, { up: uu, color: q.labelColor, bg: q.plate }); } return K.control(kind, id, name, at(u, v, q.w || 0), nn, { up: uu, ...q }); },
    wear(kind, u, v, w, h, t = 0, flip = 0) { (K.wearSheet ||= wear(K)).lay(at(u, v, t), X, Y, N, kind, w, h, flip); return P; }, led(id, u, v, c, on, size = .011, w = 0) { K.led(id, at(u, v, w), nn, c, on, size); return P; }, gauge(name, u, v, r, f, w = 0) { K.gauge(name, at(u, v, w), nn, r, f, { up: uu }); return P; },
    text(t, u, v, size = .015, q = {}) { K.text(t, at(u, v, q.w || 0), nn, size, { up: uu, ...q }); return P; }, item(id, name, shape, u, v, sv, q = {}) { return K.item(id, name, shape, at(u, v, q.w || 0), nn, sv, { up: uu, ...q }); }, opener(kind, id, name, u, v, w, h, q = {}) { return K.opener(kind, id, name, at(u, v, q.w || 0), nn, w, h, { up: uu, ...q }); }, screen(id, u, v, w, h, draw, q = {}) { return K.screen(id, at(u, v, q.w || 0), nn, w, h, draw, { up: uu, ...q }); } };
  return P;
}
// a long shape with the same outline from left to right (pts: [z, y] pairs)
export function profile(K, k, c, pts, x0, x1, o) { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath(); K.add(k, new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }), c, [x1, 0, 0], [0, -Math.PI / 2, 0], 1, o); }
// moving parts share one plain material that knows the lamps in the room
export function mover(K, f, glow) { const m = K.moveMat ||= roomLit(matte({ vertexColors: true }), K.U), P = new Parts(); f(P); const g = P.group({ m, glow: K.M.glow, glass: K.M.glass }, { shadow: false }); return g; }
// little helpers used by the controls
export const once = (x, key, f) => { if (x.store['f_' + key]) return false; x.store['f_' + key] = 1; f(); return true; };
export const due = (x, key) => (x.store['t_' + key] || 0) > x.S.clock;                 // is a bit of maintenance still doing its work?
export const lane = S => S.trans.length ? S.trans[S.trans.length - 1].to : S.lane;
export const manual = x => { if (x.S.auto) { x.S.auto = false; x.toast('Autopilot off'); } };
