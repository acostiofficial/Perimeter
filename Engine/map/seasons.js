"use strict";
// SEASONS AND WEATHER: four kinds of weather for each season, the light they give, and what they do to the wind.
// The order of THEMES never changes, because missions store it by name

const THEMES=[
 {name:'Temperate',label:'Summer',kind:0,g:[0x607246,0x747e4e,0x50623b],cA:0x857b6c,cB:0xa79a86,far:0x596940,tip:0x7c8550},
 {name:'Desert',label:'Desert',kind:1,g:[0xc59d68,0xd0aa74,0xb58c5a],cA:0xa9704a,cB:0xcf9c6b,far:0xbd9463,tip:0xb7a468},
 {name:'Winter',label:'Winter',kind:2,g:[0xe2e8ec,0xeef2f4,0xd3dde4],cA:0x7d8790,cB:0xa9b6c0,far:0xdbe3e8,tip:0xa39a78},
 {name:'Spring',label:'Spring',kind:0,g:[0x718c4c,0x86994f,0x5f7d42],cA:0x857b6c,cB:0xa79a86,far:0x688048,tip:0x8cab50},
 {name:'Autumn',label:'Autumn',kind:0,g:[0x857850,0x928455,0x6f6745],cA:0x82725f,cB:0xa3917a,far:0x87703f,tip:0x9f9058}];
// forests seen from far away: conifers, leaf trees, share of leaf trees, by season in the order of THEMES
const FARWOOD=[[0x2b3828,0x5f6d36,.45],[0x6b5a3c,0x7c6a48,.5],[0x2b3833,0x6d665e,.65],[0x2c3b2a,0x6f8040,.45],[0x2b3626,0xb08436,.285]];
const SEASONS=[3,0,4,2,1];
const PAINT=[['Natural',0],['Dirt',0x84684a],['Gravel',0x8e8a7e],['Concrete',0x9d9c94],['Asphalt',0x4b4d4d]];
const TIMES=['Day','Dusk','Night'];
// ---- TIME OF DAY. Missions from before the hour slider say Day, Dusk or Night (M.time) and keep exactly their look. A mission with an hour (M.hr, 0 to 24) gets its
// light from the height of the sun, about 45 degrees north: high in summer, low in winter. South is +z, west is -x. Between the three known looks everything is blended
// step by step (three()), so there is no hour at which the light jumps
const SUNTILT=[23.4,14,-22,9,-9],MOONS=['New','Crescent','Half','Full'];// height of the season's sun over the equator, in the order of THEMES
// what each phase of the moon gives: light of the moon, light of the sky at night, how much of it is lit (cosine: -1 new, 1 full)
const MOONK=[[0,.50,-1],[.22,.68,-.62],[.60,.86,.02],[1.45,1.18,1]];
function bodyAt(hr,tilt){const a=(hr-12)/12*Math.PI,d=tilt*Math.PI/180,f=Math.PI/4,y=Math.sin(f)*Math.sin(d)+Math.cos(f)*Math.cos(d)*Math.cos(a),x=-Math.cos(d)*Math.sin(a),z=Math.sin(f)*Math.cos(d)*Math.cos(a)-Math.cos(f)*Math.sin(d);return[x,y,z]}
const sunAt=(theme,hr)=>bodyAt(hr,SUNTILT[theme]),elevOf=(theme,hr)=>Math.asin(clamp(sunAt(theme,hr)[1],-1,1))*180/Math.PI;
// Day, Dusk or Night, for everything that knows only these three: lamps on or off, the old files
const kindAt=(theme,hr)=>{const e=elevOf(theme,hr);return e>11?0:e>-5?1:2};
// the hour that comes closest to the three old looks: the afternoon sun at the height it has there, and 23:00
const HOURK={};function hourOf(M){if(M.hr!=null)return M.hr;const k=M.theme+','+M.time;if(HOURK[k]!=null)return HOURK[k];if(M.time===2)return HOURK[k]=23;const want=M.time?9:M.theme===4?26:40;let b=15,bd=1e9;for(let h=12.5;h<21;h+=1/6){const d=Math.abs(elevOf(M.theme,h)-want);if(d<bd-1e-6){bd=d;b=h}}return HOURK[k]=Math.round(b*6)/6}
const hourText=h=>{const m=Math.round(h*60)%1440;return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
// how much of the look of day, dusk and night there is. With an hour: day over 30 degrees, dusk around 9, night under -12
function looksOf(M){if(M.hr==null)return[0,1,2].map(i=>i===M.time?1:0);const e=elevOf(M.theme,M.hr),d=sstep(9,30,e),n=clamp((7-e)/19,0,1);return[d,(1-d)*(1-n),(1-d)*n]}
// one value out of three, for numbers and for colours. geo: in equal steps of brightness, as the eye sees it
const three=(k,a,b,c,geo)=>{const f=(x,y,z)=>k[0]===1?x:k[1]===1?y:k[2]===1?z:geo?Math.exp(k[0]*Math.log(x)+k[1]*Math.log(y)+k[2]*Math.log(z)):k[0]*x+k[1]*y+k[2]*z;return typeof a==='number'?f(a,b,c):a.map((v,i)=>f(v,b[i],c[i]))};
// rain, snow, dust, leaves, petals: how much is in the air. wind: 0 calm, 1 strong, 2 storm. sun: what gets through.
// fog: thickness. grey: how covered the sky is. sight: how far everybody sees
const wx=(name,o={})=>({name,rain:0,snow:0,dust:0,dark:0,leaves:0,petals:0,thunder:0,wind:.16,sun:1,fog:.0021,cloud:.55,grey:0,sight:1,...o});
const FOGGY={fog:.0135,sun:.22,cloud:.75,grey:1,sight:.6,wind:.1};
// the rain has just gone: everything is still wet, the clouds break open, the sun is back
const AFTER=wx('After rain',{damp:.80,wind:.12,sun:.95,cloud:.7,fog:.0024});
const WEATHERS=[
 [wx('Clear'),wx('Rain',{rain:1,wind:.65,sun:.22,fog:.0046,cloud:1,grey:1}),wx('Thunderstorm',{rain:1.7,wind:1.6,thunder:2,sun:.1,fog:.0064,cloud:1,grey:1.25,sight:.75}),wx('Haze',{fog:.0072,sun:.8,cloud:.35,grey:.45,sight:.85,wind:.05}),AFTER,wx('Storm clouds',{dark:1,thunder:1,wind:1.15,sun:.30,cloud:1,grey:.95,sight:.92})],
 [wx('Clear'),wx('Windy',{dust:.5,wind:1.1,fog:.0042,sun:.85,cloud:.5,grey:.3}),wx('Sandstorm',{dust:1.7,wind:2,fog:.022,sun:.3,cloud:.9,grey:1,sight:.5}),wx('Dust haze',{fog:.0095,sun:.5,cloud:.6,grey:.8,sight:.7})],
 [wx('Clear'),wx('Snow',{snow:1,wind:.35,sun:.4,fog:.0056,cloud:1,grey:1}),wx('Blizzard',{snow:2.3,wind:2,sun:.2,fog:.021,cloud:1,grey:1,sight:.5}),wx('Freezing fog',FOGGY)],
 [wx('Clear'),wx('Showers',{rain:.6,wind:.5,sun:.55,fog:.0034,cloud:.95,grey:.6}),wx('Windy',{petals:1,wind:1.2,cloud:.72,grey:.12}),wx('Morning fog',FOGGY),AFTER],
 [wx('Clear'),wx('Rain',{rain:1.1,wind:.8,sun:.2,fog:.005,cloud:1,grey:1}),wx('Windy',{leaves:1,wind:1.35,sun:.9,cloud:.78,grey:.2}),wx('Fog',FOGGY),AFTER]];
// how much of what you see is lost in one metre of clear air: after 1 km a fifth has gone, after 3 km half, after 8 km nearly all
const CLEARFOG=1/4300;
// how hard it rains or snows (M.pow: 0 light, 1 normal, 2 heavy, 3 extreme) changes how much falls, the wind and how far you see
// how deep the snow lies in winter, in metres: by the strength chosen for the weather
// or chosen in the Mission panel (M.cov: 0 none to 4 very deep; not set: by the weather)
const COVERS=['By weather','None','A little','Normal','A lot','Very deep'],COVD={1:[0,.12,.32,.55,.90],2:[0,.07,.15,.24,.34],3:[0,.05,.10,.18,.30]};
const snowDeep=(M,W)=>W.snow?[.22,.40,.55,.75][M.pow??1]+(W.snow>2?.08:0):.36;
// how deep the mud is: a shower hardly softens the ground, extreme rain makes a bog of it
const mudDeep=r=>r<.5?.06*r:Math.min(.33,.03+(r-.5)*.11);
const WXP=new Map(),wxOf=M=>{const W=WEATHERS[M.theme][M.weather]||WEATHERS[M.theme][0],p=M.pow??1,th=thunOf(M,W);if(W.dark&&th!==W.thunder){const k=M.theme+',dark,'+th;let q=WXP.get(k);if(!q)WXP.set(k,q={...W,thunder:th});return q}if(p===1&&th===W.thunder||!(W.rain||W.snow))return W;const k=M.theme+','+M.weather+','+p+','+th;let q=WXP.get(k);if(!q){const s=W.snow>0,f=[.42,1,1.9,3][p];WXP.set(k,q={...W,thunder:th,rain:W.rain*f,snow:W.snow*f,wind:Math.max(.08,W.wind*[.6,1,1.2,1.45][p]+[0,0,.1,.3][p]),fog:W.fog*(s?W.snow>2?[.55,.85,1.15,1.5][p]:[.62,1,2,4.2][p]:[.72,1,1.22,1.45][p]),sun:W.sun*[1.35,1,.8,.6][p],sight:W.sight*[1.1,1,.72,.46][p]})}return q};
// older missions know only Clear, Rain, Snow and Fog: take what comes closest in that season
const wxIndex=(theme,name)=>{const L=WEATHERS[theme].map(w=>w.name),i=L.indexOf(name);if(i>=0)return i;for(const n of({Rain:['Showers','Windy','Snow'],Snow:['Snow','Rain','Showers','Windy'],Fog:['Morning fog','Freezing fog','Dust haze','Haze']}[name]||[])){const j=L.indexOf(n);if(j>=0)return j}return 0};
const kindOf=M=>THEMES[M.theme].kind;

// NATURAL LIGHT (Graphics: Light, Natural or As before). When the sun is low the camera of a film would open up: the sky is bright and pale, shade is
// filled by it, and sunlight is golden but not orange. It leaves noon, night and closed clouds as they are
const NATURAL={get on(){if(this.v===undefined)this.v=LS.get('natural')!==0;return this.v},set on(v){this.v=!!v;LS.set('natural',v?1:0)}};
function naturalLight(E){if(!NATURAL.on||E.night||!(E.sunK>0)||E.nat_)return;const k=sstep(30,9,E.elv)*sstep(-3,1.5,E.elv);E.nat_=1;if(k<=0)return;const L=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722,pale=(c,m,g)=>{const l=L(c);return c.map(v=>lerp(v,l,m)*g)};
  E.sunC=pale(E.sunC,.24*k,1+.05*k);E.skyC=pale(E.skyC,.10*k,1+.55*k);E.gndC=pale(E.gndC,.10*k,1+.75*k);E.exp*=1+.17*k;const g=1+.34*k;E.zen=pale(E.zen,.16*k,g);E.fogC=pale(E.fogC,.14*k,g);if(E.fogS)E.fogS=E.fogS.map?.length&&Array.isArray(E.fogS)&&typeof E.fogS[0]==='number'?E.fogS.map(v=>v*g):Float32Array.from(E.fogS,v=>v*g);if(E.air){const T=E.air;for(let i=0;i<T.length;i+=4){const l=T[i]*.2126+T[i+1]*.7152+T[i+2]*.0722;for(let q=0;q<3;q++)T[i+q]=lerp(T[i+q],l,.14*k)*g}}}
// golden hour (map/golden-hour.js): the clouds of this weather open towards a low sun. Only the light hears of it; what falls, blows and hides stays the same
let goldSky=(M,W)=>W;
function makeEnv(M){const T=THEMES[M.theme],K=T.kind,W=goldSky(M,wxOf(M)),t=M.time,k3=looksOf(M),free=M.hr!=null,elv=free?elevOf(M.theme,M.hr):[40,9,-40][t],E={look:k3,elv,tk:free?kindAt(M.theme,M.hr):t,mist:(M.mist||0)/100,cliffA:lin(T.cA),cliffB:lin(T.cB),wet:W.rain>0?Math.min(1,.3+.7*W.rain):W.damp||0,stars:0,cloud:W.cloud,night:free?elv<-5:t===2,grass:[1,.13,.05,1.15,.8][M.theme],thm:[[14,.52,0,1.45],[18,.25,0,3],[19,.0,0,2.1],[14,.40,0,1.5],[14,.55,0,1.6]][M.theme],exp:.86,grade:[1,1,1]};
  const P3=[{sunD:[-.48,.62,.53],sunC:[3.5,3.15,2.6],skyC:[.50,.66,.95],gndC:[.23,.21,.165],fogC:[.56,.71,.86],zen:[.105,.25,.56],exp:.86,grade:[1.02,1,.975]},{sunD:[-.8316,.1564,.5331],sunC:[3.8,2.22,1.18],skyC:[.33,.41,.70],gndC:[.16,.125,.10],fogC:[.83,.46,.28],zen:[.11,.16,.40],exp:1.05,grade:[1.02,.995,.99]},{sunD:[.45,.72,-.52],sunC:[.30,.42,.68],skyC:[.060,.090,.165],gndC:[.022,.028,.036],fogC:[.022,.040,.072],zen:[.006,.013,.034],exp:1.5,grade:[.94,1,1.09]}];
  if(!free)Object.assign(E,P3[t],{stars:t===2&&!(W.grey>.5)?1:0});
  else{for(const k of['skyC','gndC','fogC','zen'])E[k]=three(k3,P3[0][k],P3[1][k],P3[2][k],1);E.exp=three(k3,.86,1.05,1.5);E.grade=three(k3,P3[0].grade,P3[1].grade,P3[2].grade);E.stars=W.grey>.5?0:sstep(-3,-12,elv)}
  // the moon: its phase is a choice of the mission. How bright the sky of the night is depends on it. Without a choice it is as it always was
  const mo=M.moon!=null?MOONK[M.moon]:null;E.dark=k3[2]>=1?1:free?sstep(3,-9,elv):0;if(mo){const a=lerp(1,mo[1],E.dark);E.skyC=E.skyC.map(v=>v*a);E.gndC=E.gndC.map(v=>v*a)}E.moon=mo?mo[2]:.52;
  // autumn sun is low and golden, spring air is a little fresher
  if(M.theme===4&&t===0&&!free){E.sunD=[-.66,.42,.5];E.sunC=[3.9,3.05,2.05];E.grade=[1.035,1,.955]}if(M.theme===3&&t===0&&!free)E.grade=[1.005,1.01,.985];if(free&&k3[0]>0)E.grade=E.grade.map((v,i)=>lerp(v,(M.theme===4?[1.035,1,.955]:M.theme===3?[1.005,1.01,.985]:E.grade)[i],k3[0]));
  // sunD, sunC: whatever gives the light, sun or moon. The sun fades out as it goes under, the moon comes in when it is dark. skyD: where the sky is brightest
  if(free){const s=sunAt(M.theme,M.hr);E.skyD=s;if(elv>-4.5){E.sunD=[s[0],Math.max(s[1],.012),s[2]];const k=lerp(6,M.theme===4?4.4:3.8,sstep(9,34,elv))*sstep(-1.2,2.2,elv);E.sunC=sunThrough(E.sunD[1]).map(v=>v*k)}else{E.sunD=bodyAt((M.hr+12)%24,10);E.sunC=P3[2].sunC.map(v=>v*sstep(-5.5,-11,elv)*sstep(0,.12,E.sunD[1]));E.sunD[1]=Math.max(E.sunD[1],.012)}if(elv<=-12)E.skyD=null}
  const l=Math.hypot(...E.sunD);E.sunD=E.sunD.map(v=>v/l);if(M.sunT){const a=M.sunT*Math.PI/180,c=Math.cos(a),q=Math.sin(a),r=v=>v&&[v[0]*c+v[2]*q,v[1],v[2]*c-v[0]*q];E.sunD=r(E.sunD);E.skyD=r(E.skyD)}E.mts=M.mts!==0;if(E.night&&mo)E.sunC=E.sunC.map(v=>v*mo[0]);if(t<2&&!free){const k=t?6:M.theme===4?4.4:3.8,g=t===0&&M.theme===4?[1,.92,.85]:[1,1,1];E.sunC=sunThrough(E.sunD[1]).map((v,i)=>v*k*g[i])}skyModel(E,M,W);E.fogD=W.fog;E.sunC=E.sunC.map(v=>v*W.sun);
  if(W.grey){const d=W.dust||W.name==='Dust haze',k=Math.min(1,W.grey),dk=W.grey>1?.62:1,g=three(k3,d?[.80,.60,.38]:W.rain?[.33,.385,.43]:[.68,.74,.80],d?[.52,.32,.17]:[.34,.27,.25],d?[.045,.034,.022]:[.022,.031,.042],1).map(v=>v*dk*(mo?lerp(1,mo[1],E.dark):1));
    E.zen=E.zen.map((v,i)=>lerp(v,g[i]*.8,.85*k));E.fogC=E.fogC.map((v,i)=>lerp(v,g[i],.9*k));greyAir(E,g,g.map(v=>v*.8),.88*k);const q=(E.skyC[0]+E.skyC[1]+E.skyC[2])/3;E.skyC=E.skyC.map((v,i)=>lerp(v,lerp(v,q,.6)*1.1*(dk<1?.72:1)*(d?[1.25,.95,.62][i]:1),k))}
  // haze in the valleys: thick over low ground, gone on the ridges, strongest when the sun is low (vh: per metre, at the bottom)
  E.vh=(E.fair?.25:1)*(K===1?.3:1)*(W.rain?.35:W.fog>.01?0:1)*(sstep(-9,-1,elv)*(1-sstep(9,28,elv))*.75+.08+E.mist*.8)*4.6e-4;
  E.fogD=W.damp?CLEARFOG*1.5:W.fog<.0022?CLEARFOG*(1+.15*k3[1]):W.fog*.87*Math.min(1,Math.pow(W.fog/.0135,1.15));E.fG=W.grey>.55?W.rain||W.dark?.28:1:0;E.fD=Math.min(.8,(E.cl?.dark||0)*1.25)*(1-sstep(.003,.0085,E.fogD));/* clear view: M.mtv 0 to 100, takes the haze away. What soldiers can see stays as the weather says */if(M.mtv){const k=M.mtv/100;E.fogD*=Math.pow(.09,k);E.vh*=Math.pow(1-k,1.4);E.fG*=1-k;E.fD*=1-.7*k}E.land=landOf(M,E,W);
  // under a closed cover of clouds there is no sun on the ground: its light arrives from the whole sky. soft: how much haze blurs the sun
  E.sunK=E.cl.cov>=.9||(free||mo)&&E.sunC[1]<.004?0:1;E.soft=clamp((W.fog-.0022)/.006+(W.dust||0)*.5,0,1);
  // the ground: three tones of the season. The forest far away: conifers, leaf trees, how many of them
  E.g3=new Float32Array(T.g.flatMap(lin));{const f=FARWOOD[M.theme];E.tC=lin(f[0]);E.uC=lin(f[1]);E.fW=[f[2],K===2?1:0];autumnFar(M,E)}
  // the haze towards the sun, across it and away from it
  {const T=E.air,at=i=>[0,1,2].map(q=>lerp((T[(6*LW+i)*4+q]+T[(4*LW+i)*4+q])/2,E.fogC[q],.45-.23*k3[1]));const up=i=>[0,1,2].map(q=>T[(15*LW+i)*4+q]);E.fogS=new Float32Array([at(20),at(45),at(62),up(20),up(45),up(62)].flat())}
  E.print=[[[.62,.58,.5],0],[[.62,.56,.48],.9],[[.36,.45,.62],1]][K];if(K===2){E.gndC=E.gndC.map(v=>v*1.7);E.exp*=.72}if(K===1)E.exp*=.94;
  // the sun an hour above the horizon fills the sky with light
  if(free&&!W.rain&&!W.snow&&!(W.grey>.5))E.exp*=1+.30*sstep(3.5,7.5,elv)*(1-sstep(14,26,elv));
  // wind: direction and strength; cam: 0 green, 1 sand, 2 snow, 3 autumn; snow lying on things
  const a=.9+M.theme*.7;E.wnd=[Math.cos(a),Math.sin(a),W.wind];E.cam=K===1?1:K===2?2:M.theme===4?3:0;E.snowy=K===2?1:0;const cov=M.cov;E.snD=K===2?cov!=null?COVD[1][cov]:snowDeep(M,W):0;E.snA=clamp(E.snD/.55,0,1);
  // soft ground: 1 snow, 2 mud, 3 loose sand, and how deep it is in metres. mdA: how much mud and sand sticks to things
  E.soK=K===2?1:K===1?3:(cov!=null?cov>0:W.rain>0)?2:0;E.soD=K===2?E.snD:E.soK&&cov!=null?COVD[E.soK][cov]:K===1?.09+(W.dust>1?.08:W.dust?.03:0):W.rain>0?mudDeep(W.rain):0;E.mdA=[E.soK===2?clamp(E.soD/.30,0,1):0,E.soK===3?clamp(E.soD/.17,0,1):0];if(E.mdA[0]>0&&cov!=null)E.wet=Math.max(E.wet,.45*E.mdA[0]);E.duds=dudsOf(M,W);
  // the light above the clouds on a grey day (map/clouds.js)
  if(W.grey>=.55&&!W.dust&&E.cl.cov>.6)E.over=makeEnv({...M,weather:0});naturalLight(E);E.sh9=skyLight(E);WEAR=wearOf(M,W);
  // the look of the finished picture for this season, hour and weather (materials/looks.js). E.grade is only the old colour of the light: it counts when the strength of the look is 0
  E.lk=gradeOfSky(M,W,E);return E}
