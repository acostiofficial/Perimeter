"use strict";
// STORM CLOUDS WITHOUT RAIN (summer: Storm clouds). High, heavy clouds close over you, slate blue and nearly black underneath, a pale strip of light stays over the horizon, the wind gets up and far away there is
// lightning; not one drop falls. AND THE WEATHER CHANGES WHILE THE MISSION GOES ON, as the day in map/day-weather.js says. It uses the slow change of map/changing-weather.js; the mission itself stays as it is
{const mk=makeEnv,gs=gradeOfSky;
  makeEnv=function(M){const E=mk(M);if(E.darkN)return E;E.darkN=1;if(!wxOf(M).dark||!E.air)return E;const n=E.night?.45:1,lum=(c,i=0)=>c[i]*.3+c[i+1]*.6+c[i+2]*.1,slate=[.80,.98,1.30],T=E.air=Float32Array.from(E.air),to=(c,f,h)=>{const l=lum(c);return c.map((v,q)=>lerp(v,l*slate[q],h)*f)};
    // over the horizon the light of the open sky far away comes in under the clouds; above it is dark
    for(let j=0;j<LH;j++){const y=(j/(LH-1))**2,f=lerp(1,lerp(.86,.24,1-Math.exp(-y*7)),n);for(let i=0;i<LW;i++){const p=(j*LW+i)*4,l=lum(T,p),h=.35+.35*(1-Math.exp(-y*9));for(let q=0;q<3;q++)T[p+q]=lerp(T[p+q],l*slate[q],h)*f}}
    const g=v=>lerp(1,v,n);E.zen=to(E.zen,g(.30),.6);E.fogC=to(E.fogC,g(.66),.35);E.skyC=to(E.skyC,g(.60),.45);E.gndC=E.gndC.map(v=>v*g(.62));if(E.fogS)E.fogS=Float32Array.from(E.fogS,(v,i)=>v*g(i<9?.74:.36)*lerp(1,slate[i%3],.35));E.sunK=0;E.gold=0;E.sh9=skyLight(E);return E};
  gradeOfSky=function(M,W,E){const g=gs(M,W,E);return W.dark&&!E.night?{...g,te:g.te-.12,sa:g.sa*.94,co:g.co*1.04,ol:0,lf:(g.lf||0)-.4}:g}}
// ---- the weather while you play. Play.lw: {from, to, over in minutes, time: what the hour was when it began}
const LIVEOVER=[[.5,'30 seconds'],[1,'1 minute'],[3,'3 minutes'],[8,'8 minutes']];
{const P=Play.prototype,{passTime}=P;
  // which weather it is now, or null while one turns into another
  P.skyNow=function(){const M=this.w.M,L=this.lw;if(L?.done)return L.to;const k=this.trK??0,T=L||turnOf(M),from=L?L.from:M.weather;return!T||k<=0?from:k>=1?T.to:null};
  P.skyTo=function(to,over=1){const M=this.w.M;if(!WEATHERS[M.theme][to])return;this.lwN=null;const now=this.skyNow();if(now===null){this.lwN=to===(this.lw||turnOf(M)).to?null:to;this.lwO=over;return}if(now===to)return;
    const G=this.lw?.G||(q=>q===M?{}:{hr:q.hr,time:q.time,mist:q.mist})(goldTime(M));this.lw={from:now,to,over,G};{const e=this.w.env;e.cl={...e.cl}}this.trn=null;this.dayK=null;this.trC=0;this.trK=undefined;this.trT=1};
  P.passTime=function(dt){const L=this.lw;if(!L)return passTime.call(this,dt);/* it has come to its end: from now on this is simply the weather */if(!L.done&&this.trK>=1){L.done=1;this.dayK=null}const M=this.w.M,own={},put={weather:L.done?L.to:L.from,turn:L.done?undefined:{to:L.to,at:0,over:L.over},...L.G};for(const k in put){own[k]=[k in M,M[k]];if(put[k]===undefined)delete M[k];else M[k]=put[k]}
    try{passTime.call(this,dt)}finally{for(const k in own)if(own[k][0])M[k]=own[k][1];else delete M[k]}
    if(this.lwN!=null&&this.skyNow()!==null){const n=this.lwN;this.lwN=null;this.skyTo(n,this.lwO)}};
  // nothing of this stands in the pause menu: the weather of a mission is chosen in the Builder (map/day-weather.js)
  const A_=App.prototype,{stopPlay}=A_;
  A_.stopPlay=function(...a){const d=this.play?.lw,r=stopPlay.apply(this,a);if(d&&!this.play){this.w.wearK=undefined;this.w.setEnv();this.busy=2}return r}}
// second in the row: the first one is also the light of the airfield mission (data/airfield-mission.js)
SCENES.splice(1,0,['A storm is coming',{theme:0,weather:'Clear',e:38,mist:0,turn:{to:'Storm clouds',at:.5,over:3}}]);
