"use strict";
// WHICH ROADS ARE NEAR: grass, trees, wheels and rails ask this thousands of times in a second. Every road keeps a list of its pieces by squares of 24 metres,
// and every square of 48 metres knows the roads that come near it, so nothing has to look along whole roads any more. The answers are the same as before
const WGC=24,WLC=48,WLM=14;
Object.assign(World.prototype,{
  wayGrid(q){const L=q.L,G=new Map();for(let j=0;j<L.length-1;j++){const A=L[j],C=L[j+1],a0=Math.floor(Math.min(A[0],C[0])/WGC),a1=Math.floor(Math.max(A[0],C[0])/WGC),b0=Math.floor(Math.min(A[1],C[1])/WGC),b1=Math.floor(Math.max(A[1],C[1])/WGC);for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const k=(b+2048)*4096+a+2048;let g=G.get(k);if(!g)G.set(k,g=[]);g.push(j)}}return q.G=G},
  // the nearest spot of one road within r (up to 40 metres)
  wayNearQ(w,q,x,z,r){const L=q.L,G=q.G||this.wayGrid(q),a0=Math.floor((x-r)/WGC),a1=Math.floor((x+r)/WGC),b0=Math.floor((z-r)/WGC),b1=Math.floor((z+r)/WGC);let bd=r*r,bj=-1,bt=0,bx=0,bz=0;for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const g=G.get((b+2048)*4096+a+2048);if(g)for(let n=0;n<g.length;n++){const j=g[n],A=L[j],C=L[j+1],ux=C[0]-A[0],uz=C[1]-A[1];let t=((x-A[0])*ux+(z-A[1])*uz)/(ux*ux+uz*uz||1);t=t<0?0:t>1?1:t;const px=A[0]+ux*t,pz=A[1]+uz*t,e=(px-x)*(px-x)+(pz-z)*(pz-z);if(e<bd||e===bd&&bj>=0&&j<bj){bd=e;bj=j;bt=t;bx=px;bz=pz}}}
    if(bj<0)return null;const i=bj+bt,o={d:Math.sqrt(bd),i,x:bx,z:bz,w};if(q.Y){const f=Math.floor(i);o.y=lerp(q.Y[f],q.Y[Math.min(L.length-1,f+1)],i%1)}return o},
  // the roads that can be within m metres of their edge here, in their usual order
  waysBy(x,z,m){const W=this.M.ways;if(!W||!W.length)return NOWAYS;if(m>WLM)return W;let c=this.wlC;if(!c||c.W!==W||c.n!==W.length)c=this.wlC={W,n:W.length,G:new Map()};const a=Math.floor(x/WLC),b=Math.floor(z/WLC),k=(b+2048)*4096+a+2048;let g=c.G.get(k);if(!g){const X=(a+.5)*WLC,Z=(b+.5)*WLC,R=WLC*.7072+WLM;g=W.filter(w=>this.wayNear(w,X,Z,R+w.w/2+.01));c.G.set(k,g.length?g:NOWAYS)}return g}
});
const NOWAYS=[];
