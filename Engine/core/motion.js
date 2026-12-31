"use strict";
// MOTION BLUR: what moves fast across the picture is drawn out along its way, as in a film. Three small pictures and one large step:
//   how far every point moves while the shutter is open (camera, then vehicles, soldiers, doors, trains and rockets as boxes),
//   the fastest movement in tiles of 20 x 20 pixels, the fastest of the tiles around, and then the blur itself, before the glow.
// The length comes from real time, never from the number of pictures a second. Camera shake, recoil and the steps of your walk are left out.
// Rain, snow, rotors and tracer rounds are drawn after it: they have a blur of their own

// MOSH: seconds the shutter is open. MOMAX: longest blur, as a part of the width of the picture. MOTURN: how much a turn of the head counts.
// MOWEAP: longest blur of the weapon. MON: moving things at most. MOTILE: pixels of a tile. MOSMP: samples on Medium and High
const MOSH=1/120,MOMAX=.02,MOTURN=.4,MOWEAP=.01,MON=40,MOTILE=20,MOSMP=[0,7,12];
// one point: P where it is seen from the eye now. It came from somewhere else; both places on the picture give the way
const MOVES=`uniform sampler2D D;uniform vec4 pj,wj;uniform vec2 nf;uniform vec3 cv,wv;uniform vec4 ex;uniform float asp;
float lz(float d){float z=(d-.06)/.94*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
vec2 pr(vec3 P,vec2 t){return P.xy/t/max(-P.z,1e-4)*.5;}
vec2 cap(vec2 v,float m){float l=length(v*vec2(1.,1./asp));return l>m?v*m/l:v;}
/* ex: longest blur, pull towards the edges (explosion, fall), 1 = the middle stays clear (vehicles) */
vec2 way(vec3 P,vec3 d,vec2 n){vec3 a=P+cv-d;a.z=min(a.z,P.z*.2);vec2 t=pr(P,pj.xy)-pr(a,pj.xy);float r=length(n*vec2(asp,1.));t*=mix(1.,smoothstep(.02,.42,r),ex.z);return t+pr(P,pj.xy)-pr(P+cross(wv,P),pj.xy)+n*ex.y*smoothstep(.45,1.5,r);}`;
// the way of everything that stands still, and of the weapon in your hands. b: distance in metres, a: 1 = weapon
const FMV=`#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform mat4 WM;uniform float wk;${MOVES}
void main(){float d=textureLod(D,q*.5+.5,0.).r;vec3 r=vec3((q+pj.zw)*pj.xy,-1.);if(d<.06){float z=d/.06*2.-1.;vec3 P=vec3(q*wj.xy,-1.)*(2.*.02*12./(12.02-z*11.98));vec2 v=vec2(0);if(wk>0.){vec3 a=(WM*vec4(P,1)).xyz;v=cap((pr(P,wj.xy)-pr(a,wj.xy))*wk,${MOWEAP});}o=vec4(v,0.,1.);return;}
  if(d>.99999){o=vec4(cap(pr(r,pj.xy)-pr(r+cross(wv,r),pj.xy)+q*ex.y*smoothstep(.45,1.5,length(q*vec2(asp,1.))),ex.x),6e4,0.);return;}
  float z=lz(d);o=vec4(cap(way(r*z,vec3(0),q),ex.x),min(z,6e4),0.);}`;
// a moving thing is a box: every point of the picture that lies inside it moves with it. c: middle, from the eye. x y z: its sides, each divided
// by its half length. dl, da: how far it went and how far it turned. k: 1 it moves with you and stays sharp, 2 a part of the weapon
const VMO=`#version 300 es
uniform mat4 VR;uniform vec4 pj2;uniform vec3 c,x,y,z;out vec4 cp;
void main(){int i;vec3 u;int t[36]=int[36](0,2,1,1,2,3,4,5,6,5,7,6,0,1,4,1,5,4,2,6,3,3,6,7,0,4,2,2,4,6,1,3,5,3,7,5);i=t[gl_VertexID];u=vec3(i&1,i>>1&1,i>>2&1)*2.-1.;vec3 p=c+x/dot(x,x)*u.x+y/dot(y,y)*u.y+z/dot(z,z)*u.z;gl_Position=cp=VR*vec4(p,1);gl_Position.z=min(gl_Position.z,gl_Position.w*.999);}`;
const FMO=`#version 300 es
precision highp float;precision highp int;in vec4 cp;out vec4 o;uniform vec3 c,x,y,z,dl,da,X,Y,Z;uniform float k;${MOVES}
void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(D,0)/2);vec2 q=u*2.-1.;float d=textureLod(D,u,0.).r;bool w=k>1.5;if(w!=(d<.06)||d>.99999)discard;vec2 t=w?wj.xy:pj.xy;float e=w?2.*.02*12./(12.02-(d/.06*2.-1.)*11.98):lz(d);vec3 P=w?vec3(q*t,-1.)*e:vec3((q+pj.zw)*t,-1.)*e,p=X*P.x+Y*P.y+Z*P.z,l=p-c;
  if(max(max(abs(dot(l,x)),abs(dot(l,y))),abs(dot(l,z)))>1.)discard;if(k>.5&&!w){o=vec4(0,0,min(e,6e4),0);return;}
  vec3 g=dl+cross(da,l),v=vec3(dot(g,X),dot(g,Y),dot(g,Z));if(w){o=vec4(cap(pr(P,t)-pr(P-v,t),${MOWEAP}),0.,1.);return;}o=vec4(cap(way(P,v,q),ex.x),min(e,6e4),0.);}`;
// tiles: the longest way in a tile (m 0), then the longest of the nine around it (m 1)
const FMT=`#version 300 es
precision highp float;precision highp int;out vec4 o;uniform sampler2D V;uniform int m;uniform float asp;
void main(){ivec2 c=ivec2(gl_FragCoord.xy),s=textureSize(V,0);vec2 b=vec2(0);float l=0.;if(m==0){for(int j=0;j<${MOTILE/2};j++)for(int i=0;i<${MOTILE/2};i++){vec2 v=texelFetch(V,min(c*${MOTILE/2}+ivec2(i,j),s-1),0).xy,a=v*vec2(asp,1.);float d=dot(a,a);if(d>l){l=d;b=v;}}}
  else for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 v=texelFetch(V,clamp(c+ivec2(i,j),ivec2(0),s-1),0).xy,a=v*vec2(asp,1.);float d=dot(a,a);if(d>l){l=d;b=v;}}o=vec4(b,0,0);}`;
// the blur. A sample counts when it lies in front and its own movement reaches this point, or behind and this point's movement reaches it, so a sharp
// thing before a moving one stays sharp. Weapon and world never mix
const FMB=`#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform sampler2D S,V,T,D,nB;uniform vec2 sz,nf;uniform int N;
float lz(float d){float z=(d-.06)/.94*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
float cone(float d,float l){return clamp(1.-d/max(l,1e-4),0.,1.);}float cyl(float d,float l){return 1.-smoothstep(.95*l,1.05*l,d);}
void main(){vec2 u=q*.5+.5;vec4 b=texelFetch(nB,ivec2(gl_FragCoord.xy)&511,0);vec2 t=(gl_FragCoord.xy+(b.rg-.5)*${(MOTILE*.5).toFixed(1)})/(${MOTILE}.*vec2(textureSize(T,0)));vec2 n=textureLod(T,t,0.).xy;float L=length(n*sz);if(L<.5)discard;
  float d0=textureLod(D,u,0.).r;bool w0=d0<.06;float z0=w0?0.:min(lz(d0),6e4),l0=max(length(textureLod(V,u,0.).xy*sz)*.5,.5);if(w0&&l0<=.5)discard;
  float W=float(N)/40./l0+1e-3;vec3 c=min(textureLod(S,u,0.).rgb,vec3(30))*W;
  for(int i=0;i<N;i++){float f=(float(i)+b.b*.96+.02)/float(N)-.5;vec2 p=u+n*f;if(min(p.x,p.y)<0.||max(p.x,p.y)>1.)continue;float d1=textureLod(D,p,0.).r;if((d1<.06)!=w0)continue;float z1=w0?0.:min(lz(d1),6e4),l1=max(length(textureLod(V,p,0.).xy*sz)*.5,.5),r=abs(f)*L,s=.05+.04*min(z0,z1),fr=clamp(1.-(z1-z0)/s,0.,1.),bk=clamp(1.-(z0-z1)/s,0.,1.),a=fr*cone(r,l1)+bk*cone(r,l0)+cyl(r,l1)*cyl(r,l0)*2.;W+=a;c+=min(textureLod(S,p,0.).rgb,vec3(30))*a;}
  o=vec4(c/W,1);}`;

Object.assign(Renderer.prototype,{
  // the choice in Graphics: 0 off, 1 low, 2 normal
  moStr(){return this.moK??(this.moK=(LS.get('mblur')||2)-1)},
  moOn(){return this.qi>0&&this.hdr&&this.moStr()>0&&(this.mLv||0)<3&&!this.go.no('motion')},
  // are the shaders there? They are made the first time something moves
  moReady(){if(!this.pMV){this.pMV=this.prog(VQ,FMV);this.pMO=this.prog(VMO,FMO);this.pMT=this.prog(VQ,FMT);this.pMB=this.prog(VQ,FMB);return false}return this.ready(this.pMV)&&this.ready(this.pMO)&&this.ready(this.pMT)&&this.ready(this.pMB)&&!!this.nB},
  // is there anything to blur in this picture? m: from Play.moPlan
  moWant(S){const m=S.motn;if(!m||S.view||!this.moOn()||!this.moReady())return false;const f=this.P[5]*this.H*.5,len=Math.hypot(...m.cv)*f/m.near;return(len>.5||Math.hypot(...m.wv)*f>.5||m.rad>0||m.wk>0||m.L.length>m.own)&&this.go.may('motion')},
  moBlur(S){const gl=this.gl,m=S.motn,A=this.main,s=this.set,P=this.P,V=this.V,W=this.W,H=this.H,F=gl.RGBA16F,y=gl.HALF_FLOAT;this.moClock();
    if(!s.mv){s.mv=this.target(s,W>>1,H>>1,F,y);s.mt=[0,1].map(()=>this.target(s,Math.ceil((W>>1)/(MOTILE/2)),Math.ceil((H>>1)/(MOTILE/2)),F,y))}if(!s.sc&&!s.mc)s.mc=this.target(s,W,H,F,y);const cp=s.sc||s.mc;if(!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}
    if(!this.moS){this.moS=gl.createSampler();for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.samplerParameteri(this.moS,a,v)}
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);const asp=W/H,common=u=>{gl.uniform4f(u.pj,1/P[0],1/P[5],P[8],P[9]);gl.uniform4f(u.wj,m.wt*asp,m.wt,0,0);gl.uniform2f(u.nf,this.near,this.far);gl.uniform3fv(u.cv,m.cv);gl.uniform3fv(u.wv,m.wv);gl.uniform4f(u.ex,m.max,m.rad,m.mid,0);gl.uniform1f(u.asp,asp)};
    this.quad(this.pMV,s.mv,[['D',A.d]],u=>{common(u);gl.uniformMatrix4fv(u.WM,false,m.WM||this.id);gl.uniform1f(u.wk,m.wk)});
    // the moving things, over it
    if(m.L.length&&(this.mLv||0)<2){const p=this.pMO,u=p.u;gl.useProgram(p.p);common(u);const R=new Float32Array(V);R[12]=R[13]=R[14]=0;const VR=M4.mul(P,R),VW=M4.mul(M4.persp(2*Math.atan(m.wt),asp,.02,12),R);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10]);
      for(const b of m.L){gl.uniformMatrix4fv(u.VR,false,b.k===2?VW:VR);for(const n of['c','x','y','z','dl','da'])gl.uniform3fv(u[n],b[n]);gl.uniform1f(u.k,b.k||0);gl.drawArrays(gl.TRIANGLES,0,36)}}
    this.quad(this.pMT,s.mt[0],[['V',s.mv.t]],u=>{gl.uniform1i(u.m,0);gl.uniform1f(u.asp,asp)});this.quad(this.pMT,s.mt[1],[['V',s.mt[0].t]],u=>{gl.uniform1i(u.m,1);gl.uniform1f(u.asp,asp)});
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,A.fc);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,cp.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
    gl.bindSampler(0,this.moS);gl.colorMask(true,true,true,false);this.quad(this.pMB,{f:A.fc,w:W,h:H},[['S',cp.t],['V',s.mv.t],['T',s.mt[1].t],['D',A.d],['nB',this.nB]],u=>{gl.uniform2f(u.sz,W,H);gl.uniform2f(u.nf,this.near,this.far);gl.uniform1i(u.N,(this.mLv||0)?this.qi>1?7:5:MOSMP[this.qi])});gl.colorMask(true,true,true,true);gl.bindSampler(0,null);
    for(const i of[3,0]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null)}gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);if(this.mRun){gl.endQuery(this.tq.TIME_ELAPSED_EXT);this.mRun=false}this.moN=1;this.job('motion blur')},
  // what it costs on the card, measured now and then: .8 ms on Medium and 1.3 ms on High. Above that it takes fewer samples, then only the camera, then nothing
  moClock(){const gl=this.gl,q=this.tq;if(!q)return;if(this.mQ&&!this.mRun&&gl.getQueryParameter(this.mQ,gl.QUERY_RESULT_AVAILABLE)){const ms=gl.getQueryParameter(this.mQ,gl.QUERY_RESULT)/1e6;if(!gl.getParameter(q.GPU_DISJOINT_EXT)){const t=this.mMs=lerp(this.mMs??ms,ms,.4);this.mBad=clamp((this.mBad||0)+(t>(this.qi>1?1.3:.8)?1:-.5),0,4);if(this.mBad>=4&&(this.mLv||0)<3){this.mLv=(this.mLv||0)+1;this.mBad=0;this.mMs=undefined}}gl.deleteQuery(this.mQ);this.mQ=null}
    if(this.mWant&&!this.qo&&!this.aRun&&!this.mQ){this.mWant=false;this.mQ=gl.createQuery();gl.beginQuery(q.TIME_ELAPSED_EXT,this.mQ);this.mRun=true}}
});

// ---- where things are and where they were
// remembers the place of a thing and gives its speed: v metres and w radians a second. It is taken from the time of the game, which goes on in steps of 1/60 s
function moOf(o,M,t){const a=o._mo;if(!a||t<a.t||t-a.t>.25){o._mo={t,M:new Float32Array(M),v:[0,0,0],w:[0,0,0]};return o._mo}const dt=t-a.t;if(dt>1e-4){const p=a.M;a.v=[(M[12]-p[12])/dt,(M[13]-p[13])/dt,(M[14]-p[14])/dt];const w=[0,0,0],s=M[0]*M[0]+M[1]*M[1]+M[2]*M[2]||1;for(let i=0;i<12;i+=4){w[0]+=p[i+1]*M[i+2]-p[i+2]*M[i+1];w[1]+=p[i+2]*M[i]-p[i]*M[i+2];w[2]+=p[i]*M[i+1]-p[i+1]*M[i]}a.w=w.map(q=>q*.5/s/dt);a.M.set(M);a.t=t;if(Math.hypot(...a.v)>900||Math.hypot(...a.w)>40){a.v=[0,0,0];a.w=[0,0,0]}}return a}
Object.assign(Play.prototype,{
  // the box of a thing for the shader. bb: its sides in its own space, sh: seconds the shutter is open
  moBox(M,bb,e,v,w,sh,k=0){const c=[(bb[0]+bb[3])/2,(bb[1]+bb[4])/2,(bb[2]+bb[5])/2],h=[(bb[3]-bb[0])/2+.04,(bb[4]-bb[1])/2,(bb[5]-bb[2])/2+.04],p=mpt(M,c),s=M[0]*M[0]+M[1]*M[1]+M[2]*M[2]||1,ax=i=>[M[i*4],M[i*4+1],M[i*4+2]].map(q=>q/s/Math.max(.01,h[i])),r=[p[0]-M[12],p[1]-M[13],p[2]-M[14]],u=v3.add(v,v3.cross(w,r));return{c:v3.sub(p,e),x:ax(0),y:ax(1),z:ax(2),dl:v3.mul(u,sh),da:v3.mul(w,sh),k}},
  // the body of a vehicle without its rotor, and without the ground it stands on
  moHull(r){const b=r.T?.bb||[-1,0,-2,1,2,2],H=r.T?hullOf(r.T):null;return H?[-H.W-.1,b[1]+.12,H.z-H.L-.1,H.W+.1,b[4],H.z+H.L+.1]:[b[0],b[1]+.12,...b.slice(2)]},
  // the moving things worth a blur of their own: nearest and fastest first
  moThings(e,sh,foc){const t=this.time,R=this.R,p=this.p,O=[],put=(o,M,bb,far,all)=>{const d=Math.hypot(M[12]-e[0],M[13]-e[1],M[14]-e[2]);if(d>far){o._mo=null;return}const a=moOf(o,M,t),b=bb[5]-bb[2],px=(Math.hypot(...a.v)+Math.hypot(...a.w)*Math.max(b,bb[3]-bb[0])*.5)/60*foc/Math.max(1.5,d-b*.5);if(px<1&&!all||!R.sees(M[12],M[13]+1,M[14],Math.max(2,b)))return;O.push([px,this.moBox(M,bb,e,a.v,a.w,sh)])};
    const car=(r,M=r.b?._m)=>{if(!M||r.fall&&r.b._gone)return;put(r,M,this.moHull(r),420)};
    for(const r of this.rovers)if(!r.idle||Math.abs(r.v)>.1||r.fall)car(r);for(const r of this.rides)if(r!==p.ride)car(r);
    for(const g of this.guards)if(!g.dead&&(g.x-e[0])**2+(g.z-e[2])**2<6400)put(g,M4.pose(g.x,g.y,g.z,g.h||0),[-.42,.03,-.45,.42,1.95,.45],80);
    for(const T of this.w.trains||[])if(T.v>.3)for(const c of T.cars)if(c._m){const bb=[...TYPES[c.t].bb];bb[1]=Math.max(bb[1],.3);put(c,c._m,bb,320)}
    for(const g of this.w.gates||[])if(g.open!==g.want||g._mt>t-.1){if(g.open!==g.want)g._mt=t;if((g.o.x-e[0])**2+(g.o.z-e[2])**2<3600)for(const l of g.L)if(!l._gone&&l._m)put(l,l._m,[0,.03,-.07,l.w,l.d.h,.07],60)}
    for(const r of this.rockets)if(r.p)put(r,M4.pose(...r.p,Math.atan2(r.d[0],r.d[2]),Math.asin(clamp(r.d[1],-1,1)),0),[-.2,-.2,-.8,.2,.2,.6],300);
    for(const s of this.deb||[])if(!s.rest){const q=s.s*.55;put(s,M4.pose(...s.p,0,0,0),[-q,-q,-q,q,q,q],60)}for(const U of this.loose||[])if(U&&!U.dead)put(U,M4.pose(...U.p,U.h,U.pt||0,0),U.nano?[-.3,-.15,-.3,.3,.15,.3]:[-1.3,-.4,-1.8,1.3,.5,1.8],200);
    O.sort((a,b)=>b[0]-a[0]);if(O.length>MON-2)O.length=MON-2;return O.map(q=>q[1])},
  // everything the blur has to know about this picture, or null: standing in a menu, looking through a scope, or switched off
  // f, up: where you look, without the shake of explosions and without recoil
  moPlan(e,f,up,sharp){if(this.zip||this.climb){this.motn=this.moG=this.moSl=null;return null}const R=this.R,p=this.p,U=this.uav,r=p.ride,t=this.time,now=performance.now();if(!R.moOn()||sharp||this.state!=='run'||U?.dead){this.motn=null;return null}
    const z=v3.norm([-f[0],-f[1],-f[2]]),x=v3.norm(v3.cross(up||[0,1,0],z)),y=v3.cross(z,x),B=[x,y,z],at=r?[r.x,r.y,r.z]:U?U.p:this.zip?e:[p.x,p.y,p.z],k=[r,U,U?.far,this.zip,this.zipFP,this.nose,this.nest,p.dead];let o=this.motn;
    // another view, another vehicle: begin again, nothing is blurred in the first picture
    if(!o||o.k.some((q,i)=>q!==k[i])||t<o.t){this.motn={k,t,at:[...at],v:[0,0,0],w:[0,0,0],B,ms:now,run:now,fps:1/60};return null}const hold=R.moHold,rd=hold?1/60:(now-o.ms)/1000;
    if(t>o.t){const dt=t-o.t,v=v3.mul(v3.sub(at,o.at),1/dt),n=Math.hypot(...v),jump=dt>.25||n>900||n>Math.hypot(...o.v)+60&&!(o.j&&Math.hypot(...v3.sub(v,o.j))<40);o.j=v;const a=1-Math.exp(-dt*30),b=r||U||this.zip||p.vy<-6?a:1-Math.exp(-dt*8);o.v=jump?[0,0,0]:[lerp(o.v[0],v[0],a),lerp(o.v[1],v[1],b),lerp(o.v[2],v[2],a)];o.at=[...at];o.t=t;o.run=now}else if(now-o.run>160&&!hold){o.ms=now;o.B=B;return null}
    if(rd>.0005){const w=[0,0,0];for(let i=0;i<3;i++){const q=v3.cross(o.B[i],B[i]);for(let j=0;j<3;j++)w[j]+=q[j]*.5/rd}const a=rd>.25?0:1-Math.exp(-rd*70),big=Math.hypot(...w)>25;o.w=big||!a?[0,0,0]:v3.mix(o.w,w,a);o.B=B;o.fps=lerp(o.fps,Math.min(rd,.2),.08);o.ms=now}
    const v=[...o.v],spd=Math.hypot(...v);if(!r&&(this.w.lifts||[]).some(L=>L.v&&this.inLift(L)))v[1]=0;
    // aiming keeps a third of it, the drone and the goggles take some off. From 60 km/h on the shutter stays open longer, up to twice as long at 200
    const str=[0,.5,1][R.moStr()],sh=MOSH*str*(r||U?1+sstep(16.7,55.6,spd):1);let c=lerp(1,.3,sstep(0,1,p.z01||0));if(U)c*=.6;if((this.nvK||0)>0)c*=.5;if(r?.fly&&!r.D.jet)c*=sstep(2.5,9,spd);const turn=(R.moLook??(R.moLook=!!LS.get('mblook')))?MOTURN*c*sstep(.04,.2,p.shot??1):0;
    const V=R.V,vw=(q,s)=>[(V[0]*q[0]+V[4]*q[1]+V[8]*q[2])*s,(V[1]*q[0]+V[5]*q[1]+V[9]*q[2])*s,(V[2]*q[0]+V[6]*q[1]+V[10]*q[2])*s],foc=R.P[5]*R.H*.5,b=this.moBoom,bk=b&&t>=b.t?clamp(1-(t-b.t)/.25,0,1)*b.k:0,L=this.moThings(e,sh*c,foc);
    const m={cv:vw(v,sh*c),wv:vw(o.w,sh*turn),max:(o.fps>1/30&&!hold?.5:1)*MOMAX*(U?.8:1),rad:str*(.024*bk+(r||U?0:.016*sstep(8,26,-(p.vy||0)))),/* the clear middle belongs to the way ahead: looking out sideways there is none */mid:r||U?sstep(.55,.93,Math.abs(v3.dot(v,f))/Math.max(spd,.1)):0,near:r||U?2:1,L,own:0,wk:0,wt:Math.tan(this.moVf/2||.43)};
    // your own vehicle moves with you
    if(r?.b?._m){const own=(M,bb)=>L.push(this.moBox(M,[bb[0]-.15,bb[1]-(r.fly?.1:.04),bb[2]-.15,bb[3]+.15,bb[4]+.2,bb[5]+.15],e,[0,0,0],[0,0,0],0,1)),q0=L.length;own(r.b._m,this.moHull(r));const g=r.tow?.b;if(g?._m&&!g._gone&&TYPES[g.t]?.bb)own(g._m,TYPES[g.t].bb);m.own=L.length-q0}
    if(U?.far)L.push(this.moBox(M4.pose(...U.p,U.h,U.pt||0,0),U.nano?[-.4,-.25,-.4,.4,.25,.4]:[-1.4,-.5,-1.9,1.4,.6,1.9],e,[0,0,0],[0,0,0],0,1));
    // the weapon: a light blur while you draw or reload it, and the bolt or slide when it fires. Nothing of it while you aim
    const G=this.moG;this.moG=null;if(G&&!r&&!U){const W=M4.mul(V,G),q=o.G;if(q&&t>q.t&&t-q.t<.2){if((p.rel>0||p.draw<1)&&(p.z01||0)<.3){const I=M4.id(),T=[W[12],W[13],W[14]];for(let i=0;i<3;i++)for(let j=0;j<3;j++)I[j*4+i]=W[i*4+j];for(let i=0;i<3;i++)I[12+i]=-(I[i]*T[0]+I[4+i]*T[1]+I[8+i]*T[2]);o.WM=M4.mul(q.W,I);o.wk=sh/(t-q.t)}else o.wk=0}if(!q||t>q.t||t<q.t)o.G={t,W};m.WM=o.WM;m.wk=o.wk||0;
      const s=this.moSl;if(s&&(p.z01||0)<.3&&Math.abs(s.v)>.05)L.push(this.moBox(s.M,s.bb,e,v3.mul([s.M[8],s.M[9],s.M[10]],s.v),[0,0,0],sh,2))}this.moSl=null;return m},
  // at high speed the view grows wider, by up to 6 degrees. Can be switched off in Graphics
  speedFov(){const r=this.p.ride,R=this.R,t=this.time,v=r&&(R.wideV??(R.wideV=!LS.get('nowide')))?Math.hypot(r.vx||0,r.D.jet?r.vy||0:0,r.vz||0)||Math.abs(r.v||0):0,to=!r?0:r.D.jet?sstep(70,260,v):r.fly?sstep(22,85,v):sstep(14,46,v),dt=clamp(t-(this.sfT??t),0,.1);this.sfT=t;this.sfK=lerp(this.sfK||0,to,1-Math.exp(-dt*1.6));return this.sfK<.002?0:this.sfK*.1047}
});
