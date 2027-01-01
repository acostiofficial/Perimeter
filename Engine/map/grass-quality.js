"use strict";
// HOW MUCH GRASS (Graphics Configuration: Grass). Half: about half of the blades, a little broader, so the ground looks just as green. Low: a quarter, only near you. Off: none
const GRASSQ={N:['Off','Low','Half','Full'],/* how many tufts, how far, how broad, how many blades in each */K:[null,[.95,.68,1.10,.56],[1,.90,1.04,.80],[1,1,1,1]],/* DirectX and OpenGL have a choice of their own, and begin without grass: the card has stopped there while it was drawing it */get key(){return otherWay()?'grassq2':'grassq'},get i(){const k=this.key;if(this.k!==k){this.k=k;const v=LS.get(k);this.v=v==null?otherWay()?0:matchMedia('(pointer:coarse)').matches&&LITE.on?1:2:Math.round(clamp(+v||0,0,3))}return this.v},set i(v){this.k=this.key;this.v=v;LS.set(this.k,v)}};
{const W=World.prototype,{grass}=W,Q=TFQ.map(q=>[...q]);W.grass=function(o){const k=GRASSQ.K[GRASSQ.i];if(!k){this.R.tf_=null;return}
    // the distance is lowered before the squares are looked through, so fewer of them are made as well
    TFQ.forEach((q,i)=>q[0]=Q[i][0]*k[1]);try{grass.call(this,o)}finally{TFQ.forEach((q,i)=>q[0]=Q[i][0])}const q=o.lo?null:this.R.tf_;if(q){q.dens*=k[0];q.wide=k[2];q.blades=k[3]}};
  // THE GROUND UNDER IT is green too, in the colour of the blades at their foot: short grass, moss and shade, no bare earth between the tufts
  // the colours of the meadow in the order of THEMES: green, gold, how much of the land is golden. What you see from some way off, in full light
  const PAL={0:[[.078,.138,.023],[.215,.176,.060],.13],3:[[.080,.150,.025],[.182,.176,.052],.06],4:[[.088,.114,.028],[.285,.176,.054],.60]};
  const R=Renderer.prototype,{uni}=R;R.uni=function(p,S,...a){uni.call(this,p,S,...a);const u=p.u,E=S.env;if(u.trf_||u.tfT||u.trg_){const gl=this.gl,w=this.wld,q=w&&GRASSQ.i>0&&THEMES[w.M.theme].kind===0&&E.g3&&PAL[w.M.theme],m=1-.20*(E.wet||0),k=q?clamp(E.grass,0,1)*.92:0,G=q?q[0].map(v=>v*m):[0,0,0],Y=q?q[1].map(v=>v*m):[0,0,0];
      // the ground makes its colour a little lighter with the distance (GROUND in materials/shaders.js), here that is taken off again
      if(u.trf_)gl.uniform4f(u.trf_,...G.map(v=>v/1.70),k);if(u.trg_)gl.uniform4f(u.trg_,...Y.map(v=>v/1.70),q?q[2]:0);if(u.tfT)gl.uniform4f(u.tfT,...G,q?1:0);if(u.tfY)gl.uniform4f(u.tfY,...Y,q?q[2]:0)}
    // a low golden sun on the steel in your hands: bright, but not white
    if(a[1]&&E.gold>0&&u.sunC)this.gl.uniform3fv(u.sunC,E.sunC.map(v=>v*(1-.55*E.gold)))};
  const A_=App.prototype,{gfxRows}=A_;A_.gfxRows=function(d){const o=gfxRows.call(this,d),n='Grass',s=segs(GRASSQ.N,GRASSQ.i,i=>{GRASSQ.i=i;this.busy=2;this.pf=null;d()});s.setAttribute('aria-label',n);s.classList.add('gcy');const at=o.findIndex(e=>e.textContent?.startsWith('Draw Distance'));o.splice(at<0?4:at,0,...(otherWay()?[el('p',{textContent:'Off at first with DirectX and OpenGL, because the graphics card stopped there while it was drawing grass. Vulkan is not affected.'})]:[]),el('div',{cls:'gcr'},el('span',{textContent:n}),el('div',{cls:'gcc'},s)));return o}}

// FRESH GREENS in spring and summer: the film colours take a third out of every green and turn it towards yellow; here greens keep nearly all of theirs. Autumn keeps a part of it
{const f=gradeOfSky;gradeOfSky=function(M,W,E){const g=f(M,W,E),k=THEMES[M.theme].kind!==0||E.night?0:M.theme===4?.3:1;return k?{...g,gn:(g.gn||0)+.20*k,gh:(g.gh||0)+.20*k}:g}}
