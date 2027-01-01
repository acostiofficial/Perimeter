"use strict";
// THE WAY YOU SEE YOURSELF: through your own eyes or from behind (V), and which hand holds the weapon (H). Both are kept for the next game

// where the weapon stands in your view while you do not aim: sideways and up or down, -100 to 100
const GUNAT={get v(){if(!this.o){const q=LS.get('gunat')||{};this.o={s:clamp(+q.s||0,-100,100),u:clamp(+q.u||0,-100,100)}}return this.o},set(k,x){this.v[k]=x;LS.set('gunat',this.o)},
  // moves everything in your hands; nothing while you look through the sights, so the aim stays right
  move(P,h,pt){const q=this.v,R=P.R,k=1-sstep(0,1,P.p.z01||0);if(!q.s&&!q.u||k<=.001||!P.moG)return;const a=(q.s<0?.155:.07)*q.s/100*k,b=(q.u<0?.07:.055)*q.u/100*k,s=Math.sin(h),c=Math.cos(h),t=Math.sin(pt),d=[-c*a-s*t*b,Math.cos(pt)*b,s*a-c*t*b],go=M=>{M[12]+=d[0];M[13]+=d[1];M[14]+=d[2];return M},at=p=>p&&[p[0]+d[0],p[1]+d[1],p[2]+d[2]];
    for(const m of R.vm)for(let i=0;i<m.k;i++)go(m.f.subarray(i*20,i*20+16));P.moG=go(new Float32Array(P.moG));P.muz=at(P.muz);P.ejp=at(P.ejp);if(P.moSl?.M)P.moSl={...P.moSl,M:go(new Float32Array(P.moSl.M))}},
  rows(d){const q=this.v,say=(x,a,b)=>x?Math.abs(x)+' % '+(x<0?a:b):'As made',one=(n,k,a,b)=>{const t=el('span',{cls:'lv',textContent:say(q[k],a,b)});return el('label',{cls:'rg'},el('span',{cls:'grow',textContent:n}),el('input',{type:'range',min:-100,max:100,step:5,value:q[k],'aria-label':n,on:{input:e=>{const x=+e.target.value;this.set(k,x);t.textContent=say(x,a,b);window.perimeter.busy=2}}}),t)};
    return[el('h3',{textContent:'Place of the weapon'}),one('Sideways','s','to the middle','outwards'),one('Height','u','lower','higher'),q.s||q.u?btn('Place as made',()=>{this.set('s',0);this.set('u',0);d()}):null].filter(Boolean)}};
const LEFTY=()=>!!LS.get('lefty'),mirrorM=(M,o,r)=>{const q=new Float32Array(M);for(let i=0;i<16;i+=4){const x=q[i]-(i===12?o[0]:0),y=q[i+1]-(i===12?o[1]:0),z=q[i+2]-(i===12?o[2]:0),d=2*(x*r[0]+y*r[1]+z*r[2]);q[i]-=d*r[0];q[i+1]-=d*r[1];q[i+2]-=d*r[2]}return q},mirrorP=(p,o,r)=>{const d=2*((p[0]-o[0])*r[0]+(p[1]-o[1])*r[1]+(p[2]-o[2])*r[2]);return[p[0]-d*r[0],p[1]-d*r[1],p[2]-d*r[2]]};
// is a thing drawn the wrong way round, as in a mirror?
const turnedM=f=>!!f&&f[0]*(f[5]*f[10]-f[6]*f[9])-f[4]*(f[1]*f[10]-f[2]*f[9])+f[8]*(f[1]*f[6]-f[2]*f[5])<0;
// THE WEAPON ITSELF IS NEVER MIRRORED: it is only carried by the other hand. Turned over once along its own middle and once with the hand, it keeps its shape, its writing and the side its cartridges leave on. A: the middle it is turned over along
const realM=(M,o,r,A=M)=>{const l=Math.hypot(A[0],A[1],A[2])||1;return mirrorM(mirrorM(M,[A[12],A[13],A[14]],[A[0]/l,A[1]/l,A[2]/l]),o,r)},HANDK=['handR','handG','handP','handD','handV'];
{const P=Play.prototype,{arms}=P;
  // the hands are those of the right side seen in a mirror that stands in the middle of your view; the weapon goes with them
  P.arms=function(e,h,pt,port,b){arms.call(this,e,h,pt,port,b);const R=this.R;const cam=GUNS[this.p.gun].cam;if(!cam&&!this.nest)GUNAT.move(this,h,pt);R.vmL=this.lefty&&!cam;if(!this.lefty||cam||this.nest||!this.moG)return;const r=[Math.cos(h),0,-Math.sin(h)],X=this.app.X.gun,G=new Float32Array(this.moG),W=X[this.handOf()],hand=new Set(HANDK.map(k=>{const d=Object.getOwnPropertyDescriptor(X,k);return d&&'value'in d?d.value?.vm:null}).filter(Boolean)),own=new Set([W?.mag?.vm,W?.lever?.vm].filter(Boolean));
    // the magazine goes with the hand that holds it, everything else stays where it sits on the weapon
    for(const m of R.vm)for(let i=0;i<m.k;i++){const f=m.f.subarray(i*20,i*20+16);f.set(hand.has(m)?mirrorM(f,e,r):realM(f,e,r,own.has(m)?f:G))}
    const l=Math.hypot(G[0],G[1],G[2])||1,o=[G[12],G[13],G[14]],x=[G[0]/l,G[1]/l,G[2]/l];this.moG=realM(G,e,r);this.muz=mirrorP(mirrorP(this.muz,o,x),e,r);this.ejp=mirrorP(mirrorP(this.ejp,o,x),e,r);if(this.moSl?.M)this.moSl={...this.moSl,M:realM(this.moSl.M,e,r,G)}};
  Object.assign(P,{
    lefty:false,tp:false,
    viewKeep(){this.lefty=LEFTY();this.tp=!!LS.get('third')},
    swapHand(){this.lefty=!this.lefty;LS.set('lefty',this.lefty?1:0);this.fx('cloth');this.say(this.lefty?'Weapon in the left hand':'Weapon in the right hand',1.4)},
    swapView(){this.tp=!this.tp;LS.set('third',this.tp?1:0);this.tpD=0;this.fx('cloth',{v:.5});this.say(this.tp?'Seen from behind':'Through your own eyes',1.4)},
    // from behind? Not while you look through a scope or binoculars, drive, or fly a drone
    behind(){const p=this.p,g=GUNS[p.gun];return this.tp&&!this.uav&&!p.ride&&!p.dead&&!this.zip&&!this.nest&&!(g.scope&&p.z01>.38)&&!(p.b01>.3)&&!this.bino},
    // over the shoulder that holds the weapon. A wall behind you pushes the view closer
    backCam(h,pt){const p=this.p,w=this.w,s=this.lefty?1:-1,cp=Math.cos(pt),f=[Math.sin(h)*cp,Math.sin(pt),Math.cos(h)*cp],r=[Math.cos(h)*s,0,-Math.sin(h)*s],z=sstep(0,1,p.z01),c=[p.x,p.y+p.eye+(p.ld||0)*.4+.10,p.z],side=lerp(.52,.44,z),back=lerp(p.run>.3?2.9:2.45,1.25,z),fr=(a,d,m)=>Math.max(.05,w.ray(...a,...d,m+.25,3,{step:.25}).t-.22);
      const q=Math.min(side,fr(c,r,side)),o=[c[0]+r[0]*q,c[1],c[2]+r[2]*q],b=[-f[0],-f[1]+.05,-f[2]],l=Math.hypot(...b),d=[b[0]/l,b[1]/l,b[2]/l],m=Math.min(back,fr(o,d,back)),t=this.time,dt=clamp(t-(this.tpT??t),0,.1);this.tpT=t;this.tpD=this.tpD?m<this.tpD?m:lerp(this.tpD,m,1-Math.exp(-dt*7)):m;const e=[o[0]+d[0]*this.tpD,o[1]+d[1]*this.tpD,o[2]+d[2]*this.tpD];e[1]=Math.max(e[1],w.h(e[0],e[2])+.22);return{e,f,h,q:pt}},
    // the round goes to the spot under the cross, also when you see yourself from the side
    shotDir(){const a=this.aimDir();if(!this.behind())return a;const p=this.p,c=this.backCam(a[0],a[1]),f=c.f,e=[p.x,p.y+p.eye,p.z],s=Math.max(0,(e[0]-c.e[0])*f[0]+(e[1]-c.e[1])*f[1]+(e[2]-c.e[2])*f[2])+.35,o=[c.e[0]+f[0]*s,c.e[1]+f[1]*s,c.e[2]+f[2]*s];let t=this.w.ray(...o,...f,300,4).t;for(const g of this.guards){if(g.dead)continue;const q=(g.x-o[0])*f[0]+(g.z-o[2])*f[2],d=q/Math.max(1e-6,f[0]*f[0]+f[2]*f[2]);if(d>0&&d<t&&Math.hypot(o[0]+f[0]*d-g.x,o[2]+f[2]*d-g.z)<.4){const y=o[1]+f[1]*d-g.y;if(y>0&&y<1.95)t=d}}
      if(t<1.6)return a;const d=v3.norm([o[0]+f[0]*t-e[0],o[1]+f[1]*t-e[1],o[2]+f[2]*t-e[2]]);return[Math.atan2(d[0],d[2]),Math.asin(clamp(d[1],-1,1))]},
    // your body, mirrored when the weapon is in the left hand
    meDraw(h,S,W,q){if(this.lefty){const o=[q.x,0,q.z],r=[Math.cos(q.h),0,-Math.sin(q.h)],R=h,g=W[q.gun]||W.ak,gun=new Set([g.body,g.mag,g.slide,g.bolt,g.pump,g.lever,g.sight,...(q.kit||[])].filter(Boolean));h={add:(m,M,t)=>R.add(m,gun.has(m)?realM(M,o,r):mirrorM(M,o,r),t)}}drawSoldier2(h,S,W,q)},
    drawMe(R,X,pt){const q=this.ownBody(pt);if(!q)return;const nv=(this.nvK||0)>.5;q.nv=nv;q.kit=this.gunKit(q.gun);q.gt=this.camoT(q.gun);{const g=X.gun[q.gun];if(g?.mz)q.mzz=this.muzOf(q.gun,g)}const L=this.lefty?R.flip:R.list;R.heat=1;this.meDraw({add:(m,M,t)=>R.add(m,M,t,L)},X.hero,X.gun,q);R.heat=0;const o=[q.x,0,q.z],r=[Math.cos(q.h),0,-Math.sin(q.h)];this.muz=q.muz?this.lefty?mirrorP(q.muz,o,r):q.muz:null;this.ejp=this.muz?[lerp(this.muz[0],p_(this)[0],.6),lerp(this.muz[1],p_(this)[1],.6),lerp(this.muz[2],p_(this)[2],.6)]:null;this.moG=null;this.moSl=null}
  });}
const p_=P=>[P.p.x,P.p.y+P.p.eye-.15,P.p.z];
{const A=App.prototype,{pkey}=A;
  A.pkey=function(e){const P=this.play;if(P&&!this.paused&&!e.repeat&&!P.map&&!P.p.dead&&P.state==='run'&&!e.ctrlKey&&!e.metaKey&&!P.uav&&!P.p.ride&&!P.zip){if(e.code==='KeyV'){P.swapView();return}if(e.code==='KeyH'){P.swapHand();return}}return pkey.call(this,e)};
  // the same two choices in the pause menu and in the builder
  A.viewRows=function(d){const P=this.play;return[...(P||GAMEONLY?[]:[el('h3',{textContent:'Your view'+(this.touchUI?'':' (V)')}),segs(['Through your eyes','From behind'],LS.get('third')?1:0,i=>{LS.set('third',i);if(P)P.viewKeep();this.pf=null;d()})]),el('h3',{textContent:'Hand that holds the weapon'+(this.touchUI?'':' (H)')}),segs(['Right','Left'],LEFTY()?1:0,i=>{LS.set('lefty',i);if(P)P.viewKeep();this.pf=null;d()}),...GUNAT.rows(d)]}}
