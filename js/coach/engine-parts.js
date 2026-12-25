// Looks of the six engines, and a small helper to put controls on a tilted panel.
import { THREE, Parts, roomLit, matte } from '../kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CAR } from '../config.js';
import { wear } from './engine-wear.js';
export const F = -CAR.L / 2, KIND = { d1: 'diesel', d2: 'diesel', wap7: 'electric', wap8: 'electric', speed: 'electric', nuke: 'nuclear' };
// body: cabinets. desk: the desk itself. face: panels with switches on. trim: metal edges. sw, pb, base: which switch and push button this maker used, and the colour of its foot
export const STYLE = {
  d1: { body: '#285356', desk: '#112932', face: '#193c40', trim: '#d3a365', knob: '#162125', cap: '#ffe1a4', label: '#ffedc6', plate: '#101e21', seat: '#81432b', cloth: '#a96a40', sw: 'toggle', pb: 'button', base: '#e7b877', lev: '#ff7226', dial: .07, glow: '#ffac55', no: 'V1, no. 114' },
  d2: { body: '#314956', desk: '#101e2a', face: '#233541', trim: '#d0946e', knob: '#141b23', cap: '#ecd5b2', label: '#ffeecf', plate: '#101920', seat: '#4f2d26', cloth: '#784333', sw: 'toggle', pb: 'button', base: '#bdd5dc', lev: '#ff7736', dial: .069, glow: '#ffbc72', no: 'V2, no. 271' },
  wap7: { body: '#9fae9e', desk: '#162c2c', face: '#224643', trim: '#e4bc86', knob: '#112120', cap: '#f3e3c0', label: '#fff4ce', plate: '#142422', seat: '#502826', cloth: '#894433', sw: 'rocker', pb: 'button', base: '#fff7df', lev: '#ff622c', dial: .068, glow: '#ffcd85', no: 'WAP7, no. 30' },
  wap8: { body: '#607c88', desk: '#11242f', face: '#173543', trim: '#b1d3d7', knob: '#13232e', cap: '#87d6ce', label: '#fff0cf', plate: '#111d27', seat: '#172631', cloth: '#34606b', sw: 'rocker', pb: 'square', base: '#f7ead1', lev: '#ff8628', dial: .068, glow: '#ffbe7e', no: 'WAP8, no. 12' },
  speed: { body: '#b2c4c0', desk: '#10222c', face: '#0d171f', trim: '#89c9c8', knob: '#263c48', cap: '#77c9c8', label: '#d1f6eb', plate: null, seat: '#11222b', cloth: '#1b555b', sw: 'square', pb: 'square', base: '#354b5b', lev: '#ff792c', dial: .068, glow: '#ffcf97', no: 'Arrow, no. 5' },
  nuke: { body: '#425552', desk: '#1b292b', face: '#192e2e', trim: '#dba753', knob: '#161d1c', cap: '#ffc060', label: '#fff3bf', plate: '#151d1b', seat: '#302f22', cloth: '#706439', sw: 'toggle', pb: 'square', base: '#d1b070', lev: '#ffa520', dial: .07, glow: '#ffac41', no: 'Atlas, no. 2 (no. 1 is a lake)' },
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
