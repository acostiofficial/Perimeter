"use strict";
// THE POCKET DRONE: you always carry five. G starts one from your hand and you see through its cameras. It steers like
// the kamikaze drone, only slower, and it can stand still in the air. Its battery lasts a minute. It carries a small
// charge against people, which leaves vehicles, buildings and targets alone. E calls it back into your pack

// n how many you carry, life seconds of battery, v slow, cruising and fast (metres a second), kill and wound: metres
// around the charge, top the highest it climbs, up the time it takes to leave your hand, size how big it is drawn
const NANO={n:5,life:60,v:[0,6,12],kill:3.2,wound:5.5,top:120,up:.85,size:1.5};
hidden('nano_fly',{name:'Pocket drone',cat:5,fn(k){nanoBody(k.m);k.col(-.02,-.02,-.12,.02,.03,.07,0)}});hidden('nano_rot',{name:'Rotor',cat:5,fn(k){nanoRotor(k.m);k.col(-.01,0,-.06,.01,.03,.06,0)}});hidden('nano_tail',{name:'Tail rotor',cat:5,fn(k){nanoTail(k.m);k.col(0,0,-.12,.01,.02,-.11,0)}});
Object.assign(Play.prototype,{
  nanoN(){return this.nanos??NANO.n},
  canNano(){const p=this.p;return this.state==='run'&&!p.dead&&!p.ride&&!this.uav&&!this.map&&!this.climb&&!this.zip&&!this.nest&&!this.job&&!this.pick},
  startNano(){const p=this.p,w=this.w;if(!this.canNano())return;if(!this.nanoN()){this.fx('dry');this.say('No drones left',1.6);return}const s=Math.sin(p.h),c=Math.cos(p.h),e=[p.x,p.y+p.eye,p.z];if(w.ray(...e,s,0,c,1,4,{step:.3}).t<.85){this.fx('dry');this.say('No room to start the drone here',1.8);return}
    for(const i of['nano_fly','nano_rot','nano_tail'])need(i);this.nanos=this.nanoN()-1;const k=[e[0]+s*.55-c*.05,e[1]-.2,e[2]+c*.55+s*.05];
    this.uav={nano:1,p:k,h:p.h,pt:0,rl:0,v:0,vel:[0,0,0],t:0,fuel:NANO.life,max:NANO.life,rot:0,nv:false,far:1,sig:1,rng:0,me:{h:p.h,q:p.pitch},fr:1,name:'Pocket drone',path:[[...k]]};p.pitch=0;p.zoom=0;p.z01=0;p.rel=0;this.bino=false;for(const i of['fire','fire2','jump','use','aim'])this.in[i]=0;this.fx('cloth');this.fx('beep',{v:.5});this.snd.noise(.5,2600,700,.12)},
  // still in front of your eyes, on its way out of your hand
  nanoHand(U){return!!U&&!!U.nano&&!U.dead&&U.t<NANO.up},
  nanoStep(U,dt,I){const w=this.w,p=this.p,on=this.uav===U,g=w.h(U.p[0],U.p[2]);U.t+=dt;U.fuel-=dt;U.rot+=dt*(U.fuel>0?70+3*(U.v||0):25);U.alt=U.p[1]-g;let want=[0,0,0],th=U.h,tp=0;
    if(this.nanoHand(U)){want=[0,.5,0];th=U.h=p.h;U.pt=0}
    else if(on){p.h-=(I.mx||0)*1.7*dt;p.h=wrapA(U.h+clamp(wrapA(p.h-U.h),-1.1,1.1));p.pitch=clamp(clamp(p.pitch,U.pt-1,U.pt+1),-1.45,1.1);th=p.h;tp=p.pitch;const s=I.my>0?lerp(NANO.v[1],NANO.v[2],I.my):lerp(NANO.v[1],NANO.v[0],-(I.my||0)),c=Math.cos(U.pt);want=[Math.sin(U.h)*c*s,Math.sin(U.pt)*s+((I.up?1:0)-(I.dn?1:0))*3.5,Math.cos(U.h)*c*s];
      if(I.fire&&!U.fr){this.nanoPop(U);return}U.fr=I.fire;if(I.use){I.use=0;this.leaveDrone();return}const q=U.path[U.path.length-1];if(Math.hypot(U.p[0]-q[0],U.p[1]-q[1],U.p[2]-q[2])>1)U.path.push([...U.p]);const f=Math.max(Math.abs(U.p[0]),Math.abs(U.p[2]))-w.edge();U.edge=f>-14}
    else{
      // on its way back: straight to you when nothing is between, otherwise the way it came, or over the top
      const to=[p.x,p.y+1.25,p.z],e=v3.sub(to,U.p),l=Math.hypot(...e)||1;if(l<1.1){this.loose=this.loose.filter(q=>q!==U);this.nanos=Math.min(NANO.n,this.nanoN()+1);this.fx('take',{v:.7});this.say('The drone is back in your pack',1.8);return}if((U.lt=(U.lt||0)-dt)<0){U.lt=.25;U.see=w.ray(...U.p,...v3.mul(e,1/l),l,4,{step:.8}).t>l-.5}
      let a=to;if(!U.see){while(U.path.length&&Math.hypot(...v3.sub(U.path[U.path.length-1],U.p))<.7)U.path.pop();a=U.path[U.path.length-1]||(U.p[1]<to[1]+24&&Math.hypot(e[0],e[2])>2?[U.p[0],to[1]+26,U.p[2]]:[to[0],U.p[1]+(Math.hypot(e[0],e[2])<2?-3:0),to[2]])}const d=v3.sub(a,U.p),n=Math.hypot(...d)||1;want=v3.mul(d,Math.min(NANO.v[2],2+n*2)/n);if(Math.hypot(d[0],d[2])>.4)th=Math.atan2(d[0],d[2])}
    if(U.fuel<=0)want=[want[0]*.25,-2.4,want[2]*.25];else if(U.alt>NANO.top&&want[1]>0)want[1]=0;
    const turn=clamp(wrapA(th-U.h)*7,-2.8,2.8);U.h=wrapA(U.h+turn*dt);U.pt+=clamp((tp-U.pt)*7,-2.6,2.6)*dt;U.rl=lerp(U.rl,-turn*.12*clamp(U.v/8,.15,1),Math.min(1,dt*5));const k=1-Math.exp(-3.2*dt),V=U.vel;for(let i=0;i<3;i++)V[i]=lerp(V[i],want[i],k);
    const down=this.nanoMove(U,dt);U.v=Math.hypot(...V);if(U.fuel<=0&&down){this.nanoDown(U);return}
    if(on&&U.t>NANO.up+.2)for(const q of this.guards)if(!q.dead&&Math.hypot(q.x-U.p[0],q.z-U.p[2])<.5&&U.p[1]>q.y&&U.p[1]<q.y+2){this.nanoPop(U);return}
    if(on&&(U.rt=(U.rt||0)-dt)<0){U.rt=.09;const c=Math.cos(U.pt),d=[Math.sin(U.h)*c,Math.sin(U.pt),Math.cos(U.h)*c],q=w.ray(...U.p,...d,500,4,{step:1.5});U.rng=q.t<499?q.t:0;const e=[p.x-U.p[0],p.y+1.5-U.p[1],p.z-U.p[2]],n=Math.max(.1,Math.hypot(...e)),b=n>2&&w.ray(...U.p,...v3.mul(e,1/n),n,2,{step:3}).t<n-1;U.dist=n;U.sig=lerp(U.sig,clamp(1.05-n/700-(b?.22:0),.15,1),.12)}
    if(!this.sx&&on&&(U.bz=(U.bz||0)-dt)<0){U.bz=.11;this.snd.noise(.13,900+U.v*14,500,.03)}},
  // it bumps against walls, floors and ceilings instead of going off. True when it sits on something
  nanoMove(U,dt){const w=this.w,V=U.vel,P=U.p,l=Math.hypot(...V)*dt;let down=false;if(l>1e-5){const d=v3.mul(V,dt/l);this.throughGlass(P,d,l+.05,null,1);const q=w.ray(...P,...d,l+.24,4,{step:.2}),m=Math.min(l,Math.max(0,q.t-.24));for(let i=0;i<3;i++)P[i]+=d[i]*m;if(m<l-1e-4){
        // slide along: the rest of the way, one direction at a time
        for(let i=0;i<3;i++){const r=V[i]*dt*(1-m/l);if(Math.abs(r)<1e-5)continue;const e=[0,0,0];e[i]=Math.sign(r);const h=w.ray(...P,...e,Math.abs(r)+.24,4,{step:.2}),n=Math.min(Math.abs(r),Math.max(0,h.t-.24));P[i]+=e[i]*n;if(n<Math.abs(r)-1e-4){if(i===1&&r<0)down=true;V[i]*=.2}}}}
    const c={x:P[0],z:P[2],y:P[1]-.14};if(w.collide(c,.2,.28,.02)&&Math.hypot(c.x-P[0],c.z-P[2])<.6){P[0]=c.x;P[2]=c.z}const O=w.edge()-2;P[0]=clamp(P[0],-O,O);P[2]=clamp(P[2],-O,O);const y=w.h(P[0],P[2])+.16;if(P[1]<y){P[1]=y;if(V[1]<0){V[1]=0;down=true}}return down},
  // out of power: it lies where it came down until you walk over it
  nanoDown(U){const on=this.uav===U;(this.nanoLie||(this.nanoLie=[])).push({p:[U.p[0],U.p[1]-.13,U.p[2]],h:U.h});if(on){this.leaveDrone();this.loose=this.loose.filter(q=>q!==U);this.say('Battery empty. The drone lies where it landed, walk over it to take it back',3.4)}else this.loose=this.loose.filter(q=>q!==U)},
  nanoTake(){const L=this.nanoLie,p=this.p;if(!L?.length||p.dead||this.uav||p.ride)return;for(const q of L)if(Math.hypot(q.p[0]-p.x,q.p[2]-p.z)<1.2&&Math.abs(q.p[1]-p.y)<1.4){this.nanoLie=L.filter(e=>e!==q);this.nanos=Math.min(NANO.n,this.nanoN()+1);this.fx('take',{v:.7});this.say('Drone picked up',1.6);return}},
  // the small charge: people close by who are not behind a wall, a barrel or a camera right beside it, and the glass around
  nanoPop(U){const w=this.w,k=[...U.p],a=this.kills;let hurt=0;U.dead=3.2;U.end=k;const p=this.p,free=(x,y,z)=>{const e=[x-k[0],y-k[1],z-k[2]],n=Math.hypot(...e);return n<.6||w.ray(...k,...v3.mul(e,1/n),n,4,{step:.3}).t>n-.35?n:99};
    for(const g of this.guards){if(g.dead||Math.hypot(g.x-k[0],g.z-k[2])>NANO.wound)continue;const n=Math.min(free(g.x,g.y+1.1,g.z),free(g.x,g.y+1.6,g.z));if(n<NANO.kill)g.hit(300);else if(n<NANO.wound){g.hit(55);if(!g.dead)hurt++}}for(const g of this.guards)if(!g.dead&&Math.hypot(g.x-k[0],g.z-k[2])<60)g.alert(k[0],k[2],true);
    if(!p.ride){const n=free(p.x,p.y+1.1,p.z);if(n<4.5)this.hurt((4.5-n)*20)}for(const c of this.cams)if(c.on&&Math.hypot(c.o.x-k[0],c.o._y+4-k[1],c.o.z-k[2])<1.9)c.on=false;for(const o of[...w.near(k[0],k[2])])if(BLOW[o.t]&&!o._gone&&!o._lit&&!TYPES[o.t].drive){const d=this.gapTo(o,k);if(d!==false&&d<1)this.blow(o)}
    this.earsHome();this.crackNear(k,4.5);this.explodeSmall(k);this.boomSound?.(k,.1,'grenade')||this.fx('boom',{at:k,v:.42,rate:1.75});this.noiseAt(k,.45,2600,90,.5,5);this.boom=[...k,1.5];if(this.desk)this.blastFx(k[0],k[1]-.3,k[2],'grenade',.1);else for(let i=0;i<9;i++)this.smoke(k[0]+rnd(-.3,.3),k[1]+rnd(-.2,.3),k[2]+rnd(-.3,.3),rnd(.5,1.1),[rnd(-2.6,2.6),rnd(.2,2.4),rnd(-2.6,2.6)],rnd(.16,.3));for(let i=0;i<10;i++)this.R.part(...k,rnd(-5,5),rnd(-1,5),rnd(-5,5),rnd(.4,.8),1.4,rnd(.1,.24),1,rnd(.5,.8),.25,.95,1,4);
    const y=w.h(k[0],k[2]);if(k[1]-y<2.2&&this.R.mark2)this.R.mark2(k[0],y,k[2],rnd(6.28),(w.h(k[0]+1,k[2])-w.h(k[0]-1,k[2]))/2,(w.h(k[0],k[2]+1)-w.h(k[0],k[2]-1))/2,1,1.1);
    const n=this.kills-a,L=[];if(n)L.push(n+(n>1?' soldiers down':' soldier down'));if(hurt)L.push(hurt+' wounded');U.res=L.length?'Drone hit: '+L.join(', '):'The charge hit nobody'},
  nanoCam(U){const w=this.w,p=this.p;if(this.nanoHand(U)){const q=p.pitch-.1,c=Math.cos(q);return{e:[p.x,p.y+p.eye,p.z],f:[Math.sin(p.h)*c,Math.sin(q),Math.cos(p.h)*c],h:p.h,q}}
    const c=Math.cos(U.pt),f=[Math.sin(U.h)*c,Math.sin(U.pt),Math.cos(U.h)*c],r=U.rl*(U.far?.3:.8),up=[-Math.cos(U.h)*r,1,Math.sin(U.h)*r];if(!U.far)return{e:v3.add(U.p,f,.1),f,h:U.h,q:U.pt,up};const b=v3.norm([-f[0],-f[1]+.36,-f[2]]),d=clamp(w.ray(...U.p,...b,1.3,4,{step:.2}).t-.12,.16,1.05);return{e:v3.add(U.p,b,d),f,h:U.h,q:U.pt,up}},
  drawNano(R,k,h,pt,rl,rot,U,now){const M=M4.pose(...k,h,pt,rl,NANO.size),T=(n,N)=>{for(const m of need(n).parts)R.add(m,N)},y=.0066,z=-.1165;T('nano_fly',M);const W=(n,f,pv,ax,r,key,P)=>{const b=propBlades(n,f,pv,ax),s=U?bladeSpin(U,key,r,b.P,now):{a:r,w:0};R.sb.add(need(n).parts,b,M4.mul(M,P(s.a)),s)};W('nano_rot',nanoRotor,[0,0,0],1,rot,'rot',a=>M4.pose(0,0,0,a,0,0));W('nano_tail',nanoTail,[0,y,z],0,rot*1.6,'tail',a=>M4.mul(M4.pose(0,y,z,0,a,0),M4.pose(0,-y,-z,0,0,0)))}
});
{const P=Play.prototype,{step,items}=P;
  P.step=function(dt){step.call(this,dt);this.nanoTake()};
  P.items=function(){items.call(this);if(this.nanoLie)for(const q of this.nanoLie)this.drawNano(this.R,q.p,q.h,0,.5,.6)}}
