"use strict";
// ARTILLERY: the gun behind the truck. You pick a spot on the map; it unfolds, turns there, raises its barrel and fires
// one heavy shell after another in a high arc. 50 shells (how:50 in human-player/driving.js)

// a shell kills within HWKILL metres and destroys vehicles within HWCAR; the target must be HWSAFE metres away;
// seconds to load, to set up; how far the shells scatter
const HWKILL=16,HWCAR=7,HWSAFE=70,HWLOAD=3.4,HWUP=6.5,HWMISS=[2.2,.011];
hidden('hw_shell',{name:'Shell',cat:2,fn(k){const m=k.m;m.tube([[0,0,-.42],[0,0,.1],[0,0,.3],[0,0,.48],[0,0,.52]],[.078,.078,.062,.025,.012],10,0x5b6148,{mt:GEL,cap:.1});m.tube([[0,0,-.3],[0,0,-.24]],.081,10,0xa07838,{mt:4,cap:0});k.col(-.08,-.08,-.42,.08,.08,.5,0)}});
// high arcs: steep when it is near, flatter far away
function lob(a,b){const x=Math.hypot(b[0]-a[0],b[2]-a[2]),y=b[1]-a[1],e=clamp(Math.max(lerp(1.13,.84,clamp((x-70)/420,0,1)),Math.atan2(y+x*.5,x)),.8,1.25),c=Math.cos(e),v=Math.sqrt(RLG*x*x/(2*c*c*Math.max(x*.05,x*Math.tan(e)-y)));return{e,v,x,T:x/(v*c),h:Math.atan2(b[0]-a[0],b[2]-a[2])}}
Object.assign(Ride.prototype,{
  scatter(T){return HWMISS[0]+Math.hypot(T.x-this.x,T.z-this.z)*HWMISS[1]},
  gunText(){const C=this.tow,n=this.rk??50,T=this.tg;if(!C||C.b._gone)return['No gun'];return[n+(n===1?' shell':' shells'),n<=0?'Empty':C.u!==C.uw?(C.uw?'Setting up ':'Packing up ')+Math.round((C.uw?C.u:1-C.u)*100)+'%':C.rel>0?'Loading '+C.rel.toFixed(1)+' s':C.u===1&&T&&!C.on?'Aiming':T?'Target at '+Math.round(Math.hypot(T.x-this.x,T.z-this.z))+' m':this.G.desk?'No target':'Look at the target']},
  howz(dt,I){const G=this.G,p=G.p,w=G.w,C=this.tow;this.rk??=this.D.how;const on=this.on&&!p.dead&&G.state==='run';if(!C||C.b._gone){this.el=0;this.mark=null;return}const g=C.b,go=on&&Math.abs(I.my||0)>.05;this.el=C.u;this.rel=C.rel;
    if(go&&C.uw){C.uw=0;C.ask=0;G.say('Packing up the gun',2)}
    // what it should point at, seen from the gun
    const T=C.uw&&this.tg?this.tg:null;let ta=C.uw?C.tu:0,ea=C.uw?C.el:.5,q=null;if(T){const a=mpt(g._m,AGP);q=lob(a,[T.x,w.h(T.x,T.z),T.z]);const c=Math.cos(q.e),d=[Math.sin(q.h)*c,Math.sin(q.e),Math.cos(q.h)*c],M=g._m,D=i=>d[0]*M[i]+d[1]*M[i+1]+d[2]*M[i+2],x=D(0),y=D(4),z=D(8);ta=Math.atan2(x,z);ea=clamp(Math.atan2(y,Math.hypot(x,z)),.35,1.3)}
    const da=wrapA(ta-C.tu),de=ea-C.el;let mv=0;if(C.u===1){const a=clamp(da*4,-.5,.5)*dt,e=clamp(de*4,-.32,.32)*dt;C.tu=wrapA(C.tu+a);C.el+=e;mv=Math.abs(da)>.02||Math.abs(de)>.02}const still=C.u===1&&Math.abs(da)<.01&&Math.abs(de)<.01;C.on=still&&!!T;
    // it folds only when the barrel is back over the hook
    if(C.u!==C.uw&&(C.uw||still||C.u<1)){C.u=clamp(C.u+Math.sign(C.uw-C.u)*dt/HWUP,0,1);mv=1;if(C.u===C.uw)G.fx('hitmetal',{at:[g.x,g._y+1,g.z],v:.8,rate:.5})}
    if(mv&&(C.hy=(C.hy||0)-dt)<0){C.hy=.55;G.fx('hitmetal',{at:[g.x,g._y+1,g.z],v:.2,rate:.4});G.snd.noise(.5,240,90,.15)}
    // recoil and loading
    if(C.rc>0||C.rk0){if(C.rk0){C.rc=Math.min(.95,C.rc+dt*14);if(C.rc>=.95)C.rk0=0}else C.rc=Math.max(0,C.rc-dt*.75)}
    const r0=C.rel;if(C.rel>0&&(C.rel-=dt)<=0){C.rel=0;if(on)G.fx('bolt',{at:[g.x,g._y+1,g.z],v:1.5,rate:.6})}if(r0>1.6&&C.rel<=1.6)G.fx('magin',{at:[g.x,g._y+1,g.z],v:1.6,rate:.55});
    // on a phone you turn towards the target, and looking up or down sets how far it is. While it fires the target stays
    if(on&&!G.desk&&this.rk>0&&!I.fire&&!C.ask){const d=HWSAFE+4+clamp((p.pitch+.6)/.7,0,1)*420,E=LIM-3,s=Math.sin(p.h),c=Math.cos(p.h),f=Math.min(d,s>0?(E-this.x)/s:s<0?(-E-this.x)/s:1e9,c>0?(E-this.z)/c:c<0?(-E-this.z)/c:1e9);this.tg={x:this.x+s*f,z:this.z+c*f}}
    this.mark=on&&this.tg?[this.tg.x,w.h(this.tg.x,this.tg.z)+1.5,this.tg.z]:null;if(!on){this.fr=I.fire;C.ask=0;return}
    const press=I.fire&&!this.fr,alt=I.fire2&&!this.fr2;this.fr=I.fire;this.fr2=I.fire2;
    if(alt){if(Math.abs(this.v)>.4)G.say('Stop first',1.4);else{C.uw=C.uw?0:1;C.ask=0;G.say(C.uw?'Setting up the gun':'Packing up the gun',1.8)}}
    if(press)this.lay();else if(I.fire&&C.u===1&&C.rel<=0&&this.rk>0&&this.tg)C.ask=1;
    if(C.ask&&C.on&&C.rel<=0){C.ask=0;this.bang(q)}},
  // the order to fire: it goes off as soon as the gun stands, points there and is loaded
  lay(){const G=this.G,w=G.w,C=this.tow,g=C.b,no=(s,t=2.2)=>{G.fx('dry');G.say(s,t)};if(this.rk<=0)return no('No shells left');if(Math.abs(this.v)>.4)return no('Stop first');let T=this.tg;if(!T){const E=G.rcam();this.b._gone=g._gone=true;const q=w.ray(...E.e,...E.f,900,4,{step:4});this.b._gone=g._gone=false;if(q.t>=899)return no('Pick a target: press M and click on the map',3);T={x:clamp(E.e[0]+E.f[0]*q.t,-LIM+2,LIM-2),z:clamp(E.e[2]+E.f[2]*q.t,-LIM+2,LIM-2)}}
    const d=Math.hypot(T.x-g.x,T.z-g.z);if(d<HWSAFE)return no('Too close: '+Math.round(d)+' m. It must be at least '+HWSAFE+' m away',3);this.tg=T;C.ask=1;need('hw_shell');
    // the burnt-out shapes of what stands there are made ready now, one at a time
    const L=G.salvo||(G.salvo={r:[],hit:new Map(),todo:[]}),k=T.x+','+T.z;if(L.key!==k){L.key=k;G.ahead(w.M.obj.filter(o=>!o._gone&&Math.hypot(o.x-T.x,o.z-T.z)<18&&(ruinOf(o)||TYPES[o.t].drive)).map(o=>wreckId(o.t)))}
    if(!C.uw){C.uw=1;G.say('Setting up the gun',2.4)}else if(C.rel>0)G.say('Loading',1);else if(!C.on)G.say('Aiming',1.2)},
  bang(q){const G=this.G,R=G.R,w=G.w,C=this.tow,g=C.b,T=this.tg,A=M4.mul(g._m,gunPose('cr',C)),m=mpt(A,AGM),n=mpt(A,[0,AGM[1],AGM[2]-3]),d=v3.norm(v3.sub(m,n)),s=this.scatter(T),a0=rnd(6.283),r=s*Math.sqrt(Math.random()),x=clamp(T.x+Math.cos(a0)*r,-LIM+2,LIM-2),z=clamp(T.z+Math.sin(a0)*r,-LIM+2,LIM-2),b=[x,w.h(x,z),z],e=Math.asin(clamp(d[1],-1,1)),l=Math.hypot(b[0]-m[0],b[2]-m[2]),c=Math.cos(e),v=Math.sqrt(RLG*l*l/(2*c*c*Math.max(l*.05,l*Math.tan(e)-(b[1]-m[1])))),h=Math.atan2(b[0]-m[0],b[2]-m[2]),D=[Math.sin(h)*c,Math.sin(e),Math.cos(h)*c];
    this.rk--;C.rel=HWLOAD;C.rk0=1;this.flash=.08;(G.salvo||(G.salvo={r:[],hit:new Map(),todo:[]})).r.push({p:[...m],v:v3.mul(D,v),d:D,t:0,T:l/(v*c),n:0,b,skip:g,go:0,sh:1});
    // flash out of the muzzle and its two sides, smoke, dust pressed off the ground
    G.boom=[...m,1.7];if(G.sx?.has('shot_howitzer'))G.fx('shot_howitzer',{at:m,max:2200});else{G.fx('boom',{at:m,rate:1.25,v:1.3});G.fx('shot_sniper',{at:m,rate:.4,v:1.4})}G.noiseAt(m,1.3,1300,45,1,18);const X=[C.b._c,0,-C.b._s];for(let i=0;i<9;i++)R.puff({x:m[0],y:m[1],z:m[2],vx:d[0]*rnd(4,16)+rnd(-2,2),vy:d[1]*rnd(4,16)+rnd(-2,2),vz:d[2]*rnd(4,16)+rnd(-2,2),size:rnd(.8,1.6),grow:rnd(5,9),gd:4,life:rnd(.1,.24),r:Math.random(),a:1,add:2,drag:5});for(let i=0;i<14;i++){const u=i%2?1:-1,f=rnd(2,13);R.puff({x:m[0],y:m[1],z:m[2],vx:d[0]*f+X[0]*u*rnd(0,7),vy:d[1]*f+rnd(-.5,1),vz:d[2]*f+X[2]*u*rnd(0,7),size:rnd(.7,1.2),grow:rnd(1.6,3),gd:.9,life:rnd(1.4,3.2),r:.72,g:.7,b:.66,a:.42,add:4+rnd(.98),drag:2,up:.5,wx:.6})}
    const K=G.dust||[.5,.44,.34];for(let i=0;i<14;i++){const a=i/14*6.283,o=rnd(5,11);R.puff({x:g.x+Math.cos(a)*1.6,y:g._y+.2,z:g.z+Math.sin(a)*1.6,vx:Math.cos(a)*o,vy:rnd(.2,1.2),vz:Math.sin(a)*o,size:rnd(.6,1.1),grow:rnd(1.6,3),gd:1.1,life:rnd(1,2.2),r:K[0],g:K[1],b:K[2],a:.42,add:4+rnd(.98),drag:3.2,up:.3,wx:.5})}
    const p=G.p;if(p.shk!==undefined)p.shk=Math.max(p.shk,.55);for(const q of G.guards)if(!q.dead&&Math.hypot(q.x-g.x,q.z-g.z)<150)q.alert(g.x,g.z,true);if(!this.rk)G.say('That was the last shell',2.4)}
});
{const B=Ride.prototype.step,RC=Play.prototype.rcam;
  Ride.prototype.step=function(dt){if(!this.D.how)return B.call(this,dt);const I=this.G.in,my=I.my,mx=I.mx;this.howz(dt,I);if(this.on&&(this.tow?.u>0||this.tow?.uw)){I.my=0;I.mx=0}B.call(this,dt);if(this.on){I.my=my;I.mx=mx}};
  // on the road the camera follows the whole train; set up it stands behind the gun. View (V) goes close to it
  Play.prototype.rcam=function(){const p=this.p,r=p.ride,C=r.tow;if(!r.D.how||!C||C.b._gone||this.nose&&C.u<.5)return RC.call(this);p.pitch=clamp(p.pitch,-1.15,.42);const w=this.w,g=C.b,h=p.h,q=p.pitch,cp=Math.cos(q),f=[Math.sin(h)*cp,Math.sin(q),Math.cos(h)*cp],u=sstep(0,1,C.u),near=this.nose&&C.u>=.5,sd=near?1.5:3.4*u,at=[lerp(r.x,g.x,u)+Math.cos(h)*sd,lerp(r.y+3.3,g._y+(near?2.3:3),u),lerp(r.z,g.z,u)-Math.sin(h)*sd];let d=near?4.5:lerp(r.D.far,12,u);r.b._gone=g._gone=true;const t=w.ray(...at,-f[0],-f[1],-f[2],d+.4,1).t;r.b._gone=g._gone=false;d=Math.max(2.2,Math.min(d,t-.35));this.cdist=this.cdist?d<this.cdist?d:lerp(this.cdist,d,.08):d;d=Math.min(d,this.cdist);const e=[at[0]-f[0]*d,at[1]-f[1]*d+.35,at[2]-f[2]*d];e[1]=Math.max(e[1],w.h(e[0],e[2])+1.2);return{e,f,h,q,up:0}}}
Object.assign(Play.prototype,{
  // models that will be needed soon are made one at a time, so that nothing stalls later
  ahead(L){const S=this.salvo||(this.salvo={r:[],hit:new Map(),todo:[]});S.todo=[...new Set([...S.todo,...L])].filter(t=>!TYPES[t].c)},
  // a few thousandths of a second in every step
  prepare(L){const t=performance.now();while((L.job||L.todo.length)&&performance.now()-t<3.5){if(!L.job){const T=TYPES[L.todo.pop()];if(T.c)continue;if(T.base)L.job=wreckSteps(T);else{need(T.id);return}}if(L.job.next().done)L.job=null}},
  // a shell comes down: much stronger than a rocket
  shellHit(k,obj,d){const w=this.w,L=this.salvo;L.hits=(L.hits||0)+1;L.gun=1;this.boomW=11;this.boomKind='shell';try{this.blast(k,obj,d)}finally{this.boomW=0;this.boomKind=null}for(const q of[...this.rovers,...this.rides])if(!q.b._gone&&this.gapTo(q.b,k)<HWCAR)this.kill(q.b);this.guns(k,HWCAR);for(const g of[...this.guards])if(!g.dead&&Math.hypot(g.x-k[0],g.z-k[2])<HWKILL)g.hit(300);const pd=Math.hypot(this.p.x-k[0],this.p.y-k[1],this.p.z-k[2]);if(pd<HWKILL&&pd>=8)this.hurt((HWKILL-pd)*9);
    const S=new Set();for(const[a,b]of[[0,0],[12,0],[-12,0],[0,12],[0,-12]])for(const o of w.near(k[0]+a,k[2]+b))S.add(o);for(const o of S){if(o._gone||o._wk||o._tw&&!TOWS[o.t])continue;const T=TYPES[o.t];if(o.t==='objective'||T.nat||T.rug)continue;const g=T.c?this.gapTo(o,k):9;if(T.drive){if(!o._rv&&g<HWCAR)this.kill(o)}else if(T.tree){if(Math.hypot(o.x-k[0],o.z-k[2])<6.5)w.fell(o)}else if(ruinOf(o)){if(o===obj||g<7){const n=(L.hit.get(o)||0)+(o===obj||g<1?RLHITS:RLHITS/2);L.hit.set(o,n);this.crackAny(o,4);if(n>=RLHITS)this.raze(o)}}else if(g<5&&(SMASH[o.t]!==undefined||T.line))this.raze(o)}
    for(const o of w.everyTree())if(!o._gone&&Math.abs(o.x-k[0])<6.5&&Math.hypot(o.x-k[0],o.z-k[2])<6.5)w.fell(o)}
});
