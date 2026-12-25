// Everything between the 3D scene and the screen: HDR picture -> soft contact shadows from depth -> bloom chain and sun shafts
// -> eye adaptation -> one final pass that does edge smoothing, speed blur, film tone curve, grading, lens edge and grain together.
// Each effect is one small full-screen triangle, because the target machine has a weak integrated GPU.
import * as THREE from 'three';
import { clamp, smooth } from './config.js';

const VERT = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const LEVELS = 5;             // bloom sizes: 1/4, 1/8, 1/16, 1/32, 1/64

// Corners and creases get darker: how much of the half-ball above each point is blocked by things nearby. Half size.
// Writes [openness, distance]; the distance is negative for the train you ride on, so the speed blur leaves it alone.
const AO = /* glsl */`varying vec2 vUv; uniform highp sampler2D tDepth; uniform vec2 uPx,uK,uNF; uniform float uSpin,uSunK; uniform vec3 uL; uniform mat4 uCar[3]; uniform float uCars;
float lin(vec2 p){ return uNF.x/(uNF.y-texture2D(tDepth,p).r); }
vec3 at(vec2 p){ float z=lin(p); return vec3((p*2.-1.)*uK*z,-z); }
void main(){ vec3 P=at(vUv); float z=-P.z; float mk=1.;
 #ifdef BLUR
 if(z<.75) mk=-1.; else for(int i=0;i<3;i++){ if(float(i)>=uCars) break; vec3 q=abs((uCar[i]*vec4(P,1.)).xyz-vec3(0.,2.6,0.)); if(q.x<1.85&&q.y<2.75&&q.z<9.4) mk=-1.; }
 #endif
 if(z>140.){ gl_FragColor=vec4(1.,z*mk,0.,1.); return; }
 vec3 r=at(vUv+vec2(uPx.x,0.))-P, l=P-at(vUv-vec2(uPx.x,0.)), t=at(vUv+vec2(0.,uPx.y))-P, b=P-at(vUv-vec2(0.,uPx.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
 float R=.42+z*.022, scr=min(R/z/uK.y*.5,.16); if(scr<uPx.y*1.5){ gl_FragColor=vec4(1.,z*mk,0.,1.); return; }
 vec2 c=floor(mod(gl_FragCoord.xy,4.)); float a=mod((c.x+c.y*4.)*7.,16.)*.3927+uSpin, s=0., asp=uK.y/uK.x; P+=n*(.004+z*.0022);
 for(int i=0;i<TAPS;i++){ float k=(float(i)+.6)/float(TAPS); float g=a+float(i)*2.39996; vec3 v=at(vUv+vec2(cos(g)*asp,sin(g))*scr*k)-P; float d2=dot(v,v); float f=max(1.-d2/(R*R),0.); s+=f*max(dot(v,n)/sqrt(d2+1e-5)-.12,0.); }
 float ao=1.-min(s*2.7/float(TAPS),1.);
 /* contact shadow: a short walk toward the sun or moon. Fills the thin gap that the big shadow picture can't draw */
 if(uSunK>.02&&z<26.&&dot(n,uL)>.05){ float L=.10+z*.018, h=0., j=mod(a*1.7,1.); for(int i=0;i<CS;i++){ vec3 Q=P+uL*L*(float(i)+.4+j)/float(CS); vec2 u=Q.xy/-Q.z/uK*.5+.5; float d=-Q.z-lin(u); if(d>.004+z*.0012&&d<.10+z*.02) h=max(h,1.-float(i)/float(CS)); } ao*=1.-.55*h*uSunK*smoothstep(26.,14.,z); } gl_FragColor=vec4(mix(ao,1.,smoothstep(60.,130.,z)),z*mk,0.,1.); }`;
const AOBLUR = /* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
void main(){ vec2 c=texture2D(tMap,vUv).rg; float z=abs(c.g), s=c.r*.02, w=.02; for(int i=0;i<4;i++){ vec2 q=texture2D(tMap,vUv+vec2(i==0||i==2?-1.5:.5,i<2?-1.5:.5)*uPx).rg; float k=max(0.,1.-abs(abs(q.g)-z)/(.06+z*.06)); s+=q.r*k; w+=k; }   /* four reads between texels: exactly the 4x4 block the pattern repeats in */ gl_FragColor=vec4(s/w,c.g,0.,1.); }`;
// Scene -> 1/4. Four bilinear taps cover the whole 4x4 block, so small lights don't flicker. Soft threshold: no pops. Alpha carries how bright the place is.
const BRIGHT = /* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
void main(){ vec3 c=vec3(0.); float n=0., m=0.;
  for(int i=0;i<4;i++){ vec2 o=vec2(i==1||i==3?1.:-1., i>1?1.:-1.); vec3 s=min(texture2D(tMap,vUv+o*uPx).rgb,vec3(18.)); m+=log2(dot(s,vec3(.25,.62,.13))+.002); float w=1./(1.+max(s.r,max(s.g,s.b))*.35); c+=s*w; n+=w; }
  c/=n; float l=max(c.r,max(c.g,c.b)), k=l*l*l/(l*l*l+4.5)+.035; gl_FragColor=vec4(c*k,m*.25); }`;
const DOWN = /* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
void main(){ vec4 c=texture2D(tMap,vUv)*4.;
  c+=texture2D(tMap,vUv+uPx*vec2(-1.,-1.))+texture2D(tMap,vUv+uPx*vec2(1.,-1.))+texture2D(tMap,vUv+uPx*vec2(-1.,1.))+texture2D(tMap,vUv+uPx*vec2(1.,1.));
  gl_FragColor=c/8.; }`;
// 3x3 tent, added onto the next larger level
const UP = /* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uGain;
void main(){ vec3 c=texture2D(tMap,vUv).rgb*4.; vec2 a=vec2(uPx.x,0.), b=vec2(0.,uPx.y);
  c+=(texture2D(tMap,vUv+a).rgb+texture2D(tMap,vUv-a).rgb+texture2D(tMap,vUv+b).rgb+texture2D(tMap,vUv-b).rgb)*2.;
  c+=texture2D(tMap,vUv+a+b).rgb+texture2D(tMap,vUv+a-b).rgb+texture2D(tMap,vUv-a+b).rgb+texture2D(tMap,vUv-a-b).rgb;
  gl_FragColor=vec4(c/16.*uGain,1.); }`;
// One pixel that remembers how bright the view has been. It follows slowly, faster after a big jump, and quicker into light than into dark, like an eye.
const ADAPT = /* glsl */`varying vec2 vUv; uniform sampler2D tMap,tOld; uniform float uDt,uSet;
void main(){ float s=0., n=0.; for(int y=0;y<5;y++) for(int x=0;x<6;x++){ vec2 p=vec2((float(x)+.5)/6.,(float(y)+.5)/5.), q=p*2.-1.; float w=exp(-dot(q,q)*1.1); s+=texture2D(tMap,p).a*w; n+=w; } s/=n; float o=texture2D(tOld,vec2(.5)).r, d=s-o;
  float k=1.-exp(-uDt*(d>0.?2.6:1.3)*(1.+abs(d)*.6)); gl_FragColor=vec4(uSet>.5?s:o+d*k,0.,0.,1.); }`;
// Smear the bright sky away from the sun. Two passes of 8 taps make 64 steps; whatever stands in front of the sky cuts shafts.
const RAYS = /* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uSun; uniform float uSpan,uAspect,uFirst;
void main(){ vec2 st=(uSun-vUv)*uSpan/8.; vec2 p=vUv; vec3 c=vec3(0.); float w=1.;
  for(int i=0;i<8;i++){ vec3 s=texture2D(tMap,p).rgb; if(uFirst>.5){ float r=length((p-uSun)*vec2(uAspect,1.)); s=clamp(s-.12,0.,2.5)*exp(-r*r*6.); } c+=s*w; p+=st; }
  gl_FragColor=vec4(c/8.,1.); }`;

const FVERT = 'varying vec2 vUv; varying float vE; uniform sampler2D tEye; uniform float uKey; uniform vec2 uEye; void main(){ vUv=position.xy*.5+.5; vE=clamp(pow(uKey/exp2(texture2D(tEye,vec2(.5)).r),.55),uEye.x,uEye.y); gl_Position=vec4(position.xy,0.,1.); }';
const FINAL = /* glsl */`varying vec2 vUv; varying float vE;
uniform sampler2D tMap,tBloom,tRays,tAO,tVel,tSSR; uniform vec2 uSun,uPx,uK; uniform float uShut,uWet,uBloom,uRays,uExposure,uAspect,uSeed,uHurt,uCold,uHeat,uFade,uTime,uSat,uLow;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float lu(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); return l/(1.+l); }
// smooth stair-steps along bright-dark edges, on the raw picture
vec3 pick(vec2 uv){ vec3 m=texture2D(tMap,uv).rgb; vec2 h=uPx*.75; float a=lu(texture2D(tMap,uv-h).rgb), b=lu(texture2D(tMap,uv+vec2(h.x,-h.y)).rgb), c=lu(texture2D(tMap,uv+vec2(-h.x,h.y)).rgb), d=lu(texture2D(tMap,uv+h).rgb), e=lu(m), lo=min(e,min(min(a,b),min(c,d))), hi=max(e,max(max(a,b),max(c,d)));
  if(hi-lo<max(.02,hi*.10)) return m; vec2 t=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); t*=1./(min(abs(t.x),abs(t.y))+max((a+b+c+d)*.03,.004)); t=clamp(t,-6.,6.)*uPx;
  vec3 A=.5*(texture2D(tMap,uv-t*.1667).rgb+texture2D(tMap,uv+t*.1667).rgb), B=A*.5+.25*(texture2D(tMap,uv-t*.5).rgb+texture2D(tMap,uv+t*.5).rgb); float q=lu(B); return q<lo||q>hi?A:B; }
// film-like curve (AgX): bright things fade to white without turning neon, shadows keep some colour
vec3 film(vec3 c){ c=mat3(.842479,.0423282,.0423757,.0784336,.878469,.0784336,.0792237,.0791661,.879143)*max(c,1e-6); c=clamp((log2(c)+12.47393)/16.5,0.,1.); vec3 a=c*c, b=a*a; c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
  c=max(c,0.); c=pow(c,vec3(1.22))*1.035; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,mix(uLow,uSat,smoothstep(.0,.42,l))); return clamp(mat3(1.196879,-.0528969,-.0529716,-.0980209,1.151903,-.0980435,-.0990297,-.0989612,1.151074)*c,0.,1.); }
void main(){
  vec2 uv=vUv, q=(uv-.5)*vec2(uAspect,1.); float r2=dot(q,q); float n=hash(gl_FragCoord.xy+uSeed);
  if(uHeat>.01) uv+=vec2(sin(uv.y*60.+uTime*5.),cos(uv.x*50.+uTime*4.))*.0011*uHeat;
  #ifdef TAA
  vec3 c=texture2D(tMap,uv).rgb; { vec3 a=texture2D(tMap,uv+vec2(uPx.x,0.)).rgb,b=texture2D(tMap,uv-vec2(uPx.x,0.)).rgb,d=texture2D(tMap,uv+vec2(0.,uPx.y)).rgb,e=texture2D(tMap,uv-vec2(0.,uPx.y)).rgb; vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e))); c=clamp(c+(c*4.-a-b-d-e)*.13,lo,hi); }
  #else
  vec3 c=pick(uv);
  #endif
  #ifdef LENS
  if(r2>.16){ vec2 o=(uv-.5)*(r2-.16)*.0045; c.r=mix(c.r,texture2D(tMap,uv+o).r,.85); c.b=mix(c.b,texture2D(tMap,uv-o).b,.85); }
  #endif
  #ifdef SSR
  if(uWet>.03){ vec4 r=texture2D(tSSR,uv); c=mix(c*(1.-.22*uWet*r.a),r.rgb,r.a); }
  #endif
  #ifdef AO
  { vec2 h=uPx*1.0; vec2 s0=texture2D(tAO,uv).rg; float z=abs(s0.g);
  #ifdef BLUR
   vec2 v=texture2D(tVel,uv).rg*uShut; float vl=length(v); v*=min(1.,.045/max(vl,1e-5)); if(vl>.0014){ vec3 s=c; float w=1.; for(int i=0;i<BLUR;i++){ vec2 p=uv+v*((float(i)+n)/float(BLUR)-.5); float k=smoothstep(.15,.6,length(texture2D(tVel,p).rg*uShut)/vl); s+=texture2D(tMap,p).rgb*k; w+=k; } c=s/w; }
  #endif
   float ao=s0.r; { float s=0., w=0.; for(int i=0;i<4;i++){ vec2 p=texture2D(tAO,uv+vec2(i==0||i==2?-h.x:h.x,i<2?-h.y:h.y)).rg; float k=1./(.02+abs(abs(p.g)-z)/z); s+=p.r*k; w+=k; } ao=s/w; }
   float l=dot(c,vec3(.3,.59,.11)); ao=mix(ao,1.,smoothstep(.5,3.,l)*.8); c*=mix(vec3(ao),vec3(1.),vec3(.10,.05,.02)*(1.-ao)); }
  #endif
  c+=texture2D(tBloom,uv).rgb*uBloom; if(uRays>.002) c+=texture2D(tRays,uv).rgb*uRays;
  c=film(max(c*uExposure*vE,0.)); float l=dot(c,vec3(.25,.62,.13)); c*=mix(vec3(.96,.99,1.05),vec3(1.025,1.,.965),smoothstep(.1,.75,l));
  c*=1.-.17*smoothstep(.15,1.05,r2); vec2 e=abs(vUv-.5)*2.; float rim=pow(e.x,4.)+pow(e.y,4.);
  c=mix(c,vec3(.32,.02,.01)*(.4+l),clamp(uHurt*smoothstep(.15,1.5,rim),0.,.8));
  if(uCold>.01){ float f=smoothstep(1.5-uCold,2.2-uCold,rim+ns(vUv*vec2(uAspect,1.)*26.)*.55+ns(vUv*vec2(uAspect,1.)*70.)*.3); c=mix(c,vec3(.78,.9,1.)*(.35+.6*l),f*.7); }
  c=mix(c,vec3(.012,.012,.014),uFade); c+=(n+hash(gl_FragCoord.yx+uSeed+7.)-1.)*mix(.020,.008,l); gl_FragColor=vec4(c,1.);
}`;

// ---- where every pixel was one picture ago. The land, and each coach near you, move on their own.
const VEL = /* glsl */`uniform highp sampler2D tDepth; uniform vec2 uK,uNF,uJ; uniform mat4 uW,uC[3],uCar[3]; uniform float uCars;
float lin(vec2 p){ return uNF.x/(uNF.y-texture2D(tDepth,p).r); }
vec2 before(vec2 uv,vec2 s){ float z=lin(s); if(z<.85) return uv; vec3 P=vec3((s*2.-1.-uJ)*uK*z,-z); vec4 q=uW*vec4(P,1.);
 for(int i=0;i<3;i++){ if(float(i)>=uCars) break; vec3 b=abs((uCar[i]*vec4(P,1.)).xyz-vec3(0.,2.6,0.)); if(b.x<1.9&&b.y<2.8&&b.z<9.5){ q=uC[i]*vec4(P,1.); break; } }
 return uv+(q.xy/q.w*.5+.5)-s; }\n`;
const VELOUT = 'varying vec2 vUv;' + VEL + 'void main(){ vec2 v=vUv-before(vUv,vUv); gl_FragColor=vec4(v,lin(vUv),1.); }';
// Temporal anti-aliasing: the camera shakes by less than a pixel, and earlier pictures are moved into place and mixed in. Colours that can't belong here any more are cut off, so nothing leaves a trail.
const TAA = 'varying vec2 vUv; uniform sampler2D tMap,tOld; uniform vec2 uPx; uniform float uNew;' + VEL + /* glsl */`
vec3 enc(vec3 c){ c=max(c,0.); c/=1.+max(c.r,max(c.g,c.b)); return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); }
vec3 dec(vec3 y){ vec3 c=max(vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z),0.); return c/max(1.-max(c.r,max(c.g,c.b)),.004); }
void main(){ vec2 s=vUv; float zb=texture2D(tDepth,s).r; for(int i=0;i<4;i++){ vec2 p=vUv+uPx*vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); float z=texture2D(tDepth,p).r; if(z<zb){ zb=z; s=p; } }
 vec3 c=enc(texture2D(tMap,vUv).rgb), m=c, q=c*c; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ if(x==0&&y==0) continue; vec3 a=enc(texture2D(tMap,vUv+uPx*vec2(float(x),float(y))).rgb); m+=a; q+=a*a; }
 m/=9.; vec3 d=sqrt(max(q/9.-m*m,0.))*1.15+.0015; vec2 b=before(vUv,s); if(uNew>.5||b.x<0.||b.y<0.||b.x>1.||b.y>1.){ gl_FragColor=vec4(dec(c),1.); return; }
 vec3 o=enc(texture2D(tOld,b).rgb); o=m+(o-m)/max(1.,max(abs(o.x-m.x)/d.x,max(abs(o.y-m.y)/d.y,abs(o.z-m.z)/d.z))); float v=length((vUv-b)/uPx); gl_FragColor=vec4(dec(mix(o,c,clamp(.08+v*.012,.08,.32))),1.); }`;
// Wet ground mirrors what stands on it: a ray is followed through the depth picture. Only upward surfaces, stronger at a flat angle.
const SSR = /* glsl */`varying vec2 vUv; uniform sampler2D tMap; uniform highp sampler2D tDepth; uniform vec2 uPx,uK,uNF; uniform vec3 uUp; uniform float uWet;
float lin(vec2 p){ return uNF.x/(uNF.y-texture2D(tDepth,p).r); } vec3 at(vec2 p){ float z=lin(p); return vec3((p*2.-1.)*uK*z,-z); }
void main(){ gl_FragColor=vec4(0.); vec3 P=at(vUv); if(-P.z>90.||-P.z<.9) return; vec3 r=at(vUv+vec2(uPx.x,0.))-P,l=P-at(vUv-vec2(uPx.x,0.)),t=at(vUv+vec2(0.,uPx.y))-P,b=P-at(vUv-vec2(0.,uPx.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)); float up=dot(n,uUp); if(up<.93) return;
 n=uUp; vec3 V=normalize(P), R=reflect(V,n); float F=.03+.97*pow(1.-max(dot(-V,n),0.),5.); float st=.10+-P.z*.035, k=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 Q=P+R*st*k;
 for(int i=0;i<22;i++){ Q+=R*st; st*=1.17; if(Q.z>-.2) return; vec2 u=Q.xy/-Q.z/uK*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return; float d=-Q.z-lin(u); if(d>0.&&d<st*1.6){ vec2 e=smoothstep(0.,.12,u)*smoothstep(0.,.12,1.-u); gl_FragColor=vec4(min(texture2D(tMap,u).rgb,vec3(6.)),clamp(F*2.2,0.,.75)*uWet*e.x*e.y*smoothstep(90.,50.,-P.z)*smoothstep(.93,.98,up)); return; } } }`;

export function createPost({ renderer, scene: scene0, camera, quality }) {
  let scene = scene0;
  const low = quality === 'low', ultra = quality === 'ultra', hi = quality === 'high' || ultra, HF = THREE.HalfFloatType;
  const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
  // 11-11-10 bit floats take half the memory traffic of 16-bit RGBA, a big win here; the sky shader dithers to hide their coarser steps
  const depth = low ? null : new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), dz = low ? { resolveDepthBuffer: false } : { depthTexture: depth };
  const main = hi ? target({ depthBuffer: true, samples: ultra ? 4 : 2, ...dz }) : target({ depthBuffer: true, samples: 0, ...dz, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' });
  const NN = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, mips = Array.from({ length: LEVELS }, () => target()), rays = low ? null : [target(), target()], ao = low ? null : [target({ format: THREE.RGFormat }), target({ format: THREE.RGFormat, ...NN })], eye = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: HF, depthBuffer: false, ...NN }));

  const tri = new THREE.Mesh(new THREE.BufferGeometry(), null), triScene = new THREE.Scene(), triCam = new THREE.Camera();
  tri.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  tri.frustumCulled = false; triScene.add(tri); triScene.matrixWorldAutoUpdate = false;
  const mat = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const T = v => ({ value: v }), px = () => T(new THREE.Vector2()), D = {}; if (!low) { D.AO = ''; D.LENS = ''; } if (hi) { D.BLUR = ultra ? 12 : 8; D.SSR = ''; } const taa = !low; if (taa) D.TAA = '';
  const sun = T(new THREE.Vector2(.5, .5)), aspect = T(1), uK = px();
  const aoM = low ? null : mat(AO.replaceAll('TAPS', ultra ? '16' : hi ? '12' : '7').replaceAll('CS;', (ultra ? 12 : hi ? 9 : 5) + ';').replaceAll('(CS)', `(${ultra ? 12 : hi ? 9 : 5})`), { tDepth: T(depth), uPx: px(), uK, uNF: px(), uSpin: T(0), uSunK: T(0), uL: T(new THREE.Vector3()), uCar: T([0, 1, 2].map(() => new THREE.Matrix4())), uCars: T(0) }, { defines: hi ? { BLUR: 1 } : {} }), aoB = low ? null : mat(AOBLUR, { tMap: T(ao[0].texture), uPx: px() });
  const W4 = T(new THREE.Matrix4()), C4 = T([0, 1, 2].map(() => new THREE.Matrix4())), K4 = T([0, 1, 2].map(() => new THREE.Matrix4())), nK = T(0), J = T(new THREE.Vector2()), NF = px(), vu = { tDepth: T(depth), uK, uNF: NF, uJ: J, uW: W4, uC: C4, uCar: K4, uCars: nK };
  const hist = taa ? [target(), target()] : null, vel = hi ? target({ ...NN }) : null, ssr = hi ? target() : null, taaM = taa ? mat(TAA, { ...vu, tMap: T(main.texture), tOld: T(null), uPx: px(), uNew: T(1) }) : null, velM = hi ? mat(VELOUT, vu) : null, ssrM = hi ? mat(SSR, { tMap: T(null), tDepth: T(depth), uPx: px(), uK, uNF: NF, uUp: T(new THREE.Vector3()), uWet: T(0) }) : null;
  const bright = mat(BRIGHT, { tMap: T(main.texture), uPx: px() }), down = mat(DOWN, { tMap: T(null), uPx: px() }), adapt = mat(ADAPT, { tMap: T(mips[LEVELS - 1].texture), tOld: T(null), uDt: T(0), uSet: T(1) });
  const up = mat(UP, { tMap: T(null), uPx: px(), uGain: T(1) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const ray = mat(RAYS, { tMap: T(null), uSun: sun, uSpan: T(1), uAspect: aspect, uFirst: T(1) });
  const F = { tMap: T(main.texture), tBloom: T(mips[0].texture), tRays: T(rays ? rays[1].texture : null), tAO: T(ao ? ao[1].texture : null), tEye: T(null), uKey: T(.2), uEye: T(new THREE.Vector2(.7, 2)), uPx: px(), uK, tVel: T(vel?.texture || null), tSSR: T(ssr?.texture || null), uShut: T(.5), uWet: T(0), uSun: sun, uAspect: aspect, uBloom: T(.10), uRays: T(0), uExposure: T(1), uSeed: T(0), uHurt: T(0), uCold: T(0), uHeat: T(0), uTime: T(0), uFade: T(0), uSat: T(1.26), uLow: T(1.26) };
  const final = mat(FINAL, F, { vertexShader: FVERT, defines: D });

  let fresh = 1, hi2 = 0, jn = 0; const pV = new THREE.Matrix4(), pP = new THREE.Matrix4(), t4 = new THREE.Matrix4(), cars = new WeakMap(), hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; };
  function pass(m, to) { tri.material = m; renderer.setRenderTarget(to); renderer.render(triScene, triCam); }
  // Called often (dynamic resolution): only touches targets whose size really changed.
  function setSize(w, h, pr) {
    w = Math.max(8, Math.floor(w * pr)); h = Math.max(8, Math.floor(h * pr)); aspect.value = w / h;
    main.setSize(w, h); bright.uniforms.uPx.value.set(1 / w, 1 / h); F.uPx.value.set(1 / w, 1 / h);
    mips.forEach((m, i) => m.setSize(Math.max(2, w >> i + 2), Math.max(2, h >> i + 2)));
    rays?.forEach(r => r.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)));
    if (taa) { hist.forEach(r => r.setSize(w, h)); taaM.uniforms.uPx.value.set(1 / w, 1 / h); fresh = 1; } if (hi) { vel.setSize(w >> 1, h >> 1); ssr.setSize(w >> 1, h >> 1); ssrM.uniforms.uPx.value.set(2 / w, 2 / h); }
    if (ao) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); ao.forEach(r => r.setSize(a, b)); aoM.uniforms.uPx.value.set(1 / a, 1 / b); aoB.uniforms.uPx.value.set(1 / a, 1 / b); }
  }
  const p = new THREE.Vector3(), fwd = new THREE.Vector3(); let e = 0, n = 0;

  // look = { sunDir, sunVis, exposure, hurt, cold, heat, time, fade, cars (all coaches), near (index of the one you are at) }
  function render(dt, look) {
    const auto = renderer.autoClear, C = look.cars, i0 = look.near || 0, D = scene.userData, night = D.night ?? 0; D.car = C?.[i0]?.o.g || null; D.carO = C?.[i0]?.o || null;
    D.before?.(renderer);
    const E = camera.projectionMatrix.elements; if (taa) { jn = jn % 8 + 1; J.value.set((hal(jn, 2) - .5) * 2 / main.width, (hal(jn, 3) - .5) * 2 / main.height); E[8] -= J.value.x; E[9] -= J.value.y; }
    renderer.setRenderTarget(main); renderer.render(scene, camera); if (taa) { E[8] += J.value.x; E[9] += J.value.y; }

    renderer.autoClear = false;                 // every pass below covers its whole target
    if (ao) {
      const A = aoM.uniforms, f = camera.far, r = camera.near, t = Math.tan(camera.fov * Math.PI / 360); uK.value.set(t * camera.aspect, t); A.uNF.value.set(f * r / (f - r), f / (f - r));
      NF.value.copy(A.uNF.value); A.uSunK.value = look.sunVis > .02 ? look.sunVis : night * .35; A.uL.value.copy(look.light || look.sunDir).transformDirection(camera.matrixWorldInverse);
      let k = 0; if (fresh) { pV.copy(camera.matrixWorldInverse); pP.copy(camera.projectionMatrix); } W4.value.copy(pV).multiply(camera.matrixWorld).premultiply(pP); if (C) for (const i of [i0, i0 - 1, i0 + 1]) if (C[i]) { const m = C[i].o.g.matrixWorld, inv = K4.value[k].copy(m).invert(), old = cars.get(C[i]) || m; C4.value[k].copy(pV).multiply(old).multiply(inv).multiply(camera.matrixWorld).premultiply(pP); inv.multiply(camera.matrixWorld); if (hi) A.uCar.value[k].copy(inv); k++; } nK.value = A.uCars.value = k;
      pass(aoM, ao[0]); pass(aoB, ao[1]); if (hi) pass(velM, vel);
      taaM.uniforms.tOld.value = hist[hi2].texture; taaM.uniforms.uNew.value = fresh; hi2 ^= 1; pass(taaM, hist[hi2]); fresh = 0; const pic = hist[hi2].texture; F.tMap.value = bright.uniforms.tMap.value = pic;
      if (hi) { const w = look.wet || 0; F.uWet.value = ssrM.uniforms.uWet.value = w; if (w > .03) { ssrM.uniforms.tMap.value = pic; ssrM.uniforms.uUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); pass(ssrM, ssr); } F.uShut.value = dt ? .5 * Math.min(1.5, .0167 / dt) : 0; }
      pV.copy(camera.matrixWorldInverse); pP.copy(camera.projectionMatrix); if (C) for (const i of [i0, i0 - 1, i0 + 1]) if (C[i]) { let m = cars.get(C[i]); if (!m) cars.set(C[i], m = new THREE.Matrix4()); m.copy(C[i].o.g.matrixWorld); }
    }
    pass(bright, mips[0]);
    for (let i = 1; i < LEVELS; i++) { const s = mips[i - 1]; down.uniforms.tMap.value = s.texture; down.uniforms.uPx.value.set(1 / s.width, 1 / s.height); pass(down, mips[i]); }
    adapt.uniforms.tOld.value = eye[e].texture; adapt.uniforms.uDt.value = dt; adapt.uniforms.uSet.value = n++ < 3 ? 1 : 0; e ^= 1; pass(adapt, eye[e]); F.tEye.value = eye[e].texture; F.uLow.value = 1.26 - .46 * night; F.uKey.value = .22 - .12 * night; F.uEye.value.set(.68, 2.0 - .7 * night);

    // sun position on screen, and how much of the shafts to show
    let k = 0;
    if (rays) {
      camera.getWorldDirection(fwd); const facing = fwd.dot(look.sunDir);
      if (facing > .15 && look.sunVis > .02) {
        p.setFromMatrixPosition(camera.matrixWorld).addScaledVector(look.sunDir, 500).project(camera); sun.value.set(p.x * .5 + .5, p.y * .5 + .5);
        const out = Math.max(Math.abs(p.x), Math.abs(p.y)); k = (1 - smooth(.95, 1.6, out)) * look.sunVis * .16 * Math.min(2.2, D.rays ?? 1);
      }
      if (k > .002) {
        ray.uniforms.tMap.value = mips[0].texture; ray.uniforms.uSpan.value = .85; ray.uniforms.uFirst.value = 1; pass(ray, rays[0]);
        ray.uniforms.tMap.value = rays[0].texture; ray.uniforms.uSpan.value = .85 / 8; ray.uniforms.uFirst.value = 0; pass(ray, rays[1]);
      }
    }
    for (let i = LEVELS - 1; i > 0; i--) { const s = mips[i]; up.uniforms.tMap.value = s.texture; up.uniforms.uPx.value.set(1 / s.width, 1 / s.height); up.uniforms.uGain.value = .82; pass(up, mips[i - 1]); }

    F.uRays.value = k; F.uExposure.value = look.exposure; F.uHurt.value = look.hurt; F.uCold.value = look.cold; F.uHeat.value = look.heat; F.uFade.value = look.fade; F.uTime.value = look.time % 100; F.uSeed.value = look.time * 61 % 97;
    pass(final, null);
    renderer.autoClear = auto;
  }
  return { setSize, render, use(s) { scene = s; }, targets: { main, mips, rays, ao, eye }, uniforms: F };
}
