const pos = `(()=>{const o=g.train.cars[1].o.doors;return o.map(d=>[d.position.z.toFixed(2),d.visible,d.children.length])})()`;
export default [['b', `g.start(0,'t','turret');await w(700);g.S.clock=10;return 1`, 1],
 ['closed', `U.f=1;U.x=0;U.z=6.3;U.y=1.2;U.yaw=1.57;U.pitch=0;U.view='first';await w(700);return [$('#prompt').textContent,S.carts[0].open,${pos}]`],
 ['push', `await hold('KeyW',1200);return ['pushed against closed door',U.f,U.x.toFixed(2)]`, 1], ['open', `U.f=1;U.x=0;U.z=6.3;U.y=1.2;U.yaw=1.57;await w(300);await tap('KeyE');await w(900);return [S.carts[0].open,${pos}]`],
 ['walkout', `await hold('KeyW',1300);return [U.f,U.u.toFixed(2)]`], ['outside', `U.f=-1;U.y=1.1;U.u=-4;U.s=g.train.cars[1].s-6.3;U.yaw=-1.57;U.pitch=0;await w(600);const a=$('#prompt').textContent;await tap('KeyE');await w(900);return [a,S.carts[0].open]`], ['pushin', `await hold('KeyW',1300);return ['walk into closed door',U.f,U.u.toFixed(2)]`],
 ['gang', `U.f=1;U.x=0;U.z=7.6;U.y=1.2;U.yaw=3.14;await w(500);return $('#prompt').textContent`],
 ['cutside', `const c=g.train.cars[2];U.f=-1;U.y=1.1;U.u=-3.2;U.s=c.s-9.05;U.yaw=-1.57;U.pitch=-.25;await w(600);const a=$('#prompt').textContent,n=S.carts.length;await hold('KeyE',3400);await w(500);return [a,n,'->',S.carts.length,'left',g.train.left.length]`],
 ['box', `g.G.mode='title';click('[data-act=sandbox]');await w(900);await tap('KeyO');await w(300);return [g.G.mode,$('#panel h2').textContent]`],
 ['boxuse', `const B=t=>[...document.querySelectorAll('#panel button')].find(b=>b.textContent===t);B('Atlas').click();await w(200);B('Farm').click();await w(200);B('Anvil').click();await w(2500);const s=g.S;return [s.engine,s.carts.length,g.train.cars.length,s.s|0,g.G.mode,s.god]`],
 ['zeds', `await tap('KeyO');await w(200);[...document.querySelectorAll('#panel button')].find(b=>b.textContent==='5 brutes').click();await w(700);return [g.play.Z.length,g.G.mode]`],
 ['pass', `g.T.addCart('passenger');await w(900);const i=g.train.cars.findIndex(c=>c.type==='passenger'),k=g.train.cars[i].o.kit;g.S.clock=34;U.view='first';U.seat=null;U.f=i;U.x=0;U.z=7;U.y=1.2;U.yaw=0;U.pitch=-.1;g.play.Z.length=0;await w(800);return [i,k?.gadgets.length]`]];
