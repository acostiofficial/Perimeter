"use strict";
// GUNNERS: the soldiers of a bunker. They stay inside, hold one of its machine guns, and change to the gun whose slit
// looks your way. If you get into the bunker they let go of it and use their rifle. How many: o.crew of the bunker

GW.hmg={g:'hmg',n:'Machine gun',b:9,t:.105,d:1.15,r:1.6};
const crewOf=o=>TYPES[o.t].nests?o.crew??1:0;
const gunnerOf=B=>class extends B{
  constructor(b,i,G){const w=G.w,N=w.nests.filter(n=>n.o===b),n=N[i];w.nestAt(n);const[x,z]=w.nestStand(n),y=n.fy;super({t:'guard',x,z,y:y-w.h(x,z),r:n.h,s:1,stand:true,loop:true,route:[],weapon:'hmg',skill:b.skill??1},G);this.b=b;this.N=N;this.fixed=true;this.y=y;this.hold(n);this.off=0}
  go(){}
  hold(n){if(this.n)this.n.by=null;this.n=n;n.by=this;this.mv=null;this.h0=n.h;this.gun='hmg';this.gw=GW.hmg}
  drop_(){if(this.n&&this.n.by===this)this.n.by=null;this.grip=null;this.gun='ak';this.gw=GW.rifle}
  hit(d,head){const g=this.gun;this.gun='ak';super.hit(d,head);if(this.dead)this.drop_();else this.gun=g}
  step(dt){if(this.dead)return super.step(dt);const G=this.G,w=G.w,p=G.p,n=this.n,at=!this.mv&&!this.free;w.nestAt(n);
    // he looks along the barrel, through the slit
    if(at){this.x=this.px=n.p[0];this.z=this.pz=n.p[2];this.y=n.p[1]-1.62}else this.y=n.fy;
    super.step(dt);if(this.dead)return;if(at)this.y=n.fy;const L=this.last,on=this.state!=='patrol'&&L,[lx,lz]=w.loc(this.b,p.x,p.z),B=TYPES[this.b.t].bb,ins=!p.dead&&!G.peace&&Math.abs(lx)<3.75&&Math.abs(lz)<3.4&&Math.abs(p.y-n.fy)<1.8;
    // somebody is in the bunker: he turns round with his rifle
    if(this.free){if(ins&&this.state!=='patrol'||this.sees)this.off=2.5;if((this.off-=dt)<0){this.free=false;this.walkTo(n)}return}
    if(ins&&(this.state==='combat'||this.det>.3||Math.hypot(p.x-this.x,p.z-this.z)<1.6&&this.state!=='patrol')){this.free=true;this.off=2.5;this.drop_();const s=w.nestStand(n);this.x=this.px=s[0];this.z=this.pz=s[1];n.want=0;return}
    if(this.mv){const T=w.nestStand(this.mv),dx=T[0]-this.x,dz=T[1]-this.z,d=Math.hypot(dx,dz),v=Math.min(d,2.7*dt);if(this.mv.by&&this.mv.by!==this){this.mv=this.N.find(q=>!q.by||q.by===this)||this.mv;return}if(d<.06){this.hold(this.mv);this.h=this.n.h+this.n.yaw}else{this.x+=dx/d*v;this.z+=dz/d*v;this.h=wrapA(this.h+clamp(wrapA(Math.atan2(dx,dz)-this.h),-9*dt,9*dt));this.ph+=v*3.1;this.amp=lerp(this.amp,.8,Math.min(1,dt*8));this.shot=Math.max(this.shot,.3)}return}
    // the gun follows him, as far as the slit allows
    const a=wrapA(this.h-n.h),want=on?wrapA(Math.atan2(L[0]-n.p[0],L[1]-n.p[2])-n.h):0;n.yaw+=clamp(clamp(a,-NGA,NGA)-n.yaw,-2.6*dt,2.6*dt);this.h=wrapA(n.h+n.yaw);
    let q=0;if(on&&!p.dead){const D=Math.hypot(p.x-n.p[0],p.z-n.p[2]);q=this.sees?Math.atan2(p.y+p.eye*.7-n.p[1],D):0}n.pitch+=clamp(clamp(q,...NGP)-n.pitch,-1.5*dt,1.5*dt);n.kick=this.flash>0?1:n.kick*Math.max(0,1-14*dt);
    if(on&&Math.abs(want)>NGA+.06&&(this.off+=dt)>.5){this.off=0;const b=this.N.filter(k=>k!==n&&!k.by).map(k=>[Math.abs(wrapA(Math.atan2(L[0]-w.nestAt(k).p[0],L[1]-k.p[2])-k.h)),k]).sort((a,b)=>a[0]-b[0])[0];if(b&&b[0]<Math.min(NGA+.1,Math.abs(want)-.2)){const s=w.nestStand(n);this.x=this.px=s[0];this.z=this.pz=s[1];this.walkTo(b[1]);return}}else if(Math.abs(want)<=NGA+.06)this.off=0;
    w.nestAt(n);const s=w.nestStand(n);this.x=s[0];this.z=s[1];this.muz=n.mz;this.grip=[mpt(n.M,[-.085,.02,-.44]),mpt(n.M,[.085,.02,-.44])]}
  walkTo(k){this.drop_();this.n.kick=0;k.by=this;this.n=k;this.mv=k}
};
const Gunner=gunnerOf(Guard),Gunner2=gunnerOf(Guard2);
// hands of a man on the two handles, in his own space
function gripIn(g){const c=Math.cos(g.h),s=Math.sin(g.h);return g.grip.map(p=>{const x=p[0]-g.x,z=p[2]-g.z;return[x*c-z*s,p[1]-g.y,x*s+z*c]})}
Play.prototype.manBunkers=function(C){for(const n of this.w.nests||[])n.by=null;if(this.peace)return;for(const o of this.w.M.obj)for(let i=0;i<Math.min(crewOf(o),TYPES[o.t].nests?.length||0);i++)this.guards.push(new C(o,i,this))};
