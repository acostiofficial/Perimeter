"use strict";
// THERMAL VISION: a picture of warmth. Soldiers, running engines, fires and stoves glow, whatever the light and however thick the fog.
// N puts the goggles on, J goes through the kinds of picture. Scopes and binoculars show it too when the mission allows it
// (Player start, Thermal scope). The warm things are drawn once more, alone, into a small picture (Renderer.heatMap); its colours come from materials/shaders.js

const THERM=['Night vision','White hot','Black hot','Iron','Rainbow','Red alert','Outline'];
// how warm other things are that stand on the map
const HOTT={generator:.55,stove:.85,barrelfire:1,campfire:1,fire:1,transformer:.42,dish:.2,rack:.35,racks:.35};
// where a vehicle is hot, seen from its own middle: e the engine, x the mouths of the exhaust (x, y, z, size in metres). zr zf: its tail and its nose. Without an entry: engine in front, one pipe at the back
const HOTV={apc:(r,f)=>({e:[[0,1.35,r+1.9,1.45]],x:[[0,1.25,r+.35,.8]]}),tos:(r,f)=>({e:[[0,1.35,r+1.6,1.3]],x:[[0,1.2,r+.35,.7]]}),btr:(r,f)=>({e:[[0,1.5,-2.3,1.2]],x:[[1.17,1.92,-3.1,.5],[-1.17,1.92,-3.1,.5]]}),bus:(r,f)=>({e:[[0,.95,r+.9,1.1]],x:[[-.8,.4,r+.1,.3]]}),
  heli:()=>({e:[[.4,2.65,-.2,.8],[-.4,2.65,-.2,.8]],x:[[.88,2.88,-.55,.5],[-.88,2.88,-.55,.5]]}),mi8:()=>({e:[[.42,2.95,-.3,.9],[-.42,2.95,-.3,.9]],x:[[.88,3.02,-1.05,.5],[-.88,3.02,-1.05,.5]]}),ch47:()=>({e:[[1.62,3.62,-4.1,.8],[-1.62,3.62,-4.1,.8]],x:[[1.62,3.6,-5.1,.6],[-1.62,3.6,-5.1,.6]]}),
  v22:()=>({e:[[5.64,2.9,1.1,1.2],[-5.64,2.9,1.1,1.2]],x:[[5.64,1.7,1,.7],[-5.64,1.7,1,.7]]}),jet:()=>({e:[[1.02,2.05,-5.2,1.5],[-1.02,2.05,-5.2,1.5]],x:[[1.02,2.08,-7.1,.95],[-1.02,2.08,-7.1,.95]]}),loco:()=>({e:[[0,2.5,-1.2,2.6]],x:[[0,3.95,1.4,.6]]})};
const HSN=6,HGN=96;// hot places on one thing, streaks and puffs in one picture
// hs: hot places (own measure, size), hv: how hot; ga gb: two barrels, from a to b, with their warmth and thickness
const VSH=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;uniform mat4 VP,M,IB;out vec3 w,q,l;void main(){vec4 a=M*vec4(p,1);w=a.xyz;q=mat3(M)*n;l=(IB*a).xyz;gl_Position=VP*a;}`,
FSH=`#version 300 es
precision highp float;in vec3 w,q,l;out vec4 o;uniform sampler2D D;uniform vec3 eye;uniform vec2 sz;uniform float ht;uniform int hn;uniform vec4 hs[${HSN}],ga[2],gb[2];uniform float hv[${HSN}];
void main(){float z=0.;vec2 u=gl_FragCoord.xy/sz,e=.75/sz;for(int i=0;i<4;i++)z=max(z,textureLod(D,u+vec2((i&1)==0?e.x:-e.x,i<2?e.y:-e.y),0.).r);if(gl_FragCoord.z>z+2e-6+(1.-gl_FragCoord.z)*.004)discard;vec3 n=normalize(q);float f=abs(dot(n,normalize(eye-w))),k=ht*mix(.62,1.,pow(f,.7));
  if(hn>=0){k*=.88-.22*abs(n.y);for(int i=0;i<${HSN};i++){if(i>=hn)break;vec3 d=(l-hs[i].xyz)/hs[i].w;k+=hv[i]*exp(-dot(d,d)*1.7);}for(int i=0;i<2;i++)if(ga[i].w>.01){vec3 a=ga[i].xyz,b=gb[i].xyz-a;float t=clamp(dot(l-a,b)/dot(b,b),0.,1.),r=length(l-a-b*t);k+=ga[i].w*(.35+.65*t)*(1.-smoothstep(gb[i].w,gb[i].w*1.6,r));}}
  o=vec4(min(k,1.));}`,
// what is hot and has no shape of its own: exhaust, bullets, shells, flashes. Each is a line from A to B with a thickness (A.w; below 0: always in front) and a warmth (B.w)
VSHOT=`#version 300 es
precision highp float;uniform mat4 VP;uniform vec2 sz;uniform vec4 A[${HGN}],B[${HGN}];out vec2 u;flat out vec3 g;flat out float fr;
void main(){int i=gl_InstanceID,v=gl_VertexID%6;vec2 c=vec2((v==1||v==2||v==4)?1.:-1.,(v==2||v==4||v==5)?1.:-1.);vec4 a=VP*vec4(A[i].xyz,1),b=VP*vec4(B[i].xyz,1);if(a.w<.12&&b.w<.12){gl_Position=vec4(2,2,2,1);return;}if(a.w<.12)a=mix(b,a,(b.w-.12)/(b.w-a.w));if(b.w<.12)b=mix(a,b,(a.w-.12)/(a.w-b.w));
  vec2 p=a.xy/a.w*sz*.5,q=b.xy/b.w*sz*.5,d=q-p;float l=length(d),f=length(vec3(VP[0][1],VP[1][1],VP[2][1]))*sz.y*.5*abs(A[i].w),ra=max(f/a.w,1.1),rb=max(f/b.w,1.1);d=l>1e-3?d/l:vec2(1,0);vec2 s=vec2(-d.y,d.x);bool e=c.x>0.;float r=e?rb:ra;vec2 P=(e?q+d*r:p-d*r)+s*c.y*r;vec4 k=e?b:a;u=vec2(e?l+r:-r,c.y*r);g=vec3(l,ra,rb);fr=A[i].w<0.?-B[i].w:B[i].w;gl_Position=vec4(P/sz*2.*k.w,k.z,k.w);}`,
FSHOT=`#version 300 es
precision highp float;in vec2 u;flat in vec3 g;flat in float fr;out vec4 o;uniform sampler2D D;uniform vec2 sz;
void main(){if(fr>0.&&gl_FragCoord.z>textureLod(D,gl_FragCoord.xy/sz,0.).r+(1.-gl_FragCoord.z)*.004)discard;float t=g.x>0.?clamp(u.x/g.x,0.,1.):0.,r=mix(g.y,g.z,t),d=length(vec2(u.x-clamp(u.x,0.,g.x),u.y))/r;if(d>1.)discard;o=vec4(abs(fr)*(1.-d*d)*(g.y>5.?1.-d*d:1.));}`;
// turned round: a matrix of a thing that is only moved, turned and made larger
const hotBack=M=>{const s=M[0]*M[0]+M[1]*M[1]+M[2]*M[2]||1,I=new Float32Array(16);for(let r=0;r<3;r++)for(let c=0;c<3;c++)I[c*4+r]=M[r*4+c]/s;for(let r=0;r<3;r++)I[12+r]=-(I[r]*M[12]+I[4+r]*M[13]+I[8+r]*M[14]);I[15]=1;return I};
Object.assign(Renderer.prototype,{
  heatMap(S){const L=this.hotL,gl=this.gl;this.hotL=null;if(!S.tv)return null;if(!this.pHT){this.pHT=this.prog(VSH,FSH);this.pHG=this.prog(VSHOT,FSHOT)}if(!this.ready(this.pHT))return null;const w=Math.max(16,this.W>>1),h=Math.max(16,this.H>>1),k=w+'x'+h;let T=this.htT;if(!T||T.k!==k){if(T){gl.deleteTexture(T.t);gl.deleteFramebuffer(T.f)}T=this.htT=Object.assign(this.target({all:[]},w,h,gl.RGBA8,gl.UNSIGNED_BYTE),{k})}
    gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);const Q=this.hotS;this.hotS=null;if(!L?.length&&!Q?.length)return T;gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);gl.depthRange(.06,1);let u=this.pHT.u,last=null;gl.useProgram(this.pHT.p);const VP=S.thN&&this.VP0||this.VP;gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform3fv(u.eye,S.eye);gl.uniform2f(u.sz,w,h);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.main.d);gl.uniform1i(u.D,0);
    gl.uniform1i(u.hn,-1);for(const[m,M,t,V]of L||[]){if(!m.vao||t<=0)continue;if((V||null)!==last){last=V||null;gl.uniform1i(u.hn,V?V.hs.length/4:-1);if(V){gl.uniformMatrix4fv(u.IB,false,V.IB);gl.uniform4fv(u.hs,V.hs);gl.uniform1fv(u.hv,V.hv);gl.uniform4fv(u.ga,V.ga);gl.uniform4fv(u.gb,V.gb)}}gl.uniformMatrix4fv(u.M,false,M);gl.uniform1f(u.ht,t);gl.bindVertexArray(m.vao);if(m.ix)gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0);else gl.drawArrays(gl.TRIANGLES,0,m.n)}
    if(Q?.length&&this.pHG&&this.ready(this.pHG)){u=this.pHG.u;const n=Math.min(HGN,Q.length),a=this.hgA||(this.hgA=new Float32Array(HGN*4)),b=this.hgB||(this.hgB=new Float32Array(HGN*4));for(let i=0;i<n;i++){const q=Q[Q.length-n+i];a.set(q[0],i*4);a[i*4+3]=q[2];b.set(q[1],i*4);b[i*4+3]=q[3]}gl.useProgram(this.pHG.p);gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform2f(u.sz,w,h);gl.uniform1i(u.D,0);gl.uniform4fv(u.A,a);gl.uniform4fv(u.B,b);gl.bindVertexArray(this.eV);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);this.hgN=n}
    gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);gl.depthRange(0,1);gl.bindVertexArray(null);return T},
  // how far warmth is seen, in metres
  heatFar(S){return Math.max(Math.min(this.far_>0&&this.far_<1e8?this.far_*.92:6e3,2.2/Math.max((S.tv&&S.fogD)||S.env.fogD||1e-5,1e-5)),60)},
  heatU(u,S,T){const gl=this.gl,v=S.tv,sg=this.heatFar(S);gl.uniform4f(u.tv,...(v&&T?[v[0]+(S.thN?10:S.thT?20:0),v[1],1/sg,1/(this.P[5]||1.7)]:[0,0,0,0]));gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,T?T.t:this.nB);gl.uniform1i(u.HT,7);if(u.TW!==undefined){gl.activeTexture(gl.TEXTURE0+13);gl.bindTexture(gl.TEXTURE_2D,S.thT&&this.set.thw?this.set.thw.t:this.nB);gl.uniform1i(u.TW,13)}this.thSh=v&&v[0]?.25:1;if(u.scp)this.aroundU(u);gl.activeTexture(gl.TEXTURE0)}
});
// what of a soldier is warm: skin most, thick clothes and boots less, the weapon hardly
const warmParts=X=>{if(X.warm)return;X.warm=1;const K=[[/gun|fist0/,.3],[/head|hand|face|fist/,1],[/foot|boot/,.5],[/shin/,.72],[/thigh/,.82],[/hip/,.84],[/chest/,.88],[/arm|elbow/,.88],[/nvg|helm|up|down|hood|mask/,.6]],go=(o,n,d)=>{if(!o||typeof o!=='object'||d>4)return;if(o.vao){const k=K.find(q=>q[0].test(n));o.hk=k?k[1]:.85;return}for(const k of Object.keys(o)){const e=Object.getOwnPropertyDescriptor(o,k);if(e&&'value'in e)go(e.value,/^\d+$/.test(k)||k==='V'||k==='m'?n:k.toLowerCase(),d+1)}};for(const S of[X.body,X.bodyLo,X.hero,X.heroLo])go(S,'',0);if(X.gun?.shell)X.gun.shell.hk=1};
Object.assign(Play.prototype,{
  vis:0,/* oth, the picture in the scope: weapons/scope-thermal.js */
  // may the scope and the binoculars show warmth? Only when the mission says so
  heatScope(){return!!this.kit_?.ts},heatGog(){return this.kit_?.tg!==false},
  optic(){const p=this.p;return!this.uav&&(this.sc||p.b01>.55)?this.heatScope()?2:1:0},
  visNext(d=1){if(this.p.dead||this.map||this.state!=='run')return;const U=this.uav;if(U&&!this.nanoHand(U)){U.tv=((U.tv||0)+1)%THERM.length;if(U.tv)U.nv=true;this.fx('beep',{v:.4});return}const o=this.optic();if(o===2){this.oth=(this.oth+1)%THERM.length;this.fx('beep',{v:.35});this.say(this.oth?'Thermal scope: '+THERM[this.oth].toLowerCase():'Clear glass',1.4);return}if(o===1){this.say('This scope has no thermal picture',1.6);return}
    if(!this.heatGog()){this.say('Your goggles only have night vision',1.6);return}if(!this.nvOn)this.goggles();this.vis=(this.vis+d+THERM.length)%THERM.length;this.fx('beep',{v:.35});this.say(this.vis?'Thermal: '+THERM[this.vis].toLowerCase():'Night vision',1.4)},
  heatGain(){return [1.1,.72,.40][kindOf(this.w.M)]/Math.max(this.nightLum(),.05)},
  // is a picture of warmth on now?
  hotOn(){return!!(this.vis&&this.nvOn||this.oth&&this.optic()===2||this.uav?.tv)},
  // THE WARMTH OF A VEHICLE: the engine needs half a minute to get hot and several minutes to cool down, wheels and tracks warm up on the way, barrels when they fire
  hotV(r){const t=this.time,b=r.b,D=r.D||{},on=!!(r.lift||r.on||Math.abs(r.v||0)>.3||!r.idle&&!(r instanceof Ride)),h=r.hot_||(r.hot_={t,e:on?.8:0,w:0,b:0,m:0});const d=clamp(t-h.t,0,30);h.t=t;const to=(v,g,s)=>g+(v-g)*Math.exp(-d/s);h.e=to(h.e,on?1:0,on?14:150);h.w=to(h.w,Math.min(1,Math.abs(r.v||0)/9),r.v?18:90);h.b=to(h.b,0,24);h.m=to(h.m,0,14);h.on=on;
    let P=r.T.hotP;if(!P){const H=hullOf(r.T),zr=H.z-H.L,zf=H.z+H.L,f=HOTV[b.t]||(D.jet?HOTV.jet:0);P=r.T.hotP=f?f(zr,zf):{e:[[0,1.05,zf-.7,D.hv?1.6:1.15]],x:[[-H.W*.55,.45,zr+.05,.32]]}}
    const L=[],k=[],th=D.jet?.35+.65*(r.thr||0):1;for(const q of P.e){L.push(...q);k.push(.62*h.e)}for(const q of P.x){L.push(...q);k.push(.95*h.e*th)}const V=h.V||(h.V={ga:new Float32Array(8),gb:new Float32Array(8)});V.hs=new Float32Array(L.slice(0,HSN*4));V.hv=new Float32Array(k.slice(0,HSN));V.IB=hotBack(b._m);V.ga.fill(0);V.gb.fill(0);
    if(D.tank){V.ga.set([...r.barrelAt(2.2),h.b],0);V.gb.set([...r.barrelAt(TK.len),.17],0);V.ga.set([...r.mgAt(.25),h.m],4);V.gb.set([...r.mgAt(TK.ml),.07],4)}else if(D.gun&&r.muzzle){const m=r.muzzle();V.ga.set([m[0],m[1],m[2]-.9,h.m],0);V.gb.set([...m,.09],0)}V.b=.10+.07*h.e;V.w=.10+.30*h.w;return V},
  // the engines, fires and stoves, and everything hot that flies
  heatThings(R,w,e){const t=this.time,far=700,dt=clamp(t-(this.hotT??t),0,.2),S=this.hotG||(this.hotG=[]);this.hotT=t;const put=(o,k,V)=>{const T=need(o.t),M=o._m||w.mat(o);if(!R.sees(o.x,(o._y||0)+1,o.z,(T.rad||3)+2))return;for(const m of T.parts||[])if(m)(R.hotL||(R.hotL=[])).push([m,M,k,V])},puff=(p,v,s,k,T,g=1)=>{if(S.length<260)S.push({p:[...p],v,s,k,T,t:0,g})};
    for(const r of[...this.rovers,...this.rides]){if(r.out&&!r.lift||r.fall)continue;const d=Math.hypot(r.x-e[0],r.z-e[2]);if(d>far)continue;const V=this.hotV(r),h=r.hot_;if(r.flash>0&&r.muz)puff(r.muz,[0,0,0],r.rc>.9?1.1:.3,1,.07,0);
      // the gases: they leave fast, rise and thin out
      if(h.on&&h.e>.1&&d<260){const M=r.b._m,jet=r.D?.jet,air=r.fly;h.x=(h.x||0)+dt*(jet?26:air?20:14);const n=Math.min(6,h.x|0);h.x-=n;for(let i=0;i<n;i++)for(const q of r.T.hotP.x){const m=mpt(M,q),s=Math.sin(r.h),c=Math.cos(r.h),go=jet?14+30*(r.thr||0):air?6:r.D.belt?3.2:1.7;puff([m[0]+rnd(-.08,.08),m[1]+rnd(-.06,.06),m[2]+rnd(-.08,.08)],[-s*go*rnd(.8,1.1)+(r.vx??s*(r.v||0))*.35,rnd(.3,1),-c*go*rnd(.8,1.1)+(r.vz??c*(r.v||0))*.35],q[3]*.55,.62*h.e,jet?.5:rnd(.8,1.5),jet?1.2:1)}}}
    for(const T of w.trains||[])for(const c of T.cars)if(c.t==='tr_loco'&&!c._gone&&Math.hypot(c.x-e[0],c.z-e[2])<far){const P=HOTV.loco();put(c,.14,{hs:new Float32Array([...P.e[0],...P.x[0]]),hv:new Float32Array([.5,.9]),IB:hotBack(c._m),ga:new Float32Array(8),gb:new Float32Array(8)})}
    for(const o of w.M.obj){const k=HOTT[o.t];if(k&&!o._gone&&Math.hypot(o.x-e[0],o.z-e[2])<260)put(o,k)}for(const o of w.ex)if(o._wk&&Math.hypot(o.x-e[0],o.z-e[2])<far){o._wt??=t;put(o,Math.max(.14,.85*Math.exp(-(t-o._wt)/110)))}
    // bullets and shells: streaks of light that you can follow with your eye
    const O=[],W=w.env.wnd,wx=W[0]*W[2]*.5,wz=W[1]*W[2]*.5;for(const b of this.hotB||[]){b.s+=dt*b.v;const a=Math.max(0,b.s-b.l),z=Math.min(b.L,b.s);if(a<b.L&&(!b.far||z>25))O.push([v3.add(b.a,b.d,b.far?Math.max(25,a):a),v3.add(b.a,b.d,z),b.w,1]);b.f-=dt/.38;if(b.f>0){const n_=b.far?25:Math.min(2,b.L*.1);if(z>n_)O.push([v3.add(b.a,b.d,n_),v3.add(b.a,b.d,z),b.w*.7,.26*b.f])};if(b.s>=b.L&&!b.hit){b.hit=1;puff(v3.add(b.a,b.d,b.L-.05),[0,.2,0],b.w*6,.8,.55,.4)}}this.hotB=(this.hotB||[]).filter(b=>b.s-b.l<b.L||b.f>0);
    for(const r of this.rockets||[]){const l=r.shell?6:3;O.push([r.p,v3.add(r.p,r.d,-l),r.shell?.13:.10,1]);O.push([r.p,r.p,r.shell?.22:.34,1]);if(dt>0)puff(v3.add(r.p,r.d,-l*rnd(.3,1)),[r.d[0]*2,rnd(.1,.5),r.d[2]*2],r.shell?.2:.45,r.shell?.4:.75,r.shell?.45:1.2,.8)}
    for(const s of S){s.t+=dt;const f=s.t/s.T,q=Math.exp(-dt*1.7);s.p[0]+=(s.v[0]+wx*Math.min(1,s.t))*dt;s.p[1]+=(s.v[1]+.5*s.g)*dt;s.p[2]+=(s.v[2]+wz*Math.min(1,s.t))*dt;s.v[0]*=q;s.v[2]*=q;if(f<1)O.push([s.p,s.p,s.s*(1+s.g*2.1*f),s.k*(1-f)**1.6])}this.hotG=S.filter(s=>s.t<s.T);
    // the barrel in your own hands
    const g=this.hotM||0;if(g>.03){this.hotM=g*Math.exp(-dt/7);if(this.muz&&!this.p.ride&&!this.uav&&!this.sc&&!(GUNS[this.p.gun]?.scope&&this.p.z01>.05)){/* through a scope your own weapon is not in the picture, so its warmth is not either */const f=[Math.sin(this.p.h)*Math.cos(this.p.pitch),Math.sin(this.p.pitch),Math.cos(this.p.h)*Math.cos(this.p.pitch)];O.push([this.muz,v3.add(this.muz,f,-.30),-.016,Math.min(.9,g)])}}
    R.hotS=O},
  // a bullet on its way. w: thickness
  hotShot(a,b,w=.022){if(!this.hotOn())return;const d=v3.sub(b,a),L=Math.hypot(...d);if(L<2)return;(this.hotB||(this.hotB=[])).push({a:[...a],d:v3.mul(d,1/L),L,s:4,l:9,v:460,w,f:1,far:this.sc?1:0});if(this.hotB.length>40)this.hotB.shift()}
});
// a vehicle is drawn into the picture of warmth as it is drawn for the eye: with its turret turned, its gun raised and its wheels where they are
{const D=Rover.prototype.draw;Rover.prototype.draw=function(R,cast){if(cast||!this.G.hotOn?.())return D.call(this,R,cast);const V=this.G.hotV(this);R.hotV=V;R.heat=1;try{return D.call(this,R,cast)}finally{R.heat=0;R.hotV=null}};
  const mv=moving;moving=function(id){const q=mv(id);if(q&&!q.hw){q.hw=1;for(const l of q)for(const s of l.subs)if(s.mesh&&(s.name==='w'||s.name.startsWith('trk')))s.mesh.hw=1}return q};
  const P=Play.prototype,{volley,tracer,shoot}=P,S=Rover.prototype.shell;
  P.volley=function(m,d,r){if(r){const h=r.hot_;if(h)h.m=Math.min(1,h.m+.05)}return volley.call(this,m,d,r)};
  P.tracer=function(a,b,...q){this.hotShot(a,b);return tracer.call(this,a,b,...q)};
  P.shoot=function(...a){const n=this.p.ammo[this.p.gun],r=shoot.apply(this,a);if(this.p.ammo[this.p.gun]<n)this.hotM=Math.min(1,(this.hotM||0)+(GUNS[this.p.gun].sil?.05:.07));return r};
  if(S)Rover.prototype.shell=function(...a){const r=S.apply(this,a);const h=this.hot_;if(h)h.b=Math.min(1,h.b+.45);return r}}
{const P=Play.prototype,{nightEye,droneEye,goggles}=P;
  P.nightEye=function(){const z=nightEye.call(this);if(this.optic()===2&&this.oth)return{...z,md:5,gn:1,nvS:0,tv:[this.oth,this.heatGain(),0,0]};if(z.md===4&&this.vis&&this.heatGog())z.tv=[this.vis,this.heatGain(),0,0];return z};
  P.droneEye=function(){const U=this.uav;return U.tv&&!this.nanoHand(U)?{md:5,gn:1,tv:[U.tv,this.heatGain(),0,0]}:droneEye.call(this)};
  // with a thermal scope before your eye N switches the scope and not the goggles
  P.goggles=function(){if(this.optic()===2&&!this.nvOn){this.oth=this.oth?0:this.othL||1;if(this.oth)this.othL=this.oth;this.fx('beep',{v:.35});this.say(this.oth?'Thermal scope: '+THERM[this.oth].toLowerCase():'Clear glass',1.4);return}return goggles.call(this)}}
{const A=App.prototype,{pkey}=A;A.pkey=function(e){const P=this.play;if(P&&!this.paused&&!P.map&&e.code==='KeyJ'&&!e.ctrlKey&&!e.metaKey){if(!e.repeat)P.visNext(e.shiftKey?-1:1);return}return pkey.call(this,e)}}
