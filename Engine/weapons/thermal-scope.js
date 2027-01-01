"use strict";
// THERMAL SCOPES are devices of their own: a rubber eyecup, a black housing with vents, a battery cap, a power button with a red sign, a knob, a box on top with two windows, a broad ribbed ring and in front the
// glass of germanium that shimmers green, violet and gold. Every scope that has thermal (weapons/scope-thermal.js) looks like this, large ones a little larger. They are never painted in camouflage.
// THE RED LASER shines out of the left window of the box. Y switches it on and off, on a phone the button behind the three dots, on a gamepad right on the cross while you look through the scope. While it is on there is no
// cross anywhere: the red dot shows where the round goes. At night and in mist you see the whole beam, in sunlight hardly more than a thread
const THSIZE=s=>s.max>=20?1.12:s.max>=12?1.05:1,THLAS=[-.0080,.0380,.1632];
// glass off the middle of the weapon, or in another colour. 0x1010b0: germanium (lens_ in materials/shaders.js)
function lensAt(m,X,y,z,R,d,h,col=0x101014){m.use(col,{mt:MT.LENS});const N=Mesh.lod?10:32,K=Mesh.lod?2:5,p=(t,k)=>[X+Math.cos(t)*R*k,y+Math.sin(t)*R*k,z+d*h*(1-k*k)],n=(t,k)=>v3.norm([Math.cos(t)*k*.27,Math.sin(t)*k*.27,d]);for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i/N*6.28318,b=(i+1)/N*6.28318,k=j/K,q=(j+1)/K;m.face(j?[p(a,k),p(b,k),p(b,q),p(a,q)]:[p(a,0),p(b,q),p(a,q)],j?[n(a,k),n(b,k),n(b,q),n(a,q)]:[n(a,0),n(b,q),n(a,q)],col)}}
function thermalScope(m,gun,s){const[z,y,b]=SMOUNT[gun],f=THSIZE(s),Z=q=>z+q*f,K=0x1d1e20,D=0x111213,P={mt:MT.POLY},G={mt:MT.GUN},T=(a,o={})=>tubeZ(m,a.map(([q,R])=>[Z(q),R]),{y,col:K,seg:44,cap:0,mt:MT.POLY,...o}),
    side=(s,x0,x1,y0,z0,y1,z1,c,o)=>m.box(Math.min(s*x0,s*x1),y0,z0,Math.max(s*x0,s*x1),y1,z1,c,o);
  // the eyecup: soft rubber, wide at the eye, with folds
  T([[0,.0225],[.0008,.0250],[.0028,.0268],[.0060,.0263],[.0120,.0234],[.0160,.0216],[.0175,.0203],[.0200,.0213],[.0215,.0200],[.0240,.0209],[.0255,.0196],[.0300,.0193]],{col:0x0d0e0f});bore(m,y,Z(0),Z(.014),.0225,.0176,0x050506);lens(m,y,Z(.0135),.0179,-1,.0020);
  T([[.0295,.0190],[.0405,.0190],[.0412,.0182],[.0640,.0182]]);gripRing(m,[0,y,Z(.0425)],2,.0125*f,.0192,.0206,40,D);
  // the housing, and a wider block in front of it
  const a=Z(.060),c=Z(.150),d=Z(.117);m.extrude([[a,y-.017],[a,y+.0155],[a+.008,y+.0235],[c-.004,y+.0235],[c,y+.0195],[c,y-.0200],[c-.005,y-.0250],[a+.009,y-.0250]],-.0232,.0232,.0046,K,P);
  m.extrude([[d,y-.0225],[d,y+.0215],[d+.005,y+.0262],[c+.003,y+.0262],[c+.006,y+.0230],[c+.006,y-.0225],[c+.002,y-.0270],[d+.005,y-.0270]],-.0256,.0256,.0042,0x191a1c,P);
  const k=Z(.0830),pb=Z(.1060),yk=y-.0070;
  for(const s of[-1,1]){// vents, the cap of the battery, the power button with its sign
    if(!Mesh.lod)for(let i=0;i<3;i++){const e=Z(.070)+i*.0135*f,x=[s*.0226,s*.0237].sort((p,q)=>p-q);m.extrude([[e,y+.0080],[e+.0088,y+.0080],[e+.0126,y+.0158],[e+.0038,y+.0158]],x[0],x[1],.0003,0x040405,P)}
    m.tube([[s*.0220,yk,k],[s*.0325,yk,k]],.0122,Mesh.lod?10:34,K,{mt:MT.POLY,cap:0});if(!Mesh.lod)gripRing(m,[s>0?.0252:-.0316,yk,k],0,.0064,.0122,.0130,34,D);lid(m,[s*.0325,yk,k],0,s,.0122,D,P);
    side(s,.0222,.0256,y-.0165,pb-.0078,y+.0035,pb+.0078,D,{mt:MT.POLY,bv:.0014});side(s,.0250,.0266,y-.0135,pb-.0056,y+.0005,pb+.0056,0x1a1b1d,{mt:MT.POLY,bv:.0009});
    if(!Mesh.lod){const r=.0031,yc=y-.0067,o={lit:0,bv:0};for(let i=2;i<15;i++){const t=i/16*6.28318,u=Math.sin(t)*r,v=Math.cos(t)*r;side(s,.0265,.0269,yc+v-.00055,pb+u-.00065,yc+v+.00055,pb+u+.00065,0xff2a1c,o)}side(s,.0265,.0269,yc+.0006,pb-.0005,yc+.0044,pb+.0005,0xff2a1c,o);
      for(const v of[-.0185,.0185])screw(m,[s*.0256,y+v,c-.002],0,s,.0020)}}
  // the knob on top
  const t=Z(.0780);m.tube([[0,y+.0225,t],[0,y+.0295,t]],.0098,30,K,{mt:MT.POLY,cap:0});gripRing(m,[0,y+.0290,t],1,.0085,.0100,.0109,30,D);lid(m,[0,y+.0375,t],1,1,.0100,K,P);
  // the box with the laser (left window) and the eye that measures (right window)
  const q=Z(.160),e=Z(.121),yl=y+THLAS[1];m.extrude([[e,y+.0240],[e,y+.0445],[e+.0065,y+.0520],[q-.0030,y+.0520],[q,y+.0490],[q,y+.0240]],-.0172,.0172,.0030,K,P);m.box(-.0102,y+.0516,e+.0110,.0102,y+.0534,q-.0070,D,{mt:MT.POLY,bv:.0008});
  for(const x of[-.0080,.0080]){tubeZ(m,[[q-.0020,.0068,x,yl],[q+.0022,.0068,x,yl],[q+.0027,.0060,x,yl]],{seg:26,col:D,mt:MT.POLY,cap:0});lid(m,[x,yl,q+.0004],2,1,.0062,0x040405,P);lensAt(m,x,yl,q+.0016,.0059,1,.0007)}
  if(!Mesh.lod)for(const x of[-.0145,.0145])screw(m,[x,y+.0475,q],2,1,.0014);
  // the objective: broad ribbed ring, two collars, a deep shade and the shimmering glass
  T([[.152,.0238],[.1595,.0238]],{col:D});gripRing(m,[0,y,Z(.1585)],2,.0295*f,.0237*f,.0255*f,30,D);const R=v=>v*f;T([[.1875,R(.0244)],[.1885,R(.0258)],[.1965,R(.0258)],[.1973,R(.0246)],[.2050,R(.0246)],[.2058,R(.0262)],[.2140,R(.0262)],[.2152,R(.0253)],[.2158,R(.0237)]],{col:0x151617});
  bore(m,y,Z(.2158),Z(.196),R(.0237),R(.0206),0x050506);lensAt(m,0,y,Z(.1965),R(.0208),1,.0034,0x1010b0);
  // the foot on the rail, with its clamp and two nuts
  const g0=Z(.078),g1=Z(.140);m.extrude([[g0,y-.0235],[g1,y-.0235],[g1+.004,b+.005],[g1+.004,b-.004],[g0-.004,b-.004],[g0-.004,b+.005]],-.0116,.0116,.0014,0x1a1b1d,G);m.box(-.0144,b-.0068,g0-.0035,.0144,b+.0018,g1+.0035,0x1a1b1d,{mt:MT.GUN,bv:.0016});
  for(const v of[lerp(g0,g1,.22),lerp(g0,g1,.78)]){m.tube([[.0140,b-.0022,v],[.0188,b-.0022,v]],.0042,6,0x3a3c3e,{mt:MT.STEEL,cap:.1});screw(m,[-.0144,b-.0022,v],0,-1,.0030)}
  if(gun==='svd')svdMount(m,y-.0235+.012,g0,g1)}

// ---- the beam and the dot. Vertices 0 to 5: the beam, always turned to your eye; 6 to 11: the dot
const VLAS=`#version 300 es
precision highp float;uniform mat4 VP;uniform vec3 A,B,eye,X,Y;uniform vec4 k;out vec2 u;flat out float m;out float l;
void main(){int i=gl_VertexID%6;float s=(i==1||i==2||i==4)?1.:-1.,t=(i==2||i==4||i==5)?1.:0.;
 if(gl_VertexID<6){vec3 P=mix(A,B,t),d=B-A,c=cross(d,P-eye);float r=length(P-eye);P+=c/max(length(c),1e-6)*s*max(.011,r*k.x*4.2);u=vec2(s,t);m=0.;l=length(d)*t;gl_Position=VP*vec4(P,1);return;}
 float r=length(B-eye),z=max(.060,r*k.x*11.);vec3 P=B+(eye-B)/max(r,.01)*min(.35,.03+r*.008);P+=X*s*z+Y*(t*2.-1.)*z;u=vec2(s,t*2.-1.);m=1.;l=r;gl_Position=k.y>.5?VP*vec4(P,1):vec4(2,2,2,1);}`;
const FLAS=`#version 300 es
precision highp float;in vec2 u;flat in float m;in float l;out vec4 o;uniform vec4 k,pa;uniform vec2 w;
float h1(float x){return fract(sin(x*91.7)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
// drops, flakes and motes that cross the beam: each lights up red for a moment. l: how far along, s: one in so many metres, v: how often a second, d: how many of the places are taken, z: how long the spark is
float spark(float l,float s,float v,float d,float z){float r=0.;z=max(z,l*.004);for(int j=0;j<2;j++){float J=float(j),q=l/s+J*.5,i=floor(q),f=fract(q),t=w.x*v+h1(i+J*57.)*9.,n=floor(t),a=h1(i*1.37+n*7.31+J*3.1);if(a<d){float e=(f-h1(i+n*2.17)*.7-.15)*s/z;r+=exp(-e*e)*sin(3.1416*fract(t))*(.4+.6*h1(i*3.1+n));}}return r;}
void main(){vec3 c;if(m<.5){float x=u.x*u.x,d=.72+.45*n1(l*2.3-w.x*.9)*n1(l*.37+w.x*.3);c=(vec3(5.5,.60,.42)*exp(-x*26.)+vec3(1.9,.06,.03)*exp(-x*4.2)*.34*(1.-smoothstep(.6,1.,x)))*k.z*d*exp(-l*w.y*.5);if(pa.x+pa.y+pa.z>0.)c+=(vec3(9.,1.5,1.)*exp(-x*16.)+vec3(2.2,.10,.06)*exp(-x*3.5)*(1.-smoothstep(.6,1.,x)))*(pa.x*spark(l,.30,15.,.55,.014)+pa.y*spark(l,.26,2.6,.60,.020)+pa.z*spark(l,.42,.6,.40,.007))*exp(-l*.03);}
 else{float r=length(u);if(r>1.)discard;c=(vec3(9.,3.2,2.6)*exp(-r*r*150.)+vec3(6.5,.30,.16)*exp(-r*r*42.)+vec3(1.5,.03,.02)*exp(-r*4.6)*.55*(1.-smoothstep(.6,1.,r)))*k.w*exp(-l*w.y*.5);}
 // where warmth is drawn the light of a laser would not be seen at all; the device shows it to you
 if(k.y>1.5||k.y<-.5)c=vec3(dot(c,vec3(.16)));o=vec4(c,0);}`;
{const P=Play.prototype,A=App.prototype,R=Renderer.prototype,{seenIn}=P,{hud,pkey}=A,{splash}=R;let on=LS.get('laser')?1:0;
  // does this scope have thermal, and so the whole device?
  P.scopeWarm=function(g,s){if(!s||s.pip||s.none||!SMOUNT[g])return false;const h=this.att_?.[g]?.h?.[s.id];return h===undefined?!!this.kit_?.ts:h>0};
  P.hasLaser=function(){const g=this.p.gun;return!!GUNS[g]?.scope&&this.scopeWarm(g,SCOPES.find(s=>s.id===this.scopeId()))};
  P.laserLit=function(){const p=this.p;return!!on&&!p.ride&&!p.dead&&!this.uav&&!this.bino&&!this.zip&&!this.map&&!this.nest&&this.hasLaser()};
  P.turnLaser=function(){if(!this.hasLaser()){this.say('Only thermal scopes have a laser',1.6);return}on=on?0:1;LS.set('laser',on);this.fx('beep',{v:.35,rate:on?1.5:1.1});this.say(on?'Laser on':'Laser off',1.2)};
  A.pkey=function(e){const G=this.play;if(G&&!this.paused&&!G.map&&!G.p.dead&&G.state==='run'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!G.uav&&!G.p.ride&&!G.zip&&!G.bino&&!G.radio&&e.code==='KeyY'){if(!e.repeat)G.turnLaser();return}return pkey.call(this,e)};
  // no cross in the middle of the screen while the dot is there
  A.hud=function(...a){const r=hud.apply(this,a);if(this.play?.laserLit())$('cross').style.display='none';return r};
  P.seenIn=function(S,e,...a){const r=seenIn.call(this,S,e,...a);S.las=null;if(!this.laserLit()||this.sc||this.p.rel>0||this.p.draw<.6||!this.moG)return r;const p=this.p,g=p.gun,w=this.w,E=w.env,back=!!this.behind?.();
    const s=SCOPES.find(s=>s.id===this.scopeId()),f=THSIZE(s),[z,y]=SMOUNT[g],R=this.R,V=R.V,Q=R.P,M=this.moG,run=sstep(.04,.45,p.run||0);if(back&&(!this.muz||run>.5))return r;
    const[h,u]=this.shotDir?this.shotDir():this.aimDir(),c=Math.cos(u),eye=[p.x,p.y+p.eye,p.z];let from,d=[Math.sin(h)*c,Math.sin(u),Math.cos(h)*c],o=eye,own=0;
    if(back)from=[this.muz[0],this.muz[1]+.05,this.muz[2]];else{
      // the weapon is drawn as through a lens of its own: the place of the window, and the way the weapon points, are carried over into the world
      const t=1/Math.tan(this.moVf/2),kx=t/(R.asp||R.W/R.H)/Q[0],ky=t/Q[5],over=v=>{const X=(v[0]*V[0]+v[1]*V[4]+v[2]*V[8])*kx,Y=(v[0]*V[1]+v[1]*V[5]+v[2]*V[9])*ky,Z=v[0]*V[2]+v[1]*V[6]+v[2]*V[10];return[0,1,2].map(i=>V[i*4]*X+V[i*4+1]*Y+V[i*4+2]*Z)},a=mpt(M,[THLAS[0],y+THLAS[1],z+THLAS[2]*f]);from=v3.add(e,over([a[0]-e[0],a[1]-e[1],a[2]-e[2]]));
      // held ready it meets the middle of the view, where you shoot. Running, turning fast or with the weapon lowered it goes where the weapon points
      const w=v3.norm(over([M[8],M[9],M[10]]));own=Math.max(run,sstep(.16,.36,Math.acos(clamp(v3.dot(w,d),-1,1))));if(own>.001){const m=this.lsT===undefined?30:Math.min(this.lsT,60),b=v3.norm([0,1,2].map(i=>eye[i]+d[i]*m-from[i]));d=v3.norm(v3.mix(b,w,own));o=from}}
    // what the beam meets: the land, what stands on it, soldiers
    let t;if(own>.001)t=w.ray(...o,...d,260,4).t;else{if(!((this.lsN=(this.lsN||0)+1)&1)||this.lsT===undefined||this.lsO)this.lsT=w.ray(...o,...d,600,4).t;t=this.lsT}this.lsO=own>.001;const far=own>.001?259:599;
    for(const q of this.guards){if(q.dead)continue;const n=(q.x-o[0])*d[0]+(q.y+1.1-o[1])*d[1]+(q.z-o[2])*d[2];if(n>0&&n<t&&Math.hypot(o[0]+d[0]*n-q.x,(o[1]+d[1]*n-q.y-1)*.5,o[2]+d[2]*n-q.z)<.45)t=n-.2}
    // clear air by day shows no line, only the dot. At night, in mist, rain, snow and dust the beam lights up what floats in it
    const W=w.wx||{},dry=S.room?0:1,nt=sstep(.30,.80,E.dark||0),mist=Math.max(sstep(.0042,.0105,S.fogD??E.fogD),dry*sstep(.25,.75,E.mist||0)*.8),rain=dry*clamp(W.rain||0,0,1.6),snow=dry*clamp(W.snow||0,0,1.4),dust=dry*clamp(W.dust||0,0,1.2),k=clamp(.80*nt+.55*mist+.10*rain+.10*snow+.35*dust,0,1);
    S.las={a:from,b:[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t],hit:t<far,k,dot:lerp(.55,1,E.dark||0),pa:[rain*.9,snow,Math.max(nt*.35,mist*.8,dust)]};return r};
  R.splash=function(S,...a){const q=S.las;if(q&&!S.mir&&!S.bg&&!S.view&&S.env)try{this.laserDraw(S,q)}catch(e){S.las=null;console.warn('Laser:',e)}return splash.call(this,S,...a)};
  R.laserDraw=function(S,q){if(!this.pLas){this.step='laser';this.pLas=this.prog(VLAS,FLAS)}if(!this.ready(this.pLas))return;const gl=this.gl,u=this.pLas.u,V=this.V,Q=this.P,e=S.eye,a=q.a;
    gl.useProgram(this.pLas.p);gl.uniformMatrix4fv(u.VP,false,this.VP);gl.uniform3f(u.A,...a);gl.uniform3f(u.B,...q.b);gl.uniform3fv(u.eye,e);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);const th=S.thN?1:0;gl.uniform4f(u.k,1/(Q[5]*this.H*.5),th?(q.hit?2:-1):q.hit?1:0,q.k,q.dot);gl.uniform4f(u.pa,...q.pa,0);gl.uniform2f(u.w,(S.time||0)%600,S.fogD??S.env.fogD);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.depthRange(.06,1);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(this.eV);gl.drawArrays(gl.TRIANGLES,0,12);this.job('laser')}}
