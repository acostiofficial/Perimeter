"use strict";
// LOOKS: the colours of the finished picture. Everything is worked out once into a table of 32 x 32 x 32 colours, and the last step of the picture
// (FCM in materials/shaders.js) only looks each point up in it. The order inside: white balance, contrast, shadows / midtones / highlights, saturation,
// film curve, a .cube table of your own, then the settings of your screen. A new table is made only when something changed; two tables blend in 1.5 seconds

// GTN: points along each side. GTLOG, GTTOP: the table reaches up to 2^GTTOP / GTLOG of light, in equal steps of brightness. GTBLEND: seconds from one look to the next
const GTN=32,GTLOG=128,GTTOP=13,GTBLEND=1.5,GSTR=80;
// ---- a look in numbers. te: temperature (+ warm), ti: tint (+ magenta), co: contrast, sa: saturation, ol: greens towards olive (- fresher), bl: blue,
// li: lightest black, ke: how much strong and bright colours keep of themselves when sa takes colour out, gs: how much greens keep, sh mi hi: colour of shadows, midtones,
// highlights, es em eh: how much lighter these are, in stops
const GKEYS=['te','ti','co','sa','ol','bl','li','ke','gs','es','em','eh','gn','gh','lf'],GZERO={gn:0,gh:0,lf:0,te:0,ti:0,co:1,sa:1,ol:0,bl:1,li:0,ke:0,gs:0,es:0,em:0,eh:0,sh:[1,1,1],mi:[1,1,1],hi:[1,1,1]};
const gradeOf=(o={})=>({...GZERO,...o});
const gradeMix=(a,b,k)=>{if(k<=0)return a;if(k>=1)return b;const o={};for(const n of GKEYS)o[n]=lerp(a[n],b[n],k);for(const n of['sh','mi','hi'])o[n]=a[n].map((v,i)=>lerp(v,b[n][i],k));return o};
// clear weather in the order of THEMES: summer, desert, winter, spring, autumn. Then dusk and night, which come in with the height of the sun
const GRADES={
  day:[gradeOf({ol:.35,hi:[1.045,1,.945],co:1.01}),gradeOf({te:.22,co:1.08,hi:[1.03,1,.96],sh:[.93,1.01,1.05]}),gradeOf({sa:.85,sh:[.93,.99,1.08]}),gradeOf({ol:-.10,sa:.99,co:1.05,sh:[.95,1,1.06]}),gradeOf({mi:[1.055,1,.90],sh:[1.06,.99,.90],bl:.93,ol:.12})],
  dusk:gradeOf({sa:1.13,co:1.13,es:-.16,eh:.62,em:.04,hi:[1.11,.985,.88],mi:[1.04,.985,.985],sh:[1.0,.955,1.09]}),
  night:gradeOf({sa:.65,ke:1,sh:[.94,.98,1.09],mi:[.97,.99,1.05]}),
  // pictures of devices: they get neither season nor weather. camera is used by the drone by day, thermal is prepared and not used yet
  satellite:gradeOf({sa:.68,co:1.09}),camera:gradeOf({sa:.50,co:1.16,ti:-.22,mi:[.98,1.02,.98]}),thermal:gradeOf({sa:0,co:1.3,sh:[.6,.7,1.6],hi:[1.5,1,.5]})};
// what the weather adds, W: map/seasons.js. It is laid over the season, never in its place, and follows the strength of rain and snow
function gradeSky(g,W){const o={...g},t=(n,k)=>{o[n]=o[n].map((v,i)=>v*k[i])},r=Math.min(1.5,W.rain||0),s=Math.min(1.5,(W.snow||0)/1.6),d=Math.min(1,(W.dust||0)/1.7),f=!r&&!s&&!d?sstep(.0055,.0125,W.fog):0;
  if(r){o.co*=1-.08*Math.min(1.2,r);o.sa*=1-.15*Math.min(1.25,r);o.te-=.16*Math.min(1.2,r);o.gs=.75}if(W.thunder){const k=Math.min(1,W.thunder/2);o.em-=.14*k;t('mi',[1-.03*k,1+.015*k,1-.015*k])}
  if(f){o.co*=1-.10*f;o.li=Math.max(o.li,.028*f);o.sa*=1-.25*f}if(d>.5){o.te+=.45*d;o.bl*=1-.16*d;o.co*=1-.08*d}else if(d){o.te+=.15*d;o.co*=1.02}
  if(s){o.te-=.16*s;o.sa*=1-.12*s;o.co*=1-.03*s}if(!r&&!s&&!f&&!d&&W.wind>1){o.co*=1.04;o.sa*=1.04}
  // deeper shade and a little more contrast in dry air, as in a photograph
  if(!r&&!s&&!f&&!d){o.co*=1.06;o.es-=.16;o.sa*=1.03}return o}
// the look of a mission: season, height of the sun (E.look: day, dusk, night), weather
function gradeOfSky(M,W,E){const[a,b,c]=E.look,D=GRADES.day[M.theme],o={},T=[D,gradeMix(GRADES.dusk,D,.30),gradeMix(GRADES.night,D,.12)];for(const n of GKEYS)o[n]=T[0][n]*a+T[1][n]*b+T[2][n]*c;for(const n of['sh','mi','hi'])o[n]=[0,1,2].map(i=>T[0][n][i]*a+T[1][n][i]*b+T[2][n][i]*c);
  // the hour before sunset: golden, but with a rosy, pale sky instead of a yellow one
  const q=M.hr!=null&&!W.rain&&!W.snow&&!W.dust&&!(W.grey>.5)?sstep(3.5,7,E.elv)*(1-sstep(13,24,E.elv)):0;if(q){o.hi=o.hi.map((v,i)=>v*[1,.985,1.20][i]**q);o.mi=o.mi.map((v,i)=>v*[1,.985,1.10][i]**q);o.ti+=.22*q;o.em+=.16*q}if(NATURAL.on&&b>0){/* the evening look without its hard, muddy shade */o.co=lerp(o.co,1.03,.75*b);o.sa=lerp(o.sa,1.0,.55*b);o.es+=.20*b}return gradeSky(o,W)}
// your own sliders (-1 to 1) on top of it
const GSLIDE=[['te','Temperature','cooler','warmer',.8],['ti','Tint','greener','more magenta',.8],['co','Contrast','softer','harder',.30],['sa','Saturation','greyer','more colour',.60],['es','Shadows','darker','lighter',.8],['em','Midtones','darker','lighter',.7],['eh','Highlights','darker','lighter',.8],['gn','Greens','greyer','fresher',1],['gh','Colour of greens','yellower','bluer',1],['lf','Lifted shadows','deeper','paler',1]];
const gradeOwn=(g,U,k)=>{const o={...g};for(const[n,,,,m]of GSLIDE){const v=(U?.[n]||0)*m*k;if(!v)continue;if(n==='co'||n==='sa')o[n]*=1+v;else o[n]+=v}return o};

// ---- film curves
const gACES=(r,g,b)=>{const f=x=>(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081),x=f(.59719*r+.35458*g+.04823*b),y=f(.076*r+.90834*g+.01566*b),z=f(.0284*r+.13383*g+.83777*b),c=v=>v<0?0:v>1?1:v;return[c(1.60475*x-.53108*y-.07367*z),c(-.10208*x+1.10813*y-.00605*z),c(-.00327*x-.07276*y+1.07602*z)]};
const toScreen=v=>v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055;
// the softer one: middle grey as bright as before, black at 1.2 %, light rolls off slowly. GC: contrast, shoulder, brightest light, then two numbers that keep the middle grey
const GBLACK=.012,GC=(()=>{const a=1.45,d=.95,mx=16,i=.18,m=Math.pow(gACES(.2304,.2304,.2304)[1],1/2.2),q=(m-GBLACK)/(1-GBLACK),o=((q+.055)/1.055)**2.4,A=mx**a,u=mx**(a*d),v=i**(a*d),w=i**a;return[a,a*d,(A*o-w)/((u-v)*o),(u*w-A*v*o)/((u-v)*o)]})();
const gSoft=x=>x<=0?0:Math.min(1,Math.pow(x,GC[0])/(Math.pow(x,GC[1])*GC[2]+GC[3]));
// the colour of a light keeps its hue on the way to white: half of it is the curve of its brightness, half the curve of each colour
function gFilm(r,g,b){const Y=.2126*r+.7152*g+.0722*b;if(Y<=0)return[0,0,0];const f=gSoft(Y),k=f/Y,m=.50,w=.55*sstep(.70,1,f),o=[lerp(gSoft(r),r*k,m),lerp(gSoft(g),g*k,m),lerp(gSoft(b),b*k,m)],mx=Math.max(o[0],o[1],o[2]),q=mx>1?(1-f)/Math.max(1e-6,mx-f):1;return o.map(v=>lerp(f+(v-f)*q,f,w))}

// AGX, the curve of Troy Sobotka (the numbers are those of the short version by Benjamin Wrensch, also in three.js): bright light rolls off softly and loses its colour on
// the way to white, as on film. GAX: so bright that middle grey stays where it was, a touch lighter
const gAgx1=x=>{x=x<0?0:x>1?1:x;const a=x*x,b=a*a;return Math.max(0,15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232)};
const gAgx=(r,g,b)=>{const l=v=>(Math.log2(Math.max(v,1e-10))+12.47393)/16.5,x=gAgx1(l(.842479*r+.0784336*g+.0792237*b)),y=gAgx1(l(.0423282*r+.8784686*g+.0791661*b)),z=gAgx1(l(.0423757*r+.0784336*g+.879143*b));return[1.196879*x-.0980209*y-.0990297*z,-.0528969*x+1.1519031*y-.0989612*z,-.0529716*x-.0980435*y+1.1510737*z]};
const GAX=(()=>{const want=(GBLACK+(1-GBLACK)*toScreen(gSoft(.18)))*1.05;let a=.05,b=2;for(let i=0;i<40;i++){const m=(a+b)/2;if(gAgx(.18*m,.18*m,.18*m)[1]<want)a=m;else b=m}return(a+b)/2})();
// what comes after the curve: greens quieter and towards olive, dark places lifted and a little cool, a gentle S in the middle. gn gh lf: your sliders
function gNat(c,g,nk=0){let[r,e,b]=c.map(v=>v<0?0:v>1?1:v);const mx=Math.max(r,e,b),mn=Math.min(r,e,b),d=mx-mn;if(d>1e-4){let h=mx===r?((e-b)/d+6)%6:mx===e?(b-r)/d+2:(r-e)/d+4;h*=60;const w=sstep(52,84,h)*(1-sstep(158,186,h));if(w>0){const sh=(-13+g.gh*26)*w,k=lerp(1,clamp(.68+g.gn*.55,0,1.5),w),H=(h+sh)/60,l=.3*r+.59*e+.11*b,f=n=>{const q=(n+H*2)%12;return Math.max(-1,Math.min(1,Math.min(q-3,9-q)))},L=(mx+mn)/2,A=d/2,C=[L-A*f(0),L-A*f(8),L-A*f(4)],m=.3*C[0]+.59*C[1]+.11*C[2];[r,e,b]=C.map(v=>clamp(l+(v-m)*k,0,1))}}
  const S=v=>v+(v*v*(3-2*v)-v)*.26,L=.036*(1+g.lf)*(1-.72*nk);return[r,e,b].map((v,i)=>{v=S(v);return Math.max(0,v+L*[.86,.97,1.17][i]*Math.pow(1-v,3))})}

// ---- the table. A: {g look, gr old colour of the light, k strength 0 to 1, film 0 as before 1 softer, cube, ck how much of it, br co your screen, eye 0 1 2}
// fills F (Float32Array GTN^3 x 4). A generator: it stops after every four layers, so it can be spread over several pictures
function*gradeOn(A,F){const N=GTN,g=A.film===2?{...gradeMix(GZERO,A.g,A.k)}:gradeMix(GZERO,A.g,A.k);if(A.film===2){g.te+=.36;g.ol*=.6;g.co*=.99}const old=A.gr.map(v=>Math.pow(v,1-A.k)),L=new Float32Array(N);for(let i=0;i<N;i++)L[i]=(Math.pow(2,i/(N-1)*GTTOP)-1)/GTLOG;
  const wb=[1+.16*g.te+.05*g.ti,1-.09*g.ti,(1-.18*g.te+.05*g.ti)*g.bl],wl=.2126*wb[0]+.7152*wb[1]+.0722*wb[2],W=wb.map((v,i)=>v/wl*old[i]),nl=c=>{const l=.2126*c[0]+.7152*c[1]+.0722*c[2];return c.map(v=>v/l)},sh=nl(g.sh),mi=nl(g.mi),hi=nl(g.hi),film=A.film,B=A.br||0,K=A.co||0,cu=A.ck>0?A.cube:null,P=.18,out=[0,0,0];
  for(let z=0,p=0;z<N;z++){for(let y=0;y<N;y++)for(let x=0;x<N;x++,p+=4){let r=L[x]*W[0],e=L[y]*W[1],b=L[z]*W[2],Y=.2126*r+.7152*e+.0722*b;
      if(Y>0){if(g.co!==1){const k=Math.pow(Math.max(Y,1e-5)/P,g.co-1);r*=k;e*=k;b*=k;Y*=k}
        // zones: shadows from three stops under middle grey, highlights from three stops above it
        const s=Math.log2(Math.max(Y,1e-6)/P),ws=1-sstep(-3.4,-.4,s),wh=sstep(.4,3.2,s),wm=1-ws-wh,u=Math.pow(2,g.es*ws+g.em*wm+g.eh*wh);r*=(sh[0]*ws+mi[0]*wm+hi[0]*wh)*u;e*=(sh[1]*ws+mi[1]*wm+hi[1]*wh)*u;b*=(sh[2]*ws+mi[2]*wm+hi[2]*wh)*u;Y=.2126*r+.7152*e+.0722*b;
        const mx=Math.max(r,e,b),mn=Math.min(r,e,b),ch=mx>0?(mx-mn)/mx:0,gn=e>=mx&&mx>0?clamp((e-Math.max(r,b))/e*3.2,0,1):0;if(g.ol&&gn)r+=g.ol*gn*(e-r)*.45;
        let S=g.sa;if(S<1){if(g.ke)S=lerp(S,1,g.ke*Math.max(sstep(.5,2,mx),sstep(.55,.85,ch)*sstep(.12,.45,mx)));if(g.gs&&gn)S=lerp(S,1,g.gs*gn)}if(S!==1){r=Math.max(0,Y+(r-Y)*S);e=Math.max(0,Y+(e-Y)*S);b=Math.max(0,Y+(b-Y)*S)}}
      let c;if(film===2){const x=GAX*(1-.30*(A.nk||0));c=gNat(gAgx(r*x,e*x,b*x),g,A.nk||0)}else if(film){c=gFilm(r,e,b).map(v=>GBLACK+(1-GBLACK)*toScreen(v));const l=.3*c[0]+.59*c[1]+.11*c[2];c=c.map(v=>l+(v-l)*1.07)}else{c=gACES(r*1.28,e*1.28,b*1.28).map(v=>Math.pow(v,1/2.2));const l=.3*c[0]+.59*c[1]+.11*c[2];c=c.map(v=>l+(v-l)*1.1)}
      if(g.li)c=c.map(v=>g.li+(1-g.li)*v);if(cu){cubeAt(cu,c,out);c=c.map((v,i)=>lerp(v,out[i],A.ck))}
      if(B||K||A.eye)c=onScreen(c,B,K,A.eye);F[p]=clamp(c[0],0,1);F[p+1]=clamp(c[1],0,1);F[p+2]=clamp(c[2],0,1);F[p+3]=1}
    if(z%4===3)yield}}
// the settings of your screen: B brightness and K contrast (-1 to 1), eye: 1 red and green, 2 blue and yellow look alike. What such an eye cannot tell apart is moved into colours it can
function onScreen(c,B,K,eye){if(eye){const l=c.map(v=>Math.pow(clamp(v,0,1),2.2)),s=eye===1?[.32*l[0]+.68*l[1],.32*l[0]+.68*l[1],-.02*l[0]+.02*l[1]+l[2]]:[l[0]+.13*l[1]-.13*l[2],.87*l[1]+.13*l[2],.87*l[1]+.13*l[2]],d=l.map((v,i)=>v-s[i]);
    if(eye===1){l[2]+=.75*d[0];l[1]+=.45*d[0];l[0]+=.25*d[0]}else{l[0]+=.65*d[2];l[1]+=.35*d[2]}c=l.map(v=>Math.pow(clamp(v,0,1),1/2.2))}
  return c.map(v=>{v=clamp(v,0,1);if(K)v=clamp(.45+(v-.45)*(1+K*.35),0,1);return B?Math.pow(v,Math.pow(2,-B*.55)):v})}

// ---- .cube files. Any size from 2 to 65 is turned into a table of GTN points a side
function cubeRead(text){let n=0,lo=[0,0,0],hi=[1,1,1],title='';const V=[];let ln=0;for(const s0 of String(text).split(/\r\n|\r|\n/)){ln++;const s=s0.replace(/#.*/,'').trim();if(!s)continue;const w=s.split(/\s+/),k=w[0].toUpperCase();if(k==='TITLE'){title=s.slice(5).replace(/"/g,'').trim().slice(0,60);continue}if(k==='LUT_1D_SIZE')throw Error('This is a 1D table. Export a 3D table (LUT_3D_SIZE)');if(k==='LUT_3D_SIZE'){n=+w[1];if(!Number.isInteger(n)||n<2||n>65)throw Error('Line '+ln+': the size '+w[1]+' cannot be used. Use 17, 32, 33 or 64 points');continue}
      if(k==='DOMAIN_MIN'||k==='DOMAIN_MAX'){const v=w.slice(1,4).map(Number);if(v.length<3||!v.every(Number.isFinite))throw Error('Line '+ln+': '+k+' needs three numbers');if(k==='DOMAIN_MIN')lo=v;else hi=v;continue}if(/^[A-Z_]/.test(k)&&!/^(NAN|INF)/.test(k))continue;
      if(!n)throw Error('Line '+ln+': colours before LUT_3D_SIZE');const v=w.map(Number);if(v.length<3||!v.slice(0,3).every(Number.isFinite))throw Error('Line '+ln+': three numbers expected');V.push(v[0],v[1],v[2]);if(V.length>n*n*n*3)throw Error('Too many colours: '+n+' points need '+n*n*n)}
  if(!n)throw Error('LUT_3D_SIZE is missing. This is not a 3D .cube file');if(V.length!==n*n*n*3)throw Error('The file has '+V.length/3+' colours, but '+n+' points need '+n*n*n);if(hi.some((v,i)=>v<=lo[i]))throw Error('DOMAIN_MAX must be larger than DOMAIN_MIN');
  const T={n,d:V},o=new Uint8Array(GTN**3*3),q=[0,0,0];let p=0;for(let z=0;z<GTN;z++)for(let y=0;y<GTN;y++)for(let x=0;x<GTN;x++){cubeAt(T,[x,y,z].map((v,i)=>(v/(GTN-1)-lo[i])/(hi[i]-lo[i])),q);for(let i=0;i<3;i++)o[p++]=Math.round(clamp(q[i],0,1)*255)}return{title,n:GTN,size:n,d:o,s:1/255}}
// the colour of a .cube table for the screen colour c
function cubeAt(T,c,o){const n=T.n,m=n-1,d=T.d,s=T.s||1,X=clamp(c[0],0,1)*m,Y=clamp(c[1],0,1)*m,Z=clamp(c[2],0,1)*m,x=Math.min(m-1,X|0),y=Math.min(m-1,Y|0),z=Math.min(m-1,Z|0),u=X-x,v=Y-y,w=Z-z,a=(z*n*n+y*n+x)*3,b=n*3,e=n*n*3;for(let i=0;i<3;i++){const f=k=>d[a+k+i]*(1-u)+d[a+k+3+i]*u;o[i]=((f(0)*(1-v)+f(b)*v)*(1-w)+(f(e)*(1-v)+f(e+b)*v)*w)*s}return o}
// tables you loaded are kept on this computer under their file name; others are looked for in Data/Looks (Looks, beside the page). A missing one gives null, and the season look is used
const CUBES=new Map(),cubeName=s=>String(s||'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'').replace(/^\.+/,'').slice(0,80);
const cubeKeep=(name,T)=>{CUBES.set(name,T);const L=(LS.get('cubes')||[]).filter(q=>q!==name);L.unshift(name);const ok=LS.set('cube:'+name,{t:T.title,z:T.size,d:b64(T.d)});if(ok)LS.set('cubes',L.slice(0,24));for(const q of L.slice(24))LS.del('cube:'+q);return ok};
const cubeText=s=>s.startsWith('b32:')?{title:'',n:GTN,size:GTN,d:unb64(s.slice(4)),s:1/255}:cubeRead(s);
function cubeGet(name,done){name=cubeName(name);if(!name)return null;if(CUBES.has(name))return CUBES.get(name);if(window.PERIMETER_PROJECT_GAME&&window.FILES['Looks/'+name]){try{const T=cubeText(window.FILES['Looks/'+name]);CUBES.set(name,T);return T}catch(e){}}const k=LS.get('cube:'+name);if(k?.d){try{const T={title:k.t||'',n:GTN,size:k.z||GTN,d:unb64(k.d),s:1/255};if(T.d.length===GTN**3*3){CUBES.set(name,T);return T}}catch(e){}}CUBES.set(name,null);getCube(name).then(t=>{CUBES.set(name,cubeText(t));done?.('')},()=>done?.(name+' was not found in Data/Looks. The look of the season is used.')).catch(e=>done?.(name+': '+e.message));return null}
// a file is asked for once; the usual three tries of getFile would only make the start longer
async function getCube(n){const p='Looks/'+n;if(window.FILES[p])return window.FILES[p];if(STANDALONE||ONDISK)throw Error('missing');const r=await fetch(p.split('/').map(encodeURIComponent).join('/'));if(!r.ok)throw Error('missing');const t=await r.text();if(/^\s*</.test(t))throw Error('missing');return t}

// ---- automatic exposure: the eye gets used to bright and dark. FEM: 32 x 18 spots of the picture, their brightness in stops. FEX: one point, the average without the brightest 2 %
// and the darkest 10 %, the middle counts more. r: stops to add now, g: the average, b: 1 = begin
const FEM=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S;uniform vec2 px;uniform float ex;uniform int n;
void main(){vec2 u=q*.5+.5;vec3 c=vec3(0);for(int j=0;j<n;j++)for(int i=0;i<n;i++)c+=min(textureLod(S,u+(vec2(i,j)-float(n-1)*.5)*px,0.).rgb,vec3(60));c/=float(n*n);o=vec4(log2(max(dot(c,vec3(.2126,.7152,.0722))*ex,1e-5)),0,0,1);}`;
const FEX=`#version 300 es
precision highp float;precision highp int;out vec4 o;uniform sampler2D M,P;uniform vec4 k;uniform vec2 r;/* k: usual brightness, most down, most up, seconds since the last picture (below 0: begin at once). r: how fast the eye gets used to bright and to dark light */
void main(){float h[40];for(int i=0;i<40;i++)h[i]=0.;float W=0.;for(int y=0;y<18;y++)for(int x=0;x<32;x++){float v=texelFetch(M,ivec2(x,y),0).r;vec2 e=(vec2(x,y)-vec2(15.5,8.5))/vec2(16.,9.);float w=mix(1.,.35,smoothstep(.2,1.1,length(e)));h[int(clamp((v+14.)*2.,0.,39.))]+=w;W+=w;}
  float a=W*.10,b=W*.98,c=0.,s=0.,n=0.;for(int i=0;i<40;i++){float t=max(0.,min(c+h[i],b)-max(c,a));s+=t*((float(i)+.5)*.5-14.);n+=t;c+=h[i];}float L=s/max(n,1e-4),d=k.x-L;
  /* scenes near the usual brightness keep the picture they always had; the further away, the more the eye helps */
  float g=clamp(sign(d)*(.12*min(abs(d),1.)+.52*max(abs(d)-1.,0.)),k.y,k.z),p=texelFetch(P,ivec2(0),0).r;if(!(k.w>=0.))p=g;else p+=(g-p)*(1.-exp(-k.w/(g<p?r.x:r.y)));o=vec4(p,L,0,1);}`;

Object.assign(Renderer.prototype,{
  // ---- your settings, kept on this computer: str strength of the look (0-100), film 0 as before 1 softer, br co (-1 to 1), eye 0 1 2, ae the eyes that adapt
  gset(){return this.gS||(this.gS={str:GSTR,film:2,br:0,co:0,eye:0,ae:1,...LS.get('colour')})},
  gput(o){Object.assign(this.gset(),o);LS.set('colour',this.gS);this.gK='';this.gNow=1},
  // one table as a 3D texture
  gTex(F){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA16F,GTN,GTN,GTN,0,gl.RGBA,gl.FLOAT,F);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_3D,a,v);gl.bindTexture(gl.TEXTURE_3D,null);return t},
  // what the table of this picture has to hold: a name for it, and the numbers
  gWant(S){const G=this.gset(),E0=S.env,E=E0.hiK>.5&&E0.over?.lk?{grade:E0.grade,lk:E0.over.lk}:E0,st=S.bg||S.std||this.gStd,dv=st?'std':S.md===1?(S.drone?'camera':'satellite'):'',u=S.lookM,k=st||dv?1:G.str/100,A={gr:E.grade,film:st?0:dv?Math.min(1,G.film):G.film,br:st?0:G.br,co:st?0:G.co,eye:st?0:G.eye,ck:0,cube:null,k,g:GZERO,nk:Math.round(clamp(E.dark||0,0,1)*20)/20};
    if(st)A.k=0;else if(dv)A.g=GRADES[dv];else{const own=u?.k??1,sc=clamp(G.str/GSTR,0,1)*own,cu=u?.cube?cubeGet(u.cube,m=>{this.gK='';this.gNote?.(m)}):null;if(cu){A.k=0;A.film=0;A.cube=cu;A.ck=sc}else{A.g=u?gradeOwn(gradeMix(GZERO,E.lk||GZERO,own),u.u,clamp(G.str/GSTR,0,1)*own):E.lk||GZERO}}
    return A},
  gName:A=>JSON.stringify([A.g,A.gr,A.k,A.film,A.nk,A.br,A.co,A.eye,A.ck,A.cube?.title,A.cube?.d&&(A.cube.id||(A.cube.id=Math.random()))],(k,v)=>typeof v==='number'?Math.round(v*400)/400:v),
  // called once in every picture. now: change at once (builder, map, first picture). Otherwise the new table is worked out in small steps and then blended in
  gRun(S,now){const gl=this.gl,t=S.time||0;let G=this.gT_;const A=this.gWant(S),k=A.g===this.gG&&A.k===this.gA?.k&&A.gr===this.gA?.gr&&this.gK?this.gK:this.gName(A);this.gG=A.g;this.gA=A;const kind=S.bg||S.std||this.gStd?'s':S.md===1?'m':'n';this.gK=k;if(!G)G=this.gT_={};let g=G[kind];if(!g)g=G[kind]={a:null,b:null,k:'',t:0,j:null};
    const make=()=>{const F=this.gF||(this.gF=new Float32Array(GTN**3*4));for(const _ of gradeOn(A,F));return this.gTex(F)},drop=q=>{if(q)gl.deleteTexture(q)};
    if(!g.a||now||kind!=='n'||this.gNow){this.gNow=0;if(g.k!==k||!g.a){g.j=null;drop(g.a);drop(g.b);g.b=null;g.a=make();g.k=k}else if(g.b){drop(g.a);g.a=g.b;g.b=null}g.m=0;return g}
    if(g.k!==k&&!g.b&&!g.j){g.jF=g.jF||new Float32Array(GTN**3*4);g.jk=k;g.j=gradeOn(A,g.jF)}
    if(g.j&&!g.b){if(g.j.next().done){g.b=this.gTex(g.jF);g.k=g.jk;g.j=null;g.t=t;g.m=0}}
    if(g.b){g.m=clamp((t-g.t)/GTBLEND,0,1);if(t<g.t)g.m=1;if(g.m>=1){drop(g.a);g.a=g.b;g.b=null;g.m=0}}return g},
  // the look without your own changes, for before and after in the builder. gCmp: 0 none, 1 the whole picture, between: place of the line
  gBefore(S){if(!this.gCmp||S.ae||S.keepL||S.bg||this.gStd)return null;const m=S.lookM,A=(S.lookM=null,this.gWant(S)),k=this.gName(A);S.lookM=m;const g=this.gB_||(this.gB_={k:''});if(g.k!==k){if(g.a)this.gl.deleteTexture(g.a);const F=this.gF||(this.gF=new Float32Array(GTN**3*4));for(const _ of gradeOn(A,F));g.a=this.gTex(F);g.k=k}return g},
  // the exposure of this picture. ae: {key, lo, hi, new} from Play.eyeNow. true when there is one
  gEye(S,L,ex){const a=S.ae,gl=this.gl;if(!a||!this.hdr||!this.gset().ae){this.aeS=null;return false}if(!this.pEM){this.pEM=this.prog(VQ,FEM);this.pEX=this.prog(VQ,FEX);return false}if(!this.ready(this.pEM)||!this.ready(this.pEX))return false;
    if(!this.exT){const s={all:[]};this.exM=this.target(s,32,18,gl.RGBA16F,gl.HALF_FLOAT);this.exT=[0,1].map(()=>this.target(s,1,1,gl.RGBA16F,gl.HALF_FLOAT));for(const o of[this.exM,...this.exT]){gl.bindTexture(gl.TEXTURE_2D,o.t);for(const f of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.NEAREST)}this.exI=0;this.aeS=null}
    const now=S.time,dt=this.aeS===null||this.aeS===undefined||a.now||now<this.aeS||now-this.aeS>1.5?-1:now-this.aeS;this.aeS=now;if(dt===0)return true;const s=this.main;this.quad(this.pEM,this.exM,[['S',s.t]],u=>{gl.uniform2f(u.px,1/32/6,1/18/6);gl.uniform1i(u.n,this.qi?6:4);gl.uniform1f(u.ex,ex)});
    const p=this.exT[this.exI],o=this.exT[this.exI^=1];this.quad(this.pEX,o,[['M',this.exM.t],['P',p.t]],u=>{gl.uniform4f(u.k,a.key,a.lo,a.hi,dt);gl.uniform2f(u.r,.26,1.05)});this.job('exposure');return true},
  // gives the last step its tables. unit 4 and 5: the look and the one that comes in, 6: the exposure
  gBind(u,S,g,ae){const gl=this.gl,c=this.gBefore(S);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_3D,g.a);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_3D,c?c.a:g.b||g.a);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,ae?this.exT[this.exI].t:this.nB);gl.uniform1i(u.LA,4);gl.uniform1i(u.LB,5);gl.uniform1i(u.EX,6);gl.uniform1f(u.lk,g.b&&!c?sstep(0,1,g.m):0);gl.uniform1f(u.sx,c?this.gCmp*this.W:0);gl.uniform1f(u.ae,ae?1:0);const s=S.sit;gl.uniform4f(u.sa,...(s?s.a:[1,1,0,0]));gl.uniform3f(u.st,...(s?s.t:[1,1,1]));gl.activeTexture(gl.TEXTURE0)}
});
