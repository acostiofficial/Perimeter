"use strict";
// YOUR OWN LEGS AND FEET: look down and there they are, walking, running, kneeling and standing as your shadow does. They are the same legs that everybody else sees on you (drawSoldier2), only without what would be in
// front of your eyes. Game menu: Your legs
const MYLEGS={get on(){if(this.v===undefined)this.v=LS.get('mylegs')!==0;return this.v},set on(v){this.v=!!v;LS.set('mylegs',v?1:0)}};
{const P=Play.prototype,{arms}=P,A=App.prototype,{gameRows}=A;let L=null;
  // a copy of each part, so that they do not count as another man who stands here
  const parts=S=>{const m=new Map(),cp=q=>{const c=Object.assign(Object.create(Object.getPrototypeOf(q)),q);c.k=0;c.f=null;c.ct=0;c.feet=null;c.vm=null;c.fl=null;return c};for(const k of['thigh','thighL','shinB','foot'])if(S[k])m.set(S[k],cp(S[k]));return{S,m}};
  P.ownLegs=function(pt){const p=this.p,X=this.app.X;if(!MYLEGS.on||!this.desk||p.dead||p.ride||this.uav||this.zip||this.climb||this.bino||pt>-.18||!X.hero?.hip)return;const q=this.ownBody(pt);if(!q)return;if(L?.S!==X.hero)L=parts(X.hero);
    const d=lerp(-.17,.28,sstep(.72,1.45,-pt)),s=Math.sin(q.h),c=Math.cos(q.h);q.x-=s*d;q.z-=c*d;q.armed=true;q.kit=[];const R=this.R,M=L.m,h={add:(m,W,t)=>{const o=M.get(m);if(o)R.add(o,W,t)}},H=R.heat;R.heat=0;try{(typeof meRaw==='function'?meRaw:drawSoldier2)(h,X.hero,X.gunLo,q)}finally{R.heat=H}};
  P.arms=function(e,h,pt,...a){const r=arms.call(this,e,h,pt,...a);try{this.ownLegs(pt)}catch(x){MYLEGS.v=false;console.warn('Legs:',x)}return r};
  if(gameRows)A.gameRows=function(d){const o=gameRows.call(this,d);o.push(el('h3',{textContent:'Your legs when you look down'}),segs(['Yes','No'],MYLEGS.on?0:1,i=>{MYLEGS.on=!i;this.busy=2;this.pf=null;d()}));return o}}
