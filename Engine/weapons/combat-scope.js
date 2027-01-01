"use strict";
// THE CLOSE COMBAT SCOPE: a short round scope with a red dot. Only what lies in its glass is magnified (1.5 to 4 times, the wheel changes it), the world around it stays as it is, and you see the weapon and your hands all the time.
// It fits on eight weapons and is chosen like any other scope: in the Builder at the Player start ("Set up"), or in the game with X. The glass is a second small view of the world, drawn into a square picture and laid
// over the lens in the last step (glass_ in materials/shaders.js). Where it sits on each weapon: PIPM in weapons/scopes.js
SCROSS.dot='<g class="i"><circle r="1.7"/></g>';

function combatScope(m,gun){const P=PIPM[gun],z=P.z,b=P.b,y=b+PIPH,R=.0245,C=0x2a2c2f,D=0x303337,G={mt:MT.GUN};
  if(P.side)svdMount(m,y,z-.053,z+.062);if(P.rail)rail(m,z-.062,z+.075,b-.0088);
  // the tube: a thick ring at the back, a slimmer middle, a thicker bell in front with a small hood on top
  tubeZ(m,[[z,PIPG*1.03],[z+.0004,R*.95],[z+.002,R],[z+.0105,R],[z+.012,R*.94],[z+.040,R*.94],[z+.044,R*1.05],[z+.062,R*1.05],[z+.0635,R*1.02],[z+.0637,PIPG*1.08]],{y,seg:52,col:C,cap:0});
  // inside it is dull black and open from end to end: the glass is clear, without any reflection, and you see the world through it
  m.use(0x050506,G);for(let i=0;i<44;i++){const a=i/44*6.28318,c=(i+1)/44*6.28318,p=(t,r,v)=>[Math.cos(t)*r,y+Math.sin(t)*r,v],n=t=>[-Math.cos(t),-Math.sin(t),0];m.face([p(a,PIPG*1.03,z),p(c,PIPG*1.03,z),p(c,PIPG*1.08,z+.0637),p(a,PIPG*1.08,z+.0637)],[n(a),n(c),n(c),n(a)],0x050506)}
  /* its glass mirrors while you do not aim (weapons/lens-world.js) */if(!Mesh.lod)lens(m,y,z+.0052,PIPG*1.035,-1,.0026);
  for(const q of[z+.0038,z+.0080])tubeZ(m,[[q,R*1.004],[q+.0008,R*1.012],[q+.0016,R*1.004]],{y,seg:52,col:0x0f1011,cap:0});
  m.box(-.0110,y+R*.96,z+.0455,.0110,y+R*1.05+.0028,z+.0605,C,{mt:MT.GUN,bv:.0016});for(const q of[-1,1])m.box(q*.0062-.0009,y+R*1.05+.0024,z+.050,q*.0062+.0009,y+R*1.05+.0034,z+.056,0xc9cac2,{mt:MT.PAINT,bv:0});
  // two low knobs with their marks, and the cap over the battery
  gripRing(m,[0,y+R*.90,z+.025],1,.0085,.0080,.0088,30,C);lid(m,[0,y+R*.90+.0085,z+.025],1,1,.0080,C);m.box(-.0045,y+R*.90+.0091,z+.0244,.0045,y+R*.90+.0099,z+.0256,0x060607,{mt:MT.POLY,bv:0});
  gripRing(m,[-R*.90-.0085,y,z+.025],0,.0085,.0080,.0088,30,C);lid(m,[-R*.90-.0085,y,z+.025],0,-1,.0080,C);
  m.tube([[R*.86,y,z+.026],[R*.90+.0060,y,z+.026]],.0112,30,C,{mt:MT.GUN,cap:0});gripRing(m,[R*.90+.0055,y,z+.026],0,.0050,.0098,.0108,36,D);lid(m,[R*.90+.0105,y,z+.026],0,1,.0098,D);
  // the foot on the rail with its clamp
  m.extrude([[z+.008,y-R*.89],[z+.052,y-R*.89],[z+.056,b+.010],[z+.058,b+.002],[z+.058,b-.004],[z+.004,b-.004],[z+.004,b+.002],[z+.006,b+.010]],-.0095,.0095,.0014,D,G);m.box(-.0142,b-.0066,z+.006,.0142,b+.0020,z+.056,D,{mt:MT.GUN,bv:.0016});
  for(const q of[z+.017,z+.045]){m.tube([[.0138,b-.0022,q],[.0186,b-.0022,q]],.0042,6,0x3a3c3e,{mt:MT.STEEL,cap:.1});screw(m,[-.0142,b-.0022,q],0,-1,.0030)}
  // behind it a second lens in its ring, folded down flat out of the way
  const f=z-.033,h=b+.0045,N=44,ro=.0205,ri=.0160,ring=(r0,h0,r1,h1,n0,n1,col,mt)=>{m.use(col,{mt});for(let i=0;i<N;i++){const a=i/N*6.28318,c=(i+1)/N*6.28318,p=(t,r,v)=>[Math.sin(t)*r,h+v,f+Math.cos(t)*r],n=(t,q)=>v3.norm([Math.sin(t)*q[0],q[1],Math.cos(t)*q[0]]);m.face([p(a,r0,h0),p(c,r0,h0),p(c,r1,h1),p(a,r1,h1)],[n(a,n0),n(c,n0),n(c,n1),n(a,n1)],col)}};
  ring(ro,0,ro,.0085,[1,0],[1,0],C,MT.GUN);ring(ro,.0085,ro-.0014,.0100,[1,.3],[.3,1],C,MT.GUN);ring(ro-.0014,.0100,ri+.0006,.0100,[0,1],[0,1],C,MT.GUN);ring(ri+.0006,.0100,ri,0,[-1,.2],[-1,0],0x0a0b0c,MT.GUN);/* its glass is clear too */
  m.box(-.0100,b-.0040,f-.010,.0100,h+.0006,z+.006,D,{mt:MT.GUN,bv:.0014});m.tube([[-.0115,b+.0050,z-.0075],[.0115,b+.0050,z-.0075]],.0036,14,0x3a3c3e,{mt:MT.STEEL,cap:.2});for(const s of[-1,1])m.box(s*.0215-.0022,h+.0010,f-.006,s*.0215+.0022,h+.0076,f+.006,D,{mt:MT.GUN,bv:.001})}

// ==== THE GLASS
{const GL=512,R=Renderer.prototype,{aroundSee,heatU,small}=R,basis=V=>[V[0],V[4],V[8],V[1],V[5],V[9],V[2],V[6],V[10]];
  // the small view. S.glass: how wide it is, and what to draw in it. It is new in every picture; when there is little time, in every second one, and in between it is moved along with your head
  R.glassSee=function(S){const o=S.glass;if(!o||this.gpBad||S.thN||S.bg)return;const gl=this.gl,W=this.gp_||(this.gp_={s:{all:[]},n:0}),t=performance.now(),w=this.qi?GL:384;W.n++;
    const V_=this.V,still=W.C&&W.e&&Math.acos(clamp(W.C[6]*V_[2]+W.C[7]*V_[6]+W.C[8]*V_[10],-1,1))<o.tan*.03&&Math.hypot(S.eye[0]-W.e[0],S.eye[1]-W.e[1],S.eye[2]-W.e[2])<.04&&t-W.at<90;if(still&&W.ok&&W.odd!==W.n-1&&(KEEP.live()&&KEEP.k>=3||(W.ms||0)>7)&&Math.abs(W.tan/o.tan-1)<.12){W.odd=W.n;return}
    if(!W.o||W.o.w!==w){if(W.o){gl.deleteTexture(W.o.t);gl.deleteFramebuffer(W.o.f);if(W.o.d)gl.deleteTexture(W.o.d)}W.o=this.target(W.s,w,w,this.hdr?gl.RGBA16F:gl.RGBA8,this.hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,true)}
    const e=S.eye,P=this.small(Object.assign({},S,{glassN:1,fogD:o.fog,parts:(S.parts||[]).filter(q=>Math.hypot(q.x-e[0],q.y-e[1],q.z-e[2])>1.5)}),W.o,o.tan,1,o.put);if(!P){this.gpBad=1;W.ok=0;console.warn('The glass of the scope:',this.smWhy);return}W.ok=1;W.tan=o.tan;W.C=basis(this.V);W.e=[...S.eye];W.at=t;W.ms=(W.ms||performance.now()-t)*.8+(performance.now()-t)*.2};
  R.aroundSee=function(S){aroundSee.call(this,S);this.glassSee(S)};
  // smoke, blood, sparks and tracers are seen in it too
  R.glassParts=function(S,to,oN){const gl=this.gl;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);this.oN=oN;if(oN&&!S.xray)this.overlay(1.6);this.pts.draw(S,to)};
  // where the glass is in the picture now, for the last step
  R.heatU=function(u,S,T){heatU.call(this,u,S,T);if(!u.pi2)return;const gl=this.gl,g=this.pipN,W=this.gp_,on=g&&W?.ok&&!S.view&&!S.bg&&!S.tv&&g.a>0;if(!on){gl.uniform4f(u.pi2,0,1,1,1);return}
    const A=W.C,V=this.V,d=[-V[2],-V[6],-V[10]],fz=-(d[0]*A[6]+d[1]*A[7]+d[2]*A[8]),dx=(d[0]*A[0]+d[1]*A[1]+d[2]*A[2])/fz/W.tan,dy=(d[0]*A[3]+d[1]*A[4]+d[2]*A[5])/fz/W.tan;
    gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,W.o.t);gl.uniform1i(u.LV,8);gl.activeTexture(gl.TEXTURE0);gl.uniform4f(u.pip,g.x,g.y,g.r,g.dot);gl.uniform4f(u.pi2,g.a,this.asp||this.W/this.H,g.tan/W.tan,W.o.w);gl.uniform4f(u.pi3,dx,dy,g.ex,g.ey)};
  const P=Play.prototype,{arms,draw,seenIn}=P;
  P.arms=function(e,h,pt,port,b){const r=arms.call(this,e,h,pt,port,b),p=this.p,g=GUNS[p.gun],m=PIPM[p.gun],R=this.R,a=g?.pip&&m&&!R.gpBad?sstep(.70,.96,p.z01)*(p.rel>0?0:1):0;if(!(a>0)||!this.moG)return r;
    const c=mpt(this.moG,[0,m.b+PIPH,m.z+PIPB]),V=R.V,d=[c[0]-e[0],c[1]-e[1],c[2]-e[2]],x=d[0]*V[0]+d[1]*V[4]+d[2]*V[8],y=d[0]*V[1]+d[1]*V[5]+d[2]*V[9],z=-(d[0]*V[2]+d[1]*V[6]+d[2]*V[10]);if(z<.05)return r;const t=Math.tan((port?1.3:.86)/2),q=PIPG/(z*t);
    // how wide the world is in the glass: as large as it looks without any scope, times the zoom
    R.pipN={a,x:x/(z*t*(R.asp||R.W/R.H)),y:y/(z*t),r:q,tan:q*Math.tan((port?1.25:1.05)/2)/g.pip,dot:clamp(.030+.004*g.pip,.034,.05),ex:clamp(-p.sx*1.3,-.3,.3),ey:clamp(p.sy*1.3+p.kick*.05,-.3,.3)};return r};
  P.draw=function(...a){this.R.pipN=null;/* a computer that cannot draw the glass: then the whole view comes closer */if(this.R.gpBad)for(const g in PIPM)if(GUNS[g].pip)GUNS[g].zoom=GUNS[g].pip;return draw.apply(this,a)};
  P.seenIn=function(S,e,...a){const r=seenIn.call(this,S,e,...a),R=this.R,n=R.pipN;if(!n)return r;const w=this.w,X=this.app.X,k=.5792/n.tan;
    /* its glass takes a part of the haze away, and nothing is drawn that lies behind the haze */const E=S.env,fog=(S.fogD??E.fogD)*.55,end=R.sightOf({fogD:fog},e[1]);S.glass={tan:n.tan*1.05,fog,put:()=>{w.mirrorView({eye:e,focus:S.focus,shR:46,turf:.72,far:Math.min(clamp(110*k,260,900),Math.max(80,end*1.1)),far_:R.far_,zf:clamp(.8*k,1.4,4)});const h=R.heat;R.heat=0;try{for(const q of this.guards){const d=Math.hypot(q.x-e[0],q.z-e[2]);if(d<clamp(60*k,120,700)&&R.sees(q.x,q.y+1,q.z,1.6)){const near=d*n.tan<3.2;drawSoldier2(R,near?X.body:X.bodyLo,near?X.gun:X.gunLo,q)}}this.items()}finally{R.heat=h}}};return r};
  // the more it magnifies, the slower the view turns while you aim
  P.glassK=function(){const p=this.p,g=GUNS[p.gun];return g?.pip&&!p.ride&&!this.uav?lerp(1,clamp(1.55/g.pip,.38,1),clamp(p.z01,0,1)):1};
  // in the speed display while you aim: how long the glass took
  const A=App.prototype,{perfTick}=A;A.perfTick=function(ms){const o=$('perfMonitor'),b=this.perf?.at;perfTick.call(this,ms);if(!o.hidden&&this.perf?.at!==b&&o.textContent&&this.play&&this.R.pipN)o.textContent+=' \u00B7 glass '+(this.R.gpBad?'failed: '+this.R.smWhy:(this.R.gp_?.ms||0).toFixed(1)+' ms')}}

// ---- in the Builder: a weapon with iron sights or with this scope (weapons/gun-setup.js)
const sightPic=s=>s.none?'<svg viewBox="-100 -100 200 200"><path d="M-46 62V8H-20V30H20V8H46V62Z" fill="#dfe6df"/><rect x="-6" y="-2" width="12" height="40" fill="#8fa39a"/></svg>':'<svg viewBox="-100 -100 200 200"><circle cy="-8" r="62" fill="#9fb8ac" stroke="#dfe6df" stroke-width="13"/><path d="M-30 78L-24 56H24L30 78Z" fill="#dfe6df"/><circle cy="-8" r="6" fill="#ff2a1a"/></svg>';
function sightRows(g,t,put){const now=t.s||SFIRST[g][0];return[el('h3',{textContent:'Sight on the '+GUNS[g].name}),el('div',{cls:'scps',role:'group'},...scopesFor(g).map(q=>{const b=btn('',()=>put({s:q.id}),{'aria-pressed':String(q.id===now),'aria-label':q.name}),p=document.createElement('span');p.innerHTML=sightPic(q);b.replaceChildren(p,document.createTextNode(q.name));return b})),
  el('p',{textContent:now==='close'?'Only the glass is magnified, everything around it stays as it is. Hold the right mouse button to aim. The wheel changes the zoom from 1.5 to 4 times.':'You aim over the sights of the weapon itself.'}),segs(['X changes the sight in the game','Only this one'],t.x?1:0,i=>put({x:i}))]}
