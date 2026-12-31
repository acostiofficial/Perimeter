"use strict";
// BRIDGES THAT FALL: C4 on the columns, or shells and rockets that hit them, bring a bridge down. It takes BRNEED C4 (or shells); a rocket
// from the shoulder counts a little less. The columns that were hit break, and the deck between the next columns that still stand falls down in
// pieces. The road and the rails end there: people, vehicles and trains on it fall with it, and trains that can still brake stop before the gap.
// Nothing of this is kept: when the mission ends the bridge stands again
const BRNEED=4;
Object.assign(World.prototype,{
  // is the deck gone at place i of bridge v
  cutIn(v,i){const C=this.cutB?.get(v.u);return!!C&&C.some(q=>i>q[0]&&i<q[1])},
  // everything of it that can be bumped into
  cutGrid(all){for(const o of this.spO||[]){if(o._bw){const C=this.cutB?.get(o._bw.u);o._gone=!!C&&C.some(q=>(o._i0+o._i1)/2>q[0]&&(o._i0+o._i1)/2<q[1])}else if(o._pw)o._gone=this.cutIn(o._pw,o._pi)}if(all)for(const o of this.brOb||[])if(!o._gone)this.file(o,TYPES[o.t])},
  // the strips of road and rail on it, and the lines of the trains
  cutWays(){const W=this.M.ways||[],G=new Map();if(this.cutB?.size)for(const v of W){if(SPAN[v.k])continue;const{L,D}=this.way(v);if(!D)continue;let g=null;for(const b of W){const C=this.cutB.get(b.u);if(!C)continue;const Y=this.way(b).Y;for(let i=0;i<L.length-1;i++){if(!(D[i]>-1e8||D[i+1]>-1e8))continue;const x=(L[i][0]+L[i+1][0])/2,z=(L[i][1]+L[i+1][1])/2,m=this.wayNear(b,x,z,b.w/2+.3);if(!m||!this.cutIn(b,m.i)||Math.abs((D[i]>-1e8?D[i]:D[i+1])-m.y)>1.6)continue;g=g||[];const l=g[g.length-1];if(l&&l[1]===i)l[1]=i+1;else g.push([i,i+1])}}if(g)G.set(v,g.sort((a,b)=>a[0]-b[0]))}
    for(const c of this.R.ways||[]){if(c.top||!c.w)continue;const g=(G.get(c.w)||[]).map(q=>[Math.max(q[0],c.s),Math.min(q[1],c.e)]).filter(q=>q[1]>q[0]),n=g.length?g:null;if(!n&&!c.gp)continue;c.gp=n;if(c.rail)this.R.free(c.rail);if(c.tie)this.R.free(c.tie);c.rail=c.tie=null}
    for(const t of this.trains||[]){const P=t.path;P.gap=null;if(!G.size)continue;const O=[];let a=-1;for(let s=0;s<=P.L;s+=1){const q=P.at(s);let on=false;for(const b of W){if(!this.cutB.has(b.u))continue;const m=this.wayNear(b,q[0],q[2],b.w/2+.3);if(m&&this.cutIn(b,m.i)&&Math.abs(q[1]-m.y)<1.8)on=true}if(on){if(a<0)a=s}else if(a>=0){O.push([a,s]);a=-1}}if(a>=0)O.push([a,P.L]);if(O.length)P.gap=O}},
  // only this bridge is drawn anew
  cutMesh(w){const R=this.R,O=R.spans||(R.spans=[]);for(let i=O.length;i--;)if(O[i].w===w){R.free(O[i]);O.splice(i,1)}this.bridgeMesh(w,O)},
  // all bridges stand again
  mendBridges(){if(!this.cutB?.size&&!this.brF?.length)return;const C=this.cutB;this.cutB=null;for(const p of this.brF||[])this.R.free(p.g);this.brF=[];for(const o of this.brOb||[])o._gone=true;this.brOb=[];this.cutGrid();for(const w of this.M.ways||[])if(C?.has(w.u)&&this.R.spans)this.cutMesh(w);this.cutWays();this.ver++},
  drawFallen(o){const R=this.R;for(const p of this.brF||[]){if(o.eye&&Math.hypot(p.at[0]-o.eye[0],p.at[1]-o.eye[1],p.at[2]-o.eye[2])>(o.far_||1e9)+p.g.r||!R.sees(...p.at,p.g.r+1))continue;R.add(p.g,p.M)}}
});
Object.assign(Play.prototype,{
  // which columns k is close to, nearest first
  pierAt(k,r){const w=this.w,O=[];for(const o of w.spO||[]){if(!o._pw||o._gone||Math.hypot(o.x-k[0],o.z-k[2])>o._pw.w/2+r+2)continue;const[x,z]=w.loc(o,k[0],k[2]),y=k[1]-o._y;let d=99;for(const q of TYPES[o.t].c)d=Math.min(d,Math.hypot(x-clamp(x,q[0],q[3]),y-clamp(y,q[1],Math.max(q[4],o._ph||0)),z-clamp(z,q[2],q[5])));if(d<r)O.push([d,o])}return O.sort((a,b)=>a[0]-b[0]).map(q=>q[1])},
  // a charge, a shell or a rocket at k: does it hurt a bridge
  hitBridge(k,obj,c4){const w=this.w;if(!w.spO?.length)return;const pow=c4?1:this.salvo?.gun?1.4:this.boomKind==='rocket'?.7:1,P=obj?._pw&&!obj._gone?obj:this.pierAt(k,c4?2.4:1.7)[0];let b=P?._pw,n=pow;if(!b){if(!obj?._bw||obj._gone)return;b=obj._bw;if((w.spO||[]).some(o=>o._pw===b&&!o._gone))n*=.5}
    const D=this.brD||(this.brD=new Map()),q=D.get(b.u)||{n:0,P:new Map(),at:[]};D.set(b.u,q);q.n+=n;if(P)q.P.set(P._pi,(q.P.get(P._pi)||0)+n);else{const m=w.wayNear(b,k[0],k[2],b.w/2+4);if(m)q.at.push(m.i)}
    if(P){this.smoke(k[0],k[1],k[2],1.6,[0,1.5,0],.55);}
    q.t=this.time;if(q.n>=BRNEED-.01){D.delete(b.u);this.fuse.push({t:.28,f:()=>this.dropBridge(b,[...q.P.keys()],q.at)})}else(this.brSay=this.brSay||new Map()).set(b.u,q)},
  // how far it is, said once for charges that go off together
  bridgeWords(){if(!this.brSay?.size)return;for(const[u,q]of this.brSay)if(this.time-q.t>.35){this.brSay.delete(u);if(this.brD?.get(u)===q)this.say('The bridge still stands. '+(q.n<BRNEED-1?Math.ceil(BRNEED-q.n-.01)+' more C4 on its columns bring it down':'One more C4 on its columns brings it down'),3)}},
  // the columns P break, and the deck between the next ones that stand comes down
  dropBridge(b,P,at=[]){const w=this.w,q=w.way(b),n=q.L.length-1;if(!(w.M.ways||[]).includes(b))return;const old=w.cutB?.get(b.u)||[],S=w.piers(b).map(p=>p.i).filter(i=>!old.some(c=>i>c[0]&&i<c[1])),E=[Math.min(2,n>>2),...S.filter(i=>i>2&&i<n-2),n-Math.min(2,n>>2)],N=[];
    const add=(a,b)=>{if(b-a>=2)N.push([a,b])};const hit=new Set(P.filter(i=>S.includes(i)));if(hit.size){for(const i of hit){const st=E.filter(e=>!hit.has(e)),a=Math.max(...st.filter(e=>e<i),E[0]),z=Math.min(...st.filter(e=>e>i),E[E.length-1]);add(a,z)}}else{const m=at.length?at.reduce((a,b)=>a+b,0)/at.length:n/2;let k=0;while(k<E.length-2&&E[k+1]<m)k++;add(E[k],E[k+1])}
    // what is new, without what has fallen already
    let M=[...old,...N].sort((a,b)=>a[0]-b[0]),J=[];for(const c of M){const l=J[J.length-1];if(l&&c[0]<=l[1])l[1]=Math.max(l[1],c[1]);else J.push([...c])}const fresh=[];for(const c of J){let a=c[0];for(const o of old){if(o[1]<=c[0]||o[0]>=c[1])continue;if(o[0]>a)fresh.push([a,o[0]]);a=Math.max(a,o[1])}if(a<c[1])fresh.push([a,c[1]])}if(!fresh.length)return;
    // the pieces, before the deck is gone
    const road=(w.M.ways||[]).find(v=>v.id&&v.id===b.au),st=b.st==='steel',c=b.w/2,top=[Math.max(1,(road?road.w/2:c-.6)+(road?.k==='rail'?.2:0)),road?.k==='rail'||b.w<7.5&&st?0x77726a:0x4a4a4c],R=w.spanRows(b),F=w.brF||(w.brF=[]);w.brOb=w.brOb||[];
    const riders=[];for(const[a,z]of fresh){const stp=st?6:4,cuts=[];for(let i=a;i<z;i+=stp)cuts.push([i,Math.min(z,i+stp)]);if(cuts.length>1&&cuts[cuts.length-1][1]-cuts[cuts.length-1][0]<2){const l=cuts.pop();cuts[cuts.length-1][1]=l[1]}
      for(const[i,j]of cuts){const T=[];w.bridgeMesh(b,T,{a:i,b:j,top});const g=T[0],A=R[i].c,B=R[j].c,m=v3.mix(A,B,.5),hl=Math.hypot(B[0]-A[0],B[2]-A[2])/2,h=Math.atan2(B[0]-A[0],B[2]-A[2]),dx=Math.sin(h),dz=Math.cos(h),dh=Math.min(99,...(P.length?P:[(a+z)/2]).map(p=>Math.abs((i+j)/2-p)*WS));
        // where it comes to rest: on the ground, a little turned, one end higher where the ground is higher
        const sx=rnd(-.7,.7),sz=rnd(-.8,.8),X=m[0]+dx*sz-dz*sx,Z=m[2]+dz*sz+dx*sx,yaw=rnd(-.09,.09),g0=w.h(X-dx*hl,Z-dz*hl),g1=w.h(X+dx*hl,Z+dz*hl),gc=w.h(X,Z),sd=w.h(X+dz*c,Z-dx*c)-w.h(X-dz*c,Z+dx*c),p0=Math.atan2(B[1]-A[1],hl*2);let pit=clamp(Math.atan2(g1-g0,hl*2)+rnd(-.10,.10),-.5,.5),rol=clamp(Math.atan2(sd,c*2)*.8+rnd(-.09,.09),-.4,.4);const y1=Math.max(gc,(g0+g1)/2)+(st?.75:.95)+Math.abs(rnd(0,.25));
        const p={g,m,hl,c,h,yaw,pit:pit-p0,p0,rol,to:[X,y1,Z],t:-Math.min(.9,dh*.028+rnd(0,.12)),T:Math.sqrt(2*Math.max(.05,m[1]-y1)/9.8),at:[...m],M:w.I,b};F.push(p);riders.push(p)}}
    if(!w.cutB)w.cutB=new Map();w.cutB.set(b.u,J);
    // everybody on it, before the ground under them is gone
    const on=(x,y,z,r=.4)=>{const m=w.wayNear(b,x,z,c+r);return m&&fresh.some(f=>m.i>f[0]&&m.i<f[1])&&Math.abs(y-m.y)<2.2?m:null},piece=(x,z)=>riders.reduce((a,p)=>{const d=Math.hypot(p.m[0]-x,p.m[2]-z);return d<a[0]?[d,p]:a},[1e9,null])[1];
    for(const g of this.guards)if(!g.dead&&on(g.x,g.y,g.z)){const p=piece(g.x,g.z);this.fuse.push({t:Math.max(.01,p.T-p.t),f:()=>{if(!g.dead)g.hit(400)}})}
    for(const r of[...this.rovers,...this.rides]){if(r.fly&&r.y>w.h(r.x,r.z)+3&&!on(r.x,r.y,r.z))continue;if(!on(r.x,r.y,r.z,1))continue;const p=piece(r.x,r.z);if(r===this.p.ride){this.brDrop={r,t:p.T+.15};continue}this.kill(r.b);const q=w.ex[w.ex.length-1];if(q?._wk&&Math.hypot(q.x-r.x,q.z-r.z)<.5)(p.on=p.on||[]).push({q,M:q._m,y:q._y})}
    for(const o of w.M.obj)if(TYPES[o.t].drive&&!o._gone&&on(o.x,o._y,o.z,1)){const p=piece(o.x,o.z);this.kill(o);const q=w.ex[w.ex.length-1];if(q?._wk)(p.on=p.on||[]).push({q,M:q._m,y:q._y})}
    for(const x of this.bombs)if(x.o&&(x.o._bw===b||x.o._pw===b)){const m=w.wayNear(b,x.p[0],x.p[2],c+3);if(m&&w.cutIn(b,m.i)){x.o=null;x.p[1]=w.h(x.p[0],x.p[2])+.05;this.seat(x)}}
    w.cutMesh(b);w.cutGrid();w.cutWays();w.ver++;this.blockUnder(b,fresh);
    // columns break: dust and rubble all the way up
    for(const i of P){const p=w.wayPt(b,i),y0=w.h(p.x,p.z),y=q.Y[i];const pb=w.pierBox(b);for(const t of pb?pb.b.map(q=>(q[0]+q[2])/2/c):w.pierT(c)){const x=p.x-p.dz*t*c,z=p.z+p.dx*t*c;for(let k=0;k<9;k++)this.brDust(x+rnd(-.8,.8),lerp(y0,y,k/9),z+rnd(-.8,.8),rnd(1.4,2.6),2.4);this.brRubble(x,lerp(y0,y,.35),z,9,4)}}
    this.fx('boom',{at:[...R[Math.round((fresh[0][0]+fresh[0][1])/2)].c],rate:.42,v:3.4,max:1500});this.fx(st?'hitmetal':'hitwall',{at:R[fresh[0][0]].c,rate:.35,v:3});this.say('The bridge comes down',3);this.brFell=(this.brFell||0)+1;const d=Math.hypot(this.p.x-riders[0].m[0],this.p.z-riders[0].m[2]);if(d<140&&this.p.shk!==undefined)this.p.shk=Math.max(this.p.shk||0,1-d/170)},
  brDust(x,y,z,s,l){this.R.part(x,y,z,rnd(-1.6,1.6),rnd(-.3,1.6),rnd(-1.6,1.6),s,1.9,l+rnd(0,1.8),.56,.53,.48,.5)},
  brRubble(x,y,z,n,v){if(!this.deb)return;for(let i=0;i<n;i++){const a=rnd(6.283),s=rnd(.5,v);this.deb.push({p:[x+rnd(-.6,.6),y+rnd(-1,1),z+rnd(-.6,.6)],v:[Math.cos(a)*s,rnd(0,v),Math.sin(a)*s],a:rnd(6),b:rnd(6),wa:rnd(-6,6),wb:rnd(-6,6),s:rnd(.25,.75),k:0,t:rnd(14,26)})}},
  // nobody walks or drives there any more
  blockUnder(b,F){const w=this.w,n=w.nn;for(const G of[w.nav,w.nav2]){if(!G)continue;const m=G===w.nav?.3:1.4;for(const[a,z]of F)for(let i=a;i<=z;i+=.2){const p=w.wayPt(b,i);for(let t=-b.w/2-m;t<=b.w/2+m;t+=.4){const x=Math.floor((p.x-p.dz*t-w.nx)*2),y=Math.floor((p.z+p.dx*t-w.nz)*2);if(x>=0&&y>=0&&x<n&&y<n)G[y*n+x]=1}}}},
  stepBridges(dt){const w=this.w,p=this.p;this.bridgeWords();
    // your own vehicle falls by itself and breaks at the bottom
    if(this.brDrop){const q=this.brDrop;if((q.t-=dt)<0){this.brDrop=null;if(p.ride===q.r)this.kill(q.r.b)}}
    for(const q of w.brF||[]){if(q.t>=q.T){continue}const t0=q.t;q.t=Math.min(q.T,q.t+dt);if(q.t<=0)continue;const u=q.t/q.T,k=u*u,y=lerp(q.m[1],q.to[1],k),r=k*(1.35-.35*u),x=lerp(q.m[0],q.to[0],k),z=lerp(q.m[2],q.to[2],k);q.at=[x,y,z];
      // turned round its own middle: first the heading out, then the new angles
      q.M=M4.mul(M4.mul(M4.pose(x,y,z,q.h+q.yaw*r,q.pit*r,q.rol*r,1),M4.pose(0,0,0,-q.h,0,0,1)),M4.pose(-q.m[0],-q.m[1],-q.m[2],0,0,0,1));
      for(const o of q.on||[])if(!o.q._gone){const d=y-q.m[1];o.q._y=o.y+d;const M=Float32Array.from(o.M);M[13]+=d;w.leaned(o.q,M)}
      if(t0<=0||Math.random()<dt*16)this.brDust(x+rnd(-q.hl,q.hl),y+1,z+rnd(-q.hl,q.hl),rnd(1.4,2.6),1.6);
      // somebody below
      if(!p.dead&&!p.ride&&Math.hypot(p.x-x,p.z-z)<q.hl+1&&p.y<y+.3&&y-p.y<2.1&&w.wayNear(q.b,p.x,p.z,q.c+.3)){this.hurt(400);if(p.dead)this.why='The bridge fell on you'}for(const g of this.guards)if(!g.dead&&Math.hypot(g.x-x,g.z-z)<q.hl+1&&g.y<y+.3&&y-g.y<2.1)g.hit(400);for(const v of[...this.rovers,...this.rides])if(!v.fall&&Math.hypot(v.x-x,v.z-z)<q.hl+2&&v.y<y&&y-v.y<3)this.kill(v.b);
      if(q.t>=q.T)this.landPiece(q)}},
  landPiece(q){const w=this.w,[x,y,z]=q.to,wet=w.M.W?.size?w.water(x,z):-1e9,id='span_f'+Math.round(q.c*20)+'_'+Math.round(q.hl*10);
    if(!TYPES[id])hidden(id,{name:'Bridge',cat:2,fn(k){k.b(-.02,-.3,-.02,.02,-.2,.02,DCON,{f:0,bv:0});k.col(-q.c-.35,-1.1,-q.hl,q.c+.35,.03,q.hl)}});need(id);const o={t:id,_w:1,x,z,r:q.h+q.yaw,y:0,s:1,_y:y};o._c=Math.cos(o.r);o._s=Math.sin(o.r);w.leaned(o,M4.pose(x,y,z,o.r,q.p0+q.pit,q.rol,1));w.brOb.push(o);w.file(o,TYPES[id]);
    if(wet>y+.5){for(let i=0;i<26;i++)this.R.part(x+rnd(-q.hl,q.hl),wet+.2,z+rnd(-q.hl,q.hl),rnd(-2.5,2.5),rnd(4,11),rnd(-2.5,2.5),rnd(.6,1.5),1.4,rnd(.9,1.8),.86,.9,.92,.5,1,9)}else for(let i=0;i<16;i++)this.brDust(x+rnd(-q.hl,q.hl),y+rnd(0,1),z+rnd(-q.hl,q.hl),rnd(2,3.8),3);
    this.brRubble(x,y+1,z,5,5);const d=Math.hypot(this.p.x-x,this.p.y-y,this.p.z-z);this.fx('boom',{at:[x,y,z],rate:rnd(.3,.42),v:2.6,max:1200});if(d<90&&this.p.shk!==undefined)this.p.shk=Math.max(this.p.shk||0,.7*(1-d/90))},
  // trains and the gap: one that cannot brake any more goes down
  gapTrains(){for(const t of this.w.trains||[]){const G=t.path.gap;if(!G||t.dead)continue;const n=t.dir>0?t.s:t.s-t.len;for(const[a,b]of G)if(n>a+1.5&&n<b||t.cars.some(c=>!c._gone&&t.s-c.o>a&&t.s-c.o<b)){this.plunge(t);break}}},
  plunge(t){const v=Math.max(t.v,.4);t.dead=true;t.drv=null;t.flag=null;for(const o of t.cars)Object.assign(o,{m:t.s-o.o,cv:v,cd:t.dir,br:v>1?2.4:.5,dl:null});this.fx('hitmetal',{at:[t.cars[0].x,t.cars[0]._y,t.cars[0].z],v:2.6,rate:.4});if(Math.hypot(t.cars[0].x-this.p.x,t.cars[0].z-this.p.z)<400)this.say('The train goes down with the bridge',3)}
});
{const P=Play.prototype,{step,blast,arm,stepTrains,detonate,startTrains}=P,T=Train.prototype,{step:ts,wreckStep}=T,D=World.prototype.drawWays,FL=World.prototype.fill,A=App.prototype,{startPlay,stopPlay}=A;
  P.blast=function(k,obj,d,c4){this.hitBridge(k,obj,c4);return blast.call(this,k,obj,d,c4)};
  P.step=function(dt){const r=step.call(this,dt);if(this.state==='run')this.stepBridges(dt);return r};
  P.stepTrains=function(dt){this.gapTrains();return stepTrains.call(this,dt)};
  P.arm=function(k,n,o){const r=arm.call(this,k,n,o),b=o&&(o._pw||o._bw);if(b&&!o._gone){const pier=o._pw?o:null,on=this.bombs.filter(q=>q.o&&(q.o._pw===b||!(this.w.spO||[]).some(s=>s._pw===b)&&q.o._bw===b)).length+Math.floor(this.brD?.get(b.u)?.n||0);if(pier||on)this.say(on>=BRNEED?'Enough C4 to bring the bridge down. 20 seconds, get clear':'C4 on the bridge: '+on+' of '+BRNEED+'. 20 seconds',3);else this.say('C4 set. On the columns it does more to a bridge',3)}return r};
  // a nuclear explosion takes the bridges near it
  P.detonate=function(k,pw=1){const r=detonate.call(this,k,pw),w=this.w;for(const b of w.spans())if(b.k==='bridge'){const q=w.piers(b),L=w.way(b).L,d=Math.min(...L.map(p=>Math.hypot(p[0]-k[0],p[1]-k[2])));if(d<NKALL*pw)this.fuse.push({t:.3+d/NKWAVE,f:()=>this.dropBridge(b,q.map(p=>p.i).filter(i=>Math.hypot(L[i][0]-k[0],L[i][1]-k[2])<NKALL*pw*1.3),[L.length/2])})}return r};
  // it stops in time where it can, and goes back
  T.step=function(dt){const G=this.path.gap;if(!G||this.dead||this.drv||this.hold||this.still)return ts.call(this,dt);const n=this.dir>0?this.s:this.s-this.len;let go=1e9;for(const[a,b]of G){const d=(this.dir>0?a-n:n-b)-9;if(d>-9&&d<go)go=d}if(this.wait<=0&&go<this.v*this.v/2+3&&go>this.v*this.v/3.2-2){/* full brake */this.v=Math.max(0,this.v-Math.max(1,this.v*this.v/2/Math.max(.6,go))*dt);if(go<.6||this.v<.05){this.v=0;this.wait=rnd(12,20);this.dir=-this.dir}this.s+=this.dir*this.v*dt;this.put();return}return ts.call(this,dt)};
  // cars over the gap fall, the others roll on until they stand
  T.wreckStep=function(dt,w,G){wreckStep.call(this,dt,w,G);const g=this.path.gap;if(!g)return;for(const c of this.cars){if(c._gone||c.m===undefined)continue;if(!c.fv&&!g.some(q=>c.m>q[0]-1&&c.m<q[1]+1))continue;if(!c.fv){c.fv=.01;c.fy=0;c.fp=0}c.fv+=9.8*dt;c.fy+=c.fv*dt;c.fp=Math.min(.5,c.fp+dt*.35);const y=w.h(c.x,c.z)+.3,Y=c._y-c.fy;this.v=Math.max(this.v,.2);if(Y<=y){c._y=y;if(G){G.carKill(c);G.fx('boom',{at:[c.x,c._y,c.z],rate:.5,v:2.4,max:1200})}else c._gone=true;continue}const M=M4.pose(c.x,Y,c.z,c.r,c.fp*(c.cd*(c.bk?-1:1)),0,1),q=c._y;w.leaned(c,M);c._fy=Y}};
  {const S=World.prototype.setTrains;World.prototype.setTrains=function(){const old=this.trLive?this.trains||[]:null;S.call(this);/* the trains of a running game are kept, with their speed, driver and damage; only their line is the new one */if(old){const N=this.trains,out=[];for(const t of old){const i=N.findIndex(n=>n&&!!n.path.back===!!t.path.back&&n.path.ws.some(v=>t.path.ws.includes(v)));if(i>=0){t.path=N[i].path;N[i]=null}out.push(t)}this.trains=out}if(this.cutB?.size)this.cutWays()}}
  P.startTrains=function(){this.w.trLive=false;const r=startTrains.call(this);this.w.trLive=true;return r};
  World.prototype.drawWays=function(o){D.call(this,o);if(this.brF?.length)this.drawFallen(o)};
  World.prototype.fill=function(n){const f=FL.call(this,n);return(put,p,r,...a)=>{f(put,p,r,...a);for(const q of this.brF||[])if(Math.hypot(q.at[0]-p[0],q.at[2]-p[2])<r+q.g.r)put(q.g,q.M)}};
  A.startPlay=function(...a){this.w.trLive=false;this.w.mendBridges();return startPlay.apply(this,a)};
  A.stopPlay=function(...a){const w=this.w;w.trLive=false;const r=stopPlay.apply(this,a);w.mendBridges();return r}}
