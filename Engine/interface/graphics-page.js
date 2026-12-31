"use strict";
// GRAPHICS CONFIGURATION: one page with everything that decides how the game looks and how fast it is. Quality fills in all rows at once;
// changing a single row makes it Custom. Auto lets the graphics card decide how much detail there is (App.adapt in editor.js).
// GFX.f holds what is in force now; the rest of the game only reads that

const GSHD=['Off','Low','Medium','Full'],GDIST=['Low','Medium','High','Full'],G3=['Low','Medium','Full'],GQN=['Auto','Low','Medium','High','Custom'];
// what the qualities stand for
const GPRE=[{set:0,tex:2,det:3,dist:2,shd:0,gun:0,wind:0,amb:0,lens:0,marks:0,body:0},{set:0,tex:2,det:7,dist:3,shd:1,gun:1,wind:1,amb:1,lens:1,marks:0,body:0},{set:0,tex:2,det:10,dist:3,shd:3,gun:1,wind:1,amb:1,lens:1,marks:2,body:1}];
const GMAX={set:1,tex:2,det:10,dist:3,shd:3,gun:1,wind:1,amb:1,lens:1,marks:2,body:1},GDETS=[3,7,10],GSHDS=[1,2,3];
const GFX={s:null,f:null,
  clean(q){const o={q:Math.round(clamp(+q?.q||0,0,4)),v:{...GPRE[1]}};for(const k in GMAX){const v=q?.v?.[k];if(Number.isFinite(v))o.v[k]=clamp(Math.round(v),0,GMAX[k])}return o},
  load(){const g=LS.get('gfxp');if(g)this.s=this.clean(g);else{const l=LS.get('level')||0,t=LS.get('tex')||0;this.s={q:l>3?0:l,v:{...GPRE[l?l-1:2]}};if(l&&t){this.s.v.tex=t-1;this.name()}}this.eff();return this.s},
  save(){LS.set('gfxp',this.s)},
  // in Auto everything is on, and detail and shadows go with the level the card can draw
  eff(){const s=this.s,qi=A?.R?.qi||0;this.f=s.q===0?{...GPRE[2],tex:-1,det:GDETS[qi],shd:GSHDS[qi]}:s.q<4?{...GPRE[s.q-1]}:{...s.v};return this.f},
  lv(){return this.f.det<5?0:this.f.det<9?1:2},
  name(){const i=GPRE.findIndex(p=>Object.keys(p).every(k=>p[k]===this.s.v[k]));this.s.q=i<0?4:i+1},
  quality(i){this.s.q=i;if(i&&i<4)this.s.v={...GPRE[i-1]};this.apply()},
  put(k,v){if(!this.s.q){const f=this.f,t=LS.get('tex')||0;this.s.v={...f,tex:t?t-1:2}}else this.s.v={...this.f};this.s.v[k]=v;this.name();this.apply()},
  // a value that changes with Graphics Detail: given for Low, Medium and High, with everything in between
  k(a,b,c){const d=this.f.det;return d<=3?a*(.55+.15*d):d<=7?lerp(a,b,(d-3)/4):lerp(b,c,(d-7)/3)},
  // draw distance as a part of the longest one
  far(){return[.35,.55,.78,1][this.f.dist]},
  wnd(w){return this.f.wind?w:[w[0],w[1],0]},
  apply(first){const X=A,R=X.R,o=this.f||{};this.eff();const f=this.f;this.save();
    if(!first){X.auto=!this.s.q&&!R.compat;X.top=R.compat?0:wayTop();X.note='';if(!R.compat)LS.set('level',this.s.q?this.lv()+1:0);LS.del('soft');R.soft=false;LS.set('tex',f.tex+1);if(this.s.q)X.level(this.lv(),1);if(o.tex!==f.tex)X.setTex()}
    this.shadows();R.dMax=R.pD?[220,500,900][f.marks]:R.dMax;X.busy=2;X.pf=null},
  // the maps of the sun's shadows have a size of their own, whatever the level of detail is
  shadows(){const R=A.R;if(A.lv||!R.Q)return;const w=this.f.shd;if(R.shNow===w)return;const f=R.steps(R.qi,R.scale)[0];f();R.key={}}};
// which level the shadow maps are made for: 0 1 2
const shLevel=i=>GFX.f&&A?.R?Math.max(0,GFX.f.shd-1):i;
{const P=App.prototype,R=Renderer.prototype,{startPlay,stopPlay,shift,heavy,pkey}=P;
  P.startPlay=function(...a){const no=GFX.f?.set===1;if(!!this.R.noOwn!==no){this.R.noOwn=no;this.texSync?.()}return startPlay.apply(this,a)};
  P.stopPlay=function(...a){const r=stopPlay.apply(this,a);this.gpg=null;if(this.R.noOwn){this.R.noOwn=false;this.texSync?.();this.busy=2}return r};
  // the card decides in Auto; the rest follows
  P.shift=function(){const r=shift.call(this);if(!r&&GFX.f&&!this.lv){GFX.eff();GFX.shadows()}return r};
  P.heavy=function(i){const r=heavy.call(this,i);if(GFX.s?.q){const to=Math.min(this.top,Math.max(0,i-1));GFX.s.v={...GFX.f,det:GDETS[to]};GFX.name();GFX.eff();GFX.save();this.gd?.()}return r};
  const steps=R.steps;R.steps=function(i,sc){const L=steps.call(this,i,sc),f=L[0];L[0]=()=>{f();this.shNow=GFX.f?GFX.f.shd:-1};return L};
  const marks=R.marks;R.marks=function(){marks.call(this);if(GFX.f)this.dMax=[220,500,900][GFX.f.marks]};
  // ---- the rows
  P.gfxRows=function(d){const f=GFX.f,q=GFX.s.q,go=fn=>v=>{fn(v);d()},row=(n,...c)=>el('div',{cls:'gcr'},el('span',{textContent:n}),el('div',{cls:'gcc'},...c)),
      pick=(n,L,cur,fn)=>{const k=L.length,s=v=>()=>{this.gfk=n+v;fn((cur+v+k)%k)};return row(n,btn('\u25C0\uFE0E',s(-1),{cls:'gca','aria-label':n+': one back','data-k':n+-1}),el('output',{textContent:L[cur],'aria-label':n}),btn('\u25B6\uFE0E',s(1),{cls:'gca','aria-label':n+': one forward','data-k':n+1}))},
      yes=(n,k)=>{const s=segs(['Yes','No'],f[k]?0:1,go(i=>{this.gfk=n+i;GFX.put(k,i?0:1)}));s.setAttribute('aria-label',n);s.classList.add('gcy');[...s.children].forEach((b,i)=>b.dataset.k=n+i);return row(n,s)},put=k=>go(v=>GFX.put(k,v)),
      tx=f.tex<0?Math.max(0,TEXTURES.findIndex(t=>t[1]===this.R.texDir)):f.tex,det=go(v=>GFX.put('det',clamp(v,0,10)));
    const c=this.lv?this.lv.i:this.gq,sl=el('input',{type:'range',min:0,max:10,step:1,value:f.det,'aria-label':'Graphics Detail','data-k':'det',on:{change:e=>{this.gfk='det';det(+e.target.value)}}});
    setTimeout(()=>{const k=this.gfk;this.gfk=null;if(k)[...document.querySelectorAll('[data-k]')].find(e=>e.dataset.k===k)?.focus()},0);
    const RES=this.touchUI?RESOLUTIONS.slice(0,6):RESOLUTIONS;return[pick('Quality',q===4?GQN:GQN.slice(0,4),q,go(i=>GFX.quality(i))),pick('Resolution',RES.map(r=>r[0]),Math.max(0,RES.findIndex(r=>r[1]===this.R.res)),go(i=>this.setRes(RES[i][1]))),el('p',{role:'status',textContent:this.resNote||(this.R.res?this.play?FILMP.on&&!dxWay()?'Film draws '+this.R.W+' × '+this.R.H+' and builds a finished picture of '+this.R.cw+' × '+this.R.ch+' out of it, never more than your window can show. How much is drawn follows the speed of your graphics card. For exactly the chosen size: Picture, Simple.':'The whole picture is made with exactly this size and stretched to the window.':'In a mission the whole picture has exactly this size. The view here has as many pixels, in its own shape.':'Auto changes the size to keep the game smooth. Now '+this.R.W+' × '+this.R.H+'.')}),pick('Textures',['Original','Standard'],f.set,put('set')),pick('Texture Detail',G3,clamp(tx,0,2),put('tex')),
      row('Graphics Detail',btn('\u25C0\uFE0E',()=>{this.gfk='det-';det(f.det-1)},{cls:'gca','aria-label':'Less detail','data-k':'det-'}),sl,btn('\u25B6\uFE0E',()=>{this.gfk='det+';det(f.det+1)},{cls:'gca','aria-label':'More detail','data-k':'det+'})),
      pick('Draw Distance',GDIST,f.dist,put('dist')),pick('Shadows',GSHD,f.shd,put('shd')),yes('Gunfire Effects','gun'),yes('Wind','wind'),yes('Ambient Effects','amb'),yes('Lens Flare','lens'),pick('Marks and Blood',G3,f.marks,put('marks')),pick('Body Physics',['Low','Full'],f.body,put('body')),
      el('div',{cls:'row'},btn('Reset to Default Settings',()=>{GFX.quality(0);d()},{cls:'grow'})),
      el('p',{role:'status',textContent:(this.note?this.note+'. ':this.lv?'Changing the detail to '+QUAL[c].name+'. ':q===0?'Auto adds as much detail as your graphics card can draw smoothly. Now: '+QUAL[c].name+'. ':'')+(this.texNote?this.texNote+' ':'')+'Textures change when a mission loads.'})]};
  // ---- the page. back: where OK and Cancel lead to
  P.graphicsPage=function(back){const was=JSON.stringify(GFX.s),res0=this.R.res,o=el('div',{cls:'gcp'}),leave=()=>{this.gpg=null;this.gd=null;back()},cancel=()=>{if(this.R.res!==res0)this.setRes(res0);if(JSON.stringify(GFX.s)!==was){GFX.s=GFX.clean(JSON.parse(was));GFX.apply()}leave()};
    const page=()=>{const d=()=>o.replaceChildren(...this.gfxRows(d));this.gd=()=>{if(o.isConnected)d()};this.gpg=cancel;d();this.show(false,el('h2',{textContent:'Graphics Configuration'}),o,el('div',{cls:'row'},btn('OK',leave,{cls:'hot grow',id:'gcOK'}),btn('Cancel',cancel,{cls:'grow',id:'gcNo'}),btn('More settings',more,{cls:'grow'})))},
      more=()=>{this.gpg=page;this.gfxMore=1;try{this.show(false,el('h2',{textContent:'More settings'}),this.gfx(),el('div',{cls:'row'},btn('Back',page,{cls:'hot grow'})))}finally{this.gfxMore=0}};page()};
  // Escape inside the page goes one step back and not straight into the mission
  P.pkey=function(e){if(this.paused&&this.gpg&&(e.code==='Escape'||e.code==='KeyP')){this.gpg();return}return pkey.call(this,e)};
  GAME.screens.graphics=A=>A.graphicsPage(()=>GAME.open('title'));
  // ---- draw distance: things that would only be a few points high are left out first, large ones stay longer
  const draw=World.prototype.draw;World.prototype.draw=function(o){this.vdK=o.play&&GFX.f?GFX.far():1;return draw.call(this,o)}}
// ---- gunfire: flash, smoke, dust and casings of shots. Tracers and bullet holes stay
{const P=Play.prototype,{muzzleFx,shotFx,barrelSmoke,lifeStep,bleed,backblast}=P,gun=f=>function(...a){if(GFX.f&&!GFX.f.gun)return;return f.apply(this,a)};P.muzzleFx=gun(muzzleFx);P.shotFx=gun(shotFx);P.barrelSmoke=gun(barrelSmoke);P.backblast=gun(backblast);
  P.lifeStep=function(dt){if(GFX.f&&!GFX.f.amb)return;return lifeStep.call(this,dt)};
  const air0=air;air=function(...a){return GFX.f&&!GFX.f.amb?[]:air0(...a)};
  // ---- blood: a little mist on Low, drops on the ground behind the hit on Medium, and a pool under the body on Full
  const stain=(P_,x,z,s,k,y)=>{const w=P_.w,h=w.h(x,z),R=P_.R;if(!R.pD||w.water(x,z)>h||Math.abs(w.floor(x,z,(y??h)+.4)-h)>.08)return;R.mark2(x,h,z,rnd(6.28),(w.h(x+.4,z)-w.h(x-.4,z))/.8,(w.h(x,z+.4)-w.h(x,z-.4))/.8,k,s,P_.time)};
  P.bleed=function(k,d,n=1){const m=GFX.f?.marks??2;bleed.call(this,k,d,m?n:n*.4);if(m&&!LS.get('nomist')&&this.R.mark2)for(let i=m*2;i--;){const q=rnd(.35,1.9);stain(this,k[0]+d[0]*q+rnd(-.28,.28),k[2]+d[2]*q+rnd(-.28,.28),rnd(.05,.14),2,k[1]-1.2)}};
  P.pool=function(g){if(GFX.f?.marks!==2||LS.get('nomist')||!this.desk||!this.R.mark2)return;stain(this,g.x+rnd(-.12,.12),g.z+rnd(-.12,.12),rnd(.42,.62),3,g.y)};
  const S2=Guard2.prototype,st=S2.step;S2.step=function(dt){const r=st.call(this,dt);if(this.dead&&!this.pl_&&this.fall>=1&&!this.src&&this.G.time-this.died>1.4&&(!this.rag||this.rag.q>12)){this.pl_=1;this.G.pool(this)}return r}}
// the choices are read when the 3D view opens
{const at=setInterval(()=>{if(typeof A!=='undefined'&&A?.R?.Q){clearInterval(at);if(!GFX.s){GFX.load();const s=GFX.s;if(A.R.compat)A.auto=false;else if(s.q&&A.auto===false&&A.gq!==GFX.lv()&&!A.lv){}GFX.apply(1)}}},120)}
