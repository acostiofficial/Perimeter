"use strict";
// DOORS: every doorway of a building is closed by a door, garages by two big leaves, hangars by sliding panels.
// They belong to the building. Outer doors are locked unless the editor says otherwise (interface/door-locks.js):
// soldiers have keys, you pick the lock, and a door that you picked stays open.
// Closed doors stop people, bullets and eyes. When the alarm sounds, only the doors in front of tanks open

// kinds of leaf: wooden (0) or steel (1). The same leaf standing open no longer blocks the way
function doorType(w,h,st,open){const id=`door_${Math.round(w*100)}_${Math.round(h*100)}_${st}`+(open?'_o':'');if(!Object.hasOwn(TYPES,id))Object.defineProperty(TYPES,id,{enumerable:false,configurable:true,value:{id,name:'Door',cat:2,door:1,fn(k){const c=st?0x56635c:0x6a4c32,d=shade(c,.78),W=w-.03,H=h-.03,T=.028,m=k.m,mt=st?0:3,o={mt,bv:0};m.box(.015,.02,-T,W,H,T,c,o);
    for(const s of[-1,1]){const z0=s*T,z1=s*(T+.012),b=(x0,y0,x1,y1,q)=>m.box(x0,y0,Math.min(z0,z1),x1,y1,Math.max(z0,z1),q,o);if(st){for(const y of[.18,H*.5,H-.22])b(.06,y,W-.04,y+.07,d);if(w>1.4)for(let i=1;i<5;i++)b(W*i/5-.02,.1,W*i/5+.02,H-.08,d);if(w<3)b(W*.5-.13,H*.72,W*.5+.13,H*.72+.16,0x20282a)}else{b(.04,.05,.15,H-.03,d);b(W-.13,.05,W-.02,H-.03,d);for(const y of[.05,H*.47,H-.15])b(.15,y,W-.13,y+.12,d)}
      const y=Math.min(h*.455,1.05);m.box(W-.105,y,s*.028-.004,W-.065,y+.13,s*.028+.022*s+.004,0x3a3f42,{mt:4,bv:0});m.tube([[W-.085,y+.09,s*.04],[W-.085,y+.09,s*.085],[W-.2,y+.09,s*.085]],.011,6,0xa8adb0,{mt:4,cap:.2})}
    k.col(0,0,-.05,w,h,.05,open?6:7)}}});return id}
// what the editor chose for doorway i of a building: l locked, u not locked, o stands open. Without a choice outer
// doors are locked, inner ones are not, and hangars stand open
function doorSt(o,i,ext){const c=o.locks?.[i];return c==='l'||c==='u'||c==='o'?c:o.t==='hangar'&&!o.shut?'o':ext?'l':'u'}
Object.assign(World.prototype,{
  // hang the doors of all buildings. A gate is one doorway, with one leaf or more in it
  hang(){const L=this.doors=[],Q=this.gates=[];for(const o of this.M.obj){const T=TYPES[o.t],D=T.doors;if(!D||o._gone)continue;for(const d of D){if(d.h<1.7)continue;const gi=D.indexOf(d);const slide=d.w>4.5,wide=d.w>2.4,n=slide?4:d.w>1.65?2:1,w=d.w/n,e=d.ax==='x'?Math.max(-T.bb[2],T.bb[5]):Math.max(-T.bb[0],T.bb[3]),ext=Math.abs(d.at)>e-1.25,g={o,d,s:o.s||1,wide,slide,ext,i:gi,st:doorSt(o,gi,ext),lock:0,want:0,hold:0,idle:0,al:0,open:0,L:[]};if(g.st==='l')g.lock=1;else if(g.st==='o')g.keep=g.want=g.open=1;Q.push(g);
        for(let i=0;i<n;i++){const sd=slide?i<2?-1:1:i?-1:1,out=Math.sign(d.at)||1,l={g,o,d,w,sd,i,s:g.s,wide,open:g.open,sg:(d.ax==='x'?-out:out)*sd,out,t:'',_w:1,_dr:1,x:0,z:0,r:0,y:0};l.face=ext?[(d.ax==='x'?out:-out)*(slide||sd>0?1:-1),0,0,-1]:null;if(slide)l.go=(i===1||i===2?2:1)*w*sd;g.L.push(l);L.push(l)}}}
    for(const l of L){this.swing(l);l.rad=l.w*l.s;const r=(l.rad+Math.abs(l.go||0))+1;for(let i=Math.floor((l.hx-r)/16);i<=Math.floor((l.hx+r)/16);i++)for(let j=Math.floor((l.hz-r)/16);j<=Math.floor((l.hz+r)/16);j++){const k=i*4096+j,a=this.grid.get(k);if(a)a.push(l);else this.grid.set(k,[l])}}},
  // put a leaf where its opening angle, or its place on the rail, says
  swing(l){const o=l.o,d=l.d,s=l.s,c=Math.cos(o.r),n=Math.sin(o.r),k=l.open*l.open*(3-2*l.open),put=(lx,lz)=>[o.x+(lx*c+lz*n)*s,o.z+(-lx*n+lz*c)*s],base=o.r+(d.ax==='x'?0:-Math.PI/2);l._y=o._y+d.y*s;
    if(l.go){const u=d.m-d.w/2+l.i*l.w,at=d.at+l.out*(l.i===1||l.i===2?.27:.36),P=q=>d.ax==='x'?put(q,at):put(at,q);[l.hx,l.hz]=P(u);[l.x,l.z]=P(u+l.go*k);l.r=base}
    else{const e=d.m-l.sd*d.w/2;[l.hx,l.hz]=[l.x,l.z]=d.ax==='x'?put(e,d.at):put(d.at,e);l.r=base+(l.sd<0?Math.PI:0)+l.sg*k*(l.wide?1.62:1.82)}
    l._c=Math.cos(l.r);l._s=Math.sin(l.r);l._m=M4.pose(l.x,l._y,l.z,l.r,0,0,s);const t=doorType(l.w,d.h,d.st||l.wide?1:0,l.open>(l.go?.6:.04));if(t!==l.t){l.t=t;need(t)}l.px=o.x;l.pz=o.z;l.pr=o.r;l.py=o._y},
  drawDoors(o){const R=this.R,e=o.eye;const cam=this.env.cam===2;const far=(o.play?110*(o.zf||1):150)**2;for(const l of this.doors){if(l._gone||l.o._gone)continue;const b=l.o;if(b.x!==l.px||b.z!==l.pz||b.r!==l.pr||b._y!==l.py)this.swing(l);if((l.x-e[0])**2+(l._y-e[1])**2+(l.z-e[2])**2>far*(l.wide?4:1)||!R.sees(l.x,l._y+l.d.h/2,l.z,(l.w+l.d.h/2+.3)*l.s))continue;R.dt=cam?l.face:null;R.sw=(b.tx||this.M.txt)&&!R.noOwn?this.swOf(b):null;const T=TYPES[l.t];for(const q of T.parts)R.add(q,l._m)}R.dt=R.sw=null},
  // ---- where a spot is, seen from a doorway: along it, and in front of it (plus is outside)
  gateAt(g,x,z){const[lx,lz]=this.loc(g.o,x,z),d=g.d,q=Math.sign(d.at)||1;return d.ax==='x'?[lx-d.m,(lz-d.at)*q]:[lz-d.m,(lx-d.at)*q]},
  gateGap(g,x,z){const[a,f]=this.gateAt(g,x,z);return Math.hypot(Math.max(0,Math.abs(a)-g.d.w/2),f)*g.s},
  // does somebody going from a to b walk through this doorway?
  through(g,ax,az,bx,bz,m=.3){const[u,f]=this.gateAt(g,ax,az),[v,e]=this.gateAt(g,bx,bz);if(f*e>0)return false;const t=Math.abs(f)/(Math.abs(f)+Math.abs(e)||1);return Math.abs(u+(v-u)*t)<g.d.w/2+m}
});
// how far the barrel of a parked tank can point without going through a wall or a closed door
function parkGun(w,o){const T=TYPES[o.t],c=Math.cos(o.r),s=Math.sin(o.r),x=o.x-s*.15,z=o.z-c*.15,y=(o._y??w.oy(o))+1.7;for(const a of[0,.45,-.45,.9,-.9,1.4,-1.4,Math.PI,2.6,-2.6,2,-2]){let ok=true;for(const e of[-.03,.03]){const h=o.r+a+e;if(w.ray(x,y,z,Math.sin(h),0,Math.cos(h),6.3,4,{skip:o,noGround:true}).t<6.2)ok=false}if(ok)return a}return 0}
Object.assign(Play.prototype,{
  gateY(g){return g.L[0]._y},
  // you stand outside a locked door. A locked door between two rooms is locked from both sides
  shut(g,x=this.p.x,z=this.p.z){return!!g.lock&&!g.want&&(!g.ext||this.w.gateAt(g,x,z)[1]>0)},
  // the door in front of you
  doorNear(){const p=this.p,w=this.w;if(p.ride||p.dead)return null;let b=null,bd=1.55;for(const g of w.gates){if(Math.abs(g.o.x-p.x)>40||Math.abs(g.o.z-p.z)>40||g.L.every(l=>l._gone)||Math.abs(this.gateY(g)-p.y)>1.2)continue;const q=w.gateGap(g,p.x,p.z);if(q>=bd)continue;const[a,f]=w.gateAt(g,p.x,p.z),d=g.d,n=clamp(a,-d.w/2+.3,d.w/2-.3)+d.m,e=d.at-(Math.sign(d.at)||1)*Math.sign(f||1)*.4,[lx,lz]=d.ax==='x'?[n,e]:[e,n],o=g.o,X=o.x+(lx*o._c+lz*o._s)*g.s,Z=o.z+(-lx*o._s+lz*o._c)*g.s;if(q>.45&&Math.abs(wrapA(Math.atan2(X-p.x,Z-p.z)-p.h))>1.15)continue;bd=q;b=g}return b},
  doorText(g){return this.shut(g)?'Pick the lock':(g.want?'Close':'Open')+(g.wide?' the doors':' the door')},
  // E at a door
  doorUse(g){if(g.calm>this.time)return;if(this.shut(g)){this.pick={g,prog:0,T:g.wide?4.5:3,k:0};this.say('Picking the lock. Stand still',1.6);this.fx('cloth',{v:.7});return}g.lock=0;this.useDoor(g,g.want?0:1,g.want?2:1)},
  // ---- picking a lock takes a few quiet seconds; moving or shooting breaks it off
  picking(dt){const K=this.pick,p=this.p;if(!K)return;if(p.dead||p.ride||p.spd>1.1||this.in.fire||this.in.jump||!this.shut(K.g)||this.w.gateGap(K.g,p.x,p.z)>1.7){this.pick=null;return}
    if((K.k-=dt)<0){K.k=rnd(.22,.5);this.fx(Math.random()<.7?'dry':'shell',{v:rnd(.35,.7),rate:rnd(1.3,1.8)});if(!this.sx)this.snd.tone(rnd(1500,2300),900,.025,.05)}
    if((K.prog+=dt/K.T)>=1){this.pick=null;K.g.lock=0;K.g.keep=1;K.g.calm=this.time+1.2;this.fx('bolt',{v:1.1,rate:1.2});this.say('Lock picked. It stays open',1.8);this.useDoor(K.g,1,1)}},
  useDoor(g,want,hold){if(!!want!==!!g.want){const l=g.L.find(l=>!l._gone);if(l)this.doorFx(l,want)}g.want=want?1:0;g.hold=hold;g.idle=0},
  doorFx(l,on){const p=this.p,b=l.wide;if(Math.hypot(l.x-p.x,l.z-p.z)>(b?90:40))return;this.fx('door',{at:[l.x,l._y+1,l.z],rate:(on?1:.86)*(l.go?.5:b?.72:1),v:l.go?2.6:b?1.9:1.1,max:b?120:undefined});if(!this.sx||!this.sx.has('door'))this.snd.noise(b?.5:.18,b?260:420,b?90:140,.3)},
  // at the start: free walks have no locks, and a doorway with a vehicle standing in it cannot be closed
  setDoors(){const w=this.w;w.pk=new Map();const V=w.M.obj.filter(o=>TYPES[o.t].drive).concat(this.rovers.map(r=>r.b));for(const g of w.gates){if(this.peace)g.lock=0;if(!g.wide)continue;for(const o of V){if(Math.abs(o.x-g.o.x)>30||Math.abs(o.z-g.o.z)>30)continue;const H=hullOf(need(o.t)),s=Math.sin(o.r),c=Math.cos(o.r),a=H.z+H.L-.15,b=H.z-H.L+.15;if(w.through(g,o.x+s*a,o.z+c*a,o.x+s*b,o.z+c*b,H.W)){g.rest=g.want=1;g.lock=0;for(const l of g.L){l.open=1;w.swing(l)}}}}
    for(const o of V)if(TYPES[o.t].drive.tank){const a=parkGun(w,o);if(o._rv)o._rv.tu=o._rv.mu=a;else if(a)w.pk.set(o,Object.assign(Object.create(Rover.prototype),{G:this,T:TYPES[o.t],D:TYPES[o.t].drive,b:Object.create(o,{_m:{value:w.mat(o)}}),x:o.x,z:o.z,y:o._y,tu:a,mu:a,gp:0,mp:0,rc:0,spin:0,crew:false}))}},
  // which gates open for the alarm: for every tank inside a building, the one nearest to it
  alarmGates(on){const w=this.w;for(const g of w.gates)g.al=0;if(!on)return;const T=w.M.obj.filter(o=>!o._gone&&TYPES[o.t].drive?.tank).concat([...this.rovers,...this.rides].filter(r=>r.D.tank).map(r=>r.b));for(const o of T){let b=null,bd=1e9;for(const g of w.gates){if(!g.wide)continue;const B=TYPES[g.o.t].bb,[x,z]=w.loc(g.o,o.x,o.z);if(x<B[0]||x>B[3]||z<B[2]||z>B[5]||Math.abs(o._y-this.gateY(g))>2)continue;const q=w.gateGap(g,o.x+Math.sin(o.r)*3,o.z+Math.cos(o.r)*3);if(q<bd){bd=q;b=g}}if(b){b.al=1;b.lock=0;this.useDoor(b,1,0)}}},
  stepDoors(dt){const w=this.w,p=this.p;if(!w.gates?.length)return;const al=this.alarm>0;if(al!==!!this.alD){this.alD=al;this.alarmGates(al)}this.picking(dt);
    // driving into a door: heavy vehicles break it, others open it when it is not locked from their side
    const R=p.ride;if(R&&(!R.fly||R.D.jet)&&!R.lift&&Math.abs(R.v)>.7)for(const g of w.gates){if(g.open>.6||Math.abs(g.o.x-R.x)>40||Math.abs(g.o.z-R.z)>40||Math.abs(this.gateY(g)-R.y)>1.6)continue;const e=R.H.z+Math.sign(R.v)*R.L,S=Math.sin(R.h),C=Math.cos(R.h),fx=R.x+S*e,fz=R.z+C*e,k=Math.sign(R.v)*(1.1+Math.abs(R.v)*(R.D.jet?3:.12));if(g.L.every(l=>l._gone)||!w.through(g,R.x,R.z,fx+S*k,fz+C*k,.5))continue;if(R.D.hv&&g.wide){g.lock=0;for(const l of g.L)this.bustLeaf(l,[fx-S*k,R.y+1,fz-C*k]);this.fx('hitmetal',{v:1.8,rate:.5});this.fx('hitwall',{v:1.6,rate:.6});R.v*=.8;R.vx*=.8;R.vz*=.8}else if(g.wide&&!this.shut(g,R.x,R.z)&&!g.want){g.lock=0;this.useDoor(g,1,0)}}
    if((this.dT=(this.dT||0)-dt)<=0){this.dT=.12;for(const r of this.rovers)r.gate=false;
      for(const g of w.gates){if(g.rest||g.L.every(l=>l._gone))continue;const y=this.gateY(g),o=g.o;let near=false,go=false;
        for(const q of this.guards){if(q.dead||Math.abs(q.x-o.x)>32||Math.abs(q.z-o.z)>32||Math.abs(q.y-y)>1.3)continue;const d=w.gateGap(g,q.x,q.z);if(d<1.9)near=true;if(d<1.75&&!go){if(q.path?.length){let a=[q.x,q.z];for(const n of q.path.slice(0,2)){if(w.through(g,...a,...n))go=true;a=n}}else if(q.goal&&w.through(g,q.x,q.z,...q.goal))go=true}}
        if(g.wide)for(const r of this.rovers){if(r.fly||r.fall||Math.abs(r.x-o.x)>40||Math.abs(r.z-o.z)>40)continue;const d=w.gateGap(g,r.x,r.z);if(d<r.L+(r.idle?.2:1.4))near=true;if(r.idle||r.out||d>r.L+7)continue;let a=[r.x,r.z],t=w.through(g,r.x,r.z,r.x+Math.sin(r.h)*(r.L+3),r.z+Math.cos(r.h)*(r.L+3));for(const n of r.path?.slice(0,3)||[]){if(w.through(g,...a,...n))t=true;a=n}if(t){go=true;if(g.open<.85&&d<r.L+3)r.gate=true}}
        if(g.wide)for(const r of this.rides)if(!r.fly&&Math.abs(r.x-o.x)<40&&Math.abs(r.z-o.z)<40&&w.gateGap(g,r.x,r.z)<r.L+1.4)near=true;
        const d=w.gateGap(g,p.x,p.z),me=!p.ride&&!p.dead&&Math.abs(p.y-y)<1.2;if(me&&d<1.8)near=true;
        // you push an unlocked door open by walking against it
        if(me&&d<.8&&!g.want&&g.hold!==2&&!this.shut(g)&&this.in.my>.2){const[a,f]=w.gateAt(g,p.x,p.z);if(w.through(g,p.x,p.z,p.x+Math.sin(p.h)*1.4,p.z+Math.cos(p.h)*1.4,.1)){go=true;g.lock=0}}
        if(go&&!g.want&&(g.hold!==2||d>1.2))this.useDoor(g,1,0);else if(g.want&&!g.hold&&!g.al&&!g.keep){g.idle=near?0:g.idle+.12;if(g.idle>(g.wide?2.6:1.4))this.useDoor(g,0,0)}if(g.hold===2&&d>2.4)g.hold=0}}
    for(const g of w.gates){if(g.open===g.want)continue;g.open=clamp(g.open+Math.sign(g.want-g.open)*dt*(g.slide?.36:g.wide?.75:2.7),0,1);for(const l of g.L)if(!l._gone){l.open=g.open;w.swing(l)}if(g.open===0||g.open===1)w.ver++}},
  // blown or driven out of its frame
  bustLeaf(l,k){if(l._gone)return;l._gone=true;l.g.lock=0;this.w.ver++;const s=l.d.st||l.wide,c=s?[.34,.39,.36]:[.42,.3,.2],a=l.r,W=l.w/2;for(let i=0;i<(l.wide?20:14);i++){const u=rnd(0,l.w),x=l.x+Math.cos(a)*u,z=l.z-Math.sin(a)*u;this.R.part(x,l._y+rnd(.2,l.d.h),z,(x-k[0])*rnd(.5,1.6)+rnd(-2,2),rnd(1,5),(z-k[2])*rnd(.5,1.6)+rnd(-2,2),rnd(.08,.26),0,rnd(.6,1.3),...c,1,0,12)}},
  bustDoors(k,r=4.2){for(const l of this.w.doors){if(l._gone)continue;const u=clamp((k[0]-l.x)*l._c-(k[2]-l.z)*l._s,0,l.w*l.s);if(Math.hypot(l.x+l._c*u-k[0],l._y+1-k[1],l.z-l._s*u-k[2])<=r)this.bustLeaf(l,k)}}
});
