"use strict";
// UNDER A ROOF: in tunnels and in rooms there is no weather. No haze, no rain or snow, no leaves and flies, no wet or white floor, and wind and rain
// are heard from outside only. The shaders count only the part of a line of sight that lies in the open (INSIDE in materials/shaders.js), so through
// a window or the mouth of a tunnel you still see the weather out there. In a tunnel only what can be seen through its mouths is drawn of the land

const OPENBLT=new Set(['mast','tank','watertower','radiotower','radiomast']),INZ=new Float32Array(8),TLAMP=[1,.94,.83];
Object.assign(World.prototype,{
  // both ends of a tunnel: place on the road, way out, open or not
  mouths(w){const C=this.mthC||(this.mthC=new WeakMap());let q=C.get(w);const W=this.way(w);if(q&&q.W===W)return q;const n=W.L.length-1,H=TNH[w.st]||TNH.road,M=[0,n].map((i,j)=>{const p=this.wayPt(w,i),g=j?1:-1,shut=!!((w.cl|0)&(j?2:1));return{c:[p.x,W.Y[i],p.z],o:shut?[0,0,0]:[p.dx*g,0,p.dz*g],shut}});q={W,w,H,n,hw:w.w/2,M};C.set(w,q);return q},
  // where the eye is: {tun, in, m: mouths, d: metres to the nearest open mouth} or {box} or null
  insideOf(e){let best=null;for(const w of this.tunnels()){const B=this.way(w).B;if(e[0]<B[0]-230||e[2]<B[1]-230||e[0]>B[2]+230||e[2]>B[3]+230)continue;const q=this.mouths(w),dm=Math.min(...q.M.map(m=>m.shut?1e9:Math.hypot(m.c[0]-e[0],m.c[1]-e[1],m.c[2]-e[2])));const s=q.M.every(m=>(m.c[0]-e[0])*m.o[0]+(m.c[2]-e[2])*m.o[2]>=0)&&this.wayNear(w,e[0],e[2],q.hw+.4);
      if(s&&e[1]>s.y-1&&e[1]<s.y+q.H+.5)return{tun:1,in:1,q,d:dm,i:s.i};if(dm<230&&(!best||dm<best.d))best={tun:1,in:0,q,d:dm}}
    const c=this.ceil(e[0],e[2],e[1]);for(const o of this.near(e[0],e[2])){if(o._gone||o._sp)continue;const T=TYPES[o.t];if(T.cat!==0||OPENBLT.has(o.t)||!T.bb)continue;if(c>1e8&&o.t!=='tent')continue;const b=T.inB||(T.inB=roomBox(T)),s=o.s||1,[x,z]=this.loc(o,e[0],e[2]),y=(e[1]-o._y)/s;if(x<=b[0]||x>=b[3]||z<=b[2]||z>=b[5]||y>=b[4]||y<-1)continue;
      const mx=(b[0]+b[3])/2,mz=(b[2]+b[5])/2,y1=b[4],y0=Math.min(-.6,y-3);return{in:1,box:[o.x+(mx*o._c+mz*o._s)*s,o._y+(y0+y1)/2*s,o.z+(-mx*o._s+mz*o._c)*s,o._c,(b[3]-b[0])/2*s,(y1-y0)/2*s,(b[5]-b[2])/2*s,o._s],o,d:0}}
    return best},
  // is this place under the roof you are under?
  underIt(I,x,y,z){if(!I?.in)return false;if(I.tun){for(const m of I.q.M)if((x-m.c[0])*m.o[0]+(z-m.c[2])*m.o[2]>0)return false;return this.lidAt(x,z)!==null||I.d>40}const b=I.box,dx=x-b[0],dz=z-b[2];return Math.abs(dx*b[3]-dz*b[7])<b[4]&&Math.abs(y-b[1])<b[5]&&Math.abs(dx*b[7]+dz*b[3])<b[6]}
});
// the space below the ceilings of a building
function roomBox(T){const u=[1e9,0,1e9,-1e9,-1e9,-1e9],b=T.bb;for(const c of T.c)if((c[6]&1)&&c[1]>1.7)for(let i=0;i<3;i++){u[i]=Math.min(u[i],c[i]);u[i+3]=Math.max(u[i+3],c[i+3])}return u[0]>1e8?b.slice():[Math.max(u[0],b[0]),0,Math.max(u[2],b[2]),Math.min(u[3],b[3]),u[4],Math.min(u[5],b[5])]}
Object.assign(Renderer.prototype,{
  insU(u,S){const gl=this.gl,I=S.mir||S.bg?null:S.ins,a=this.inA||(this.inA=new Float32Array(8)),b=this.inB||(this.inB=new Float32Array(8)),r=this.inC||(this.inC=new Float32Array(8));a.fill(0);b.fill(0);r.fill(0);if(I?.tun){I.q.M.forEach((m,i)=>{a.set(m.shut?[1e6,0,1e6,I.q.hw]:[...m.c,I.q.hw],i*4);b.set([...m.o,I.q.H],i*4)})}else if(I?.box){const B=I.box;r.set([B[0],B[1],B[2],B[3],B[4],B[5],B[6],B[7]])}
    gl.uniform4fv(u.inIa,a);if(u.inIb)gl.uniform4fv(u.inIb,b);if(u.inIr)gl.uniform4fv(u.inIr,r);if(u.inIl)gl.uniform4f(u.inIl,I?.tun&&I.in?1:0,1.1,0,0);if(u.inIc){const k=TUNLIT*(I?.tun&&I.in?1:lerp(.42,1,clamp((S.env.dark||0)*1.6,0,1)));gl.uniform3f(u.inIc,TLAMP[0]*k,TLAMP[1]*k,TLAMP[2]*k)}}
});
// soft light between the lamps of a tunnel
var TUNLIT=.20;
// from inside a tunnel the land is seen only through its mouths
{const P=Renderer.prototype,{sees}=P;P.sees=function(x,y,z,r){if(!sees.call(this,x,y,z,r))return false;const Q=this.po;if(!Q)return true;if(r<0)return false;const e=Q.e;if((x-e[0])**2+(y-e[1])**2+(z-e[2])**2<(r+9)**2)return true;const q=Q.q;let out=false;
    for(const m of q.M){if(m.shut)continue;const o=m.o,k=(x-m.c[0])*o[0]+(z-m.c[2])*o[2];if(k<-r)continue;if(k>r)out=true;const a=(m.c[0]-e[0])*o[0]+(m.c[2]-e[2])*o[2],l=(x-e[0])*o[0]+(z-e[2])*o[2];if(l<=0)continue;const t=Math.min(1,Math.max(a,.01)/l),dx=e[0]+(x-e[0])*t-m.c[0],dz=e[2]+(z-e[2])*t-m.c[2],dy=e[1]+(y-e[1])*t-m.c[1],s=r*t+.4;if(Math.abs(dx*o[2]-dz*o[0])<q.hw+s&&dy>-1-s&&dy<q.H+s)return true}
    if(out)return false;const n=Q.w.wayNear(q.w,x,z,q.hw+r+.5);return!!n&&y-r<n.y+q.H+1}}
{const W=World.prototype,{grass}=W;
  W.grass=function(o){const I=this.R.po;if(I&&o.play&&I.d>70){this.R.tf_=null;return}return grass.call(this,o)}}
{const P=Play.prototype,{nearBy,draw}=P;
  P.nearBy=function(S){const w=this.w,I=S.ins=this.map?null:w.insideOf(S.eye),t=performance.now(),dt=clamp((t-(this.inAt||0))/1000,0,.5);this.inAt=t;if(I){I.e=[...S.eye];I.w=w;I.deep=I.tun&&I.in&&I.d>62;const want=I.in?I.tun?1-Math.exp(-Math.max(0,I.d-3)/11):.8:0;I.k=this.inK=lerp(this.inK||0,want,dt>.4?1:1-Math.exp(-dt*4))}else this.inK=lerp(this.inK||0,0,1-Math.exp(-dt*4));this.insNow=I||(this.inK>.02?{k:this.inK}:null);this.R.po=I?.tun&&I.in?I:null;return nearBy.call(this,S)};
  P.draw=function(...a){try{return draw.apply(this,a)}finally{this.R.po=null}}}
// leaves, pollen, flies and driven sand stay outside
{const a0=air;air=function(w,e,t,G,L){const I=G?.insNow;if(!I?.in)return a0(w,e,t,G,L);if(I.tun&&I.d>45)return[];return a0(w,e,t,G,L).filter(p=>!w.underIt(I,p.x,p.y,p.z))}}

// THE CAMERA IN A TUNNEL: behind a tank, a lorry or yourself it would fly above the ceiling and look through the hill. It is brought down
// and in between the walls, softly while you drive in, and at once when it is in the tunnel itself
Object.assign(World.prototype,{
  // x, z: where you are, e: the camera. Gives the camera as it may stand, or null when there is no tunnel
  tunnelCam(x,y,z,e){for(const w of this.tunnels()){const B=this.way(w).B;if(x<B[0]-40||z<B[1]-40||x>B[2]+40||z>B[3]+40)continue;const n=this.way(w).L.length-1,hw=w.w/2,H=TNH[w.st]||TNH.road,a=this.wayNear(w,x,z,hw+1.5),b=this.wayNear(w,e[0],e[2],hw+40);if(!b)continue;const In=q=>q&&q.i>.02&&q.i<n-.02,you=In(a)&&y<a.y+H&&y>a.y-2,cam=In(b)&&b.d<hw+3&&e[1]>b.y-3&&e[1]<b.y+H+9;if(!you&&!cam)continue;
      const p=this.wayPt(w,clamp(b.i,0,n)),dx=e[0]-p.x,dz=e[2]-p.z,t=-dx*p.dz+dz*p.dx,l=dx*p.dx+dz*p.dz,m=hw-.55,T=clamp(t,-m,m),top=b.y+TNW+Math.sqrt(Math.max(0,1-(T/hw)**2))*(H-TNW)-.45;/* outside, before the mouth, it only has to look in through the opening */if(!cam&&Math.abs(l)>14)return null;
      return{e:[p.x+p.dx*l-p.dz*T,clamp(e[1],b.y+.9,Math.max(b.y+1,top)),p.z+p.dz*l+p.dx*T],cam}}return null}
});
{const P=Play.prototype,{rcam,backCam}=P,fit=(G,c,x,y,z)=>{if(!c||!G.w.tunnels().length)return c;const q=G.w.tunnelCam(x,y,z,c.e),t=G.time||0,dt=clamp(t-(G.tcT||0),0,.1);G.tcT=t;if(!q){G.tcK=Math.max(0,(G.tcK||0)-dt*3);return c}G.tcK=q.cam?1:Math.min(1,(G.tcK||0)+dt*2.6);const k=sstep(0,1,G.tcK);c.e=c.e.map((v,i)=>lerp(v,q.e[i],k));return c};P.tunnelFit=function(c,x,y,z){return fit(this,c,x,y,z)};
  P.rcam=function(...a){const c=rcam.apply(this,a),r=this.p.ride;return r&&!r.fly&&!this.nose?fit(this,c,r.x,r.y,r.z):c};
  P.backCam=function(...a){return fit(this,backCam.apply(this,a),this.p.x,this.p.y,this.p.z)}}
// the same line of sight, but beginning beside the vehicle
Play.prototype.aimCam=function(r){const E=this.rcam(),f=E.f,h=f[0]*f[0]+f[2]*f[2];if(h<.05)return E;const s=clamp(((r.x-E.e[0])*f[0]+(r.z-E.e[2])*f[2])/h,0,40);return{...E,e:E.e.map((v,i)=>v+f[i]*s)}};
