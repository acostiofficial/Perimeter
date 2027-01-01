"use strict";
// WHAT A BULLET GOES THROUGH. Every weapon has a force, every thing a resistance. Wood, sheet metal, steel doors, tents, leaves and plastic let it pass: there is a hole on both sides, it has lost force, and it still wounds what stands behind.
// Concrete, brick, plastered walls, rock, sand bags and the ground stop everything. Vehicles are as strong as they are built: a car is only thin sheet round an engine, the armoured carrier stops rifles but not the heaviest rounds, nothing small goes into a tank
const GFORCE={pistol:.45,smg:.42,rifle:1,ak:1.35,lmg:1.25,magnum:.75,dmr:1.7,svd:1.9,sniper:3,hmg:3.2,shotgun:.30,jack:.30};
// resistance of a whole vehicle from one side to the other, without its engine; what does not stand here is 1. INFINITE: heavy steel
const VARMOR={jeep:.30,car:.36,pickup:.36,van:.36,bus:.42,forklift:.5,truck:.55,tanker:.95,arty:1.5,nuke:1.45,nukeup:1.45,icbm:2.5,icbmup:2.5,heli:1.25,mi8:.62,ch47:.5,v22:.5,su34:.9,su35:.7,su27:.7,drone:.1,btr:2.6,apc:Infinity,tos:Infinity},
  // how much of a hit on your own vehicle reaches you: thin doors help little
  VTHRU={jeep:.42,car:.34,pickup:.34,van:.34,bus:.34,forklift:.6,truck:.27,tanker:.27,arty:.10,nuke:.12,nukeup:.12,icbm:.06,icbmup:.06,btr:.05};
for(const k in VTHRU)if(TYPES[k]?.drive)TYPES[k].drive.thru=VTHRU[k];
const armorOf=T=>T?.drive?VARMOR[T.id]??1:T?.cat===5?.5:0,
  // the part of a hit that does harm to a vehicle as a whole. f: force
  harmOf=(T,f)=>{const a=armorOf(T);return f>=a?1:a===Infinity?f>5?.35:.03:clamp(f/a,.08,1)*.6};
{const P=Play.prototype,
  STUFFR={leaves:()=>.02,glass:()=>.05,plastic:t=>.10+.3*Math.min(t,.5),wood:(t,T)=>.10+1.1*(T.cat===0?t:Math.min(t,.25)),tree:t=>.10+1.02*t,sheet:t=>.14+.12*Math.min(t,2),barrel:()=>.8,steel:t=>.42+.5*Math.min(t,.8),tile:t=>.35+t},
  rough=(d,k)=>v3.norm([d[0]+rnd(-k,k),d[1]+rnd(-k,k),d[2]+rnd(-k,k)]);
  // where the line leaves the thing again that it entered at t
  P.outOf=function(o,e,d,t){const w=this.w,s=o.s||1,I=o._iv;let p,u;if(I){const q=[e[0]-o.x,e[1]-o._y,e[2]-o.z];p=[0,3,6].map(i=>I[i]*q[0]+I[i+1]*q[1]+I[i+2]*q[2]);u=[0,3,6].map(i=>I[i]*d[0]+I[i+1]*d[1]+I[i+2]*d[2])}else{const[a,c]=w.loc(o,e[0],e[2]);p=[a,(e[1]-o._y)/s,c];u=[(d[0]*o._c-d[2]*o._s)/s,d[1]/s,(d[0]*o._s+d[2]*o._c)/s]}
    const L=[];for(const q of TYPES[o.t].c){if(!(q[6]&4))continue;let a=-1e9,b=1e9;for(let i=0;i<3;i++){if(Math.abs(u[i])<1e-9){if(p[i]<q[i]||p[i]>q[i+3])b=-1e9;continue}let m=(q[i]-p[i])/u[i],n=(q[i+3]-p[i])/u[i];if(m>n)[m,n]=[n,m];a=Math.max(a,m);b=Math.min(b,n)}if(b>a&&b>t)L.push([a,b])}
    let x=t+.004;for(let n=0;n<12;n++){let go=0;for(const[a,b]of L)if(a<=x+.03&&b>x+.0005){x=b;go=1}if(!go)break}return{t:x,at:v3.add(p,u,(t+x)/2)}};
  // what it costs to get through o
  P.resist=function(o,s,th,at){const T=TYPES[o.t];if(T.cat===5){let a=armorOf(T);/* the engine lies in front, low */if(a<1&&!T.drive?.fly&&T.c?.length&&!['bus','van','forklift'].includes(T.id)){const H=hullOf(T);if(at[2]>H.z+H.L*.42&&at[1]<1.15)a+=1.3}return a}if(T.cat===8)return/loco/.test(T.id)?4:.95;const f=STUFFR[s];return f?f(th,T):Infinity};
  // a round that has struck r.obj flies on, as often as it has force for it. st: what it struck. o: f force, tr draws its trail, sz size of the holes, z sound
  P.passOn=function(r,e,d,t0,st,g,RG,o){const w=this.w;let left=o.f,hit=r.obj,t=t0;const all=o.f;e=[...e];d=[...d];
    for(let n=0;n<6&&hit;n++){const x=this.outOf(hit,e,d,t),T=TYPES[hit.t],c=this.resist(hit,st,x.t-t,x.at);if(!(left>c))return;left-=c;const k0=v3.add(e,d,t),k1=v3.add(e,d,x.t);
      // glass on the far side, and a driver who sits in its way
      this.throughGlass(k0,d,x.t-t+.05,o.skip||null,1);this.lampHit?.(k0,d,x.t-t,o.skip);
      // the hole where it comes out is larger, and pieces fly out of it
      const q=Math.min(.6,x.t-t+.12);this.hitAt=null;if(!hit._gone&&st!=='leaves'){this.hole(hit,v3.add(k1,d,q),v3.mul(d,-1),q,o.sz*1.25);const h=this.hitAt;this.hitAt=null;if(h)this.impact(h.k,h.n,v3.mul(h.n,-1),h.kind,o.z*.75)}
      // and on: a little slower, a little off its way
      d=rough(d,.010*c/all);e=v3.add(k1,d,.012);const far=Math.min(RG,240*left/all+40),y=w.ray(...e,...d,far,4,{skip:o.skip,step:Math.min(1.5,far/20)});this.throughGlass(e,d,y.t,o.skip||null,1);this.lampHit?.(e,d,y.t,o.skip);let best=y.t,tg=null,head=false;
      // who stands behind it. Those inside the thing are met as well
      const e1=v3.add(k0,d,.02),in_=x.t-t;for(const q of this.guards){if(q.dead)continue;const ax=q.x-e1[0],az=q.z-e1[2],dh=d[0]*d[0]+d[2]*d[2],s=(ax*d[0]+az*d[2])/Math.max(dh,1e-6);if(s<0||s-in_>best)continue;const m=Math.hypot(e1[0]+d[0]*s-q.x,e1[2]+d[2]*s-q.z),yy=e1[1]+d[1]*s-q.y;if(yy>1.48&&yy<1.92&&m<.17){best=s-in_;tg=q;head=true}else if(yy>0&&yy<=1.5&&m<.32){best=s-in_;tg=q;head=false}}
      const k=v3.add(e,d,best);if(o.tr&&best>3)this.tracer(k1,k);
      if(tg){const m=clamp(left/all,.35,1);this.wound(tg,k,d);tg.hit((g.pel&&head?g.dmg*2:g.dmg)*m,head&&!g.pel);this.hitMark(tg,head);this.bleed(k,d,g.pel?.4:.9);return}
      if(best>=far-.5)return;const ob=y.ground?null:y.obj;this.hitAt=null;this.hole(ob,e,d,best,o.sz);const s2=ob?this.stuffAt(y,k,e,d,best):null;if(!o.quiet&&!this.hitSound?.(y,k,e,d,best,o.z))this.fx(ob&&METAL.has(ob.t)?'hitmetal':ob?'hitwall':'hitdirt',{at:k,delay:best/850});this.struck(y,e,d,best,o.z);
      for(const q of this.guards)if(!q.dead&&Math.hypot(q.x-k[0],q.z-k[2])<7)q.alert(k[0],k[2],false);if(!ob)return;
      if(SHOT[ob.t])this.blow(ob);this.riddle?.(ob,g);for(const c of this.cams)if(c.o===ob&&c.on&&k[1]>ob._y+3.8){c.on=false;this.say('Camera destroyed');this.explodeSmall(k)}for(const a of this.alarms)if(a.o===ob&&a.on){a.on=false;this.say('Alarm box destroyed');this.explodeSmall(k);if(!this.alarms.some(a=>a.on))this.alarm=0}
      hit=ob;t=best;st=s2}};
  // your own vehicle under fire: what its armour stops does next to nothing, and nothing reaches you
  const{hurt}=P;P.hurt=function(d,g){const r=this.p.ride;if(r&&g&&(g.gun||g.D)&&r.T?.drive&&!r.fall&&!this.p.dead&&this.state==='run'){const f=g.gun?GFORCE[g.gun]??1:g.D?.jet||g.D?.fly?5:3.2,a=armorOf(r.T);if(a>=1&&f<a){if(Math.random()<.5)this.fx('im_armor',{at:[r.x,r.y+1.2,r.z],v:.8});r.hurt(d*harmOf(r.T,f)*.5);return}}return hurt.call(this,d,g)}}

// ==== LAMPS CAN BE SHOT OUT. Every glowing part of every thing is found once from its own shape; a round that crosses it breaks it: the light in the room or on the mast goes out, and the part itself stays dark.
// The lamps of vehicles and trains and those in tunnels break as well
{const P=Play.prototype,W=World.prototype,{step,items,vehLamps}=P,{lamps,near8}=W,
  seg=(p,u,lo,hi,max,g)=>{let a=0,b=max;for(let i=0;i<3;i++){const l=lo[i]-g,h=hi[i]+g;if(Math.abs(u[i])<1e-9){if(p[i]<l||p[i]>h)return null;continue}let m=(l-p[i])/u[i],n=(h-p[i])/u[i];if(m>n)[m,n]=[n,m];if(m>a)a=m;if(n<b)b=n;if(a>b)return null}return a};
  // the glowing parts of a kind of thing: boxes lo..hi, rd: round, ax: its thin side, L: which of its lights it belongs to (see light and lights in the shapes)
  const bulbsOf=T=>{if(T.bulbs)return T.bulbs;const B=[];T.bulbs=B;if(!T.fn||T.cat===3||T.nat)return B;const had=T.skin,S=skin(T);for(let i=0;i<S.n;i++){if(S.K[i])continue;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let j=0;j<9;j++){const v=S.P[i*9+j],c=j%3;if(v<lo[c])lo[c]=v;if(v>hi[c])hi[c]=v}let m=null;for(let b=0;b<B.length;b++){const q=B[b];if([0,1,2].some(c=>lo[c]>q.hi[c]+.015||hi[c]<q.lo[c]-.015))continue;if(!m){m=q;for(let c=0;c<3;c++){q.lo[c]=Math.min(q.lo[c],lo[c]);q.hi[c]=Math.max(q.hi[c],hi[c])}q.T.push(i)}else{for(let c=0;c<3;c++){m.lo[c]=Math.min(m.lo[c],q.lo[c]);m.hi[c]=Math.max(m.hi[c],q.hi[c])}m.T.push(...q.T);B.splice(b--,1)}}if(!m)B.push({lo,hi,T:[i],L:-1})}
    for(const q of B){const z=[0,1,2].map(c=>q.hi[c]-q.lo[c]);q.ax=z.indexOf(Math.min(...z));const o=[0,1,2].filter(c=>c!==q.ax);let n=0,e=0;for(const i of q.T)for(let j=0;j<3;j++){n++;if(o.every(c=>{const u=(S.P[i*9+j*3+c]-q.lo[c])/(z[c]||1);return u<.06||u>.94}))e++}q.rd=e<n*.45;delete q.T;q.c=[0,1,2].map(c=>(q.lo[c]+q.hi[c])/2)}if(!had)T.skin=null;
    // which light is whose. A light without any glowing part of its own is a bulb at the spot where it shines from
    const A=T.light?[T.light,...(T.lights||[])]:[];for(const q of B){let b=2.2;A.forEach((l,i)=>{const d=Math.hypot(l[0]-q.c[0],l[1]-q.c[1],l[2]-q.c[2]);if(d<b){b=d;q.L=i}})}A.forEach((l,i)=>{if(!B.some(q=>q.L===i))B.push({lo:[l[0]-.14,l[1]-.14,l[2]-.14],hi:[l[0]+.14,l[1]+.14,l[2]+.14],c:l.slice(0,3),L:i,no:1,ax:1})});
    // lamps of vehicles and wagons that are only a spot of light (human-player/vehicle-lamps.js)
    const spot=(x,y,z)=>{if(!B.some(q=>Math.hypot(q.c[0]-x,q.c[1]-y,q.c[2]-z)<.95&&q.c[0]*x>=0))B.push({lo:[x-.13,y-.13,z-.13],hi:[x+.13,y+.13,z+.13],c:[x,y,z],L:-2,no:1,ax:2})};if(T.drive&&!T.drive.fly){const H=hullOf(T),y=T.drive.belt?1.25:T.drive.hv?1.05:.72;for(const k of[-1,1]){spot(k*H.W*.72,y,H.z+H.L);spot(k*H.W*.72,y+.05,H.z-H.L)}}
    else if(T.cat===8){let a=0,b=0;for(let i=2;i<S.P.length;i+=3){a=Math.min(a,S.P[i]);b=Math.max(b,S.P[i])}for(const k of[-1,1])for(const z of[a,b])spot(k*1.15,2,z)}
    T.blR=B.reduce((r,q)=>Math.max(r,Math.hypot(...[0,1,2].map(c=>Math.max(Math.abs(q.lo[c]),Math.abs(q.hi[c]))))),0);return B};
  // a part breaks: glass, sparks, a crack
  P.lampOut=function(o,i,at,d){let s=this.dk.get(o);if(!s)this.dk.set(o,s=new Set());if(s.has(i))return;s.add(i);this.fx('glass',{at});this.noiseAt(at,.10,6200,2200,.25,4);for(let n=0;n<12;n++)this.R.part(...at,d[0]*rnd(0,2)+rnd(-1,1),rnd(-.4,1.4),d[2]*rnd(0,2)+rnd(-1,1),rnd(.015,.04),0,rnd(.4,.9),.8,.9,.95,.9,0,11);for(let n=0;n<7;n++)this.R.part(...at,rnd(-2,2),rnd(-.5,2.5),rnd(-2,2),.045,0,rnd(.15,.4),1,.82,.45,1,1,14)};
  // everything that glows along the way of a round, up to t
  P.lampHit=function(e,d,t,skip){if(!this.dk)return;const w=this.w;for(const o of w.all()){const T=TYPES[o.t],B=T.bulbs;if(!B?.length||o._gone||o===skip||o._rv?.b===skip&&skip)continue;const s=o.s||1,cx=o.x-e[0],cy=o._y-e[1],cz=o.z-e[2],b=cx*d[0]+cy*d[1]+cz*d[2],rr=T.blR*s+.3;if(b<-rr||b-rr>t||cx*cx+cy*cy+cz*cz-b*b>rr*rr)continue;
      const M=w.mat(o),s2=s*s,q=[e[0]-M[12],e[1]-M[13],e[2]-M[14]],L=v=>[0,4,8].map(i=>(v[0]*M[i]+v[1]*M[i+1]+v[2]*M[i+2])/s2),p=L(q),u=L(d),D=this.dk.get(o);B.forEach((c,i)=>{if(D?.has(i))return;const k=seg(p,u,c.lo,c.hi,t+.22,.03);if(k!==null)this.lampOut(o,i,v3.add(e,d,k),d)})}
    // in tunnels
    const H=typeof TNH!=='undefined'&&w.tunnels?.();if(H?.length){const k=v3.add(e,d,t);for(const v of H)for(const at of[k,v3.add(e,d,Math.min(t,12))]){const m=w.wayNear(v,at[0],at[2],20);if(!m)continue;const n=w.way(v).L.length-1,i0=Math.round((m.i-4)/8)*8+4;for(const i of[i0-8,i0,i0+8]){if(i<4||i>=n||this.dk.get(v)?.has(i))continue;const q=tube_(w,v,i),a=[e[0]-q.p[0],e[1]-q.p[1],e[2]-q.p[2]],l=z=>[z[0]*q.T[2]-z[2]*q.T[0],z[1],z[0]*q.T[0]+z[2]*q.T[2]],s=seg(l(a),l(d),[-.24,-.10,-.84],[.24,.14,.84],t+.35,.05);if(s!==null)this.lampOut(v,i,v3.add(e,d,s),d)}}}};
  const tube_=(w,v,i)=>{const p=w.wayPt(v,i),q=w.way(v),H=TNH[v.st]||TNH.road,l=Math.hypot(p.dx,p.dz)||1;return{p:[p.x,q.Y[i]+H-.185,p.z],T:[p.dx/l,0,p.dz/l]}};
  // how much of the lamps near a spot of a thing is still whole: 0 to 1
  P.lampLeft=function(o,x,y,z,r=.8){const D=this.dk?.get(o),B=TYPES[o.t]?.bulbs;if(!D||!B)return 1;let n=0,k=0;B.forEach((q,i)=>{if(Math.hypot(q.c[0]-x,q.c[1]-y,q.c[2]-z)>r)return;n++;if(!D.has(i))k++});return n?k/n:1};
  P.headLeft=function(){const r=this.p.ride;if(!r)return 1;if(r.trn)return this.lampLeft(r.c,0,2.4,8.6*(r.c.bk?-1:1),2.6);const H=r.H;return H?this.lampLeft(r.b,0,1,H.z+H.L,Math.max(1.6,H.W*1.25)):1};
  // the kinds of this mission are looked at one after another in the first seconds, so that no shot has to wait
  P.step=function(dt){if(!this.dk){this.dk=new Map();this.w.dkM=this.dk;this.blQ=[...new Set(this.w.all().map(o=>o.t))].filter(t=>!TYPES[t].bulbs)}if(this.blQ.length){const t=this.blQ.pop();try{bulbsOf(TYPES[t])}catch(e){TYPES[t].bulbs=[];console.warn('Lamps of',t,e)}}return step.call(this,dt)};
  // the light itself
  W.near8=function(f){const L=near8.call(this,f),K=this.dkM;if(!K?.size)return L;return L.filter(l=>{const D=K.get(l.o_);if(!D)return true;let n=0,k=0;TYPES[l.o_.t].bulbs.forEach((q,i)=>{if(q.L!==l.li)return;n++;if(!D.has(i))k++});if(!n||k===n)return true;l.c=l.c.map(v=>v*k/n);return k>0})};
  W.lamps=function(f,...a){const L=lamps.call(this,f,...a),K=this.dkM;if(!K?.size||!L.some(l=>l.tn))return L;const off=new Set();for(const[v,s]of K)if(v.k==='tunnel')for(const i of s)off.add(v.u+i);return off.size?L.filter(l=>!l.tn||!off.has(l.id)):L};
  // a dark cover lies over what is broken
  let BOX=null;const mesh=()=>{const a=new Mesh(MT.POLY);a.box(-.5,-.5,-.5,.5,.5,.5,0x0d0f11,{mt:MT.POLY,bv:0});const R=[0,1,2].map(x=>{const m=new Mesh(MT.POLY),p=[[0,0,0],[0,0,0]];p[0][x]=-.5;p[1][x]=.5;m.tube(p,.5,22,0x0d0f11,{mt:MT.POLY,cap:.02});return m.build(KGL)});return BOX=[a.build(KGL),...R]};
  P.items=function(...a){const r=items.apply(this,a);if(this.dk?.size){const R=this.R,X=BOX||mesh(),p=this.p,w=this.w;for(const[o,S]of this.dk){if(o._gone)continue;if(o.k==='tunnel'){for(const i of S){const q=tube_(w,o,i);if((q.p[0]-p.x)**2+(q.p[2]-p.z)**2<14400)R.add(X[0],new Float32Array([q.T[2]*.44,0,-q.T[0]*.44,0,0,.05,0,0,q.T[0]*1.66,0,q.T[2]*1.66,0,...q.p,1]))}continue}
    if((o.x-p.x)**2+(o.z-p.z)**2>57600)continue;const M=w.mat(o),B=TYPES[o.t].bulbs;for(const i of S){const q=B[i];if(!q||q.no)continue;const z=[0,1,2].map(c=>q.hi[c]-q.lo[c]+.012);R.add(X[q.rd?q.ax+1:0],M4.mul(M,new Float32Array([z[0],0,0,0,0,z[1],0,0,0,0,z[2],0,...q.c,1])))}}}return r};
  const SP=App.prototype.stopPlay;App.prototype.stopPlay=function(...a){this.w.dkM=null;return SP.apply(this,a)}}
