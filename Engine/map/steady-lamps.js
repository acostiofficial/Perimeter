"use strict";
// LAMPS THAT DO NOT FLICKER. The graphics card can work out the light of eight lamps at once. At a base there are many more, and it used to be the nearest ones, chosen anew for every picture:
// each step switched lamps on and off. Now a lamp that shines keeps its place until another one is clearly more important for what you see, and then one fades out before the other fades in
const LAMPN8=8,LAMPT=.45;// lamps at once, seconds a lamp needs to fade
Renderer.prototype.holdLamps=function(S){const L=S.lights,e=S.eye,t=performance.now(),T=this.hl_||(this.hl_={m:new Map(),t:0,e:[...e]}),gap=t-T.t>900||Math.hypot(e[0]-T.e[0],e[1]-T.e[1],e[2]-T.e[2])>40,dt=clamp((t-T.t)/1000,0,.1);T.t=t;T.e=[...e];if(gap)T.m.clear();
  // your own lamp, headlights, fires and lightning always shine
  const own=[],C=[];for(const l of L)(l.id&&l.id!=='head'?C:own).push(l);const room=Math.max(3,LAMPN8-own.length),here=new Set();
  for(const l of C){const h=Math.hypot(l.p[0]-e[0],l.p[2]-e[2]),d=Math.hypot(h,l.p[1]-e[1]),f=1-sstep(112,146,h);let w=(l.c[0]+l.c[1]+l.c[2])*l.r/Math.max(5,d-l.r*.5)*f;if(!this.sees(...l.p,l.r))w*=.45;here.add(l.id);const q=T.m.get(l.id);if(q){q.l=l;q.f=f;q.w+=(w-q.w)*(1-Math.exp(-dt*2.5))}else T.m.set(l.id,{l,w,f,k:0,on:false})}
  // a lamp that is broken or gone is dark at once
  for(const id of[...T.m.keys()])if(!here.has(id))T.m.delete(id);
  const A=[...T.m.values()].sort((a,b)=>b.w*(b.on?1.7:1)-a.w*(a.on?1.7:1)),best=new Set(A.slice(0,room).filter(q=>q.w>.01));for(const q of A)if(q.on&&!best.has(q))q.on=false;
  let n=A.filter(q=>q.on||q.k>0).length;for(const q of A)if(!q.on&&best.has(q)&&(q.k>0||n<room)){if(!(q.k>0))n++;q.on=true;if(gap)q.k=1}
  const O=[];for(const q of A){q.k=clamp(q.k+(q.on?dt:-dt)/LAMPT,0,1);if(q.on&&q.k<=0)q.k=.001;if(q.k>0){const k=q.k*q.k*(3-2*q.k)*q.f;O.push(k>.999?q.l:{...q.l,c:q.l.c.map(v=>v*k)})}}
  return own.concat(O).slice(0,LAMPN8)};
{const R=Renderer.prototype,{render}=R;R.render=function(S){if(S.lights?.length&&!S.bg&&!S.mir&&!S.flat)S.lights=this.holdLamps(S);return render.call(this,S)}}
