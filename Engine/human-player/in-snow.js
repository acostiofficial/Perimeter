"use strict";
// IN THE SNOW: what presses the snow cover down (map/snow-cover.js). Vehicles push it down to the height of their belly, people
// who fell and weapons on the ground lie in a hollow, and your feet leave a trail of holes
{const D=Play.prototype.draw,S=Play.prototype.step,far=(a,b,p)=>(a-p.x)**2+(b-p.z)**2;
Play.prototype.draw=function(...a){const w=this.w;if((w.env.soK===1||w.env.soK===3)&&w.env.soD>.03||w.env.grass>.02){const p=this.p,L=[],add=(x,z,l,q,r,h)=>{const d=far(x,z,p);if(d<4900)L.push([[x,z,l,q],[Math.cos(r),Math.sin(r),h,0],d])};
    for(const V of[this.rides,this.rovers])for(const r of V){if(r.x===undefined||r.y>w.h(r.x,r.z)+1.2)continue;const H=hullOf(r.T||TYPES[r.b.t]),s=Math.sin(r.h),c=Math.cos(r.h);add(r.x+s*H.z,r.z+c*H.z,H.L,H.W*.98,r.h,(r.D.sn?.[0]??.4)*.8)}
    for(const g of this.guards)if(g.dead&&!g.src)add(g.x,g.z,1.05,.8,g.h||0,.03);for(const d of this.drops)add(d.x,d.z,.6,.45,d.h||0,.02);for(const b of this.bombs)if(b.x!==undefined&&!b.o)add(b.x,b.z,.35,.35,0,.02);
    if(!w.env.soK&&!p.ride&&!p.dead&&p.y<w.h(p.x,p.z)+.3){const k=sstep(.30,.75,-(p.pitch||0));if(k>0)add(p.x+Math.sin(p.h)*.22,p.z+Math.cos(p.h)*.22,.62,.50,p.h||0,1.8*(1-k))}
    L.sort((x,y)=>x[2]-y[2]);w.dents_=L.slice(0,20)}else w.dents_=null;return D.apply(this,a)};
Play.prototype.step=function(...a){const r=S.apply(this,a),p=this.p,w=this.w,R=this.R;if(w.env.soK===1&&w.env.soD>.08&&!p.ride&&!p.dead&&R.wM&&p.y<w.h(p.x,p.z)+.12){const q=this.sf_||(this.sf_=[p.x,p.z,1]);if(Math.hypot(p.x-q[0],p.z-q[1])>.62){q[2]=-q[2];const c=Math.cos(p.h)*.13*q[2],s=Math.sin(p.h)*.13*q[2];R.press(p.x+c,p.z-s,p.x+c,p.z-s,.20,this.time);q[0]=p.x;q[1]=p.z}}return r};
// a blast throws the snow away and tears out the grass
for(const K of[Play,Play2]){if(!Object.hasOwn(K.prototype,'explode'))continue;const X=K.prototype.explode;K.prototype.explode=function(x,y,z,...a){const w=this.w,C=this.kgNow?Math.cbrt(this.kgNow(a[0]||this.boomKind||'rocket',a[1])):1.26;if(Math.abs(y-w.h(x,z))<2.2)w.mow(x,z,1.67*C);if(w.env.soK===1&&this.R.wM&&Math.abs(y-w.h(x,z))<3)this.R.press(x,z,x,z,Math.min(8,2.06*C),this.time);return X.call(this,x,y,z,...a)}}}
