"use strict";
// SLIDING DOWN A CABLE: stand on the higher platform beside the cable and press E. You hang on a pulley and see yourself
// from behind. The steeper the cable, the faster. S brakes, Space or E lets go, V changes the view

const HANG=1.95;
Object.assign(Play.prototype,{
  cableNear(front){const p=this.p,w=this.w;if(p.ride||p.dead||this.climb||this.zip)return null;let b=null,bd=2.3;for(const c of w.cables||[]){if(!c.ok||c.a._gone||c.b._gone||Math.abs(p.y-c.A.y)>.9)continue;const d=Math.hypot(c.A.p[0]-p.x,c.A.p[2]-p.z);if(d>=bd||front&&Math.abs(wrapA(c.h-p.h))>1)continue;bd=d;b=c}return b},
  startSlide(c){const p=this.p;this.zip={c,d:.5,v:1.5,k:0,a:0,ph:'on',from:[p.x,p.y,p.z],h0:p.h,n:0,sw:0};p.vy=0;p.zoom=0;p.z01=0;p.crouch=false;p.rel=0;this.pick=null;this.bino=false;this.in.jump=this.in.fire=0;this.fx('cloth');this.fx('bolt',{delay:.25,v:.8});if(!this.zipT){this.zipT=1;this.say(this.app.touchUI?'Jump lets go. Pull the stick back to brake':'Space lets go, S brakes, V changes the view',3)}},
  // hanging point for a distance along the cable
  hangAt(c,d){const q=c.at(clamp(d/c.L,0,1));return[q[0],q[1]-HANG,q[2]]},
  letGo(hit){const p=this.p,Z=this.zip,c=Z.c;this.zip=null;const v=hit?0:Z.v*.8;p.wx=Math.sin(c.h)*v;p.wz=Math.cos(c.h)*v;p.vy=hit?0:-Z.v*c.drop/c.L;p.draw=0;this.fx('cloth')},
  zipStep(dt){const p=this.p,w=this.w,I=this.in,Z=this.zip,c=Z.c,e=Z.k*Z.k*(3-2*Z.k);p.eye=lerp(p.eye,1.6,Math.min(1,dt*8));p.vy=0;p.run=0;p.zoom=0;p.draw=0;p.wx=p.wz=0;I.fire=0;
    if(Z.ph==='on'){Z.k=Math.min(1,Z.k+dt*2.4);const q=this.hangAt(c,Z.d),f=Z.from;p.x=lerp(f[0],q[0],e);p.z=lerp(f[2],q[2],e);p.y=lerp(f[1],q[1],e)+Math.sin(e*Math.PI)*.12;p.h=wrapA(Z.h0+wrapA(c.h-Z.h0)*e);p.spd=1;I.jump=0;if(Z.k>=1){Z.ph='go';Z.k=0;p.pitch=clamp(p.pitch,-.35,.1)}return}
    // the last bit: swing in over the railing and stand
    if(Z.ph==='off'){Z.k=Math.min(1,Z.k+dt*2.6);const q=c.B.in,f=Z.from;p.x=lerp(f[0],q[0],e);p.z=lerp(f[2],q[2],e);p.y=lerp(f[1],q[1],e)+Math.sin(e*Math.PI)*.35;p.spd=1;I.jump=0;if(Z.k>=1){this.zip=null;const s={x:p.x,z:p.z,y:q[1]};w.collide(s,.3,1.7);p.x=s.x;p.z=s.z;p.y=w.floor(p.x,p.z,q[1]+.4);this.fx('step_hard',{v:1.2});this.snd.noise(.1,700,150,.2)}return}
    if(I.jump){I.jump=0;this.letGo();return}
    const t=Z.d/c.L,sl=(c.drop+4*c.sag*(1-2*t))/c.L,left=c.L-Z.d;let a=9.8*sl*1.7+.9-.0032*Z.v*Z.v;if(I.my<-.2)a-=9;if(I.my>.2)a+=.9;Z.v=clamp(Z.v+a*dt,I.my<-.2?1.2:Math.min(7,Z.v+5*dt),36);const cap=Math.sqrt(7+20*Math.max(0,left-.6));if(Z.v>cap)Z.v=cap;
    const o=[p.x,p.y,p.z],n=Math.min(c.L-.4,Z.d+Z.v*dt),q=this.hangAt(c,n),dv=v3.sub(q,o),l=Math.hypot(...dv);
    // legs up over the ground; a wall, a roof or a hill in the way throws you off
    if(l>1e-4&&Z.d>2&&left>2.4){const u=v3.mul(dv,1/l),r=w.ray(o[0],o[1]+1.1,o[2],...u,l+.45,1,{skip:c.a,noGround:true});if(r.obj&&r.obj!==c.b||w.h(q[0],q[2])>q[1]+.85){this.fx('hitwall',{v:.8});if(Z.v>9)this.hurt((Z.v-9)*3);if(this.zip)this.letGo(true);return}}
    Z.d=n;[p.x,p.y,p.z]=q;p.spd=Z.v;Z.a=lerp(Z.a,clamp(a*.05-(Z.v>=cap?.32:0),-.42,.3),Math.min(1,dt*4));Z.sw+=dt*(1.6+Z.v*.05);
    if((Z.n-=dt)<0){Z.n=.085;const v=Math.min(1,Z.v/28);this.snd.noise(.15,1500+2600*v,700+900*v,.035+.075*v)}
    if(Z.d>=c.L-.45){Z.ph='off';Z.k=0;Z.from=[p.x,p.y,p.z]}},
  zipCam(){const p=this.p,h=p.h,q=clamp(p.pitch,-1.2,.9),cp=Math.cos(q),f=[Math.sin(h)*cp,Math.sin(q),Math.cos(h)*cp],m=[p.x,p.y+1.45,p.z],side=innerWidth<innerHeight?.1:.34,b=v3.norm([-f[0]-Math.cos(h)*side,-f[1]+.13,-f[2]+Math.sin(h)*side]),D=lerp(1.5,3.7,sstep(0,7,this.zip.d)),r=this.w.ray(...m,...b,D+.3,0,{skip:this.zip.c.a}),d=Math.max(.6,Math.min(D,r.t-.3)),e=v3.add(m,b,d);e[1]=Math.max(e[1],this.w.h(e[0],e[2])+.4);return{e,f,h,q}},
  // your own body, both hands on the handle under the pulley. arms: only those, for the view through your eyes
  drawHang(R,lo,arms){const Z=this.zip,p=this.p,X=this.app.X,S=lo?X.heroLo:X.hero,W=lo?X.gunLo:X.gun,c=Z.c,k=Z.ph==='on'?sstep(.1,.9,Z.k):Z.ph==='off'?1-sstep(.35,1,Z.k):1,h=c.h,T=null,o=Z.ph==='go'?1:k,B=M4.mul(M4.pose(p.x,p.y+HANG,p.z,h,Z.a*o,Math.sin(Z.sw)*.045*o),M4.pose(0,-HANG,0,0)),add=(m,M,t)=>R.add(m,M4.mul(B,M),t||T);
    const hy=.93,ch=M4.pose(0,hy+.09,0,Math.sin(Z.sw*.7)*.05,.04,0),G=[0,HANG-.12,.03];
    if(!arms){const hip=M4.pose(0,hy,0,0);add(S.hip,hip);add(S.V[0].chest,ch);const nk=mpt(ch,[0,.562,0]),hd=M4.pose(nk[0],nk[1],nk[2],clamp(wrapA(p.h-h),-.9,.9),clamp(p.pitch,-.5,.4)*.7,0);dressHead(add,S,{nv:this.nvOn},hd);
      for(const s of[-1,1]){const a=mpt(hip,[s*.09,-.03,0]),w=Math.sin(Z.sw*1.1+s)*.03,t=v3.mix([s*.11,.09,s*.05],s>0?[.12,.16,-.12+w]:[-.1,.27,-.24+w],k),[n,e]=reach(a,t,.43,.42,[s*.1,.1,1]);add(s>0?S.thighL:S.thigh,limb(a,n,[s*.08,0,1]));add(S.shinB||S.shin,limb(n,e,[s*.06,-.05,1]));if(S.foot)add(S.foot,M4.pose(e[0],e[1],e[2],s*.12,-.5*k,0))}
      // the gun hangs across the back
      const g=W[p.gun]||W.ak,Q=M4.mul(ch,M4.pose(-.05,.2,-.2,1.5708,.0,1.05));for(const n of['body','mag','slide','bolt','pump','sight'])if(g[n])R.add(g[n],M4.mul(B,Q))}
    for(const s of[-1,1]){const a=mpt(ch,[s*.205,.385,-.01]),t0=v3.mix(mpt(ch,[s*.28,-.05,.16]),[s*.13,G[1],G[2]],k),d=v3.norm(v3.sub(t0,a)),t=v3.add(t0,d,-.05),[e,w]=reach(a,t,.29,.27,[s*.8,-.15,.45]);add(s>0&&S.uarmL||S.uarm,limb(a,e,[0,0,1]));foreArm(add,S,s,limb(e,w,v3.sub(t0,a)),a,e,w)}
    if(k>.3)for(const m of need('cable_grip').parts)R.add(m,M4.mul(B,M4.pose(0,HANG,0,0)))}
});
// a wheel on the cable with a handle below it
hidden('cable_grip',{name:'Pulley',cat:2,fn(k){k.m.tube([[-.02,.045,0],[.02,.045,0]],.05,12,0x23282b,{mt:4,cap:.1});k.m.box(-.03,-.1,-.012,-.022,.075,.012,0x8d9496,{mt:4,bv:0});k.m.box(.022,-.1,-.012,.03,.075,.012,0x8d9496,{mt:4,bv:0});k.m.tube([[-.23,-.12,.03],[.23,-.12,.03]],.017,8,0x23282b,{mt:4});k.m.tube([[0,-.1,0],[0,-.12,.03]],.02,6,0x8d9496,{mt:4});k.col(-.01,0,-.01,.01,.01,.01,0)}});
{const P=Play.prototype,{nearThing,target,rideNear,shoot,equip,swap,reload}=P;
  P.nearThing=function(){if(this.zip)return this.zip.ph==='go'?{text:'Let go',go:()=>this.letGo()}:null;const go=c=>({text:'Slide down the cable',go:()=>this.startSlide(c)}),f=this.cableNear(true);if(f)return go(f);const n=nearThing.call(this);if(n)return n;const c=this.cableNear();return c?go(c):null};
  P.target=function(){return this.zip?null:target.call(this)};P.rideNear=function(...a){return this.zip?null:rideNear.apply(this,a)};
  P.shoot=function(){if(!this.zip)return shoot.call(this)};P.equip=function(g){if(!this.zip)return equip.call(this,g)};P.swap=function(d){if(!this.zip)return swap.call(this,d)};P.reload=function(){if(!this.zip)return reload.call(this)}}
