// Shared numbers and small helpers. No graphics here.
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const keys = (K, x) => { let i = 1; while (i < K.length - 1 && x > K[i][0]) i++; const a = K[i - 1], b = K[i], t = clamp((x - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t); };

export const HOUR = 24, LANE = 4.8, TOTAL = 47000;                 // seconds per game hour, metres between the two tracks, metres to home
export const CAR = { L: 17, P: 18.1, W: 3.1, IW: 1.42, FLOOR: 1.2, CEIL: 3.7, ROOF: 4.02, WIRE: 5.7 };
// temp: cold < 0 < hot, how much heating or cooling the train needs. zed: how many dead live here
export const REGIONS = [
  { id: 'coast', name: 'Salt Coast', s: 0, temp: 0, zed: .7 }, { id: 'plains', name: 'Gold Plains', s: 7200, temp: 0, zed: .9 }, { id: 'valley', name: 'Green Valleys', s: 15200, temp: 0, zed: 1.05 },
  { id: 'desert', name: 'Red Waste', s: 23200, temp: 1, zed: 1.1 }, { id: 'hills', name: 'Iron Hills', s: 32200, temp: 0, zed: 1.3 }, { id: 'snow', name: 'White Pass', s: 39400, temp: -1, zed: 1.45 }];
export const regionAt = s => { let r = 0; while (r < 5 && s >= REGIONS[r + 1].s) r++; return r; };
export function weights(s, out = [0, 0, 0, 0, 0, 0]) { out.fill(0); let i = regionAt(s); const w = 420, nx = i < 5 ? smooth(-w, w, s - REGIONS[i + 1].s) : 0, pv = i > 0 ? 1 - smooth(-w, w, s - REGIONS[i].s) : 0; out[i] = 1 - nx - pv; if (i < 5) out[i + 1] = nx; if (i > 0) out[i - 1] = pv; return out; }

// kw: most the motors can pull. feed: what the pantographs can take from the wire. alt: what a running diesel gives the carts
export const ENGINES = {
  d1: { name: 'Diesel V1', kind: 'diesel', kw: 860, mass: 100, force: 95, burn: 1.0, alt: 90, tank: 1000, price: 0, pans: 0, feed: 0, noise: 1, note: 'Slow, loud and thirsty. Runs anywhere.' },
  d2: { name: 'Diesel V2', kind: 'diesel', kw: 1750, mass: 115, force: 135, burn: .78, alt: 170, tank: 1400, price: 600, pans: 0, feed: 0, noise: .85, note: 'Pulls more and burns less for it.' },
  wap7: { name: 'WAP7', kind: 'electric', kw: 2700, mass: 120, force: 170, burn: 0, alt: 0, tank: 600, price: 1000, pans: 1, feed: 2750, noise: .5, note: 'One pantograph. Can\'t feed full speed and every cart at once without the generator.' },
  wap8: { name: 'WAP8', kind: 'electric', kw: 3500, mass: 125, force: 200, burn: 0, alt: 0, tank: 600, price: 1700, pans: 2, feed: 4300, noise: .5, note: 'Two pantographs. Runs everything flat out.' },
  speed: { name: 'Arrow', kind: 'electric', kw: 6200, mass: 95, force: 190, burn: 0, alt: 0, tank: 400, price: 2600, pans: 2, feed: 6600, noise: .4, max: 6, note: 'The speed electric. Outruns anything, six carts at most.' },
  nuke: { name: 'Atlas', kind: 'nuclear', kw: 3300, mass: 185, force: 230, burn: 0, alt: 700, tank: 600, price: 3300, pans: 0, feed: 0, noise: .35, note: 'The nuclear engine. Needs no wire and no fuel, only cooling water.' },
};
// load: kW this cart uses while its switch is on
export const CARTS = {
  living: { name: 'Bed and kitchen', load: 30, mass: 34, price: 0 }, delivery: { name: 'Delivery', load: 5, mass: 28, price: 350, slots: 4 }, generator: { name: 'Generator', load: 0, mass: 46, price: 0 },
  turret: { name: 'Gun turret', load: 20, mass: 40, price: 500, note: 'A roof gun you can sit in. A gunner can run it for you.' }, workshop: { name: 'Workshop', load: 50, mass: 42, price: 450, note: 'Repairs cost half the scrap. Make ammunition from scrap.' },
  farm: { name: 'Farm', load: 70, mass: 38, price: 450, note: 'Grows food while its lights are on.' }, clinic: { name: 'Clinic', load: 40, mass: 36, price: 400, note: 'Heals you to full. Makes a medkit every day.' },
  battery: { name: 'Battery', load: 0, mass: 52, price: 550, note: 'Three times the stored power.' }, passenger: { name: 'Passenger', load: 35, mass: 36, price: 400, slots: 8, note: 'People pay to ride between safe stations.' } };
export const GEN_KW = 500;
export const LOADS = { radar: 45, lights: 25, climate: 90, auto: 0 };       // autopilot doubles what the motors use
export const ITEMS = { food: 'Food', med: 'Medkits', scrap: 'Scrap', ammo: 'Bullets', shells: 'Shells', water: 'Water' };
export const PRICES = { food: 14, med: 45, scrap: 7, ammo: 2, shells: 6, fuel: .16, water: 5 };
export const WEAPONS = { bar: { name: 'Crowbar', dmg: 42, range: 2.1, rate: .55, noise: .05 }, pistol: { name: 'Pistol', dmg: 40, range: 70, rate: .24, mag: 12, use: 'ammo', load: 1.2, noise: .6 }, shotgun: { name: 'Shotgun', dmg: 24, pellets: 7, range: 26, rate: .85, mag: 5, use: 'shells', load: 1.9, noise: .9 } };
export const ZEDS = { walker: { hp: 80, v: 1.35, dmg: 9 }, runner: { hp: 60, v: 5.0, dmg: 8 }, climber: { hp: 55, v: 4.2, dmg: 8 }, brute: { hp: 320, v: 1.7, dmg: 24 } };
