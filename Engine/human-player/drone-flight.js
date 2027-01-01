"use strict";
// FLYING THE KAMIKAZE DRONE: E at the launch rail starts it. You stay where you are and see through its camera. It turns
// towards the spot you aim at and explodes on whatever it touches. After that, or with E, you are back in your own eyes

// metres a second (slow, cruising, fast), seconds of fuel, metres in which people die, highest metres above the ground
const DRV=[33,50,57],DRFUEL=150,DRKILL=12,DRTOP=1100;
// the drone in the air, its propeller, and the empty rail it leaves behind
hidden('drone_fly',{name:'Drone',cat:5,fn(k){droneBody(k.m);k.col(-1.2,-.1,-1.4,1.2,.15,1.7,0)}});hidden('drone_prop',{name:'Propeller',cat:5,fn(k){droneProp(k.m);k.col(-.1,-.1,-1.7,.1,.1,-1.6,0)}});hidden('drone_rack',{name:'Launch rail',cat:5,fn(k){droneRack(k)}});
// the blades of a drone, read once from its model
const PROPB={},propBlades=(id,f,pv,ax)=>PROPB[id]||(PROPB[id]=(()=>{const m=new Mesh();f(m);return bladesOf(m,pv,ax)})());
Object.assign(Play.prototype,{
  droneNear(){const p=this.p;if(p.ride||p.dead||this.climb||this.zip||this.nest||this.peace&&0)return null;let b=null,bd=2.9;for(const o of this.w.near(p.x,p.z)){if(!TYPES[o.t].uav||o._gone||o._lit||Math.abs(o._y-p.y)>1.5)continue;const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<bd){bd=d;b=o}}return b},
  startDrone(o){const p=this.p,w=this.w,M=M4.mul(w.mat(o),M4.pose(...DRONE_AT,0,DRONE_UP,0)),k=[M[12],M[13],M[14]],r={t:'drone_rack',x:o.x,z:o.z,r:o.r,y:o.y||0,s:o.s||1,_y:o._y,_c:o._c,_s:o._s};need('drone_rack');need('drone_fly');need('drone_prop');o._gone=true;w.ex.push(r);w.ver++;
    this.uav={p:k,h:o.r,pt:DRONE_UP,rl:0,v:3,t:0,fuel:DRFUEL,rot:0,rack:r,nv:false,far:1,sig:1,rng:0,me:{h:p.h,q:p.pitch},fr:1,name:TYPES[o.t].name};p.h=o.r;p.pitch=DRONE_UP;p.zoom=0;p.z01=0;p.rel=0;this.pick=null;this.job=null;this.bino=false;for(const i of['fire','fire2','jump','use','aim'])this.in[i]=0;
    this.fx('shot_rpg',{at:k,v:1.2,rate:.8});this.snd.noise(1.2,1600,120,.8);for(let i=0;i<16;i++)this.smoke(k[0]-Math.sin(o.r)*1.6+rnd(-.3,.3),k[1]-.4,k[2]-Math.cos(o.r)*1.6+rnd(-.3,.3),rnd(.4,.9),[-Math.sin(o.r)*rnd(3,9),rnd(0,1.5),-Math.cos(o.r)*rnd(3,9)],.7)},
  // back to your own eyes. The drone flies on by itself if it still can
  leaveDrone(){const U=this.uav,p=this.p;if(!U)return;this.uav=null;p.h=U.me.h;p.pitch=U.me.q;p.zoom=0;p.z01=0;p.draw=0;this.in.fire=this.in.fire2=0;if(!U.dead){(this.loose||(this.loose=[])).push(U);if(U.nano&&this.state==='run'&&!p.dead)this.say('The drone flies back to you',1.8)}else if(U.res)this.say(U.res,3)},
  droneStep(U,dt,I){const w=this.w,p=this.p,on=this.uav===U;if(U.dead){if(I.use&&U.dead<2.6)U.dead=0;if((U.dead-=dt)<=0){U.dead=1e-3;if(on)this.leaveDrone();else if(this.loose)this.loose=this.loose.filter(q=>q!==U)}return}if(U.nano)return this.nanoStep(U,dt,I);
    U.t+=dt;U.fuel-=dt;U.rot+=dt*(U.fuel>0?lerp(48,112,clamp((U.v-DRV[0])/(DRV[2]-DRV[0]),0,1))*clamp(U.t/1.3,.05,1):8+U.v*.35);const g=w.outer?w.outer(U.p[0],U.p[2]):w.h(U.p[0],U.p[2]),alt=U.p[1]-g;U.alt=alt;let want=DRV[1],th=0,tp=.05;
    if(on){want=I.my>0?lerp(DRV[1],DRV[2],I.my):lerp(DRV[1],DRV[0],-I.my);p.h-=(I.mx||0)*1.05*dt;const far=Math.max(Math.abs(U.p[0]),Math.abs(U.p[2]))-w.edge()+240;U.edge=far>90;if(far>170)p.h=wrapA(U.h+clamp(wrapA(Math.atan2(-U.p[0],-U.p[2])-U.h),-.8,.8));p.h=wrapA(U.h+clamp(wrapA(p.h-U.h),-.85,.85));p.pitch=clamp(p.pitch,U.pt-.7,U.pt+.7);p.pitch=clamp(p.pitch,-1.35,alt>DRTOP?0:.62);th=p.h;tp=p.pitch;if(I.fire&&!U.fr&&U.t>1.2){this.droneHit(U,U.p,null,[0,-1,0]);return}U.fr=I.fire;if(I.use){I.use=0;this.leaveDrone();return}}else{th=U.h;tp=alt<25?.12:0}
    // the rocket throws it off the rail; then the propeller takes over
    if(U.t<1.1){U.v+=40*dt;if((U.sm=(U.sm||0)-dt)<0){U.sm=.03;const b=[Math.sin(U.h),Math.cos(U.h)];this.smoke(U.p[0]-b[0]*1.7,U.p[1]-.2,U.p[2]-b[1]*1.7,rnd(.3,.6),[-b[0]*5,rnd(-.4,.6),-b[1]*5],.72)}if(on)p.h=lerp(p.h,p.h,1)}
    else if(U.fuel>0)U.v+=clamp((want-Math.sin(U.pt)*13-U.v)*.9,-14,13)*dt;else{U.v+=(-3-Math.sin(U.pt)*11)*dt;U.v=Math.max(U.v,14);tp=Math.min(tp,-.22)}
    const k=U.t<.55?0:1,rate=clamp(wrapA(th-U.h)*2.6,-1.05,1.05)*k;U.h=wrapA(U.h+rate*dt);U.pt+=clamp((tp-U.pt)*3,-.95,.95)*k*dt;U.rl=lerp(U.rl,-rate*.95,Math.min(1,dt*4));
    const c=Math.cos(U.pt),d=[Math.sin(U.h)*c,Math.sin(U.pt),Math.cos(U.h)*c],l=U.v*dt,C=Math.cos(U.h),S=Math.sin(U.h);let best=l+1.7,hit=false,ob=null;for(const[s,b,n]of[[0,0,1.7],[1.1,1,-.2],[-1.1,1,-.2]]){const o=[U.p[0]+C*s-d[0]*b,U.p[1]-d[1]*b,U.p[2]-S*s-d[2]*b],q=w.ray(...o,...d,l+n+b,4,{step:.9,skip:U.rack});if(q.t<l+n+b-1e-3){const e=Math.max(0,q.t-b);if(e<best||!hit){best=e;ob=q.ground?null:q.obj;hit=true}}}
    for(const q of this.guards){if(q.dead)continue;const x=q.x-U.p[0],y=q.y+1-U.p[1],z=q.z-U.p[2],t=clamp(x*d[0]+y*d[1]+z*d[2],0,l+1.7);if(t<best+.5&&Math.hypot(U.p[0]+d[0]*t-q.x,U.p[2]+d[2]*t-q.z)<1.15&&Math.abs(U.p[1]+d[1]*t-q.y-1)<1.2){best=t;hit=true;ob=null}}
    if(!hit&&w.outer&&U.p[1]+d[1]*l<w.outer(U.p[0]+d[0]*l,U.p[2]+d[2]*l)+.15){hit=true;best=0}
    const to=hit?Math.max(0,best-.25):l;for(let i=0;i<3;i++)U.p[i]+=d[i]*to;if(hit){this.droneHit(U,[...U.p],ob,d);return}
    if(on&&(U.rt=(U.rt||0)-dt)<0){U.rt=.09;const q=w.ray(U.p[0]+d[0]*2,U.p[1]+d[1]*2,U.p[2]+d[2]*2,...d,900,4,{step:3,skip:U.rack});U.rng=q.t<899?q.t+2:0;const e=[p.x-U.p[0],p.y+1.5-U.p[1],p.z-U.p[2]],n=Math.hypot(...e),b=w.ray(...U.p,...v3.mul(e,1/n),n,2,{step:4,skip:U.rack}).t<n-1;U.dist=n;U.sig=lerp(U.sig,clamp(1.05-n/(w.edge()>HALF+300?5200:1100)-(b?.28:0),.3,1),.12)}
    if(!this.sx&&on&&(U.bz=(U.bz||0)-dt)<0){U.bz=.11;this.snd.noise(.13,240+U.v*3,90,.1)}},
  droneHit(U,k,obj,d){const a=this.kills,b=this.wrecks||0,j0=this.objs.filter(j=>j.done).length,on=this.uav===U,say=this.say;U.dead=3.2;U.end=[...k];this.earsHome();this.say=()=>{};
    try{for(const g of this.guards)if(!g.dead&&Math.hypot(g.x-k[0],g.z-k[2])<DRKILL&&Math.abs(g.y-k[1])<9)g.hit(300);this.boomW=35;try{this.blast(k,obj,d,true)}finally{this.boomW=0}this.chain(k,9.5,obj)}finally{delete this.say}
    if(this.bustDoors)this.bustDoors(k,7);this.crackNear(k,34);this.fuse.push({t:.07,f:()=>this.explode(k[0]+rnd(-1,1),k[1]+1.6,k[2]+rnd(-1,1),'c4',5)},{t:.16,f:()=>this.explode(k[0]+rnd(-2,2),k[1]+.6,k[2]+rnd(-2,2),'c4',5)});const D=Math.hypot(this.p.x-k[0],this.p.y-k[1],this.p.z-k[2]);if(D<15)this.hurt((15-D)*12);
    this.fuse.push({t:1.15,f:()=>{const n=this.kills-a,v=(this.wrecks||0)-b,j=this.objs.filter(j=>j.done).length-j0,L=[];if(j)L.push(j>1?j+' objectives':'objective done');if(v)L.push(v+(v>1?' vehicles':' vehicle'));if(n)L.push(n+(n>1?' soldiers':' soldier'));U.res=L.length?'Drone hit: '+L.join(', '):'The drone exploded';if(!on)this.say(U.res,3)}});if(!on&&this.loose)this.loose=this.loose.filter(q=>q!==U)},
  // its nose camera, or from behind (V)
  droneCam(){const U=this.uav;if(U.nano&&!U.dead)return this.nanoCam(U);const p=this.p,c=Math.cos(U.pt),f=[Math.sin(U.h)*c,Math.sin(U.pt),Math.cos(U.h)*c],C=Math.cos(U.h),S=Math.sin(U.h),r=U.rl*(U.far?.25:.62),up=[-C*r,1,S*r];
    // after the impact a second camera, further back, shows what it did
    if(U.dead){const w=this.w,a=v3.add(U.end,[0,2.2,0]),b=v3.norm([-Math.sin(U.h)-.35*C,.48,-Math.cos(U.h)+.35*S]);if(!U.cam){const s=U.nano?a[1]-=1.7:0,q=w.ray(...a,...b,38,4,{step:U.nano?.3:1.5});U.cam=v3.add(a,b,U.nano?clamp(q.t-.4,.8,8):clamp(q.t-1.5,9,37))}const e=[...U.cam];e[1]=Math.max(e[1],w.h(e[0],e[2])+(U.nano?.4:2));const g=v3.norm(v3.sub(a,e));return{e,f:g,h:Math.atan2(g[0],g[2]),q:Math.asin(g[1])}}
    if(U.far){const e=v3.add(v3.add(U.p,f,-6.5),[0,1.5,0]);e[1]=Math.max(e[1],this.w.h(e[0],e[2])+.5);return{e,f,h:U.h,q:U.pt,up}}return{e:v3.add(v3.add(U.p,f,1.85),[0,-.05,0]),f,h:U.h,q:U.pt,up}},
  dronePose(U){return M4.pose(...U.p,U.h,U.pt,U.rl)},
  drawDrones(R){for(const U of[this.uav,...(this.loose||[])]){if(!U||U.dead||U===this.uav&&!U.far&&!this.nanoHand(U))continue;if(U.nano){const f=clamp((Math.sin(U.h)*U.vel[0]+Math.cos(U.h)*U.vel[2])*.03,-.1,.36);this.drawNano(R,U.p,U.h,-f,U.rl,U.rot,U,this.time);continue}const M=this.dronePose(U);for(const m of need('drone_fly').parts)R.add(m,M);const b=propBlades('drone_prop',droneProp,[0,.02,0],2),s=bladeSpin(U,'prop',U.rot,b.P,this.time),T=M4.mul(M,M4.mul(M4.pose(0,.02,0,0,0,s.a),M4.pose(0,-.02,0,0)));R.sb.add(need('drone_prop').parts,b,T,s)}},
  // the picture of its camera: night vision green, however bright the day is
  droneEye(){const U=this.uav,E=this.w.env,l=E.sunC[1]*Math.max(.12,E.sunD[1])*.45+E.skyC[1];return U.nv&&!this.nanoHand(U)?{md:3,gn:[2.7,1.5,.85][kindOf(this.w.M)]/Math.max(l,.05)}:{md:1}}
});
{const P=Play.prototype,{step,nearThing,target,rideNear,shoot,equip,swap,reload,items}=P;
  const still=()=>({mx:0,my:0,run:0,fire:0,fire2:0,use:0,jump:0,up:0,dn:0,aim:0});
  P.step=function(dt){const U=this.uav;if(U&&(this.state!=='run'||this.p.dead))this.leaveDrone();if(this.uav){const I=this.in;this.in=still();try{step.call(this,dt)}finally{this.in=I}if(this.uav===U)this.droneStep(U,dt,I);I.use=I.jump=0}else step.call(this,dt);if(this.loose?.length)for(const q of[...this.loose])this.droneStep(q,dt,still())};
  P.nearThing=function(){if(this.uav)return this.uav.dead||this.nanoHand(this.uav)?null:{text:this.uav.nano?'Call the drone back':'Leave the drone',go:()=>this.leaveDrone()};const n=nearThing.call(this);if(n)return n;const o=this.droneNear();return o?o.use===false?{text:'The drone is locked',go:()=>{this.fx('dry');this.say('You cannot use this drone',1.6)}}:{text:'Launch the kamikaze drone',go:()=>this.startDrone(o)}:null};
  P.target=function(){return this.uav?null:target.call(this)};P.rideNear=function(...a){return this.uav?null:rideNear.apply(this,a)};{const Q=Play2.prototype,o=Q.openMap;Q.openMap=function(){if(!this.uav)return o.call(this)}}
  P.shoot=function(){if(!this.uav)return shoot.call(this)};P.equip=function(g){if(!this.uav)return equip.call(this,g)};P.swap=function(d){if(!this.uav)return swap.call(this,d)};P.reload=function(){if(!this.uav)return reload.call(this)};
  // while you fly, your own body kneels beside the rail
  P.items=function(){items.call(this);this.drawDrones(this.R);const U=this.uav;if(U&&!this.nanoHand(U)){const p=this.p,X=this.app.X;(this.desk?drawSoldier2:drawSoldier)(this.R,X.heroLo,X.gunLo,{x:p.x,y:p.y,z:p.z,h:U.me.h,cy:0,v:0,kn:1,ph:0,amp:0,aim:.1,gun:'rifle',side:1,t:0,nv:this.nvOn})}}}
