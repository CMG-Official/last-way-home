const stat = (n) => `const a=[],big=[];let l=performance.now();for(let i=0;i<${n};i++){await new Promise(requestAnimationFrame);const q=performance.now();a.push(q-l);if(q-l>60)big.push([S.s|0,Math.round(q-l)]);l=q}const b=[...a].sort((x,y)=>x-y);return ['p50',b[${n}*.5|0].toFixed(1),'p95',b[${n}*.95|0].toFixed(1),'p99',b[${n}*.99|0].toFixed(1),'over 60ms',big.slice(0,6),`;
export default [
 ['title', `await document.fonts.ready;await w(1200);return [document.fonts.check('800 30px "Sofia Sans Condensed"')]`],
 ['begin', `g.start(0,'Asha','turret');S.clock=10;await w(500);return 1`, 1],
 ['fast', `S.money=9e4;T.setEngine('speed');T.upgrade('plough');g.train.sync(S);S.s=9600;S.haz=[];S.nextOn=99;S.spd=40;T.startEngine();S.pans=true;S.thr=1;U.f=0;g.play.sit('drive');await w(300);${stat(1100)}S.spd*3.6|0,S.s|0]`],
 ['nightrun', `S.s=16900;S.spd=15;S.clock=24+20.3;S.auto=true;S.on=null;g.play.stand();U.f=2;U.x=0;U.z=0;U.yaw=0;S.hp=100;${stat(1150)}S.spd*3.6|0,S.s|0,g.play.Z.length,S.hp|0]`],
 ['nightstop', `S.auto=false;S.thr=0;S.spd=0;S.s=17000;S.items.ammo=300;S.crew.push({name:'Pim',role:'gunner',look:3,bite:0});for(let i=0;i<10;i++)g.play.spawn(i%4?'walker':'runner',{u:-30-i*2,s:S.s-40+i*4,alert:60});const k=S.stats.kills;${stat(850)}'gunner kills',S.stats.kills-k,'hp',S.hp|0,'doors',S.carts.map(c=>c.hp|0)]`]];
