"use strict";
// CLOUDS: real volumes in the world, each kind at its own altitude. Heaps and rain clouds have a flat foot and a top you can
// climb over, rows of small tufts hang higher up, thin streaks of ice highest of all. It is the same field of clouds that
// engine/sky.js knows (CLOUDS there says how many, how thick and how high for each weather); here every line of sight
// is followed through it. You can fly under, through and over them, mountains stand in them, and nothing fades when you
// come near. They are worked out small and with few steps, and each picture is added to the ones before it, moved along
// with the camera, so that it becomes smooth and stays cheap

// one kilometre of cloud measure in metres of the world; altitudes of the tufts and the streaks in cloud kilometres
const CLM=500,CLTUFT=5.2,CLICE=8.2;
// on each graphics level: how much smaller the picture is than the screen, most steps along a line of sight, length of a step
const CLQ=[[4,54,1.5],[3.4,64,1.15],[2.8,84,1]];
// Cloud ray-march budget is separate from texture and terrain quality.
const cloudQualityClean=v=>v===1||v===2?v:0;
function cloudBudget(q,mode,touch){const k=CLQ[q]||CLQ[1];return mode===2?{width:1280,steps:Math.round(k[1]*1.25),step:k[2]*.85,fast:0,scale:k[0]}:
 {width:touch?(q>0?460:360):mode===1?560:q>1?960:800,steps:Math.round(k[1]*(mode===1?.70:1)),step:k[2]*(mode===1?1.22:1),fast:1,scale:k[0]+(mode===1?.5:.2)}}
const cloudFoot=c=>c.base*CLM,cloudTop=c=>c.top*CLM;
const FCV=`#version 300 es
precision highp float;precision highp sampler3D;in vec2 q;layout(location=0)out vec4 o;layout(location=1)out vec4 oD;
uniform sampler3D N;uniform sampler2D C,D;uniform vec3 X,Y,Z,eye,sunD,sunC,skyC,gndC,fogC,zen;uniform vec2 tn,of,W0,px,nf;uniform vec4 A,B,F,Q0,gP[2];uniform float nk,jit,fK,up_;uniform vec4 vF;/* fog in the valleys: how much, foot and top in metres, how far it has drifted */uniform vec2 lR;
// over the land only: 1 inside, 0 outside the round piece of land. Seen from the ground the sky goes on for ever, seen from above it ends with the land
float over(vec2 w){return 1.-smoothstep(lR.x-lR.y,lR.x,length(w));}
${CLFIELD}
// where a line of sight crosses the shell at height H (it bends down with the earth). Under 0: never
float shell(float dy,float H){float y=eye.y*.001*${(1000/CLM).toFixed(1)}-H,a=(1.-dy*dy)/(2.*R),e=dy*dy-4.*a*y;if(e<0.)return -1.;if(a<1e-8){return abs(dy)>1e-6&&-y/dy>0.?-y/dy:-1.;}e=sqrt(e);return y<0.?-2.*y/max(1e-8,dy+e):dy<0.?2.*y/max(1e-8,e-dy):-1.;}
// what is left of something in the sky behind the fog near the ground. far: metres. The same sum as in the sky itself (materials/shaders.js); only well above the fog it goes away
float veil(float dy,float far){return exp(-max(fK-.0035,0.)*min(far,150./max(abs(dy),.03))*exp(-max(eye.y-120.,0.)/260.)-clamp(fK-.0008,0.,.0027)*min(far,75./max(abs(dy),.02))*exp(-max(eye.y,0.)/400.));}
// the thin kinds: seen from below, from the side or from above
vec4 thin(vec3 d,float c,float H,float end,bool ice,out float t){t=shell(d.y,H);if(t<=0.||t>min(end,150.)||(ice?B.y:B.z)<.01)return vec4(0,0,0,1);float s=${(CLICE/CLTUFT).toFixed(4)};vec2 e0=eye.xz*${(1/CLM).toFixed(6)};float a,lt=1.,fr_=smoothstep(12.,40.,t);/* grains finer than a point far away melt into their mean */
 if(ice){vec2 p=d.xz*t+e0+W0*1.6,e=normalize(F.xy+.001);p=vec2(dot(p,e),dot(p,vec2(-e.y,e.x)));vec3 w=textureLod(C,p/120.,0.).rgb;vec2 u=p+vec2((w.g-.5)*7.,(w.r-.5)*1.8);
  float big=smoothstep(.40,.74,textureLod(C,p/54.+.37,0.).r*.62+w.b*.38+B.y*.14-.06),fb=textureLod(N,vec3(u.x*.045,u.y*.13+u.x*.012,.2),0.).r*.46+textureLod(N,vec3(u.x*.10+.3,u.y*.33,.5),0.).r*.32+textureLod(N,vec3(u.x*.24,u.y*.78,.8),0.).r*.22,mo=textureLod(N,vec3(p*.47,.1),0.).g;a=big*smoothstep(.34,.80,fb+(mo-.5)*.22)*B.y*mix(.34,.60,step(.75,nk));
  // which kind hangs where: whole parts of the sky belong to one of them, and drift by with the wind
  float rg=textureLod(C,p/260.+.71,0.).r*.7+w.b*.3,k1=smoothstep(.53,.61,rg),k2=1.-smoothstep(.40,.47,rg);
  // cirrocumulus: a fine net of small grains, in ripples
  float gn=textureLod(N,vec3(p.x*.40,p.y*.56,.3),0.).g*.60+textureLod(N,vec3(p.y*1.02,p.x*.84,.6),0.).b*.40,cc_=mix(smoothstep(.44,.70,gn+(w.g-.5)*.30),.42,fr_)*smoothstep(.34,.56,w.r)*.50;
  // cirrostratus: a thin even veil, a little streaky
  float cs_=(.15+.20*fb)*smoothstep(.28,.60,w.g);a=mix(mix(a,cs_*B.y,k2),cc_*B.y,k1);}
 else{vec2 p=(d.xz*t+e0+W0*1.6)*s;vec3 w=textureLod(C,p/120.,0.).rgb;vec2 z_=p+(w.rg-.5)*2.6,l_=sunD.xz*.42;
  // altocumulus: rounded puffs in rows, lighter on the side of the sun
  float m=textureLod(N,vec3(z_.x*.20,z_.y*.27,.4),0.).g*.68+textureLod(N,vec3(z_.x*.55,z_.y*.66,.1),0.).g*.32,m2=textureLod(N,vec3((z_.x+l_.x)*.20,(z_.y+l_.y)*.27,.4),0.).g*.68+textureLod(N,vec3((z_.x+l_.x)*.55,(z_.y+l_.y)*.66,.1),0.).g*.32;
  float rg=w.b*.55+w.r*.5+(B.z-.5)*.24,ac=mix(smoothstep(.47,.66,m),.45,fr_)*smoothstep(.45,.62,rg)*min(.92,.40+B.z*1.3);lt=mix(clamp(1.+(m-m2)*2.6,.62,1.35),1.,fr_)*mix(1.12,.86,smoothstep(.55,.85,m));
  // altostratus: a grey sheet with soft bands, where the field is thickest
  float sh=smoothstep(.60,.74,textureLod(C,p/230.+.19,0.).g*.75+w.r*.25+(B.z-.5)*.20)*min(.62,.20+B.z*.8)*(.62+.55*textureLod(N,vec3(p.x*.05,p.y*.13,.7),0.).r);lt=mix(lt,.84,sh/max(max(ac,sh),1e-3)*step(ac,sh));a=max(ac,sh)*smoothstep(0.,.05,B.z);}
 a=sat(a)*over(d.xz*t+e0)*exp(-t*(ice?.010:.016)*F.w)*smoothstep(.01,.12,abs(d.y))*smoothstep(0.,.12,t)*veil(d.y,t*${CLM.toFixed(1)});vec3 cc=(sunC*.30*(.75+hg(c,.72)*.17)*lt+skyC*.42*mix(1.,lt,.4))*nk*nk;return vec4(cc*a,1.-a);}
// the fog below the mountains. a: what still shows through it, m: how far away it is
vec3 vale(vec3 d,float end,float ig,out float a,out float m){a=1.;m=0.;vec3 l=vec3(0);float s0=700.,s1=min(end*${CLM.toFixed(1)},15000.);if(abs(d.y)>1e-5){float u=(vF.y-eye.y)/d.y,v=(vF.z-eye.y)/d.y;s0=max(s0,min(u,v));s1=min(s1,max(u,v));}else if(eye.y<vF.y||eye.y>vF.z)return l;if(s1<=s0)return l;
 float w=0.,o_=0.,g=pow(s1/s0,1./14.),s=s0*pow(g,ig);vec3 su=sunC*.30*nk*(.55+hg(dot(d,sunD),.55)*.30),am=mix(skyC,fogC,.55)*.46*nk;
 for(int i=0;i<14;i++){if(a<.02)break;vec3 p=eye+d*s;float h=(p.y-vF.y)/(vF.z-vF.y),st=s*(g-1.);vec2 e=p.xz+vF.w;float n=textureLod(N,vec3(e/5200.,h*.10+.2),0.).r*.62+textureLod(N,vec3(e.yx/1500.,h*.22+.6),0.).g*.38,x=smoothstep(.02,.30,n-.16-h*.50)*smoothstep(700.,2300.,s)*vF.x;
  if(x>.002){float tr=exp(-x*st*.0042),v=a*(1.-tr)*exp(-max(fK-.00012,0.)*s);o_+=v;l+=v*(su*(.25+.75*smoothstep(.0,.55,h))+am*(.72+.28*h));m+=v*s;w+=v;a*=tr;}s*=g;}
 a=1.-o_;float f=exp(-s0*.00002);if(w>0.)m/=w*${CLM.toFixed(1)};l*=f;return l;}
void main(){vec2 k=(q+of)*tn;vec3 dv=X*k.x+Y*k.y-Z,d=normalize(dv);float ld=length(dv);
 // the farthest thing in this spot of the picture ends the way through the clouds
 float z=0.;vec2 uv=q*.5+.5;for(int i=0;i<5;i++){vec2 e=i==0?vec2(0):vec2((i&1)==0?1.:-1.,i<3?1.:-1.)*Q0.w;z=max(z,textureLod(D,uv+e*px,0.).r);}z=(z-.06)/.94*2.-1.;float end=z>=.999999?1e6:2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x))*ld*${(1/CLM).toFixed(6)};
 float c=dot(d,sunD),T=1.,y0=eye.y*${(1/CLM).toFixed(6)},wd=0.,ws=0.;vec3 L=vec3(0);if(vF.x>.01){float fa,fm,fg=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+jit);L=vale(d,end,fg,fa,fm);T=fa;wd=(1.-fa)*fm;ws=1.-fa;}
 float ta,tb;vec4 S1=thin(d,c,${CLTUFT.toFixed(1)},end,false,ta),S2=thin(d,c,${CLICE.toFixed(1)},end,true,tb);
 // thin kinds below you, seen from above, lie in front
 if(y0>${CLICE.toFixed(1)}){L+=S2.rgb;T*=S2.a;wd+=(1.-S2.a)*tb;ws+=1.-S2.a;}if(y0>${CLTUFT.toFixed(1)}){float a=T*(1.-S1.a);L+=T*S1.rgb;T*=S1.a;wd+=a*ta;ws+=a;}
 // the part of the way that lies between foot and top
 float t0,t1,a1=shell(d.y,A.w),a0=shell(d.y,A.z);bool go=A.x>.01;if(y0<A.z){t0=a0;t1=a1;}else if(y0<A.w){t0=0.;t1=a1;if(a0>0.)t1=t1>0.?min(t1,a0):a0;}else{t0=a1;t1=a0>0.?a0:a1+40.;if(a1<0.)go=false;}if(t0<0.||t1<=t0)go=false;t1=min(t1,min(end,84.));
 {vec2 e=eye.xz*${(1/CLM).toFixed(6)};float a=dot(d.xz,d.xz),b=dot(e,d.xz),g=b*b-a*(dot(e,e)-lR.x*lR.x);if(a>1e-7){if(g<=0.)go=false;else{g=sqrt(g);t0=max(t0,(-b-g)/a);t1=min(t1,(-b+g)/a);}}else if(length(e)>lR.x)go=false;}
 if(go&&t0<t1){vec3 S=sunC*.54*nk*(1.-.42*up_),hi=(skyC*.62+zen*.55)*nk,lo=mix(fogC,gndC,.5)*.31*nk;float dk=1.-B.w*.72*(1.-up_);hi*=mix(1.,.62,B.w*(1.-up_));lo=mix(lo*dk,fogC*mix(.92,.62,B.w)*nk,(1.-B.x)*.85*(1.-up_));vec3 L0=vec3(0);float T0=T,Tn=1.,w1=0.,w2=0.;
  float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+jit),bh=1./(A.w-A.z),t=t0;int idle=0;bool in_=false;int n=int(Q0.x);t+=ig*(.03+.016*t0)*Q0.y*2.;
  for(int i=0;i<n;i++){if(Tn<.012||t>t1)break;float st=(.026+.0165*t)*Q0.y;vec3 p=d*t;float h=(y0+p.y+t*t*(1.-d.y*d.y)/(2.*R)-A.z)*bh;p.y=h*(A.w-A.z);p.xz+=eye.xz*${(1/CLM).toFixed(6)}+W0;
   if(!in_){if(dn(p,h,false)>0.){in_=true;idle=0;t=max(t0,t-st*1.8);}else t+=st*2.2;continue;}
   float s=dn(p,h,t<44.);{float m=over(p.xz-W0);s=max(0.,s-(1.-m)*.9)*m;}
   // close by, the edges are frayed much finer
   if(s>.002&&t<15.){vec3 u=p*9.7+vec3(F.z*5.);float w=textureLod(N,u,0.).b*.65+textureLod(N,u.yzx*2.7,0.).g*.35;s=max(0.,s-(1.-w)*.60*(1.-sat(s*1.1))*(1.-t/15.));}
   if(s>.002){idle=0;float tau=0.,l=.05,e=0.;for(int j=0;j<4;j++){if(Q0.z>.5&&j==3&&t>12.)break;vec3 b=p+sunD*(e+l*.5);float hh=h+sunD.y*(e+l*.5)*bh;if(hh>1.)break;tau+=dn(b,hh,j<1&&t<14.)*l;e+=l;l*=2.3;}tau*=A.y;
    float a=1.,b=1.,g=1.,li=0.;for(int j=0;j<3;j++){float ph=mix(hg(c,.78*g)*.32,hg(c,-.22*g),.62)+.10;li+=b*exp(-tau*a)*ph;a*=.32;b*=.52;g*=.45;}
    float pw=mix(1.,1.-exp(-(tau+s*A.y*.12)*2.2),.42*sat(.6-c*.6));float up=sat(h*1.15);vec3 am=mix(lo,hi,up*up*.75+.25*up)*(1.-.42*sat(s*1.4)*(1.-up));
    vec3 src=S*(li*pw*1.62+.16*exp(-tau*.10)*up)+am*(1.+.18*up);if(gP[0].z>0.)for(int j=0;j<2;j++){vec2 e=p.xz-W0-gP[j].xy;src+=vec3(1.,.55,.24)*gP[j].z*exp(-dot(e,e)*gP[j].w)*(1.-up*.85);}float x=s*A.y,tr=exp(-x*st),v=Tn*(1.-tr);L0+=v*src;w1+=v*t;w2+=v;Tn*=tr;}
   else if(++idle>4)in_=false;
   t+=st;}
  // what is far sinks into the haze, less so when you look down on it from the clear air above
  if(w2>0.){float dm=w1/w2,f=exp(-dm*.021*F.w*mix(1.,.55,sat((y0-A.z)*bh)))*(1.-smoothstep(52.,82.,dm));f*=veil(d.y,dm*${CLM.toFixed(1)});L+=T0*L0*f;float a=(1.-Tn)*f;wd+=T0*a*dm;ws+=T0*a;T=T0*(1.-a);}}
 if(y0<=${CLTUFT.toFixed(1)}){float a=T*(1.-S1.a);L+=T*S1.rgb;T*=S1.a;wd+=a*ta;ws+=a;}if(y0<=${CLICE.toFixed(1)}){float a=T*(1.-S2.a);L+=T*S2.rgb;T*=S2.a;wd+=a*tb;ws+=a;}
 o=vec4(L,1.-T);oD=vec4(ws>1e-4?min(wd/ws*${CLM.toFixed(1)},60000.):60000.,min(end*${CLM.toFixed(1)},60000.),0,1);}`;
// add the new picture to the ones before: where was this bit of cloud on the last one?
const FCT=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S,G,H;uniform mat4 PV;uniform vec3 X,Y,Z,eye;uniform vec2 tn,of,px;uniform float k0;
// a sharp look at the older picture between its points, so that it does not go soft from being moved again and again
vec4 crisp(vec2 h){vec2 s=h/px,c=floor(s-.5)+.5,f=s-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),e=f*(.5+f*(2.-1.5*f)),g=f*f*(-.5+.5*f),n=b+e,p0=(c-1.)*px,p3=(c+2.)*px,p1=(c+e/n)*px;
 vec4 r=textureLod(H,p1,0.)*n.x*n.y+textureLod(H,vec2(p1.x,p0.y),0.)*n.x*a.y+textureLod(H,vec2(p1.x,p3.y),0.)*n.x*g.y+textureLod(H,vec2(p0.x,p1.y),0.)*a.x*n.y+textureLod(H,vec2(p3.x,p1.y),0.)*g.x*n.y;return r/(n.x*n.y+n.x*a.y+n.x*g.y+a.x*n.y+g.x*n.y);}
void main(){vec2 u=q*.5+.5;vec4 c=textureLod(S,u,0.),m=c,v=c*c,g=c;for(int i=0;i<8;i++){int j=i<4?i:i+1;vec2 e=vec2(j%3-1,j/3-1);vec4 s=textureLod(S,u+e*px,0.);m+=s;v+=s*s;g+=s*((i==1||i==3||i==4||i==6)?.5:.25);}m/=9.;v=sqrt(max(v/9.-m*m,0.));g/=4.;
 float d=textureLod(G,u,0.).r;d=min(d,textureLod(G,u+vec2(1.5,0.)*px,0.).r);d=min(d,textureLod(G,u-vec2(1.5,0.)*px,0.).r);d=min(d,textureLod(G,u+vec2(0.,1.5)*px,0.).r);d=min(d,textureLod(G,u-vec2(0.,1.5)*px,0.).r);
 vec2 k=(q+of)*tn;vec3 w=eye+normalize(X*k.x+Y*k.y-Z)*d;vec4 p=PV*vec4(w,1);vec2 h=p.xy/p.w*.5+.5;if(k0>.99||p.w<=0.||h.x<0.||h.y<0.||h.x>1.||h.y>1.){o=g;return;}
 vec4 b=clamp(crisp(h),m-v*2.6-.006,m+v*2.6+.006);float mv=length((h-u)/px);o=mix(b,mix(c,g,.12),mix(k0,.22,clamp(mv*.12,0.,1.)));}`;
// lay it over the finished land and sky at full size. What stands in front of a cloud stays sharp
const FCO=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S,G,D;uniform vec3 X,Y,Z;uniform vec2 tn,of,px,nf;uniform float al,fl,fast;uniform vec3 bD;
void main(){vec2 u=q*.5+.5;float z=(textureLod(D,u,0.).r-.06)/.94*2.-1.,s=6e4,f=1.;bool sky=z>=.999999;if(!sky){vec2 k=(q+of)*tn;s=clamp(2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x))*length(X*k.x+Y*k.y-Z),.1,6e4);}
 vec4 c=vec4(0),c0=c,c4=c;float W=0.,bd=1e9,wd_=0.,en=6e4,d=6e4,da=6e4;
 for(int i=0;i<9;i++){if(i==5&&bd<.5)break;vec2 e=i==0?vec2(0):i<5?vec2((i&1)==0?.85:-.85,i<3?.85:-.85):i<7?vec2(i==5?1.9:-1.9,0.):vec2(0.,i==7?1.9:-1.9);vec4 t=textureLod(S,u+e*px,0.);vec2 g=textureLod(G,u+e*px,0.).rg;
  float m=abs(log2(max(g.y,1.)/s)),w=(i==0?1.:.06)/(.02+m*m*4.);c+=t*w;W+=w;da=min(da,g.x);if(m<.6)d=min(d,g.x);if(m<bd){bd=m;en=g.y;}wd_=max(wd_,m);if(i==0)c0=t;else if(i<5)c4+=t*.25;}
 c/=W;if(fast<.5&&wd_<.3)c=c0*1.5-c4*.5;c=max(c,vec4(0));c.a=min(c.a,1.);if(bd>=.6)d=da;
 if(!sky)f=mix(1.,smoothstep(d*.68,d*.94,s),smoothstep(1.12,1.45,en/max(s,1.)));if(c.a*f<.002)discard;
 c*=f*al;float fk=0.;if(fl>0.)fk=fl*mix(.22,1.,exp((dot(normalize(X*(q.x+of.x)*tn.x+Y*(q.y+of.y)*tn.y-Z),bD)-1.)*5.));o=vec4(c.rgb*(1.+fk*3.2)+c.a*fk*vec3(.35,.4,.55),c.a);}`;
class CloudLayer{
  constructor(R){this.R=R;this.vis=0;this.on=false;this.f=0;this.sets=new Map()}
  // can this computer show them? Otherwise the clouds stay painted on the sky (engine/sky.js)
  want(){const R=this.R;return R.hdr&&!this.dead&&!R.soft&&!(R.touch&&!R.qi)&&!R.go.off.volume}
  // nothing here waits for the graphics card
  ok(){const R=this.R;if(R.sky.st<3)return false;try{if(!this.pV){R.step='clouds';this.pV=R.prog(VQ,FCV);this.pT=R.prog(VQ,FCT);this.pO=R.prog(VQ,FCO)}return R.ready(this.pV)&&R.ready(this.pT)&&R.ready(this.pO)}catch(e){console.warn(e);this.dead=true;return false}}
  buf(){const R=this.R,gl=R.gl,M=R.main,q=cloudBudget(R.qi,this.mode??=cloudQualityClean(LS.get('cloudQuality')),R.touch),s=Math.max(1.25,Math.min(q.scale+(R.touch?.8:0),R.W/(R.touch?230:340)),R.W/q.width),w=Math.max(8,Math.round(R.W/s)),h=Math.max(8,Math.round(R.H/s)),k=w+'x'+h;let b=this.sets.get(k);if(b){this.sets.delete(k);this.sets.set(k,b);return b}
    if(this.sets.size>2){const[o,v]=this.sets.entries().next().value;for(const t of v.t)gl.deleteTexture(t);for(const f of v.f)gl.deleteFramebuffer(f);this.sets.delete(o)}
    const T=(l=gl.LINEAR)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,l],[gl.TEXTURE_MAG_FILTER,l],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,v);return t},Fb=(...t)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);t.forEach((x,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0));gl.drawBuffers(t.map((x,i)=>gl.COLOR_ATTACHMENT0+i));return f};
    const c=T(),d=T(gl.NEAREST),h0=T(),h1=T();b={w,h,t:[c,d,h0,h1],f:[Fb(c,d),Fb(h0),Fb(h1)],i:0,old:false,s};this.sets.set(k,b);return b}
  // R.small (core/around-scope.js) has set the eye and the size already; to: its picture with its depth
  inSmall(S,to){const R=this.R,K=['on','vis','sets','last','nk_','nkT','vK','vAt'],o=K.map(k=>this[k]),m=R.main;if(!this.sm)this.sm={sets:new Map(),last:null};R.main=to;this.sets=this.sm.sets;this.last=this.sm.last;try{this.draw(S)}finally{this.sm.last=this.last;R.main=m;K.forEach((k,i)=>this[k]=o[i])}}
  draw(S){const R=this.R,gl=R.gl;this.on=false;if(!S.wx||S.bg||S.fogD===0||!this.want()||!this.ok()||!R.go.may('volume'))return;const E=S.env,c=E.cl,al=S.cloudA??1;this.on=true;this.vis=Math.min(1,this.vis+.05);if(!c||al<.01)return;
    const M=R.main,b=this.buf(),V=R.V,P=R.P,U=(p,n)=>{const u=p.u;gl.useProgram(p.p);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10]);gl.uniform2f(u.tn,1/P[0],1/P[5]);gl.uniform2f(u.of,P[8],P[9]);if(u.eye)gl.uniform3fv(u.eye,S.eye);if(u.nf)gl.uniform2f(u.nf,R.near,R.far);n.forEach(([k,g,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(g,t);gl.uniform1i(u[k],i)});return u},T2=gl.TEXTURE_2D,[tc,td,h0,h1]=b.t,K=cloudBudget(R.qi,this.mode,R.touch),sky=R.sky,fresh_=!b.old||performance.now()-b.at>900;
    if(!M.fc){M.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,M.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,M.t,0)}
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.bindVertexArray(R.eV);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f[0]);gl.viewport(0,0,b.w,b.h);this.f=(this.f+1)%46368;
    let u=U(this.pV,[['N',gl.TEXTURE_3D,sky.n3],['C',T2,sky.cov],['D',T2,M.d]]);for(const n of['sunD','sunC','skyC','gndC','fogC','zen'])gl.uniform3fv(u[n],E[n]);R.pressU(u,3,sky.off,c);gl.uniform4f(u.A,c.cov,c.den,c.base,c.top);gl.uniform4f(u.B,c.puff,c.ci,c.mac,c.dark);gl.uniform4f(u.F,E.wnd[0],E.wnd[1],sky.clock*.00016,.6+.4*c.air);gl.uniform2f(u.W0,...sky.off);gl.uniform2f(u.px,1/R.W,1/R.H);gl.uniform4f(u.Q0,R.touch?Math.min(44,K.steps):K.steps,K.step*(R.touch?1.4:1),K.fast,b.s*.33);{const k=E.night?.5:1,d=clamp((S.time||0)-(this.nkT??-9),0,.2);this.nkT=S.time||0;this.nk_=this.nk_===undefined||fresh_?k:this.nk_+clamp(k-this.nk_,-d*.06,d*.06);gl.uniform1f(u.nk,this.nk_)}gl.uniform1f(u.jit,(this.f*.6180339)%1);gl.uniform1f(u.fK,(S.fogD??E.fogD)*thinAir(S));gl.uniform1f(u.up_,E.hiK||0);if(u.vF){const W=S.wx||{},y=E.sunD[1],dry=W.rain||W.snow||W.dust||E.land?.T.id==='none'?0:1,goal=dry*Math.max(sstep(.12,.45,E.mist||0),E.night?0:.62*(1-sstep(.10,.27,y))*(E.sunD[0]>0?1:.25),/^After rain/.test(W.name||'')?.55:0)*(1-sstep(.0009,.0028,E.fogD||0)),now=performance.now(),dt=Math.min(.2,(now-(this.vAt||0))/1000);this.vAt=now;this.vK=this.vK===undefined||!window.perimeter?.play||fresh_?goal:this.vK+clamp(goal-this.vK,-dt/45,dt/45);const f=-PLACE.y-35;gl.uniform4f(u.vF,this.vK,f,f+230,sky.clock*1.1)}{const k=sstep(260,1500,S.eye[1]),r=Math.max((E.land?.T.back||0)*1.14,12600)/CLM;gl.uniform2f(u.lR,lerp(170,r*.985,k*k),r*.16)}gl.uniform4fv(u.gP,S.glow?S.glow.p:ZERO8);gl.drawArrays(gl.TRIANGLES,0,3);
    // the pictures before count for less right after a change of place or weather
    const i=b.i^1,now=performance.now();let hq=i?h0:h1,hw=b.w,hh=b.h;{const l=this.last;if(l&&l!==b&&this.sets.get(l.w+'x'+l.h)===l&&l.old&&now-l.at<900&&(!b.old||now-b.at>200)){hq=l.t[2+l.i];hw=l.w;hh=l.h;b.old=l.old;b.at=l.at;b.c=l.c;b.eye=l.eye;b.fov=l.fov;b.n=Math.min(l.n,10)}this.last=b}const signature=[c.cov,c.den,c.base,c.top,c.puff,c.ci,c.mac,c.dark,K.fast].join(','),play=!!window.perimeter?.play,turned=b.c!==signature&&!c.soft||Math.abs(P[5]-(b.fov??P[5]))>.08,fresh=!b.old||now-b.at>(play?5000:900)||turned&&!play||Math.hypot(...S.eye.map((v,j)=>v-(b.eye?.[j]??v)))>90;b.i=i;b.at=now;b.c=signature;b.eye=Array.from(S.eye);b.fov=P[5];b.n=fresh?0:Math.min(b.n+1,turned?5:22);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f[1+i]);u=U(this.pT,[['S',T2,tc],['G',T2,td],['H',T2,hq]]);if(b.old)gl.uniformMatrix4fv(u.PV,false,b.old);gl.uniform2f(u.px,1/b.w,1/b.h);gl.uniform1f(u.k0,fresh?1:Math.max(1/(b.n+1),.050));gl.drawArrays(gl.TRIANGLES,0,3);b.old=R.VP.slice();
    gl.bindFramebuffer(gl.FRAMEBUFFER,M.fc);gl.viewport(0,0,R.W,R.H);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);u=U(this.pO,[['S',T2,i?h1:h0],['G',T2,td],['D',T2,M.d]]);gl.uniform2f(u.px,1/b.w,1/b.h);gl.uniform1f(u.fast,K.fast);gl.uniform1f(u.al,this.vis*al);gl.uniform1f(u.fl,S.flash||0);gl.uniform3fv(u.bD,S.boltD||[0,1,0]);gl.drawArrays(gl.TRIANGLES,0,3);
    for(const j of[1,2,3]){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(T2,null)}gl.activeTexture(gl.TEXTURE0);gl.bindFramebuffer(gl.FRAMEBUFFER,M.f);gl.enable(gl.DEPTH_TEST)}
}
// high up the air is thinner: you see farther and the land below is clearer
const thinAir=S=>lerp(1,.40,sstep(220,2400,S.eye?.[1]||0));
// ---- over the clouds the sun shines, whatever the weather below: the light of a clear day is worked out once, and as
// you climb out of the grey it takes over
const MIXED=['sunC','skyC','gndC','fogC','fogS','zen','grade','fogD','fD','fG','exp','air','sh9','sunK','soft'];
function lightAt(S){const E=S.env,H=E.over;if(!H||S.bg||S.fogD===0||!E.cl)return E;const a=Math.round(sstep(lerp(cloudFoot(E.cl),cloudTop(E.cl),.45),cloudTop(E.cl)*1.03,S.eye[1])*48)/48;if(a<=0)return E;if(E.mix_?.hiK===a)return E.mix_;const O=E.mix_=Object.assign(Object.create(null),E,{hiK:a});for(const k of MIXED){const u=E[k],v=H[k];if(typeof u==='number')O[k]=lerp(u,v??u,a);else if(u&&v&&u.length===v.length){const w=new(u.constructor===Array?Array:Float32Array)(u.length);for(let i=0;i<u.length;i++)w[i]=lerp(u[i],v[i],a);O[k]=w}}return O}
