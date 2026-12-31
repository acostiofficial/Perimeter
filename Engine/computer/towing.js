"use strict";
// TOWING: the gun behind the artillery truck. It hangs on the hook, follows every bend, stands on its own wheels on hills
// and slides along what it touches. On the map every artillery truck gets its gun by itself: nothing about it is saved

hidden('howitzer',{name:'Artillery gun',cat:5,fn(k){howitzer(k,{u:0,tu:0,el:0})}});hidden('howup',{name:'Artillery gun',cat:5,fn(k){howitzer(k,{u:1,tu:0,el:.85})}});
Object.defineProperty(TYPES.howup,'mv',{enumerable:false,configurable:true,get(){return moving('howitzer')},set(){}});
const TOWS={arty:'howitzer'},towLT=AGE[2]-AGW[2];
// where the gun stands: H the hook, h its heading, u how far it is set up, at(x,z) the height of the ground
function towPose(H,h,u,s,at){const S=Math.sin(h),C=Math.cos(h),W=AGW[0]*s,R=Math.hypot(towLT,AGE[1])*s,f0=Math.atan2(AGE[1],towLT);let px,pz,gy,rl,pt=0;
  // the steeper it hangs, the nearer its wheels are to the hook
  for(let i=0;i<3;i++){const l=R*Math.cos(pt+f0);px=H[0]-S*l;pz=H[2]-C*l;const a=at(px+C*W,pz-S*W),b=at(px-C*W,pz+S*W);gy=(a+b)/2;rl=clamp(Math.atan2(a-b,2*W),-.7,.7);pt=Math.asin(clamp((H[1]-gy)/R,-.8,.8))-f0}if(u>0){const f=at(px+S*.9*s,pz+C*.9*s),r=at(px-S*2.7*s,pz-C*2.7*s);pt=lerp(pt,clamp(Math.atan2(f-r,3.6*s),-.6,.6),agS(.1,.7,u))}
  const M=M4.pose(px,gy,pz,h,pt,rl,s),z=AGW[2],d=AGDROP*agS(.35,.7,u);for(let i=0;i<3;i++)M[12+i]-=M[8+i]*z+M[4+i]*d;return M}
function towSet(w,g,M,h){g.x=M[12];g.z=M[14];g._y=M[13];g.r=h;g._c=Math.cos(h);g._s=Math.sin(h);w.leaned(g,M)}
Object.assign(World.prototype,{
  // one gun for each truck on the map
  hitchUp(){this.ex=this.ex.filter(e=>!e._tw);for(const o of this.M.obj)if(TOWS[o.t]){const g={t:TOWS[o.t],x:o.x,z:o.z,r:o.r,y:0,s:o.s||1,_tw:o};need(g.t);o._tw=g;this.ex.push(g);this.hitch(o)}else if(o._tw)o._tw=undefined},
  // the see-through picture before it is placed
  ghostGun(R,t,m,r,k){const G=need(TOWS[t]),M=towPose(mpt(m,ARH),r,0,Math.hypot(m[4],m[5],m[6]),(x,z)=>this.h(clamp(x,-LIM,LIM),clamp(z,-LIM,LIM)));for(const q of G.parts)R.add(q,M,k)},
  hitch(o){const g=o._tw;if(!g||g._rv)return;const s=o.s||1;if((o.y||0)>.05){const M=M4.pose(o.x,o._y,o.z,o.r,0,0,s),d=ARH[2]-AGE[2];for(let i=0;i<3;i++)M[12+i]+=M[8+i]*d;towSet(this,g,M,o.r);return}towSet(this,g,towPose(mpt(this.mat(o),ARH),o.r,0,s,(x,z)=>this.h(clamp(x,-LIM,LIM),clamp(z,-LIM,LIM))),o.r)}
});
{const I=World.prototype.index,L=World.prototype.lie;World.prototype.index=function(){I.call(this);this.hitchUp()};World.prototype.lie=function(o){L.call(this,o);if(o._tw&&TOWS[o.t])this.hitch(o)}}

// the gun while its truck is driven, by you or by a crew
class Tow{
  constructor(g,own){this.src={};this.b=g;this.own=own;this.G=own.G;this.h=g.r;this.T=need('howitzer');this.name='Artillery gun';this.D={};this.st=0;this.v=0;this.spin=0;this.u=this.uw=0;this.tu=0;this.el=.5;this.rc=0;this.rel=0;this.t=this.G.time||0;const p=mpt(g._m||this.G.w.mat(g),[0,0,AGW[2]]);this.x=p[0];this.y=p[1];this.z=p[2];this.k0=''}
  get lift(){return null}
  // after every move of the truck
  follow(){const o=this.own,G=this.G,w=G.w,g=this.b,s=g.s||1,B=o.b._m,H=mpt(B,ARH),t=G.time||0,dt=clamp(t-this.t,0,.1);this.t=t;const k=[H[0].toFixed(3),H[1].toFixed(3),H[2].toFixed(3),this.u.toFixed(3),this.h.toFixed(4)].join();if(k===this.k0){this.v=0;return}
    const x0=this.x,z0=this.z,L=towLT*s;if(this.u<.02){let h=Math.atan2(H[0]-x0,H[2]-z0),r=wrapA(h-o.h);
      // backwards the driver keeps it in line; it never folds up against the truck
      if((o.v||0)<-.03)r*=Math.exp(o.v*dt*.55);r=clamp(r,-1.15,1.15);if(o.bk===3)r*=Math.exp(-dt*3);h=wrapA(o.h+r);let x=H[0]-Math.sin(h)*L,z=H[2]-Math.cos(h)*L;
      // walls, trees and other vehicles push it aside
      const a=g._gone,b=o.b._gone;g._gone=o.b._gone=true;const q={x,z,y:this.y+.15};if(w.collide(q,1.2*s,1.5,.6)){const e=Math.atan2(H[0]-q.x,H[2]-q.z);if(Math.abs(wrapA(e-h))<.5&&Math.abs(wrapA(e-o.h))<1.2){h=e;x=H[0]-Math.sin(h)*L;z=H[2]-Math.cos(h)*L}}g._gone=a;o.b._gone=b;this.h=h;this.x=x;this.z=z}
    const a=g._gone,b=o.b._gone;g._gone=o.b._gone=true;const yy=this.y,you=o instanceof Ride,M=towPose(H,this.h,this.u,s,(x,z)=>you?w.floor(x,z,yy+.8,.05):w.h(clamp(x,-LIM,LIM),clamp(z,-LIM,LIM)));g._gone=a;o.b._gone=b;const p=mpt(M,[0,0,AGW[2]]);this.y=p[1]+AGDROP*agS(.35,.7,this.u)*s;const f=(this.x-x0)*Math.sin(this.h)+(this.z-z0)*Math.cos(this.h);this.v=dt>0?clamp(f/dt,-30,30):0;this.spin+=f/s;this.k0=k;const up=this.u>.2?'howup':'howitzer';if(g.t!==up){need(up);g.t=up;w.ver++}towSet(w,g,M,this.h)}
  draw(R,cast){const p=this.G.p,g=this.b,lo=cast||Math.hypot(g.x-p.x,g.z-p.z)/(this.G.zf||1)>36,M=moving('howitzer')[lo?1:0],B=g._m;R.add(M.body,B);for(const s of M.subs)R.add(s.mesh,M4.mul(B,gunPose(s.name,this)))}
}
{const S=Rover.prototype.sync,TR=Play.prototype.tracks;
  Rover.prototype.sync=function(){S.call(this);if(!TOWS[this.src?.t])return;const g=this.src._tw;if(!g||g._gone)return;if(!g._rv){g._rv=new Tow(g,this);if(this instanceof Ride)this.G.ahead(['howup','hw_shell'])}this.tow=g._rv;this.tow.own=this;this.tow.follow()};
  Play.prototype.tracks=function(){TR.call(this);if(this.R.rutMax)for(const g of this.w.ex)if(g._rv instanceof Tow&&!g._gone&&g._rv.u<.02)this.track(g._rv)};
  // the truck does not run into its own gun
  const own=(P,k)=>{const F=P.prototype[k];P.prototype[k]=function(...a){const g=this.tow?.b;if(!g||g._gone)return F.apply(this,a);g._gone=true;try{return F.apply(this,a)}finally{g._gone=!!g._dead}}};own(Ride,'wheels');own(Rover,'road');own(Rover,'goHome');
  // both parts are one thing: what destroys one destroys the other
  const LV=Play.prototype.leave,BL=Play.prototype.blast;
  Play.prototype.leave=function(b,q){const o=b._rv?.src||b,g=o._tw,n=this.wrecks;LV.call(this,b,q);if(!g||g._gone||!TOWS[o.t]||this.wrecks===n)return;const w=this.w;g._gone=true;g._dead=1;w.ex=w.ex.filter(e=>e!==g);const c={t:wreckId(g.t),x:g.x,z:g.z,r:g.r,y:g._y-w.h(g.x,g.z),s:g.s||1,_wk:1};need(c.t);c._y=g._y;c._c=g._c;c._s=g._s;w.leaned(c,g._m||M4.pose(g.x,g._y,g.z,g.r,0,0,c.s));w.ex.push(c);w.stampWreck(c);w.ver++;if(!Object.hasOwn(this,'explode')){this.burn(c.x,c._y+.6,c.z,30);this.fuse.push({t:.35,f:()=>this.explode(c.x,c._y+.8,c.z)})}};
  Play.prototype.guns=function(k,r){for(const g of[...this.w.ex])if(g._tw&&!g._gone&&g!==this.shooter&&this.gapTo(g,k)<r){const o=g._tw;this.kill(g._rv?g._rv.own.b:o)}};
  Play.prototype.blast=function(k,obj,d,c4){BL.call(this,k,obj,d,c4);this.guns(k,1.5)};
  // in the editor the gun belongs to its truck: a click on it selects the truck
  const HT=App.prototype.hit,FB=App.prototype.frameBox;App.prototype.hit=function(...a){const h=HT.apply(this,a);if(h?.obj?._tw&&!TOWS[h.obj.t])h.obj=h.obj._tw;return h};App.prototype.frameBox=function(o,k){FB.call(this,o,k);if(TOWS[o.t]&&o._tw)FB.call(this,o._tw,k)}}
