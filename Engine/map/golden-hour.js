"use strict";
// GOLDEN HOUR: the light of a drive at sunset. The sun stands five degrees high, gold runs through haze and leaves, shade is dark and cool, the sky goes from apricot at the
// horizon to a pale mauve above, and dry asphalt shines towards the sun. A mission that is only set to Day or Dusk is played in this light, in every season and
// every weather: rain, snow, fog and dust go on, and the sun shines through under the clouds. Night and an hour that was chosen stay. When a chosen hour has a low sun it gets the same colours. Graphics: Light
const GOLD={get on(){if(this.v===undefined)this.v=LS.get('golden')!==0;return this.v},set on(v){this.v=!!v;LS.set('golden',v?1:0)},el:6.5,hr:{}};
const goldFair=W=>!W.rain&&!W.snow&&!W.dust&&!(W.grey>.4)&&!(W.thunder>0);
const GOLDSKY=new WeakMap(),goldWx=W=>{if(goldFair(W))return W;let q=GOLDSKY.get(W);if(!q)GOLDSKY.set(W,q={...W,gold_:1,sun:Math.max(W.sun,.40),cloud:Math.min(W.cloud,.84),grey:W.dust?Math.min(W.grey,.6):Math.min(W.grey,.86),fog:W.fog*(W.fog>.01?.75:.85)});return q};
goldSky=(M,W)=>GOLD.on&&!noSunW(W)&&M.time!==2&&M.hr!=null&&elevOf(M.theme,M.hr)<15&&elevOf(M.theme,M.hr)>-1?goldWx(W):W;
const goldTime=M=>{if(!GOLD.on||M.theme===0&&M.time===0||M.hr!=null||M.flow||M.time===2||stormy(wxOf(M))||noSunW(wxOf(M)))return M;const h=GOLD.hr[M.theme]??(GOLD.hr[M.theme]=hourAt(M.theme,GOLD.el));return{...M,hr:h,time:kindAt(M.theme,h),mist:M.mist||(goldFair(wxOf(M))?16:0)}};
const GOLDGRADE=gradeOf({te:-.16,ti:.10,co:1.13,sa:.90,es:-.74,em:-.12,eh:.34,ol:.14,sh:[.84,.99,1.24],mi:[1.0,1,1.0],hi:[1.045,1,.93],lf:-.9});
{let W0=null;const mk=makeEnv,nat=naturalLight,gs=gradeOfSky,L=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
  makeEnv=function(M){const q=goldTime(M),w=W0;W0=wxOf(q);try{return mk(q)}finally{W0=w}};
  // the opposite of the natural light at a low sun: shade is not filled up, so what the sun touches glows
  naturalLight=function(E){const bad=W0&&!goldFair(W0),k=GOLD.on&&W0&&!E.night&&E.sunK>0?sstep(17,9,E.elv)*sstep(-3,1.2,E.elv):0;E.gold=k;if(!(k>0))return nat(E);if(k<.98){const e=E.exp;nat(E);E.exp=lerp(E.exp,e,k)}E.nat_=1;const m=(c,t)=>c.map((v,i)=>v*lerp(1,t[i],k));
    if(bad&&!W0.dust){E.gold=k*.30;E.sunC=m(E.sunC,[1.15,1.06,.98]);E.skyC=m(E.skyC,[.84,.94,1.06]);E.gndC=m(E.gndC,[.80,.86,.90]);E.zen=m(E.zen,[.86,.95,1.05]);E.fogC=m(E.fogC,[.92,1.0,1.08]);if(E.fogS){const T=[[1.18,1.08,.98],[.92,1.0,1.10],[.76,.88,1.04]],F=Float32Array.from(E.fogS);for(let j=0;j<F.length/3;j++){const o=j*3,l=F[o]*.3+F[o+1]*.6+F[o+2]*.1,g=[.10,.62,.78][j%3];for(let q=0;q<3;q++)F[o+q]=lerp(F[o+q],lerp(F[o+q],l,g)*T[j%3][q],k)}E.fogS=F}if(E.air){const T=E.air;for(let i=0;i<T.length;i+=4){const u=(i/4)%LW/(LW-1),t=sstep(3,18,(i/4/LW)|0),l=T[i]*.3+T[i+1]*.6+T[i+2]*.1,g=lerp(lerp(.12,.70,sstep(.15,.6,u)),.72,t),c=[lerp(1.02,.90,t),1,lerp(1.0,1.10,t)];for(let q=0;q<3;q++)T[i+q]=lerp(T[i+q],lerp(T[i+q],l,g)*c[q]*1.18,k)}}return}
    E.sunC=m(E.sunC,[1.45,1.30,1.12]);E.skyC=m(E.skyC,[.62,.72,.92]);E.gndC=m(E.gndC,[.66,.62,.58]);E.zen=m(E.zen,[1.18,1.02,.98]);E.fogC=m(E.fogC,[1.30,1.16,1.02]);
    // the haze itself: gold towards the sun, dusty mauve away from it
    if(E.fogS){const T=[[1.75,1.48,1.12],[1.35,1.18,1.02],[1.0,.98,1.06]],F=Float32Array.from(E.fogS);for(let i=0;i<F.length;i++)F[i]*=lerp(1,T[(i/3|0)%3][i%3],k);E.fogS=F}
    // the sky keeps its light: apricot at the horizon, rosy above it, a pale mauve at the top. The table goes from the horizon upwards, LW points in a row
    if(E.air){const T=E.air;for(let i=0;i<T.length;i+=4){const l=T[i]*.2126+T[i+1]*.7152+T[i+2]*.0722,t=sstep(5,20,(i/4/LW)|0),c=[lerp(1.36,1.21,t),lerp(1.05,1.0,t),lerp(.70,.92,t)];for(let q=0;q<3;q++)T[i+q]=lerp(T[i+q],lerp(T[i+q],l,.12)*c[q]*2.7,k)}}
    E.vh*=1+.7*k;E.fogD*=1+.35*k;E.exp*=lerp(1,1.02,k)};
  gradeOfSky=function(M,W,E){const g=gs(M,W,E);return E.gold>0?gradeMix(g,GOLDGRADE,.82*E.gold):g};
  // glow, haze, darker corners and the long blue line of the sun
  const R=Renderer.prototype,{natK}=R;R.natK=function(S){const n=natK.call(this,S),g=S.env?.gold||0;if(g>0&&n.on){n.bl*=1+.75*g;n.th=n.th.map(v=>v*lerp(1,.82,g));n.vg*=1+.55*g;n.hz*=1+.10*g;n.gold=g}return n};
  // sunbeams in full, as long as nothing was chosen, and more blur at the sides while you drive
  const{moStr,airPlan}=R;R.moStr=function(){const v=moStr.call(this);return v===1&&typeof A!=='undefined'&&A?.play?.p?.ride&&!A.play.p.ride.fly?2:v};
  if(airPlan)R.airPlan=function(S){if(LS.get('airk')==null){const w=S.env?.gold>.5?2:1;if(this.aK!==w)this.aK=w}return airPlan.call(this,S)};
  // Graphics: the row
  const{gfxRows}=App.prototype;App.prototype.gfxRows=function(d){const o=gfxRows.call(this,d),n='Light',s=segs(['Golden hour','As in the mission'],GOLD.on?0:1,i=>{GOLD.on=!i;this.w.setEnv();this.busy=2;this.pf=null;d()});s.setAttribute('aria-label',n);s.classList.add('gcy');o.splice(3,0,el('div',{cls:'gcr'},el('span',{textContent:n}),el('div',{cls:'gcc'},s)));return o}}
// a scene to press in the mission panel
SCENES.unshift(['Golden drive',{keep:1,e:6.5,mist:28}]);
