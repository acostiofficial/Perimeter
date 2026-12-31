"use strict";
// COMPUTER SOLDIERS ON A COMPUTER SCREEN: more natural walking, turning and kneeling

class Guard2 extends Guard{
  constructor(o,G){super(o,G);Object.assign(this,{v:0,cy:rnd(1),sp:0,kn:0,hy:0,hp2:0,hyT:0,lookN:rnd(2),fl:0,rk:0,av:0,pace:rnd(.93,1.07),dt2:0,px:this.x,pz:this.z,ph0:this.h,ac:0})}
  // people ease into a turn instead of rotating like a turret
  turn(a,k){const d=wrapA(a-this.h);this.h+=clamp(d*.13,-k,k)}
  walk(dt,v){const G=this.G,w=G.w;if(!this.goal)return true;if(this.need){if(G.budget>0){G.budget--;this.path=w.path(this.x,this.z,...this.goal);this.need=false;if(!this.path){this.goal=null;return true}}else return false}
    const t=this.path?this.path[0]:this.goal;if(!t){this.goal=null;return true}const dx=t[0]-this.x,dz=t[1]-this.z,d=Math.hypot(dx,dz),last=!this.path||this.path.length<2;if(d<(last?.3:.3+this.sp*.12)){if(this.path)this.path.shift();if(!this.path||!this.path.length){this.goal=null;return true}return false}
    const run=v>2.3,A=Math.atan2(dx,dz),df=wrapA(A-this.h),rate=run?6.5:3.6;this.av=easeTo(this.av,clamp(df*(run?7:4.5),-rate,rate),12,dt);this.h=wrapA(this.h+this.av*dt);const face=clamp((Math.cos(df)+.2)/1.2,0,1),want=v*this.pace*face*(last&&!run?clamp(.35+d/1.6,.4,1):1);this.sp=easeTo(this.sp,want,want>this.sp?3:6,dt);
    let ux=lerp(dx/d,Math.sin(this.h),.5),uz=lerp(dz/d,Math.cos(this.h),.5);const l=Math.hypot(ux,uz)||1,st=Math.min(d,this.sp*dt),ox=this.x,oz=this.z;this.x+=ux/l*st;this.z+=uz/l*st;w.collide(this,.3,1.7);
    for(const g of G.guards)if(g!==this&&!g.dead){const ex=this.x-g.x,ez=this.z-g.z,q=Math.hypot(ex,ez);if(q<.8&&q>.01){this.x+=ex/q*(.8-q)*.35;this.z+=ez/q*(.8-q)*.35}}
    const mv=Math.hypot(this.x-ox,this.z-oz),y=w.floor(this.x,this.z,this.y+.6);this.y=y<this.y?Math.max(y,this.y-7*dt):lerp(this.y,y,Math.min(1,dt*14));this.wk=true;
    if(st>.003&&mv<st*.3){this.stuck+=dt;if(this.stuck>1.2){this.stuck=0;if(this.fixed){this.goal=null;return true}this.go(...this.goal)}}else this.stuck=0;return false}
  step(dt){const G=this.G,w=G.w,p=G.p;
    if(this.dead){this.t0+=dt;if(G.time-this.died>118.4){this.y-=dt*.3;return}const f0=this.fall;this.fall=Math.min(1,this.fall+dt*1.15);if(f0<.8&&this.fall>=.8)G.fx('body',{at:[this.x,this.y,this.z]});const f=w.floor(this.x,this.z,this.y+.5);if(this.y>f)this.y=Math.max(f,this.y-6*dt);this.fl=easeTo(this.fl,0,6,dt);this.v=easeTo(this.v,0,5,dt);return}
    this.wk=false;const hx=this.h;super.step(dt);if(!this.wk)this.sp=easeTo(this.sp,0,8,dt);const v0=this.v,raw=Math.hypot(this.x-this.px,this.z-this.pz)/dt;this.v=easeTo(this.v,raw,10,dt);this.ac=easeTo(this.ac,clamp((this.v-v0)/dt,-4,4),5,dt);this.px=this.x;this.pz=this.z;
    // shuffle the feet when turning on the spot
    const tr=Math.abs(wrapA(this.h-hx))/dt,vv=Math.max(this.v,tr>.5?Math.min(.55,tr*.2):0);this.vv=vv;const c0=this.cy;this.cy+=vv*dt/strideOf(vv);if(vv>.25)for(const[h,s]of[[1,1],[.5,-1]]){const a=Math.floor(c0-h+1),b=Math.floor(this.cy-h+1);if(b>a)G.guardStep(this,s,vv)}if(this.cy>1e4)this.cy-=1e4;
    // eyes wander on duty, lock on when something is wrong
    this.lookN-=dt;if(this.state==='report'&&!(this.task?.t>0)){this.hyT=0;this.hpT=0}else if(this.state==='patrol'){if(this.lookN<0){this.lookN=rnd(1.2,4.2);this.hyT=Math.random()<.35?0:rnd(-.7,.7);this.hpT=rnd(-.1,.12)}}else{this.hyT=this.last?clamp(wrapA(Math.atan2(this.last[0]-this.x,this.last[1]-this.z)-this.h),-.85,.85):0;this.hpT=0}this.hy=easeTo(this.hy,this.hyT,3.6,dt);this.hp2=easeTo(this.hp2,this.hpT||0,3,dt);
    const ct=this.state==='combat';if(ct&&!this.ct0)this.kneel=!this.fixed&&Math.random()<.45;this.ct0=ct;this.kn=easeTo(this.kn,ct&&this.sees&&this.kneel&&this.v<.4?1:0,4.5,dt);this.fl=easeTo(this.fl,0,7,dt);this.rk=this.flash>0?1:easeTo(this.rk,0,16,dt)}
  hit(d,head){const was=this.dead;super.hit(d,head);if(this.dead)this.flash=0;if(was)return;this.fl=1;this.G.fx('flesh',{at:[this.x,this.y+1.2,this.z]});if(this.dead){const p=this.G.p,a=wrapA(Math.atan2(p.x-this.x,p.z-this.z)-this.h);this.dt2=head?(Math.random()<.5?0:2):Math.abs(a)<1.2?[0,0,2,1][ri(0,3)]:[1,1,2][ri(0,2)]}}
}
