// The same railway rebuilt these cars. The timber cars kept their coves and
// marquetry; on the working cars the conduits and hoist still run in the open.
import { THREE } from '../kit.js';

const finishes = {
  living:    ['Sleeper',        '#104846', '#833f24', '#ffc272'],
  passenger: ['Saloon',         '#153c46', '#793a26', '#ffca80'],
  clinic:    ['Infirmary',      '#186263', '#d2caa2', '#ffe3b0'],
  farm:      ['Winter garden',  '#235344', '#aa6732', '#ffd08a'],
  workshop:  ['Machine shop',   '#124a55', '#b36930', '#ffb957'],
  battery:   ['Accumulator',    '#153849', '#c47034', '#ffad43'],
  generator: ['Power house',    '#123d42', '#cc8331', '#ffb04a'],
  turret:    ['Watch post',     '#2d4138', '#9d6734', '#ff944d'],
  delivery:  ['Mail & freight', '#1c4748', '#8d4825', '#ffbe63']
};
const gold = '#efb85c', dark = '#261a15';

export function carriage(B) {
  const { K } = B, [name, teal, trim, amber] = finishes[K.type];
  const lounge = K.type === 'living' || K.type === 'passenger';
  const slab = (k, c, x, y, z, w, h, l, a = 0) => K.box(k, c, [x, y, z], [w, h, l], 0, [0, 0, a]);
  const bead = (x, y, z, w, h, l) => slab('metal', gold, x, y, z, w, h, l);
  // Diffusers use the existing instanced control mesh. Follow the actual
  // ceiling circuit, including dimmer settings, short circuits and blackout.
  const lights = [], emission = new THREE.Color(), tint = new THREE.Color(amber);
  const diffuser = (x, y, z, w, h, l) => {
    const m = new THREE.Matrix4().makeTranslation(x, y, z - l / 2);
    lights.push(K.put('front', m, { sv: new THREE.Vector3(w, h, l) }, 1, '#d8ae77', null));
  };
  let prev = -1;
  B.live(() => {
    const strength = Math.min(1.5, K.U.uLamp.value.w * 2.2);
    if (Math.abs(prev - strength) < .005) return;
    prev = strength;
    emission.copy(tint).multiplyScalar(strength);
    for (const q of lights) K.glow(q, emission);
  });

  for (const d of [-1, 1]) {
    if (lounge) {
      // Deep valance over the cable tray. The brass lip catches the light
      // and hides the ends of the six lengths of ribbed amber glass.
      slab('wood', trim, d * .59, 3.624, 0, .32, .102, 16.76);
      slab('paint', teal, d * .58, 3.568, 0, .265, .042, 16.75);
      for (const x of [.46, .69]) bead(d * x, 3.545, 0, .015, .018, 16.75);
      slab('wood', dark, d * .565, 3.543, 0, .089, .018, 16.75);
      slab('wood', trim, d * 1.2, 3.604, 0, .48, .048, 16.65, -d * .32);
      slab('paint', teal, d * 1.347, 3.452, 0, .1, .22, 16.65);
      bead(d * 1.29, 3.354, 0, .022, .028, 16.65);
    }
    for (let i = 0; i < 6; i++) {
      const z = -6.4 + i * 2.6;
      if (lounge) diffuser(d * .565, 3.53, z, .055, .018, 2.32);
      // Recessed enamel and bronze cages for the original centre lamps.
      slab('paint', teal, d * .13, 3.637, z, .088, .091, 1.39);
      bead(d * .094, 3.59, z, .022, .018, 1.4);
      slab('metal', trim, 0, 3.605, z + d * .63, .36, .071, .102);
      bead(0, 3.583, z + d * .514, .35, .018, .018);
    }
    // Door reveals and a threshold inlaid flush with the floor.
    for (const z of [5.58, 7.02]) {
      slab('paint', teal, d * 1.38, 2.31, z, .075, 2.21, .066);
      bead(d * 1.341, 2.32, z, .012, 2.18, .015);
      slab('metal', trim, d * 1.38, 1.32, z, .09, .22, .078);
    }
    slab('paint', teal, d * 1.347, 3.46, 6.3, .111, .154, 1.56);
    diffuser(d * 1.286, 3.45, 6.3, .013, .049, 1.25);
    bead(d * 1.283, 3.395, 6.3, .014, .018, 1.51);
  }
  // The aisle stays at full width below the transom. Shorter ribs clear
  // the pulley carriage, the gun mount and the sleeper fan.
  for (const z of lounge ? [-7.78, -5.1, -2.5, .1, 2.7, 5.3, 7.85] : [-7.78, 5.3, 7.85]) {
    for (const d of [-1, 1]) {
      slab('paint', teal, d * .994, 3.51, z, .78, .1, .103, -d * .28);
      slab('metal', gold, d * .983, 3.454, z, .755, .014, .045, -d * .28);
      slab('paint', teal, d * .56, 3.533, z, .205, .087, .141);
      bead(d * .56, 3.485, z, .17, .014, .092);
    }
  }
  // Two-sided enamel nameboard. Pull the brass ring for a live line report
  // from anywhere in the train, even if the lamps have gone out.
  const y = 3.39, z = 5.3;
  slab('wood', dark, 0, 3.494, z, 1.38, .31, .082);
  slab('paint', teal, 0, y, z, 1.33, .224, .1);
  for (const d of [-1, 1]) {
    bead(0, y + d * .108, z, 1.35, .017, .11);
    bead(d * .66, y, z, .018, .217, .11);
    K.text(name, [0, y, z + d * .052], d > 0 ? 'z' : '-z', .113, { color: '#ffe2a0', font: '800' });
    slab('metal', gold, d * .557, y, z, .067, .067, .111, Math.PI / 4);
    slab('paint', teal, d * .557, y, z, .035, .035, .114, Math.PI / 4);
    diffuser(0, 3.524, z + d * .054, .92, .023, .02);
  }
  K.cyl('metal', gold, [.557, 3.206, z], .007, .148, 'y', 6);
  K.add('metal', new THREE.TorusGeometry(.055, .008, 5, 16), gold, [.557, 3.08, z]);
  K.control('pull', 'lineBell', 'Ring for the next stop', [.557, 3.026, z], '-y', {
    momentary: true, color: gold, size: .061, r: .108, sound: 'bell',
    on: x => {
      const stop = x.T.next();
      if (!stop) return x.toast('No more scheduled stops');
      const m = Math.max(0, stop.s - x.S.s);
      x.toast(`${stop.name} · ${m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km'}`);
    }
  });
}
