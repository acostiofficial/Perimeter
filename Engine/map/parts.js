"use strict";
// PARTS: walls, windows, roofs, stairs and glass that every object is made from.
// collider: [x0,y0,z0,x1,y1,z1,flags,roof]  flags 1 walk 2 sight 4 bullets

const PLA=0xb9b29a,CON=0x9a9a92,DCON=0x74766f,WOOD=0x8a6844,DWOOD=0x5e4630,STEEL=0x6d767a,DARK=0x2b302f,GRN=0x4f5f42,RUST=0x8c4a2c,ROOF=0x5b4a40,WHT=0xd9d6c8;
for(const[c,m]of[[PLA,1],[0xa9a591,1],[0x8f9a83,1],[CON,2],[DCON,2],[0x87897d,2],[0x8b8c84,2],[WOOD,3],[DWOOD,3],[0x95754e,3],[STEEL,4],[RUST,5],[0x7d8a86,5],[ROOF,6],[0x6a6259,5],[0x59604a,10],[0x6c7552,10],[0x1f1f1d,12],[WHT,0]])Mesh.CM.set(c,m);
class Kit{
  constructor(){this.m=new Mesh();this.r=new Mesh();this.l=new Mesh();this.f=new Mesh();this.f.fix=true;this.t=new Mesh();this.c=[];this.subs=[];this.g=[];this.d=[]}
  // take over the walls, windows and doors of another kit, such as an upper floor
  join(u){for(const p of['f','c'])this.m[p]=this.m[p].concat(u.m[p]);this.m.n+=u.m.n;this.c.push(...u.c);this.g.push(...u.g);this.d.push(...u.d)}
  // a pane of glass; ref is a point inside, so the pane knows which way is out. back: a dark recess behind it
  glass(P,ref,back){let n=v3.norm(v3.cross(v3.sub(P[1],P[0]),v3.sub(P[2],P[0])));if(v3.dot(n,v3.sub(P[0],ref))<0)n=v3.mul(n,-1);if(back){this.m.mt=12;for(let i=1;i<P.length-1;i++)this.m.tri(P[0],P[i],P[i+1],0x0d1113,ref);P=P.map(p=>v3.add(p,n,.014))}this.g.push({P,n});return this}
  // a part that turns: its own mesh while driving, otherwise part of the body
  sub(name,pv,o={}){if(name==='w')(this.wl||(this.wl=[])).push({x:pv[0],y:pv[1],z:pv[2],r:o.r});if(!this.mv)return this.m;const m=new Mesh();this.subs.push({name,pv,m,...o});return m}
  whl(r,w,hub,at){const m=this.sub('w',at,{r});m.wheel(r,w,12,0x1f1f1d,hub,at);if(this.mv&&!Mesh.lod){for(let i=0;i<5;i++){const a=i*1.2566,s=Math.sign(at[0]);m.box(at[0]+s*w*1.02-.02,at[1]+Math.sin(a)*r*.34-.035,at[2]+Math.cos(a)*r*.34-.035,at[0]+s*w*1.02+.03,at[1]+Math.sin(a)*r*.34+.035,at[2]+Math.cos(a)*r*.34+.035,0x1a1b1a,{mt:4,bv:0})}for(let i=0;i<14;i++){const a=i/14*6.2832,c=Math.cos(a),q=Math.sin(a);m.tube([[at[0]-w*.7,at[1]+q*r*1.005,at[2]+c*r*1.005],[at[0]+w*.7,at[1]+q*r*1.005,at[2]+c*r*1.005]],[.018,.018],4,0x141413,{mt:12,cap:0})}}}
  b(x0,y0,z0,x1,y1,z1,col,o={}){(o.roof?this.r:this.m).box(x0,y0,z0,x1,y1,z1,col,o);if(o.f!==0)this.c.push([x0,y0,z0,x1,y1,z1,o.f??7,o.roof?1:0]);return this}
  col(x0,y0,z0,x1,y1,z1,f=7,r=0){this.c.push([x0,y0,z0,x1,y1,z1,f,r]);return this}
  // wall with openings [centre,width,sill,top]; axis x or z
  wall(ax,at,a,b,y,h,col,ops=[],t=.22,trim=WHT){const put=(p,q,y0,y1)=>{if(q-p<.01||y1-y0<.01)return;ax==='x'?this.b(p,y0,at-t/2,q,y1,at+t/2,col,{bv:0}):this.b(at-t/2,y0,p,at+t/2,y1,q,col,{bv:0})};
    const tr=(p,q,y0,y1)=>ax==='x'?this.b(p,y0,at-t*.72,q,y1,at+t*.72,trim,{f:0}):this.b(at-t*.72,y0,p,at+t*.72,y1,q,trim,{f:0});
    let c=a;for(const[m,w,s,e,slit]of[...ops].sort((p,q)=>p[0]-q[0])){put(c,m-w/2,y,y+h);put(m-w/2,m+w/2,y,y+s);put(m-w/2,m+w/2,y+e,y+h);c=m+w/2;
      const i=slit?.014:0;tr(m-w/2-.08,m+w/2+.08,y+e-i,y+e+.1);tr(m-w/2-.08,m-w/2+i,y+s,y+e);tr(m+w/2-i,m+w/2+.08,y+s,y+e);if(s){tr(m-w/2-.08,m+w/2+.08,y+s-.09,y+s+i);if(!slit)tr(m-.03,m+.03,y+s,y+e)}
      if(s>.2&&e-s>.5&&w<5){const g=(p,q)=>ax==='x'?[p,q,at]:[at,q,p];this.glass([g(m-w/2,y+s),g(m+w/2,y+s),g(m+w/2,y+e),g(m-w/2,y+e)],ax==='x'?[m,y+s,at-(Math.sign(at)||1)]:[at-(Math.sign(at)||1),y+s,m])}
      else if(s<.05&&w<14)this.d.push({ax,at,m,w,y,h:e,st:trim===WHT?0:1})}put(c,b,y,y+h)}
  room(w,d,h,y,col,{n=[],s=[],e=[],o=[]}={},floor=DCON){const x=w/2,z=d/2;if(y<1)this.b(-x-.15,-2.2,-z-.15,x+.15,y,z+.15,floor);
    this.wall('x',-z,-x,x,y,h,col,n);this.wall('x',z,-x,x,y,h,col,s);this.wall('z',x,-z+.11,z-.11,y,h,col,e);this.wall('z',-x,-z+.11,z-.11,y,h,col,o)}
  gable(w,d,y,rise,col,ov=.5){this.r.mt=6;this.m.mt=1;const x=w/2+ov,z=d/2+ov,R=this.r,k=[0,y+rise*.4,0],T=.16;for(const s of[-1,1]){const a=[-x,y,s*z],b=[x,y,s*z],c=[x,y+rise,0],e=[-x,y+rise,0],u=p=>[p[0],p[1]+T,p[2]];R.quad(u(a),u(b),u(c),u(e),s>0?col:shade(col,.86),[0,y-9,0]);R.quad(a,b,c,e,shade(col,.6),[0,y+60,0]);R.quad(a,b,u(b),u(a),shade(col,.75),[0,y,0]);
      for(const q of[-x,x])R.quad([q,y,s*z],[q,y+T,s*z],[q,y+rise+T,0],[q,y+rise,0],shade(col,.7),k)}
    for(const s of[-1,1])this.m.tri([s*(w/2),y,-d/2],[s*(w/2),y,d/2],[s*(w/2),y+rise-.05,0],PLA,k);
    this.b(-w/2,y-.02,-d/2,w/2,y+.1,d/2,shade(PLA,.8),{roof:1});this.col(-w/2,y+.1,-d/4,w/2,y+rise*.55,d/4,7,1)}
  stairs(x0,x1,z,dir,n,y0,rise,run,col){for(let i=0;i<n;i++){const a=z+dir*i*run,b=a+dir*run;this.b(x0,y0,Math.min(a,b),x1,y0+(i+1)*rise,Math.max(a,b),col)}}
}
const TYPES={},CATS=['Buildings','Perimeter','Props','Nature','Mission','Military vehicles','Civilian vehicles','Aviation'],CORD=[0,5,6,7,2,1,3,4];
const def=(id,name,cat,fn,o={})=>{TYPES[id]={id,name,cat,fn,...o}};
const OLV=0x5d6844,CNV=0x7a7c5a,GLS=0x1c2a31,TYR=0x1f1f1d,HUB=0x6b6d5c,CORR=0x7d8a86;Mesh.CM.set(CNV,10);
const lit=(k,x0,y0,z0,x1,y1,z1,c)=>k.b(x0,y0,z0,x1,y1,z1,c,{f:0,lit:0});
const rod=(k,P,r,c=STEEL,mt=4)=>k.m.tube(P,r,8,c,{mt,cap:.2});
const OBJK=[['take','Take','Documents'],['hack','Hack','Terminal'],['destroy','Destroy','Target'],['photo','Photograph','Photo target']];
// an object is modelled the first time it is needed, so a long parts list costs nothing at the start
let KGL=null;
// marks the surfaces inside a building, so the season paints and snows only on the outside: a surface is
// inside when a wall, floor or roof lies above the spot in front of it. +64 in the material number
const BARE=new Set(['tank','watertower','mast','radiomast','helipad']);
function markInside(t,k){if(t.cat!==0||BARE.has(t.id))return;const from=t.post&&!t.inl?(t.post[1]??t.post)-.3:-1,C=k.c,S=C.filter(b=>b[6]&5);for(const d of k.d)S.push(d.ax==='x'?[d.m-d.w/2,d.y,d.at-.05,d.m+d.w/2,d.y+d.h,d.at+.05]:[d.at-.05,d.y,d.m-d.w/2,d.at+.05,d.y+d.h,d.m+d.w/2]);for(const{P}of k.g)S.push([0,1,2,3,4,5].map(i=>i<3?Math.min(...P.map(p=>p[i]))-.03:Math.max(...P.map(p=>p[i-3]))+.03));for(const m of[k.m,k.r]){const f=m.f,c=m.c;for(let i=0;i+2<m.n;i+=3){const a=c[i]>>>24;if(!a||a>64)continue;const q=i*8;let x=0,y=0,z=0;for(let j=0;j<3;j++){x+=f[q+j*8]/3;y+=f[q+j*8+1]/3;z+=f[q+j*8+2]/3}x+=f[q+3]*.25;y+=f[q+4]*.25;z+=f[q+5]*.25;if(y<from)continue;let up=false;for(const b of C)if(b[1]>y&&b[6]&5&&x>b[0]&&x<b[3]&&z>b[2]&&z<b[5]){up=true;break}if(!up)continue;
    // and walls stand around that spot: a balcony over an outer wall does not make an inside
    const u=f[q+3],w=f[q+5],l=Math.hypot(u,w),D=l>.6?[[u/l,w/l],[(u-w*.6)/l/1.17,(w+u*.6)/l/1.17],[(u+w*.6)/l/1.17,(w-u*.6)/l/1.17]]:[[1,0],[-1,0],[0,1],[0,-1]];let hit=0;if(f[q+4]<-.5)hit=9;else for(const[e,g]of D)for(const b of S){if(y<b[1]||y>b[4])continue;let t0=0,t1=60;if(Math.abs(e)<1e-6){if(x<b[0]||x>b[3])continue}else{const p=(b[0]-x)/e,r=(b[3]-x)/e;t0=Math.max(t0,Math.min(p,r));t1=Math.min(t1,Math.max(p,r))}if(Math.abs(g)<1e-6){if(z<b[2]||z>b[5])continue}else{const p=(b[2]-z)/g,r=(b[5]-z)/g;t0=Math.max(t0,Math.min(p,r));t1=Math.min(t1,Math.max(p,r))}if(t0<=t1){hit++;break}}
    if(hit>=(l>.6?2:3))for(let j=0;j<3;j++)c[i+j]=(c[i+j]+0x40000000)>>>0}}}
// SHADE IN THE MODELS: how much light the rooms, corners and roof edges of a building lose is worked out once and kept in every point of its
// model (the second number of its uv, 0 = nothing lost). 32 looks go out from every point, up to 4 m, against the walls and floors of the
// building itself. Doors count as half open, windows as open. The directions are fixed, so it always comes out the same.
// It is done in small pieces while nothing else needs the time; until then the building stands there without it
const BAKE=[];let baking=false;const LOOK32=Array.from({length:32},(_,i)=>{const r=Math.sqrt((i+.5)/32),a=i*2.399963+.7;return[Math.cos(a)*r,Math.sin(a)*r,Math.sqrt(1-r*r)]});
function bakeLater(k,L){const B=k.c.filter(b=>b[6]&2).map(b=>[...b.slice(0,6),1]);for(const d of k.d)B.push(d.ax==='x'?[d.m-d.w/2,d.y,d.at-.05,d.m+d.w/2,d.y+d.h,d.at+.05,.5]:[d.at-.05,d.y,d.m-d.w/2,d.at+.05,d.y+d.h,d.m+d.w/2,.5]);if(!B.length)return;for(const[m,o]of L)if(m&&o&&m.n)BAKE.push(bakeOne(m,o,B));if(!baking&&BAKE.length){baking=true;bakeSome()}}
function bakeSome(){const go=d=>{const t=performance.now(),max=d&&d.timeRemaining?clamp(d.timeRemaining()-1,1,7):3;while(BAKE.length&&performance.now()-t<max)if(BAKE[0].next().done)BAKE.shift();if(BAKE.length&&!(KGL&&KGL.isContextLost()))setTimeout(bakeSome,8);else{BAKE.length=0;baking=false}};self.requestIdleCallback?requestIdleCallback(go,{timeout:400}):setTimeout(go,8)}
function*bakeOne(m,o,B){m.cut(.4,1.1);yield;const f=m.f,V=new Map(),n=m.n,at=new Int32Array(n),P=[];for(let i=0;i<n;i++){const q=i*8,j=i-i%3,k=[0,1,2].map(c=>Math.round(f[q+c]*400)).join()+'/'+[3,4,5].map(c=>Math.round(f[q+c]*20)).join()+(m.c[i]>>>30&1);let v=V.get(k);if(v===undefined){V.set(k,v=P.length);P.push({p:f.slice(q,q+6),s:[0,0,0],n:0,i:(m.c[i]>>>24)>64&&(m.c[i]>>>24)<=128})}at[i]=v;const e=P[v];for(let c=0;c<3;c++)e.s[c]+=(f[j*8+c]+f[j*8+8+c]+f[j*8+16+c])/3;e.n++;if((i&511)===511)yield}
  let w=0;for(const e of P){const N=e.p.slice(3,6),d=[0,1,2].map(c=>e.s[c]/e.n-e.p[c]),h=v3.dot(d,N),t=d.map((v,c)=>v-N[c]*h),l=Math.hypot(...t)||1,s=Math.min(.24,l*.3)/l,O=[0,1,2].map(c=>e.p[c]+t[c]*s+N[c]*.04),X=v3.norm(Math.abs(N[1])>.9?[1,0,0]:v3.cross([0,1,0],N)),Y=v3.cross(N,X),C=B.filter(b=>{let q=0,ins=1;for(let c=0;c<3;c++){const u=O[c]<b[c]?b[c]-O[c]:O[c]>b[c+3]?O[c]-b[c+3]:0;q+=u*u;if(O[c]<b[c]+.01||O[c]>b[c+3]-.01)ins=0}return!ins&&q<16});let lost=0;
    for(const g of LOOK32){const D=[0,1,2].map(c=>X[c]*g[0]+Y[c]*g[1]+N[c]*g[2]);let far=4,k=0;for(const b of C){let a=0,z=far;for(let c=0;c<3&&a<=z;c++){if(Math.abs(D[c])<1e-6){if(O[c]<b[c]||O[c]>b[c+3])z=-1;continue}let u=(b[c]-O[c])/D[c],v=(b[c+3]-O[c])/D[c];if(u>v)[u,v]=[v,u];if(u>a)a=u;if(v<z)z=v}if(a<=z&&a<far){far=a;k=b[6]}}
      if(D[1]<-.01&&O[1]>0){const a=O[1]/-D[1];if(a<far){far=a;k=.3}}lost+=k*(1-far/4)}
    lost/=32;e.b=e.i?clamp(1.22-lost*1.05,.42,1):clamp(1-lost*1.1,.38,1);if((++w&15)===15)yield}
  for(let i=0;i<n;i++)f[i*8+7]=1-P[at[i]].b;yield;if(!KGL||KGL.isContextLost())return;renew(KGL,o,m)}
// weapons and vehicles are done when they are first needed: o.later is called when it is in your hands or close to you
function bakeNow(g){BAKE.push(g);if(!baking){baking=true;bakeSome()}}
const selfOf=(m,o,all)=>{if(m&&o)o.later=()=>bakeNow(shadeSelf(KGL,[[m,o]],all||[m],.6,24,{min:.45,part:.35}))};
// every pane of glass knows where its edges are: uv = place in the pane (0 to 1) + its number (+64 on vehicles), + its size in steps of 10 cm (width + 64 x height)
function paneUV(m,a,P,n,i,v){const h=v3.norm(Math.abs(n[1])>.9?[1,0,0]:v3.cross([0,1,0],n)),k=v3.cross(n,h),A=P.map(p=>v3.dot(p,h)),B=P.map(p=>v3.dot(p,k)),x0=Math.min(...A),y0=Math.min(...B),w=Math.max(.02,Math.max(...A)-x0),e=Math.max(.02,Math.max(...B)-y0);for(let q=a*8;q<m.f.length;q+=8){const p=[m.f[q],m.f[q+1],m.f[q+2]];m.f[q+6]=clamp((v3.dot(p,h)-x0)/w,0,1)*.996+.002+i%64+(v?64:0);m.f[q+7]=clamp((v3.dot(p,k)-y0)/e,0,1)*.996+.002+clamp(Math.round(w*10),1,63)+64*clamp(Math.round(e*10),1,63)}}
// CROWNS: every leaf knows how deep inside the crown it hangs. It is kept as the length of its normal: .4 near the trunk and low inside, 1 outside and on top.
// Trunks get darker inside the crown and at the ground (second number of their uv, as in buildings)
function crownShade(k,t){const m=k.f,f=m.f,n=m.n;if(!n)return;const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<n;i++)for(let j=0;j<3;j++){const v=f[i*8+j];if(v<b[j])b[j]=v;if(v>b[j+3])b[j+3]=v}const H=Math.max(.05,b[4]-b[1]),cx=(b[0]+b[3])/2,cz=(b[2]+b[5])/2,rx=Math.max(.05,(b[3]-b[0])/2),rz=Math.max(.05,(b[5]-b[2])/2),B=new Float32Array(17),rm=Math.max(rx,rz);
  for(let i=0;i<n;i++){const y=(f[i*8+1]-b[1])/H*15,j=Math.min(15,y|0),r=Math.hypot(f[i*8]-cx,f[i*8+2]-cz);B[j]=Math.max(B[j],r)}B[16]=B[15];for(let i=0;i<n;i++){const q=i*8,h=(f[q+1]-b[1])/H;let s;if(t.herb||H<1.2)s=lerp(.45,1,sstep(0,.66,h));else if(t.ever){const y=h*15,j=Math.min(15,y|0),R=Math.max(lerp(B[j],B[j+1],y-j),rm*.16),r=Math.hypot(f[q]-cx,f[q+2]-cz)/R;s=lerp(.40,1,sstep(.12,.88,r))*lerp(.80,1,sstep(0,.3,h));if(h>.9)s=lerp(s,1,(h-.9)*10)}
      else{const d=Math.hypot((f[q]-cx)/rx,(f[q+2]-cz)/rz,(h-.5)*2/1.02);s=lerp(.40,1,sstep(.30,.95,d))*lerp(.74,1,sstep(.05,.55,h))}{const z=m.c[i]>>>24;if(z===41||z===43)s=Math.max(s,.72);else if(z===42)s=.5+.5*s}for(let j=3;j<6;j++)f[q+j]*=clamp(s,.4,1)}
  const g=k.m.f,y0=b[1];if(t.tree&&!t.herb)for(let i=0;i<k.m.n;i++){const q=i*8,y=g[q+1],r=Math.hypot(g[q]-cx,g[q+2]-cz)/rm;g[q+7]=Math.max(.34*(1-sstep(0,.9,y)),.46*sstep(y0-1.1,y0+.6,y)*(1-sstep(.45,1,r)))}}
function need(id){const t=TYPES[id];if(t.c||!KGL)return t;if(t.base)return buildWreck(t);const sd=seed,l0=Mesh.lod,run=(lod,form=0)=>{Mesh.lod=lod;Mesh.form=form;const k=new Kit();seed=id.length*977+id.charCodeAt(0)*31+7+form*137;Mesh.dark=ofVehicle(t);try{t.fn(k)}finally{Mesh.dark=false}markInside(t,k);Mesh.lod=Mesh.form=0;if(t.nat||t.tree)crownShade(k,t);return k},k=run(0),B=(m,mt)=>{if(!m.n)return null;const o=m.build(KGL);if(mt)o.mat=mt;if(m.pk)o.pk=1;return o};t.c=k.c;t.mesh=B(k.m);t.roof=B(k.r);t.link=B(k.l,4);t.fol=B(k.f,5);t.doors=k.d.length?k.d:null;t.panes=k.g.length?k.g:null;t.glass=null;if(t.panes){const m=new Mesh();t.panes.forEach((p,i)=>{const a=m.n;m.face(p.P,p.P.map(()=>p.n),0xffffff);p.v=t.cat>4;paneUV(m,a,p.P,p.n,i,p.v)});t.glass=B(m,7)}t.parts=[t.mesh,t.link,t.fol,t.glass].filter(Boolean);t.lo=t.parts;
  if(t.tree){const V=q=>({m:B(q.m),f:B(q.f,5),w:B(q.t)});t.T=[{m:t.mesh,f:t.fol,w:B(k.t)},V(run(1)),V(run(2))];t.T.push(t.low?t.T[2]:V(run(3)));if(t.ever&&!t.low)t.T.push(V(run(4)));t.F=[t.T];for(let f=1;f<(t.forms||1);f++)t.F.push((t.ever&&!t.low?[0,1,2,3,4]:[0,1,2,3]).map(l=>V(run(l,f))))}else{let lo=null;if(k.m.n>900){const q=run(1);if(q.m.n<k.m.n*.7){t.lo=[B(q.m),t.link,t.fol,t.glass].filter(Boolean);lo=q.m}}if(t.cat<3&&!t.nat)bakeLater(k,[[k.m,t.mesh],[k.r,t.roof],[lo,lo&&t.lo[0]]]);else if(t.cat>4&&t.mesh){t.mesh.ct=1;t.mesh.cl=Math.min(.9,k.wl?Math.min(...k.wl.map(w=>w.r))*.95:.45);if(lo){t.lo[0].ct=1;t.lo[0].cl=t.mesh.cl}selfOf(k.m,t.mesh)}}
  const bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const c of k.c)for(let i=0;i<3;i++){bb[i]=Math.min(bb[i],c[i]);bb[i+3]=Math.max(bb[i+3],c[i+3])}for(const m of[t.mesh,t.roof,t.link,t.fol,...(t.F||[]).slice(1).flatMap(F=>[F[0].m,F[0].f])])if(m)for(let i=0;i<3;i++){bb[i]=Math.min(bb[i],m.bb[i]);bb[i+3]=Math.max(bb[i+3],m.bb[i+3])}bb[1]=Math.max(bb[1],-.1);t.bb=bb;
  t.rad=Math.hypot(Math.max(-bb[0],bb[3]),Math.max(-bb[2],bb[5]));t.cy=(bb[1]+bb[4])/2;t.r3=Math.hypot(t.rad,(bb[4]-bb[1])/2);seed=sd;Mesh.lod=l0;return t}
async function buildKit(gl,tell,ids){KGL=gl;let last=performance.now(),i=0;const L=[...ids];for(const id of L){need(id);i++;if(performance.now()-last>12){tell(i/L.length);await nap();last=performance.now()}}
  const mk=f=>{const m=new Mesh();f(m);return m.build(gl)};
  const gun=gunMeshes(gl);for(const g of['ak','rifle','handR','handG']){gun[g];await nap()}const body=soldierMeshes(gl);await nap();Mesh.lod=1;const gunLo=gunMeshes(gl),bodyLo=soldierMeshes(gl);await nap();const heroLo=soldierMeshes(gl,1);Mesh.lod=0;await nap();const hero=soldierMeshes(gl,1);await nap();for(const S of[body,bodyLo,hero,heroLo])if(S.hip){S.hip.ct=3;S.hip.feet=S.foot}gunLo.ak;await nap();const X={gun,body,gunLo,bodyLo,hero,heroLo,
    camhead:mk(cameraHead),camled:mk(m=>cameraLed(m,0x3dff6e)),camred:mk(m=>cameraLed(m,0xff2a18)),
    laptop:mk(m=>{laptopMesh(m);for(let i=0;i<m.f.length;i+=8)for(let j=0;j<3;j++)m.f[i+j]*=1.15}),
    take:mk(m=>{m.box(-.3,.0,-.22,.3,.1,.22,0x9c7a3f);m.box(-.27,.1,-.19,.27,.13,.19,WHT);m.box(-.06,.13,-.05,.06,.14,.05,0xc4321c)}),
    hack:mk(m=>{m.box(-.4,0,-.3,.4,.75,.3,STEEL);deskPC({m,col(){}},0,.75,-.1)}),
    /* only seen in the builder: where the camera has to look */photo:mk(m=>{for(let i=0;i<3;i++){const a=i*2.094;m.tube([[Math.cos(a)*.34,0,Math.sin(a)*.34],[0,.95,0]],.022,8,DARK)}m.box(-.24,.95,-.10,.24,1.28,.10,0x1d1f21);m.box(-.10,1.28,-.08,.10,1.36,.08,0x1d1f21);m.tube([[0,1.11,.10],[0,1.11,.30]],[.12,.13],18,0x2a2c2e);m.tube([[0,1.11,.30],[0,1.11,.305]],[.10,.10],18,0x3f7fb0);m.box(-.20,1.36,-.02,-.12,1.40,.02,0xe2c13a)}),
    destroy:mk(m=>{m.box(-.7,0,-.45,.7,1.15,.45,0x7a3524);m.box(-.74,1.05,-.49,.74,1.2,.49,DARK);m.box(-.5,.3,.45,-.05,.85,.49,0xe2c13a);m.box(.15,.35,.45,.5,.8,.48,STEEL)})};
  return X}
