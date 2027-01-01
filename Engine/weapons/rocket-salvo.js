"use strict";
// ROCKET SALVO: the 24 rockets of the rocket launcher tank. The turret turns to the target, the box rises to the angle
// the distance needs, then the rockets go out one after another, fly in an arc and fall spread over the target.
// They reach further than the hand rocket, and a building that takes three of them burns out

// rockets kill within RLKILL metres of where each one lands; the target must be RLSAFE metres away; seconds between two
const RLKILL=9,RLSAFE=75,RLGAP=.24,RLG=24,RLHITS=3;
hidden('rl_rocket',{name:'Rocket',cat:2,fn(k){const m=k.m,G={mt:GEL,cap:0},q=0x4c5046;m.tube([[0,0,-1.25],[0,0,.7]],.105,10,q,G);m.tube([[0,0,.7],[0,0,1.0],[0,0,1.28]],[.105,.07,.008],10,0x34372f,G);m.tube([[0,0,-1.34],[0,0,-1.24]],[.07,.09],8,0x201f1d,{mt:4,cap:.1});for(let i=0;i<4;i++){const a=i*1.5708+.6,c=Math.cos(a),s=Math.sin(a);m.mt=GEL;for(const e of[-1,1])m.quad([c*.1,s*.1,-1.25],[c*.24,s*.24,-1.3],[c*.24,s*.24,-1.12],[c*.1,s*.1,-.9],0x34372f,[c*.15+s*e,s*.15-c*e,-1.1])}k.col(-.1,-.1,-1.3,.1,.1,1.3,0)}});
// the angle and speed that carry a rocket from a to b
function arc(a,b){const x=Math.hypot(b[0]-a[0],b[2]-a[2]),y=b[1]-a[1];let e=lerp(.33,.74,clamp((x-60)/420,0,1));e=clamp(Math.max(e,Math.atan2(y+x*.22,x)),.33,1.15);const c=Math.cos(e),v=Math.sqrt(RLG*x*x/(2*c*c*Math.max(x*.02,x*Math.tan(e)-y)));return{e,v,x,T:x/(v*c),h:Math.atan2(b[0]-a[0],b[2]-a[2])}}

Object.assign(Ride.prototype,{
  spread(T){return clamp(16+Math.hypot(T.x-this.x,T.z-this.z)*.035,19,32)},
  salvoText(){const T=this.shot||this.tg,n=this.rk??24,m=this.elw!==(this.el>.99?1:this.el<.01?0:-1);return[n+(n===1?' rocket':' rockets'),this.vol?'Firing':n<=0&&(this.el>.99||this.el<.01)?'Empty':m&&this.elw!==undefined?(this.elw?'Raising ':'Lowering ')+Math.round((this.elw?this.el:1-this.el)*100)+'%':this.shot?'Launching':T?'Target at '+Math.round(Math.hypot(T.x-this.x,T.z-this.z))+' m':this.G.desk?'No target':'Look at the target']},
  // the mouth of a tube, or the back of it
  tube(i,z){const[x,y]=rlTube(i),H=RL.H;return mpt(M4.mul(M4.mul(M4.mul(this.b._m,this.tm()),M4.pose(...H,0,this.ea||0,0)),M4.pose(-H[0],-H[1],-H[2],0)),[x,y,z])},
  battery(dt,I){const G=this.G,p=G.p,w=G.w;this.rk??=this.D.sal;this.el??=0;this.elw??=0;this.ea??=0;const on=this.on&&!p.dead&&G.state==='run',go=on&&Math.abs(I.my||0)>.05;
    // it does not drive with the box up
    if(go&&this.elw&&!this.vol){this.elw=0;if(this.shot){this.shot=null;G.say('Launch cancelled. The box is coming down',2)}else G.say('The box is coming down',1.8)}if(!on&&this.vol)this.vol=null;
    // where the turret and the box should point
    const S=this.shot||this.vol?.S||(this.elw?this.tg:null);let ta=this.elw?this.tu:0,ea=this.elw?.42:0;if(S){const a=mpt(this.b._m,[0,2.6,RL.z]),q=arc(a,[S.x,w.h(S.x,S.z),S.z]),M=this.b._m,d=[Math.sin(q.h)*Math.cos(q.e),Math.sin(q.e),Math.cos(q.h)*Math.cos(q.e)],D=i=>d[0]*M[i]+d[1]*M[i+1]+d[2]*M[i+2],x=D(0),y=D(4),z=D(8);ta=Math.atan2(x,z);ea=clamp(Math.atan2(y,Math.hypot(x,z)),.12,1.2)}
    // the turret only turns when the box is clear of the deck, and it is back in front before the box lies down
    const da=wrapA(ta-this.tu),up=this.ea>.1,mv=clamp(da*4,-.75,.75)*dt;if(up||Math.abs(da)<.02)this.tu=wrapA(this.tu+mv);const low=!this.elw&&Math.abs(this.tu)>.03?.16:ea,de=low-this.ea;this.ea+=clamp(de*4,-.24,.24)*dt;this.ew=this.elw?ea:this.ew||.42;this.el=clamp(this.elw?1-Math.max(Math.abs(de)/ea,Math.abs(da)/2):Math.max(this.ea/this.ew,Math.min(1,Math.abs(this.tu)/2)),0,1);const still=Math.abs(da)<.012&&Math.abs(de)<.012;if(still&&this.elw)this.el=1;if(!this.elw&&this.ea<.006&&Math.abs(this.tu)<.006)this.el=0;
    if(!still&&(this.hy=(this.hy||0)-dt)<0&&(Math.abs(de)>.02||Math.abs(da)>.02)){this.hy=.5;G.fx('hitmetal',{at:[this.x,this.y+2,this.z],v:.16,rate:.42});G.noiseAt([this.x,this.y+2,this.z],.5,260,100,.14,6)}
    // on a phone you turn towards the target, and looking up or down sets how far it is
    if(on&&!G.desk&&!this.shot&&!this.vol&&this.rk>0){const d=RLSAFE+4+clamp((p.pitch+.6)/.7,0,1)*400,E=LIM-3,s=Math.sin(p.h),c=Math.cos(p.h),f=Math.min(d,s>0?(E-this.x)/s:s<0?(-E-this.x)/s:1e9,c>0?(E-this.z)/c:c<0?(-E-this.z)/c:1e9);this.tg={x:this.x+s*f,z:this.z+c*f}}
    const T=this.vol?.S||this.shot||this.tg;this.mark=on&&T?[T.x,w.h(T.x,T.z)+1.5,T.z]:null;if(!on){this.fr=I.fire;return}
    const press=I.fire&&!this.fr,alt=I.fire2&&!this.fr2;this.fr=I.fire;this.fr2=I.fire2;
    if(alt&&!this.shot&&!this.vol){if(Math.abs(this.v)>.4)G.say('Stop first',1.4);else{this.elw=this.elw?0:1;G.say(this.elw?'Raising the box':'The box is coming down',1.8)}}
    if(press){if(this.vol){this.vol=null;this.tg=null;G.say('Stopped. '+this.rk+(this.rk===1?' rocket':' rockets')+' left',2)}else if(this.shot){this.shot=null;G.say('Launch cancelled',1.6)}else this.fireOrder()}
    const A=this.shot;if(A&&still&&this.elw){const a=Math.ceil(A.t);A.t-=dt;const b=Math.ceil(A.t);if(A.t<=0){this.shot=null;this.begin(A)}else if(b!==a||!A.go){A.go=1;G.fx('beep',{v:1.1,rate:b===1?1.3:1});if(!G.sx)G.snd.tone(880,880,.14,.16);G.say('Launch in '+b,1.1)}}
    const V=this.vol;if(V){V.t-=dt;while(V.t<=0&&this.vol){V.t+=RLGAP;this.rocket(V)}}},
  fireOrder(){const G=this.G,w=G.w,no=(s,t=2.2)=>{G.fx('dry');G.say(s,t)};if(this.rk<=0)return no('No rockets left');if(Math.abs(this.v)>.4)return no('Stop first');
    let T=this.tg;if(!T){const E=G.rcam(),q=w.ray(...E.e,...E.f,900,4,{skip:this.b,step:4});if(q.t>=899)return no('Pick a target: press M and click on the map',3);T={x:E.e[0]+E.f[0]*q.t,z:E.e[2]+E.f[2]*q.t}}
    const d=Math.hypot(T.x-this.x,T.z-this.z);if(d<RLSAFE)return no('Too close: '+Math.round(d)+' m. It must be at least '+RLSAFE+' m away',3);
    this.shot={x:clamp(T.x,-LIM+2,LIM-2),z:clamp(T.z,-LIM+2,LIM-2),t:3};
    // the burnt-out shapes of what stands there are made ready now, one at a time, so that nothing stalls later
    const L=G.salvo||(G.salvo={r:[],hit:new Map(),todo:[]}),S=this.shot,R=this.spread(S)+14;L.todo=[...new Set(w.M.obj.filter(o=>!o._gone&&Math.hypot(o.x-S.x,o.z-S.z)<R&&(ruinOf(o)||TYPES[o.t].drive)).map(o=>wreckId(o.t)))].concat('rl_rocket');for(const r of G.rovers)if(Math.hypot(r.b.x-S.x,r.b.z-S.z)<R+20&&!L.todo.includes(wreckId(r.b.t)))L.todo.unshift(wreckId(r.b.t));if(!this.elw){this.elw=1;G.say('Raising the box',2)}},
  // the places where the rockets fall: spread evenly over the circle, in a mixed order
  begin(S){const G=this.G,w=G.w,n=this.rk,R=this.spread(S),t0=rnd(6.283),P=[];for(let i=0;i<n;i++){const r=R*Math.sqrt((i+.35)/n),a=t0+i*2.39996,x=clamp(S.x+Math.cos(a)*r+rnd(-2,2),-LIM+2,LIM-2),z=clamp(S.z+Math.sin(a)*r+rnd(-2,2),-LIM+2,LIM-2);P.push([x,w.h(x,z),z])}for(let i=n-1;i>0;i--){const j=ri(0,i);[P[i],P[j]]=[P[j],P[i]]}this.vol={S,P,t:0};this.tg=null;G.say('Firing. Press again to stop',2);for(const g of G.guards)if(!g.dead&&Math.hypot(g.x-this.x,g.z-this.z)<130)g.alert(this.x,this.z,true)},
  rocket(V){const G=this.G,R=G.R,i=this.D.sal-this.rk,b=V.P.pop();if(!b){this.vol=null;return}this.rk--;const a=this.tube(i,RL.zf),k=this.tube(i,RL.zb-.2),q=arc(a,b),c=Math.cos(q.e),d=[Math.sin(q.h)*c,Math.sin(q.e),Math.cos(q.h)*c];G.salvo.r.push({p:[...a],v:v3.mul(d,q.v),d,t:0,T:q.T,n:0,b,skip:this.b,go:Math.min(1.5,q.T*.42)});
    // fire out of the back of the box, dust off the ground
    this.muz=a;this.flash=.05;G.boom=[...a,1.6];for(let j=0;j<4;j++)R.puff({x:k[0],y:k[1],z:k[2],vx:-d[0]*rnd(9,22)+rnd(-1,1),vy:-d[1]*rnd(3,9)+rnd(-.5,1.5),vz:-d[2]*rnd(9,22)+rnd(-1,1),size:rnd(.5,.9),grow:rnd(2,3.6),gd:1,life:rnd(1.1,2.4),r:.74,g:.72,b:.69,a:.5,add:4+rnd(.98),drag:2.4,up:.5,wx:.5});R.puff({x:k[0],y:k[1],z:k[2],vx:-d[0]*14,vy:-2,vz:-d[2]*14,size:.7,grow:5,life:.16,r:.5,a:1,add:2,drag:4});
    if(G.sx?.has('shot_salvo'))G.fx('shot_salvo',{at:[a[0]+rnd(-9,9),a[1],a[2]+rnd(-9,9)],rate:rnd(.94,1.06),max:1500});else G.fx('shot_sniper',{at:a,rate:rnd(.42,.5),v:1});G.fx('whiz',{at:a,rate:rnd(.38,.46),v:1.6});G.noiseAt(a,.7,1700,140,.6,16);this.kick(-.03,Math.cos(this.tu)*.05,Math.sin(this.tu)*.06);const p=G.p;if(p.shk!==undefined)p.shk=Math.max(p.shk,.2);if(this.rk<=0||!V.P.length){this.vol=null;G.say(this.rk?this.rk+' rockets left':'All rockets away',2.4)}}
});
Object.assign(Play.prototype,{
  // ---- the rockets in the air
  barrage(dt){const L=this.salvo,w=this.w,R=this.R;this.prepare(L);
    for(const r of L.r){r.t+=dt;const o=r.p,n=[o[0]+r.v[0]*dt,o[1]+r.v[1]*dt-RLG*dt*dt/2,o[2]+r.v[2]*dt];r.v[1]-=RLG*dt;const s=v3.sub(n,o),l=Math.hypot(...s)||1e-6,d=v3.mul(s,1/l);r.d=d;let hit=null;
      // near the ground, or low over buildings, it can hit something; high up there is nothing to look for
      if(n[1]-w.h(n[0],n[2])<34){const q=w.ray(...o,...d,l+.1,4,{step:1.5,skip:r.t<1?r.skip:null});if(q.t<=l)hit=[v3.add(o,d,q.t),q.ground?null:q.obj]}if(!hit&&(n[1]<=w.h(n[0],n[2])+.05||r.t>r.T+1.5))hit=[[n[0],w.h(n[0],n[2])+.1,n[2]],null];
      if(!hit&&!r.wz&&r.T-r.t<1.3){r.wz=1;this.fx('whiz',{at:r.b,rate:r.sh?rnd(.32,.4):rnd(.45,.7),v:r.sh?3:2.2,max:700})}
      if(r.sh){r.p=n;if(hit){r.x=1;this.shellHit(hit[0],hit[1],d)}continue}r.n+=l;const st=r.t<r.go?3.6:13;while(r.n>st){r.n-=st;const u=v3.add(n,d,-1.4-r.n),b=r.t<r.go;R.puff({x:u[0]+rnd(-.15,.15),y:u[1],z:u[2]+rnd(-.15,.15),vx:-d[0]*4+rnd(-.5,.5),vy:-d[1]*4+rnd(-.3,.5),vz:-d[2]*4+rnd(-.5,.5),size:b?rnd(.6,.9):.4,grow:b?rnd(.9,1.5):.7,gd:.6,life:b?rnd(1.5,2.6):1.1,r:.8,g:.79,b:.77,a:b?.46:.22,add:4+rnd(.98),drag:1.2,up:.1,wx:.5})}
      r.p=n;if(hit){r.x=1;this.landed(hit[0],hit[1],d,r)}}
    L.r=L.r.filter(r=>!r.x);if(L.hits&&!L.r.length&&!this.rides.some(r=>r.vol)){L.hits=0;if(!this.peace&&this.state==='run'&&this.alarm<=0&&this.alarms.some(a=>a.on)){this.quiet=0;this.alarmed=true;this.alarm=90;this.raised++;this.sir=0;this.say(L.gun?'Alarm raised: artillery fire':'Alarm raised: rocket attack',3)}}},
  // ---- one lands. Lighter than other explosions, because so many come at once
  landed(k,obj,d,r){const w=this.w,L=this.salvo;L.hits=(L.hits||0)+1;this.explode=(x,y,z,kd,kg)=>{const X=Object.getPrototypeOf(this).explode;if(this.desk)X.call(this,x,y,z,kd||'salvo',kg);else this.burstAt(x,y,z,L.hits)};try{this.blast(k,obj,d)}finally{delete this.explode}
    for(const q of[...this.rovers,...this.rides])if(q.b!==r.skip&&!q.b._gone&&this.gapTo(q.b,k)<3.6)this.kill(q.b);
    for(const o of w.near(k[0],k[2])){if(o._gone||o._wk)continue;const T=TYPES[o.t];if(o.t==='objective'||T.nat||T.rug)continue;const g=T.c?this.gapTo(o,k):9;if(T.drive){if(o._rv?false:g<3.6)this.kill(o)}else if(T.tree){if(Math.hypot(o.x-k[0],o.z-k[2])<4.2)w.fell(o)}else if(ruinOf(o)){if(o===obj||g<2.6){const n=(L.hit.get(o)||0)+1;L.hit.set(o,n);this.crackAny(o,3);if(n>=RLHITS)this.raze(o)}}else if(g<3&&(SMASH[o.t]!==undefined||T.line))this.raze(o)}
    for(const o of w.everyTree())if(!o._gone&&Math.abs(o.x-k[0])<4.2&&Math.hypot(o.x-k[0],o.z-k[2])<4.2)w.fell(o)},
  // a thing goes, and nothing that stood on it stays in the air
  raze(o){if(SOLIDF.has(o.t))return;const T=need(o.t),a=T.rad*(o.s||1)+4,k=[o.x,o._y,o.z],on=T.bb[4]>1.2?this.stood(k,a).filter(q=>q!==o):[];this.wipe(o);if(on.length||T.roof||T.bb[4]>3)this.settleDown(on,{k,all:a,man:0,t:0})},
  burstAt(x,y,z,i){const w=this.w,p=this.p,R=this.R,h=w.h(x,z),air=y-h>4.5,D=this.dust||[.5,.44,.34],d=Math.hypot(p.x-x,p.y-y,p.z-z),q=R.qi?1:.6,n=c=>Math.round(c*q),S=()=>4+Math.random()*.98;
    R.puff({x,y:y+.8,z,vx:0,vy:0,vz:0,size:12,grow:34,life:.09,r:1,g:.84,b:.58,a:1,add:1,drag:1});
    for(let j=0;j<n(11);j++){const a=rnd(6.28),e=Math.acos(rnd(-.1,1)),v=rnd(4,14);R.puff({x:x+rnd(-.5,.5),y:y+rnd(0,.6),z:z+rnd(-.5,.5),vx:Math.cos(a)*Math.sin(e)*v,vy:Math.cos(e)*v+1,vz:Math.sin(a)*Math.sin(e)*v,size:rnd(1.9,3.2),grow:rnd(7,11),gd:4,life:rnd(.6,1.3),r:Math.random(),a:1,add:2,drag:4.4,up:4.5})}
    for(let j=0;j<n(8);j++){const a=rnd(6.28),v=rnd(1,5);R.puff({x:x+rnd(-1,1),y:y+rnd(.4,2.4),z:z+rnd(-1,1),vx:Math.cos(a)*v,vy:rnd(3,8),vz:Math.sin(a)*v,size:rnd(2.4,3.8),grow:rnd(2.4,3.8),gd:.5,life:rnd(4,8),r:.17,g:.165,b:.16,a:rnd(.45,.7),add:S(),drag:1.5,up:1.8,wx:.7})}
    if(!air)for(let j=0;j<n(10);j++){const a=j/n(10)*6.283+rnd(-.2,.2),v=rnd(12,22);R.puff({x:x+Math.cos(a),y:h+rnd(.2,.6),z:z+Math.sin(a),vx:Math.cos(a)*v,vy:rnd(.3,3),vz:Math.sin(a)*v,size:rnd(1.1,1.9),grow:rnd(3,4.6),gd:1.1,life:rnd(1.4,2.8),r:D[0],g:D[1],b:D[2],a:rnd(.35,.55),add:S(),drag:3.6,up:.3,wx:.5})}
    if(this.spk){for(let j=0;j<n(12);j++){const a=rnd(6.28),e=rnd(.05,1.35),v=rnd(9,28);this.spk.push({p:[x,y+.6,z],v:[Math.cos(a)*Math.cos(e)*v,Math.sin(e)*v,Math.sin(a)*Math.cos(e)*v],t:rnd(.35,1.3)})}for(let j=0;j<n(5);j++){const a=rnd(6.28),v=rnd(3,12);this.deb.push({p:[x,y+.5,z],v:[Math.cos(a)*v,rnd(5,15),Math.sin(a)*v],a:rnd(6),b:rnd(6),wa:rnd(-14,14),wb:rnd(-14,14),s:rnd(.12,.45),k:ri(0,2),t:rnd(4,6),hot:0})}
      if(!air){R.mark2(x,h,z,rnd(6.28),(w.h(x+1,z)-w.h(x-1,z))/2,(w.h(x,z+1)-w.h(x,z-1))/2,1,rnd(3.8,4.8));if(i%4===1)this.fires.push({x,y:h+.2,z,t:18,n:0})}this.bl={p:[x,y+2,z],v:9};this.later.push({t:d/343,f:()=>{p.shk=Math.min(1.1,p.shk+clamp(.8-d/110,0,.8))}})}
    this.fx('boom',{at:[x,y,z],rate:rnd(.8,1),v:1.15});if(!this.sx)this.snd.noise(.8,700,50,clamp(1-d/300,.1,.8));if(d<10)this.hurt((10-d)*18);for(const g of this.guards){const r=Math.hypot(g.x-x,g.z-z);if(r<RLKILL)g.hit(300);else if(r<130)g.alert(x,z,true)}}
});
{const S=Play.prototype.step,G=Play.prototype.camGlow,D=Play.prototype.items,B=Ride.prototype.step;
  Play.prototype.step=function(dt){S.call(this,dt);if(this.salvo)this.barrage(dt)};
  Play.prototype.camGlow=function(e){G.call(this,e);if(this.salvo)for(const r of this.salvo.r)if(r.t<r.go){const q=v3.add(r.p,r.d,-1.5);for(const[s,a]of[[1.5,1],[5,.3]])this.gl.push({x:q[0],y:q[1],z:q[2],size:s*rnd(.85,1.15),r:1,g:.7,b:.35,a,add:1,t:1,life:1})}};
  Play.prototype.items=function(){D.call(this);if(this.salvo?.r.length){for(const r of this.salvo.r){const T=need(r.sh?'hw_shell':'rl_rocket');const M=M4.pose(...r.p,Math.atan2(r.d[0],r.d[2]),Math.asin(clamp(r.d[1],-1,1)),0);for(const m of T.parts)this.R.add(m,M)}}};
  Ride.prototype.step=function(dt){if(!this.D.sal)return B.call(this,dt);const I=this.G.in,my=I.my,mx=I.mx;this.battery(dt,I);if(this.on&&(this.ea>.012||this.elw||this.vol)){I.my=0;I.mx=0}B.call(this,dt);if(this.on){I.my=my;I.mx=mx}}}
