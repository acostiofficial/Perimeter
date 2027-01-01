"use strict";
// THE SKY OF A STORM. In heavy snow, rain or dust you cannot see far, and what is left was one flat colour. Here dark clouds and bright veils race over the sky and through the air with
// the wind (stormAir in materials/shaders.js: every haze and the sky ask it, so land and sky always fit together), far lightning lights them up from inside, and at night snow makes the
// whole air brighter, as it really does
// how much of the view one metre of a rain or snow storm takes. Normal rain: you see about 450 m, a thunderstorm 330 m, extreme rain 190 m, an extreme blizzard 130 m, and in gusts still less
const stormFog=W=>Math.max(W.rain>0?.026*(1-Math.exp(-Math.pow(W.rain/2,1.3))):0,W.snow>0?.036*(1-Math.exp(-Math.pow(W.snow/2,1.3))):0),warmFog=f=>f*lerp(.60,.42,sstep(.004,.02,f));/* mist stays to be seen in warmth too, only thinner; thick fog lets more of it through */
const NVFOG=.95;
// weather that no sun gets through
const noSunW=W=>!!W&&(W.rain>=.9||W.snow>=1.6||(W.thunder||0)>1||W.dark>.6);
const stormOf=W=>W?Math.max(sstep(.7,2,W.snow||0),sstep(.9,1.9,W.rain||0),sstep(.4,1.6,W.dust||0)*.9,(W.thunder||0)>1?.85:0,(W.dark||0)*.80):0,stormy=W=>(W.thunder||0)>1||W.snow>1.6||W.rain>1.6||W.dust>1.5;
{const R=Renderer.prototype,{uni,begin,render}=R,mk=makeEnv;
  // which eyes you look with is known only here, after begin. Warmth comes through fog and snow far better than light, and night vision makes what is left of the light stronger
  R.render=function(S){if(!S.eyF&&!S.bg&&S.fogD!==0&&(S.tv||S.md===4)){S.eyF=1;const f=S.fogD??S.env.fogD,k=S.gK=S.md===4&&S.nvS!==undefined?sstep(.55,1,S.nvS):1;/* goggles on their way down do not change the weather */S.fogD=lerp(f,S.tv?warmFog(f):f*NVFOG,k)}return render.call(this,S)};
  R.begin=function(S){const w=S.wx||this.wld?.wx,E=S.env,t=S.time||0,dt=clamp(t-(this.stT??t),0,.2),q=E.wnd||[1,0,.2],v=.0035+.0125*Math.min(q[2],2.2);this.stT=t;const o=this.stO||(this.stO=[0,0]);o[0]-=q[0]*v*dt;o[1]-=q[1]*v*dt;if(!S.stF&&S.fogD!==0&&!S.bg){const k=sstep(.8,2,w?.snow||0)+sstep(.8,1.7,w?.dust||0)+sstep(.8,2.4,w?.rain||0)*.9;if(k>0){S.stF=1;/* the view opens and closes with the gusts */S.fogD=(S.fogD??E.fogD)*(1+((w?.dust||0)>.8?.85:.5)*Math.min(1,k)*sstep(.35,.75,lnoise(t*.16+4,9.1)*.7+lnoise(t*.55,3.3)*.3))}}this.stK_=S.bg||S.flat||S.fogD===0?0:stormOf(w);return begin.call(this,S)};
  R.uni=function(p,S,...a){uni.call(this,p,S,...a);const u=p.u;if(u.stm_){const o=this.stO||[0,0];this.gl.uniform4f(u.stm_,S.bg||S.flat||S.fogD===0?0:this.stK_||0,o[0],o[1],S.flash||0)}};
  // what a heavy snowfall does to the land. Whatever cover was chosen for the mission: while it snows this hard everything is white, no grass looks out, and loose snow blows over the ground.
  // At night snow throws the little light there is back and forth between ground and clouds, so the air is pale and not black
  makeEnv=function(M){const E=mk(M);if(E.stormN)return E;E.stormN=1;const W=wxOf(M),cv=Math.pow(.09,(M.mtv||0)/100),k=sstep(.7,1.9,W.snow||0),kn=E.night?Math.min(1,(W.snow||0)*.8):0;{const r=W.rain||0;if(r>0)E.mist=Math.max(E.mist||0,(.25+.95*sstep(.4,2.4,r))*cv)}
    if(k>0){E.snA=Math.max(E.snA||0,.95*k);if(k>.3)E.grass=.02;E.mist=Math.max(E.mist||0,.95*k*cv)}
    {const f=stormFog(W)*cv;if(f>(E.fogD||0)){E.fogD=f;E.fD=(E.fD||0)*(1-sstep(.003,.0085,f))}
      if(noSunW(W)){E.sunK=0;E.gold=0}
      // a storm is grey, never brown: the low sun hardly gets through
      const s=Math.max(sstep(.3,1.2,W.rain||0),sstep(.5,1.5,W.snow||0));if(s>0){const g=s*(E.night?.25:.82),t=[.95,1,1.07],D=(c,h)=>{const l=c[0]*.3+c[1]*.6+c[2]*.1;return c.map((v,q)=>lerp(v,l*t[q],h))};E.sunC=D(E.sunC,g*.8);E.skyC=D(E.skyC,g*.8);E.gndC=D(E.gndC,g*.6);E.zen=D(E.zen,g*.8);E.fogC=D(E.fogC,g);if(E.gold)E.gold*=1-.7*s;
        const all=(T,n)=>{for(let i=0;i+2<T.length;i+=n){const l=T[i]*.3+T[i+1]*.6+T[i+2]*.1;for(let q=0;q<3;q++)T[i+q]=lerp(T[i+q],l*t[q],g)}return T};if(E.fogS)E.fogS=all(Float32Array.from(E.fogS),3);if(E.air)all(E.air,4);E.sh9=skyLight(E)}}
    const m=(c,g)=>c.map(v=>v*g),a=(1+2.6*kn)*(1+.12*k),b=(1+4.2*kn)*(1+.18*k);if(a>1.001){E.skyC=m(E.skyC,a);E.gndC=m(E.gndC,a);E.zen=m(E.zen,b);E.fogC=m(E.fogC,b);if(E.fogS)E.fogS=Float32Array.from(E.fogS,v=>v*b);if(E.air){const T=E.air;for(let i=0;i<T.length;i+=4)for(let q=0;q<3;q++)T[i+q]*=b}E.sh9=skyLight(E)}return E}}
