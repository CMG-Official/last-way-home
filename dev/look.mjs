// the same places at different hours, to judge light and materials
const at = (s, h, x) => `Object.assign(S,{s:${s},clock:24+${h},spd:0,thr:0,on:null,hp:100});S.haz=[];g.play.Z.length=0;U.seat=null;U.roof=false;U.view='first';g.G.stormOn=0;g.G.storm=0;${x};await w(1500);return 1`;
const P = i => `U.f=-1;U.y=1.1;U.u=-4.6;U.s=g.STATIONS[${i}].s-14;U.yaw=.25;U.pitch=-.05`;
export default [['b', `g.start(0,'t','turret');await w(700);return 1`, 1],
 ['plat', `S.s=g.STATIONS[0].s+52;` + at('S.s', 9, P(0))], ['dusk', at('g.STATIONS[3].s+52', 17.8, P(3))], ['night', at('g.STATIONS[3].s+52', 22, P(3))], ['cab', at('g.STATIONS[3].s+52', 10, `U.f=0;g.play.sit('drive')`)], ['living', at('g.STATIONS[3].s+52', 10, `U.f=1;U.x=0;U.z=6;U.y=1.2;U.yaw=0;U.pitch=-.12`)],
 ['roof', at('24700', 16.5, `U.f=2;U.roof=true;U.y=4.13;U.z=0;U.x=0;U.yaw=.4;U.pitch=-.1`)], ['snow', at('41700', 11, `U.f=2;U.roof=true;U.y=4.13;U.z=0;U.x=0;U.yaw=.4;U.pitch=-.1`)],
 ['rain', at('g.STATIONS[6].s+52', 12, P(6) + `;g.G.stormOn=1;g.G.storm=1;g.G.stormT=99;g.G.wet=1`)], ['move', at('9000', 9, `S.spd=26;U.f=0;g.play.sit('drive');U.yaw=.8`)]];
