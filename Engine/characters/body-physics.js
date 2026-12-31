"use strict";
// BODY PHYSICS: a soldier who is killed is no longer moved by hand but by gravity: 13 joints held together by the lengths of the bones (the method of Verlet).
// He falls away from the shot, is thrown by an explosion, folds over a wall, and comes to rest on the slope he lies on. Off in Graphics Configuration
// (Low), the falls of characters/soldiers.js are used

// joints: hips, shoulders, head, knees, ankles, elbows, wrists; right is even, left is odd from 5 on
const RJ={HR:0,HL:1,SR:2,SL:3,HD:4,KR:5,KL:6,AR:7,AL:8,ER:9,EL:10,WR:11,WL:12},RJR=[.13,.13,.12,.12,.12,.075,.075,.07,.07,.06,.06,.05,.05],
  RBONE={thR:[0,5],thL:[1,6],snR:[5,7],snL:[6,8],uaR:[2,9],uaL:[3,10],faR:[9,11],faL:[10,12]};
const RAGMAX=24;
class Ragdoll{
  // g: the soldier in his last stance, sets: the models he may be drawn with, near and far
  constructor(g,sets){this.t=0;this.q=0;this.n=0;this.sink=0;this.w=g.G.w;const s=Object.assign(Object.create(g),{dead:0,fall:0,armed:false,grip:null,rag:null}),C=this.catch(s,sets[0][0],sets[0][1]),o=k=>{const M=C.M[k];return[M[12],M[13],M[14]]};
    this.p=[o('thR'),o('thL'),o('uaR'),o('uaL'),mpt(C.M.head,[0,.17,.01]),o('snR'),o('snL'),o('ftR'),o('ftL'),o('faR'),o('faL'),mpt(C.M.faR,[0,-.265,0]),mpt(C.M.faL,[0,-.265,0])];this.b=this.p.map(v=>[...v]);
    this.z={};for(const k in RBONE){const M=C.M[k];this.z[k]=v3.norm([M[8],M[9],M[10]])}const F=this.frames();this.sets=new Map();sets.forEach(([S,W],i)=>{const c=i?this.catch(s,S,W):C;this.sets.set(S,c.L.map(([m,k,M,t])=>[m,k,M4.mul(rigidInv(F[k]),M),t]))});
    const D=(a,b,k=1,m=0)=>[a,b,Math.hypot(...v3.sub(this.p[a],this.p[b])),k,m];// the last one: 1 keep at least this far, -1 at most
    this.c=[D(0,1),D(2,3),D(0,2),D(1,3),D(0,3),D(1,2),D(2,4),D(3,4),D(0,5),D(1,6),D(5,7),D(6,8),D(2,9),D(3,10),D(9,11),D(10,12)];const m=(a,b,l,s=1)=>this.c.push([a,b,l,.6,s]);
    m(0,4,.60);m(1,4,.60);m(0,7,.36);m(1,8,.36);m(2,11,.20);m(3,12,.20);m(2,5,.40);m(3,6,.40);m(5,6,.13);m(7,8,.12);m(5,6,.80,-1);m(9,0,.17);m(10,1,.17);m(11,12,.08);m(9,10,.30)}
  // the parts of the picture and the bone each belongs to; hats, goggles and pads go with the part nearest to them
  catch(g,S,W){const K=new Map(),a=(m,k)=>{if(m)K.set(m,k)};a(S.hip,'hip');for(const v of S.V){a(v.chest,'chest');a(v.head,'head');a(v.up,'head')}for(const k of['hood','down','mask','nvg'])a(S[k],'head');a(S.thigh,'th');a(S.thighL,'th');a(S.shinB,'sn');a(S.foot,'ft');a(S.uarm,'ua');a(S.uarmL,'ua');a(S.farm,'fa');a(S.farmL,'fa');const n={},M={},L=[];
    ragBase({add:(m,Z,t)=>{let k=K.get(m);if(k&&k.length===2){n[k]=(n[k]||0)+1;k+=n[k]===1?'R':'L'}if(k&&!M[k])M[k]=new Float32Array(Z);L.push([m,k,new Float32Array(Z),t])}},S,W,g);const E=Object.entries(M);for(const l of L)if(!l[1]){let b=1e9;for(const[k,Q]of E){const d=Math.hypot(Q[12]-l[2][12],Q[13]-l[2][13],Q[14]-l[2][14]);if(d<b){b=d;l[1]=k}}}return{M,L}}
  frames(){const p=this.p,hs=v3.mix(p[0],p[1],.5),sh=v3.mix(p[2],p[3],.5),up=v3.norm(v3.sub(sh,hs)),mk=(x0,y0,o)=>{const y=v3.norm(y0),x=v3.norm(v3.add(x0,y,-v3.dot(x0,y))),z=v3.cross(x,y);return new Float32Array([...x,0,...y,0,...z,0,...o,1])},F={hip:mk(v3.sub(p[1],p[0]),up,hs),chest:mk(v3.sub(p[3],p[2]),up,sh)},T=[F.chest[8],F.chest[9],F.chest[10]];F.head=mk(v3.sub(p[3],p[2]),v3.sub(p[4],sh),sh);this.T=T;
    for(const k in RBONE){const[a,b]=RBONE[k],y=v3.norm(v3.sub(p[a],p[b]));let z=v3.add(this.z[k],T,this.n?.12:0);z=v3.add(z,y,-v3.dot(z,y));const l=Math.hypot(...z);z=l>1e-3?v3.mul(z,1/l):this.z[k];this.z[k]=z;F[k]=limb(p[a],p[b],z)}for(const s of['R','L']){const M=new Float32Array(F['sn'+s]),e=p[s==='R'?7:8];M[12]=e[0];M[13]=e[1];M[14]=e[2];F['ft'+s]=M}return F}
  push(v,i){const b=this.b;for(const k of i===undefined?b.keys():[i]){const q=typeof v==='function'?v(this.p[k],k):v;for(let c=0;c<3;c++)b[k][c]-=q[c]/60}this.q=0}
  step(){this.t+=1/60;if(this.q>45)return;this.n++;const p=this.p,b=this.b,w=this.w,N=p.length;let fast=0;
    for(let i=0;i<N;i++){const a=p[i],o=b[i];for(let c=0;c<3;c++){const v=clamp((a[c]-o[c])*.994,-.42,.42);o[c]=a[c];a[c]+=v}a[1]-=(this.t<.4&&!this.fly?6.2:9.8)/3600}
    for(let it=0;it<9;it++){for(const[i,j,L,k,m]of this.c){const a=p[i],e=p[j],x=e[0]-a[0],y=e[1]-a[1],z=e[2]-a[2],l=Math.sqrt(x*x+y*y+z*z)||1e-6;if(m>0&&l>=L||m<0&&l<=L)continue;const f=(l-L)/l*.5*k;a[0]+=x*f;a[1]+=y*f;a[2]+=z*f;e[0]-=x*f;e[1]-=y*f;e[2]-=z*f}
      // knees bend forwards and elbows backwards only
      if(it%3===2){const X=v3.norm(v3.sub(p[3],p[2])),U=v3.sub(v3.mix(p[2],p[3],.5),v3.mix(p[0],p[1],.5)),Z=v3.norm(v3.cross(X,U)),bend=(h,k,e,s)=>{const d=s*(Z[0]*(p[k][0]-(p[h][0]+p[e][0])/2)+Z[1]*(p[k][1]-(p[h][1]+p[e][1])/2)+Z[2]*(p[k][2]-(p[h][2]+p[e][2])/2));if(d<.015){const f=(.015-d)*.5*s;for(let c=0;c<3;c++){p[k][c]+=Z[c]*f;p[h][c]-=Z[c]*f*.4;p[e][c]-=Z[c]*f*.4}}};bend(0,5,7,1);bend(1,6,8,1);bend(2,9,11,-1);bend(3,10,12,-1)}}
    let hit=0;for(let i=0;i<N;i++){const a=p[i],o=b[i],r=RJR[i],y=w.floor(a[0],a[2],Math.max(a[1],o[1])+.3,.02)+r;if(a[1]<y){const vy=o[1]-a[1];if(i<5)hit=Math.max(hit,vy*60);a[1]=y;o[1]=y+Math.min(0,-vy*.12);const k=i<5?.72:.62;o[0]=a[0]-(a[0]-o[0])*k;o[2]=a[2]-(a[2]-o[2])*k;/* a steep slope carries him down */const gx=(w.h(a[0]+.3,a[2])-w.h(a[0]-.3,a[2]))/.6,gz=(w.h(a[0],a[2]+.3)-w.h(a[0],a[2]-.3))/.6,s=gx*gx+gz*gz;if(s>.42&&y-r-w.h(a[0],a[2])<.05){const f=Math.min(.0022,(s-.42)*.004);o[0]+=gx*f;o[2]+=gz*f}}}
    if(this.n&1)for(const i of[0,2,3,4,7,8,11]){const a=p[i],q={x:a[0],y:a[1]-.06,z:a[2]};w.collide(q,RJR[i],.12,.02);if(q.x!==a[0]||q.z!==a[2]){b[i][0]=a[0]=q.x;b[i][2]=a[2]=q.z}}
    for(let i=0;i<N;i++){const a=p[i],o=b[i];fast=Math.max(fast,Math.abs(a[0]-o[0])+Math.abs(a[1]-o[1])+Math.abs(a[2]-o[2]))}this.q=fast<.0045||this.t>7?this.q+1:Math.max(0,this.q-1);this.F=null;return hit}
  draw(R,S){const L=this.sets.get(S);if(!L)return false;const F=this.F||(this.F=this.frames());for(const[m,k,r,t]of L){const M=M4.mul(F[k],r);if(this.sink)M[13]-=this.sink;R.add(m,M,t)}return true}
}
let ragBase=drawSoldier2;
{const d=drawSoldier2;drawSoldier2=function(R,S,W,g){if(g.rag&&g.rag.draw(R,S))return;return d(R,S,W,g)};
  const P=Play.prototype,{blastFx}=P,G=Guard2.prototype,{step,hit}=G;
  // an explosion is remembered for a moment, for those it has just killed, and it throws the bodies that lie near
  P.blastFx=function(x,y,z,kd,...a){const s={grenade:.7,fuel:1.35,vehicle:1.3,c4:1.25,shell:1.3}[kd]||1;(this.rgB=(this.rgB||[]).filter(b=>this.time-b.t<.25)).push({x,y,z,s,t:this.time});for(const g of this.guards)if(g.rag)thrown(g.rag,{x,y,z,s},.55);return blastFx.call(this,x,y,z,kd,...a)};
  const thrown=(r,b,k)=>{const c=v3.mix(r.p[0],r.p[3],.5),d=Math.hypot(c[0]-b.x,c[1]-b.y,c[2]-b.z);if(d>13*b.s)return false;const v=Math.min(9.5,15*b.s/(1.2+d*.55))*k,sp=[rnd(-1,1),rnd(-1,1),rnd(-1,1)];r.fly=1;r.push(p=>{const e=[p[0]-b.x,Math.max(.25,p[1]-b.y),p[2]-b.z],l=Math.hypot(...e)||1,o=v3.sub(p,c),t=v3.cross(sp,o);return[e[0]/l*v+t[0]*2.2,(.42+.35*e[1]/l)*v+t[1]*2.2,e[2]/l*v+t[2]*2.2]});return true};
  G.hit=function(d,head){const was=this.dead,h=[Math.sin(this.h)*this.v,Math.cos(this.h)*this.v];hit.call(this,d,head);if(!was&&this.dead&&!this.src&&GFX.f?.body&&this.G.desk)this.rag0={head:!!head,v:h,n:1}};
  G.step=function(dt){if(this.dead&&this.rag0){const o=this.rag0,Y=this.G,p=Y.p;this.rag0=null;if(Y.guards.reduce((n,g)=>n+(g.rag&&g.rag.q<=45?1:0),0)<RAGMAX)try{const X=Y.app.X,r=new Ragdoll(this,[[X.body,X.gun],[X.bodyLo,X.gunLo]]);r.push([o.v[0],0,o.v[1]]);const b=(Y.rgB||[]).filter(b=>Y.time-b.t<.2).sort((a,c)=>Math.hypot(a.x-this.x,a.z-this.z)-Math.hypot(c.x-this.x,c.z-this.z))[0],car=[...Y.rides,...Y.rovers].find(q=>Math.hypot(q.x-this.x,q.z-this.z)<(q.L||3)+1.6&&Math.hypot(q.vx||0,q.vz||0)>3);
          if(b&&thrown(r,b,1));else if(car)r.push((q,i)=>[car.vx*.95,1.4+(i>1&&i<5?1.6:0),car.vz*.95]);else{let x=this.x-p.x,z=this.z-p.z;const l=Math.hypot(x,z)||1;x/=l;z/=l;const s=rnd(.8,1.2);r.push((q,i)=>{const k=o.head?i===4?3.4:i===2||i===3?1.2:.25:i===2||i===3?2.1:i===4?1.5:i<2?.9:.3;return[x*k*s,i===4&&o.head?.5:0,z*k*s]});if(!o.head)r.push([x*rnd(.6,1.6)-z*.6,0,z*rnd(.6,1.6)+x*.6],Math.random()<.5?2:3)}
          this.rag=r}catch(e){console.warn('body',e);this.rag=null}}
    if(!this.dead||!this.rag)return step.call(this,dt);
    const Y=this.G,r=this.rag;this.t0+=dt;this.fall=Math.min(1,this.fall+dt*1.15);this.fl=this.v=0;if(Y.time-this.died>118.4){r.sink+=dt*.3;return}const h=r.step();if(h>1.1&&!r.th){r.th=1;Y.fx('body',{at:[this.x,this.y,this.z]})}const a=v3.mix(r.p[0],r.p[1],.5);this.x=a[0];this.z=a[2];this.y=Y.w.floor(a[0],a[2],a[1]+.3)}}
