"use strict";
// TANK GUNS: the turret that turns, the cannon that tilts and recoils, and the machine gun of the commander

// turret pivot, cannon pivot and length, machine gun pivot and length, seen from the middle of the tank
const TK={z:-.15,br:[0,1.68,.95],len:5.77,mg:[-.5,2.6,-.12],ml:1.34};
Object.assign(Rover.prototype,{
  // a point on the turret, turned with it
  tp(v){const s=Math.sin(this.tu),c=Math.cos(this.tu),z=v[2]-TK.z;return[v[0]*c+z*s,v[1],TK.z-v[0]*s+z*c]},
  tm(){const z=this.D.sal?RL.z:TK.z;return M4.mul(M4.pose(0,0,z,this.tu),M4.pose(0,0,-z,0))},
  barrelAt(z){const p=this.gp||0,l=z-TK.br[2];return this.tp([0,TK.br[1]+Math.sin(p)*l,TK.br[2]+Math.cos(p)*l])},
  mgAt(l){const P=this.tp(TK.mg),a=this.mu||0,q=this.mp||0;return[P[0]+Math.sin(a)*Math.cos(q)*l,P[1]+Math.sin(q)*l,P[2]+Math.cos(a)*Math.cos(q)*l]},
  // turret, cannon and machine gun follow a spot at their own speed; returns how far the turret still has to turn
  tankAim(T,dt,rate,fast){const M=this.b._m,q=v3.sub(T,[M[12],M[13],M[14]]),s2=(this.b.s||1)**2,D=i=>(q[0]*M[i]+q[1]*M[i+1]+q[2]*M[i+2])/s2,x=D(0),y=D(4),z=D(8),to=(v,w,r)=>v+clamp(wrapA(w-v)*7,-r,r)*dt,a=Math.atan2(x,z-TK.z),h=Math.max(.5,Math.hypot(x,z-TK.z)-1.1);
    this.tu=wrapA(to(this.tu,a,rate));this.gp=to(this.gp||0,clamp(Math.atan2(y-TK.br[1],h),-.13,.36),.7);const P=this.tp(TK.mg);this.mu=wrapA(to(this.mu||0,Math.atan2(x-P[0],z-P[2]),fast));this.mp=to(this.mp||0,clamp(Math.atan2(y-P[1],Math.hypot(x-P[0],z-P[2])),-.4,1.1),fast);return Math.abs(wrapA(a-this.tu))},
  // one shell. to: where it should land; without it the shell goes where the barrel points
  shell(to){const G=this.G,M=this.b._m,m=mpt(M,this.barrelAt(TK.len)),e=mpt(M,this.barrelAt(2.4)),d=v3.norm(v3.sub(to||m,e)),R=G.R;this.muz=m;this.flash=.09;this.rc=1;this.kick(-.12,Math.cos(this.tu)*.34,Math.sin(this.tu)*.42);G.boom=[...m,3];G.rockets.push({p:[...e],d,v:190,t:2.6,s:0,shell:1,skip:this.b});
    if(G.sx?.has('shot_tank'))G.fx('shot_tank',{at:m,max:1800});else{G.fx('boom',{at:m,rate:1.45,v:.95});G.fx('shot_sniper',{at:m,rate:.55,v:1.3})}G.noiseAt(m,.9,1500,50,1,16);for(let i=0;i<12;i++){const v=rnd(4,17);G.smoke(m[0]+d[0]*i*.12,m[1]+d[1]*i*.12,m[2]+d[2]*i*.12,rnd(.5,1),[d[0]*v+rnd(-1.6,1.6),d[1]*v+rnd(-.3,1.4),d[2]*v+rnd(-1.6,1.6)],.62)}for(let i=0;i<10;i++)R.part(...m,d[0]*rnd(3,12)+rnd(-1.5,1.5),d[1]*8+rnd(-1,1.5),d[2]*rnd(3,12)+rnd(-1.5,1.5),rnd(.5,1.1),1.5,rnd(.07,.16),1,.66,.26,.95,1);
    const p=G.p,k=Math.hypot(p.x-m[0],p.z-m[2]);if(p.shk!==undefined&&k<40)p.shk=Math.max(p.shk,.5*(1-k/45))},
  // ---- a crew from the computer
  tankArm(dt){const G=this.G,p=G.p,fight=this.hot>0&&this.last&&!p.dead;this.rc=Math.max(0,(this.rc||0)-dt*1.7);this.rel=(this.rel??rnd(2,3.5))-(fight?dt:0);if(!fight){const k=Math.min(1,dt*.8);this.tu=wrapA(this.tu-clamp(this.tu,-.5*dt,.5*dt));this.gp=lerp(this.gp||0,0,k);this.mu=wrapA((this.mu||0)-clamp(this.mu||0,-dt,dt));this.mp=lerp(this.mp||0,0,k);return}
    const off=this.tankAim(this.sees?[p.x,p.y+p.eye*.6,p.z]:[this.last[0],G.w.h(...this.last)+1,this.last[1]],dt,.85,2.4);if(!this.sees)return;const d=Math.hypot(p.x-this.x,p.z-this.z);
    if(this.rel<=0&&off<.05&&d>11){const r=(rnd(2.6,5.8)+Math.min(5,p.spd)*.55+d*.02)*(1.3-.2*(this.src.skill??1)),q=rnd(6.283),x=p.x+Math.sin(q)*r,z=p.z+Math.cos(q)*r;
      // he does not fire on his own people
      if(G.guards.some(g=>!g.dead&&Math.hypot(g.x-x,g.z-z)<8.5))this.rel=.7;else{this.shell([x,G.w.h(x,z)+.15,z]);this.rel=rnd(6.5,9)}}
    const a=wrapA(Math.atan2(p.x-this.x,p.z-this.z)-this.h);if(!this.cmd&&(this.sh-=dt)<=0&&Math.abs(wrapA(a-this.mu))<.2)this.burst(a)},
  // ---- you: the crosshair says where to, the turret follows
  tankGunner(dt,I){const G=this.G,p=G.p,w=G.w,E=G.aimCam(this),q=w.ray(...E.e,...E.f,420,4,{skip:this.b}),T=[0,1,2].map(i=>E.e[i]+E.f[i]*Math.max(q.t,5));this.rc=Math.max(0,(this.rc||0)-dt*1.7);this.tankAim(T,dt,1.35,6);
    const r0=this.rel;if(this.rel>0&&(this.rel-=dt)<=0){G.fx('bolt',{v:1.4,rate:.7});if(this.shells>0)G.say('Cannon loaded',.9)}if(r0>2.4&&this.rel<=2.4)G.fx('magin',{v:1.6,rate:.6});
    // where the barrel really points
    const M=this.b._m,m=mpt(M,this.barrelAt(TK.len)),e=mpt(M,this.barrelAt(2.4)),d=v3.norm(v3.sub(m,e)),b=w.ray(...e,...d,420,4,{skip:this.b,step:2.5});this.mark=v3.add(e,d,Math.min(b.t,260));if(p.dead)return;
    if(I.fire&&!this.sel&&this.rel<=0){if(this.shells>0){this.shells--;this.rel=4.6;this.shell();for(const g of G.guards)if(!g.dead&&Math.hypot(g.x-this.x,g.z-this.z)<150)g.alert(this.x,this.z,true)}else{this.rel=.6;G.fx('dry');G.say('No shells left. Use the machine gun',1.4)}}
    if((I.fire2||I.fire&&this.sel)&&this.cd<=0){if(this.rnds<=0){this.cd=.4;G.fx('dry');G.say('The machine gun is empty',1);return}const k=mpt(M,this.mgAt(TK.ml)),t=v3.norm(v3.sub(T,k)),l=v3.norm(v3.sub(k,mpt(M,this.mgAt(0))));if(v3.dot(t,l)<.93)return;this.cd=.088;this.rnds--;this.muz=k;this.flash=.05;G.volley(k,v3.norm(v3.add(t,[rnd(-.007,.007),rnd(-.005,.005),rnd(-.007,.007)])),this)}}
});
