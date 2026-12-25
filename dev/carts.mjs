const E = ['d1', 'd2', 'wap7', 'wap8', 'speed', 'nuke'], C = ['living', 'delivery', 'generator', 'turret', 'workshop', 'farm', 'clinic', 'battery', 'passenger'];
export default [['engines', `return g.show(${JSON.stringify(E.map((e, i) => [e, i * 5.2 - 13, 0]))},[-17,4.5,-22],[1,1.5,-3],8.5)`], ['carts', `return g.show(${JSON.stringify(C.map((e, i) => [e, i * 5.2 - 20, 0]))},[-30,8,-20],[0,1.5,0],8.5)`],
 ['cab', `return g.show([['d1',0,0]],[.35,2.95,-4.6],[-.1,2.45,-9],8)`], ['cabnight', `return g.show([['wap7',0,0]],[.35,2.95,-4.6],[-.1,2.45,-9],22)`], ['room', `return g.show([['nuke',0,0]],[.85,2.85,6.6],[.2,2.3,-2],10)`],
 ...C.map((t, i) => ['in_' + t, `return g.show([['${t}',0,0]],[${i % 2 ? .1 : -.05},2.85,7.6],[0,2.2,-1],${i % 3 ? 9.5 : 21})`])];
