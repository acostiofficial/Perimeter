"use strict";
// DESKTOP COMPUTER: an old beige office PC. A flat case, a deep glass-tube monitor on a round foot, a full keyboard.
// It stands wherever a building, a desk or a "Hack" objective has a computer. deskPC(k,x,y,z,turn) puts one down.
// 0,0,0 is the middle of the case at table height, it looks along +z, the keyboard reaches to z .41

const PCB=0xc5b591,PCD=0xa39677,PCK=0xd2c6a5,PCG=0x74736c,PCS=0x4d4635;
function pcMesh(m){const G=128+MT.POLY,L=Mesh.lod,B=(x0,y0,z0,x1,y1,z1,c,o={})=>m.box(x0,y0,z0,x1,y1,z1,c,{mt:G,bv:0,...o});
  // ---- case, its front a little lighter, with the seam round it
  B(-.213,.012,-.205,.213,.137,.186,PCB,{bv:L?0:.004});B(-.216,.008,.182,.216,.141,.2,PCB,{bv:L?0:.005});
  if(!L){for(const x of[-.18,.18])for(const z of[-.17,.16])B(x-.02,0,z-.02,x+.02,.013,z+.02,0x2a2925,{nb:1});B(-.214,.0745,-.2,.214,.0765,.181,PCD);
    // left: badge and air slots. right: two drive bays, the upper one with a floppy drive
    B(-.203,.108,.199,-.180,.131,.2012,0xc9ced0);for(let i=0;i<17;i++)B(-.192+i*.0079,.022,.199,-.1885+i*.0079,.064,.2008,PCS,{nb:1});
    B(.0325,.012,.199,.0345,.137,.2006,PCD);B(.041,.106,.199,.060,.131,.2012,0x2f62ab);B(.043,.119,.2008,.058,.1225,.2016,0xe9ecef);B(.043,.110,.2008,.052,.1125,.2016,0xc8432f);
    for(const[a,b]of[[.062,.099],[.019,.056]]){B(.069,a,.199,.205,b,.2004,PCD);B(.071,a+.002,.199,.203,b-.002,.2035,PCB,{bv:.0015})}
    B(.080,.0815,.203,.184,.0865,.2042,PCS);B(.118,.079,.203,.146,.089,.2048,PCB);B(.172,.067,.203,.190,.0735,.2058,PCK,{bv:.001});B(.082,.068,.203,.089,.071,.2042,0x6f8f3a)}
  // ---- monitor: round foot, swivel, front frame, tube housing that narrows to the back
  m.cone(0,-.02,.139,.112,.147,.112,28,PCB,{mt:G});m.cone(0,-.02,.147,.112,.154,.085,28,PCB,{mt:G});m.cone(0,-.02,.153,.07,.177,.095,24,PCD,{mt:G});
  const x=.178,y0=.176,y1=.478,z=.150,R=.019,X=.152,Y0=.214,Y1=.457;   // outer frame, depth, and the opening for the glass
  B(-x,y0,.088,x,y0+.034,z,PCB,{bv:L?0:.005});B(-x,Y1,.088,x,y1,z,PCB,{bv:L?0:.005});for(const s of[-1,1])B(Math.min(s*X,s*x),y0+.028,.088,Math.max(s*X,s*x),Y1+.006,z,PCB,{bv:L?0:.005});
  B(-x+.008,y0+.006,.02,x-.008,y1-.006,.092,PCB,{bv:L?0:.006});
  {const a=[[-x+.012,y0+.008],[x-.012,y0+.008],[x-.012,y1-.008],[-x+.012,y1-.008]].map(p=>[...p,.022]),b=[[-.105,y0+.03],[.105,y0+.03],[.105,y1-.07],[-.105,y1-.07]].map(p=>[...p,-.195]),c=[0,.32,-.08];m.mt=G;for(let i=0;i<4;i++){const j=(i+1)%4;m.quad(a[i],a[j],b[j],b[i],PCB,c)}m.quad(...b,PCD,c);
    if(!L)for(let i=0;i<9;i++){const t=.18+i*.075,p=lerp(y1-.008,y1-.07,t)+.0012,q=lerp(.022,-.195,t),w=lerp(x-.012,.105,t)*.72;B(-w,p-.003,q-.0045,w,p,q+.0045,PCS,{nb:1})}}
  // sloping inner frame, then the bulging glass with the light of a window in it
  {const o=[[-X,Y0],[X,Y0],[X,Y1],[-X,Y1]].map(p=>[...p,z-.001]),f=[[-X+R*.5,Y0+R*.5],[X-R*.5,Y0+R*.5],[X-R*.5,Y1-R*.5],[-X+R*.5,Y1-R*.5]].map(p=>[...p,z-.022]);m.mt=G;for(let i=0;i<4;i++){const j=(i+1)%4;m.quad(o[i],o[j],f[j],f[i],PCD,[0,.335,.6].map((v,k)=>k===2?-9:i%2?v:v+(i?9:-9)))}
    const nx=L?2:12,ny=L?2:9,hx=X-R*.5+.001,hy=(Y1-Y0)/2-R*.5+.001,cy=(Y0+Y1)/2,P=(i,j)=>{const u=i/nx*2-1,v=j/ny*2-1;return[u*hx,cy+v*hy,z-.0225+.016*(1-u*u)*(1-v*v*.8)]},
      N=(i,j)=>{const u=i/nx*2-1,v=j/ny*2-1;return v3.norm([u*.22,v*.18,1])},C=(i,j)=>{const u=i/nx*2-1,v=j/ny*2-1,s=(a,b,q)=>1/(1+Math.exp((Math.abs(q-a)-b)*17)),g=L?0:s(.5,.3,u+v*.05)*s(.6,.17,v-u*.06)*(.6+.4*v);return mixc(mixc(0x0d2a2e,0x1b454a,(v+1)*.32+(1-Math.abs(u))*.2),0xc9d8d3,g*.85)};
    m.mt=G;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];for(const t of[[0,1,2],[0,2,3]])for(const e of t)m.vert(P(...q[e]),N(...q[e]),0,0,C(...q[e]),PCLIT)}}
  if(!L){B(.112,.187,.149,.123,.193,.1515,0x6cff5a,{lit:0});B(.129,.187,.149,.140,.193,.1515,0xd8c25a);for(const s of[.055,.098])B(s-.014,.172,.128,s+.014,.1775,.153,PCD);B(-.012,.187,.149,.012,.193,.1508,PCD)}
  // ---- keyboard: a wedge, rows that climb towards the back, and its cable
  m.extrude([[.232,.002],[.408,.002],[.410,.011],[.236,.030],[.231,.027]],-.243,.243,L?.0005:.003,PCB,{mt:G});const ky=q=>lerp(.029,.0115,(q-.236)/.172),row=(a,b,q,d,c)=>B(a,ky(q+d)-.003,q,b,ky(q)+.0085,q+d,c,{tx:.0022,tf:.002,tb:.0025,nb:1});
  if(L){row(-.233,.233,.242,.012,PCG);row(-.233,.233,.262,.135,PCK);return}
  const w=.0190,g=.0016,keys=(x0,n,q,c,k=1)=>{for(let i=0;i<n;i++)row(x0+i*w*k+g/2,x0+(i+1)*w*k-g/2,q,.0165,c)};
  row(-.2335,-.2165,.241,.0125,PCG);for(let b=0;b<3;b++)for(let i=0;i<4;i++)row(-.198+b*.083+i*w+g/2,-.198+b*.083+(i+1)*w-g/2,.241,.0125,b===1?PCG:PCK);for(let i=0;i<3;i++)row(.0690+i*w+g/2,.0690+(i+1)*w-g/2,.241,.0125,PCG);
  const Q=i=>.2615+i*.0186,K=[[-.2345,.0155,14,.0315],[-.2345,.0285,12,.0285],[-.2345,.0335,11,.0425],[-.2345,.0435,10,.0515]];
  K.forEach(([a,l,n,e],i)=>{const s=a+l,k=(.2965-l-e)/(n*w);row(a+g/2,s-g/2,Q(i),.0165,i?PCG:PCK);keys(s,n,Q(i),PCK,k);row(.062-e+g/2,.062-g/2,Q(i),.0165,PCG)});
  for(const[a,b,c]of[[-.2345,-.208,PCG],[-.187,-.160,PCG],[-.160,-.034,PCK],[-.034,-.007,PCG],[.034,.062,PCG]])row(a+g/2,b-g/2,Q(4),.0165,c);
  for(const i of[0,1])keys(.0690,3,Q(i),PCG);keys(.0880,1,Q(3),PCG);keys(.0690,3,Q(4),PCG);for(let i=0;i<5;i++){const n=i===4?2:3;for(let j=0;j<n;j++){const a=.1330+(i===4&&j?2:j)*w*1.25,b=a+w*1.25*(i===4&&!j?2:1);row(a+g/2,b-g/2,Q(i),.0165,i?PCK:PCG)}row(.1330+w*3.75+g/2,.2345,Q(i),.0165,PCG)}
  m.tube([[-.12,.018,.236],[-.14,.006,.222],[-.19,.006,.224],[-.232,.006,.19],[-.236,.006,0],[-.222,.02,-.19]],.0032,4,PCD,{mt:G,cap:0})}
const PCLIT=1,PCM=[null,null];
// a "Hack" objective put on a desk that already has a computer uses that computer, so there are never two in one place
function atPC(w,o){o._pc=false;if(o.t==='objective'&&o.kind==='hack')for(const q of w.M.obj){const pc=TYPES[q.t].pc;if(!pc||q===o||Math.abs(q.x-o.x)>9||Math.abs(q.z-o.z)>9)continue;const c=Math.cos(q.r),s=Math.sin(q.r),k=q.s||1;for(const a of pc)if(Math.hypot(q.x+(a[0]*c+a[2]*s)*k-o.x,q.z+(-a[0]*s+a[2]*c)*k-o.z)<.65&&Math.abs(q._y+a[1]*k-o._y)<1)o._pc=true}}
// adds one to the object that is being built
function deskPC(k,x,y,z,r=0){const l=Mesh.lod?1:0,S=PCM[l]||=(q=>{pcMesh(q);return q})(new Mesh()),m=k.m,c=Math.cos(r),s=Math.sin(r),f=S.f;for(let i=0;i<f.length;i+=8){const a=f[i],b=f[i+2],n=f[i+3],o=f[i+5];m.f.push(a*c+b*s+x,f[i+1]+y,-a*s+b*c+z,n*c+o*s,f[i+4],-n*s+o*c,0,0)}for(const v of S.c)m.c.push(v);m.n+=S.n;
  const q=(a,b,d,e,h0,h1)=>{const X=[a*c+b*s,d*c+e*s],Z=[-a*s+b*c,-d*s+e*c];k.col(Math.min(...X)+x,y+h0,Math.min(...Z)+z,Math.max(...X)+x,y+h1,Math.max(...Z)+z,4)};q(-.215,-.2,.215,.2,0,.17);q(-.175,-.17,.175,.15,.17,.478)}
