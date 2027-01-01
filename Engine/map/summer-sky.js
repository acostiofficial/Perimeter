"use strict";
// THE SKY OF SUMMER: deep blue above, lighter towards the horizon, small white heaps of cloud with crisp edges, clear air and fresh colours. It is laid over the sky that was worked
// out (core/sky.js) on clear summer days, as long as the sun is high. In the evening it goes over into the golden light (map/golden-hour.js); rain, storm and haze keep their own sky
{const mk=makeEnv,gs=gradeOfSky,fair=W=>!W.rain&&!W.snow&&!W.dust&&!(W.thunder>0)&&!(W.grey>.3),
  // sine of the height over the horizon, and the colour of the air there
  BLUE=[[0,[.46,.98,1.95]],[.06,[.27,.80,1.95]],[.17,[.105,.55,1.70]],[.34,[.050,.36,1.32]],[.58,[.030,.235,.95]],[1,[.024,.165,.72]]],
  at=y=>{let i=0;while(i<BLUE.length-2&&y>BLUE[i+1][0])i++;const[a,p]=BLUE[i],[b,q]=BLUE[i+1],f=clamp((y-a)/(b-a),0,1);return p.map((v,j)=>lerp(v,q[j],f))},
  much=(M,E,W)=>M.theme===0&&!E.night&&fair(W)?sstep(13,28,E.elv):0,L=(T,p)=>T[p]*.2126+T[p+1]*.7152+T[p+2]*.0722;
  makeEnv=function(M){const E=mk(M);if(E.blueN)return E;E.blueN=1;const k=much(M,E,wxOf(M));if(!(k>0)||!E.air||E.gold>.3)return E;const T=E.air=Float32Array.from(E.air),t=k*.94;
    for(let j=0;j<LH;j++){let m=0;for(let i=0;i<LW;i++)m+=L(T,(j*LW+i)*4)/LW;const c=at((j/(LH-1))**2);
      // brighter near the sun and a little paler there, as it was
      for(let i=0;i<LW;i++){const p=(j*LW+i)*4,g=clamp(L(T,p)/Math.max(m,1e-6),.72,2.2),w=clamp((g-1)*.35,0,.35);for(let q=0;q<3;q++)T[p+q]=lerp(T[p+q],lerp(c[q]*g,(c[0]*.3+c[1]*.6+c[2]*.1)*g*1.1,w),t)}}
    const h=at(.03);E.fogC=E.fogC.map((v,q)=>lerp(v,h[q]*.72,.55*k));E.zen=at(1).map((v,q)=>lerp(E.zen[q],v,k));/* the haze has the colour of the very sky that stands behind it, and is a little darker: mountains turn blue with distance and never white */if(E.fogS){const row=(j,i,q)=>T[(j*LW+i)*4+q],F=[];for(const i of[20,45,62])for(let q=0;q<3;q++)F.push((row(6,i,q)+row(8,i,q))/2*[.70,.74,.76][q]);for(const i of[20,45,62])for(let q=0;q<3;q++)F.push(row(13,i,q)*[.80,.82,.84][q]);E.fogS=Float32Array.from(E.fogS,(v,i)=>lerp(v,F[i],k))}
    // clear air: the hills stay green for a long way
    E.fogD*=lerp(1,.66,k);if(E.vh)E.vh*=lerp(1,.22,k);
    if(E.cl&&!cloudProfileClean(M.cloudProfile))E.cl={...E.cl,cov:lerp(E.cl.cov,Math.min(E.cl.cov,.43),k),den:lerp(E.cl.den,33,k),puff:1,ci:E.cl.ci*lerp(1,.80,k),mac:Math.max(E.cl.mac,.22*k)};
    return E};
  // the picture: whites are white, greens are green, no brown over everything
  const S={te:-.10,ti:0,ol:0,sa:1.11,co:1.15,hi:[1.03,1.005,.97],es:-.30,em:.17,eh:.46,gn:.40,gh:.26,lf:-.6};
  gradeOfSky=function(M,W,E){const g=gs(M,W,E),k=much(M,E,W)*(E.gold>.3?0:1);return k>0?gradeMix(g,{...g,...S},k):g}}
