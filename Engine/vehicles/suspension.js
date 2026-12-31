"use strict";
// SUSPENSION: the body of a vehicle rides on springs. It squats when it pulls away, dives when it brakes, leans out
// of a bend, bounces over bumps and sinks after a jump, while every wheel keeps following the ground on its own.
// What carries it depends on the vehicle:
//   leaf   a stiff axle on two packs of leaf springs     strut  each wheel on its own coil spring and damper
//   arm    two arms and a coil spring for each wheel      bag    a stiff axle on air bags
//   bogie  two axles that share one leaf pack, which rocks between them
//   tors   arms on torsion bars, with a damper            hyd    arms on gas and oil cylinders
//   fix    bolted to the frame                             pivot  a stiff axle that only rocks, without springs
// Tanks (torsion bars) and aircraft (landing gear struts) move the hull over the wheels as a whole

// hz how fast it bounces, z how soon it calms down, up and dn how far a wheel can rise and drop (metres),
// pi nose up or down and ro lean, in radians for each m/s2, ax the axles from front to back
const SPRUNG=(ax,hz,z,up,dn,pi,ro)=>({ax,hz,z,up,dn,pi,ro}),SUS={
  jeep:SPRUNG(['leaf','leaf'],2,.3,.1,.14,.0062,.0095),car:SPRUNG(['strut','strut'],1.55,.36,.075,.11,.0066,.0085),pickup:SPRUNG(['arm','leaf'],1.8,.32,.09,.13,.0066,.0098),
  van:SPRUNG(['strut','leaf'],1.5,.34,.085,.12,.007,.0118),bus:SPRUNG(['bag','bag'],1.05,.34,.1,.13,.0068,.0135),forklift:SPRUNG(['fix','pivot'],5,.7,.05,.05,.0012,.001),
  truck:SPRUNG(['leaf','bogie','bogie'],1.65,.28,.14,.18,.0058,.0105),tanker:SPRUNG(['leaf','bogie','bogie'],1.3,.2,.14,.18,.0072,.0135),
  btr:SPRUNG(['tors','tors','tors','tors'],1.45,.38,.15,.17,.0085,.008),nuke:SPRUNG(['tors','tors','tors','tors'],1.25,.4,.14,.17,.006,.0085),
  icbm:SPRUNG(Array(8).fill('hyd'),.85,.55,.15,.18,.0046,.006),apc:SPRUNG(0,1.25,.34,.09,.09,.0105,.0035),arty:SPRUNG(['leaf','leaf','bogie','bogie'],1.4,.32,.14,.18,.006,.0098),tos:SPRUNG(0,1.12,.3,.09,.1,.0115,.0045),
  ...Object.fromEntries(['su34','su35','su27'].map(i=>[i,SPRUNG(0,1.2,.36,.13,.1,.0035,.003)])),...Object.fromEntries(['heli','mi8','ch47','v22'].map(i=>[i,SPRUNG(0,1.35,.32,.13,.08,0,0)]))};
SUS.nukeup=SUS.nuke;SUS.icbmup=SUS.icbm;
// how uneven each kind of ground is, in metres
const ROUGH={hard:.005,gravel:.022,dirt:.034,snow:.03,grass:.046};

// ---- the parts, each made once and shared by every vehicle; x runs along the axle, 0.4 m is the wheel they are sized for
const SUSP={
  beam(m){m.tube([[-1,0,0],[1,0,0]],.05,9,0x5a625c,{mt:4,cap:0});m.tube([[-.22,0,0],[-.1,0,0],[.02,0,0],[.12,0,0]],[.055,.125,.125,.055],14,0x666f68,{mt:4,cap:.1});m.tube([[-.04,0,.1],[-.04,.01,.24]],.04,8,0x5a625c,{mt:4,cap:.2})},
  arm(m){for(const y of[-.09,.09]){for(const z of[-.17,.17])m.tube([[0,y,z],[1,y*.8,0]],.022,6,0x626b62,{mt:4,cap:0});m.tube([[0,y,-.21],[0,y,.21]],.03,7,0x454c4c,{mt:4,cap:.2})}m.tube([[-.1,0,0],[1,0,0]],.028,8,0x8a918b,{mt:4,cap:0})},
  // these hang from y 0 down to -0.3 and are stretched to length, so a spring really gets shorter
  coil(m){const P=[];for(let i=0;i<=44;i++){const a=i/44*5.5*6.2832;P.push([Math.cos(a)*.062,-.015-.27*i/44,Math.sin(a)*.062])}m.tube(P,.0115,5,0xb8452c,{mt:4,cap:.2});SUSP.damp(m);for(const y of[-.005,-.295])m.tube([[0,y-.006,0],[0,y+.006,0]],.082,12,0x454c4c,{mt:4,cap:.1})},
  damp(m){m.tube([[0,0,0],[0,-.15,0]],.034,9,0x6f7a70,{mt:4,cap:.1});m.tube([[0,-.13,0],[0,-.3,0]],.018,8,0xa9aeab,{mt:4,cap:0})},
  hyd(m){m.tube([[0,0,0],[0,-.17,0]],.06,12,0x66735c,{mt:4,cap:.1});m.tube([[0,-.15,0],[0,-.3,0]],.036,10,0xb9bdb8,{mt:4,cap:0});m.tube([[.1,-.02,0],[.1,-.16,0]],.036,9,0x66735c,{mt:4,cap:.3})},
  bag(m){m.tube([[0,0,0],[0,-.03,0],[0,-.09,0],[0,-.15,0],[0,-.21,0],[0,-.27,0],[0,-.3,0]],[.08,.115,.125,.1,.125,.115,.08],14,0x1f2020,{mt:12,cap:.05})},
  // eyes at y 0, half a metre before and behind; the middle hangs 0.14 lower
  leaf(m){for(let j=0;j<4;j++){const q=.5*(1-j*.2),n=6,y=u=>-.14*(1-u*u*4)-j*.017,A=[],B=[];for(let i=0;i<=n;i++){const z=lerp(-q,q,i/n);A.push([z,y(z)]);B.unshift([z,y(z)-.014])}m.extrude([...A,...B],-.035,.035,0,0x5d6564,{mt:4})}m.box(-.05,-.225,-.06,.05,-.125,.06,0x454c4c,{mt:4,bv:0});for(const z of[-.5,.5])m.tube([[-.05,.012,z],[.05,.012,z]],.026,8,0x454c4c,{mt:4,cap:.2})}};
let SUSM=null;const suspMesh=k=>{SUSM=SUSM||{};if(!SUSM[k]){const l=Mesh.lod;Mesh.lod=0;const m=new Mesh();SUSP[k](m);Mesh.lod=l;SUSM[k]=m}return SUSM[k]},suspDraw=k=>{const m=suspMesh(k);return m.gl||(m.gl=m.build(KGL))};
const susMat=(x,y,z,h,pt,rl,a,b,c)=>{const M=M4.pose(x,y,z,h,pt,rl);for(let i=0;i<3;i++){M[i]*=a;M[4+i]*=b;M[8+i]*=c}return M};
// the axles of a model: for each its place, the wheels on it as [number in the list, side], and what carries it
function axlesOf(T,W){const S=SUS[T.id],A=[];W.forEach((w,i)=>{let a=A.find(q=>Math.abs(q.z-w.z)<.1);if(!a)A.push(a={z:w.z,y:w.y,r:w.r,x:Math.abs(w.x),w:[]});a.w.push([i,Math.sign(w.x)])});A.sort((a,b)=>b.z-a.z);A.forEach((a,i)=>a.k=S.ax[Math.min(i,S.ax.length-1)]);return{W,A}}
const STIFF={leaf:1,bag:1,bogie:1,pivot:1};
// where every part goes. o: how far each wheel has risen into the body. put(part, matrix)
function layParts(X,o,put){const{A}=X;for(let n=0;n<A.length;n++){const a=A[n],s=a.r/.4,k=a.k,L=[0,0];for(const[i,q]of a.w)L[q>0?1:0]=o[i];const c=(L[0]+L[1])/2,th=Math.atan2(L[1]-L[0],2*a.x),S1=Math.min(1.35,s);
    if(STIFF[k]){put('beam',susMat(0,a.y+c,a.z,0,0,th,a.x*.93,S1,S1));for(const q of[-1,1]){const x=q*a.x*.56,e=c+x*Math.sin(th);
        if(k==='leaf'){put('leaf',susMat(x,a.y+.14*S1,a.z,0,0,0,S1,Math.max(.12,(.1*S1-e)/.14),s*1.12));put('damp',susMat(q*a.x*.72,a.y+.17*S1,a.z-.14*s,0,.5,0,S1,Math.max(.2,(.17*S1-c-q*a.x*.72*Math.sin(th))/.3),S1))}
        else if(k==='bag'){put('bag',susMat(x,a.y+.3*S1,a.z,0,0,0,S1,Math.max(.25,(.24*S1-e)/.3),S1));put('damp',susMat(q*a.x*.74,a.y+.36*S1,a.z-.2*s,0,.2,0,S1,Math.max(.2,(.36*S1-e)/.3),S1))}}
      // one pack for two axles: its middle hangs on the frame, its ends press on the axles
      if(k==='bogie'&&A[n+1]?.k==='bogie'&&!(n&&A[n-1].k==='bogie')){const b=A[n+1],d=a.z-b.z,p=[0,0];for(const[i,q]of b.w)p[q>0?1:0]=o[i];for(const q of[-1,1]){const g=q>0?1:0,m=(L[g]+p[g])/2;put('leaf',susMat(q*a.x*.58,a.y+.1*S1+m,(a.z+b.z)/2,0,Math.PI+Math.atan2(L[g]-p[g],d),0,1.5,Math.max(.2,(.19-m)/.14),d))}}}
    else if(k!=='fix')for(const[i,q]of a.w){const u=o[i],x0=a.x*.36,x1=a.x*.9,l=x1-x0,t=Math.atan2(u,l),y=a.y-.05*s;put('arm',susMat(q*x0,y,a.z,q>0?0:Math.PI,0,t,l/Math.cos(t),S1,S1));const f=.62,x=q*lerp(x0,x1,f),h=(k==='strut'?.44:.4)*S1,z=a.z-(k==='tors'?.2*s:0);put(k==='tors'?'damp':k==='hyd'?'hyd':'coil',susMat(x,y+h,z,0,0,-q*.12,S1,Math.max(.2,(h-u*f)/.3),S1))}}}
for(const id in SUS){const T=TYPES[id],S=SUS[id];if(!T||!S.ax)continue;const fn=T.fn;T.fn=k=>{fn(k);if(!k.wl)return;if(!T.axl)T.axl=axlesOf(T,k.wl.map(w=>({...w})));if(Mesh.lod||k.mv)return;
    // standing still they are simply part of the model
    layParts(T.axl,k.wl.map(()=>0),(p,M)=>{const q=suspMesh(p),m=k.m;for(let i=0;i<q.f.length;i+=8){const v=j=>q.f[i+j],N=[0,1,2].map(j=>{let e=0;for(let c=0;c<3;c++){const c2=M[c*4]**2+M[c*4+1]**2+M[c*4+2]**2;e+=M[c*4+j]*v(3+c)/c2}return e}),l=1/Math.hypot(...N);for(let j=0;j<3;j++)m.f.push(M[j]*v(0)+M[4+j]*v(1)+M[8+j]*v(2)+M[12+j]);m.f.push(N[0]*l,N[1]*l,N[2]*l,v(6),v(7))}for(const c of q.c)m.c.push(c);m.n+=q.n})}}

Object.assign(Rover.prototype,{
  // a sudden push: up, nose up, right side up (metres and radians a second)
  kick(u,a=0,b=0){const q=this.sg;if(!q)return;q.u+=u;q.ua+=a;q.ub+=b;q.still=0},
  // the matrix of the sprung body; this.y, pt and rl stay the plane the wheels stand on
  sprung(S){const G=this.G,t=G.time||0,b=this.b,w=G.w,tl=1-.85*(this.tl||0);let q=this.sg;if(!q)q=this.sg={t,d:0,u:0,a:0,ua:0,b:0,ub:0,Y:this.y,P:this.pt,R:this.rl,vy:0,vp:0,vr:0,v:0,h:this.h,nd:0,na:0,nb:0,still:0,rt:0,am:0,w:null};
    const dt=clamp(t-q.t,0,.1),fly=this.fly,air=this.air===true||fly&&(this.D.jet?this.gnd===false:false);if(dt>0){q.t=t;const v=fly&&!this.D.jet?0:this.v||0,vy=(this.y-q.Y)/dt,vp=(this.pt-q.P)/dt,vr=wrapA(this.rl-q.R)/dt,yaw=wrapA(this.h-q.h)/dt,W=S.hz*6.2832,Z=2*S.z*W;let jy=vy-q.vy,jp=vp-q.vp,jr=vr-q.vr,dv=clamp(v-q.v,-3,3);q.Y=this.y;q.P=this.pt;q.R=this.rl;q.h=this.h;q.vy=vy;q.vp=vp;q.vr=vr;q.v=v;
      const lat=clamp(v*yaw,-9,9);if(Math.abs(vy)>25||Math.abs(yaw)>6)jy=jp=jr=dv=0;
      // in the air an aircraft does not bounce; the moment it touches down its struts take the weight
      if(fly&&(air||!this.D.jet)){jp=jr=0;if(!(vy-jy<-.3&&vy>-.2&&this.low()))jy=0;else q.still=0;if(air)dv=0}
      const moving_=Math.abs(v)>.03||Math.abs(jy)+Math.abs(jp)+Math.abs(jr)>.002;if(moving_)q.still=0;else if(Math.abs(q.u)+Math.abs(q.ua)+Math.abs(q.ub)<.002&&Math.abs(q.d)+Math.abs(q.a)+Math.abs(q.b)<.001)q.still+=dt;
      if(q.still<1.2){q.u-=jy;q.ua+=W*W*S.pi*dv-jp;q.ub-=jr;const g=W*W*S.ro*(air?0:lat),n=Math.ceil(dt/.017),e=dt/n;for(let i=0;i<n;i++){q.u+=(-W*W*q.d-Z*q.u)*e;q.ua+=(-W*W*q.a-Z*q.ua)*e;q.ub+=(-W*W*q.b-Z*q.ub+g)*e;q.d+=q.u*e;q.a+=q.ua*e;q.b+=q.ub*e}
        // rubber stops at both ends
        const st=(k,u,lo,hi)=>{if(q[k]<lo){q[k]=lo;if(q[u]<0)q[u]*=-.2}else if(q[k]>hi){q[k]=hi;if(q[u]>0)q[u]*=-.2}};st('d','u',-S.up,S.dn*.8);const pm=Math.min(.085,S.up*1.15/Math.max(1.2,this.L*.75)),rm=Math.min(.1,S.up/Math.max(.6,this.W*.8));st('a','ua',-pm,pm);st('b','ub',-rm,rm);
        // the ground is never quite even
        if(!fly&&!air){if((q.rt-=dt)<0){q.rt=.15;q.am=ROUGH[w.under(this.x,this.z,this.y-.05)]??.02}const am=q.am*Math.min(1,Math.abs(v)/3.5)*(this.D.hv?.8:1),s=Math.sin(this.h),c=Math.cos(this.h),N=(f,r)=>(vnoise((this.x+s*f+c*r)*.42+31,(this.z+c*f-s*r)*.42+17)-.5)*2*am,L=this.L*.7,R=this.W*.8,a1=N(L,R),a2=N(L,-R),a3=N(-L,R),a4=N(-L,-R),k=Math.min(1,dt*S.hz*7);q.nd=lerp(q.nd,(a1+a2+a3+a4)/4,k);q.na=lerp(q.na,(a1+a2-a3-a4)/(4*L),k);q.nb=lerp(q.nb,(a1+a3-a2-a4)/(4*R),k)}else{const k=Math.min(1,dt*6);q.nd-=q.nd*k;q.na-=q.na*k;q.nb-=q.nb*k}}}
    const M=M4.pose(this.x,this.y+(q.d+q.nd)*b.s,this.z,this.h,this.pt*tl+q.a+q.na,this.rl+q.b+q.nb,b.s);this.under_=S.ax?null:M4.pose(this.x,this.y,this.z,this.h,this.pt*tl,this.rl,b.s);
    if(S.ax&&this.T.axl&&this.G.p&&(dt>0||!q.w)&&(q.still<1.2||!q.w))this.rollers(S,q,M,dt,air);return M},
  low(){const b=this.b,g=b._gone;b._gone=true;const h=this.y-this.G.w.floor(this.x,this.z,this.y+.6);b._gone=g;return h<.5},
  // how far every wheel has to rise or drop to stand on the ground
  rollers(S,q,M,dt,air){const X=this.T.axl,W=X.W,w=this.G.w,b=this.b,fresh=!q.w,o=q.w||(q.w=new Float32Array(W.length)),ride=this instanceof Ride&&this.on,p=this.G.p,C=M4.pose(this.x,this.y,this.z,this.h,this.pt,this.rl,b.s),h0=w.h(this.x,this.z),flat=!ride&&(this.y-h0>.3||(this.x-p.x)**2+(this.z-p.z)**2>14400),k=fresh?0:Math.min(1,dt*(air?9:24)),g=b._gone;b._gone=true;
    for(let i=0;i<W.length;i++){const u=W[i],x=M[0]*u.x+M[8]*u.z+M[12],z=M[2]*u.x+M[10]*u.z+M[14],y=M[1]*u.x+M[9]*u.z+M[13]+(u.y-u.r)*M[5],G=air?-9:flat?C[1]*u.x+C[9]*u.z+C[13]:ride?w.floor(x,z,this.y+.6,.05):w.stand(x,z,this.y);o[i]+=(clamp((G-y)/M[5],-S.dn,S.up*1.5)-o[i])*k}b._gone=g;
    // what an axle cannot do: a bolted one stays, a rocking one only tilts
    for(const a of X.A)if(a.k==='fix')for(const[i]of a.w)o[i]=0;else if(a.k==='pivot'&&a.w.length>1){const[[i],[j]]=a.w,d=(o[i]-o[j])/2;o[i]=d;o[j]=-d}},
  // a wheel in the space of the body
  wheelPose(i,s,steer){const X=this.T.axl,o=this.sg?.w,p=s.pv,sp=-(this._wh?this._wh.a:this.spin)/s.r;if(!X||!o)return M4.pose(...p,steer,sp,0);const a=X.A.find(q=>q.w.some(w=>w[0]===i));if(!STIFF[a.k]||a.w.length<2)return M4.pose(p[0],p[1]+o[i],p[2],steer,sp,0);const j=a.w.find(w=>w[0]!==i)[0],l=o[i],r=o[j],q=Math.sign(p[0]),th=Math.atan2((l-r)*q,2*a.x);return M4.mul(M4.pose(0,p[1]+(l+r)/2,p[2],0,0,th),M4.pose(p[0],0,0,steer,sp,0))},
  drawSprings(R,B){const o=this.sg?.w;if(this.T.axl&&o)layParts(this.T.axl,o,(k,M)=>R.add(suspDraw(k),M4.mul(B,M)))}
});
