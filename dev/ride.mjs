const go = (s, hour, x = '') => `Object.assign(S,{s:${s},spd:17,thr:.8,auto:false,clock:24+${hour},hp:100,hunger:90,running:true,fuel:900,ehp:100,on:null,over:false,trans:[],lane:0,want:0});S.haz=[];g.play.Z.length=0;U.roof=false;U.f=0;U.seat=null;g.play.sit('drive');${x}`;
export default [
 ['begin', `g.start(0,'Asha','battery');S.gen=true;T.startEngine();await w(500);return g.G.mode`, 1],
 ['perf', go(1500, 9) + `const a=[];let l=performance.now();for(let i=0;i<420;i++){await new Promise(requestAnimationFrame);const n=performance.now();a.push(n-l);l=n}a.sort((x,y)=>x-y);return ['p50',a[210].toFixed(1),'p95',a[399].toFixed(1),'max',a[419].toFixed(0),S.s|0]`],
 ['horde', go(8300, 17.2, `S.haz=[{id:901,s:8420,lane:0,type:'horde',n:18}];`) + `await w(4200);const p=g.play.Z.length;return [S.s|0,p]`],
 ['rammed', `const e=S.ehp;await w(5000);return [S.s|0,e,'->',S.ehp,S.stats.kills,S.haz.length]`],
 ['wreckhit', go(8300, 11, `S.haz=[{id:902,s:8380,lane:0,type:'wreck',n:0}];`) + `await w(5600);return [S.s|0,S.ehp|0,S.hp|0,S.spd.toFixed(1),S.haz.length]`],
 ['rubble', go(8300, 11, `S.haz=[{id:903,s:8340,lane:0,type:'rubble',n:0}];S.spd=0;S.thr=0;S.s=8332;`) + `await w(400);g.play.stand();U.f=-1;U.u=-1.8;U.s=8336;U.y=-.5;U.yaw=-.5;U.pitch=-.35;await w(500);return $('#prompt').textContent`],
 ['cleared', `await hold('KeyE',6600);await w(300);return [S.haz.length]`],
 ['switch', go(8600, 11, `S.haz=[{id:904,s:9100,lane:0,type:'wreck',n:0}];`) + `await tap('KeyD');const t=$('#drive').textContent;let q=0;while(S.trans.length===0&&q++<200)await w(50);await w(2500);return [t.slice(0,90),S.want,T.uAt(S.s).toFixed(1)]`],
 ['oncoming', go(10300, 21.5) + `S.on={s:10620,len:110,v:15,lane:1,k:1};await w(5200);return [S.on?.s|0,S.s|0]`],
 ['crash', go(10300, 9) + `S.on={s:10500,len:110,v:15,lane:0,k:1};await w(9000);return [S.over,S.ehp|0,g.G.mode,$('#end h2').textContent]`],
];
