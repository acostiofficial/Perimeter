"use strict";
// THE GRASS: tufts of real blades that stand on the ground around you, many thousands of them (heights and colours of the nine kinds: map/grass-models.js). The ground is divided into
// squares of 8 metres. What grows in a square is worked out once, when you come near, and kept on the graphics card; a picture then
// only says which squares are in view. Farther away fewer and broader tufts stand, until the ground itself takes over.
// Nothing of it is stored in the mission. No grass: roads, yards, buildings, water, rock, snow caps, burnt ground, craters

const TFC=8,TFN=832,TFP=matchMedia('(pointer:coarse)').matches?22:36,TFF=8;                      // side of a square in metres; most tufts in it; squares in a row of the list; numbers for one tuft
const TFQ=[[24,.50],[42,.80],[68,1]];                 // Low, Medium, High: how far it stands (metres), how thick
// what grows in each season, in the order of THEMES: short tufts, and those of the higher patches
const TFK=[[[0,1,6,0,1,6,2],[7,5,6,3,4,7,2]],[[8,3,4],[8,3]],[[3,8,4],[8,3]],[[0,1,6,6,0],[7,5,2,7,6]],[[4,0,1,4,8,6],[8,4,3,8,7]]];
// how tall and wide each of the nine shapes grows, against its size in the pack: turf of 10 to 25 cm, higher patches of 25 to 45 cm
const TFH=[.80,.85,.72,.66,.66,.58,.46,.56,.58];
// THE SIZE OF ALL GRASS on the map, set in the builder (Mission, Terrain, Grass size). 1 is natural. Mission file: grassSize
const GRMIN=.2,GRMAX=2.5,grassSize=v=>v!=null&&isFinite(v)&&+v>0?Math.round(clamp(+v,GRMIN,GRMAX)*100)/100:1;
// THE GRASS NEVER ENDS IN FRONT OF YOU: however short the draw distance is, a thin and cheap meadow goes on to here (metres), by how much grass is chosen (map/grass-quality.js). Its blades are few and broad
const TFEND=[0,56,80,84];
const TFORD=(()=>{const L=[],h=TFP/2;for(let j=-h;j<h;j++)for(let i=-h;i<h;i++)L.push([i,j]);return L.sort((a,b)=>Math.hypot(a[0]+.5,a[1]+.5)-Math.hypot(b[0]+.5,b[1]+.5))})();
const tuftBuf=new Float32Array(TFN*TFF);

Object.assign(World.prototype,{
  // which crop stands on the field at x, z: 0 none (ploughed), 1 ripe grain, 2 green crop. The same rule as parcel in materials/shaders.js
  cropAt(X,Z){const x=X+Math.sin(Z/170)*14,z=Z+Math.sin(X/190)*14,[bx,bz]=this.fieldLand(x,z),a=ihash(bx,bz,3)*3.14159,s=Math.sin(a),o=Math.cos(a),wx=lerp(24,62,ihash(bx,bz,4)),wz=lerp(110,240,ihash(bx,bz,5)),f1=Math.floor((z*o-x*s)/wz),f0=Math.floor((x*o+z*s+ihash(f1,bx,6)*60)/wx),h=ihash(f0+bx*97+bz*389,f1+bz*97,8);return h<.34?1:h>=.62&&h<.84?2:0},
  // the ground is torn open here: no grass from now on
  mow(x,z,r){(this.mown||(this.mown=[])).push([x,z,r]);if(this.mown.length>300)this.mown.shift();const q=this.tf;if(q)for(let b=Math.floor((z-r)/TFC);b<=Math.floor((z+r)/TFC);b++)for(let a=Math.floor((x-r)/TFC);a<=Math.floor((x+r)/TFC);a++)q.v[tuftSlot(a,b)]=-1},
  // one square: fills tuftBuf and says how many tufts stand in each eighth of it
  tuftsOf(A,B,play,lim=TFN){const M=this.M,E=this.env,th=M.theme,x0=A*TFC,z0=B*TFC,mx=x0+TFC/2,mz=z0+TFC/2,F=tuftBuf,C=new Uint16Array(9),T=LANDS[M.land??0]||LANDS[0],g=Math.min(1,E.grass),K=TFK[th]||TFK[0];let n=0;
    if(E.soK===1&&E.soD>.75)return[0,C];
    const L=[];for(const o of this.near(mx,mz)){if(o._gone||o._rv||o.sg!==undefined&&o.g)continue;const t=TYPES[o.t];if(!t||!t.bb||t.tree||t.nat||t.line||t.cat===4||play&&t.drive)continue;const s=o.s||1;if(Math.hypot(o.x-mx,o.z-mz)>(t.rad||9)*s+TFC)continue;L.push([o,t,s])}
    const way=!!this.wayAt(mx,mz,6.6,false),crop=CARP.on&&!(E.snowy>0),wet=!!M.W?.size,cap=T.snow?T.snow-70-PLACE.y:9e9,mown=(this.mown||[]).filter(m=>Math.hypot(m[0]-mx,m[1]-mz)<m[2]+6),wood=th===1?0:sstep(.44,.60,woodAt(mx,mz)),u0=hash(A*1.31+.7,B*2.17+.3),v0=hash(A*2.71+.9,B*1.19+.1);
    /* concrete is overgrown where nothing stands on it or beside it */let yard=false;for(const o of this.M.obj){const t=TYPES[o.t];if(t&&!t.nat&&!t.line&&t.cat!==4&&Math.hypot(o.x-mx,o.z-mz)<(t.rad||4)*(o.s||1)+20){yard=true;break}}
    for(let i=0;i<lim;i++){const rank=(i+.5)/TFN;if(!(i%(TFN/8)))C[i/(TFN/8)]=n;const x=x0+(u0+i*.7548776662)%1*TFC,z=z0+(v0+i*.5698402910)%1*TFC;
      if(!detailAllowed(M,x,z))continue;const p=this.paintAt(x,z);if(p>3||p===3&&yard)continue;if(way&&(this.wayAt(x,z,.35,false)||this.inNode(x,z))&&this.lidAt(x,z)===null)continue;const rim=way?this.wayAt(x,z,.95,false)?2:this.wayAt(x,z,2.1,false)?1:0:0;if(rim===2&&hash(x*5.3+.7,z*6.1+.2)<.15)continue;
      let w,k,s,m=0;const r=hash(x*3.7+1.1,z*2.9+.4),q=hash(x*1.9+.2,z*4.3+.8),f=crop&&this.field(x,z);
      if(f){m=this.cropAt(x,z);if(!m)continue;k=m===1?8:7;w=.95;s=(m===1?1.15:.72)*(.85+.3*r)}
      else{const a=lnoise(x/7.3+3,z/7.3+9)*.62+lnoise(x/2.1+31,z/2.1+5)*.38,h=lnoise(x/15+61,z/15+17)*.7+lnoise(x/4+7,z/4+43)*.3;w=(.95+.05*sstep(.24,.47,a))*(1-.06*wood)*g*(p?[1,.86,.74,.60][p]:1);const tall=h+(r-.5)*.22>.60,l=K[tall?1:0];k=l[Math.floor(q*l.length*.9999)];s=(tall?.70+.36*(r*7.3%1):.72+.42*(r*7.3%1))*TFH[k];const r2=r*31.7%1,low=lnoise(x/9+17,z/9+71),hi=h+(r2-.5)*.10;s*=hi>.69?lerp(1.45,2.35,sstep(.69,.80,hi)*(.55+.45*r2)):!tall&&low<.37?.58+.32*r2:r2<.16?.58+.9*r2:r2>.95?1.55:.86+.34*r2}
      if(rim)s*=rim>1?.52+.20*r:.74+.22*r;if(rank>=w)continue;
      const y=this.topY(x,z),nx=(this.topY(x+.5,z)-y)*2,nz=(this.topY(x,z+.5)-y)*2,sl=nx*nx+nz*nz;if(sl>2.6||sl>.9&&r<(sl-.9)*.55)continue;if(y>cap-r*120)continue;
      if(CARP.on&&CARP.bare(x+PLACE.x,z+PLACE.z)||wet&&(this.wetAt(x,z)||this.water(x,z)>y-.05)||this.onSpan(x,z,true))continue;
      let no=false;for(const c of mown)if(Math.hypot(c[0]-x,c[1]-z)<c[2]*(.75+.4*r)){no=true;break}if(no)continue;
      for(const[o,t,e]of L){if(o._y>y+3)continue;const[a,b]=this.loc(o,x,z),D=t.bb,d=Math.hypot(Math.max(D[0]-a,0,a-D[3]),Math.max(D[2]-b,0,b-D[5]))*e;if(d<(t.cat<=1||t.rug||t.drive?.30:.05)&&(t.rug||t.drive||D[4]*e<1.9||t.roof||this.ceil(x,z,y+.5)<y+7)){no=true;break}}if(no)continue;
      const c=n++*TFF;F[c]=x;F[c+1]=y-.015;F[c+2]=z;F[c+3]=s;F[c+4]=k+Math.min(.98,rank/w);F[c+5]=nx;F[c+6]=nz;F[c+7]=m}
    for(let j=Math.ceil(lim/(TFN/8));j<9;j++)C[j]=n;return[n,C]},
  // the squares around the eye, the nearest first, for at most a moment in every picture
  grass(o){const R=this.R,E=this.env,Q=TFQ[R.qi]||TFQ[1],e=o.eye;R.tf_=null;if(o.map||!(E.grass>.02))return;const far=Q[0]*(o.play?Math.min(o.zf||1,1.6):1)*(o.play?.4+.6*(this.vdK||1):1),end=otherWay()||!o.play?far:clamp(far,TFEND[GRASSQ.i]||0,TFEND[3]),G=this.h(e[0],e[2]);if(e[1]-G>end)return;
    let q=this.tf;if(!q||q.R!==R)q=this.tf={R,id:new Float64Array(TFP*TFP).fill(-1),v:new Float64Array(TFP*TFP).fill(-1),n:new Uint16Array(TFP*TFP),c:[],y:new Float32Array(TFP*TFP),l:new Uint8Array(TFP*TFP),Q:[]};
    if(!o.play&&this.mown){this.mown=null;q.v.fill(-1)}
    const ver=o.play?this.tfv||0:-2-this.ver,a=Math.round(e[0]/TFC),b=Math.round(e[2]/TFC),t=performance.now(),ms=o.play?this.grassMs():5,V=[],J=[],Z=[];let late=false;
    for(const[i,j]of TFORD){const A=a+i,B=b+j,x=(A+.5)*TFC,z=(B+.5)*TFC,d=Math.hypot(x-e[0],z-e[2])-TFC*.71;if(d>end||!detailChunk(this.M,A,B,TFC))continue;const k=tuftSlot(A,B),id=(A+4096)*8192+B+4096;
      const full=end===far||d<far*.85+8?1:0;Z.push([k,id,x,z,d]);if(q.id[k]!==id||q.v[k]!==ver||q.l[k]<full)J.push([k,id,x,z,d,A,B,full])}
    // what is missing: first the squares in front of you, then those behind you; the nearest first, and at least one in every picture
    if(J.length){let made=0;const see=J.map(j=>j[4]<9||R.sees(j[2],this.h(j[2],j[3])+.3,j[3],TFC*1.3));go:for(const f of[true,false])for(let i=0;i<J.length;i++){if(see[i]!==f)continue;if(made&&performance.now()-t>ms){late=true;break go}made++;const[k,id,x,z,,A,B,full]=J[i],[n,C]=this.tuftsOf(A,B,o.play,full?TFN:TFN*3/8);q.id[k]=id;q.v[k]=ver;q.l[k]=full;q.n[k]=n;q.c[k]=C;q.y[k]=this.h(x,z);const F=n?tuftBuf.slice(0,n*TFF):null;(q.F||(q.F=[]))[k]=F;if(n)q.Q.push([k,F])}}
    for(const[k,id,x,z,d]of Z)if(q.id[k]===id&&q.n[k]&&R.sees(x,q.y[k]+.3,z,TFC*.95))V.push([k,Math.max(0,d)]);
    this.growing=late||this.growing;q.V=V;q.far=far;q.end=end;q.size=grassSize(this.M.gs);q.dens=(o.play&&GFX.f?GFX.k(TFQ[0][1],TFQ[1][1],TFQ[2][1]):Q[1])*Math.min(1,Math.pow(q.size,-1.25));q.dents=o.play?this.dents_:null;q.sink=E.soK?Math.min(.6,(E.soD||0)*(E.soK===2?.35:E.soK===1?.42:.9)):0;q.M=this.tuftCols();R.tf_=q},
  // the colours: those of the pack, drawn towards the colour the ground has in this season
  tuftCols(){const M=this.M,E=this.env,th=M.theme,k=th+'/'+(E.wet||0)+'/'+(E.land?1:0);if(this.tfc?.k===k)return this.tfc.m;const g=lin(THEMES[th].g[0]),green=THEMES[th].kind===0,G=green?[.190,.258,.068].map((v,i)=>v*Math.sqrt(g[i]/[.117,.168,.061][i])):lin(THEMES[th].tip).map(v=>v*.9),q=[.44,.80,.72,.38,.48][th],c=[.76,.74,.60,.79,.70][th]*(1-.24*(E.wet||0)),lum=v=>v[0]*.30+v[1]*.60+v[2]*.10,lg=lum(G),m=new Float32Array(33);
    TUFTS.forEach((t,i)=>{const a=t[1],l=lum(a);for(let j=0;j<3;j++)m[i*3+j]=Math.min(3.2,lerp(a[j],G[j]/lg*l,q)*c/a[j])*a[j]});
    const L=E.land?.fields;for(const[i,f,s]of[[9,0,8],[10,2,7]])for(let j=0;j<3;j++){const v=L?L[f*3+j]??L[f]?.[j]:null;m[i*3+j]=v!=null?Math.min(4,v*1.2/TUFTS[s][1][j])*TUFTS[s][1][j]:m[s*3+j]}
    this.tfc={k,m};return m}
});
const tuftSlot=(a,b)=>((b%TFP+TFP)%TFP)*TFP+(a%TFP+TFP)%TFP;
{const D=World.prototype.drawWild;World.prototype.drawWild=function(o){D.call(this,o);this.grass(o)};
// in play a square stays as it is; a new mission or season makes all of them new
for(const k of['load','setEnv']){const f=World.prototype[k];World.prototype[k]=function(...a){this.tfv=(this.tfv||0)+1;return f.apply(this,a)}}}

// ---- BLADES. Every tuft is a handful of real blades of grass, worked out on the card: no picture, no cards. A blade is a leaf about sixteen times as long as wide,
// broadest a little above the ground, that bends under its own weight and ends in a long point. Half of them are short turf that covers the ground, the others stand in clumps above it. Clumps, rounded leaves, the dark foot and the light tip
// follow what the talk about the grass of Ghost of Tsushima (E. Wohllaib, GDC 2021) and Quick_Grass by SimonDev (MIT License) show; the code is our own. Up to 4 metres a tuft has 300 blades of five triangles, up to 10 metres 168 of three; these tufts
// are picked one by one in every picture. Farther away whole squares are drawn, with 44 blades of one triangle. There are fewer and broader ones the farther away, so the meadow stays as thick. The colours of dry blades are those of the meadow in TerrainGenerator of three.js r188 (MIT License, see core/steady.js)
const BLADES=[[300,3,4.2],[168,2,10],[44,1,1e9]],bladeV=n=>(n-1)*6+3;// blades in a tuft, pieces of a blade, up to how many metres
// for each of the nine kinds: width at the foot (metres), how far it bends, how far the tuft spreads against its height, part of the blades that are dry; ears: 1 blades that end in one
const BLADEK=[[.0100,.50,1.15,.03],[.0092,.55,1.35,.03],[.0098,.46,.95,.02],[.0066,.40,.75,.22],[.0082,.50,.90,.28],[.0118,.62,.85,.02],[.0096,.50,1.00,.03],[.0110,.56,.75,.04],[.0072,.36,.65,.75]];
const VSTF=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec4 a;layout(location=1)in vec4 b;
uniform mat4 VP;uniform float time;uniform vec3 wnd,eye;uniform vec4 bN[4],tfR,tfK[9];uniform vec3 tfM[11],tfE;uniform vec4 tfT,tfY;uniform float tfH[9];uniform vec4 tfA[20],tfB[20];uniform int tfN,tfS;uniform float tfL,tfG,tfP,tfC,tfB1,tfF,tfZ;uniform vec4 tfW[16];uniform int tfWN;uniform sampler2D nA;
${GUST}
out vec3 wp,wn,op,on;out vec2 uv;out vec4 co,ti;flat out mat3 nm;
// where the meadow is dry and golden, 0 to 1. The same sum for the blades (map/grass.js) and for the ground, so they always agree. w: how much of the land is
float goldAt(vec2 p,float w,float fine){float a=textureLod(nA,p/230.+.21,(1.-fine)*2.).r*.46+textureLod(nA,p/67.+.63,(1.-fine)*3.5).r*.32+mix(.5,textureLod(nA,p/14.3+.11,0.).r,fine)*.22;return smoothstep(.40,.60,a+(w-.5)*.42);}
float r1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){int k=int(b.x),nv=(tfS-1)*6+3,bi=gl_VertexID/nv,j=gl_VertexID-bi*nv;float rk=fract(b.x)*1.02,d=distance(a.xyz,eye),R=tfR.x,e=d/R,f=mix(1.,.34,smoothstep(.16,.80,e))*mix(1.,.62,smoothstep(34.,70.,d))*tfR.y,g=clamp((f-rk)/.09,0.,1.)*(1.-smoothstep(.80,1.,d/tfZ+rk*.08));
  for(int i=0;i<4;i++)if(bN[i].w>0.&&distance(a.xz,bN[i].xy)<bN[i].z)g=0.;
  if(d<tfC)g=0.;// drawn one by one already
  // how many blades stand here: 170 beside you, 100 at 4 metres, 38 at 10, 12 far away. The last one grows in
  float dl=max(d*tfL,min(d,10.)),n_=(dl<4.2?mix(300.,168.,smoothstep(1.5,4.2,dl)):dl<10.?mix(168.,44.,(dl-4.2)/5.8):mix(mix(44.,14.,clamp((dl-10.)/28.,0.,1.)),6.,clamp((dl-38.)/32.,0.,1.)))*tfB1,in_=clamp(n_-float(bi),0.,1.);
  wp=wn=op=on=vec3(0);uv=vec2(0);co=ti=vec4(0);nm=mat3(1);gl_Position=vec4(2,2,2,1);
  if(g>.02&&in_>.02){vec4 K=tfK[k];vec2 sd=a.xz*17.31+vec2(float(bi)*3.17,float(bi)*7.91);float h1=r1(sd),h2=r1(sd+19.7),h3=r1(sd+41.3),h4=r1(sd+67.9),h5=r1(sd+83.1),T1=fract(a.x*7.31+a.z*3.17),T2=fract(a.x*2.13+a.z*9.71),lie=1.;
    // vehicles, people who fell and weapons on the ground press it down
    for(int i=0;i<20;i++){if(i>=tfN)break;vec2 q=a.xz-tfA[i].xy,l=vec2(q.x*tfB[i].y+q.y*tfB[i].x,q.x*tfB[i].x-q.y*tfB[i].y);if(abs(l.x)<tfA[i].z+.12&&abs(l.y)<tfA[i].w+.12)lie=min(lie,.10+tfB[i].z*.5);}
    float z=a.w*(b.w>.5?1.:tfR.w),gd_=tfT.w>0.&&b.w<.5?goldAt(a.xz,tfY.w,1.)*smoothstep(.30,.62,a.w):0.,cl_=smoothstep(.32,.68,textureLod(nA,a.xz/47.+.77,0.).r*.55+textureLod(nA,a.xz/11.+.31,0.).r*.45),hm_=tfT.w>0.&&b.w<.5?mix(.50,1.28,cl_)*mix(.80,1.22,gd_):1.,H=max(tfH[k]*z*hm_,.05),rd=max(.27,min(H*K.z,.40))*tfG*(fract(h5*7.7+h1*3.1)<.50?1.15:.58),q0=sqrt(h1),an=h2*6.2832;vec2 at=vec2(cos(an),sin(an))*q0*rd;
    // the blades are nearly as tall as each other, so they make one thick layer, and now and then a thin stem stands out above all
    float sr_=fract(h5*7.7+h1*3.1),sv_=sr_<.50?mix(.34,.60,sr_*2.):sr_<.90?mix(.66,1.08,(sr_-.50)*2.5):1.30;
    float stem=h4>mix(.988,.945,gd_)||(k==3||k==8)&&h4>.80?1.:0.,h=H*1.22*mix(.62+.56*h3,1.20+.35*h3,stem)*mix(1.,sv_,smoothstep(26.,12.,d*tfL))*(1.-.08*q0)*mix(.35,1.,g)*in_;
    // corner of the strip
    int rows=(tfS-1)*6;float ro,sx;if(j<rows){int q=j/6,c=j-q*6;ro=float(q+(c==2||c==4||c==5?1:0));sx=c==0||c==2||c==5?-1.:1.;}else{int c=j-rows;ro=float(tfS-1+(c==2?1:0));sx=c==0?-1.:c==1?1.:0.;}
    float t=ro/float(tfS);t=mix(t,sqrt(t),.15);
    // where it leans: outwards from the tuft and a little in any direction; more when it is pressed down
    float ln=(an+(h5-.5)*2.6),bd=mix(K.y*(.40+1.15*h4*h4+(sr_<.50?.55:0.)),.22,stem)+(1.-lie)*2.2;vec2 L=vec2(cos(ln),sin(ln));
    // a flower instead of the first blade: a stem, and a small disc (its last triangle) that looks up and a little towards you
    bool flw=bi==0&&tfF>0.&&b.w<.5&&T1>mix(1.,.56,smoothstep(.47,.64,textureLod(nA,a.xz/83.+.3,0.).r)*tfF),head=flw&&j>=rows;if(flw){h=H*(1.16+.34*h3)+.05;bd*=.35;t=head?1.:ro/float(max(tfS-1,1));}
    if(b.w<.5){float ca_=(stem>.5||flw?.66:.46)*max(tfR.w,.35);h/=pow(1.+pow(h/ca_,3.),.3333);}
    float w_=min(wnd.z,1.9),gg=gust(a.xz+at,0.),T_=wdp.w*(.88+.24*h3),al_=dot(a.xz+at,wnd.xy),ph=h2*5.-al_*.55+a.x*.31-a.z*.27,g2=wn_(vec2((al_-wdp.x)/3.5,dot(a.xz+at,vec2(-wnd.y,wnd.x))/6.),768.)-.5;/* small waves that run over the meadow with the wind */
    vec2 o=L*bd+wnd.xy*(w_*(.10+.50*gg+g2*(.16+.34*gg))+(.03+.07*w_)*(sin(T_*2.1+wdp.z+ph)+.45*sin(T_*4.7+wdp.z*1.3+h1*9.)))+vec2(-wnd.y,wnd.x)*(.03+.09*w_*gg)*(sin(T_*3.1+ph*1.4)+.4*sin(T_*5.3+h4*11.))+pushed(a.xz)*1.1;
    // somebody walks through it (map/grass-walk.js): it goes aside and forwards, and swings back behind him
    if(d<22.&&tfWN>0){vec2 wk=vec2(0);for(int i=0;i<16;i++){if(i>=tfWN)break;vec2 q=a.xz+at-tfW[i].xy;float r2=dot(q,q);if(r2>.60)continue;float f_=1.-r2/.60;f_*=f_;wk+=(q/max(sqrt(r2),.10)*.80+vec2(sin(tfW[i].z),cos(tfW[i].z))*.75)*f_*tfW[i].w;}float l_=length(wk);o+=wk*min(1.,1.45/max(l_,1e-3))*1.6;}
    // from above, meadows lie combed over
    float tp=smoothstep(.42,.88,(eye.y-a.y)/max(d,.01));if(tp>0.){float q=(sin(a.x*.31+a.z*.17)+sin(a.z*.23-a.x*.11))*1.6;o+=vec2(cos(q),sin(q))*tp*.60+L*tp*.85;}
    // the length of the blade stays the same however far it bends
    float ol=length(o),dn=1./sqrt(1.+ol*ol*.72);vec3 tip=vec3(o.x*dn,dn*mix(1.,.62,min(ol*.5,1.)),o.y*dn)*h,mid=vec3(o.x*.16*dn,.62*mix(1.,dn,.6),o.y*.16*dn)*h;
    vec3 p=2.*(1.-t)*t*mid+t*t*tip,tg=normalize(2.*(1.-t)*mid+2.*t*(tip-mid)+vec3(0,1e-4,0));
    // the flat side turns partly towards you, so no blade is only a line; never thinner than the point of the picture
    vec3 V=normalize(eye-a.xyz),face=vec3(cos(h5*6.2832),0.,sin(h5*6.2832)),sv=normalize(cross(V,tg)+1e-5),sf=normalize(cross(face,tg)+vec3(1e-5));if(dot(sf,sv)<0.)sf=-sf;vec3 sd_=normalize(mix(sf,sv,mix(.38,.85,smoothstep(3.,16.,d))));
    float wd=clamp(h*.062,.0060,.0118)*K.x*100.*(.80+.40*h1)*pow(170./min(n_,170.),.64)*mix(1.,tfG,.6),ear=stem,pr=mix(.70,1.,smoothstep(0.,.32,t))*(1.-pow(t,2.4)*.84);if(stem>.5){wd=K.x*.34;pr=mix(1.,1.9,smoothstep(.62,.80,t));}if(sx==0.)pr=0.;wd*=1.+tp*(sr_<.32?1.1:.30);wd=max(wd,d*tfP*1.05);
    if(flw){wd=max(.0032,d*tfP*.6);pr=1.;}if(!head)p+=sd_*sx*wd*pr*.5;p.xz+=at;p.y+=b.y*p.x+b.z*p.z-tfR.z-.012;p.y=max(p.y,b.y*p.x+b.z*p.z-tfR.z+mix(-.02,.012+.035*h5,smoothstep(0.,.30,t)));
    vec4 w=vec4(a.xyz+p,1);wp=w.xyz;vec3 fn=normalize(cross(sd_,tg));if(dot(fn,V)<0.)fn=-fn;wn=normalize(fn+sd_*sx*.62+vec3(at.x,0.,at.y)/rd*.55);op=vec3(0,t,0);on=vec3(0,1,0);uv=vec2(sx,t);int q=b.w>.5?8+int(b.w+.5):k;
    // colour: green blades are deep green at the foot and bright yellow-green at the tip; the season, the tuft and every blade change that a little. Dry ones among them
    vec3 C=tfM[q]*(.90+.20*T2)*(.80+.36*h5);float lm=dot(C,vec3(.3,.6,.1)),gr_=smoothstep(.92,1.12,C.g/max(C.r,1e-3)),dry=step(h2*.999,b.w>.5?0.:K.w)*(.45+.45*h3),up_=smoothstep(.05,.95,t),pt_=smoothstep(.30,.70,textureLod(nA,a.xz/90.,0.).r*.65+textureLod(nA,a.xz/23.+.4,0.).r*.35);C*=mix(vec3(.74,.80,.80),vec3(1.24,1.12,1.0),pt_);lm=dot(C,vec3(.3,.6,.1));vec3 G=mix(vec3(.26,1.50,.02),vec3(.72,1.30,.02)+vec3(.20,0.,0.)*(h1-.5),up_)*lm*mix(.36,1.06,up_);C=mix(C*mix(.60,1.12,up_),G,.92*gr_);C=mix(C,mix(vec3(1.22,.98,.44),vec3(1.38,.94,.48),h1)*lm*.80,dry);if(ear>.5)C=mix(C,lm*vec3(1.12,.94,.50),smoothstep(.45,.7,t));
    // THE COLOURS OF A MEADOW. Green and gold are those the ground is painted with (tfT, tfY: map/grass-quality.js), so both lie in one colour. Every blade is one or the other, by chance and by the place;
    // dark at the foot, clear in the middle, light at the tip; each tuft a little yellower or bluer, each blade lighter or darker than the next. Far away all of it melts into the ground
    float fe_=smoothstep(5.,34.,d*tfL);if(tfT.w>0.&&b.w<.5){float gb_=smoothstep(.36,.64,gd_*.92+(h2-.5)*1.02),v_=(.70+.60*h5)*mix(.84,1.14,cl_);vec3 hu_=mix(vec3(.80,.98,1.05),vec3(1.24,1.06,.85),T2),gr=tfT.rgb*hu_,go=tfY.rgb*mix(vec3(.90,.96,.95),vec3(1.10,1.03,1.05),T1);
      float up2_=pow(t,1.6);vec3 cg=mix(gr*vec3(.14,.22,.15),gr*vec3(1.58,1.42,.92),up2_),cd=mix(mix(gr*.18,go*.22,.45),go*vec3(1.46,1.38,1.26),up2_);if(ear>.5)cd=mix(cd,go*vec3(1.75,1.62,1.45),smoothstep(.55,.75,t));
      C=mix(cg,cd,max(gb_,ear*.8))*v_;vec3 fl_=mix(gr,go,gd_)*mix(.55,1.14,smoothstep(.1,.9,t))*mix(1.,v_,.45);C=mix(C,fl_,fe_*.85)*mix(vec3(.80,.86,.86),vec3(1.18,1.08,1.0),pt_)*mix(.84,.95,smoothstep(12.,45.,d));dry=gb_*.5;}
    on=normalize(vec3(-b.y,1.,-b.z));
    co=vec4(mix(mix(tfE,C,.90),C,smoothstep(0.,.30,t))*(1.+.20*gg*min(w_,1.)*t*(1.-.6*fe_)),fe_);ti=vec4(t,tp,mix(.17,.36,q0),dry);
    if(head){int c=j-rows;vec2 z_=c==0?vec2(-1.732,-1.):c==1?vec2(1.732,-1.):vec2(0.,2.);vec3 up=normalize(vec3(b.y*-1.+L.x*.35,1.,-b.z+L.y*.35)+V*.75),xx=normalize(cross(vec3(0,0,1.001),up)),yy=cross(up,xx);float fk_=max(fract(T2*.35+textureLod(nA,a.xz/61.+.7,0.).r*2.6),tfF<.5?.55:0.),sz=max((fk_<.24?.026:.019)*(.8+.5*h5),d*tfP*1.25);wp+=(xx*z_.x+yy*z_.y)*sz;w=vec4(wp,1);wn=up;uv=z_;co=vec4(fk_<.24?vec3(.52,.060,.040):fk_<.48?vec3(.14,.17,.44):fk_<.72?vec3(.66,.49,.090):vec3(.70,.69,.64),0.);ti=vec4(1.,0.,1.,fk_<.24?4.:2.);}
    gl_Position=VP*w;}
}`;
Object.assign(Renderer.prototype,{
  turf(S){const q=this.tf_,gl=this.gl;if(!q||S.bg||S.mir&&!S.turf||S.flat||S.md===3||!(q.V.length||q.Q.length)||!this.go.may('grass'))return;
    if(!this.pTF){this.step='grass';this.pTF=this.prog(VSTF,FSM.replace('#version 300 es','#version 300 es\n#define FOL\n#define GRS'))}if(!this.ready(this.pTF))return;const p=this.pTF;
    if(!this.tfV){
      this.tfV=gl.createVertexArray();this.tfB_=gl.createBuffer();gl.bindVertexArray(this.tfV);gl.bindBuffer(gl.ARRAY_BUFFER,this.tfB_);gl.bufferData(gl.ARRAY_BUFFER,TFP*TFP*TFN*TFF*4,gl.DYNAMIC_DRAW);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null)}
    gl.bindVertexArray(this.tfV);gl.bindBuffer(gl.ARRAY_BUFFER,this.tfB_);if(q.Q.length){for(const[k,F]of q.Q)gl.bufferSubData(gl.ARRAY_BUFFER,k*TFN*TFF*4,F);q.Q.length=0}
    this.uni(p,S,this.VP);const u=p.u,A=gl.TEXTURE_2D_ARRAY,d=q.dents||[],n=Math.min(20,d.length),a=this.tfa||(this.tfa=new Float32Array(80)),b=this.tfb||(this.tfb=new Float32Array(80));for(let i=0;i<n;i++){a.set(d[i][0],i*4);b.set(d[i][1],i*4)}
    gl.uniform1i(u.tfN,n);gl.uniform1f(u.tfG,q.wide||1);grassWalk(this,S,u);gl.uniform4fv(u.tfA,a);gl.uniform4fv(u.tfB,b);gl.uniform3fv(u.tfM,q.M);gl.uniform4f(u.tfR,q.far,q.dens,q.sink,q.size);gl.uniform1f(u.tfZ,q.end||q.far);if(!this.tfKf){this.tfKf=new Float32Array(BLADEK.flat());this.tfHf=new Float32Array(TUFTS.map(t=>t[0]))}gl.uniform4fv(u.tfK,this.tfKf);gl.uniform1fv(u.tfH,this.tfHf);gl.uniform1f(u.tfP,2/(this.P[5]*this.H));const lz_=clamp(1.727/this.P[5],.25,1);gl.uniform1f(u.tfL,lz_);{const g=S.env.g3;gl.uniform3f(u.tfE,...[0,1,2].map(i=>(g[i]+g[i+3]+g[i+6])/3*.8))}
    gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.tfV);gl.bindBuffer(gl.ARRAY_BUFFER,this.tfB_);
    // the near tufts, one by one: only what is in view, in two lists
    const e=S.eye,nq=q.blades||1,cut=BLADES[1][2],cap=4000,bufs=this.tfNr||(this.tfNr=[0,1].map(()=>({a:new Float32Array(cap*TFF),b:gl.createBuffer(),n:0})));bufs[0].n=bufs[1].n=0;
    for(const[k,D]of q.V){if(D>cut)continue;const F=q.F?.[k];if(!F)continue;for(let i=0,N=q.n[k]*TFF;i<N;i+=TFF){const x=F[i]-e[0],y=F[i+1]-e[1],z=F[i+2]-e[2],d2=x*x+y*y+z*z;if(d2>=cut*cut||F[i+4]%1>q.dens+.1||!this.sees(F[i],F[i+1]+.40,F[i+2],.95))continue;const B=bufs[d2<17.64?0:1];if(B.n>=cap)continue;const o=B.n++*TFF,T=B.a;for(let j=0;j<TFF;j++)T[o+j]=F[i+j]}}
    gl.uniform1f(u.tfB1,nq);{const M=this.wld?.M,th=M?M.theme:1;gl.uniform1f(u.tfF,th===0?.5:th===3?.75:th===4?.2:0)}const go=(L,m)=>{gl.uniform1i(u.tfS,BLADES[L][1]);gl.drawArraysInstanced(gl.TRIANGLES,0,Math.ceil(BLADES[L][0]*nq)*bladeV(BLADES[L][1]),m)},at=o=>{gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,o);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,o+16)};
    gl.uniform1f(u.tfC,0);bufs.forEach((B,L)=>{if(!B.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,B.b);gl.bufferData(gl.ARRAY_BUFFER,B.a.subarray(0,B.n*TFF),gl.DYNAMIC_DRAW);at(0);go(L,B.n)});
    // the squares, the nearest first, so what is hidden behind near blades is never coloured in
    gl.uniform1f(u.tfC,cut);gl.bindBuffer(gl.ARRAY_BUFFER,this.tfB_);gl.uniform1i(u.tfS,1);const nv=D_=>{const D=D_*lz_;return 3*Math.ceil((D<38?lerp(44,14,clamp((D-10)/28,0,1)):lerp(14,6,clamp((D-38)/32,0,1)))*nq)};
    for(const[k,D]of q.V){const f=lerp(1,.34,sstep(.16,.80,D/q.far))*lerp(1,.62,sstep(34,70,D))*q.dens,C=q.c[k],m=C[Math.min(8,Math.ceil(f*8+.01))];if(!m)continue;at(k*TFN*TFF*4);gl.drawArraysInstanced(gl.TRIANGLES,0,nv(D),m)}
    gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(A,this.tA);this.job('grass')}
});
