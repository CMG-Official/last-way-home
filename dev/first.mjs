export default [
 ['title', `await w(1800)`], ['new', `click('#go');await w(200);click('.slot .big');await w(200)`], ['cab', `$('#driver').value='Asha';$('#panel form').requestSubmit();await w(1800);return [g.G.mode,U.f]`],
 ['back', `U.f=1;U.x=.1;U.z=7;U.yaw=0;await w(500)`], ['gen', `U.f=3;U.x=.35;U.z=1.2;U.yaw=.5;U.pitch=-.12;await w(400);return $('#prompt').textContent`], ['genon', `await hold('KeyE',1100);return [S.gen]`],
 ['platform', `U.f=-1;U.s=S.s-20;U.u=-6;U.y=1.1;U.yaw=-2.6;U.pitch=0;await w(600);return [U.u,U.s-S.s,U.y]`], ['market', `U.s=g.STATIONS[0].s+22;U.u=-5;U.yaw=1.3;U.pitch=0;await w(500);return $('#prompt').textContent`],
 ['drive', `U.f=0;U.x=.3;U.z=-5.2;U.y=1.2;U.yaw=0;U.pitch=-.2;await w(300);const a=$('#prompt').textContent;await tap('KeyE');await w(300);await tap('KeyR');await w(400);return [a,U.seat,S.running]`], ['going', `key('KeyW',1);await w(1600);key('KeyW',0);for(let i=0;i<500;i++)T.step(.05);await w(1500);return [S.thr,S.spd,S.s]`]];
