"use strict";
// SKY: the colour of the air is worked out from how sunlight scatters in it, and the clouds are real volumes.
// They are drawn in the world by map/clouds.js. Where a computer cannot do that, a picture of the whole sky is made here in
// the background, one small tile at a time, and the frame only looks it up (FSK in materials/shaders.js). Clouds drift with the wind and slowly change shape

// what is up there. cov: how much of the sky low clouds fill, den: how thick they are, base/top in kilometres,
// puff: 1 heaps, 0 a flat blanket. ci: thin high streaks, mac: small high tufts. dark: rain clouds. air: haze
const CLOUDS={fair:{cov:.40,den:26,base:1.25,top:3.0,puff:1,ci:.5,mac:.15,dark:0,air:1},rain:{cov:.98,den:20,base:.75,top:2.5,puff:.22,ci:0,mac:0,dark:.55,air:2},storm:{cov:.95,den:34,base:.7,top:4.4,puff:.6,ci:0,mac:0,dark:.62,air:2},
  haze:{cov:.24,den:14,base:1.3,top:2.5,puff:.9,ci:.35,mac:0,dark:0,air:4.5},wind:{cov:.55,den:26,base:1.1,top:2.9,puff:.85,ci:.6,mac:.2,dark:.05,air:1.2},shower:{cov:.74,den:30,base:.95,top:3.8,puff:.85,ci:.2,mac:0,dark:.35,air:1.5},
  dark:{cov:.93,den:32,base:.85,top:4.2,puff:.74,ci:0,mac:0,dark:.66,air:1.1},
  blanket:{cov:.97,den:14,base:.8,top:1.9,puff:.12,ci:0,mac:0,dark:.18,air:2}};
function defaultCloudsOf(M,W){const n=W.name,th=M.theme,F=CLOUDS.fair;if(W.dark)return CLOUDS.dark;if(W.thunder>1)return CLOUDS.storm;if(n==='Showers')return CLOUDS.shower;if(W.rain)return CLOUDS.rain;if(W.snow>1.6)return{...CLOUDS.blanket,cov:.96,den:26,top:3.4,puff:.55,dark:.42};if(W.snow||W.grey>=1)return CLOUDS.blanket;if(n==='Haze'||n==='Dust haze')return CLOUDS.haze;if(n==='After rain')return{cov:.44,den:28,base:1.15,top:2.9,puff:.75,ci:.85,mac:.55,dark:.05,air:1.15};if(n==='Windy')return th===1?{...F,cov:.18,ci:.7,air:2.4}:CLOUDS.wind;
  // clear days differ from season to season: heaps in summer and spring, streaks in autumn and winter, an empty desert
  return[{...F},{...F,cov:.13,den:18,ci:.45,mac:0,air:1.6},{...F,cov:.27,den:20,ci:.85,mac:.25,top:2.4,air:.7},{...F,cov:.46,top:3.2,ci:.35,air:.8},{...F,cov:.33,ci:.75,mac:.45,air:1.3}][th]}

// Mission art direction is independent from precipitation and cloud altitude.
const CLOUD_PROFILES=['Weather default','Sculpted','Layered'];
const fairNight=c=>({...c,cov:Math.min(c.cov??0,.04),puff:0,ci:0,mac:0});
const cloudProfileClean=v=>Number.isInteger(v)&&v>=0&&v<CLOUD_PROFILES.length?v:0;
function cloudsOf(M,W){const c=defaultCloudsOf(M,W),p=cloudProfileClean(M.cloudProfile);if(!p)return c;
  const wet=!!(W.rain||W.snow||W.thunder>1||W.grey>=1);
  return {...c,puff:p===1?Math.min(1,c.puff+(wet?.15:.26)):c.puff*.48,
    den:c.den*(p===1?1.12:.9),cov:clamp(c.cov*(p===1?1:1.08),0,1)}}
 
// ---- colour of the air: light from the sun, scattered once by air and haze, plus a little that is scattered again
const LW=64,LH=40;
function airTable(E,D,pm,cl){const RP=6360,RA=6440,bR=[5.8e-3,13.5e-3,33.1e-3],bM=3.9e-3*cl.air,oz=[.65e-3,1.88e-3,.085e-3],HR=8,HM=1.2,g=.78,dens=h=>[Math.exp(-h/HR),Math.exp(-h/HM),Math.max(0,1-Math.abs(h-25)/15)];
  const el=Math.asin(D[1]),ms=Math.sin(el),NH=36,OD=[];
  // how much air sunlight has crossed when it reaches each height
  for(let i=0;i<NH;i++){const h=80*(i/(NH-1))**2,r=RP+h,far=-r*ms+Math.sqrt(r*r*(ms*ms-1)+RA*RA),o=[0,0,0];for(let k=0;k<32;k++){const a=(k/32)**2*far,b=((k+1)/32)**2*far,s=(a+b)/2,H=Math.sqrt(r*r+s*s+2*r*s*ms)-RP,d=dens(Math.max(0,H));for(let j=0;j<3;j++)o[j]+=d[j]*(b-a)}OD.push(o)}
  const od=h=>{const u=Math.sqrt(clamp(h/80,0,1))*(NH-1),i=Math.min(NH-2,Math.floor(u)),f=u-i;return[0,1,2].map(j=>lerp(OD[i][j],OD[i+1][j],f))},SH=Array.from({length:65},(_,i)=>{const h=80*(i/64)**2,o=od(h);return[0,1,2].map(c=>Math.exp(-(bR[c]*o[0]+bM*1.1*o[1]+oz[c]*o[2])))}),sun=h=>SH[Math.min(64,Math.round(Math.sqrt(clamp(h/80,0,1))*64))];
  const T=new Float32Array(LW*LH*4),sy=D[1],sh=Math.sqrt(1-sy*sy);
  for(let j=0;j<LH;j++){const v=j/(LH-1),y=Math.max(.0035,v*v),hz=Math.sqrt(1-y*y),far=-(RP+.1)*y+Math.sqrt((RP+.1)**2*(y*y-1)+RA*RA);
    // along this height above the horizon the air is the same all round, only the angle to the sun differs
    const Rs=[0,0,0],Ms=[0,0,0],Xs=[0,0,0],o=[0,0,0];for(let k=0;k<22;k++){const a=(k/22)**2*far,b=((k+1)/22)**2*far,s=(a+b)/2,ds=b-a,H=Math.max(0,Math.sqrt((RP+.1)**2+s*s+2*(RP+.1)*s*y)-RP),d=dens(H),S=sun(H);for(let q=0;q<3;q++)o[q]+=d[q]*ds*.5;for(let c=0;c<3;c++){const tr=Math.exp(-(bR[c]*o[0]+bM*1.1*o[1]+oz[c]*o[2]));Rs[c]+=tr*S[c]*d[0]*bR[c]*ds;Ms[c]+=tr*S[c]*d[1]*bM*ds;Xs[c]+=tr*Math.sqrt(S[c]*SH[20][c])*(d[0]*bR[c]+d[1]*bM)*ds}for(let q=0;q<3;q++)o[q]+=d[q]*ds*.5}
    for(let i=0;i<LW;i++){const u=i/(LW-1),ca=Math.cos(Math.PI*u*u),c=clamp(hz*sh*ca+y*sy,-1,1),pR=.0597*(1+c*c),pM=.1194*(1-g*g)/(2+g*g)*(1+c*c)/Math.pow(1+g*g-2*g*Math.min(c,.995),1.5),k=(j*LW+i)*4;for(let q=0;q<3;q++)T[k+q]=Rs[q]*pR+Ms[q]*pM*pm+Xs[q]*[.036,.040,.054][q];T[k+3]=1}}
  return T}
// THE SKY WITH A LOW SUN, down to 14 degrees under the horizon. Along each line of sight every piece of air has its own horizon: towards the sun it is still lit when it is dark above
// you, high air is lit longer than low air. That gives the orange band, the pale green over it and the deep blue above. The same air as above
function duskTable(D,cl){const RP=6360,RA=6440,bR=[5.8e-3,13.5e-3,33.1e-3],bM=3.9e-3*cl.air,oz=[.65e-3,1.88e-3,.085e-3],g=.72,T=new Float32Array(LW*LH*4),NH=24,NS=28,A=new Float32Array(NH*NS*3);
  // light of the sun at height h where the sun stands at the sine s; s runs from -.36 to .5
  for(let i=0;i<NH;i++){const h=80*(i/(NH-1))**2,r=RP+h;for(let j=0;j<NS;j++){const s=-.36+.86*j/(NS-1),low=s<0?r*Math.sqrt(1-s*s)-RP:99;let v=[0,0,0];if(low>-3){const far=-r*s+Math.sqrt(r*r*(s*s-1)+RA*RA),o=[0,0,0],n=20;for(let k=0;k<n;k++){const x=(k+.5)/n*far,H=Math.max(0,Math.sqrt(r*r+x*x+2*r*x*s)-RP),w=far/n;o[0]+=Math.exp(-H/8)*w;o[1]+=Math.exp(-H/1.2)*w;o[2]+=Math.max(0,1-Math.abs(H-25)/15)*w}const e=clamp((low+3)/6,0,1);v=v.map((_,c)=>e*Math.exp(-(bR[c]*o[0]+bM*1.1*o[1]+oz[c]*o[2])))}A.set(v,(i*NS+j)*3)}}
  const L=[0,0,0],sunIn=(h,s)=>{const u=Math.sqrt(clamp(h/80,0,1))*(NH-1),i=Math.min(NH-2,u|0),f=u-i,w=clamp((s+.36)/.86,0,1)*(NS-1),j=Math.min(NS-2,w|0),e=w-j;for(let c=0;c<3;c++)L[c]=lerp(lerp(A[(i*NS+j)*3+c],A[(i*NS+j+1)*3+c],e),lerp(A[((i+1)*NS+j)*3+c],A[((i+1)*NS+j+1)*3+c],e),f);return L};
  const sy=D[1],sh=Math.sqrt(1-sy*sy),q0=RP+.1;for(let j=0;j<LH;j++){const v=j/(LH-1),y=Math.max(.0035,v*v),hz=Math.sqrt(1-y*y),far=-q0*y+Math.sqrt(q0*q0*(y*y-1)+RA*RA);
    for(let i=0;i<LW;i+=3){const u=i/(LW-1),ca=Math.cos(Math.PI*u*u),c=clamp(hz*sh*ca+y*sy,-1,1),pR=.0597*(1+c*c),pM=.1194*(1-g*g)/(2+g*g)*(1+c*c)/Math.pow(1+g*g-2*g*Math.min(c,.995),1.5),o=[0,0,0],R=[0,0,0];
      for(let k=0;k<14;k++){const a=(k/14)**2*far,b=((k+1)/14)**2*far,s=(a+b)/2,ds=b-a,r=Math.sqrt(q0*q0+s*s+2*q0*s*y),H=Math.max(0,r-RP),d0=Math.exp(-H/8),d1=Math.exp(-H/1.2),d2=Math.max(0,1-Math.abs(H-25)/15),S=sunIn(H,((q0+s*y)*sy+s*hz*sh*ca)/r);o[0]+=d0*ds*.5;o[1]+=d1*ds*.5;o[2]+=d2*ds*.5;for(let q=0;q<3;q++)R[q]+=Math.exp(-(bR[q]*o[0]+bM*1.1*o[1]+oz[q]*o[2]))*ds*(S[q]*(d0*bR[q]*pR+d1*bM*pM)+(S[q]*.012+L[1]*[.010,.013,.020][q])*(d0*bR[q]+d1*bM));o[0]+=d0*ds*.5;o[1]+=d1*ds*.5;o[2]+=d2*ds*.5}
      const p=(j*LW+i)*4;for(let q=0;q<3;q++)T[p+q]=R[q];T[p+3]=1}
    for(let i=0;i<LW;i++)if(i%3){const a=i-i%3,b=a+3,f=(i%3)/3,p=(j*LW+i)*4;for(let q=0;q<3;q++)T[p+q]=lerp(T[(j*LW+a)*4+q],T[(j*LW+b)*4+q],f);T[p+3]=1}}
  return T}
// what is left of sunlight after its way through the air, for red, green and blue. sy: height of the sun (its sine). High sun: nearly white,
// 15 degrees: golden, 5 degrees: orange-red. Made with the same air as the sky, so both always match
function sunThrough(sy,air=1){const RP=6360,RA=6440,far=-RP*sy+Math.sqrt(RP*RP*(sy*sy-1)+RA*RA),o=[0,0,0],n=48;for(let k=0;k<n;k++){const a=(k/n)**2*far,b=((k+1)/n)**2*far,s=(a+b)/2,H=Math.max(0,Math.sqrt(RP*RP+s*s+2*RP*s*sy)-RP);o[0]+=Math.exp(-H/8)*(b-a);o[1]+=Math.exp(-H/1.2)*(b-a);o[2]+=Math.max(0,1-Math.abs(H-25)/15)*(b-a)}
  return[[5.8e-3,.65e-3],[13.5e-3,1.88e-3],[33.1e-3,.085e-3]].map(([r,z])=>Math.exp(-(r*o[0]+3.9e-3*1.1*air*o[1]+z*o[2])))}
// THE SOFT LIGHT: how much light the whole sky and the ground send onto a surface, for every way it can face, packed into 9 colours
// (spherical harmonics; read by shE in materials/shaders.js). The colours and where they come from are those of the sky (E.air), the clouds
// and the ground of the season. How bright it is on the whole stays as the weather says (E.skyC from above, E.gndC from below)
function skyLight(E){const T=E.air,cl=E.cl,s=E.sunD,lp=E.skyD||s,lum=c=>c[0]*.21+c[1]*.72+c[2]*.07,B=(x,y,z)=>[1,x,y,z,x*y,y*z,x*z,3*y*y-1,x*x-z*z],K=[.0795775,.159155,.159155,.159155,.2984155,.2984155,.2984155,.02486795,.07460375],closed=E.sunK===0,ny=16,na=32,up=new Float64Array(27),lo=new Float64Array(27),L=[],mean=[0,0,0],sa=Math.atan2(lp[2],lp[0]);
  for(let j=0;j<ny;j++){const y=(j+.5)/ny,h=Math.sqrt(1-y*y),r=Math.min(LH-1,Math.round(Math.sqrt(y)*(LH-1)));for(let i=0;i<na;i++){const a=(i+.5)/na*Math.PI*2-Math.PI,k=(r*LW+Math.round(Math.sqrt(Math.abs(a)/Math.PI)*(LW-1)))*4,c=[T[k],T[k+1],T[k+2]];for(let q=0;q<3;q++)mean[q]+=c[q]/(ny*na);L.push([h*Math.cos(a+sa),y,h*Math.sin(a+sa),c])}}
  // broken clouds: bright patches everywhere, lit by sun and sky. A closed cover: nearly even, brightest straight above
  const ml=lum(mean),hue=[0,1,2].map(q=>(E.sunC[q]/lum(E.sunC)*.45+E.skyC[q]/lum(E.skyC)*.55)*ml*1.25),w=closed?1:cl.cov*.7,add=(A,x,y,z,c)=>{const b=B(x,y,z),d=2*Math.PI/(ny*na);for(let i=0;i<9;i++)for(let q=0;q<3;q++)A[i*3+q]+=b[i]*K[i]*c[q]*d},g=[0,1,2].map(q=>(E.g3[q]+E.g3[q+3]+E.g3[q+6])/3),gl_=lum(g),dn=lum(E.gndC)*(1+.22*lum(E.sunC)*s[1]),low=[0,1,2].map(q=>(g[q]/gl_*.5+E.gndC[q]/lum(E.gndC)*.5)*dn);
  for(const[x,y,z,c]of L){add(up,x,y,z,closed?mean.map(v=>v*(1+2*y)):c.map((v,q)=>lerp(v,hue[q],w)));add(lo,x,-y,z,low)}
  const at=(A,y)=>{const b=B(0,y,0);return lum([0,1,2].map(q=>b.reduce((t,v,i)=>t+v*A[i*3+q],0)))},kl=dn/at(lo,-1),want=lum(E.skyC)+(closed?lum(E.sunC)*s[1]*.85:0),mu=A=>lum([A[0],A[1],A[2]]),k1=(want-at(lo,1)*kl)/at(up,1),k2=((want+dn)/2-mu(lo)*kl)/mu(up),ku=(k1+k2)/2;return Float32Array.from(up,(v,i)=>v*ku+lo[i]*kl)}
// puts the sky of a mission into its light: E.air is the table, and the haze over the land takes the colour of the horizon
// With an hour the sun's own table is used under 12 degrees (duskTable), and the sky lit by the moon comes in under -5; between the two they are added
function skyModel(E,M,W){E.fair=E.night&&W.name==='Clear'&&!cloudProfileClean(M.cloudProfile);const K3=E.look,cl=E.cl=E.fair?fairNight(cloudsOf(M,W)):(c=>W.gold_?{...c,cov:Math.min(c.cov,.86),dark:c.dark*.9}:c)(cloudsOf(M,W)),z0=E.zen,f0=E.fogC,lum=c=>c[0]*.21+c[1]*.72+c[2]*.07,at=(j,f)=>{const o=[0,0,0];for(let i=0;i<LW;i++)for(let q=0;q<3;q++)o[q]+=T[(j*LW+i)*4+q]*(2*i/LW)/LW;return o},want=three(K3,.235,.115,.0095,1)*(E.look[2]>0&&M.moon!=null?lerp(1,MOONK[M.moon][1],E.dark):1);let T=null;{const ev=E.elv,free=M.hr!=null,mt=()=>airTable(E,E.night?E.sunD:[.45,.75,-.48],.5,cl),lv=(A,w)=>{let s=0;for(let i=0;i<LW;i++)for(let q=0;q<3;q++)s+=A[((LH-1)*LW+i)*4+q]*[.21,.72,.07][q]*(2*i/LW)/LW;for(let i=0;i<A.length;i++)if(i%4<3)A[i]*=w/s;return A};
    if(!free)T=airTable(E,E.sunD,M.time===2?.5:1,cl);else if(ev>12)T=airTable(E,E.sunD,1,cl);else if(ev<=-12)T=mt();else{T=duskTable(E.skyD,cl);
      // light that is scattered again and again fills the sky with a deep blue once the sun is down, and dust near the ground keeps the orange low
      {let m=0;for(let j=1;j<9;j++)for(let i=0;i<LW;i++){const p=(j*LW+i)*4;m=Math.max(m,T[p]*.21+T[p+1]*.72+T[p+2]*.07)}m=Math.max(m,1e-9);const w=sstep(5,-4,ev);for(let j=0;j<LH;j++){const y=(j/(LH-1))**2,h=Math.exp(-y*9),u=w*(1-h),b=m*(.006+.016*w)*(1-.6*y);for(let i=0;i<LW;i++){const p=(j*LW+i)*4,g=Math.pow(1-i/(LW-1),1.5);
        T[p]=T[p]*lerp(1,.40,u)*(1+.75*w*h*g)+b*.20;T[p+1]=T[p+1]*lerp(1,.86,u)*(1+.10*w*h*g)+b*.46;T[p+2]=T[p+2]*lerp(1,1.12,u)*(1-.55*w*h*g)+b*1.15}}}
      T=lv(T,1);const n=sstep(-5,-12,ev),a=sstep(7,12,ev);if(a>0){const B=lv(airTable(E,E.sunD,1,cl),1);for(let i=0;i<T.length;i++)T[i]=lerp(T[i],B[i],a)}if(n>0){const B=lv(mt(),1);for(let j=0;j<LH;j++){const m=[0,1,2].map(q=>{let s=0;for(let i=0;i<LW;i++)s+=B[(j*LW+i)*4+q]*(2*i/LW)/LW;return s});for(let i=0;i<LW;i++)for(let q=0;q<3;q++)T[(j*LW+i)*4+q]=lerp(T[(j*LW+i)*4+q],m[q],n)}}}}
  const z=at(LH-1),k=want/lum(z);
  for(let i=0;i<T.length;i++)if(i%4<3)T[i]*=k;const free_=M.hr!=null,day=three(K3,[1,1,1],free_?[1.08,.98,.90]:[1.22,.95,.74],[.72,.92,1.25]),sat=three(K3,.98,1.12,.98),pa=three(K3,[1,1,1],free_?[1.25,.95,.70]:[1.80,.84,.33],[1,1,1]).map((v,q)=>v*lerp([.84,1,1.18][q],1,K3[1]));for(let i=0;i<T.length;i+=4){for(let q=0;q<3;q++)T[i+q]*=day[q];const l=lum([T[i],T[i+1],T[i+2]]);
    // light that is scattered many times makes the lowest sky paler
    const y=(Math.floor(i/4/LW)/(LH-1))**2,p=Math.exp(-y*(11-2*K3[1]))*(.62+(free_?-.30:.26)*K3[1]);for(let q=0;q<3;q++)T[i+q]=Math.max(0,lerp(l+(T[i+q]-l)*sat,l*pa[q],p))}
  // the brightest part, right beside the sun, is held back so that the horizon does not burn out
  const top=three(K3,1.9,2.3,.09,1);for(let i=0;i<T.length;i+=4){const l=lum([T[i],T[i+1],T[i+2]]),n=l/(1+l/top)*(1+.0);for(let q=0;q<3;q++)T[i+q]*=n/Math.max(l,1e-6)}
  E.zen=at(LH-1);const h=at(6);E.fogC=h.map((v,q)=>lerp(f0[q],v,.8-.15*K3[1]));if(K3[2]>0){for(let i=0;i<T.length;i+=4){const y=(Math.floor(i/4/LW)/(LH-1))**2,a=Math.exp(-y*4);T[i]+=.006*a*K3[2];T[i+1]+=.009*a*K3[2];T[i+2]+=.014*a*K3[2]}}
  E.air=T;return E}
// covered skies: the table goes grey together with the haze
function greyAir(E,fg,zn,k){const T=E.air;for(let j=0;j<LH;j++){const y=(j/(LH-1))**2,m=1-Math.exp(-y*3.2);for(let i=0;i<LW;i++){const q=(j*LW+i)*4;for(let c=0;c<3;c++)T[q+c]=lerp(T[q+c],lerp(fg[c],zn[c],m),k)}}}

// ---- noise the clouds are made of: a block of 64 x 64 x 64, and a map of where clouds gather
const FNZ=`#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform float z;uniform int m;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 hs(ivec3 p,int f){p=((p%f)+f)%f;return vec3(pcg(uvec3(p)+uvec3(f*7,f*13,f*29))&0xffffffu)/16777215.;}
float wo(vec3 p,int f){p*=float(f);ivec3 i=ivec3(floor(p));vec3 r=fract(p);float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int w=-1;w<2;w++){ivec3 c=ivec3(x,y,w);vec3 e=vec3(c)+hs(i+c,f)-r;d=min(d,dot(e,e));}return 1.-clamp(sqrt(d),0.,1.);}
float gr(ivec3 i,vec3 r,ivec3 c,int f){return dot(hs(i+c,f)*2.-1.,r-vec3(c));}
float pe(vec3 p,int f){p*=float(f);ivec3 i=ivec3(floor(p));vec3 r=fract(p),u=r*r*r*(r*(r*6.-15.)+10.);
 return mix(mix(mix(gr(i,r,ivec3(0,0,0),f),gr(i,r,ivec3(1,0,0),f),u.x),mix(gr(i,r,ivec3(0,1,0),f),gr(i,r,ivec3(1,1,0),f),u.x),u.y),mix(mix(gr(i,r,ivec3(0,0,1),f),gr(i,r,ivec3(1,0,1),f),u.x),mix(gr(i,r,ivec3(0,1,1),f),gr(i,r,ivec3(1,1,1),f),u.x),u.y),u.z);}
void main(){vec2 u=q*.5+.5;
 if(m==0){vec3 p=vec3(u,z);float a=0.,w=.55;for(int i=0;i<4;i++){a+=pe(p,4<<i)*w;w*=.5;}a=clamp(a*.85+.5,0.,1.);float w1=wo(p,4),w2=wo(p,8),w3=wo(p,16);float f=w1*.625+w2*.25+w3*.125;o=vec4(clamp((a-(1.-f)*.55)/(1.-(1.-f)*.55)+.12,0.,1.),f,w2*.625+w3*.375,w3);return;}
 vec3 p=vec3(u,.37);float a=0.,b=0.,w=.55;for(int i=0;i<5;i++){a+=pe(p,5<<i)*w;b+=pe(p+vec3(0,0,.3),3<<i)*w;w*=.5;}float c=wo(vec3(u,.6),9)*.6+wo(vec3(u,.2),18)*.4;o=vec4(clamp(a*.72+.5+(c-.55)*.35,0.,1.),clamp(b+.5,0.,1.),c,1);}`;
// ---- the field of clouds itself, for the painted picture below and for the real volumes (map/clouds.js)
const CLFIELD=`const float R=6360.;
float sat(float x){return clamp(x,0.,1.);}
float rm(float x,float a,float b){return sat((x-a)/(b-a));}
// how strongly clouds gather here (0..1), and how tall they grow
uniform sampler2D PR;uniform vec4 pK;// the weather the land makes (map/cloud-pressure.js). p: a place in the drifting clouds, pK: how far they have drifted, one over the width of the land, how much it counts
vec4 press(vec2 p){if(pK.w<=0.)return vec4(0);vec2 u=(p-pK.xy)*pK.z,e=abs(u);return textureLod(PR,u+.5,0.)*pK.w*(1.-smoothstep(.40,.5,max(e.x,e.y)));}
float field(vec2 p,float ad,out float big){float a=clamp(A.x+ad,0.,1.);vec4 c=textureLod(C,p/22.,0.);big=c.g;float r=mix(.5,c.r,1.32)*.92+.04+(a-.5)*.16,e=mix(.30,.16,a);return smoothstep(.93-a-e*.7,.93-a+e*.75,r);}
float dn(vec3 p,float h,bool fine){if(h<=0.||h>=1.)return 0.;vec4 pr=press(p.xz);h-=pr.y;if(h<=0.)return 0.;float big,k=field(p.xz,pr.x,big);if(k<=.02)return 0.;big=sat(big+pr.z*.55);
 float tp=mix(1.,mix(.30,1.,smoothstep(.22,.74,big))*mix(.45,1.,k),B.x);tp=min(tp*(1.+.45*pr.z),.985-pr.y);if(h>tp)return 0.;vec4 lw=textureLod(N,vec3(p.x*.62,.4,p.z*.62)+vec3(F.z),0.);vec3 warp=(lw.gbr-.5)*vec3(.30,.16,.30);vec4 a=textureLod(N,(p+warp)*vec3(.235,mix(.37,.27,B.x),.235)+vec3(0,F.z,0),0.);
 // a blanket of cloud has hills and hollows on top, the underside hangs in uneven lumps
 tp*=mix(mix(.38,1.,sat((a.g*.55+lw.g*.45-.27)*2.3)),1.,sat(B.x*1.3));if(h>tp)return 0.;
 float g=smoothstep(0.,mix(.14,.07,B.x),h-lw.b*mix(.30,.13,B.x))*(1.-smoothstep(tp*mix(.70,.22,B.x),tp,h));float b=(a.r+(1.-a.g)*.0+a.g*.62)/1.62;b=rm(b,.24,.70);b*=mix(.75+.25*g,g,B.x);
 float d=rm(b,1.-k*mix(1.2,1.06,B.x),1.)*mix(1.,k,B.x);if(d<=0.)return 0.;
 if(fine){vec3 u=p+vec3(F.z*2.,-F.z*3.,0.);vec4 e=textureLod(N,u*1.28,0.),f=textureLod(N,u.zyx*3.9+.31,0.);float w=e.b*.62+f.g*.26+f.b*.12;w=mix(1.-w,w,sat(h/tp*3.2+.12));d=rm(d,(1.-w)*mix(.34,.62,B.x),1.);}
 return pow(d,.62)*mix(.6,1.25,sat(h*1.6));}
float hg(float c,float g){return (1.-g*g)/pow(max(.0001,1.+g*g-2.*g*c),1.5);}`;
// ---- the picture of the sky. rgb: light coming from the clouds, a: how much of the sky behind them still shows
const FCL=`#version 300 es
precision highp float;precision highp sampler3D;in vec2 q;out vec4 o;
uniform sampler3D N;uniform sampler2D C;uniform vec3 sunD,sunC,skyC,gndC,fogC,zen;uniform vec4 A,B,F;uniform vec2 W0;uniform float n0,enc,nk;
${CLFIELD}
float at(float y,float h){return -R*y+sqrt(R*R*y*y+2.*R*h+h*h);}
void main(){vec2 v=q/.985;float r2=dot(v,v);if(r2>1.05){o=vec4(0,0,0,1);return;}vec3 d=vec3(2.*v.x,1.-r2,2.*v.y)/(1.+r2);d.y=max(d.y,.006);d=normalize(d);
 float c=dot(d,sunD),T=1.;vec3 L=vec3(0);float t0=at(d.y,A.z),t1=at(d.y,A.w);
 float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 S=sunC*.47*nk,hi=(skyC*.62+zen*.55)*nk,lo=mix(fogC,gndC,.5)*.36*nk;float dk=1.-B.w*.72;hi*=mix(1.,.62,B.w);lo=mix(lo*dk,fogC*mix(.92,.62,B.w)*nk,(1.-B.x)*.85);
 if(A.x>.01){float ln=min(t1-t0,42.),far=exp(-t0*.012);int n=int(n0*mix(1.,1.6,(1.-smoothstep(.08,.45,d.y))));float dc=ln/float(n),ds=dc,t=t0+ds*ig*.6,wd=0.,ws=0.;int idle=0;bool fi=false;
  // long steps through clear air, short ones inside a cloud
  for(int i=0;i<n*3;i++){if(T<.012||t>min(t1,120.))break;vec3 p=d*t;float h=(p.y+t*t*(1.-d.y*d.y)/(2.*R)-A.z)/(A.w-A.z);p.y=h*(A.w-A.z);p.xz+=W0;if(!fi){if(dn(p,h,false)>0.){fi=true;idle=0;t-=dc*.8;ds=dc*.26;}else t+=dc;continue;}float s=dn(p,h,true);
   if(s>.002){idle=0;float tau=0.,l=.05,e=0.;for(int j=0;j<5;j++){vec3 b=p+sunD*(e+l*.5);float hh=h+sunD.y*(e+l*.5)/(A.w-A.z);if(hh>1.)break;tau+=dn(b,hh,j<2)*l;e+=l;l*=2.05;}tau*=A.y;
    float a=1.,b=1.,g=1.,li=0.;for(int j=0;j<3;j++){float ph=mix(hg(c,.78*g)*.32,hg(c,-.22*g),.62)+.10;li+=b*exp(-tau*a)*ph;a*=.32;b*=.52;g*=.45;}
    float pw=mix(1.,1.-exp(-(tau+s*A.y*.12)*2.2),.42*sat(.6-c*.6));float up=sat(h*1.15);vec3 am=mix(lo,hi,up*up*.75+.25*up)*(1.-.42*sat(s*1.4)*(1.-up));
    vec3 src=S*li*pw*1.25+am;float x=s*A.y,tr=exp(-x*ds);L+=T*(1.-tr)*src;wd+=T*(1.-tr)*t;ws+=T*(1.-tr);T*=tr;}
   else if(++idle>5){fi=false;ds=dc;}
   t+=ds;}
  // far clouds sink into the haze
  if(ws>0.){float D=wd/ws,k=exp(-D*.021*F.w);k*=smoothstep(.006,.05,d.y);L*=k;T=mix(1.,T,k);}}
 // thin high clouds: streaks combed by the wind, and rows of small tufts
 if(B.y+B.z>.01&&T>.02){float t=at(d.y,8.2);vec2 p=d.xz*t+W0*1.6;vec2 e=normalize(F.xy+.001);p=vec2(dot(p,e),dot(p,vec2(-e.y,e.x)));vec3 w=textureLod(C,p/120.,0.).rgb;vec2 u=p+vec2((w.g-.5)*7.,(w.r-.5)*1.8);
  float big=smoothstep(.40,.74,textureLod(C,p/54.+.37,0.).r*.62+w.b*.38+B.y*.14-.06),fb=textureLod(N,vec3(u.x*.045,u.y*.13+u.x*.012,.2),0.).r*.46+textureLod(N,vec3(u.x*.10+.3,u.y*.33,.5),0.).r*.32+textureLod(N,vec3(u.x*.24,u.y*.78,.8),0.).r*.22,mo=textureLod(N,vec3(p*.47,.1),0.).g;float k=big*smoothstep(.34,.80,fb+(mo-.5)*.22)*B.y*mix(.34,.60,step(.75,nk));
  float m=textureLod(N,vec3(p.x*.115,p.y*.15,.4)+vec3(w.rg*.12,0),0.).g*.7+textureLod(N,vec3(p.x*.31,p.y*.38,.1),0.).g*.3;float mk=smoothstep(.52,.80,m)*smoothstep(.46,.70,w.b*.55+w.r*.5)*B.z*1.5;
  float a=sat(k+mk*(1.-k))*exp(-t*.010*F.w)*smoothstep(.02,.16,d.y);vec3 cc=(sunC*.30*(.75+hg(c,.72)*.17)+skyC*.42)*nk*nk;L+=T*a*cc;T*=1.-a;}
 o=vec4(L*enc,T);}`;

// ---- THE SKY AS A MAP OF LIGHT: the whole sky with its real brightness on the six sides of a cube, 128 x 128 each, with
// sizes that are more and more blurred for rough surfaces. The sun itself is left out, because it is a light of its own.
// One small piece is drawn per frame; every 10 seconds, or when time or weather change, it is made again and fades over in 2 s
const SKYN=128,SKYL=6,SKYT=10,SKYF=[[[0,0,-1],[0,-1,0],[-1,0,0]],[[0,0,1],[0,-1,0],[1,0,0]],[[1,0,0],[0,0,1],[0,-1,0]],[[1,0,0],[0,0,-1],[0,1,0]],[[1,0,0],[0,-1,0],[0,0,-1]],[[-1,0,0],[0,-1,0],[0,0,1]]];
// the shader of the sky (FSK in materials/shaders.js) without the disc of the sun, and with the ground below the horizon
const skyCube=()=>{const cut=(s,a,b,w)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error('sky map: '+a);return s.slice(0,i)+w+s.slice(j)};let s=cut(FSK,'float r=acos(min(s,1.))/.0068;','float g=acos(','');s=cut(s,'exp(-g*52.)*1.5+','exp(-g*14.)','');s=cut(s,'void main(){','void main(){','uniform vec3 grd;\n');
  return cut(s,'o=vec4(c,1);}','o=vec4(c,1);}','if(d.y<0.)c=mix(hz,mix(grd,c,exp(d.y*14.)),(1.-smoothstep(-.03,0.,d.y)));c=min(c,vec3(24.));')};
// blurring: what a surface of roughness r gathers around the direction it mirrors
const FSB=`#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform samplerCube K;uniform vec3 X,Y,Z;uniform float r;
void main(){vec3 n=normalize(X*q.x+Y*q.y-Z);if(r<=0.){o=vec4(textureLod(K,n,0.).rgb,1);return;}float a=r*r,a2=a*a,w=0.;vec3 u=normalize(cross(abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),n)),v=cross(n,u),c=vec3(0);
 for(int i=0;i<48;i++){uint b=uint(i);b=(b<<16u)|(b>>16u);b=((b&0x55555555u)<<1u)|((b&0xAAAAAAAAu)>>1u);b=((b&0x33333333u)<<2u)|((b&0xCCCCCCCCu)>>2u);b=((b&0x0F0F0F0Fu)<<4u)|((b&0xF0F0F0F0u)>>4u);b=((b&0x00FF00FFu)<<8u)|((b&0xFF00FF00u)>>8u);
  vec2 e=vec2((float(i)+.5)/48.,float(b)*2.3283064365386963e-10);float t=6.2831853*e.y,z=sqrt((1.-e.x)/(1.+(a2-1.)*e.x)),s=sqrt(max(0.,1.-z*z));vec3 h=u*cos(t)*s+v*sin(t)*s+n*z,l=2.*z*h-n;float nl=dot(n,l);if(nl<=0.)continue;
  float d=z*z*(a2-1.)+1.,p=a2/(12.566*d*d),L=.5*log2(${(6*SKYN*SKYN/12.566).toFixed(2)}/(48.*p))+.7;c+=textureLod(K,l,clamp(L,0.,6.)).rgb*nl;w+=nl;}
 o=vec4(c/max(w,1e-4),1);}`;
// for the builder: a chrome ball that shows the map sharp, and a grey ball that shows the light it gives, with the sun
const FBL2=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform samplerCube K;uniform vec3 X,Y,Z,sunD,sunC,sh9[9];uniform float as,ok,sunK;
${SHE}
void main(){vec2 p=vec2(q.x*as,q.y-.10)/.42;float s=p.x<0.?-1.:1.;p.x-=s*1.08;float l=dot(p,p);if(l>1.)discard;vec3 k=vec3(p,sqrt(1.-l)),n=normalize(X*k.x+Y*k.y+Z*k.z),v=Z;
 vec3 c=s<0.?textureLod(K,reflect(-v,n),0.).rgb*.92:.26*(shE(n)+sunC*sunK*max(dot(n,sunD),0.));o=vec4(ok>.5?c:vec3(.2,0.,.2),1);}`;
class SkyMap{
  constructor(sky){this.sky=sky;this.R=sky.R;this.st=0;this.key=this.job=null;this.at=0;this.left=0;this.ok=false}
  // Low keeps the plain colours of the sky, and pays nothing for the map
  want(){const R=this.R;return R.hdr&&!this.dead&&(R.qi>0||R.vk===2)&&!R.gl.isContextLost()}
  tick(S){if(this.want())this.step(S.env,S)}
  // the editor stands still: only what is new is made, not a new sky every 10 seconds
  idle(E){if(!E||!this.want()||this.sky.st<3||this.ok&&this.key===E&&!this.job&&!this.left)return false;this.step(E,null);return!this.dead}
  tex(mips){const gl=this.R.gl,t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,mips,gl.RGBA16F,SKYN,SKYN);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_CUBE_MAP,a,b);gl.bindTexture(gl.TEXTURE_CUBE_MAP,null);return t}
  // draws all sides f0..f1 of one size l of cube t
  sides(t,l,f0,f1,u){const gl=this.R.gl,n=SKYN>>l;gl.bindFramebuffer(gl.FRAMEBUFFER,this.f);gl.viewport(0,0,n,n);for(let i=f0;i<f1;i++){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,t,l);const[a,b,c]=SKYF[i];gl.uniform3fv(u.X,a);gl.uniform3fv(u.Y,b);gl.uniform3fv(u.Z,c);gl.drawArrays(gl.TRIANGLES,0,3)}}
  // one small piece of work
  step(E,S){const sky=this.sky,R=this.R,gl=R.gl;try{
    if(!this.pC){this.pC=R.prog(VQ,skyCube());this.pB=R.prog(VQ,FSB);if(!sky.pV)sky.pV=R.prog(VQ,FCL);return}if(!this.ready){if(!R.ready(this.pC)||!R.ready(this.pB)||!R.ready(sky.pV))return;this.ready=true;this.src=this.tex(8);this.nw=this.tex(SKYL);this.out=this.tex(SKYL);this.f=gl.createFramebuffer();this.cm=sky.tex2(384)}}catch(e){console.warn(e);this.dead=true;return}
    const now=performance.now();
    // fading over: each step adds an equal part of the new map to the one in use
    if(this.left>0){const q=Math.max(1,Math.min(this.left,Math.round((now-this.ft)/2000*20)));if(now-this.ft<100&&this.ok&&S)return;this.ft=now;sky.state();gl.useProgram(this.pB.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_CUBE_MAP,this.nw);gl.uniform1i(this.pB.u.K,0);const a=this.ok?q/this.left:1;if(a<1){gl.enable(gl.BLEND);gl.blendColor(0,0,0,a);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}
      gl.uniform1f(this.pB.u.r,0);for(let l=0;l<SKYL;l++){gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_BASE_LEVEL,l);this.sides(this.out,l,0,6,this.pB.u)}gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_BASE_LEVEL,0);gl.disable(gl.BLEND);this.end();this.left=this.ok?this.left-q:0;this.ok=true;return}
    if(!this.job||this.job.key!==E){if(!this.job&&this.ok&&this.key===E&&now-this.at<(this.R.skyEv||SKYT)*1000)return;const e=S?lightAt(S):E;this.job={key:E,E:e,n:0,S:{env:e,time:S?S.time:0,eye:S?S.eye:[0,2,0]},c:sky.live||!sky.cur||sky.cur.E!==E?{m:this.cm,E:e,i:0,n:3,n0:30,off:[...sky.off],clock:sky.clock}:null}}
    const J=this.job;
    // first the clouds, in small pieces, unless the painted sky has them already
    if(J.c&&J.c.i<9){sky.tiles(J.c,1);gl.depthMask(true);return}
    if(J.n<6){const p=this.pC,u=p.u,e=J.E,m=J.c?{...J.c.m,off:J.c.off,E:e}:sky.cur,g=[0,1,2].map(i=>(e.g3[i]+e.g3[i+3]+e.g3[i+6])/3*(e.skyC[i]+e.sunC[i]*Math.max(0,e.sunD[1]))*.92);sky.table(e);sky.state();R.uni(p,J.S,M4.id());gl.uniform2f(u.tn,1,1);gl.uniform2f(u.of,0,0);gl.uniform1f(u.stars,e.stars);gl.uniform1f(u.night,e.night?1:0);gl.uniform1f(u.fl,0);gl.uniform3fv(u.grd,g);sky.bind(p,e);
      for(const[i,n]of[[10,'cA'],[11,'cB']])if(u[n]!==undefined){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,m.t)}const dx=m.off[0]-sky.off[0],dy=m.off[1]-sky.off[1];gl.uniform4f(u.cM,dx,dy,dx,dy);gl.uniform4f(u.cK,1,1,1/sky.enc,e.cl.base+.35);
      this.sides(this.src,0,J.n,J.n+1,u);this.end();if(++J.n===6){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_CUBE_MAP,this.src);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.bindTexture(gl.TEXTURE_CUBE_MAP,null)}return}
    const l=J.n-6;sky.state();gl.useProgram(this.pB.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_CUBE_MAP,this.src);gl.uniform1i(this.pB.u.K,0);gl.uniform1f(this.pB.u.r,l/(SKYL-1));this.sides(this.nw,l,0,6,this.pB.u);this.end();if(++J.n===6+SKYL){this.key=J.key;this.at=now;this.left=20;this.ft=now-1000;this.job=null}}
  end(){const gl=this.R.gl;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_CUBE_MAP,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.depthMask(true)}
  // the two balls of the builder
  show(S){const R=this.R,gl=R.gl,V=R.V,E=S.env;if(!this.pS)this.pS=R.prog(VQ,FBL2);if(!R.ready(this.pS))return;const u=this.pS.u;gl.useProgram(this.pS.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_CUBE_MAP,this.ok?this.out:null);gl.uniform1i(u.K,0);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10]);gl.uniform3fv(u.sunD,E.sunD);gl.uniform3fv(u.sunC,E.sunC);gl.uniform3fv(u.sh9,E.sh9);gl.uniform1f(u.sunK,E.sunK);gl.uniform1f(u.as,R.W/R.H);gl.uniform1f(u.ok,this.ok?1:0);gl.bindVertexArray(R.eV);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);gl.bindTexture(gl.TEXTURE_CUBE_MAP,null)}
}
// THE SHADOWS OF THE CLOUDS: how much sun comes through the same field of clouds you see, for every place on the ground (at height 0, along the sun), 8 km around
// you. It is worked out in small tiles, moves with the wind and is made again when you have gone far or the clouds have changed shape
const CSW=8000,CSN=512;
const FCS=`#version 300 es
precision highp float;precision highp sampler3D;in vec2 q;out vec4 o;uniform sampler3D N;uniform sampler2D C;uniform vec4 A,B,F,M;uniform vec3 sunD;
${CLFIELD}
void main(){vec2 x=(M.xy+q*${(CSW/2).toFixed(1)})/M.w;float sy=max(sunD.y,.12),tk=A.w-A.z,t=0.;vec2 s=sunD.xz/sy;for(int i=0;i<10;i++){float h=(float(i)+.5)/10.;vec2 e=x+s*(A.z+h*tk);t+=dn(vec3(e.x,h*tk,e.y),h,false);}t*=A.y*tk*.1/max(sy,.6);o=vec4(exp(-t*.38),exp(-t*.06),0,1);}`;
class Sky{
  constructor(R){this.R=R;const gl=R.gl,one=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t};this.none=one();this.cov=this.sun=this.none;this.air=gl.createTexture();this.airE=null;this.clock=300;this.off=[0,0];this.last=null;this.n=0;this.st=0;this.cur=this.old=null;this.fade=0;this.show=0;this.job=null;this.pool=[];this.enc=R.hdr?1:.25;this.cube=new SkyMap(this)}
  // size of the picture on each graphics level
  size(){return this.force||[640,1024,1536][this.R.qi||0]||1024}
  tex2(w,f8){const gl=this.R.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);const h=!f8&&this.R.hdr;gl.texStorage2D(gl.TEXTURE_2D,1,h?gl.RGBA16F:gl.RGBA8,w,w);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,f8?gl.REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,f8?gl.REPEAT:gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w}}
  // the table with the colours of the air
  table(E){if(this.airE===E||!E.air)return;const gl=this.R.gl;this.airE=E;gl.bindTexture(gl.TEXTURE_2D,this.air);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,LW,LH,0,gl.RGBA,gl.FLOAT,E.air);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b)}
  state(){const gl=this.R.gl;gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.bindVertexArray(this.R.eV)}
  // one small piece of work. Nothing here ever waits for the graphics card
  work(E,k=1){const R=this.R,gl=R.gl;if(this.dead||gl.isContextLost())return;
    if(this.st===0){this.pN=R.prog(VQ,FNZ);this.st=1;return}
    if(this.st===1){try{if(!R.ready(this.pN))return}catch(e){console.warn(e);this.dead=true;return}
      const t=this.n3=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,t);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA8,64,64,64);for(const a of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,a,gl.REPEAT);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);this.f3=gl.createFramebuffer();this.z=0;this.st=2;return}
    if(this.st===2){this.state();gl.useProgram(this.pN.p);if(this.z<64){gl.uniform1i(this.pN.u.m,0);gl.bindFramebuffer(gl.FRAMEBUFFER,this.f3);gl.viewport(0,0,64,64);for(let i=0;i<8*k&&this.z<64;i++,this.z++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,this.n3,0,this.z);gl.uniform1f(this.pN.u.z,(this.z+.5)/64);gl.drawArrays(gl.TRIANGLES,0,3)}}
      else{const c=this.tex2(512,true);gl.bindFramebuffer(gl.FRAMEBUFFER,c.f);gl.viewport(0,0,512,512);gl.uniform1i(this.pN.u.m,1);gl.drawArrays(gl.TRIANGLES,0,3);this.cov=c.t;this.st=3}return}
    if(this.live)return;if(!this.pV){this.pV=R.prog(VQ,FCL);return}try{if(!R.ready(this.pV))return}catch(e){console.warn(e);this.dead=true;return}const J=this.job;if(!J){const s=this.size();for(const m of this.pool.filter(m=>m.w!==s)){gl.deleteTexture(m.t);gl.deleteFramebuffer(m.f)}this.pool=this.pool.filter(m=>m.w===s);const m=this.pool.pop()||this.tex2(s);this.job={m,E,i:0,n:Math.ceil(s/128),off:[...this.off],clock:this.clock};return}
    this.tiles(J,k);
    if(J.i>=J.n*J.n){if(this.old)this.pool.push(this.old);this.old=this.cur;this.cur={...J.m,off:J.off,E:J.E,clock:J.clock};this.fade=this.old?0:1;this.job=null;return true}}
  // tiles of 128 x 128, from the horizon in front to the back
  tiles(J,k){const gl=this.R.gl;this.state();const u=this.pV.u,c=J.E.cl,e=J.E,p=this.pV.p;gl.useProgram(p);for(const[i,n,t,x]of[[0,'N',gl.TEXTURE_3D,this.n3],[1,'C',gl.TEXTURE_2D,this.cov]]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(t,x);gl.uniform1i(u[n],i)}for(const n of['sunD','sunC','skyC','gndC','fogC','zen'])if(u[n])gl.uniform3fv(u[n],e[n]);
    this.R.pressU(u,2,J.off,c);gl.uniform4f(u.A,c.cov,c.den,c.base,c.top);gl.uniform4f(u.B,c.puff,c.ci,c.mac,c.dark);gl.uniform4f(u.F,e.wnd[0],e.wnd[1],J.clock*.00016,.6+.4*c.air);gl.uniform2f(u.W0,...J.off);gl.uniform1f(u.n0,J.n0||[34,44,54][this.R.qi||0]||44);gl.uniform1f(u.enc,this.enc);gl.uniform1f(u.nk,e.night?.5:1);
    gl.bindFramebuffer(gl.FRAMEBUFFER,J.m.f);gl.viewport(0,0,J.m.w,J.m.w);gl.enable(gl.SCISSOR_TEST);for(;k-->0&&J.i<J.n*J.n;J.i++){gl.scissor(J.i%J.n*128,Math.floor(J.i/J.n)*128,128,128);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  // time goes on: wind, blending from one picture to the next, and when to begin a new one
  move(E,time){const dt=this.last===null?0:clamp(time-this.last,0,.2);this.last=time;const v=(.007+.013*E.wnd[2])*1.5;this.clock+=dt;this.off[0]-=E.wnd[0]*v*dt;this.off[1]-=E.wnd[1]*v*dt;if(this.live&&this.st===3)this.show=Math.min(1,this.show+Math.max(dt,.016)*.7);if(this.cur&&!this.live){this.show=Math.min(1,this.show+Math.max(dt,.016)*.7);this.fade=Math.min(1,this.fade+Math.max(dt,.016)/(this.cur.E!==this.old?.E?1.2:7))}}
  due(E){return!this.cur||this.cur.E!==E||this.cur.w!==this.size()||this.clock-this.cur.clock>(E.wnd[2]>1?9:14)}
  // called once in every frame that is drawn
  tick(S){const E=S.env;this.sunMap(E,S);this.live=this.R.lc.want();if(this.live)this.job=null;this.table(lightAt(S));this.move(E,S.time);if(this.job&&this.job.E!==E)this.job.i=0,this.job.E=E,this.job.off=[...this.off],this.job.clock=this.clock;if(S.fogD===0||S.bg)return;if(++this.n<4)return;const first=!this.cur||this.cur.E!==E;if(this.st<3||!this.live&&(this.job||this.due(E)&&this.fade>=1))this.work(E,first?(this.R.gpu>14?1:3):this.n%3?0:1);else this.cube.tick(S)}
  // the editor stands still most of the time: the sky goes on without drawing the scene. True when a new one is ready
  idle(E){const a=this.idle_(E),b=this.cube.idle(E);return a||b}
  idle_(E){if(this.live=this.R.lc.want()){if(!E||this.dead)return false;const s=this.st<3;if(s)this.work(E,this.R.gpu>14?1:2);return s||!this.R.lc.ok()||this.R.lc.vis<1||this.show<1}if(!E||!E.air||this.dead||this.cur&&this.cur.E===E&&!this.job)return!!this.cur&&!this.dead&&(this.show<1||this.fade<1);this.table(E);if(this.job&&this.job.E!==E)this.job.i=0,this.job.E=E;return this.work(E,this.R.gpu>14?1:2)===true||this.st===3&&!!this.cur&&this.fade<1}
  finish(E){if(this.live=this.R.lc.want()){for(let i=0;i<4000&&this.st<3;i++){this.work(E,99);if(this.st===1)this.R.gl.finish()}this.show=1;return}for(let i=0;i<4000&&(this.st<3||this.job||!this.cur||this.cur.E!==E);i++){this.work(E,99);if(this.st===1)this.R.gl.finish()}this.fade=this.show=1}
  // what the sky shader needs
  bind(p,E){const gl=this.R.gl,u=p.u;if(u.moP){const c=E.moon??.52,s=Math.sqrt(Math.max(0,1-c*c)),d=[s*.957,s*.291,c];gl.uniform4f(u.moP,...d,E.night?(E.fair?clamp(1-E.sunC[1]*(E.sunK||0)*.75,.62,1):clamp(1-E.sunC[1]*(E.sunK||0)*2.25,.05,1))*clamp(1-(E.fogD-.0004)/.003,0,1):1)}const B=(i,n,t)=>{if(u[n]===undefined)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u[n],i)},a=this.cur,b=this.old&&this.fade<1?this.old:a,d=m=>m?[m.off[0]-this.off[0],m.off[1]-this.off[1]]:[0,0];B(9,'aT',this.air);B(10,'cA',a?a.t:this.none);B(11,'cB',b?b.t:this.none);gl.uniform4f(u.cM,...d(a),...d(b));gl.uniform4f(u.cK,a&&!this.live?this.show:0,this.fade,1/this.enc,a?a.E.cl.base+.35:1.6);const f=E.fogD;gl.uniform2f(u.ov,.05+.5*clamp((f-.0025)/.006,0,1),1-clamp((f-.0062)/.009,0,1)*.93)}
  // shadows of the same clouds on the ground
  sunMap(E,S){const R=this.R,gl=R.gl,c=E.cl;if(this.st<3||!c||!S.eye||S.fogD===0||S.bg||this.dead||!R.bandsOf(S)&&!R.go.may('cloudsun')){if(R.go.no('cloudsun'))this.csN=null;return}try{if(!this.pCS){this.pCS=R.prog(VQ,FCS);return}if(!R.ready(this.pCS))return}catch(e){console.warn(e);return}
    if(!this.cs)this.cs=[0,1].map(()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.log2(CSN)+1,gl.RGBA8,CSN,CSN);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{t,f}});
    const n=this.csN,lw=!R.qi;if(lw&&n&&this.n%4)return;const sy=Math.max(E.sunD[1],.12),k=CSW/CSN*8,at=[S.eye[0]-E.sunD[0]/sy*S.eye[1],S.eye[2]-E.sunD[2]/sy*S.eye[1]];let J=this.csJ;
    if(J&&J.c!==c)J=this.csJ=null;if(!J){if(n&&n.c===c&&v3.dot(n.sd,E.sunD)>.99997&&Math.hypot(at[0]-n.x,at[1]-n.z)<900&&this.clock-n.clock<(lw?25:7))return;J=this.csJ={c,sd:[...E.sunD],x:Math.round(at[0]/k)*k,z:Math.round(at[1]/k)*k,off:[...this.off],clock:this.clock,i:0,m:n&&n.m===this.cs[0]?this.cs[1]:this.cs[0],fast:!n||n.c!==c||v3.dot(n.sd,E.sunD)<.9995}}
    this.state();const u=this.pCS.u;gl.useProgram(this.pCS.p);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.cov);gl.uniform1i(u.C,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,this.n3);gl.uniform1i(u.N,0);R.pressU(u,2,J.off,c);gl.uniform4f(u.A,c.cov,c.den,c.base,c.top);gl.uniform4f(u.B,c.puff,c.ci,c.mac,c.dark);gl.uniform4f(u.F,E.wnd[0],E.wnd[1],J.clock*.00016,1);gl.uniform4f(u.M,J.x+J.off[0]*CLM,J.z+J.off[1]*CLM,0,CLM);gl.uniform3fv(u.sunD,J.sd);
    gl.bindFramebuffer(gl.FRAMEBUFFER,J.m.f);gl.viewport(0,0,CSN,CSN);gl.enable(gl.SCISSOR_TEST);for(let q=J.fast?lw?2:4:1;q-->0&&J.i<64;J.i++){gl.scissor(J.i%8*64,(J.i>>3)*64,64,64);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.depthMask(true);
    if(J.i>=64){gl.bindTexture(gl.TEXTURE_2D,J.m.t);gl.generateMipmap(gl.TEXTURE_2D);gl.bindTexture(gl.TEXTURE_2D,null);this.csN=J;this.csJ=null;this.sun=J.m.t}}
  shade(u,E,map){const gl=this.R.gl,c=E.cl,n=this.csN,a=!map&&this.st===3&&c&&n&&!this.R.go.no('cloudsun')?this.show*(E.night?.5:1)*clamp((.9-c.cov)*4,0,1):0;if(!a){gl.uniform4f(u.cO,0,0,1,0);return}gl.uniform4f(u.cO,.5-(n.x+(n.off[0]-this.off[0])*CLM)/CSW,.5-(n.z+(n.off[1]-this.off[1])*CLM)/CSW,Math.max(E.sunD[1],.12),a)}
}
