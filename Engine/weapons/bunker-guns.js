"use strict";
// BUNKER MACHINE GUNS: a heavy machine gun on a fixed mount behind every firing slit of a bunker. You can use them,
// and so can the soldiers of the bunker (computer/gunners.js). A building type gets them with nests:[[x,z,turn],...]

const NGY=1.5,NGA=.7,NGP=[-.175,.24],BELT=100,BELTS=4;          // height of the barrel, how far it turns, tilts; rounds in a belt, spare belts
GUNS.hmg={name:'Heavy machine gun',mag:BELT,dmg:95,gap:.098,noise:150,spread:.006,zoom:1.7,auto:1,rel:3.4,kick:.5,hip:[0,0,0],ads:[0,0,0],vol:1.1};

// the part that turns. 0,0,0 is where it sits on the mount; it points along +z
function hmgMesh(m){const L=Mesh.lod,C=0x3d4346,D=0x272b2d,S=0x596164,P=MT.GUN,t=(a,b,r,c=C,n=14,mt=P,cap=.15)=>m.tube([a,b],r,L?6:n,c,{mt,cap}),B=(x0,y0,z0,x1,y1,z1,c=C,o={})=>m.box(x0,y0,z0,x1,y1,z1,c,{mt:P,bv:L?0:.005,...o});
  // receiver, feed cover, rear plate
  B(-.045,-.055,-.34,.045,.04,.17);B(-.05,.034,-.2,.05,.068,.1,S);B(-.04,.06,-.14,.04,.074,.04,D);B(-.055,-.06,-.365,.055,.05,-.335,S);B(-.035,-.075,-.1,.035,-.05,.1,D);
  // barrel with cooling rings, gas tube, muzzle brake
  t([0,.004,.16],[0,.004,.44],.031,S);t([0,.004,.42],[0,.004,.93],.019,C);if(!L)for(let i=0;i<13;i++)t([0,.004,.2+i*.018],[0,.004,.208+i*.018],.037,C,14,P,.02);t([0,-.036,.15],[0,-.036,.52],.011,D,8);B(-.016,-.046,.5,.016,.02,.53,S);
  t([0,.004,.91],[0,.004,1.0],.03,D);if(!L)for(const z of[.935,.965])B(-.034,-.008,z-.006,.034,.016,z+.006,0x0c0d0e,{bv:0});
  // sights: a notch at the back, a post in a ring in front
  for(const s of[-1,1])B(s*.02-.006,.066,-.165,s*.02+.006,.096,-.15,D,{bv:0});B(-.026,.066,-.165,.026,.078,-.15,D,{bv:0});B(-.004,.03,.425,.004,.092,.435,D,{bv:0});if(!L)for(let i=0;i<14;i++){const a=i/14*6.2832,b=(i+1)/14*6.2832,q=a=>[Math.cos(a)*.022,.092+Math.sin(a)*.022,.43];m.tube([q(a),q(b)],.0028,4,D,{mt:P,cap:0})}
  // two spade handles with the trigger between them
  for(const s of[-1,1]){t([s*.085,-.035,-.43],[s*.085,.075,-.43],.0145,0x3a2a1c,10,MT.POLY,.4);for(const y of[-.028,.068])t([s*.04,y,-.36],[s*.085,y,-.43],.008,S,6)}B(-.02,-.012,-.385,.02,.018,-.362,0x8a2a1c,{bv:0});
  // charging handle, belt box with the belt going in on the left
  t([-.045,-.01,-.1],[-.095,-.01,-.1],.009,S,8);B(.075,-.15,-.13,.245,.03,.07,0x566044,{mt:MT.PAINT});B(.07,.024,-.135,.25,.038,.075,0x475038,{mt:MT.PAINT});B(.045,-.09,-.06,.08,-.06,.02,S);
  if(!L)for(let i=0;i<7;i++){const u=i/6,x=lerp(.15,.045,u),y=.038+Math.sin(u*2.6)*.035;m.tube([[x,y,-.075],[x,y,.0]],.0075,7,0xb08a3a,{mt:4,cap:.3});m.tube([[x,y,0],[x,y,.035]],[.006,.002],6,0x9a5a34,{mt:4,cap:.3})}}
hidden('hmg_gun',{name:'Heavy machine gun',cat:2,lift_:1,fn(k){hmgMesh(k.m);k.col(-.1,-.1,-.4,.1,.1,1,0)}});
// the part that is fixed: foot plate, column, fork, a shelf with spare belts. dx,dz: the way the gun looks
function hmgMount(k,x,z,r){const F=Math.sin(r),C=Math.cos(r),y=.15,m=k.m,L=Mesh.lod,Q=(a,h,b)=>[x+a*C+b*F,y+h,z-a*F+b*C],t=(a,b,r,c,n=12)=>m.tube([a,b],r,L?6:n,c,{mt:4,cap:.15}),G=0x4a5140;
  t(Q(0,0,-.2),Q(0,.03,-.2),.23,0x3d4336,20);for(let i=0;i<3;i++){const a=i*2.094+.5;t(Q(Math.cos(a)*.19,.02,-.2+Math.sin(a)*.19),Q(0,.34,-.2),.017,G,6)}t(Q(0,.02,-.2),Q(0,1.1,-.2),.042,G);t(Q(0,.62,-.2),Q(0,.72,-.2),.055,0x3d4336);t(Q(0,1.08,-.2),Q(0,1.2,-.06),.034,G);t(Q(0,1.19,-.06),Q(0,1.27,0),.034,G);t(Q(-.065,1.27,0),Q(.065,1.27,0),.026,0x3d4336);for(const s of[-1,1])t(Q(s*.06,1.26,0),Q(s*.06,1.37,0),.012,G,6);
  // ammunition cans beside it
  for(const[a,b,h]of[[.62,.02,0],[.62,-.2,0],[.62,-.1,.2]]){const p=Q(a,h,b),c=Math.abs(C)>.5,w=c?.15:.09,d=c?.09:.15;k.b(p[0]-w,p[1],p[2]-d,p[0]+w,p[1]+.19,p[2]+d,0x55603f,{f:0,mt:0,bv:L?0:.008})}const p=Q(0,0,-.2);k.col(p[0]-.12,y,p[2]-.12,p[0]+.12,y+1.1,p[2]+.12,1)}

Object.assign(World.prototype,{
  hangNests(){this.nests=[];for(const o of this.M.obj){const L=TYPES[o.t].nests;if(!L||o._gone)continue;need('hmg_gun');L.forEach((n,i)=>this.nests.push({o,i,x:n[0],z:n[1],a:n[2],yaw:0,pitch:0,by:null,am:BELT,re:BELT*BELTS,kick:0}))}},
  // place of a gun in the world. yaw is measured from the middle of its slit
  nestAt(N){const o=N.o,s=o.s||1,c=Math.cos(o.r),n=Math.sin(o.r);N.h=o.r+N.a;N.p=[o.x+(N.x*c+N.z*n)*s,o._y+NGY*s,o.z+(-N.x*n+N.z*c)*s];N.fy=o._y+.15*s;N.M=M4.pose(...N.p,N.h+N.yaw,N.pitch,0);N.mz=mpt(N.M,[0,.004,1.02]);return N},
  // where a man stands who holds it
  nestStand(N,d=.8){const h=N.h+N.yaw;return[N.p[0]-Math.sin(h)*d,N.p[2]-Math.cos(h)*d]},
  drawNests(o){const R=this.R,e=o.eye,F=(o.play?70*(o.zf||1):90)**2;for(const N of this.nests||[]){if(N.o._gone)continue;const q=N.o,d=(q.x-e[0])**2+(q._y-e[1])**2+(q.z-e[2])**2;if(d>F)continue;this.nestAt(N);if(!R.sees(...N.p,1.2))continue;R.dt=null;const T=TYPES.hmg_gun,M=N.kick>.01?M4.mul(N.M,M4.pose(0,0,-N.kick*.022,0,0,0)):N.M;for(const m of d>500&&T.lo?T.lo:T.parts)R.add(m,M)}}
});
{const h=World.prototype.hang,d=World.prototype.drawDoors;World.prototype.hang=function(){h.call(this);this.hangNests()};World.prototype.drawDoors=function(o){d.call(this,o);this.drawNests(o)}}

// ---- you at the gun
Object.assign(Play.prototype,{
  nestNear(){const p=this.p,w=this.w;if(p.ride||p.dead||this.climb||p.crouch&&0)return null;let b=null,bd=1.15;for(const N of w.nests||[]){if(N.by||N.o._gone||Math.abs(N.o.x-p.x)>9||Math.abs(N.o.z-p.z)>9)continue;w.nestAt(N);if(Math.abs(N.fy-p.y)>1)continue;const[x,z]=w.nestStand(N,.7),d=Math.hypot(x-p.x,z-p.z);if(d<bd&&Math.abs(wrapA(Math.atan2(N.p[0]-p.x,N.p[2]-p.z)-p.h))<1.2){bd=d;b=N}}return b},
  takeNest(N){const p=this.p;this.nest=N;N.by='you';N.was=p.gun;p.gun='hmg';p.ammo.hmg=N.am;p.res.hmg=N.re;Object.assign(p,{zoom:0,z01:0,rel:0,cd:.35,draw:.4,shot:9,crouch:false,run:0,wx:0,wz:0,spd:0,vy:0,h:wrapA(N.h+N.yaw),pitch:N.pitch});this.pick=this.job=null;if(this.bino)this.bino=false;this.fx('cloth');this.fx('bolt',{delay:.2,v:.9});this.nestT=this.time+4;this.nestStep(0)},
  leaveNest(){const N=this.nest,p=this.p;if(!N)return;this.nest=null;N.by=null;N.am=p.ammo.hmg;N.re=p.res.hmg;N.kick=0;p.gun=p.has[N.was]?N.was:'pistol';[p.x,p.z]=this.w.nestStand(N,.85);p.y=N.fy;Object.assign(p,{rel:0,zoom:0,z01:0,draw:0,shot:9,cd:0});this.in.fire=0;this.fx('cloth')},
  nestStep(dt){const N=this.nest,p=this.p,w=this.w;this.in.jump=0;w.nestAt(N);N.yaw=clamp(wrapA(p.h-N.h),-NGA,NGA);p.pitch=N.pitch=clamp(p.pitch,...NGP);p.h=wrapA(N.h+N.yaw);w.nestAt(N);N.kick=p.kick;const b=.74,u=lerp(.168,.12,p.z01),S=Math.sin(p.h),C=Math.cos(p.h),s=Math.sin(p.pitch),c=Math.cos(p.pitch),k=-c*b-s*u;p.x=N.p[0]+S*k;p.z=N.p[2]+C*k;p.y=N.fy;p.eye=N.p[1]-s*b+c*u-p.y;p.spd=0;p.vy=0;if(this.desk)this.hear=0},
  // both hands on the handles, seen from behind the gun
  nestHands(){const N=this.nest,X=this.app.X.gun,R=this.R,K=M4.mul(N.M,M4.pose(0,0,-N.kick*.022,0,0,0));this.muz=N.mz;this.ejp=mpt(K,[-.07,-.02,-.02]);R.add(X.handR,M4.mul(K,M4.pose(-.085,.105,-.415,.12,0,0)));R.add(X.handV,M4.mul(K,M4.pose(.085,.105,-.415,-.12,0,0)))}
});
{const P=Play.prototype,{shoot,arms,nearThing,target,rideNear,equip,swap}=P;
  // the bullet leaves the barrel, not your eye, and goes to the spot in the middle of the screen
  P.shoot=function(){const N=this.nest;if(!N)return shoot.call(this);const p=this.p,h=p.h,q=p.pitch,c=Math.cos(q),e=[p.x,p.y+p.eye,p.z],d=[Math.sin(h)*c,Math.sin(q),Math.cos(h)*c],r=Math.max(6,this.w.ray(...e,...d,300,4,{skip:N.o}).t),T=v3.add(e,d,r),m=N.mz,g=v3.sub(T,m),[ox,oz,oe]=[p.x,p.z,p.eye],H=Math.atan2(g[0],g[2]),Q=Math.atan2(g[1],Math.hypot(g[0],g[2]));p.x=m[0];p.z=m[2];p.eye=m[1]-p.y;p.h=H;p.pitch=Q;shoot.call(this);p.x=ox;p.z=oz;p.eye=oe;p.h=h+wrapA(p.h-H);p.pitch=q+p.pitch-Q};
  P.arms=function(...a){return this.nest?this.nestHands():arms.apply(this,a)};
  P.nearThing=function(){if(this.nest)return{text:'Leave the machine gun',go:()=>this.leaveNest()};const N=this.nestNear();return N?{text:'Use the machine gun',go:()=>this.takeNest(N)}:nearThing.call(this)};
  P.target=function(){return this.nest?null:target.call(this)};P.rideNear=function(...a){return this.nest?null:rideNear.apply(this,a)};
  P.equip=function(g){if(this.nest)this.leaveNest();return equip.call(this,g)};P.swap=function(d){if(!this.nest)swap.call(this,d)};
  // name and rounds in the corner while you hold it
  const hud=App.prototype.rideHud;App.prototype.rideHud=function(){const G=this.play,N=G.nest,W=$('ride');if(!N&&this.nk){this.nk=null;this.rk0=null;this.rk1=null}hud.call(this);if(!N)return;if(!this.touchUI&&G.time>G.nestT)$('tUse').hidden=true;const p=G.p,t=p.rel>0?'New belt '+p.rel.toFixed(1)+' s':p.ammo.hmg+' rounds',k=t+p.res.hmg;W.hidden=false;$('dk').classList.add('riding');$('cross').style.display=G.map?'none':'';if(!this.nk)$('dkeys').replaceChildren(...[['Fire','Left button'],['Closer','Right button'],['New belt','R'],['Leave it','E'],['Alarm','O'],['Map and objectives','M']].flatMap((q,i)=>[i?el('br'):null,q[0]+' ',el('b',{textContent:q[1]})]).filter(Boolean));if(k!==this.nk){this.nk=k;$('rideT').replaceChildren(el('b',{textContent:GUNS.hmg.name}),el('span',{textContent:t}),el('span',{textContent:p.res.hmg+' spare'}));const b=$('rideB');b.style.transform=`scaleX(${p.ammo.hmg/BELT})`;b.style.background=p.ammo.hmg<20?'#e8442a':'#e9e2c8'}}}
