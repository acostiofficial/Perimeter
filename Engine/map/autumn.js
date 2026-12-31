"use strict";
// THE COLOURS OF AUTUMN: which colours the leaf trees turn, how many of them have turned already, how strong the colours are and
// how many leaf trees stand among the conifers. The trees near you, their pictures far away and the forests on the mountains
// all follow it. Set in the builder (Mission, Season, Autumn colours). Mission file: autumn {colours, turned, strength, leafTrees, own}

// a tone: red, green, blue against the brightness of the leaf. The last list is for birches
const AUTSETS=[
  ['Natural mix','mix',null,null],
  ['Golden','gold',[[2.05,1.45,.24],[1.9,1.56,.34],[2.25,1.28,.20],[1.65,1.42,.40],[2.1,1.60,.30]],[2.15,1.70,.34]],
  ['Fire red','red',[[2.75,.52,.20],[2.45,.40,.22],[2.60,.82,.20],[2.05,.36,.26],[2.30,1.10,.22]],[2.30,1.45,.26]],
  ['Orange','orange',[[2.55,.98,.15],[2.35,.84,.17],[2.20,1.20,.20],[2.70,.76,.18]],[2.25,1.42,.24]],
  ['Late brown','brown',[[1.42,.92,.42],[1.18,.84,.48],[1.62,.86,.30],[1.30,1.02,.50]],[1.75,1.35,.46]],
  ['First colours','first',[[.98,1.22,.44],[1.30,1.28,.38],[1.90,1.30,.28],[1.02,1.16,.40],[2.20,.98,.22]],[1.70,1.55,.36]],
  ['My colours','own',null,null]];
let AUTK='4',AUTP=.34,AUTN={L:null,B:null,t:1,s:1};
const autLum=v=>v[0]*.32+v[1]*.56+v[2]*.12,autHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
// your own colour as a tone: only its hue counts, light and dark come from the tree itself
const autTone=h=>{const c=lin(parseInt(h.slice(1),16)),l=Math.max(.004,autLum(c));return c.map(v=>clamp(v/l*1.04,.03,2.95))};
function autumnClean(d){if(!d||typeof d!=='object')return null;const o={},i=AUTSETS.findIndex(a=>a[1]===(d.colours??d.k)),p=(v,a,b,q)=>{v=Math.round(+v);return isFinite(v)?clamp(v,a,b):q};if(i>0)o.k=AUTSETS[i][1];const t=p(d.turned??d.t,0,100,100),s=p(d.strength??d.s,20,140,100),l=p(d.leafTrees??d.l,5,90,34),c=d.own??d.c;if(t!==100)o.t=t;if(s!==100)o.s=s;if(l!==34)o.l=l;if(Array.isArray(c)&&c.filter(autHex).length)o.c=c.filter(autHex).slice(0,3);if(o.k==='own'&&!o.c)o.c=['#d8892c','#b8451f','#d9b53a'];return Object.keys(o).length?o:null}
// make the numbers ready that every tree asks for
function autumnSet(M){const a=M.aut||{},S=AUTSETS.find(q=>q[1]===a.k)||AUTSETS[0],own=a.k==='own'&&a.c?.length?a.c.map(autTone):null;AUTK='4'+(M.aut?JSON.stringify(M.aut):'');AUTP=(a.l??34)/100;AUTN={L:own||S[2],B:own?own[own.length-1]:S[3],t:(a.t??100)/100,s:(a.s??100)/100}}
const autStrong=(c,s)=>s===1?c:c.map((v,i)=>clamp(lerp([1.22,1.0,.58][i],v,s),.04,2.98));
// how much of a tree has turned: 0 green, 1 all of it. The colours come tree by tree
const autTurned=(a,b)=>AUTN.t>=1?1:sstep(-.10,.10,AUTN.t*1.2-.1-(a*7.13+b*3.71)%1);
function autumnTint(t,a,b){const N=AUTN,L=N.L||AUTUMN;let c;if(t==='birch')c=N.B?N.B.map((v,i)=>v*(i<2?.92+(i?b:a)*.18:1)):[2.1+a*.3,1.55+b*.2,.32];else c=L[Math.floor(a*L.length*.999)].map(v=>v*(.85+b*.3));c=[...autStrong(c,N.s),t==='birch'?-.88:-.86];const k=autTurned(a,b);if(k<1){const g=[.95+b*.35,1.18+a*.15,.5,-.4];c=c.map((v,i)=>lerp(g[i],v,k))}return c.map((v,i)=>i<3?Math.min(v,2.98):v)}
const autumnHerb=b=>AUTN.t<.5&&(b*5.7)%1>AUTN.t*2?null:[1.6,1,.4,-.7];
// the forests far away and on the mountains
const autMean=()=>{const L=AUTN.L||AUTUMN,m=[0,0,0];for(const c of L)for(let i=0;i<3;i++)m[i]+=c[i]/L.length;return autStrong(m,AUTN.s)};
function autumnFar(M,E){if(M.theme!==4)return;autumnSet(M);if(!M.aut)return;const m=autMean(),d=[1.683,1.058,.323],g=lin(0x5f6d36);E.uC=E.uC.map((v,i)=>clamp(lerp(g[i],v*m[i]/d[i],AUTN.t),0,1));E.fW[0]=clamp(.285*AUTP/.34,.03,.9)}
function autumnLand(M,C){if(M.theme!==4||!M.aut)return{};autumnSet(M);const m=autMean(),d=[1.683,1.058,.323],k=.45*AUTN.t,t=lin(C.tops).map((v,i)=>clamp(v*lerp(1,m[i]/d[i],k),0,1));return M.land!=null&&LANDS[M.land]?.map?{}:{top:t}}
{const T=toFile,F=fromFile;toFile=function(M){const o=T(M),a=autumnClean(M.aut);if(a)o.autumn={...(a.k?{colours:a.k}:{}),...(a.t!=null?{turned:a.t}:{}),...(a.s!=null?{strength:a.s}:{}),...(a.l!=null?{leafTrees:a.l}:{}),...(a.c?{own:a.c}:{})};return o};fromFile=function(d){const M=F(d),a=autumnClean(d.autumn);if(a)M.aut=a;return M}}
