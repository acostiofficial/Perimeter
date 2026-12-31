"use strict";
// WALKING THROUGH THE GRASS: it is pushed aside and forwards by you and by the soldiers near you. Behind you it comes up again and swings a few times before it stands still.
// The way you came is kept as a short row of places; the card bends the blades near them (tfW in map/grass.js: x, z, the way you went, how strongly)
const GWALK={n:16,a:new Float32Array(64),L:[],k:0,h:0,x:NaN,z:NaN};
function grassWalk(R,S,u){if(!u.tfWN)return;const G=GWALK,P=window.perimeter?.play,gl=R.gl;let n=0;if(P&&S.fill){const p=P.p,w=P.w,t=P.time,put=(x,z,h,k)=>{if(n<G.n&&Math.abs(k)>.02)G.a.set([x,z,h,k],n++*4)};
  if(t<(G.t||0)){G.L.length=0;G.x=NaN}G.t=t;const on=!p.ride&&!p.dead&&!P.zip&&p.y-w.h(p.x,p.z)<.9;
  if(on){const dx=p.x-G.x,dz=p.z-G.z,d=Math.hypot(dx,dz);if(!(d<4)){G.x=p.x;G.z=p.z;G.L.length=0}else if(d>.27){G.h=Math.atan2(dx,dz);G.L.unshift({x:G.x,z:G.z,h:G.h,t,v:Math.min(1.35,.80+.07*(p.spd||0))});if(G.L.length>10)G.L.length=10;G.x=p.x;G.z=p.z}
    G.k+=((p.spd>.3?1:.62)-G.k)*.12;put(p.x,p.z,G.h,G.k*(p.crouch?1.25:1))}
  // springs back: down, up past the middle, and slowly to rest
  for(const q of G.L){const a=t-q.t;if(a<3)put(q.x,q.z,q.h,q.v*Math.exp(-1.45*a)*Math.cos(6.2*a))}
  for(const g of P.guards){if(n>=G.n)break;if(g.dead||Math.abs(g.x-p.x)>20||Math.abs(g.z-p.z)>20)continue;put(g.x,g.z,g.h||0,.9)}}
  gl.uniform1i(u.tfWN,n);if(n)gl.uniform4fv(u.tfW,G.a)}
