"use strict";
// SENSES: how the picture reacts to what happens to you. Eyes that get used to bright and dark (the measuring is in materials/looks.js), and the looks of being hurt,
// hit, blinded, in a bunker, under water or in an alarm. They lie over the look of the mission, and never more than two of them at full strength

// SEYE: usual brightness of a picture in stops, by day, dusk and night. SBUNK: buildings of bare concrete under the ground or without windows
const SEYE=[-2.1,-2.8,-4.6],SBUNK=new Set(['bunker','silo','tunnel','shelter','pillbox']);
Object.assign(Play.prototype,{
  // sharp: scope or binoculars. They, the drone and the goggles keep a fixed exposure
  eyeNow(sharp){const E=this.w.env,k=this.viewK,key=(this.p.ride?this.p.ride.T.id:'')+(this.nose?1:0);this.viewK=key;if(sharp||this.uav||(this.nvK||0)>0||!E.look)return null;return{key:SEYE[0]*E.look[0]+SEYE[1]*E.look[1]+SEYE[2]*E.look[2],lo:-1.2,/* under a roof never less help than the old rule gave */hi:Math.max(lerp(1,.4,E.dark||0),Math.log2(this.ex||1)),now:k!==undefined&&k!==key}},
  // the old help for dark rooms (this.ex) counts only when nothing is measured
  eyeK(ae){const R=this.R;return ae&&R.hdr&&R.gset().ae&&R.pEX?.ok?1:this.ex||1},
  sitNow(S,e,sharp,L){const p=this.p,w=this.w,t=this.time,Q=this.sitS||(this.sitS={t:-9,h:0,b:0,w:0,a:0,rt:0,rb:0,rw:0}),dt=t-Q.t,k=dt<0||dt>.5?1:1-Math.exp(-dt*3.2);Q.t=t;
    // every third of a second: under a low ceiling, in a bunker, or in a room with warm lamps
    if(k===1||(Q.rt-=dt)<0){Q.rt=.3;Q.rb=Q.rw=0;if(!p.ride&&!this.uav&&w.ceil(e[0],e[2],e[1])<e[1]+9){for(const o of w.near(p.x,p.z)){if(o._gone||!SBUNK.has(o.t))continue;const b=TYPES[o.t].bb,[x,z]=w.loc(o,p.x,p.z);if(x>b[0]&&x<b[3]&&z>b[2]&&z<b[5]){Q.rb=1;break}}if(!Q.rb&&(this.ind||0)>.25&&L.some(l=>!l.ng&&l.c[0]>l.c[2]*1.25&&Math.hypot(l.p[0]-e[0],l.p[1]-e[1],l.p[2]-e[2])<9))Q.rw=1}}
    Q.h=lerp(Q.h,p.dead?1:clamp((30-p.hp)/30,0,1),k);Q.b=lerp(Q.b,Q.rb,k);Q.w=lerp(Q.w,Q.rw,k);Q.a=lerp(Q.a,this.alarm>0?1:0,k);const O=[],put=(v,a,c)=>{if(v>.004)O.push([v,a,c])},B=this.moBoom,x=B&&t>=B.t?(t-B.t)/.4:2,hit=clamp(((this.hurtT||0)-.3)/.2,0,1);
    put(Q.h,[.60,1,.42,0],[1,1,1]);put(hit,[.90,1,.30,0],[.95,.86,.80]);if(x<1)put((1-x)**2*B.k*(LS.get('calmflash')?.35:1),[.80,.94,0,.42],[1,1,1]);
    if(w.M.W?.size&&!w.frozen()){const l=w.water(e[0],e[2]),d=l-e[1];if(d>.02&&e[1]>w.h(e[0],e[2])-1){const f=Math.exp(-d*.35);put(1,[.72,.84,.35,0],[.52*f,.86*f**.7,.90*f**.6])}}
    put(Q.b,[.86,1,0,0],[.970,1.012,.968]);put(Q.w,[1.02,1,0,0],[1.028,1,.950]);put(Q.a*.6,[1,1.045,0,0],[1,1,1]);
    O.sort((q,r)=>r[0]-q[0]);const a=[1,sharp?1.05:1,0,0],c=sharp?[.985,1,1.02]:[1,1,1];let left=2;for(const[v0,A,C]of O){const v=Math.min(v0,left);if(v<=0)break;left-=v;a[0]*=lerp(1,A[0],v);a[1]*=lerp(1,A[1],v);a[2]+=A[2]*v;a[3]+=A[3]*v;for(let i=0;i<3;i++)c[i]*=lerp(1,C[i],v)}return{a,t:c}}
});
