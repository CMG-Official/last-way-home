// a portrait of every engine and coach, one at a time, from the front corner at eye height
const E = ['d1', 'd2', 'wap7', 'wap8', 'speed', 'nuke'], C = ['living', 'delivery', 'generator', 'turret', 'workshop', 'farm', 'clinic', 'battery', 'passenger'];
export default [...E.map(t => [t, `return g.show([['${t}',0,0]],[-5.4,2.3,-14.2],[-.2,1.9,-5.6],15.5)`]), ...C.map(t => [t, `return g.show([['${t}',0,0]],[-6.6,2.6,-11.2],[0,1.9,-2.4],15.5)`])];
