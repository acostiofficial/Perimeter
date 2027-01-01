"use strict";
// NUCLEAR MISSILE: launched from the missile truck at a spot you pick on the map, or at the spot you look at.
// The missile climbs, turns over and comes down; then the flash, the pressure wave and the mushroom cloud

// everything is destroyed within NKALL metres, soldiers outdoors die within NKMAN, and you must be NKFREE metres further away.
// The heavy missile reaches twice as far (pow:2 in human-player/driving.js), which is four times the ground
const NKALL=72,NKMAN=125,NKFREE=45,NKWAVE=105,NKLIFE=78;
hidden('nk_missile',{name:'Missile',cat:2,fn(k){const m=k.m,W=0x767d6c,D=0x2a2e2b;m.tube([[0,0,-3.2],[0,0,1.9]],.36,20,W,{mt:GEL,cap:.02});m.tube([[0,0,1.85],[0,0,2.5],[0,0,3.05],[0,0,3.4],[0,0,3.55]],[.36,.3,.2,.09,.01],20,0x3f443c,{mt:GEL,cap:0});for(const z of[-1.2,.8,1.85])m.tube([[0,0,z-.05],[0,0,z+.05]],.37,20,D,{mt:GEL,cap:0});m.tube([[0,0,-3.45],[0,0,-3.15]],[.3,.24],16,D,{mt:4,cap:.02});for(let i=0;i<4;i++){const a=i*1.5708+.785,c=Math.cos(a),s=Math.sin(a),P=(r,z,o)=>[c*r-s*o,s*r+c*o,z];for(const o of[-.015,.015]){m.mt=GEL;m.quad(P(.34,-3.1,o),P(.74,-3.2,o),P(.74,-2.8,o),P(.34,-2.2,o),D,[c*.5+s*o*20,s*.5-c*o*20,-2.8])}}k.col(-.4,-.4,-3.4,.4,.4,3.5,0)}});

hidden('nk_heavy',{name:'Missile',cat:2,fn(k){const m=k.m,W=0x6d7462,D=0x2a2e2b,G={mt:GEL,cap:0};m.tube([[0,0,-7.4],[0,0,-1.2]],.82,28,W,{mt:GEL,cap:.02});m.tube([[0,0,-1.2],[0,0,-.9],[0,0,3.2]],[.82,.7,.7],28,W,G);m.tube([[0,0,3.2],[0,0,3.45],[0,0,5.2]],[.7,.62,.62],28,W,G);m.tube([[0,0,5.2],[0,0,6.2],[0,0,7.1],[0,0,7.7],[0,0,7.95]],[.62,.55,.36,.16,.01],28,0x3f443c,G);for(const[z,r]of[[-7.2,.84],[-4.2,.835],[-1.25,.84],[1.2,.715],[3.15,.72],[5.15,.635]])m.tube([[0,0,z-.07],[0,0,z+.07]],r,28,D,G);m.tube([[0,0,-7.9],[0,0,-7.35]],[.6,.42],22,D,{mt:4,cap:.02});m.box(.7,-.07,-6.9,.88,.07,-1.5,D,{mt:GEL,bv:0});k.col(-.8,-.8,-7.8,.8,.8,7.9,0)}});

// ---- the truck: raising the tubes, aiming, firing
Object.assign(Ride.prototype,{
  silo(dt,I){const G=this.G,p=G.p,rig=NKRIG[this.T.rig],Tb='T'+rig.w.slice(1);this.nk??=this.D.nuke;this.el??=this.b.t===rig.id?0:1;this.elw??=this.el;const on=this.on&&!p.dead&&G.state==='run',go=on&&Math.abs(I.my||0)>.05;
    // it does not drive with the tubes up: they come down first
    if(go&&this.elw){this.elw=0;if(this.shot){this.shot=null;G.say('Launch cancelled. '+Tb+' coming down',2)}else G.say(Tb+' coming down',1.8)}
    if(this.el!==this.elw){this.el=clamp(this.el+Math.sign(this.elw-this.el)*dt/rig.up,0,1);if((this.hy=(this.hy||0)-dt)<0){this.hy=.55;G.fx('hitmetal',{at:[this.x,this.y+2,this.z],v:.2,rate:.4});G.noiseAt([this.x,this.y+2,this.z],.5,240,90,.16,6)}if(this.el===this.elw)G.fx('hitmetal',{at:[this.x,this.y+2,this.z],v:.8,rate:.5})}
    const t=this.el>.5?rig.id+'up':rig.id;if(this.b.t!==t){this.b.t=t;G.w.ver++}
    // on a phone you turn towards the target, and looking up or down sets how far it is
    if(on&&!G.desk&&!this.shot&&!G.icbm&&this.nk>0){const d=this.safe()+4+clamp((p.pitch+.6)/.7,0,1)*440,E=LIM-3,s=Math.sin(p.h),c=Math.cos(p.h),f=Math.min(d,s>0?(E-this.x)/s:s<0?(-E-this.x)/s:1e9,c>0?(E-this.z)/c:c<0?(-E-this.z)/c:1e9);this.tg={x:this.x+s*f,z:this.z+c*f}}
    this.mark=on&&this.tg?[this.tg.x,G.w.h(this.tg.x,this.tg.z)+1.5,this.tg.z]:null;if(!on){this.fr=I.fire;return}
    const press=I.fire&&!this.fr,alt=I.fire2&&!this.fr2;this.fr=I.fire;this.fr2=I.fire2;
    if(alt&&!this.shot){if(Math.abs(this.v)>.4)G.say('Stop first',1.4);else{this.elw=this.elw?0:1;G.say(this.elw?'Raising the '+rig.w:Tb+' coming down',1.8)}}
    if(press)this.order();
    const S=this.shot;if(S&&this.el===1){const a=Math.ceil(S.t);S.t-=dt;const b=Math.ceil(S.t);if(S.t<=0){this.shot=null;this.fire_(S)}else if(b!==a||!S.go){S.go=1;G.fx('beep',{v:1.1,rate:b===1?1.3:1});if(!G.sx)G.snd.tone(880,880,.14,.16);G.say('Launch in '+b,1.1)}}},
  // how far away the target must be
  safe(){return Math.round(NKMAN*this.D.pow+NKFREE)},
  // you gave the order: check everything, then raise the tubes and count down
  order(){const G=this.G,w=G.w,no=(s,t=2.2)=>{G.fx('dry');G.say(s,t)};if(this.shot)return;if(this.nk<=0)return no('No missiles left');if(G.icbm)return no('Wait until the first missile lands');if(Math.abs(this.v)>.4)return no('Stop first');
    let T=this.tg;if(!T){const E=G.rcam(),q=w.ray(...E.e,...E.f,900,4,{skip:this.b,step:4});if(q.t>=899)return no('Pick a target: press M and click on the map',3);T={x:E.e[0]+E.f[0]*q.t,z:E.e[2]+E.f[2]*q.t}}
    const d=Math.hypot(T.x-this.x,T.z-this.z);if(d<this.safe())return no('Too close: '+Math.round(d)+' m. It must be at least '+this.safe()+' m away',3);
    this.shot={x:clamp(T.x,-LIM+2,LIM-2),z:clamp(T.z,-LIM+2,LIM-2),t:3};if(this.el<1){this.elw=1;G.say('Raising the '+NKRIG[this.T.rig].w,2)}},
  fire_(S){const G=this.G,w=G.w,g=NKRIG[this.T.rig],pw=this.D.pow,i=--this.nk,[x,y]=g.T[i%g.T.length],M=M4.mul(this.b._m,nkPose('mlt',1,g)),a=mpt(M,[x,y,g.z]),b=[S.x,w.h(S.x,S.z),S.z],d=Math.hypot(b[0]-a[0],b[2]-a[2]),H=170+d*.22;
    G.icbm={a,b,H,g,pw,t:0,T:7.5+d/75,n:0,u:0,p:[...a],d:[0,1,0],todo:[...new Set(w.M.obj.filter(o=>!o._gone&&Math.hypot(o.x-b[0],o.z-b[2])<NKALL*pw&&ruinOf(o)).map(o=>wreckId(o.t)))].concat(g.m)};need(g.m);
    G.fx('boom',{at:a,rate:1.25,v:1.1});G.sx?.has('shot_salvo')?G.fx('shot_salvo',{at:a,rate:.6,v:1.5,max:2000}):G.fx('shot_sniper',{at:a,rate:.4,v:1.2});G.noiseAt(a,1.6,900,60,.9,24);const m=mpt(M,[x,y,g.mouth]);for(let j=0;j<26*g.s;j++)G.smoke(m[0]+rnd(-.4,.4)*g.s,m[1]+rnd(0,1.5)*g.s,m[2]+rnd(-.4,.4)*g.s,rnd(.8,1.7)*Math.sqrt(g.s),[rnd(-3,3),rnd(2,13),rnd(-3,3)],.75);if(G.p.shk!==undefined)G.p.shk=.55;this.tg=null;G.say('Missile away',3);for(const g of G.guards)if(!g.dead&&Math.hypot(g.x-this.x,g.z-this.z)<130)g.alert(this.x,this.z,true)}
});
{const S=Ride.prototype.step;Ride.prototype.step=function(dt){if(!this.D.nuke)return S.call(this,dt);const I=this.G.in,my=I.my,mx=I.mx;this.silo(dt,I);if(this.on&&(this.el>.01||this.elw)){I.my=0;I.mx=0}S.call(this,dt);if(this.on){I.my=my;I.mx=mx}}}

// what is left standing as a burnt-out ruin; everything else is simply gone
function ruinOf(o){const T=TYPES[o.t];return!T.rug&&!T.drive&&!T.tree&&!T.nat&&T.cat!==4&&!T.line&&need(o.t).rad*(o.s||1)>2.3}
Object.assign(Play.prototype,{
  // ---- the missile in the air
  missile(dt){const I=this.icbm,R=this.R;I.t+=dt;if((I.nd=(I.nd||0)-dt)<0&&I.todo.length){I.nd=.17;need(I.todo.pop())}
    // thrown out of the tube, a moment without fire, then it burns
    const cold=I.g.c,U=I.g.rise,k=I.g.s,L=v3.add(I.a,[0,U,0]);let q;if(I.t<cold){const u=I.t/cold;q=[I.a[0],I.a[1]+U*(1-(1-u)*(1-u)),I.a[2]]}else{const s=clamp((I.t-cold)/(I.T-cold),0,1),u=.12*s+.88*Math.pow(s,1.75),v=1-u,P=[L,v3.add(L,[0,I.H*1.25,0]),[I.b[0],I.b[1]+I.H*1.45,I.b[2]],I.b];q=[0,1,2].map(i=>v*v*v*P[0][i]+3*v*v*u*P[1][i]+3*v*u*u*P[2][i]+u*u*u*P[3][i]);if(s>=1){this.detonate(I.b,I.pw);return}
      if(!I.lit){I.lit=1;this.fx('boom',{at:q,rate:.8,v:1.2});this.noiseAt(q,2.6,1300,80,.9,26);if(this.p.shk!==undefined)this.p.shk=.4}}
    const d=v3.sub(q,I.p),l=Math.hypot(...d);if(l>1e-4)I.d=v3.norm(v3.mix(I.d,v3.mul(d,1/l),Math.min(1,dt*9)));
    if(I.lit&&s0(I)<.62){I.n+=l;const st=clamp(l*2,1.6,5)*(k>1?1.5:1);while(I.n>st){I.n-=st;const e=v3.add(q,I.d,-4*k-I.n);R.puff({x:e[0]+rnd(-.4,.4),y:e[1],z:e[2]+rnd(-.4,.4),vx:-I.d[0]*6+rnd(-1,1),vy:-I.d[1]*6+rnd(-1,1),vz:-I.d[2]*6+rnd(-1,1),size:rnd(1.6,2.4)*k,grow:rnd(2,3.2)*k,gd:.5,life:rnd(3.4,5.6),r:.8,g:.79,b:.77,a:.55,add:4+rnd(.98),drag:1.2,up:.1,wx:.5})}}
    I.p=q;if(I.T-I.t<2.4&&!I.fall){I.fall=1;for(let i=0;i<3;i++)this.fx('whiz',{at:I.b,delay:i*.55,rate:.34+.05*i,v:3,max:900})}},
  detonate(k,pw=1){const w=this.w,ALL=NKALL*pw,MAN=NKMAN*pw,WV=NKWAVE*Math.sqrt(pw),p=this.p;this.icbm=null;const y=w.h(k[0],k[2]);k=[k[0],y,k[2]];const N=this.nuke={k,t:0,d:Math.hypot(p.x-k[0],p.y-y,p.z-k[2]),q:[],i:0,wx:rnd(-.6,.6),wz:rnd(-.6,.6),sd:rnd(99),all:ALL,man:MAN,s:pw,v:WV,life:NKLIFE*(pw>1?1.25:1)};w.nk=N;this.wrecks=this.wrecks||0;
    const far=o=>Math.hypot(o.x-k[0],o.z-k[2]),Q=N.q,put=(d,f)=>Q.push([.06+d/WV,f]);
    for(const o of w.M.obj){if(o._gone)continue;const d=far(o);if(d<ALL||TYPES[o.t].tree&&d<ALL*1.5&&Math.random()<1-(d-ALL)/(ALL*.5))put(d,()=>this.wipe(o))}
    for(const o of w.everyTree()){if(o._gone)continue;const d=far(o);if(d<ALL||d<ALL*1.5&&Math.random()<1-(d-ALL)/(ALL*.5))put(d,()=>w.fell(o))}
    for(const r of[...this.rovers,...this.rides]){const d=far(r.b);if(d<ALL||r.fly&&d<MAN)put(d,()=>this.quietly(()=>this.kill(r.b)));else if(d<MAN&&r.hurt)put(d,()=>r.hurt((MAN-d)*2.4))}
    for(const g of this.guards){const d=far(g);if(d<MAN)put(d,()=>{if(g.dead||d<ALL||w.ceil(g.x,g.z,g.y+1)>g.y+7)this.vanish(g)})}
    const cr=[...w.M.obj].filter(o=>{const d=far(o);return TYPES[o.t].panes&&d>=ALL&&d<190*pw}).slice(0,60);for(const o of cr)put(far(o),()=>{if(!o._gone)for(let i=0;i<4;i++)this.crackAny(o,1)});
    put(N.d,()=>this.waveHits(N));const on=this.stood(k,MAN+20);put(ALL*1.02,()=>this.settleDown(on,N));put(ALL*1.55,()=>this.settleDown(on,N));Q.sort((a,b)=>a[0]-b[0]);
    this.drops=this.drops.filter(d=>Math.hypot(d.x-k[0],d.z-k[2])>ALL*.8);if(this.nukeSound?.(k,N.d/343,pw));else if(this.sx?.has('boom')){const at=[k[0],y+20,k[2]],e=N.d/343;for(const[r,v,t]of[[.62,4,0],[.34,5,.05],[.22,5,.35],[.17,4,1.3],[.26,2.4,2.6],...(pw>1?[[.13,5,.7],[.15,4,3.4]]:[])])this.fx('boom',{at,rate:r,v,delay:e+t,max:2000})}else this.fuse.push({t:N.d/343,f:()=>{this.snd.noise(5,420,28,1.2);this.snd.noise(2,1500,60,.8)}});
    // the ground burns black, and fires go on burning
    const B=this.R.burnt||(this.R.burnt=new Float32Array(16));N.b=(this.nkN=(this.nkN??-1)+1)%4*4;B.set([k[0],k[2],1,1],N.b);
    for(let i=0;i<(pw>1?11:7);i++){const a=rnd(6.283),r=rnd(12,ALL*.9),x=clamp(k[0]+Math.cos(a)*r,-LIM+2,LIM-2),z=clamp(k[2]+Math.sin(a)*r,-LIM+2,LIM-2);this.fuse.push({t:2+r/WV,f:()=>this.burn(x,w.h(x,z)+.2,z,i<3?48:26)})}
    this.fuse.push({t:3.2,f:()=>{if(this.peace||this.state!=='run')return;const L=this.alarms.filter(a=>a.on);if(L.length&&this.alarm<=0){this.quiet=0;this.alarmed=true;this.alarm=90;this.raised++;this.sir=0;this.say('Alarm raised: nuclear explosion',3)}}})},
  // do something without its own explosions, messages and sounds: the big one covers them all
  quietly(f){const K=['explode','burn','say','chain','fx'],n=()=>{};for(const i of K)this[i]=n;try{f()}finally{for(const i of K)delete this[i]}},
  // one object that is hit by the wave
  wipe(o,small){if(o._gone||SOLIDF.has(o.t))return;const w=this.w,T=TYPES[o.t];if(T.rug||o.t==='start'||o.t==='exit'||o.t==='guard'||o.t==='weapon'||o.t==='boulder'||o.t==='rock'||o.t==='helipad')return;
    if(o.t==='objective'){const j=this.objs.find(j=>j.o===o);if(j&&o.kind==='destroy'){if(!j.done)this.ruin(j)}return}if(T.cat===4&&o.t!=='alarm'&&o.t!=='camera')return;
    if(T.drive){this.quietly(()=>this.kill(o));return}
    this.cams=this.cams.filter(c=>c.o!==o);for(const a of this.alarms)if(a.o===o&&a.on){a.on=false;if(!this.alarms.some(x=>x.on))this.alarm=0}
    const big=!small&&ruinOf(o);o._gone=true;o._lit=false;w.ver++;for(const L of w.lifts||[])if(L.o===o)for(const q of L.P)q._gone=true;for(const l of w.doors||[])if(l.o===o)l._gone=true;this.devs=this.devs.filter(d=>d.o!==o);
    if(big)this.husk(o);if(o._gone&&T.lights)o._lit=false},
  // what stands on something: cameras, desks and crates on a roof, papers on a table, men on a tower
  stood(k,r){const w=this.w,L=[];for(const o of w.M.obj){if(o._gone||TYPES[o.t].tree||o.t==='guard'||(o.y||0)+(o._up||0)<.2||Math.hypot(o.x-k[0],o.z-k[2])>r)continue;if(this.held_(o)<.45)L.push(o)}return L},
  // metres between a thing and whatever is under it
  // the highest floor below max that still carries something: ruins only do so close to the ground
  firm(x,z,max,r=.12){const w=this.w,L=w.ex.filter(o=>o._wk&&!o._gone),h=w.h(x,z);for(const o of L)o._gone=true;const f=w.floor(x,z,max,r);for(const o of L)o._gone=false;return f>h+.4?f:w.floor(x,z,Math.min(max,h+.4),r)},
  held_(o){o._gone=true;const f=this.firm(o.x,o.z,o._y+.3,.35);o._gone=false;return o._y-f},
  // when that has been destroyed nothing may hang in the air: small things fall down, the rest is gone too
  settleDown(L,N){const w=this.w,k=N.k,low=o=>o._y-w.h(o.x,o.z)>1.2&&Math.hypot(o.x-k[0],o.z-k[2])<N.all,keep=new Set(['objective','medkit','ammo','vest','start','exit','weapon']);for(let n=0,go=true;go&&n<4;n++){go=false;for(const o of L){if(o._gone||this.held_(o)<.5&&!(keep.has(o.t)&&low(o)))continue;go=true;if(keep.has(o.t)){o._gone=true;const f=w.floor(o.x,o.z,w.h(o.x,o.z)+.6);o._gone=false;o._up=f-w.h(o.x,o.z)-(o.y||0);o._y=w.oy(o);o._m=undefined}else this.wipe(o,1);w.ver++}}
    for(const g of this.guards)if(low({x:g.x,z:g.z,_y:g.y})||g.y-this.firm(g.x,g.z,g.y+.4)>.6)this.vanish(g);else if(g.dead&&Math.hypot(g.x-k[0],g.z-k[2])<N.man)this.vanish(g);for(const d of this.drops)this.toGround(d,N);this.bombs=this.bombs.filter(b=>!(b.o&&b.o._gone))},
  // a soldier the blast reaches is gone, only his weapon stays, on the ground
  vanish(g){if(!this.guards.includes(g))return;if(!g.dead){const n=this.drops.length;g.hit(999);const N=this.nuke;for(const d of this.drops.slice(n)){d.y=Math.min(d.y,g.y+.6);if(N)this.toGround(d,N)}}this.guards=this.guards.filter(q=>q!==g);for(let i=0;i<4;i++)this.R.puff({x:g.x+rnd(-.3,.3),y:g.y+rnd(.3,1.5),z:g.z+rnd(-.3,.3),vx:rnd(-2,2),vy:rnd(.5,2),vz:rnd(-2,2),size:rnd(.5,.9),grow:rnd(.8,1.6),gd:1,life:rnd(.8,1.6),r:.2,g:.18,b:.16,a:.5,add:4+rnd(.98),drag:1.6,up:.4})},
  // where a weapon comes to lie: a burnt-out ruin does not carry it, so there it falls all the way down
  toGround(d,N){const in_=Math.hypot(d.x-N.k[0],d.z-N.k[2])<N.all;d.fy=Math.min(d.fy,this.firm(d.x,d.z,in_?this.w.h(d.x,d.z)+.4:d.y+.2)+.03)},
  waveHits(N){const p=this.p,d=N.d;if(p.shk!==undefined)p.shk=Math.max(p.shk,clamp(1.5-d/500,.35,1.2));this.snd.noise(1.4,700,60,.8);if(d<230*N.s)for(let i=0;i<(this.desk?26:10);i++)this.R.puff({x:p.x+rnd(-14,14),y:p.y+rnd(0,3),z:p.z+rnd(-14,14),vx:(p.x-N.k[0])/d*rnd(9,20),vy:rnd(.3,2),vz:(p.z-N.k[2])/d*rnd(9,20),size:rnd(1,2),grow:rnd(2,4),gd:.8,life:rnd(1.2,2.6),r:.55,g:.5,b:.42,a:.35,add:4+rnd(.98),drag:1.1,up:.3});
    if(p.dead)return;const in_=this.w.ceil(p.x,p.z,p.y+1)<p.y+7;if(d<N.all)this.hurt(9999);else if(d<N.man+10)this.hurt((N.man+10-d)*2.6*(in_?.35:1))},
  // ---- after it: the wave runs outwards, a few things each step so that nothing stalls
  aftermath(dt){const N=this.nuke;N.t+=dt;this.R.burnt[N.b+2]=Math.min(N.all*1.04,1+N.t*N.v);let big=0;while(N.i<N.q.length&&N.q[N.i][0]<=N.t&&big++<14*N.s*N.s)N.q[N.i++][1]();const f=3.4*Math.exp(-N.t*(N.s>1?1.15:1.7));if(f>.02)this.lit=Math.max(this.lit||0,f);const sh=9*N.s;if(N.t<sh&&this.p.shk!==undefined&&N.t>N.d/N.v)this.p.shk=Math.max(this.p.shk,(.12+.05*N.s)*(1-N.t/sh));if(N.t>N.life&&N.i>=N.q.length){this.nuke=null;if(this.w.nk===N)this.w.nk=null}},
  // ---- the cloud. Every puff follows its own path in time, so it needs no memory and stops with the game
  mushroom(L){const N=this.nuke,n0=L.length,S=N.s,t=N.t*NKLIFE/N.life,[X,Y,Z]=N.k,q=this.desk&&this.R.qi?1:.6,E=(a,b)=>1-Math.exp(-a/b),out=1-sstep(NKLIFE-26,NKLIFE,t),dr=Math.max(0,t-6)*.55,add=(x,y,z,s,r,g,b,a,k,age)=>{if(a>.01)L.push({x:x+N.wx*dr*clamp((y-Y)/90,0,2),y,z:z+N.wz*dr*clamp((y-Y)/90,0,2),size:s,r,g,b,a,add:k,t:.5,life:1,...(age===undefined?{}:{age})})},
      // fire that cools and turns into smoke: both are there for a while, the smoke grows thicker as the fire goes out
      burn_=(x,y,z,s,sd,heat,a,g,ga,k)=>{const m=1-sstep(.14,.50,heat);if(m>0)add(x,y,z,s,g[0],g[1],g[2],ga*m,k);if(heat>.10)add(x,y,z,s*.98,sd,0,0,a*sstep(.10,.24,heat),2,clamp(1.02-heat*1.15,0,.70))},H=i=>hash(i*1.37+N.sd,i*3.1+2.7);
    if(t<.9)add(X,Y+18,Z,190*(1-t*.6),1,.95,.85,1-t/.9,1);
    // height of the cap, and how thick its ring is
    const h=11+158*E(t,8.5)+dr*.6,R=17+42*E(t,9)+t*.22,r=16+16*E(t,8),hot=Math.exp(-t/6),lum=.30+.34*sstep(5,17,t),n=Math.round(88*q);
    for(let i=0;i<n;i++){const a=(i+H(i)*.8)/n*6.2832+t*.012,b=H(i+90)*6.2832-t*(1.25*Math.exp(-t/14)+.09),k=.55+.45*H(i+33),c=Math.cos(b),s=Math.sin(b),rr=R+c*r*k,y=Y+h+s*r*k*.82,sz=(29+19*H(i+7))*(.55+.45*E(t,3))*(1+.32*E(t,12)),heat=hot*(1.05-.35*s)-.06*H(i);{const g=lum*(.86+.22*s+.12*H(i+5));burn_(X+Math.cos(a)*rr,y,Z+Math.sin(a)*rr,sz,H(i+50),heat,Math.min(1,.4+t*4),[g*1.03,g*.97,g*.9],.93*out,4+H(i+11)*.97)}}
    // dome that closes the ring on top
    for(let i=0;i<14*q;i++){const a=H(i+200)*6.283,rr=R*.72*Math.sqrt(H(i+210)),y=Y+h+r*(.35+.4*(1-rr/R)),heat=hot*.95;{const g=lum*1.05;burn_(X+Math.cos(a)*rr,y,Z+Math.sin(a)*rr,48,H(i),heat,Math.min(1,t*3),[g*1.03,g*.98,g*.92],.9*out,4+H(i+3)*.97)}}
    // the stem, always streaming upwards
    if(t>.5){const m=Math.round(44*q);for(let i=0;i<m;i++){const u=(H(i+300)+t*(.16*Math.exp(-t/18)+.012))%1,a=H(i+320)*6.283+u*2.2,w0=8+24*Math.pow(1-u,3.2)+7*u*u,rr=w0*(.35+.65*H(i+340)),y=Y+2+u*h,hs=hot*(.35+.75*u),sz=20+13*H(i+360)+11*(1-u);{const g=lum*(.62+.3*u),e=Math.min(1,u*9+.1)*Math.min(1,(1-u)*7);burn_(X+Math.cos(a)*rr,y,Z+Math.sin(a)*rr,sz,H(i),hs,.9*e,[g*1.06,g*.96,g*.84],.88*out*e,4+H(i+380)*.97)}}}
    // dust thrown along the ground, and the pale ring of the pressure wave
    {const m=Math.round(38*q),W=clamp(t*NKWAVE,0,78*E(t,1.1)+t*.5);for(let i=0;i<m;i++){const a=(i+H(i+400))/m*6.283,rr=W*(.72+.34*H(i+420)),x=X+Math.cos(a)*rr,z=Z+Math.sin(a)*rr,D=this.dust||[.5,.44,.34];add(x,Y+(this.w.outer(X+(x-X)*S,Z+(z-Z)*S)-Y)/S+3+5*H(i+440)*E(t,4),z,11+13*E(t,2.4)+5*H(i+430),.2+D[0]*.62,.2+D[1]*.6,.2+D[2]*.56,.72*Math.min(1,t*4)*(1-sstep(9,26,t)),4+H(i+450)*.97)}
      if(t<2.6)for(let i=0;i<26;i++){const a=i/26*6.283,rr=t*NKWAVE*1.15;add(X+Math.cos(a)*rr,Y+20+t*10,Z+Math.sin(a)*rr,26+t*22,.93,.95,1,.24*(1-t/2.6),4+H(i)*.97)}}
    // a stronger bomb: the same cloud, larger
    if(S!==1)for(let i=n0;i<L.length;i++){const c=L[i];c.x=X+(c.x-X)*S;c.y=Y+(c.y-Y)*S;c.z=Z+(c.z-Z)*S;c.size*=S}},
  // ---- a click on the map picks the target
  mapPick(x,y){const r=this.p.ride,m=this.map;if(!r||!r.D.nuke&&!r.D.sal&&!r.D.how||!m||r.shot||r.vol)return;const k=2*m.e/innerHeight;let X=m.x+(x-innerWidth/2)*k,Z=m.z+(y-innerHeight/2)*k;for(let i=0;i<4;i++){const a=this.app.project(X,this.w.h(clamp(X,-LIM,LIM),clamp(Z,-LIM,LIM)),Z);if(!a)break;X+=(x-a[0])*k;Z+=(y-a[1])*k}X=clamp(X,-LIM+2,LIM-2);Z=clamp(Z,-LIM+2,LIM-2);r.tg={x:X,z:Z};this.fx('beep',{v:.7});if(!this.sx)this.snd.tone(990,990,.08,.12)}
});
const s0=I=>(I.t-I.g.c)/(I.T-I.g.c);
{const S=Play.prototype.step,G=Play.prototype.camGlow,D=Play.prototype.items,L=World.prototype.lamps,ST=App.prototype.startPlay,SP=App.prototype.stopPlay;
  Play.prototype.step=function(dt){S.call(this,dt);if(this.icbm)this.missile(dt);if(this.nuke)this.aftermath(dt)};
  Play.prototype.camGlow=function(e){G.call(this,e);if(this.nuke)this.mushroom(this.gl);const I=this.icbm;if(I?.lit&&s0(I)<.66){const c=I.g.s,q=v3.add(I.p,I.d,-4.2*(c>1?.9*c:1));for(const[z,s,a]of[[0,3.4,1],[-1.6,2.6,.9],[-3.2,1.9,.7],[0,13,.35]]){const k=v3.add(q,I.d,z*c);this.gl.push({x:k[0],y:k[1],z:k[2],size:s*c*(1+(s>9?.02:.05)*(Math.sin(this.time*31+z)+Math.sin(this.time*47+z*3))),r:1,g:.72,b:.38,a,add:1,t:1,life:1})}}};
  Play.prototype.items=function(){D.call(this);const I=this.icbm;if(I)for(const m of need(I.g.m).parts)this.R.add(m,M4.pose(...I.p,Math.atan2(I.d[0],I.d[2]),Math.asin(clamp(I.d[1],-1,1)),0))};
  // the fireball lights the land for some seconds
  World.prototype.lamps=function(f){const a=L.call(this,f),N=this.nk;if(N&&N.t<16*N.s){const v=26*Math.sqrt(N.s)*Math.exp(-N.t/(2.6*N.s));a.unshift({ng:1,p:[N.k[0],N.k[1]+(30+60*(1-Math.exp(-N.t/8)))*N.s,N.k[2]],r:520*N.s,c:[v*1.25,v*.72,v*.34],d:[0,-1,0],cos:-1.3})}return a};
  const clean=A=>{A.w.nk=null;A.R.burnt?.fill(0)};App.prototype.startPlay=function(...a){clean(this);const r=ST.apply(this,a);if(this.play)this.play.men=this.play.guards.length;return r};App.prototype.stopPlay=function(...a){clean(this);return SP.apply(this,a)}}
