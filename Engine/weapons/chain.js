"use strict";
// CHAIN REACTIONS: whatever can explode sets off whatever else can explode beside it

// what can explode, and how far in metres from its middle it reaches the surface of the next thing
const BLOW={fuel:5,barrels:5.5,cans:4,pump:5.5,generator:4,ammocrates:6,tank:9,drone:8};
// these also go up when a bullet hits them; the others need an explosion
const SHOT={fuel:1,barrels:1,cans:1};
Object.assign(Play.prototype,{
  // metres from a spot to the nearest side of an object
  gapTo(o,k){const T=TYPES[o.t],s=o.s||1,c=Math.cos(o.r),n=Math.sin(o.r),dx=k[0]-o.x,dz=k[2]-o.z,x=(dx*c-dz*n)/s,z=(dx*n+dz*c)/s,y=(k[1]-o._y)/s;let b=99;for(const q of T.c)if(q[4]>.05)b=Math.min(b,Math.hypot(x-clamp(x,q[0],q[3]),y-clamp(y,q[1],q[4]),z-clamp(z,q[2],q[5])));return b*s},
  // k: where it exploded, r: how far it reaches, skip: what exploded there
  chain(k,r,skip,rocket){const w=this.w,near=o=>o!==skip&&o!==this.shooter&&!o._gone&&!o._lit&&Math.hypot(o.x-k[0],o.z-k[2])<r+TYPES[o.t].rad*(o.s||1)&&this.gapTo(o,k),lit=(o,f,a,b)=>{o._lit=true;this.fuse.push({o,t:rnd(a,b),f})};
    for(const o of w.M.obj){const T=TYPES[o.t];if(BLOW[o.t]){const d=near(o);if(d!==false&&d<r)lit(o,()=>{o._lit=false;this.blow(o)},.12+d*.05,.3+d*.07)}else if(T.drive){const d=near(o);if(d!==false&&d<r*.55)lit(o,()=>{o._lit=false;if(!o._gone)this.kill(o)},.3,.8)}}
    for(const v of[...this.rovers,...this.rides]){const o=v.b,d=near(o);if(d!==false&&d<r*.55)lit(o,()=>{o._lit=false;if(this.rovers.includes(v)||this.rides.includes(v))this.kill(o)},.3,.8)}
    // the targets of the mission and C4 that is already in place go up with it
    if(!rocket)for(const j of this.objs)if(!j.done&&!j.lit&&j.o.kind==='destroy'&&Math.hypot(j.o.x-k[0],w.oy(j.o)+.6-k[1],j.o.z-k[2])<r+.7){j.lit=1;this.fuse.push({t:rnd(.15,.45),f:()=>this.ruin(j)})}
    for(const b of this.bombs)if(b.t>.3&&Math.hypot(b.p[0]-k[0],b.p[1]-k[1],b.p[2]-k[2])<r)b.t=Math.min(b.t,rnd(.12,.35));
    this.bustDoors(k);this.crackNear(k)},
  ruin(j){if(j.done)return;const o=j.o,y=this.w.oy(o);j.done=true;j.armed=0;o._gone=true;this.w.ver++;this.say((o.label||'Target')+' - destroyed');this.explode(o.x,y+.6,o.z,'vehicle',10);this.burn(o.x,y+.2,o.z,30);this.chain([o.x,y+.6,o.z],5,o);this.check()},
  blow(o){if(o._gone)return;o._gone=true;o._lit=false;this.w.ver++;const y=o._y+.5,kd=o.t==='ammocrates'||o.t==='drone'?'c4':o.t==='generator'?'vehicle':'fuel';this.explode(o.x,y,o.z,kd,BTHING[o.t]);if(TYPES['rest_'+o.t])this.rest(o);else this.husk(o);this.burn(o.x,o._y+.25,o.z,o.t==='tank'?60:26);if(o.t==='tank')for(const t of[.25,.6,1])this.fuse.push({t,f:()=>this.explode(o.x+rnd(-2.5,2.5),y+rnd(.8,3),o.z+rnd(-2.5,2.5),'fuel',16)});this.chain([o.x,y,o.z],BLOW[o.t]||4,o)},
  // the burnt-out shape of a thing that is not a vehicle
  husk(o){const w=this.w,q={t:wreckId(o.t),x:o.x,z:o.z,r:o.r,y:o.y||0,s:o.s||1,_wk:1};need(q.t);q._y=o._y;q._c=Math.cos(q.r);q._s=Math.sin(q.r);q._m=M4.pose(q.x,q._y-.03,q.z,q.r,rnd(-.03,.03),rnd(-.03,.03),q.s);w.ex.push(q);w.ver++},
  // the fallen are taken away after two minutes, so a long mission stays light
  tidy(){if(this.time<(this.tdT||0))return;this.tdT=this.time+.5;if(this.guards.some(g=>g.dead&&this.time-g.died>120))this.guards=this.guards.filter(g=>!(g.dead&&this.time-g.died>120))}
});
