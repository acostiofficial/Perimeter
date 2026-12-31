"use strict";
// GUNMAN ON A VEHICLE: a soldier who stands in the open roof hatch with a heavy machine gun on a ring. He is always
// there, also when the vehicle is parked and before any alarm, turns all the way round and goes where the vehicle goes.
// Shoot him and he falls off. As long as he lives you cannot take the vehicle. A type gets one with mount:[x,y,z], and
// an object in the mission with crew:1

// how deep he stands in the hatch, how far the gun is in front of him, and how far it tilts down and up
const RGD=.86,RGF=.72,RGP=[-.42,.6];
const roofCrew=o=>!!TYPES[o.t].mount&&o.crew===1;
hidden('roof_ring',{name:'Roof hatch',cat:5,fn(k){roofRing(k.m);k.col(-.5,0,-.5,.5,.1,.5,0)}});hidden('roof_arm',{name:'Gun arm',cat:5,fn(k){roofArm(k.m);k.col(-.1,0,.4,.1,.6,.8,0)}});
Object.assign(World.prototype,{
  // the vehicle as it is now: the parked one, the one its crew drives, or the one you took
  bodyOf(o){return o._gone?this.ex.find(e=>!e._gone&&e._rv?.src&&(e._rv.src===o||o._rg&&e._rv.src._rg===o._rg)):o},
  // place of the ring, the man and his gun. yaw is measured from the nose of the vehicle
  roofAt(o,b){const g=o._rg||(o._rg={yaw:0,pitch:-.05,kick:0}),M=this.mat(b),c=TYPES[o.t].mount,s=b.s||1,h=b._rv?b._rv.h:b.r;g.h=h;g.B=M4.mul(M,M4.pose(...c,0,0,0));g.A=M4.mul(M,M4.pose(...c,g.yaw,0,0));g.c=[g.A[12],g.A[13],g.A[14]];g.fy=g.c[1]-RGD*s;const p=mpt(g.A,[0,.72,RGF]);g.p=p;g.M=M4.pose(...p,h+g.yaw,g.pitch,0,s);g.mz=mpt(g.M,[0,.004,1.02]);return g},
  drawRoofs(o){const R=this.R,e=o.eye,F=(o.play?150*(o.zf||1):220)**2;for(const q of this.M.obj){if(!q.crew||!TYPES[q.t].mount)continue;const b=this.bodyOf(q);if(!b||b===o.hide)continue;if(!o.play&&q._rg)q._rg.yaw=0;const d=(b.x-e[0])**2+(b._y-e[1])**2+(b.z-e[2])**2;if(d>F||!R.sees(b.x,b._y+2,b.z,2.5))continue;const g=this.roofAt(q,b),put=(id,M)=>{const T=need(id);for(const m of d>700&&T.lo?T.lo:T.parts)R.add(m,M)};R.dt=null;put('roof_ring',g.B);put('roof_arm',g.A);put('hmg_gun',g.kick>.01?M4.mul(g.M,M4.pose(0,0,-g.kick*.022,0,0,0)):g.M);
      // in the editor he stands there as he will in the game
      if(!o.play&&d<120**2){const X=this.app_?.X;if(X){const a={x:g.c[0],y:g.fy,z:g.c[2],h:g.h+g.yaw,ph:0,amp:0,aim:.12,gun:'hmg',t:0};a.grip=[mpt(g.M,[-.085,.02,-.44]),mpt(g.M,[.085,.02,-.44])];drawSoldier(R,d<34*34?X.body:X.bodyLo,d<34*34?X.gun:X.gunLo,a)}}}}
});
{const d=World.prototype.drawDoors;World.prototype.drawDoors=function(o){d.call(this,o);this.drawRoofs(o)}}

const roofGunnerOf=B=>class extends B{
  constructor(o,G){const w=G.w,g=w.roofAt(o,w.bodyOf(o)||o);g.yaw=0;g.pitch=-.05;super({t:'guard',x:g.c[0],z:g.c[2],y:g.fy-w.h(g.c[0],g.c[2]),r:g.h,s:1,stand:true,loop:true,route:[],weapon:'hmg',skill:o.skill??1},G);this.src=o;this.fixed=true;this.gun='hmg';this.gw=GW.hmg;this.h1=g.h;this.set(g)}
  go(){}
  set(g){this.x=this.px=g.c[0];this.z=this.pz=g.c[2];this.y=g.fy;this.muz=g.mz;this.grip=[mpt(g.M,[-.085,.02,-.44]),mpt(g.M,[.085,.02,-.44])]}
  hit(d,head){if(this.dead)return;const w=this.G.w,b=this.b0;this.gun='ak';super.hit(d,head);if(!this.dead){this.gun='hmg';return}
    // he topples over the side; his rifle lands beside the vehicle
    this.grip=null;const o=this.src,h=b?(b._rv?b._rv.h:b.r):this.h,W=b?hullOf(TYPES[o.t]).W+.75:.6,s=this.side,to=[this.x+Math.cos(h)*W*s,this.z-Math.sin(h)*W*s];this.off={t:0,x:this.x,y:this.y,z:this.z,to};const q=this.G.drops[this.G.drops.length-1];if(q&&Math.hypot(q.x-this.x,q.z-this.z)<2){q.x=to[0]+Math.sin(h)*.8;q.z=to[1]+Math.cos(h)*.8;q.y=this.y+1.2;q.fy=w.floor(q.x,q.z,(b?b._y:this.y)+.8)+.03}}
  step(dt){const G=this.G,w=G.w;if(this.dead){const f=this.off;if(f&&f.t<1){f.t=Math.min(1,f.t+dt*1.7);const u=f.t,k=u*u*(3-2*u),g=w.floor(...f.to,f.y+.4);super.step(dt);this.x=lerp(f.x,f.to[0],k);this.z=lerp(f.z,f.to[1],k);this.y=lerp(f.y,g,u*u)+Math.sin(u*3.14)*.75;return}super.step(dt);return}
    const b=this.b0=w.bodyOf(this.src);if(!b||b._wk){this.hit(999);return}let g=w.roofAt(this.src,b);
    // the vehicle turns under him: he turns with it
    const t=wrapA(g.h-this.h1);this.h1=g.h;this.h0=g.h+Math.sin(G.time*.17+this.t9)*2.7;this.h=wrapA(this.h+t);this.set(g);super.step(dt);if(this.dead)return;
    const L=this.last,p=G.p,on=this.state!=='patrol'&&L,a=wrapA(this.h-g.h);g.yaw=wrapA(g.yaw+clamp(wrapA(a-g.yaw),-3.2*dt,3.2*dt));this.h=wrapA(g.h+g.yaw);let q=-.05;if(on&&!p.dead&&this.sees)q=Math.atan2(p.y+p.eye*.7-g.p[1],Math.hypot(p.x-g.p[0],p.z-g.p[2]));g.pitch+=clamp(clamp(q,...RGP)-g.pitch,-1.8*dt,1.8*dt);g.kick=this.flash>0?1:g.kick*Math.max(0,1-14*dt);
    g=w.roofAt(this.src,b);this.set(g)}
};
const RoofGunner=roofGunnerOf(Guard),RoofGunner2=roofGunnerOf(Guard2);
{const P=Play.prototype,{manBunkers,getIn}=P;
  P.manBunkers=function(C){manBunkers.call(this,C);for(const o of this.w.M.obj){if(o.crew&&TYPES[o.t].mount)o._rg=null;if(!this.peace&&roofCrew(o))this.guards.push(new(C===Gunner2?RoofGunner2:RoofGunner)(o,this))}};
  P.gunmanOn=function(o){return this.guards.find(g=>g.src===o&&!g.dead)};
  P.getIn=function(q){if(this.gunmanOn(q.r?q.r.src:q.o)){this.fx('dry');this.say('A gunman stands on it. Take him out first',2.2);return}return getIn.call(this,q)}}
