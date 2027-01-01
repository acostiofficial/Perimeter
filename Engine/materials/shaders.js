"use strict";
// SHADERS: how light, surfaces, sky, glass, smoke and the final picture are drawn

const VQ=`#version 300 es
out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,0,1);}`;
// the soft light that falls on a surface facing n: 9 colours worked out by skyLight in engine/sky.js
const SHE=`vec3 shE(vec3 n){return max(sh9[0]+sh9[1]*n.x+sh9[2]*n.y+sh9[3]*n.z+sh9[4]*(n.x*n.y)+sh9[5]*(n.y*n.z)+sh9[6]*(n.x*n.z)+sh9[7]*(3.*n.y*n.y-1.)+sh9[8]*(n.x*n.x-n.z*n.z),vec3(0));}`;
// INSIDE: the part of a line of sight that lies in a tunnel or in a room (human-player/under-roof.js). There is no weather there: no haze, no rain, no snow, no wet floor.
// inIa: the two mouths of the tunnel: place, half the width (0: none near). inIb: the way out, height. inIr: the room you are in: middle and cos, half its size and sin. inIl.x: 1 when the eye is in the tunnel
const INSIDE=`uniform vec4 inIa[2],inIb[2],inIr[2];uniform vec4 inIl;uniform vec3 inIc;
vec2 inR(vec3 d){if(inIa[0].w>0.){if(inIl.x>.5){float b=1e9;for(int i=0;i<2;i++){float k=dot(d,inIb[i].xyz);if(k>1e-5)b=min(b,max(dot(inIa[i].xyz-eye,inIb[i].xyz),0.)/k);}return vec2(0.,b);}
  for(int i=0;i<2;i++){float k=dot(d,inIb[i].xyz),q=dot(inIa[i].xyz-eye,inIb[i].xyz);if(k<-1e-5&&q<0.){float t=q/k;vec3 p=eye+d*t-inIa[i].xyz;if(abs(p.x*inIb[i].z-p.z*inIb[i].x)<inIa[i].w&&p.y>-.7&&p.y<inIb[i].w){float e=1e9;vec3 o=inIb[1-i].xyz;float m=dot(d,o);if(m>1e-5){float u=dot(inIa[1-i].xyz-eye,o)/m;if(u>t)e=u;}return vec2(t,e);}}}}
 else if(inIr[1].x>0.){vec3 v=eye-inIr[0].xyz;float c=inIr[0].w,s=inIr[1].w;v=vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c);vec3 r=vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c);if(any(greaterThan(abs(v),inIr[1].xyz)))return vec2(1e9);vec3 t=(inIr[1].xyz*mix(vec3(-1.),vec3(1.),step(0.,r))-v)/(abs(r)+1e-6)*mix(vec3(-1.),vec3(1.),step(0.,r));return vec2(0.,min(t.x,min(t.y,t.z)));}
 return vec2(1e9);}
// how much daylight reaches a point in a tunnel: it fades within some 20 m of the mouth. 1 everywhere else
float dayIn(vec3 p){if(inIa[0].w<=0.)return 1.;vec3 v=p-eye;float s=length(v);vec2 r=inR(v/max(s,1e-4));if(s<r.x+(inIl.x>.5?-1.:.03)||s>r.y-.03)return 1.;return .92*exp(-max(min(distance(p,inIa[0].xyz),distance(p,inIa[1].xyz))-2.5,0.)/5.5);}
`;
const COMMON=`
precision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler2DArray;
uniform sampler2DArray tA,tB;uniform sampler2DShadow sZ,sS;uniform mat4 MS;uniform vec3 onS;uniform vec4 stm_;/* storm: how strong, how far its clouds have travelled, lightning */uniform vec4 trf_,trg_;/* what grows close to the ground: colour, how thick; the same where it is dry and golden, and how much of the land that is */uniform float skR,time,wet,fogD,qual,fK,fG,fD,lb_;
uniform vec3 sunD,sunC,skyC,gndC,fogC,zen,eye,cliffA,cliffB,boomC,sh9[9];uniform float sunK;uniform int nL;uniform vec4 LP[8],LD[8],boom;uniform vec3 LC[8];
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
${INSIDE}${NOISE}// the haze at the horizon: warmer towards the sun, cooler away from it, as the sky behind it is
// skyD: where the sky is brightest: the sun, also when it is under the horizon. gw, gc: the glow of lamps and fires far away in the haze: way to it (x, z), how narrow, how strong; colour
uniform vec2 vH;// haze in the valleys: how thick at the bottom, over how many metres of height it fades
uniform float aL;uniform vec2 wnd_;// aL: how much of the haze within 120 m gets its light from the sun in engine/air-light.js (0: that is off)
uniform vec3 fogS[6],skyD,gc;uniform vec4 gw[2];
vec3 glowIn(vec3 d){float g=0.;vec2 a=normalize(d.xz+1e-5);for(int i=0;i<2;i++)g+=gw[i].w*exp(-(1.-dot(a,gw[i].xy))*gw[i].z);return gc*g*exp(-max(d.y,0.)*6.);}
vec3 fogAt(vec3 d){float w=dot(normalize(d.xz+1e-5),normalize(skyD.xz+1e-5));vec3 c=w>0.?mix(fogS[1],fogS[0],w):mix(fogS[1],fogS[2],-w);return gc.r>0.?c+glowIn(d):c;}
// clouds and veils of a storm, laid over sky and haze (map/storm-sky.js). They hang over you like a low ceiling: overhead they are near and pass fast, towards the horizon they close up
vec3 stormAir(vec3 c,vec3 d){vec2 p=d.xz/(max(d.y,-.10)+.34),w_=normalize(stm_.yz+vec2(1e-5,0.));float l_=length(stm_.yz);p=vec2(dot(p,w_)*.86,dot(p,vec2(-w_.y,w_.x))*1.05);float a=textureLod(nA,p*.07+vec2(l_,0.),0.).r,b=textureLod(nA,p*.19+vec2(l_*2.1,a*.10)+.37,0.).r,e=textureLod(nA,p*.47+vec2(l_*4.6,b*.08)+.71,0.).r,f=textureLod(nA,p*vec2(.7,1.6)+vec2(l_*9.,e*.06)+.13,0.).r,n=smoothstep(.24,.76,a*.62+b*.27+e*.08+f*.03);
 // dark bellies, bright edges, and wide streaks that the wind draws out
 float v=mix(.80,1.20,n),l=dot(c,vec3(.3,.6,.1));c=mix(c,mix(c,vec3(l)*vec3(.93,.99,1.10),.35)*v,stm_.x*smoothstep(.03,.38,d.y));return c+stm_.w*vec3(.20,.23,.33)*(.25+1.3*n*n)*stm_.x;}
vec3 airAt0(vec3 d){float w=dot(normalize(d.xz+1e-5),normalize(skyD.xz+1e-5));return mix(fogAt(d),w>0.?mix(fogS[4],fogS[3],w):mix(fogS[4],fogS[5],-w),smoothstep(.0,.17,d.y));}
vec3 airAt(vec3 d){vec3 c=airAt0(d);return stm_.x>0.?stormAir(c,d):c;}
// the haze itself is paler than the sky behind it, a little violet in its shade
vec3 hazeAt(vec3 d){vec3 c=airAt(d);vec3 h=airAt(normalize(vec3(d.x,max(d.y,.02),d.z)));c=min(c,h*1.04);return mix(c,dot(c,vec3(.21,.72,.07))*vec3(1.02,.99,1.02),.10)*.99+sunC*pow(max(dot(d,sunD),0.),5.)*.03;}
vec3 skyAt(vec3 d){float y=max(d.y,0.);vec3 c=mix(fogC,zen,1.-exp(-y*3.2));float s=max(dot(d,sunD),0.);return c+sunC*(pow(s,6.)*.05+pow(s,48.)*.16);}
`;
const LIT=`
uniform sampler2D cW;uniform vec4 cO;uniform samplerCube sK;uniform float cuK;// sK: the sky as a map of light (SkyMap in engine/sky.js); cuK 0: not there, as on Low
// SHADOWS OF THE SUN: sharp where they touch the thing that throws them, softer the farther away it is.
// Up to four zones lie around the place you look at, each larger and coarser than the one before, side by side in one map (sZ; rN is the same map read
// as plain distances). MZ: the world in each zone, 0 to 1. zW: parts of a zone in a metre, depth in a metre, size of a map point, 0 not there / 1 near / 2 the last one.
// zU: how much haze blurs the sun (1 to 3), number of the picture while you stand still, how many zones, how much of the height of the map they fill (below them: lamps and weapon, engine/lamp-shadows.js)
uniform highp sampler2D rN;uniform mat4 MZ[4];uniform vec4 zW[4],zU;
// grass covers the same point many times over: a simple soft edge is enough for its shade
#ifdef GRS
const bool easy_=true;
#else
const bool easy_=false;
#endif
float zone(int i,vec3 p,vec3 g,float gs,vec2 r,mat2 m,out float k){const mat2 GA=mat2(-.737369,.675490,-.675490,-.737369);vec4 W=zW[i];mat4 M=MZ[i];float tx=W.z/W.x;vec3 c=(M*vec4(p+g*tx*(.5+1.3*(1.-gs)),1)).xyz;vec2 e=abs(c.xy-.5),T=vec2(i&1,i>>1);k=max(e.x,e.y);if(W.w<1.5)k=max(k,abs(c.z-.5)/W.y*W.x*.70);if(k>.475||c.z>=1.){k=1.;return 1.;}
  // the slope of the surface as the sun sees it: every look beside the point follows it
  vec2 sl=clamp(vec2(dot(vec3(M[0][0],M[1][0],M[2][0]),g),dot(vec3(M[0][1],M[1][1],M[2][1]),g))/W.x/max(gs,.1),-9.,9.)*W.y/W.x,lo=vec2(W.z),hi=1.-lo;c.z-=(.012+.3*tx+.030*(1.-gs))*W.y;float s=0.;
  if(qual<.5||easy_){vec2 v=m*vec2(.95,.1)*W.z*1.7;for(int j=0;j<4;j++){s+=textureLod(sZ,vec3((clamp(c.xy+v,lo,hi)+T)*vec2(.5,.5*zU.w),c.z+dot(v,sl)),0.);v=vec2(-v.y,v.x)*.96;}return s*.25;}
  // 1: what stands between this point and the sun, and how far away it is on average
  bool nr=i<2;int N=nr?qual>1.5?6:5:5,Q=nr?qual>1.5?9:8:qual>1.5?8:7;float R=max(.36*zU.x*W.x,W.z*2.),sum=0.,cnt=0.;vec2 v=r;
  for(int j=0;j<N;j++){vec2 q=v*R*(float(j)+.4)/float(N);v=GA*v;float d=c.z+dot(q,sl)-(.02+.3*tx+.02*(1.-gs))*W.y-textureLod(rN,(clamp(c.xy+q,lo,hi)+T)*vec2(.5,.5*zU.w),0.).r;if(d>0.){sum+=d;cnt+=1.;}}
  // 2: blur by that distance: 2.5 cm for every metre, 1.5 to 60 cm. Nothing or everything in the way: done
  if(cnt<.5)return 1.;if(cnt>float(N)-.5&&qual<1.5&&textureLod(sZ,vec3((clamp(c.xy,lo,hi)+T)*vec2(.5,.5*zU.w),c.z),0.)<.01)return 0.;float w=max(clamp(sum/cnt/W.y*.025*zU.x,.015,.6)*.6*W.x,W.z*.75);v=m*vec2(.6,.8);
  for(int j=0;j<Q;j++){vec2 q=v*w*sqrt((float(j)+.5)/float(Q));v=GA*v;s+=textureLod(sZ,vec3((clamp(c.xy+q,lo,hi)+T)*vec2(.5,.5*zU.w),c.z+dot(q,sl)),0.);}return s/float(Q);}
float sunShadow(vec3 p,vec3 n,float nl){
  // the surface itself, without its painted bumps. So it never shades itself in stripes
#if defined(FOL)||defined(IMP)
  vec3 g=sunD;
#else
  vec3 g=normalize(wn);
#endif
  float gs=dot(g,sunD);if(gs<0.){g=-g;gs=-gs;}
#ifdef IMP
  float a=ign(gl_FragCoord.xy);
#else
  float a=texelFetch(nB,ivec2(gl_FragCoord.xy)&511,0).a;
#endif
  a=fract(a+zU.y*.618034)*6.2832;vec2 r=vec2(cos(a),sin(a));mat2 m=mat2(r.x,r.y,-r.y,r.x);float sum=0.,w=1.;int n_=int(zU.z);
  // the first zone that holds the point; over its last part it passes into the next one
  for(int i=0;i<n_;i++){float v=zW[i].w;if(v<.5||v<1.5&&onS.x<=0.)continue;float k,s=zone(i,p,g,gs,r,m,k);if(k>=1.)continue;float f=smoothstep(.405,.47,k);if(v<1.5)f=max(f,1.-onS.x);sum+=w*(1.-f)*s;w*=f;if(w<.004)break;}
  return sum+w;}
vec4 rf_=vec4(0);vec3 rk_=vec3(0);// a reflection that has been found: its colour and how much of it there is; how strongly this surface mirrors
// SHADOWS OF LAMPS. LF: how much the shadow of each of the first four lamps counts, LM: their views, LT: metres in a point at 1 m, nearest, farthest, scale of depth, LA: where their squares are
uniform vec4 LF,LT[4],LA;uniform mat4 LM[4];float cT_=0.;// cT_: light of lamps that comes through thin cloth
float lampSh(int i,vec3 P,vec3 n){vec4 T=LT[i];float z0=(LM[i]*vec4(P,1)).w;vec4 c=LM[i]*vec4(P+n*(.012+T.x*z0*1.6),1);if(c.w<T.y)return 1.;vec3 u=c.xyz/c.w;vec2 e=abs(u.xy-.5);float k=max(e.x,e.y);if(k>.495)return 1.;vec2 at=LA.xy+vec2(i&1,i>>1)*LA.zw;float z=c.w,m=1./(T.x*512.*z),px=1./512.;
#ifdef IMP
  float a=ign(gl_FragCoord.xy)*6.2832;
#else
  float a=texelFetch(nB,(ivec2(gl_FragCoord.xy)+ivec2(i*37,i*17))&511,0).a*6.2832;
#endif
  const mat2 GA=mat2(-.737369,.675490,-.675490,-.737369);vec2 v=vec2(cos(a),sin(a)),w=v;float R=max(.10*m,px*2.),s=0.,b=0.;for(int j=0;j<5;j++){v=GA*v;float d=textureLod(rN,at+clamp(u.xy+v*R*sqrt((float(j)+.5)/5.),px,1.-px)*LA.zw,0.).r,l=2.*T.y*T.z/(T.z+T.y-(d*2.-1.)*(T.z-T.y));if(l<z-.04-.01*z){s+=l;b+=1.;}}
  if(b<.5)return 1.;R=max(clamp((z-s/b)*.04,.008,.22)*m,px*.9);float q=u.z-(.018+.004*z)*T.w/(z*z);s=0.;int N=qual>1.5?9:5;for(int j=0;j<N;j++){w=GA*w;s+=textureLod(sZ,vec3(at+clamp(u.xy+w*R*sqrt((float(j)+.5)/float(N)),px,1.-px)*LA.zw,q),0.);}
  return mix(s/float(N),1.,smoothstep(.46,.495,k));}
#ifdef STD
// WHAT YOU HOLD: the scope shades the barrel, the hand the grip. Whether the sun reaches it at all is one soft value for the whole weapon (wL)
uniform vec4 vmO;uniform mat4 WM;uniform sampler2D wL;
float held(vec3 P,vec3 n){vec3 c=(WM*vec4(P+n*.0035,1)).xyz;vec2 e=abs(c.xy-.5);float l=texelFetch(wL,ivec2(0),0).r;if(max(e.x,e.y)>.49||l<.01)return l;float a=texelFetch(nB,ivec2(gl_FragCoord.xy)&511,0).a*6.2832,s=0.;vec2 v=vec2(cos(a),sin(a));for(int j=0;j<8;j++){v=mat2(-.737369,.675490,-.675490,-.737369)*v;s+=textureLod(sZ,vec3(vec2(0,vmO.y)+(c.xy+v*.0065*sqrt((float(j)+.5)/8.))*vmO.zw,c.z-.00022),0.);}return s*.125*l;}
#endif
float gS_=1.;// shade of far mountains, worked out beforehand
float skyVis(vec3 p,vec3 n){float dq=dayIn(p);if(dq<.999)return dq;if(onS.z<=0.)return 1.;vec3 c=(MS*vec4(p+n*.45+vec3(0,.12,0),1)).xyz;vec2 e=abs(c.xy-.5);float k=max(e.x,e.y);if(k>.5)return 1.;
#ifdef IMP
  float a=ign(gl_FragCoord.yx+7.)*6.2832;
#else
  float a=fract(texelFetch(nB,(ivec2(gl_FragCoord.xy)+ivec2(23,61))&511,0).a+zU.y*.618034)*6.2832;
#endif
  vec2 r=vec2(cos(a),sin(a))*skR;c.z-=.0008;
  float s=textureLod(sS,c+vec3(r*.9,0),0.)+textureLod(sS,c+vec3(-r.y,r.x,0),0.)+textureLod(sS,c+vec3(-r*.8,0),0.)+textureLod(sS,c+vec3(r.y,-r.x,0),0.);if(qual>1.5)s=(s+textureLod(sS,c+vec3(r*2.6,0),0.)+textureLod(sS,c+vec3(-r.y*2.6,r.x*2.6,0),0.)+textureLod(sS,c+vec3(-r*2.6,0),0.)+textureLod(sS,c+vec3(r.y*2.6,-r.x*2.6,0),0.))*.5;return mix(1.,mix(s*.25,1.,smoothstep(.4,.5,k)),onS.z);}
// light that comes in from the side: how open it is above this point (x), and above places 1.2 and 3.5 m around it (y). So it fades slowly into a room
vec2 openAt(vec3 p,vec3 n){float dq=dayIn(p);if(dq<.999)return vec2(dq);if(onS.z<=0.)return vec2(1);vec3 c=(MS*vec4(p+n*.45+vec3(0,.12,0),1)).xyz;vec2 e=abs(c.xy-.5);float k=max(e.x,e.y);if(k>.5)return vec2(1);
#ifdef IMP
  float a=ign(gl_FragCoord.yx+7.)*6.2832;
#else
  float a=fract(texelFetch(nB,(ivec2(gl_FragCoord.xy)+ivec2(23,61))&511,0).a+zU.y*.618034)*6.2832;
#endif
  float m=length(vec3(MS[0][0],MS[1][0],MS[2][0]));c.z-=.0008;vec3 s=vec3(0);int N=qual>1.5?4:2;
  for(int j=0;j<3;j++){float b=a+float(j)*1.13,r=(j==0?.4:j==1?1.2:3.5)*m;vec2 v=vec2(cos(b),sin(b))*r;for(int i=0;i<N;i++){s[j]+=textureLod(sS,c+vec3(v,0),0.);v=N==4?vec2(-v.y,v.x):-v;}}s/=float(N);
  float f=smoothstep(.4,.5,k);return mix(vec2(1),mix(vec2(max(s.x,.62*s.y+.30*s.z),max(s.x,.5*s.y+.5*s.z)),vec2(1),f),onS.z);}
// THINGS THAT TOUCH THE GROUND: soft shade under vehicles and people, seen in the shade and at night too. It fades when they lift off
uniform vec2 vc;uniform int cN;uniform vec4 cA[12],cB[12],cC[12];
float under(vec3 P){float k=1.;for(int i=0;i<cN;i++){vec4 a=cA[i],b=cB[i],c=cC[i];vec2 d=P.xz-a.xz;float s=0.;
    if(a.w>0.){float R=a.w+b.z+1.;if(dot(d,d)>R*R)continue;float al=dot(d,b.xy),g=a.y+c.y*al-P.y;if(g<-.35||g>4.)continue;g=max(g,.03);vec2 l=abs(vec2(d.x*b.y-d.y*b.x,al));float w=.16+g*.62,up=max(g-b.w,0.);vec2 e=1.-smoothstep(vec2(-w),vec2(w),l-vec2(a.w,b.z));s=e.x*e.y*.74/(1.+up*up*2.2+up*.9);
      s+=(1.-s)*.42*(1.-smoothstep(.06,.42,abs(l.x-a.w*.80)))*(1.-smoothstep(b.z*.80,b.z*.80+.5,l.y))*exp(-up*7.);}// darker at wheels and tracks
    else{if(dot(d,d)>3.||P.y>a.y+.1)continue;if(c.w>.5){float g=a.y-P.y;s=.62*exp(-dot(d,d)*2.4)*exp(-max(g-.25,0.)*3.);}
      else{vec2 u=P.xz-b.xy,v=P.xz-b.zw;s=.58*exp(-dot(u,u)*34.)*exp(-max(c.y-.09-P.y,0.)*9.);s=max(s,.58*exp(-dot(v,v)*34.)*exp(-max(c.z-.09-P.y,0.)*9.));s+=(1.-s)*.24*exp(-dot(d,d)*7.)*exp(-max(a.y-.95-P.y,0.)*3.);}}
    k=min(k,1.-s*c.x);}return k;}
float bk_=1.;// shade that is already known here, from the model or from things standing on it. The corners found in the picture then take off less: the darker counts
// 1 under the open sky, 0 under a roof: one look, without any grain. For how things age
float open1(vec3 p,vec3 n){float dq=dayIn(p);if(dq<.999)return dq*dq;if(onS.z<=0.)return 1.;vec3 c=(MS*vec4(p+n*.5+vec3(0,.15,0),1)).xyz;vec2 e=abs(c.xy-.5);return max(e.x,e.y)>.49?1.:mix(1.,textureLod(sS,c-vec3(0,0,.0012),0.),onS.z);}
// the air: everything fades into it with distance, by the same rule for ground, trees, houses and mountains.
// It is thicker low down, bluer higher up, and under rain clouds as dark as the clouds
float fA_=1.;
float aS_=0.;// how much of the light of this point is soft light from sky and ground (0 to 1). Only that part may get darker in corners
// how much of the light is soft, and how shiny a flat floor is (0: no floor), packed into one number for the reflections (FWF in engine/mirror.js)
float mkS_=0.;float mk_(float a,float s){return qual>.5?(floor(clamp(a,0.,.98)*63.+ign(gl_FragCoord.xy+3.))+s)/64.:a;}
uniform vec4 rnS_;// how hard it rains, 0 to 1 (map/heavy-rain.js)
uniform float vw;// a view of the builder: 1 shows only how shiny things are, black = shiny, white = matt
uniform float glw_,nat_;
// HARD RAIN ON THE GROUND: every drop bursts into a white spot with a ring round it, and the spray hangs knee-high over it. hd: 1 road, roof or floor, less on soft earth
vec3 pelt(vec3 c,vec3 p,float up,vec3 V,float d,float hd,float sp_){hd*=smoothstep(.90,.99,up);if(rnS_.x<=0.||vw>.5||hd<=.01)return c;float o=open1(p,vec3(0,1,0));if(o<=.02)return c;float s=0.,px=d*.0016/max(V.y,.05);
 for(int i=0;i<2;i++){float z=i==0?.115:.070;vec2 g=p.xz/z+float(i)*11.3,k=floor(g);float h=h2(k+2.7),t=time*6.5+h*9.,f=fract(t),b=mod(floor(t),97.);vec2 r=fract(g)-.5-(vec2(h2(k+b*1.3),h2(k+b*2.1+5.))-.5)*.5;float l=length(r),e=1.-f;s+=(.55*exp(-l*l*420.)*e*e+.34*(1.-smoothstep(.012,.045,abs(l-.05-.30*f)))*e*e)*step(h2(k+b),.25+.6*rnS_.x)*(1.-smoothstep(.25,.9,px/z));}
 vec3 a_=airAt(normalize(vec3(-V.x,.10,-V.z)));c+=a_*s*.50*hd*o*rnS_.x*(1.-smoothstep(14.,34.,d));return sp_>0.?mix(c,a_,o*sp_*(1.-exp(-rnS_.x*.050*hd*min(.45/max(V.y,.03),d)))):c;}
vec3 fogIt(vec3 c,vec3 V,float d){if(fK<=0.||vw>.5)return c;{vec2 r=inR(-V);d-=clamp(min(d,r.y)-r.x,0.,d);if(d<.02)return c;}vec3 fc=airAt(-V);if(vH.x>0.&&d>160.){float a=max(eye.y,0.)/vH.y,b=max(wp_y(),0.)/vH.y,k=b-a,m=abs(k)<.01?exp(-a):(exp(-a)-exp(-b))/k,q=1.-exp(-vH.x*m*(d-160.)*smoothstep(160.,600.,d));c=mix(c,hazeAt(-V),q);aS_*=1.-q;}float y=max(wp_y(),0.),lo=exp(-y/520.),s=pow(max(dot(-V,sunD),0.),7.),f=1.-exp(-(d*d/(d+min(.35/fK,12.))+max(d-2000.,0.)*.95)*fK*(.80+.35*lo));f=min(f,1.-.11*exp(-d/6500.)*(1.-smoothstep(.0045,.012,fK)));float lo_s=(1.-smoothstep(.10,.44,sunD.y))*glw_;vec3 b=(fc+sunC*(s*.11*(1.+.9*lo_s)+lo_s*.030*pow(max(dot(-V,sunD),0.),2.5))*(1.-aL*min(d/120.,1.)/max(f,aL+1e-5)))*(1.-fD*smoothstep(.01,.20,-V.y));
#ifdef FAR
  // in grey weather mountains vanish into the very clouds that stand behind them, which have been drawn before
  float m=fG*smoothstep(700.,2200.,d)*smoothstep(-.03,.03,-V.y)*f;fA_=1.-m;return mix(c,b,f)-b*m;
#else
  vec3 r=mix(c,b,f);aS_*=(1.-f)*dot(c,vec3(.21,.72,.07))/max(dot(r,vec3(.21,.72,.07)),1e-5);return r;
#endif
}
${SHE}
// REAL DEPTH: follows the line of sight down into the height kept in the alpha of tA. l: which surface, p: place in its picture, v: the way to the eye
// and L the way to the sun (x, y along the surface, z out of it), q: how deep it is, in parts of the picture. Gives how far to move; sh: shade from its own stones
vec2 dig(float l,vec2 p,vec2 gx,vec2 gy,vec3 v,vec3 L,float q,out float sh){sh=1.;q*=smoothstep(.04,.34,v.z);int N=qual>1.5?12:5;float e=1./float(N),h=1.,g=1.,b=1.;vec2 d=-v.xy/max(v.z,.2)*q*e,u=p;float a=textureGrad(tA,vec3(u,l),gx,gy).a;
  for(int i=0;i<N;i++){if(h<=a)break;b=a;g=h;u+=d;h-=e;a=textureGrad(tA,vec3(u,l),gx,gy).a;}
  if(h<1.){float k=clamp((a-h)/max(a-h+g-b,1e-4),0.,1.);u-=d*k;h+=e*k;}
  if(qual>1.5&&L.z>.04){vec2 r=L.xy/max(L.z,.22)*q*(1.-h);float m=0.;for(int j=1;j<6;j++){float f=(float(j)-.4)/5.;m=max(m,(textureGrad(tA,vec3(u+r*f,l),gx,gy).a-h-(1.-h)*f)*(1.-.45*f));}sh=1.-.8*smoothstep(.03,.26,m);}
  return u-p;}
// LIGHT INSIDE THINGS, set for each surface before shade() (see materials/materials.js). sA: how much, soft edge per colour, colour inside, thickness in metres
// (0 = nothing shines through); nR: the slopes as red light sees them, blurred inside the skin
float mtF_=.35;vec3 tt_=vec3(1);// shine of leaves; colour of the light that passes through them
float sA_=0.,sT_=0.;vec3 sW_=vec3(0),sC_=vec3(1),nR_=vec3(0);
// how many metres of the thing itself lie between this point and the sun, read from the shadow map. 9 = not known
float inside(vec3 P){for(int i=0;i<2;i++){if(zW[i].w<.5)continue;vec3 c=(MZ[i]*vec4(P,1)).xyz;vec2 e=abs(c.xy-.5);if(max(e.x,e.y)>.47)continue;vec2 T=vec2(i&1,i>>1);float d=0.;for(int j=0;j<4;j++)d+=max(c.z-textureLod(rN,(clamp(c.xy+(vec2(j&1,j>>1)-.5)*zW[i].z*1.5,zW[i].z,1.-zW[i].z)+T)*vec2(.5,.5*zU.w),0.).r,0.);return d*.25/zW[i].y;}return 9.;}
// WET BY RAIN, 0 to 1. A light shower leaves dry spots: high points and warm places dry first, hollows and joints stay wet longest. h: height of the relief
float wetAt(vec2 p,float h){return wet>.99?1.:smoothstep(.0,.42,wet*1.5-.62-(h-.5)*.45-(nz2(p,5.5)-.5)*1.1-(nz(p+9.,1.1)-.5)*.35+.12);}
// the same for thin cloth, looked at in eight places 12 cm around, so that leaves above it give soft spots
float thru(vec3 P){for(int i=0;i<2;i++){if(zW[i].w<.5)continue;vec3 c=(MZ[i]*vec4(P,1)).xyz;vec2 e=abs(c.xy-.5);if(max(e.x,e.y)>.46)continue;vec2 T=vec2(i&1,i>>1),v=vec2(.6,.8);float s=0.,px=zW[i].z;for(int j=0;j<8;j++){v=mat2(-.737369,.675490,-.675490,-.737369)*v;float d=max(c.z-.0-textureLod(rN,(clamp(c.xy+v*.12*zW[i].x*sqrt((float(j)+.5)/8.),px,1.-px)+T)*vec2(.5,.5*zU.w),0.).r,0.)/zW[i].y;s+=1.-smoothstep(.10,.34,d);}return s*.125;}return 0.;}
// CRACKS AND JOINTS: how much lower this point is than what lies around it. h: its height; the same picture 3 to 4 sizes softer tells the height around it
float low_(float l,vec2 p,vec2 gx,vec2 gy,float h){float z=float(textureSize(tA,0).x);return smoothstep(.05,.36,textureLod(tA,vec3(p,l),max(.5*log2(max(max(dot(gx,gx),dot(gy,gy)),1e-12)*z*z),0.)+3.5).a-h);}
// how much of a lamp arrives. Floodlights and searchlights: weaker with the square of the distance, gone smoothly at the end of their reach, with a soft edge
float lampAt(int i,float r,float c){float w=LD[i].w,k=r/LP[i].w;if(w>-1.&&abs(w-.8)>.02){float e=smoothstep(w,mix(w,1.,.8),c),h=1.-k*k*k*k;return e*e*h*h*.0625/(k*k+.0625);}return smoothstep(w,w+.25,c)*pow(1.-k,1.6);}
vec3 shade(vec3 a,vec3 n,vec3 V,float ro,float me,float trans,float cav,vec3 P){if(vw>.5&&vw<1.5)return vec3(ro);vec3 in_=vec3(0);
  float nl0=dot(n,sunD),nl=max(nl0,0.),nv=max(dot(n,V),.02);float sh=sunK>0.&&(nl>0.||trans>0.)?sunShadow(P,n,nl)*sunK:0.;
#ifdef STD
  bool hd_=vmO.x>.5&&qual>.5;if(hd_)sh=sunK>0.&&nl>0.?held(P,normalize(wn))*sunK:0.;
#endif
  // neighbouring points share their shadow where they lie on the same surface: half of the grain goes
  if(qual>.5){float dq=length(eye-P),kq=(1.-smoothstep(.02,.06,fwidth(dq)/max(dq,.5)))*(1.-smoothstep(.15,.4,fwidth(nl0)));vec2 od=.5-mod(floor(gl_FragCoord.xy),2.);float h1=sh+od.x*dFdx(sh);h1+=od.y*dFdy(h1);sh=mix(sh,h1,kq);}

  float cl=1.;if(cO.w>0.){vec2 u=(P.xz-sunD.xz/cO.z*P.y)/8000.+cO.xy,e=abs(u-.5);float r=textureLod(cW,u,1.1).r,m=max(e.x,e.y);if(m>.42)r=mix(r,textureLod(cW,vec2(.5),9.).r,smoothstep(.42,.5,m));cl=1.-.75*cO.w*(1.-r);}sh*=cl*min(gS_,mS_);float td_=dayIn(P);sh*=smoothstep(.02,.12,td_);float sv,am;if(qual<.5){sv=skyVis(P,n);am=mix(.36,1.,sv)*cav;}else{vec2 op_=openAt(P,n);{vec2 od=.5-mod(floor(gl_FragCoord.xy),2.),h1=op_+od.x*dFdx(op_);h1+=od.y*dFdy(h1);op_=mix(op_,clamp(h1,0.,1.),1.-smoothstep(.02,.06,fwidth(length(eye-P))/max(length(eye-P),.5)));}
    // deep in large halls and bunkers it gets darker than near an opening, but not where lamps burn. A little more light in the middle of the picture and on what you hold
    sv=op_.x;float lo=max(mix(.15,.36,smoothstep(0.,.30,op_.y)),.17+.06*(1.-smoothstep(.12,.55,length(gl_FragCoord.xy*vc-.5))));if(dot(eye-P,eye-P)<2.)lo=max(lo,.30);if(sv<.6){float q=0.;for(int i=0;i<nL;i++){float r=length(LP[i].xyz-P)/LP[i].w;if(r<1.)q+=(1.-r)*2.2;}lo=mix(lo,.36,min(q,1.));}am=mix(lo,1.,sv)*cav;}am*=bk_;vec3 iq_=inIc*(.82+.26*n.y)*(1.+inIl.y*smoothstep(26.,50.,length(eye-P)));if(td_<.999)am=mix(cav*bk_,am,td_);
  vec3 F0=mix(vec3(.04),a,me),dif=a*(1.-me);float fw_=max(dot(-V,sunD),0.);vec3 hem=shE(n);hem=mix(hem,hem*vec3(1.06,.98,.88),1.-sv);if(td_<.999)hem=mix(iq_,hem,td_);
  vec3 sf=dif*hem*am,c=sf+dif*sunC*nl*sh,th_=dif*tt_*sunC*trans*sh*(max(-nl0,0.)*.55+mix(.25*fw_*fw_*fw_,.50*fw_*fw_*fw_*fw_,nat_))*mix(vec3(1),vec3(1.14,1.03,.66),nat_*fw_*fw_);c+=th_-dif*sunC*nl*sh*trans*.10;in_+=th_;
  // soft edge of shade: light spreads inside and comes out beyond the edge. It is taken from the lit side, so nothing gets brighter as a whole
  if(sA_>0.){vec3 w=sW_,m0=vec3(dot(nR_,sunD),dot(mix(nR_,n,.5),sunD),nl0),q=max((m0+w)/(1.+w),0.);q*=q*.5+.5;q/=1.+w*.35;vec3 x=dif*sunC*sh*(q-nl)*sA_;c+=x;in_+=max(x,0.);
    if(cT_>0.){vec3 y=dif*tt_*skyC*.34*(1.-sv)*cT_;c+=y;sf+=y;if(nl0<.25&&sunK>0.){vec3 b=dif*sC_*sunC*sunK*cl*min(gS_,mS_)*sA_*thru(P)*max(.3-nl0,0.)*.75;c+=b;in_+=b;}}
    else if(sT_>0.&&nl0<.25&&sunK>0.){float d=inside(P);if(d<.2){vec3 b=dif*sC_*sunC*sunK*cl*min(gS_,mS_)*sA_*exp(-d/sT_)*max(.3-nl0,0.)*.8*mix(.4,1.,sv);c+=b;in_+=b;}}}
  float al=max(ro*ro,.012);vec3 H=normalize(sunD+V);float nh=max(dot(n,H),0.),vh=max(dot(V,H),0.),dn=nh*nh*(al*al-1.)+1.,D=al*al/(3.1416*dn*dn),k=al*.5+.0001,G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
#ifdef FOL
  float mt_=mtF_;// leaves and needles are matt: little shine, or they look grey from the side. Close to the eye they glint a little
#else
  float mt_=1.;
#endif
  c+=min(D*G,18.)*F*sunC*nl*sh*mt_;
  vec3 R=reflect(-V,n),env;
  // what the surface mirrors: smooth ones the sky with its clouds, rough ones only its soft colours. Under a roof the blue of the sky is gone
  if(cuK>.5){env=textureLod(sK,R,ro*5.).rgb;env=mix(dot(env,vec3(.21,.72,.07))*vec3(1.04,1.,.92)*.8,env,sv);}
  else env=mix(skyAt(R)*step(-.02,R.y)+gndC*step(R.y,-.02),mix(gndC,skyC,R.y*.5+.5),ro*ro);if(td_<.999)env=mix(iq_*.8,env,td_);vec4 rr=ro*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a4=min(rr.x*rr.x,exp2(-9.28*nv))*rr.x+rr.y;vec2 AB=vec2(-1.04,1.04)*a4+rr.zw;env*=(F0*AB.x+AB.y)*am*mix(.55,1.,sv)*mt_;
#if defined(WATER)||defined(ROAD)
  rk_=F0*AB.x+AB.y;env*=1.-rf_.a;// what the mirrored view or a ray has found takes the place of the sky
#endif
  c+=env;sf+=env;
  for(int i=0;i<nL;i++){vec3 d=LP[i].xyz-P;float q=dot(d,d);if(q>LP[i].w*LP[i].w)continue;float r=sqrt(q);d/=r;float at=lampAt(i,r,dot(-d,LD[i].xyz)),l=max(dot(n,d),0.),fl=.12;if(at<.0005)continue;
    if(qual>.5){float f=i<4?LF[i]:0.,o=1.;if(f>0.)o=lampSh(i,cT_>0.?P+d*.16:P,cT_>0.?vec3(0):n);
      // a lamp in a room without a shadow of its own does not shine through the wall onto what lies outside
      if(f<1.&&LD[i].w<-1.35&&cT_<=0.)o=mix(1.-.88*open1(P,vec3(0,1,0)),o,f);at*=mix(1.,o,.94);}
    vec3 h=normalize(d+V);if(sA_>0.){vec3 w=sW_,q=max((vec3(dot(nR_,d),dot(mix(nR_,n,.5),d),dot(n,d))+w)/(1.+w),0.);q*=q*.5+.5;vec3 x=LC[i]*at*dif*.88*(q/(1.+w*.35)-l)*sA_;c+=x;in_+=max(x,0.);}
    if(trans>0.||cT_>0.){vec3 x=LC[i]*at*dif*tt_*(trans*.6+cT_)*max(-dot(n,d),0.);c+=x;in_+=x;}c+=LC[i]*at*dif*(fl+.88*l);
    // the shine of a lamp follows the same rule as that of the sun; a lamp is 15 cm wide, so smooth metal shows a round spot
    if(qual<.5)c+=LC[i]*at*F0*l*pow(max(dot(n,h),0.),mix(120.,6.,ro))*(1.6-ro);
    else if(l>0.){float a2=min(1.,al+.075/max(r,.3)),nh=max(dot(n,h),0.),dn=nh*nh*(a2*a2-1.)+1.,D=al*al/(3.1416*dn*dn),k=al*.5+.0001,G=.25/((l*(1.-k)+k)*(nv*(1.-k)+k));c+=LC[i]*at*min(D*G,18.)*(F0+(1.-F0)*pow(1.-max(dot(V,h),0.),5.))*l*mt_;}}
  if(boom.w>0.){vec3 d=boom.xyz-P;float r=length(d),at=boom.w*max(0.,1.-r/(boom.w>1.6?46.:18.));d/=r;float l=dot(n,d);c+=dif*boomC*at*(.3+.7*max(l,0.));if(sA_>0.){vec3 x=dif*boomC*at*.7*(max((l+sW_)/(1.+sW_),0.)-max(l,0.))*sA_*.6;c+=x;in_+=x;}
    if(qual>.5&&l>0.&&at>0.){vec3 h=normalize(d+V);float a2=min(1.,al+1.1/max(r,1.)),nh=max(dot(n,h),0.),dn=nh*nh*(a2*a2-1.)+1.,D=al*a2/(3.1416*dn*dn),k=al*.5+.0001,G=.25/((l*(1.-k)+k)*(nv*(1.-k)+k));c+=boomC*at*min(D*G,8.)*(F0+(1.-F0)*pow(1.-max(dot(V,h),0.),5.))*l*mt_;}}
  if(vw>1.5)return in_*2.;
  aS_=dot(sf,vec3(.21,.72,.07))/max(dot(c,vec3(.21,.72,.07)),1e-5)*mix(.30,1.,smoothstep(.40,1.,bk_));return c;}
`;
// WIND: one field of gusts, about 35 m wide, that travels with the wind. Grass leans with it at once, trees a moment later (.3 to .8 s, each its own).
// Trees and their shadows must use the very same bend(), or they part. y: height above the root, b: where the tree stands
const GUST=`uniform vec4 pu;/* pressure wave or rotor: place, how far out (minus: all inside), how strong */
vec2 pushed(vec2 b){if(pu.w<=0.)return vec2(0);vec2 v=b-pu.xy;float l=max(length(v),.3),a=pu.z>0.?exp(-(l-pu.z)*(l-pu.z)*.05):1.-smoothstep(-pu.z*.5,-pu.z,l);return v/l*a*pu.w;}
uniform vec4 wdp;// map/natural-wind.js: x how far the gusts have gone, z strength added up over time, w a calm clock
float wh_(vec2 k){vec3 q=fract(vec3(k.x,k.y,k.x)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// soft hills without any edge, so nothing that follows them ever jerks. m: after how many it repeats along the wind
float wn_(vec2 p,float m){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);float a=mod(i.x,m),b=mod(a+1.,m),c=i.y+500.;return mix(mix(wh_(vec2(a,c)),wh_(vec2(b,c)),f.x),mix(wh_(vec2(a,c+1.)),wh_(vec2(b,c+1.)),f.x),f.y);}
// how strong a gust is at p, lag: seconds ago. Fronts about 40 m deep and wider than that, bent, with smaller ones in them
float gust(vec2 p,float lag){float a=dot(p,wnd.xy)-wdp.x+lag*(2.5+7.*wnd.z),c=dot(p,vec2(-wnd.y,wnd.x))+9.*sin(a*.0210374);return smoothstep(.27,.74,wn_(vec2(a/42.,c/64.),64.)*.68+wn_(vec2(a/14.,c/19.+37.),192.)*.32);}`;
// HOW A TREE LEANS at height y; b: where it stands. A gust runs over the land and presses it down; when the gust lets go it swings back past the middle. Each tree has its own beat, along the wind and
// across it, so its top draws loops and no two trees move alike. gg: how strong the gust is here now. The trees far away use it too (map/far-trees.js)
const SWAY=`vec3 sway(float y,vec2 b,out float gg){gg=0.;if(wnd.z<=0.)return vec3(0);float r=fract(b.x*.137+b.y*.213),r2=fract(b.x*.371-b.y*.119),W=pow(wnd.z,.78),T=wdp.w,u=.9*sin(T*.19+r*40.)+.6*sin(T*.071+r2*50.);gg=gust(b,.3+.5*r);float bk=gust(b,1.7+.5*r),w0=1.10+.90*r,h=max(y,0.),q=h*h*.0046/(1.+h*.06)+h*.006,
 m=.16+.95*gg+.45*(gg-bk),s1=sin(T*w0+r*6.2832+u)+.34*sin(T*w0*2.37+r2*6.2832+u*1.7),s2=sin(T*w0*.91+r2*6.2832-u*1.2)+.30*sin(T*w0*2.9+r*9.+u),e=abs(gg-bk),a=W*(m+(.10+.25*gg+.22*e)*s1)*q,c=W*(.06+.19*gg+.18*e)*s2*q;return vec3(wnd.x*a-wnd.y*c,-(a*a+c*c)*.5/max(h,1.),wnd.y*a+wnd.x*c);}`;
const BEND=`uniform sampler2D nA;
${GUST}
${SWAY}
float gG_=0.;vec3 bend(vec3 w,float y,vec2 b){float g;vec3 o=sway(y,b,g);gG_=g;
 // THE BRANCHES. The farther out, the more they move: up and down, a little to the sides and with the wind. Each side and each height of the crown has its own beat, and bark, leaves and shadow share it
 vec2 v=w.xz-b;float rd=length(v);if(rd>.05&&wnd.z>0.){float r=fract(b.x*.137+b.y*.213),W=min(pow(wnd.z,.78),1.7),an=atan(v.y,v.x),P=y*1.15+r*6.2832,A=W*(.032+.080*g)*min(rd,5.5)*smoothstep(.5,3.,y),T=wdp.w,k_=.8*sin(T*.31+an+r*9.)+.5*sin(T*.83-an*2.+y*.4),b1=sin(T*(2.05+.8*r)+an*2.+P+k_)+.45*sin(T*(4.4+.9*r)+an*3.-P*1.7-k_),b2=sin(T*(2.75+.5*r)+an*2.-P*.8+1.3+k_*1.3);
  o+=vec3(-v.y/rd*b2*.55+wnd.x*(.45+.40*b1),b1*.62,v.x/rd*b2*.55+wnd.y*(.45+.40*b1))*A;}
 vec2 z_=pushed(b)*min(max(y,0.)*.55,.9);return w+o+vec3(z_.x,-dot(z_,z_)*.35,z_.y);}`;
const VSM=`#version 300 es
precision highp float;precision highp int;
#ifdef FAR
layout(location=0)in vec3 p;layout(location=1)in vec4 fa;layout(location=2)in float fe;out vec4 at;out float ek;
#define n vec3(fa.x,sqrt(max(0.,1.-dot(fa.xy,fa.xy))),fa.y)
#define t vec2(1.-tl,0)
layout(location=3)in vec4 c;uniform float tl;
#define iM mat4(1)
#define iT vec4(0)
#else
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;layout(location=3)in vec4 c;layout(location=4)in mat4 iM;layout(location=8)in vec4 iT;
#endif
#ifdef STD
layout(location=9)in vec4 xA;layout(location=10)in vec2 xB;flat out vec4 xm;flat out vec2 xo;
#endif
uniform mat4 VP;uniform float time,pxw;uniform vec3 wnd;out vec3 wp,wn,op,on;
// the wind bends a tree more the higher you look; trunk and leaves follow the same curve

#if !defined(GROUND)&&!defined(LINK)
${BEND}
#endif
out vec2 uv;out vec4 co,ti;flat out mat3 nm;
#ifdef FOL
invariant gl_Position;
#endif
#if defined(GROUND)&&!defined(FAR)
uniform highp sampler2D hT;out float hO_;
float hgt(vec2 q){return texelFetch(hT,ivec2(clamp((q+${HALF}.)/${CELL}.+.5,0.,${GN}.)),0).r;}
#endif
void main(){vec4 w=iM*vec4(p,1);nm=mat3(iM);
  wn=nm*n;
#ifdef FOL
  {float sc=length(iM[1].xyz),k=(wnd.z>0.?.25:0.)+wnd.z,t_=wdp.w,f=(sin(t_*2.2+wdp.z*1.6+w.x*1.9+w.y*2.3)*.6+sin(t_*4.1+wdp.z*2.+w.z*2.7+w.x)*.4)*.026*k*smoothstep(.0,.6,p.y);w.xyz=bend(w.xyz,p.y*sc,iM[3].xz);f*=.45+1.5*gG_;if(abs(c.a-.1608)<.001||abs(c.a-.1686)<.001)f=0.;float fk=f==0.?0.:min(wnd.z*1.3+.10*step(.001,wnd.z),1.8)*(.35+1.3*gG_)*smoothstep(.1,.9,p.y),f1=sin(t_*7.3+w.x*5.1+w.y*3.7)*.6+sin(t_*11.9+w.z*6.3+w.x*2.9)*.4,f2=sin(t_*8.7+w.z*4.7+w.y*4.3);w.xyz+=vec3(f,f*.6,-f*.8)+vec3(f1,f2*.7,-f1*.6+f2*.4)*.017*fk;wn+=vec3(f1,0.,f2)*.16*min(fk,1.5)*length(wn);}
#elif !defined(GROUND)&&!defined(LINK)
  if(c.a>.0345&&c.a<.0361){w.xyz=bend(w.xyz,p.y*length(iM[1].xyz),iM[3].xz);w.xyz+=normalize(wn)*min(.07,(VP*w).w*pxw*.42);}// no twig is drawn thinner than a pixel, so it does not fall apart into dots
#endif
#ifdef STD
  xm=xA;xo=xB;
#endif
  wp=w.xyz;op=p;on=n;uv=t;co=c;ti=iT;gl_Position=VP*w;
#if defined(GROUND)&&!defined(FAR)
  // how much deeper the ground lies here than around it, 7 and 18 metres away. It ends softly before the edge of the square
  {vec2 q=w.xz;float e=max(abs(q.x),abs(q.y));hO_=0.;if(e<${HALF-20}.){float h=hgt(q)*4.;hO_=clamp((hgt(q+vec2(7,0))+hgt(q-vec2(7,0))+hgt(q+vec2(0,7))+hgt(q-vec2(0,7))-h)*.25/.55+(hgt(q+vec2(18,0))+hgt(q-vec2(18,0))+hgt(q+vec2(0,18))+hgt(q-vec2(0,18))-h)*.25/2.2,-1.,1.)*smoothstep(${HALF-20}.,${HALF-90}.,e);}}
#endif
#ifdef FAR
  at=fa;ek=fe;
#endif
}`;
// the shape of the far land alone, laid into the depth first, so that no mountain shows through another
const VSD0=`#version 300 es
layout(location=0)in vec3 p;uniform mat4 VP;out vec2 w;void main(){w=p.xz;gl_Position=VP*vec4(p,1);}`;
const FSD0=`#version 300 es
precision highp float;precision highp int;in vec2 w;out vec4 o;uniform sampler2D kT;uniform float tl;
void main(){o=vec4(0);if(tl>.5)return;float e=max(abs(w.x),abs(w.y));if(e<${RN*RS/2-8}.||e<${LIM}.&&texelFetch(kT,ivec2(floor(w/${TS}.))+${TKH},0).r>.5)discard;}`;
// the copy of the picture and its depth: a ray is followed until it goes behind something. d: metres to that place
const SSR=`
uniform sampler2D sC;uniform highp sampler2D sD;uniform mat4 VP;uniform vec3 sN;// sN: nearest and farthest distance, 1 = there is a copy
float lz(float d){float z=(d-.06)/.94*2.-1.;return 2.*sN.x*sN.y/(sN.y+sN.x-z*(sN.y-sN.x));}
vec4 ssr(vec3 P,vec3 R,float L,float lod){vec4 q=vec4(0);if(sN.z>.5){int N=qual>1.5?24:14,M=qual>1.5?5:4;float j=texelFetch(nB,ivec2(gl_FragCoord.xy)&511,0).a,a=0.;
  for(int i=0;i<N;i++){float f=(float(i)+.25+.75*j)/float(N),t=L*f*f+.05;vec4 c=VP*vec4(P+R*t,1);if(c.w<=sN.x*2.)break;vec2 u=c.xy/c.w*.5+.5;if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)break;
    if(c.w>lz(textureLod(sD,u,0.).r)){float lo=a,h=t;for(int k=0;k<M;k++){float m=(lo+h)*.5;c=VP*vec4(P+R*m,1);if(c.w>lz(textureLod(sD,c.xy/c.w*.5+.5,0.).r))h=m;else lo=m;}
      c=VP*vec4(P+R*h,1);u=c.xy/c.w*.5+.5;float z=lz(textureLod(sD,u,0.).r);if(c.w-z<.7+.030*c.w){vec2 e=min(u,1.-u);float k=smoothstep(0.,.07,min(e.x,e.y))*(1.-smoothstep(.75,1.,h/L));q=vec4(min(textureLod(sC,u,lod).rgb,vec3(14))*k,k);break;}}
    a=t;}}return q;}
`;
const FSM=`#version 300 es
${COMMON}
in vec3 wp,wn,op,on;in vec2 uv;in vec4 co,ti;flat in mat3 nm;in float mS_;out vec4 o;uniform float snowy,snA;uniform vec2 mdA;uniform int cam;uniform vec4 du[4];
float wp_y(){return wp.y;}
${LIT}
#ifdef GROUND
uniform sampler2D pT,kT,uT,fT;uniform float lM;uniform vec3 lP;uniform vec4 thm;uniform vec4 bN[4];// ground burnt by a nuclear blast: middle, radius, how much
uniform vec3 lF[4],g3[3],tC,uC;uniform vec4 fW;uniform float bF,playEdge;// the three colours of the season; conifers and leaf trees seen from afar; fW: distance where drawn trees end, share of leaf trees, metres between trees, snow on them
const float GS[5]=float[5](3.2,2.6,1.7,2.4,3.4);const int GL[5]=int[5](14,15,16,2,17);
#ifdef FAR
const float hO_=0.;
#else
in float hO_;
#endif
// where the meadow is dry and golden, 0 to 1. The same sum for the blades (map/grass.js) and for the ground, so they always agree. w: how much of the land is
float goldAt(vec2 p,float w,float fine){float a=textureLod(nA,p/230.+.21,(1.-fine)*2.).r*.46+textureLod(nA,p/67.+.63,(1.-fine)*3.5).r*.32+mix(.5,textureLod(nA,p/14.3+.11,0.).r,fine)*.22;return smoothstep(.40,.60,a+(w-.5)*.42);}
bool FL=false;// far away the pictures give only their mean colour
float surfaceMid=0.,surfaceFade=0.; // merged distance-based surface detail
float FP=0.;float vf(vec2 p,float s){return nz2(p,1.25/s);}// soft spots; those finer than a pixel melt into their mean
#ifdef FAR
in vec4 at;in float ek;uniform vec3 rA,rB,oC;uniform vec4 lA,lC,lG;uniform float lS,eS;uniform sampler2D mT;
// farmland: pieces of country, each with its strips lying another way. px: metres in a pixel
vec3 farm(vec2 p,float px){vec2 q=p/760.+(vec2(vn(p/240.),vn(p/240.+31.))-.5)*.16,c=floor(q),b=c;float d=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 k=c+vec2(i,j),e=k+.15+.7*vec2(h2(k+3.7),h2(k+51.3))-q;float l=dot(e,e);if(l<d){d=l;b=k;}}
  float a=h2(b+9.1)*3.1416,s=sin(a),o=cos(a);vec2 r=vec2(p.x*o+p.y*s,p.y*o-p.x*s),z=vec2(mix(38.,125.,h2(b+1.9)),mix(210.,520.,h2(b+7.3)));float w=floor(r.y/z.y);r.x+=h2(vec2(w,b.x))*90.;vec2 u=r/z,f=floor(u),g=fract(u)*z;f+=b*17.;float h=h2(f+2.3),m=h2(f+61.7);
  vec3 C=h<.34?lF[0]:h<.62?lF[1]:h<.84?lF[2]:lF[3];C*=.80+.36*m;float e=min(min(g.x,z.x-g.x),min(g.y,z.y-g.y));C=mix(C,mix(lF[2]*.62,lF[1]*1.1,h2(b+4.4)),(1.-smoothstep(1.2,2.6+px,e))*clamp(5./(px*2.+5.),0.,1.)*.75);return C*(1.-.10*(1.-smoothstep(.4,1.6,px))*step(.55,m)*step(.5,fract(r.x/3.2)));}
vec4 rk(float s,vec3 n,vec3 gx,vec3 gy,float up,vec3 k){vec3 q=(wp+k)/s;vec4 A;float a=textureGrad(tA,vec3(q.xz,7),gx.xz/s,gy.xz/s).a;vec2 b=textureGrad(tB,vec3(q.xz,7),gx.xz/s,gy.xz/s).xy*2.-1.;A=vec4(b.x,0.,b.y,a);if(up<.98){bool X=abs(n.x)>abs(n.z);vec2 t=X?q.zy:q.xy,g1=X?gx.zy/s:gx.xy/s,g2=X?gy.zy/s:gy.xy/s;float c=textureGrad(tA,vec3(t+.37,7),g1,g2).a;vec2 d=textureGrad(tB,vec3(t+.37,7),g1,g2).xy*2.-1.;A=mix(vec4(X?0.:d.x,d.y,X?d.x:0.,c),A,up);}return A;}
#endif
// soft spots that never repeat: three layers, each turned and shifted, the finest left out where a pixel covers more than one
float sf(vec2 p,float s,float px){vec2 q=p/s;float v=vn(q)*.5;q=mat2(.8,.6,-.6,.8)*q*2.13+7.3;v+=vn(q)*.31;q=mat2(.8,.6,-.6,.8)*q*2.07+3.1;return v+mix(vn(q),.5,smoothstep(.25,.8,px*4.4/s))*.19;}
// a forest seen from afar: trees at uneven places, standing upright on the slope. dir: the way one looks, K: how fast the
// ground rises to meet the eye, so how far up the slope behind it a tree reaches in the picture. The nearest tree wins.
// x: how much of the spot trees cover, y: light or dark, z: which tree
vec3 wood(vec2 P,vec2 dir,float K,float dens,float px,float ce,float mk){vec2 ac=vec2(-dir.y,dir.x);float L=min(5.2*ce,20./K),near=-9.,sd=sign(dot(ac,sunD.xz)+1e-4);vec3 r=vec3(0.,.5,0.);
  for(int i=0;i<6;i++)for(int j=-1;j<2;j++){vec2 c=floor((P-dir*(float(i)-.1)*L*.2+ac*float(j)*ce*.88)/ce);float h=h2(c);if(h>dens)continue;vec2 v=P-(c+.15+.7*vec2(h2(c+17.3),h2(c+41.7)))*ce;float z=h2(c+5.9),q=h2(c+77.1),H;bool lf=mk+(q-.5)*.42<fW.y;H=lf?8.5+4.*z:14.+8.*z;float du=dot(v,dir),y=du*K/H;if(du<near||y<-.04||y>1.)continue;
    float w=dot(v,ac),hw=lf?(2.7+1.1*z)*sqrt(max(0.,1.-pow((y-.60)/.42,2.))):(1.9+.8*z)*(1.04-y)*(.74+.34*fract(-y*(4.+2.*z)+z)),k=smoothstep(px*.6,-px*.6,abs(w)-hw);if(k>.03){near=du;r=vec3(max(r.x*(1.-k),k),clamp(.40+.34*sd*w/max(hw,.1)+.30*y,0.,1.),q);}}return r;}
float sm_=0.,CVk=0.,CVs=0.,CVw=1e-4;// cracks and gaps between stones: how much they are shown here, and what has been found
#ifndef FAR
// where a point lies in the net of patches (see smp): c = the strongest patch, back: how much stronger it is than the next one
float net(vec2 u,out vec2 c){vec2 v=mat2(1.,0.,-.57735,1.1547)*u*1.4,i=floor(v),f=v-i;vec3 k;vec2 a;if(f.x+f.y<1.){a=i;k=vec3(1.-f.x-f.y,f.y,f.x);}else{a=i+1.;k=vec3(f.x+f.y-1.,1.-f.x,1.-f.y);}float m=max(k.x,max(k.y,k.z));c=k.x>=m?a:k.y>=m?i+vec2(0,1):i+vec2(1,0);return m-max(min(k.x,k.y),min(max(k.x,k.y),k.z));}
mat2 turn(int l,vec2 c,out vec2 o){vec3 h=h3(c+float(l)*13.);float q=(h.z-.5)*(l==18?.9:6.2832),y=cos(q),z=sin(q);o=h.xy;return mat2(y,z,-z,y);}
// real depth of loose ground: worked out once, in the strongest patch. It ends softly where the next patch takes over
vec2 dug(int l,float s,vec2 p,vec2 gx,vec2 gy,vec3 v,vec3 L,float dep,out float sh){vec2 c,o,u=p/s;float k=smoothstep(.0,.22,net(u,c));mat2 m=turn(l,c,o);vec2 r=dig(float(l),m*u+o,m*gx/s,m*gy/s,vec3(m*v.xy,v.z),vec3(m*L.xy,L.z),dep/s*k,sh);sh=mix(1.,sh,k);return (r*m)*s;}
#endif
// one patch of a surface, moved and turned by chance (c: which patch). The bumps are turned back, so the sun lights them from the right side
void tap(int l,vec2 u,vec2 gx,vec2 gy,vec2 c,out vec4 a,out vec3 b){vec3 h=h3(c+float(l)*13.);float q=(h.z-.5)*(l==18?.9:6.2832),y=cos(q),z=sin(q);mat2 m=mat2(y,z,-z,y);vec3 t=vec3(m*u+h.xy,l);gx=m*gx;gy=m*gy;a=textureGrad(tA,t,gx,gy);b=textureGrad(tB,t,gx,gy).xyz;b.xy=(b.xy-.5)*m+.5;}
// grass, dirt, gravel, sand and snow never repeat: the ground is cut into triangles, every corner has its own patch, and at the
// borders the higher parts (stones, tufts) win. High: 3 patches, Medium: the 2 strongest, Low and hard surfaces: the plain picture
void smp(int l,float s,vec2 p,vec2 gx,vec2 gy,inout vec3 A,inout vec3 B,inout float W,float w){vec4 a;vec3 b;gx/=s;gy/=s;
  if(FL){a=textureLod(tA,vec3(.5,.5,l),20.);b=textureLod(tB,vec3(.5,.5,l),20.).xyz;}
  else if(surfaceFade>=1.){a=textureGrad(tA,vec3(p/s,l),gx*2.,gy*2.);b=vec3(.5,.5,.88);}
  else if(surfaceMid>=1.||qual<.5||l==2||l==17||min(dot(gx,gx),dot(gy,gy))>.02){a=textureGrad(tA,vec3(p/s,l),gx,gy);b=textureGrad(tB,vec3(p/s,l),gx,gy).xyz;}
  else{vec2 u=p/s,v=mat2(1.,0.,-.57735,1.1547)*u*1.4,i=floor(v),f=v-i,c1,c2=i+vec2(0,1),c3=i+vec2(1,0);vec3 k;if(f.x+f.y<1.){c1=i;k=vec3(1.-f.x-f.y,f.y,f.x);}else{c1=i+1.;k=vec3(f.x+f.y-1.,1.-f.x,1.-f.y);}
    k=qual>1.5?max(k-.11,0.):max(k-min(k.x,min(k.y,k.z)),0.)+1e-4*vec3(1,1,0);k*=k;k/=k.x+k.y+k.z;a=vec4(0);b=vec3(0);float t=0.;vec4 q;vec3 r;
    if(k.x>.02){tap(l,u,gx,gy,c1,q,r);float e=k.x*exp2(5.*q.a);a+=q*e;b+=r*e;t+=e;}if(k.y>.02){tap(l,u,gx,gy,c2,q,r);float e=k.y*exp2(5.*q.a);a+=q*e;b+=r*e;t+=e;}if(k.z>.02){tap(l,u,gx,gy,c3,q,r);float e=k.z*exp2(5.*q.a);a+=q*e;b+=r*e;t+=e;}a/=t;b/=t;if(surfaceMid>0.){a=mix(a,textureGrad(tA,vec3(p/s,l),gx,gy),surfaceMid);b=mix(b,textureGrad(tB,vec3(p/s,l),gx,gy).xyz,surfaceMid);}}
  b=mix(b,vec3(.5,.5,.88),surfaceFade);
#ifndef FAR
  if(CVk>0.&&!FL){vec2 u=p/s,c,o;float q;if(l==2||l==17)q=low_(float(l),u,gx,gy,a.a);else{net(u,c);mat2 m=turn(l,c,o);q=low_(float(l),m*u+o,m*gx,m*gy,a.a);}CVs+=CVk*w*q*(l==16?.7:l==15?.4:.5);CVw+=CVk*w;}
#endif
  float k=w*(.35+a.a);A+=a.rgb*k;B+=b*k;W+=k;}
// GRASS WITH PATCHES OF EARTH (textures/ground). gG: 0 colour, alpha = how much grass; 1 slopes, roughness, alpha = light in the gaps
// Three pieces of the picture, each turned and shifted by chance, meet at every place, so that nothing repeats
uniform sampler2DArray gG;
void grass_(float s,vec2 p,vec2 gx,vec2 gy,out vec4 a,out vec4 b){vec2 u=p/s;gx/=s;gy/=s;if(FL){a=textureLod(gG,vec3(.5,.5,0),20.);b=textureLod(gG,vec3(.5,.5,1),20.);a.rgb*=a.rgb*(a.rgb*.305+.682)+.0125;return;}
  if(surfaceFade>=1.){a=textureGrad(gG,vec3(u,0),gx*2.,gy*2.);b=vec4(.5,.5,.88,1.);}
  else if(surfaceMid>=1.||qual<.5||min(dot(gx,gx),dot(gy,gy))>.02){a=textureGrad(gG,vec3(u,0),gx,gy);b=textureGrad(gG,vec3(u,1),gx,gy);}
  else{vec2 v=mat2(1.,0.,-.57735,1.1547)*u*1.6,i=floor(v),f=v-i,c[3];vec3 k;if(f.x+f.y<1.){c[0]=i;k=vec3(1.-f.x-f.y,f.y,f.x);}else{c[0]=i+1.;k=vec3(f.x+f.y-1.,1.-f.x,1.-f.y);}c[1]=i+vec2(0,1);c[2]=i+vec2(1,0);
    k=qual>1.5?max(k-.14,0.):max(k-min(k.x,min(k.y,k.z)),0.)+1e-4*vec3(1,1,0);k*=k;k/=k.x+k.y+k.z;a=vec4(0);b=vec4(0);float t=0.;
    for(int j=0;j<3;j++){if(k[j]<=.02)continue;vec3 h=h3(c[j]+57.);float q=h.z*6.2832,y=cos(q),z=sin(q);mat2 m=mat2(y,z,-z,y);vec2 w=m*u+h.xy;vec4 d=textureGrad(gG,vec3(w,0),m*gx,m*gy),r=textureGrad(gG,vec3(w,1),m*gx,m*gy);r.xy=(r.xy-.5)*m+.5;float e=k[j]*exp2(3.*d.a+4.*d.g);a+=d*e;b+=r*e;t+=e;}a/=t;b/=t;if(surfaceMid>0.){a=mix(a,textureGrad(gG,vec3(u,0),gx,gy),surfaceMid);b=mix(b,textureGrad(gG,vec3(u,1),gx,gy),surfaceMid);}}
  b=mix(b,vec4(.5,.5,.88,1.),surfaceFade);
  a.rgb*=a.rgb*(a.rgb*.305+.682)+.0125;}
// the same picture turned sideways (x and y changed over): its bumps are turned back, so the sun lights them from the right side
void smq(int l,float s,vec2 p,vec2 gx,vec2 gy,inout vec3 A,inout vec3 B,inout float W,float w){w*=1.-surfaceFade;if(w<.001)return;vec3 t=vec3(0);smp(l,s,p,gx,gy,A,t,W,w);B+=t.yxz;}
#ifndef FAR
// fields around the base, by the rule of map/fields.js. x: how much, y: metres across the rows, z: which crop, w: a chance; di: across the rows
uniform sampler2D crM;uniform float crK;
float ir(ivec2 p,int s){uint h=uint(p.x)*374761393u+uint(p.y)*668265263u+uint(s)*2246822519u;h=(h^(h>>13u))*1274126177u;return float((h^(h>>16u))&65535u)/65535.;}
float fgood(vec2 p){return textureLod(crM,p/3200.+.5,0.).r;}
ivec2 land_(vec2 p){ivec2 c=ivec2(floor(p/430.)),b=c;float d=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ivec2 k=c+ivec2(i,j);vec2 e=vec2(k)+.15+.7*vec2(ir(k,1),ir(k,2))-p/430.;float l=dot(e,e);if(l<d){d=l;b=k;}}return b;}
vec4 parcel(vec2 P,float px,out vec2 di){di=vec2(1,0);vec2 cl=vec2(0);if(max(abs(P.x),abs(P.y))<1590.)cl=textureLod(crM,P/3200.+.5,0.).rg;if(cl.y<.2)return vec4(0);vec2 p=P+vec2(sin(P.y/170.),sin(P.x/190.))*14.;ivec2 b=land_(p);
  float a=ir(b,3)*3.14159,s=sin(a),o=cos(a);vec2 z=vec2(mix(24.,62.,ir(b,4)),mix(110.,240.,ir(b,5)));float ry=p.y*o-p.x*s,f1=floor(ry/z.y),sh=ir(ivec2(int(f1),b.x),6)*60.,rx=p.x*o+p.y*s+sh,f0=floor(rx/z.x);ivec2 id=ivec2(int(f0)+b.x*97+b.y*389,int(f1)+b.y*97);if(ir(id,7)<=.07)return vec4(0);
  float mx=(f0+.5)*z.x-sh;vec3 y=(vec3(.5,.2,.8)+f1)*z.y;if(land_(vec2(mx*o-y.x*s,mx*s+y.x*o))!=b)return vec4(0);if(fgood(vec2(mx*o-y.x*s,mx*s+y.x*o))<=.502||fgood(vec2(mx*o-y.y*s,mx*s+y.y*o))<=.431||fgood(vec2(mx*o-y.z*s,mx*s+y.z*o))<=.431)return vec4(0);
  di=vec2(o,s);vec2 g=vec2(rx-f0*z.x,ry-f1*z.y);float e=min(min(g.x,z.x-g.x),min(g.y,z.y-g.y))+(vn(P*.31)-.5)*1.5+(vn(P*1.7)-.5)*.5;return vec4(smoothstep(.5-px,1.5+px,e)*mix(1.,.90,smoothstep(1.,4.,px))*smoothstep(.36,.56,cl.y+(vn(P*.13)-.5)*.22+(vn(P*.9)-.5)*.1),g.x,ir(id,8),ir(id,9));}
uniform vec3 wnd;
${GUST}
#endif
#ifndef FAR
void strat_(float al_,float bw,out vec4 a,out vec2 b){vec4 g1=nz4(vec2(bw,al_*.045+7.),3.1),g2=nz4(vec2(bw+3.,al_*.07),.85),g3_=nz4(vec2(al_,wp.y*.8),5.2),g4=nz4(vec2(al_,wp.y*.055)+9.,1.7);float ly_=.25+.75*smoothstep(.36,.62,nz4(vec2(al_,wp.y*1.4)+31.,17.).r);
  a=vec4(clamp(.5+(g1.r-.5)*1.4*ly_+(g2.r-.5)*.6*ly_+(g3_.r-.5)*.7,0.,1.),(nzSlope(vec2(bw,al_*.045+7.),3.1).x*.75+nzSlope(vec2(bw+3.,al_*.07),.85).x*.22)*ly_,(.36*smoothstep(.30,.66,g2.r)-.22)*ly_,/* cracks run along the layers, thin and long, not in loops */smoothstep(.68,.86,nz4(vec2(al_*.30+5.,bw*1.5),3.6).b)*smoothstep(.35,.6,g1.g+.12));b=vec2(smoothstep(.54,.74,g4.r)*smoothstep(.3,.6,g3_.g+.1),ly_);}
#endif
void main(){if(uv.x>.5){float e=max(abs(wp.x),abs(wp.z));
#ifdef FAR
    if(e<${RN*RS/2-8}.)discard;
#endif
    if(e<${LIM}.&&texelFetch(kT,ivec2(floor(wp.xz/${TS}.))+${TKH},0).r>.5)discard;}
  vec3 n=normalize(wn),V=normalize(eye-wp);float dd=length(eye-wp);FL=dd>2600.;surfaceMid=smoothstep(35.,80.,dd);surfaceFade=smoothstep(100.,180.,dd);
  vec2 pw=wp.xz,gx=dFdx(pw),gy=dFdy(pw);FP=max(length(gx),length(gy));nzP=FP;vec3 qx=dFdx(wp),qy=dFdy(wp);vec2 j=(nz4(pw,1.4).rg-.5)*1.12;
  vec4 P=texture(pT,(pw+j*1.7+${HALF+1}.)/${SZ+2}.);if(max(abs(pw.x),abs(pw.y))>${HALF}.)P=vec4(0);P=smoothstep(.25,.75,max(P,co));P.xy*=1.-vec2(.62,.55)*trf_.w;/* grass grows over earth and gravel too */float nat=clamp(1.-dot(P,vec4(1)),0.,1.);
  float tn=.5+(nz2(pw+97.,34.)-.5)*.62;tn=smoothstep(.18,.82,tn);vec3 tint=tn<.5?mix(g3[2],g3[0],tn*2.):mix(g3[0],g3[1],tn*2.-1.);
#ifdef FAR
  float st=0.;
#else
  // where the grass ends and the rock begins: broken up by chance, never a straight line
  float st=(1.-smoothstep(.68,.84,n.y+(qual>.5&&n.y<.93&&n.y>.60?(nz2(pw,4.3)-.5)*.17+(nz(pw+13.,.9)-.5)*.07:0.)))*nat,gSh=1.;float nr_=qual>1.5?1.-smoothstep(8.,12.,dd):qual>.5?1.-smoothstep(4.,6.,dd):0.;vec3 Nw=n,Vt=vec3((V-n*dot(V,n)).xz,dot(V,n)),Lt=vec3((sunD-n*dot(sunD,n)).xz,dot(sunD,n));bool dug_=false;if(qual>.5)CVk=1.-smoothstep(15.,40.,dd);
#endif
  vec3 A=vec3(0),B=vec3(0);float W=0.;
  float bE=0.;bool gn_=thm.x>13.5&&thm.x<14.5;
  if(nat>.01){// bare earth breaks through the grass: bent, irregular patches with crumbling edges, more of it on slopes and beside
    // painted roads and yards, less in hollows, where the grass is dark and full
    float pd=0.,hl=hO_*nat;if(qual>.5&&thm.y>0.&&max(abs(pw.x),abs(pw.y))<${HALF}.&&dd<400.&&surfaceFade<1.){vec2 z=(pw+${HALF+1}.)/${SZ+2}.;const float D=3.2/${SZ+2}.;pd=dot(texture(pT,z+vec2(D,0))+texture(pT,z-vec2(D,0))+texture(pT,z+vec2(0,D))+texture(pT,z-vec2(0,D)),vec4(.25))*(1.-surfaceFade);}
    float br=.5+(nz2(warp(pw,8.),22.)-.5)*.6+.10*(1.-smoothstep(.90,.978,normalize(wn).y))+.13*smoothstep(0.,.6,pd)-.10*hl-.659;
    vec4 cr_=nz4(pw+9.,1.9);br+=(cr_.r-.5)*.115+(cr_.a-.5)*.09;float ew=.013+min(FP,40.)*.035;bE=smoothstep(-ew,ew,br);float dry=smoothstep(-.10,.01,br)*(1.-bE)*step(.01,thm.y);
    float dp=min(1.,thm.y*1.62)*(.80+.40*cr_.g)*mix(1.,.2,smoothstep(60.,700.,dd))*bE;dp=min(dp,.96);int g=int(thm.x+.5);vec3 a1=vec3(0),b1=vec3(0);float w1=0.;
    if(gn_){// green seasons: the grass has its own patches of earth. More of it only on slopes and beside roads and yards
      float ex=clamp((1.-smoothstep(.90,.975,normalize(wn).y))+pd*1.7,0.,1.);dp*=ex;vec4 a2,b2,a3;grass_(6.4,pw,gx,gy,a2,b2);a3=FL?a2:textureGrad(gG,vec3((pw.yx+(vec2(nz2(pw+7.,61.),nz2(pw+41.,83.))-.5)*34.)/47.,0),gx.yx/47.,gy.yx/47.);if(!FL)a3.rgb*=a3.rgb*(a3.rgb*.305+.682)+.0125;
      // from far away the same picture seven times as large gives the patches, so that a meadow never becomes one flat colour
      float k=mix(.35,.85,smoothstep(20.,110.,dd));vec3 G=a2.rgb*mix(vec3(1),clamp(a3.rgb/vec3(.122,.127,.039),.45,1.9),k*(FL?0.:1.));float m=clamp(a2.a+(a3.a-.38)*k*.8,0.,1.);
      vec3 se=sqrt(tint/vec3(.117,.168,.061));G*=mix(vec3(1),se,.25+.75*m)*mix(vec3(1.05,.95,.92),vec3(.89,1.09,.95),m);a1+=G*(1.-dp);b1+=b2.xyz*(1.-dp);w1+=1.-dp;bE=max(bE*ex,(1.-m)*.9);
#ifndef FAR
      CVs+=CVk*(1.-dp)*clamp(1.-b2.a*1.15,0.,1.)*1.1;CVw+=CVk*(1.-dp);
#endif
    }else if(dp<.99){vec3 a2=vec3(0),b2=vec3(0);float w2=0.;smp(g,3.1,pw,gx,gy,a2,b2,w2,1.);if(qual>.5||dd>30.)smq(g,11.7,pw.yx+3.,gx.yx,gy.yx,a2,b2,w2,.55+.6*smoothstep(12.,60.,dd));a1+=a2/w2*tint*2.*(1.-dp);b1+=b2/w2*(1.-dp);w1+=1.-dp;}
    if(dp>.01){vec3 a2=vec3(0),b2=vec3(0);float w2=0.;vec2 pd_=pw;
#ifndef FAR
      if(nr_>0.&&dp*nat>.5){dug_=true;pd_+=dug(15,2.6,pw,gx,gy,Vt,Lt,.02*nr_*smoothstep(.5,.75,dp*nat),gSh);}CVk*=dp;
#endif
      smp(15,2.6,pd_,gx,gy,a2,b2,w2,1.);a1+=a2/w2*thm.w*vec3(.262,.208,.138)*dp;b1+=b2/w2*dp;w1+=dp;}
    // no two places have the same colour: 2 m, 18 m and 140 m, the largest a little warmer or cooler
    float v1=clamp((cr_.r-.5)*2.4,-1.,1.),v2=clamp((nz(pw+238.,18.)-.5)*2.4,-1.,1.),v3=clamp((nz(pw+274.,140.)-.5)*2.4,-1.,1.);vec3 mac=vec3(1.01*(1.+.06*v1)*(1.+.10*v2)*(1.+.12*v3))*mix(vec3(1.01,1.015,.92),mix(vec3(.94,1.035,.94),vec3(1.08,.995,.90),clamp(.5+.36*v3+.24*v2,0.,1.)),1.-dp);
    if(g==14)mac*=mix(vec3(1.),vec3(.84,.97,.80),clamp(hl,0.,1.)*(1.-dp));A+=a1/w1*mac*nat;B+=b1/w1*nat;W+=nat;}
#ifndef FAR
  // a gust shows its way over the grass as a lighter wave
  if(qual>.5&&nat>.3&&thm.x<14.5&&dd<500.&&wnd.z>.1)A*=1.+(gust(pw,0.)-.35)*.17*min(wnd.z,1.)*nat*(1.-bE)*(1.-smoothstep(250.,500.,dd));
  vec4 fd=vec4(0);vec2 fx_=vec2(0);if(crK!=0.&&nat>.01&&(crK>0.||dd>85.)){fd=parcel(pw,FP,fx_);fd.x*=(crK>0.?crK:-crK*smoothstep(85.,230.,dd))*nat;if(fd.x>.004){bool pl=fd.z>=.84||fd.z>=.34&&fd.z<.62;vec3 C=(fd.z<.34?lF[0]:fd.z<.62?lF[1]:fd.z<.84?lF[2]:lF[3])*(.64+.28*fd.w)*(pl&&abs(crK)>.5?vec3(.74,.65,.56):vec3(1.));
    // rows, the wheel tracks between them, thin and lush places, bare soil in between
    float rs=pl?.92:.46,rw=fract(fd.y/rs),rd=abs(rw-.5)*2.,rf=1.-smoothstep(rs*.12,rs*.45,FP),tr=(1.-smoothstep(.20,.34,abs(abs(mod(fd.y,13.)-6.5)-.95)))*(1.-smoothstep(.4,2.,FP)),pt=vf(pw+11.,.045)*.6+vf(pw+63.,.17)*.4;vec3 so=vec3(0),sb=vec3(0);float sw=0.;smp(15,2.6,pw,gx,gy,so,sb,sw,1.);so/=sw;sb/=sw;float lu=dot(so,vec3(.33))*2.;
    C*=(.80+.36*pt)*mix(1.,.62+.76*lu,FL?0.:.55);vec3 dt=mix(C,vec3(.17,.135,.095)*(.5+1.2*lu),pl?.0:.62);C=mix(C,mix(dt,C*1.12,smoothstep(.15,.6,rd)),rf*(pl?.0:.85));C*=mix(1.,pl?.62+.55*rd:1.,rf);C=mix(C,dt*.86,tr*.55);
    A=mix(A,C*W,fd.x*.94);sb.xy+=fx_*(rw<.5?-1.:1.)*.16*rf*(pl?1.4:.8);sb.z=.95;B=mix(B,sb*W,fd.x*.9);}}
#endif
  vec3 pc[4]=vec3[4](vec3(.215,.16,.108)*2.1,vec3(.30,.285,.25)*2.,vec3(.36,.355,.33)*2.,vec3(.085,.087,.09)*2.2);
  for(int i=0;i<4;i++){float w=P[i];if(w<.01)continue;vec3 a=vec3(0),b=vec3(0);float q=0.;vec2 pd_=pw;
#ifndef FAR
    CVk=qual>.5?w*(1.-smoothstep(15.,40.,dd)):0.;if(nr_>0.&&!dug_&&w>.5&&i<2){dug_=true;pd_+=dug(GL[i+1],GS[i+1],pw,gx,gy,Vt,Lt,(i==1?.03:.02)*nr_*smoothstep(.5,.75,w),gSh);}
#endif
    smp(GL[i+1],GS[i+1],pd_,gx,gy,a,b,q,1.);CVk=0.;if(i==0||i==1)smq(GL[i+1],GS[i+1]*3.3,pd_.yx,gx.yx,gy.yx,a,b,q,.5);A+=a/q*pc[i]*w*(.86+.28*nz2(pw,7.4));B+=b/q*w;W+=w;}
  A/=W;B/=W;if(trf_.w>0.&&nat>.02){float tk=trf_.w*nat*smoothstep(.72,.90,normalize(wn).y)*mix(1.,.90,smoothstep(20.,60.,dd));
#ifndef FAR
    tk*=1.-min(1.,fd.x);
#endif
    float dk_=1.;
#ifndef FAR
    if(dd<18.){float bl_=0.;vec2 pm_=mod(pw,61.);for(int i=0;i<4;i++){float an=float(i)*.83+.35,c_=cos(an),s_=sin(an);vec2 r_=vec2(pm_.x*c_-pm_.y*s_,pm_.x*s_+pm_.y*c_);r_.x+=.012*sin(r_.y*23.+float(i));bl_=max(bl_,smoothstep(.60,.92,vn(vec2(r_.x*260.,r_.y*19.)+float(i)*17.3))*(.55+.45*vn(r_*9.+float(i)*5.1)));}
     float n0_=1.-smoothstep(5.,18.,dd);dk_=mix(1.,.54+.42*bl_*(1.-smoothstep(3.,8.,dd))+.18*smoothstep(3.,8.,dd),n0_);tk=mix(tk,min(1.,tk*1.16),n0_);}
#endif
    float pa_=textureLod(nA,pw/90.,0.).r,pb_=textureLod(nA,pw/23.+.4,0.).r;A=mix(A,mix(trf_.rgb,trg_.rgb,goldAt(pw,trg_.w,1.-smoothstep(60.,220.,dd))*mix(.45,1.,smoothstep(6.,26.,dd)))*dk_*mix(vec3(1.08,1.,.68),vec3(1.),smoothstep(6.,24.,dd))*mix(1.,1.34,smoothstep(12.,45.,dd))*mix(vec3(.74,.80,.80),vec3(1.24,1.12,1.0),smoothstep(.30,.70,pa_*.65+pb_*.35))*clamp(dot(A,vec3(.3,.6,.1))/.085,.85,1.40),tk);}vec3 wallN=vec3(0);
  // cliffs: each of the two wall pictures has its bumps along its own two directions (z and height, x and height)
#ifdef FAR
  if(false){}
#else
  if(st>.01){vec3 w=pow(abs(n),vec3(4.));w.y*=.3;w/=w.x+w.y+w.z;float s=5.5,k=w.x/(w.x+w.z+.001),cvc=0.;vec2 pz=wp.zy/s,px_=wp.xy/s,z1=qx.zy/s,z2=qy.zy/s,x1=qx.xy/s,x2=qy.xy/s;
    // 6 cm deep, followed on the stronger side only
    if(nr_>0.){vec3 vT=V-Nw*dot(V,Nw),lT=sunD-Nw*dot(sunD,Nw);float f=.06/s*nr_*st*smoothstep(.15,.5,abs(k-.5)),q;if(k>.5)pz+=dig(7.,pz,z1,z2,vec3(vT.zy,Vt.z),vec3(lT.zy,Lt.z),f,q);else px_+=dig(7.,px_,x1,x2,vec3(vT.xy,Vt.z),vec3(lT.xy,Lt.z),f,q);gSh=mix(gSh,q,st);}
    vec4 r1=textureGrad(tA,vec3(pz,7),z1,z2),r2=textureGrad(tA,vec3(px_,7),x1,x2);vec3 b1=textureGrad(tB,vec3(pz,7),z1,z2).xyz,b2=textureGrad(tB,vec3(px_,7),x1,x2).xyz;vec3 r=mix(r2.rgb,r1.rgb,k);wallN=mix(vec3(b2.xy*2.-1.,0.),vec3(0.,b1.y*2.-1.,b1.x*2.-1.),k)*st;
    float bw=wp.y+nz2(pw,52.)*(qual>.5?4.5:9.)+nz(pw,7.4)*(qual>.5?.8:1.6),bd;vec3 C;
    if(qual>.5){float cr,sn_,ks_=smoothstep(.22,.78,k);vec4 sa_=vec4(0),sb_=vec4(0);vec2 sc_=vec2(0),sd_=vec2(0);if(ks_>.004)strat_(wp.z,bw,sa_,sc_);if(ks_<.996)strat_(wp.x,bw,sb_,sd_);sa_=mix(sb_,sa_,ks_);sc_=mix(sd_,sc_,ks_);// layers of rock from 40 cm to 3 m, bent like the ground pressed them; harder ones stand out
      bd=sa_.x;      wallN.y+=sa_.y*st*(1.-smoothstep(150.,500.,dd));C=r*2.*mix(cliffA,cliffB,bd*.75+.25*nz2(wp.zy,6.3));C*=1.+sa_.z*.65;
      cr=sa_.w;cvc=cr*.6;C*=1.-.36*cr;// darker cracks
      sn_=sc_.x;C*=mix(vec3(1),vec3(.60,.58,.56),sn_*.62);b1.z=mix(b1.z,.62,sn_*.4);b2.z=mix(b2.z,.62,sn_*.4);// where water runs down
      if(CVk>0.||dd<40.){float f=1.-smoothstep(15.,40.,dd);cvc=max(cvc,f*mix(low_(7.,px_,x1,x2,r2.a),low_(7.,pz,z1,z2,r1.a),k));}CVs=mix(CVs/CVw,cvc*.5,st);CVw=1.;}
    else{bd=clamp(.5+.22*sin(bw*.75)+.16*sin(bw*2.1+nz(pw+50.,21.)*5.)+(nz(wp.zy*vec2(.5,1.3)+wp.x*.3,1.25)-.5)*.5,0.,1.);C=r*2.*mix(cliffA,cliffB,bd*.7+.3*nz2(wp.zy,6.3));}
    A=mix(A,C,st);B=mix(B,vec3(.5,.5,mix(b2.z,b1.z,k)),st);}
  // loose stones that came down lie at the foot of the slope
  if(qual>.5&&nat>.3&&hO_>.10&&n.y<.965&&dd<500.){float gf=smoothstep(.12,.50,hO_+(nz4(pw,2.6).r-.5)*.5)*(1.-smoothstep(.90,.965,Nw.y))*(1.-smoothstep(.55,.95,st))*nat;if(gf>.01){vec3 a=vec3(0),b=vec3(0);float q=0.;CVk=gf*(1.-smoothstep(15.,40.,dd));smp(16,2.3,pw,gx,gy,a,b,q,1.);A=mix(A,a/q*2.3*mix(cliffA,cliffB,.5),gf*.85);B=mix(B,b/q,gf*.85);}}
#endif
  float nf=mix(1.,.6,smoothstep(20.,90.,dd));vec2 nx=B.xy*2.-1.;n=normalize(n+(vec3(nx.x,0.,nx.y)+wallN)*nf*(nat>.5?.7:1.15));float ro=B.z;
  vec3 fx=dFdx(wp),fy=dFdy(wp);float px=min(length(fx),length(fy)),sno=0.,fo=0.;
#ifdef FAR
  {float h=wp.y+lP.z,mw=smoothstep(120.,400.,h+(vn(pw/310.)-.5)*150.+(vn(pw/97.)-.5)*50.);vec3 n0=normalize(wn),m0=n0;
    // ridges and streams finer than the shape itself: the slope in the picture, less what the shape has already
    vec2 tu=vec2(pw.x*lC.x+pw.y*lC.y,pw.y*lC.x-pw.x*lC.y)+lC.zw,tx=vec2(gx.x*lC.x+gx.y*lC.y,gx.y*lC.x-gx.x*lC.y),ty=vec2(gy.x*lC.x+gy.y*lC.y,gy.y*lC.x-gy.x*lC.y);float lv=log2(max(max(length(tx),length(ty))*1024.,1e-3));
    vec4 g1=textureGrad(mT,tu,tx,ty),g2=textureLod(mT,tu,max(lv,2.9));float cn=smoothstep(-5.,-1.5,lv);vec2 gs=(g1.xy-g2.xy)*5.76*ek*mix(.0,1.,cn);gs=vec2(gs.x*lC.x-gs.y*lC.y,gs.y*lC.x+gs.x*lC.y)*lS;float cc=(g1.z-.5)*2.*smoothstep(.02,.25,ek)*mix(.4,1.,cn);
    m0=normalize(vec3(m0.x/max(m0.y,.2)-gs.x,1.,m0.z/max(m0.y,.2)-gs.y));float wd=0.,fm=0.;
    // a landscape with its own map: its slopes, waters and fields
    if(lM>.5){vec4 g=textureGrad(mT,(pw+lP.xy)/26000.+.5,gx/26000.,gy/26000.);vec2 s=(g.xy-.502)*3.5417;m0=normalize(mix(n0,normalize(vec3(-s.x,1.,-s.y)),smoothstep(1650.,2100.,length(pw+lP.xy))*.92));cc=0.;wd=g.z;fm=lF[0].x<0.?0.:g.w;}
    float w1=sf(pw,520.,px),w2=sf(pw.yx+210.,133.,px),w3=sf(pw+90.,31.,px),up=smoothstep(.55,.85,m0.y);
    // rock, its picture bent a little so that it does not look laid out in rows
    float st0=m0.y*.6+n0.y*.4+((w2-.5)*.16+(w3-.5)*.12)*mix(.4,1.,mw)+lM*mix(.13,.15,smoothstep(lA.y+160.,lA.y-60.,h)),gr=smoothstep(.60,.76,st0),hi=h+((w1-.5)*340.+(w2-.5)*170.)*mw;vec3 R=vec3(0),bu=vec3(0);float rw=.5,gy_=0.;
    if(gr<.99||hi>lA.y){vec3 kp=vec3(w2-.5,w3-.5,w1-.5)*vec3(150.,40.,150.);vec4 b=rk(236.,m0,fx,fy,up,kp),c=rk(64.,m0,fx,fy,up,kp*.45);rw=b.w*.55+c.w*.45;st0+=(b.y+c.y+(b.w-.5)+(c.w-.5))*.045;float n1=smoothstep(.12,.7,px),n2=smoothstep(.03,.2,px);bu=b.xyz*.7*n1+c.xyz*.5*n2;if(px<.5){vec4 e=rk(9.7,m0,fx,fy,up,kp*.02)*(1.-smoothstep(.12,.5,px));bu+=e.xyz*.55;rw=mix(rw,e.w,.45*(1.-smoothstep(.12,.5,px)));}
      // ridges and gullies finer than the shape of the mountain: 236, 64 and 10 m. Only the light changes. Those finer than a pixel melt away
      if(qual>.5){vec2 d=vec2(0),kq=pw+kp.xz*.35;float S[3]=float[3](236.,64.,10.),Z[3]=float[3](15.,5.2,.85),rs=0.;for(int i=0;i<3;i++){float e=max(S[i]*.03,px),a=nz4(kq,S[i]).b;d+=(vec2(nz4(kq+vec2(e,0),S[i]).b,nz4(kq+vec2(0,e),S[i]).b)-a)/e*Z[i];rs+=(a-.43)*(i==0?.5:i==1?.35:.15);}
        d*=mw*(1.-lM*.35);d/=1.+length(d)*.7;bu-=vec3(d.x,0.,d.y)*1.7;gy_=clamp(-rs*3.2,-1.,1.)*mw;st0-=length(d)*.05;}
      float ly=vn(vec2(h/31.+w1*3.+dot(pw,vec2(.0011,.0016))*2.,w1*3.)),ly2=vn(vec2(h/9.+w1*6.,3.));R=mix(rA,rB,clamp((ly-.5)*(.18+.6*lA.z)+rw*.7+w2*.5-.22,0.,1.));R*=mix(1.,.70+.55*ly2,.05+.8*lA.z)*(.45+.75*rw+.35*w2)*(1.-.22*cc)*(1.-.24*gy_);R=mix(R,mix(rA,rB,.6)*(.75+.5*w3),smoothstep(.70,.82,st0)*.75);}
    // meadows are the ground you know, paler and thinner higher up
    float hg=mix(1.,smoothstep(lA.y+520.+lM*420.,lA.y+80.+lM*330.,hi),mw);if(lG.a>.5)A=mix(A,lG.rgb*(.62+.36*w2+.34*w3),mw);if(lA.w<.5||lG.a>.5)A=mix(A,oC*(.62+.36*w2+.34*w3),smoothstep(lA.y-120.,lA.y+300.,hi)*mw);
    float wt=lG.a>.5?0.:lA.w,ga=gr*mix(hg,1.,wt);/* bare rock and grass far above the forest: as dark as they really are beside it */R*=mix(1.,.60,smoothstep(900.,4500.,dd));A=mix(R,A*mix(1.,.80,smoothstep(1500.,5000.,dd)),ga);n=normalize(mix(m0,normalize(n-normalize(wn)+m0),ga)+bu*(1.-ga));ro=mix(.9,ro,ga);
    if(fm>.2){float k=smoothstep(.34,.62,fm+(w3-.5)*.18)*ga*(1.-.8*wt);A=mix(A,farm(pw,px)*(.55+.45*w3+1.1*dot(A,vec3(.33))),k*.86);}
    // snow: on what is flat enough, and in the hollows
    if(lA.x<9e4){float e=h-lA.x+(w1-.5)*520.+(w2-.5)*260.-(n0.z*sunD.z+n0.x*sunD.x)*230.+cc*150.,k=smoothstep(-110.,170.,e),deep=smoothstep(200.,1200.,e);float s0=mix(.62,mix(.44,.56,wt),deep)-cc*.07+lM*.02-gy_*.075;sno=k*smoothstep(s0-.07,s0+.08,st0)*mix(mw,1.-ga,wt);A=mix(A,vec3(.80,.85,.91)*(.93+.10*w2),sno);n=normalize(mix(n,normalize(m0+bu*.12),sno));ro=mix(ro,.8,sno);}
    fo=smoothstep(.46,.62,st0)*smoothstep(lA.y+200.,lA.y-170.,hi);if(lM>.5)fo=smoothstep(.40,.54,st0)*smoothstep(lA.y+210.,lA.y-170.,hi);gS_=mix(.22,1.,at.z);A*=mix(1.,clamp(at.w*(1.-cc*.25),.45,1.15),.6);
    // rivers and lakes, with a shore of gravel. In winter they are frozen
    if(wd>.30){float e=(wd-.5)*96.+(w3-.5)*3.,aw=max(.5,px*.7),wa=smoothstep(-aw,aw,e),sh=smoothstep(-9.,-1.,e+(w3-.5)*7.)*(1.-wa);A=mix(A,vec3(.36,.335,.28)*(.65+.6*w3),sh*.8*(1.-.8*sno));fo*=1.-max(wa,sh*.8);
      vec3 C=mix(vec3(.085,.115,.075),mix(vec3(.030,.105,.085),vec3(.022,.150,.150),smoothstep(24.,60.,e)),smoothstep(0.,16.,e));vec2 rp=vec2(vn(pw*.31+vec2(time*.45,time*.2))-.5,vn(pw*.31+vec2(40.-time*.3,time*.4))-.5)*.10+vec2(vn(pw*1.3+time*.8)-.5,vn(pw*1.3+77.-time*.7)-.5)*.10;rp*=(1.-smoothstep(.5,4.,px))*clamp(V.y*5.,.02,1.);
      float ic=lA.w;C*=.72;C=mix(C,vec3(.50,.60,.66)*(.8+.3*w2)*(.9+.25*w3),ic*(.55+.35*smoothstep(.4,.6,w2)));A=mix(A,C,wa);n=normalize(mix(n,normalize(vec3(rp.x*(1.-ic),1.,rp.y*(1.-ic))),wa));ro=mix(ro,mix(.09,.35,ic),wa);sno*=1.-wa;}}
#else
  fo=smoothstep(.80-.22*lM,.88-.18*lM,normalize(wn).y);
#endif
  // forest: beyond the distance where trees are drawn one by one, their picture takes over, tree by tree
  float worldEdge=max(abs(pw.x),abs(pw.y)),scenic=playEdge<${LIM}.?smoothstep(playEdge-520.,playEdge-20.,worldEdge):0.;float fz=max(smoothstep(fW.x*.74,fW.x,dd),scenic);if(lM>0.&&max(abs(pw.x),abs(pw.y))>800.){float w=texture(fT,pw/${2*LIM}.+.5).r*fo*smoothstep(1000.,1700.,length(pw+lP.xy))*(1.-clamp(dot(P,vec4(1)),0.,1.));A*=1.-.55*smoothstep(.2,.8,w);}A*=1.-.22*lM*smoothstep(1200.,4000.,dd)*(1.-sno);// dark ground under the trees
  if(fz>0.&&fo>.01){float nr=(1.-smoothstep(2.,3.8,px))*(1.-scenic),e=worldEdge,dn=e<=${HALF}.&&scenic<.999?texture(uT,(pw+${HALF}.)/${SZ}.,3.*(1.-nr)).r:texture(fT,pw/${2*LIM}.+.5).r;if(e<=${HALF}.&&scenic>.001&&scenic<.999)dn=mix(dn,texture(fT,pw/${2*LIM}.+.5).r,scenic);dn*=fo*(1.-clamp(dot(P,vec4(1)),0.,1.));if(bF>0.)dn*=smoothstep(115.,200.,wp.y+lP.z+(vn(pw/310.)-.5)*90.);
    if(dn>.015){float br=vf(pw+41.,.045)*.5+vf(pw+7.,.11)*.32+vf(pw+77.,.23)*.18;float DK=lM*smoothstep(.3,.7,dn)*smoothstep(1000.,1700.,length(pw+lP.xy));      vec3 T=vec3(mix(.80*dn*smoothstep(.62-.55*dn,.95-.45*dn,br+.12),smoothstep(.12,.75,dn),DK),.36+.5*vf(pw+19.,.085),.5);float mk=vn(pw*.0085+70.)*.62+vn(pw*.026+31.)*.38+.17*DK;if(nr>0.){vec2 dr=normalize(pw-eye.xz+1e-3);T=mix(T,wood(pw,dr,clamp(-dot(normalize(wn).xz,dr)/max(normalize(wn).y,.2)-(wp.y-eye.y)/max(length(pw-eye.xz),1.),.30,1.7),dn,px,fW.z,mk),nr);}
      float lf=smoothstep(fW.y+.06,fW.y-.06,mk+(T.z-.5)*.42*nr);vec3 F=mix(tC*(.75+.5*T.z),(uC.r>uC.g*1.25?uC:mix(uC,tC*1.3,.66))*(uC.r>uC.g*1.25?mix(vec3(1.),vec3(.92,.58,.6),step(.55,fract(T.z*7.3))):vec3(1.)),lf)*(.45+.95*T.y)*(1.-DK*mix(.40+.25*lf,.17,nr));
      F=mix(F,vec3(.74,.79,.85),fW.w*(1.-lf*.8)*smoothstep(.30,.75,T.y+(vn(pw*.21)-.5)*.6)*.38);float cv=T.x*mix(1.,.42,lf*fW.w);cv*=nr>0.?mix(fz,smoothstep(T.z-.03,T.z+.03,fz*1.06),nr):fz;A=mix(A,F,cv);n=normalize(mix(n,vec3(0,1,0),cv*mix(.6,.06,DK)));if(DK>0.){vec3 q=normalize(wn);
#ifdef FAR
      q=n;
#endif
      A*=mix(1.,clamp(.55+1.25*dot(q,normalize(vec3(sunD.x,.55,sunD.z))),.5,1.55),DK*cv*.8);}ro=mix(ro,.95,cv);}}
  float gtr=0.,gcv=1.;
  for(int i=0;i<4;i++)if(bN[i].w>0.&&distance(pw,bN[i].xy)<bN[i].z*1.4){float q=distance(pw,bN[i].xy)+(vn(pw*.055)-.5)*24.+(vn(pw*.38)-.5)*6.,s=bN[i].w*smoothstep(bN[i].z*1.1,bN[i].z*.8,q);vec3 ash=mix(vec3(.030,.027,.024),vec3(.15,.135,.115),smoothstep(.34,.78,vn(pw*.17+3.)*.55+vn(pw*1.1)*.3+vn(pw*4.3)*.15));A=mix(A,ash*(.55+1.6*dot(A,vec3(.33))),s*.95);ro=mix(ro,.95,s);}
  if(snowy>0.||mdA.y>0.){float am=max(snA,mdA.y),q=nz2(pw,13.)*.5+nz(pw+21.,3.1)*.32+vn(pw*1.3)*.18,sn_=snowy>0.?1.:0.,ro_=dd<90.?smoothstep(.45,.8,skyVis(wp,normalize(wn))):smoothstep(.45,.8,dayIn(wp)),
    cv=(nat*sn_*smoothstep(.02,.24,am+(q-.5)*.3)+(P.x+P.y)*smoothstep(.20,.66,am+(q-.5)*.9)+(P.z+P.w)*smoothstep(.30,.80,am+(q-.5)*.8)*.94)*ro_*(1.-st)*step(.01,am);
    A=mix(A,sn_>.5?vec3(.80,.85,.90)*(.92+.13*q):vec3(.58,.415,.235)*(.84+.32*q),cv);ro=mix(ro,sn_>.5?.85:.95,cv);n=normalize(mix(n,normalize(wn),cv*.7));gtr*=1.-cv;
    if(qual>.5&&dd<700.){vec2 g=nzSlope(pw,8.)*.60*am;if(dd<160.)g+=nzSlope(pw+31.,2.2)*.10*am*(1.-smoothstep(70.,160.,dd));n=normalize(n-vec3(g.x,0.,g.y)*max(cv,nat*.8)*(1.-st)*(1.-smoothstep(300.,700.,dd)));}}
  if(mdA.x>0.){float q=nz2(pw,11.)*.55+nz(pw+9.,2.3)*.30+vn(pw*1.9)*.15,k=smoothstep(.68-.32*mdA.x,.80-.28*mdA.x,q)*nat*(1.-st)*(1.-sno);if(k>.01){A=mix(A,vec3(.105,.074,.046)*(.62+.75*vn(pw*3.1)),k*.88);ro=mix(ro,.62,k);gtr*=1.-k;
    if(qual>.5&&dd<60.){vec2 g=nzSlope(pw,.8)*.11+nzSlope(pw+3.,.22)*.03;n=normalize(n-vec3(g.x,0.,g.y)*k*(1.-smoothstep(25.,60.,dd)));}}}
#ifdef FAR
  if(wet>0.&&sno<.5){A*=mix(1.,.66,wet);ro*=mix(1.,.66,wet);}
#else
  {float sm=thm.x>18.5?nat*(1.-st):0.,hd=P.z+P.w;
  // oil where vehicles stand
  if(hd>.4&&dd<120.){float k=smoothstep(.66,.74,nz4(pw+3.,3.7).r)*smoothstep(.45,.6,nz4(pw,1.1).r)*P.w*(1.-smoothstep(60.,120.,dd));ro=mix(ro,.35,k);A*=1.-.22*k;}
  if(sm>.05&&qual>.5){// SNOW: ridges that the wind has pressed into it, 30 cm to 1.5 m long. On steep edges it is thin
    vec2 w=wnd.xy,q=vec2(dot(pw,w)*.38,dot(pw,vec2(-w.y,w.x)));float f=sm*(1.-smoothstep(25.,80.,dd))*(.45+.55*smoothstep(.40,.62,nz(pw,14.)));vec2 g=nzSlope(q,.9)*.024;if(dd<20.)g+=nzSlope(q+5.,.30)*.0035*(1.-smoothstep(8.,20.,dd));vec2 e=w*g.x*.38+vec2(-w.y,w.x)*g.y;n=normalize(n-vec3(e.x,0.,e.y)*f*1.6);
    float th=(1.-smoothstep(.84,.93,Nw.y+(nz(pw,1.3)-.5)*.10))*sm;A=mix(A,vec3(.16,.135,.10)*(.7+.6*nz(pw,.6)),th*.55);sm*=1.-th*.55;
    // light goes into snow and comes out again a little farther, blue where the way was long
    sA_=.50*sm*(1.-smoothstep(60.,90.,dd));sW_=vec3(.27,.34,.43);sC_=vec3(.62,.86,1.);nR_=n;sm_=sm;}
  else if(wet>0.){// WET: rough earth and concrete turn dark first and smooth later. Under roofs, bridges and wide trees it stays dry. No water stands on it
    float sk=open1(wp,vec3(0,1,0)),h=CVw>.01?1.-CVs/CVw:.5,w=wetAt(pw,h)*mix(.18,1.,sk)*(1.-st*.4),da=smoothstep(.46,.66,nz2(pw+51.,3.3)+hO_*.12)*w*smoothstep(.97,.995,Nw.y),dk=dot(P,vec4(.58,.62,.62,.60))+nat*mix(.72,.56,bE);
    A*=mix(1.,dk*(1.-.13*da),smoothstep(0.,.6,w));float to=dot(P,vec4(.50,.52,.40,.25))+nat*mix(.60,.50,bE);ro=mix(ro,max(min(ro,to)-.07*da,.16),smoothstep(.25,1.,w));}
  if(hd>.5&&Nw.y>.97&&ro<.36&&gtr<.05)mkS_=.1+.8*clamp((.36-ro)/.36,0.,1.);}
#endif
  
#ifndef FAR
  gS_=mix(1.,gSh,clamp(1.-gtr*2.,0.,1.));{float cv=CVs/CVw*step(.01,CVw-1e-4)*clamp(1.-gtr*2.,0.,1.);gcv*=1.-cv;ro=mix(ro,.95,cv*.7);}bk_=dd<70.?under(wp):1.;
#endif
  vec3 c=shade(A,n,V,clamp(ro,.07,1.),0.,gtr,gcv,wp);
#ifndef FAR
  // crystals that flash up in the sun, close to you only
  if(sm_>.3&&qual>1.5&&dd<12.&&sunK>0.){vec2 g=floor(pw/.011);float h=h2(g);if(h>.965){vec3 r=h3(g+7.);r=normalize(n+(r-.5)*1.5);c+=sunC*pow(max(dot(r,normalize(sunD+V)),0.),220.)*2.2*sm_*(1.-aS_)*(1.-smoothstep(7.,12.,dd))*(1.-smoothstep(.006,.016,FP));}}
  c=pelt(c,wp,normalize(wn).y,V,dd,.22*(1.-sno),0.);
#endif
  c=fogIt(c,V,dd);
#ifdef FAR
  o=vec4(c,fA_)*eS;// a landscape that has just been made comes out of the sky
#else
  o=vec4(clamp(c,vec3(0),vec3(6e4)),mk_(aS_,mkS_));
#endif
}
#elif defined(WATER)
// lakes and rivers (map/water.js). uv: which way and how fast it runs, co.x: how deep it is. In winter it is ice
uniform sampler2D mR;uniform mat4 mM;uniform float mW;uniform vec3 wnd;// the mirrored view (engine/mirror.js), the camera it was drawn with, how much of it this piece of water gets
${SSR}
vec2 sl(vec2 p,float s){return nzSlope(p,s)*s;}
// ripples of three sizes, 6 m, 1.4 m and 30 cm, each with its own way and speed. k: how strong each one is. U: along the current they are drawn out
vec2 rip(vec2 p,vec3 k,vec2 U){vec2 w=wnd.xy,a=mat2(.82,.57,-.57,.82)*w,b=mat2(.77,-.64,.64,.77)*w;vec2 r=sl(p-w*time*.95,6.)*k.x;if(dot(U,U)<.1)return r+sl(p-a*time*.52+31.,1.4)*k.y+sl(p-b*time*.27+77.,.3)*k.z;
  return r+(sl(p+31.,1.4)+sl(p+31.+U*.55,1.4)+sl(p+31.-U*.55,1.4))*.45*k.y+(sl(p+77.+U*.07,.3)+sl(p+77.-U*.07,.3))*.6*k.z;}
void main(){vec2 p=wp.xz;float dd=length(eye-wp),px=max(length(dFdx(p)),length(dFdy(p)));nzP=px;float d=co.x+(nz(p,1.2)-.5)*.10;if(d<=.004)discard;vec3 V=normalize(eye-wp),n;float w2=nz2(p,38.),sp=length(uv),wd=min(wnd.z,1.8),ice=snowy>0.?1.:0.;
  // calm places and places that the wind has ruffled
  float ca=smoothstep(.40,.60,nz2(p-wnd.xy*time*.6,40.)),kr=mix(.22+.25*wd,1.15,ca);vec3 k=vec3(.006+.012*wd,(.005+.016*wd)*kr,(.004+.012*wd)*kr);
  vec2 r,U=sp>.05?uv/sp:vec2(0);float fo=0.;if(sp>.05){k+=vec3(.004,.010,.008)*min(sp,1.6);float a=fract(time*.31),b=fract(time*.31+.5),m=abs(a*2.-1.);vec2 q=p-uv*(a-.5)*3.6,e=p-uv*(b-.5)*3.6+13.7;r=mix(rip(q,k,U),rip(e,k,U),m);
    // foam: cells that break open and close again, only where the water is fast
    float c=mix(nz4(q,1.5).g,nz4(e,1.5).g,m)*.7+mix(nz4(q+5.,.45).g,nz4(e+5.,.45).g,m)*.3;fo=smoothstep(.0,.30,smoothstep(.70,1.7,sp)*1.05-c*.95+(nz(p-uv*time*.3,5.)-.5)*.6);}else r=rip(p,k,U);
  if(wet>0.&&ice<.5){vec2 q=vec2(vn(p*7.+time*3.)*vn(p*5.-time*2.)-.25,vn(p*6.+time*2.7)-.5);r+=q*.09*wet*(1.-smoothstep(.1,.5,px));}
  r*=clamp(V.y*7.,.10,1.);r*=smoothstep(.05,.5,dd);n=normalize(vec3(-r.x,1.,-r.y));
  // ripples finer than a pixel no longer sparkle: they make the water a little matt
  float lost=smoothstep(.03,.7,px),ro=.07+lost*(.03+.11*wd*kr),mud=smoothstep(.25,.9,sp)*(.35+.65*wet)*(1.-ice);
  vec3 C=mix(vec3(.070,.085,.046),mix(vec3(.026,.076,.056),mix(vec3(.012,.080,.080),vec3(.004,.034,.046),smoothstep(4.5,11.,d)),smoothstep(1.6,4.8,d)),smoothstep(.1,1.4,d));C=mix(C,vec3(.080,.062,.036),mud*.7);float F=.02+.98*pow(1.-clamp(dot(n,V),0.,1.),5.),al=max((1.-exp(-d*.95-max(d-1.5,0.)*.5))*.985,F),tr=0.,bl=clamp(wd*kr*.45+lost*.35,0.,1.),kf=1.;
  // foam along the shore: a thin seam that comes and goes
  {float c=nz4(p+vec2(time*.05,-time*.04),1.1).g*.65+nz4(p-time*.03,.35).g*.35,e=co.x+(nz(p+time*.12,2.)-.5)*.07+(nz(p,.5)-.5)*.03,sh=smoothstep(.012,.03,e)*(1.-smoothstep(.035,.10,e))*smoothstep(.36,.62,nz(p-time*.10,3.)),q=sh*(1.-smoothstep(.36,.62,c))*(.22+.30*min(wd,1.));fo=max(fo,q*(1.-smoothstep(.15,1.2,px))*(1.-ice));}
  if(ice>.5){// ICE: thick and blue-green, darker with depth, with cracks and trapped bubbles that catch the light, snow in patches, and lanes swept by the wind
    float s=smoothstep(.44,.60,w2+(nz(p,1.8)-.5)*.35),q1=nz4(p,9.).b,q2=nz4(p+17.,2.6).b,f=1.-smoothstep(.15,1.,px),cr=max(smoothstep(.80,.93,q1),.6*smoothstep(.84,.97,q2)*smoothstep(.5,.65,q1+.1))*f,bu=(1.-smoothstep(.10,.20,nz4(p,.42).g))*smoothstep(.52,.66,nz(p+5.,3.4))*f*smoothstep(.2,.8,d),ln_=(1.-smoothstep(.012,.030,abs(nz(p+90.,30.)-.5)));s*=1.-.75*ln_;
    C=mix(vec3(.105,.205,.220),vec3(.014,.058,.074),smoothstep(.10,2.0,d))*(.82+.36*nz(p,2.4));float g=max(cr*.75,bu*.7);C=mix(C,vec3(.70,.82,.86),g);C=mix(C,vec3(.78,.83,.88),s*.94);al=smoothstep(.0,.06,d)*.985;n=normalize(vec3(sl(p,2.2)*.010+sl(p,9.)*.03*cr,1.).xzy);ro=mix(mix(.25,.17,ln_),.85,s);sA_=max(.5*s,.55*g)*step(.5,qual);sW_=mix(vec3(.2,.34,.40),vec3(.27,.34,.43),s);nR_=n;fo=0.;bl=.55;kf=(1.-s)*mix(.75,1.,ln_)*(1.-g*.6);}
  else{al*=smoothstep(.004,.12,d);C=mix(C,vec3(.66,.71,.71),fo*.85);al=max(al,fo*.6);ro=mix(ro,.75,fo);kf=1.-fo;if(fo>.03){sA_=.7*fo;sW_=vec3(.3);nR_=n;}
    // the thin crest of a wave between you and the sun lets green light through
    float cs=smoothstep(.56,.74,nz(p-wnd.xy*time*.95,6.))*smoothstep(.35,1.1,wd)*(1.-smoothstep(60.,200.,dd))*(1.-mud);if(cs>0.&&qual>.5){tt_=vec3(1.2,3.6,3.);tr=cs*.8*(1.-fo);}}
  // what the water mirrors: the mirrored view of this lake, or what a ray finds in the picture. The rest is the map of the sky
  if(qual>.5&&V.y>.002&&kf>.02){float nr=smoothstep(.0,.35,d)*(1.-.7*smoothstep(40.,500.,dd));vec2 f=normalize(V.xz+1e-5),sd=vec2(-f.y,f.x);
    if(mW>0.){vec4 c=mM*vec4(wp,1);vec2 u=c.xy/c.w*.5+.5+vec2(dot(n.xz,sd)*.35,dot(n.xz,f)*1.25)*nr,v=clamp(u,.002,.998);float e=1.-smoothstep(.0,.05,max(abs(u.x-v.x),abs(u.y-v.y))),l=bl*3.6,h=.003+.012*bl;rf_=(textureLod(mR,v,l)*.4+textureLod(mR,clamp(v+vec2(0,h),.002,.998),l)*.3+textureLod(mR,clamp(v-vec2(0,h),.002,.998),l)*.3)*e*mW;}
    else if(sN.z>.5&&dd<260.&&ice<.5){vec3 R=reflect(-V,n);R.y=max(R.y,.015);rf_=ssr(wp+vec3(0,.03,0),R,clamp(dd*2.,25.,180.),bl*3.)*(1.-smoothstep(180.,260.,dd));}
    rf_=min(rf_,vec4(30.,30.,30.,1.))*kf;}
  vec3 c=fogIt(shade(C,n,V,ro,0.,tr,1.,wp),V,dd);// the mirrored view has its own haze already
  c=c*(1.-F*rf_.a)+rf_.rgb*max(rk_,vec3(F*(1.-ro)));o=vec4(c,1.)*al;}
#elif defined(ROAD)
// roads and rails (map/roads.js). uv: metres along and across; co: half the width, 0 road, 1 rail bed or 2 a painted bar, how much of it is there, and how much of its lines
uniform vec2 rF;uniform vec4 bN[4];uniform float gold_;
${SSR}
float wS_=0.;float ln(float t,float w,float px){return clamp((w*.5-abs(t))/px+.5,0.,1.)*min(1.,w/px*1.6);}
void main(){float s=uv.x,t=uv.y,hw=co.x,dd=length(eye-wp),ps=fwidth(s)+1e-4,pt=fwidth(t)+1e-4;vec2 pw=wp.xz;vec3 V=normalize(eye-wp),n=normalize(wn),A;vec3 gx=dFdx(wp),gy=dFdy(wp);float ro,al,e=hw-abs(t),nb=vn(pw*.55)*.5+vn(pw*1.9)*.32+vn(pw*6.)*.18,L=co.y>.5?16.:17.,z=co.y>.5?1.5:3.1;
  if(co.y<1.5&&co.y>.5&&hw>3.)t=abs(t)-2.10;// two tracks
  vec2 pz=pw/z,z1=gx.xz/z,z2=gy.xz/z;float rc=1.,nr_=qual>1.5?1.-smoothstep(8.,12.,dd):qual>.5?1.-smoothstep(4.,6.,dd):0.;if(nr_>0.&&L<16.5&&co.y<1.5)pz+=dig(16.,pz,z1,z2,vec3((V-n*dot(V,n)).xz,dot(V,n)),vec3((sunD-n*dot(sunD,n)).xz,dot(sunD,n)),.03/z*nr_,gS_);
  float roadFade=smoothstep(70.,150.,dd);vec4 a=textureGrad(tA,vec3(pz,L),z1*(1.+roadFade),z2*(1.+roadFade));vec3 b=roadFade>=1.?vec3(.5,.5,.88):mix(textureGrad(tB,vec3(pz,L),z1,z2).xyz,vec3(.5,.5,.88),roadFade);if(qual>.5&&dd<40.&&co.y<1.5)rc=1.-low_(L,pz,z1,z2,a.a)*(L<16.5?.7:.5)*(1.-smoothstep(15.,40.,dd));vec2 bb=(b.xy*2.-1.)*mix(1.,.25,smoothstep(15.,80.,dd));float sn=0.;
  if(co.y>2.5){// a level crossing: rails flush with the road between rubber plates
    float q=abs(t),st=.62,pl=(1.-smoothstep(1.36,1.42,q)),gr=clamp((.045-abs(q-.665))/pt+.5,0.,1.)*min(1.,.09/pt),rl=clamp((max(.045,pt*.55)-abs(q-.76))/pt+.5,0.,1.),jo=smoothstep(ps+.012,.012,abs(fract(s/1.24)-.5)*1.24)*min(1.,.03/ps);
    A=vec3(.052,.050,.048)*(.8+.7*a.a);A*=1.-.35*jo;A=mix(A,vec3(.095,.09,.085)*(.8+.5*a.a),smoothstep(.80,.86,q)*.5);A=mix(A,vec3(.006),gr);A=mix(A,vec3(.46,.44,.41)*(.8+.35*vn(vec2(s*3.,t*30.))),rl);ro=mix(.82,.30,rl);bb*=.35*(1.-rl);al=pl;if(snowy>0.)sn=.55*smoothstep(.45,.7,vn(pw*1.3)*.6+nb*.4)*(1.-rl)*(1.-gr);}
  else if(co.y>1.5){al=smoothstep(.30,.52,nb+.14)*smoothstep(0.,.05,e)*.86;A=vec3(.60,.59,.56)*(.72+.5*a.a);ro=.55;if(snowy>0.)al*=.35;}
  else if(co.y<.5){// ASPHALT: even and dark, its stones in two sizes, worn a little where the wheels run. ap: just before an intersection, li: how much of the lines
    float ap=clamp(co.w-1.,0.,1.),li=min(co.w,1.);vec4 a2=textureGrad(tA,vec3(pw.yx/11.3+.37,L),z1.yx*z/11.3,z2.yx*z/11.3);al=smoothstep(-.04,.10,e-(nb-.45)*.34);A=a.rgb*vec3(.084,.086,.090)*2.25*(.86+.28*a2.a)*(.93+.14*(vn(pw*.045)*.6+vn(pw*.16)*.4));
    float ld=hw>5.?hw*.5:hw>3.?hw*.5:0.,tr=exp(-pow((abs(abs(t)-ld)-.82)/.36,2.));if(hw<3.)tr=exp(-pow((abs(t)-.85)/.38,2.));A*=1.-.10*tr*li;/* the joint between the lanes, and cracks that have been filled with tar */float nr1=1.-smoothstep(12.,60.,dd),cr=vn(pw*.23+vn(pw*1.1)*.55)-.5,ta_=(1.-smoothstep(.0035,.0075+pt*.02,abs(cr)))*smoothstep(.60,.68,vn(pw*.05+4.))*nr1;A*=1.-.38*ta_;if(hw>3.)A*=1.-.22*ln(t-.30,.03,pt)*nr1*li;
    float w=mix(1.,smoothstep(.22,.50,nb+.10+.35*a.a),.55),m=0.,ye=0.,dy=max(step(.05,co.y)*step(co.y,.15),step(co.y,.05)*step(.5,gold_));if(hw>3.&&co.y<.15){m=max(m,ln(e-.36,.14,pt));float db=max(ln(t-.12,.11,pt),ln(t+.12,.11,pt)),da=ln(t,.13,pt)*mix(smoothstep(.0,ps,1.5-abs(mod(s,7.5)-3.75)),.4,smoothstep(1.,5.,ps)),ce=hw>5.?db:mix(mix(da,ln(t,.13,pt),ap),db,dy);ye=dy*ce;m=max(m,ce);if(hw>5.)m=max(m,ln(abs(t)-hw*.5+.1,.12,pt)*mix(mix(smoothstep(.0,ps,1.5-abs(mod(s,9.)-4.5)),.33,smoothstep(1.,5.,ps)),1.,ap));}
    m*=w*step(.98,co.z)*smoothstep(.45,.75,co.w);tr*=li;/* paint keeps its colour on every surface, a bright picture of your own as well */float lu=dot(A,vec3(.3,.59,.11));A=mix(A,mix(vec3(max(.60,lu*1.5+.12)),vec3(max(.56,lu*1.35+.1))*vec3(1.05,.72,.16),step(.01,ye))*(.80+.30*a.a),m*.90);
    // tyres polish the two tracks; oil drips between them
    ro=mix(.88,.65,tr*smoothstep(.30,.60,nz4(pw,5.).r+.15))+(b.z-.8)*.30;if(hw>1.9){float o_=exp(-pow((abs(t)-ld)/.34,2.))*smoothstep(.60,.70,nz4(vec2(s,t*1.6)+3.,2.6).r)*smoothstep(.42,.6,nz4(pw,.8).r)*li*.6;ro=mix(ro,.35,o_);A*=1.-.18*o_;}ro=mix(ro,.55,m);
    if(snowy>0.){// WINTER: loose snow along the edges and between the lanes, pressed snow on the rest, and the wheels have worn it down to the wet road
      float am=clamp(snA,0.,1.),fi=vn(pw*2.3)*.45+vn(pw*7.)*.33+vn(pw*19.)*.22,lo=1.-a.a,wd=vn(vec2(s*.035,2.))*.6+vn(pw*.09)*.4,wh=tr*(.78+.44*wd),ed=1.-smoothstep(.15,1.5,e-(vn(pw*.7)-.5)*.7),
        q=.30+.52*am+.42*ed-.86*wh+(fi-.5)*.62+(lo-.5)*.34*(1.-smoothstep(20.,70.,dd)),fw=.07+min(max(ps,pt)*.12,.25);sn=smoothstep(.5-fw,.5+fw,q);
      float pk=clamp(1.15-ed*1.2-(fi-.5)*.8,0.,1.)*(1.-smoothstep(1.02,1.35,q));/* pressed snow is grey and a little shiny */A=mix(A*mix(1.,.72,smoothstep(.1,.5,q)),vec3(.44,.47,.50)*(.80+.34*fi),smoothstep(.18,.46,q)*.42);wS_=pk;sn*=1.-.55*m;ro=mix(ro,.42,(1.-sn)*wh*.8);}
    else if(cam==1)A=mix(A,vec3(.50,.37,.22)*(.7+.5*a.a),.75*smoothstep(.42,.75,vn(pw*.3)*.45+vn(pw*1.3)*.25+.42*(1.-smoothstep(0.,1.8,e))-.2*tr));
    else A=mix(A,vec3(.17,.140,.100)*(.6+.8*a.a),.50*(1.-smoothstep(.0,.42,e+(nb-.5)*.45))+.10*(1.-smoothstep(.2,1.6,e+(nb-.5))));}
  else{al=smoothstep(.0,.5,e+.15-(nb-.35)*1.1);A=a.rgb*vec3(.30,.275,.245)*mix(1.25,1.7,nb);A=mix(A,A*vec3(.62,.50,.42),.55*(1.-smoothstep(.5,1.25,abs(t))));ro=.95;float fr=smoothstep(rF.y*.75,rF.y,dd),q=1.-smoothstep(.13-ps*.5,.13+ps*.5,abs(mod(s,.62)-.31));q=mix(q,.42,smoothstep(.12,.45,ps))*smoothstep(pt,0.,abs(t)-1.26);A=mix(A,vec3(.235,.225,.205)*(.7+.6*nb),q*fr*.9);if(snowy>0.)sn=smoothstep(.36,.6,vn(pw*.7)*.5+vn(pw*3.)*.3+.22*(1.-smoothstep(.2,1.3,e)))*mix(1.,.55,q*fr);
    float rl=ln(abs(t)-.76,.075,pt)*smoothstep(rF.x*.7,rF.x,dd);A=mix(A,vec3(.17,.155,.145),rl);ro=mix(ro,.22,rl);sn*=1.-rl;}bk_=dd<70.?under(wp):1.;
  for(int i=0;i<4;i++)if(bN[i].w>0.&&distance(pw,bN[i].xy)<bN[i].z*1.1){float q=distance(pw,bN[i].xy)+(vn(pw*.055)-.5)*24.;A=mix(A,vec3(.03,.027,.024)*(1.+2.*nb),bN[i].w*smoothstep(bN[i].z*1.1,bN[i].z*.8,q)*.85);}
  if(sn>0.)sn*=smoothstep(.12,.55,open1(wp,vec3(0,1,0)));A=mix(A,mix(vec3(.80,.85,.90),vec3(.56,.60,.65),wS_*.75)*(.90+.14*nb),sn);ro=mix(ro,mix(.85,.55,wS_),sn);bb*=1.-.6*sn;n=normalize(n+vec3(bb.x,0.,bb.y)*.8);if(wet>0.&&sn<.5){float w=wetAt(pw,a.a)*mix(.12,1.,open1(wp,vec3(0,1,0))),da=smoothstep(.44,.66,nz2(pw+51.,3.3))*w;bool rl_=co.y>.5&&co.y<1.5;A*=mix(1.,rl_?.62:.60-.07*da,smoothstep(0.,.6,w));ro=mix(ro,min(ro,rl_?.50:.27-.07*da),smoothstep(.25,1.,w));n=normalize(mix(n,normalize(wn),.55*w*(rl_?0.:1.)));}
  if(sn>.1&&qual>.5){sA_=.5*sn;sW_=vec3(.27,.34,.43);sC_=vec3(.62,.86,1.);nR_=n;}
  if(gold_>0.&&co.y<.5&&sn<.5){float gz=gold_*pow(1.-max(dot(normalize(wn),V),0.),3.)*smoothstep(-.1,.7,dot(normalize(V.xz+1e-5),-normalize(sunD.xz+1e-5)));ro=mix(ro,.37+.10*a.a,gz*.85);n=normalize(mix(n,normalize(wn),gz*.45));A*=1.-.16*gold_;}
  // what stands beside a wet road shows in it, drawn out into long soft streaks
  if(qual>.5&&ro<.35&&sn<.2&&V.y>.004&&dd<150.){vec2 f=normalize(V.xz+1e-5);float j=texelFetch(nB,(ivec2(gl_FragCoord.xy)+ivec2(37,91))&511,0).a-.5;vec3 m=normalize(mix(normalize(wn),n,.25)+vec3(f.x,0.,f.y)*j*ro*.30);vec3 R=reflect(-V,m);R.y=max(R.y,.03);rf_=ssr(wp+vec3(0,.03+dd*.006,0),R,clamp(dd*2.,12.,80.),ro*8.)*(1.-smoothstep(.22,.35,ro))*(1.-smoothstep(45.,100.,dd));}
  al*=clamp(co.z,0.,1.);if(al<.01)discard;vec3 c=fogIt(pelt(shade(A,n,V,clamp(ro,.07,1.),0.,0.,mix(rc,1.,sn),wp)+rf_.rgb*rk_*step(.001,rnS_.x),wp,normalize(wn).y,V,dd,1.-sn,.35),V,dd)+rf_.rgb*rk_*step(rnS_.x,.001);o=vec4(c,1)*al;}
#elif defined(IMP)
// a tree seen from far away: its own picture, taken from the 3D tree (map/far-trees.js). edge 0: what covers a pixel fully, 1: soft edges
flat in vec3 bR,bU,bV,hd;flat in vec4 im;uniform sampler2DArray iA,iN;uniform float edge;
//FTG: the fields of the pictures, from map/far-trees.js
void main(){int f_=int(im.x+.5);vec3 X,Y,Z;float t_=floor(im.y+mix(.485,.515,ign(gl_FragCoord.xy))),d_=0.;ftWay(f_,t_,im.z,X,Y,Z);
  // which leaf lies behind this point of the screen? Go through the tree from front to back until the picture says: here is one
  vec2 gx=dFdx(uv)*FTH/vec2(8,4),gy=dFdy(uv)*FTH/vec2(8,4);vec3 p_=bR*uv.x*hd.x+bU*uv.y*hd.z;float cf=cos(FE[f_]),sf_=sin(FE[f_]),dz_=hd.y*.5*sf_+hd.x*cf,vz=max(dot(bV,Z),.45),z0=dot(p_,Z);vec2 hs=vec2(hd.x,hd.y*.5*cf+hd.x*sf_),q0=vec2(dot(p_,X),dot(p_,Y))/hs,dq=vec2(dot(bV,X),dot(bV,Y))/hs,q_=q0;
  float big=max(length(dFdx(uv)),length(dFdy(uv))),best=0.;int N_=big>.10?0:big>.035?3:qual>1.5?8:5;
  if(N_>0){float E_=min(hd.x,hd.y)*1.05,st=2.*E_/float(N_);for(int i=0;i<8;i++){if(i>=N_)break;float d=E_-(float(i)+.5)*st;vec3 h=vec3(ftAt(f_,t_,clamp(q0+dq*d,-1.,1.)),im.w);float c=textureGrad(iA,h,gx,gy).a;if(c<=best+.02)continue;float z=(textureGrad(iN,h,gx,gy).b/c*2.-1.)*dz_;float e=(z-z0)/vz;if(abs(e-d)<=st*.75){best=c;d_=e;if(c>.7)break;}}if(best<=0.)discard;q_=q0+dq*d_;}
  if(max(abs(q_.x),abs(q_.y))>1.04)discard;vec3 at_=vec3(ftAt(f_,t_,q_),im.w),wq=wp+bV*d_;vec4 a=textureGrad(iA,at_,gx,gy);vec4 b=textureGrad(iN,at_,gx,gy);float z_=b.a/max(a.a,.02),fo=smoothstep(.05,.55,z_),oc=fo>.5?clamp(z_*2.-1.,.4,1.):1.,al=min(1.,a.a*mix(1.4,1.12,fo));if(edge<.5?al<.62:al>=.62||al<.05)discard;float w=1./max(a.a,.02);vec3 A=a.rgb*w;A*=A;vec2 q=b.xy*w*2.-1.;vec3 V=normalize(eye-wq),n=normalize(X*q.x+Y*q.y+Z*sqrt(max(.06,1.-dot(q,q))));float dd=length(eye-wq);
  // in grey weather they go into the clouds together with the mountain they stand on
  if(fG>0.&&fG*smoothstep(600.,2000.,dd)*smoothstep(-.03,.03,-V.y)*(1.-exp(-dd*fK*1.1))>fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453))discard;
  if(ti.a>0.)A=mix(A,dot(A,vec3(.32,.56,.12))*ti.rgb*3.,ti.a*fo);A*=.86+.28*fract(co.x*5.7);A*=mix(vec3(1),co.w<.5?mix(vec3(1),vec3(.84,.78,.66),nat_)*vec3(.84,.78,.74):vec3(.86),fo);if(wet>0.)A*=mix(1.,.74,wet);// as on the trees close by
  if(snowy>0.)A=mix(A,vec3(.80,.85,.90),snowy*mix(.13,mix(.40,.26,smoothstep(260.,1100.,dd))*min(1.6,1.+.8*snA)*smoothstep(.40-.12*snA,.62-.12*snA,vn(vec2((wq.x+wq.z)*.9,wq.y*1.7))*.5+n.y*.34+.12*co.x+.1),fo));
  gS_=mix(.34,.96,smoothstep(.10,.78,co.y));/* in a wood every tree stands in the shade of its neighbours, only its upper part is in the sun */{vec3 g=A/max(max(A.r,A.g),max(A.b,1e-4));tt_=mix(vec3(1.),g*1.22,.85);}vec3 c=shade(A,n,V,.86,0.,1.02*co.w*fo*mix(oc*oc,1.,.12),oc*mix(.46,1.,smoothstep(0.,.72,co.y)),wq);c=fogIt(c,V,dd);o=edge<.5?vec4(c,mk_(aS_,.04)):vec4(c,1)*al;}
#elif defined(BERM)
// what a wheel or track has pushed up beside it. bC.w 1: loose snow, lumpy, with soft light through it; 2: wet mud, also on the bottom of the groove; 3: sand
uniform vec4 bC;
uniform highp sampler2D lsH,lsC;uniform highp vec4 lsW,lsD;/* the living sand (map/living-sand.js) */highp vec4 ls_(highp vec2 p){highp vec2 d=abs(p-lsW.xy);if(max(d.x,d.y)<lsW.z)return textureLod(lsH,p*lsD.w,0.);d=abs(p-lsD.xy);if(max(d.x,d.y)<lsD.z)return vec4(textureLod(lsC,p/163.84,0.).rg,0,0);return vec4(0);}
uniform sampler2D lsR;uniform vec4 lsT;// the wind's ripples; direction of the wind, are there ripples, time
uniform vec3 g3[3];uniform vec4 thm,bH,qP;
// the colour of the desert at this place, by the same sums as the ground (GROUND above)
vec3 desert_(vec2 pw,float dd){float tn=smoothstep(.18,.82,.5+(nz2(pw+97.,34.)-.5)*.62);vec3 ti_=tn<.5?mix(g3[2],g3[0],tn*2.):mix(g3[0],g3[1],tn*2.-1.);vec4 cr=nz4(pw+9.,1.9);float br=.5+(nz2(warp(pw,8.),22.)-.5)*.6-.659+(cr.r-.5)*.115+(cr.a-.5)*.09,ew=.013+min(nzP,40.)*.035,far_=smoothstep(18.,70.,dd),
  dp=min(min(1.,thm.y*1.62)*(.80+.40*cr.g)*mix(1.,.2,smoothstep(60.,700.,dd))*smoothstep(-ew,ew,br),.96)*mix(.35,1.,far_);vec3 m=textureLod(tA,vec3(.5,.5,thm.x),20.).rgb,e=textureLod(tA,vec3(.5,.5,15.),20.).rgb,a=m*ti_*2.;
  if(dd<220.&&far_>0.){vec2 gx=dFdx(pw),gy=dFdy(pw);vec3 t=textureGrad(tA,vec3(pw/3.1,thm.x),gx/3.1,gy/3.1).rgb*.55+textureGrad(tA,vec3((pw.yx+3.)/11.7,thm.x),gx.yx/11.7,gy.yx/11.7).rgb*.45;a*=mix(vec3(1),t/max(m,vec3(1e-3)),far_*(1.-smoothstep(150.,220.,dd)));}
  a=mix(a,e*thm.w*vec3(.262,.208,.138),dp);float v1=clamp((cr.r-.5)*2.4,-1.,1.),v2=clamp((nz(pw+238.,18.)-.5)*2.4,-1.,1.),v3=clamp((nz(pw+274.,140.)-.5)*2.4,-1.,1.);
  return a*1.01*(1.+.06*v1)*(1.+.10*v2)*(1.+.12*v3)*mix(vec3(1.01,1.015,.92),mix(vec3(.94,1.035,.94),vec3(1.08,.995,.90),clamp(.5+.36*v3+.24*v2,0.,1.)),1.-dp);}
void main(){float dd=length(eye-wp);vec3 V=normalize(eye-wp),n=co.z>.5?normalize(wn):normalize(cross(dFdx(wp),dFdy(wp)));n*=sign(n.y+1e-4);nzP=max(length(dFdx(wp.xz)),length(dFdy(wp.xz)));float k=1.-smoothstep(12.,45.,dd),b=vn(wp.xz*6.)*.6+vn(wp.xz*19.)*.4;bool fl=uv.x<.5,mud=bC.w>1.5&&bC.w<2.5;
  if(co.z>1.5&&(co.w>.001||co.y<.012))discard;float fz_=0.;if(co.z>1.5&&bC.w>2.5&&qP.w>.5){fz_=smoothstep(.56,.88,length(wp.xz-bH.xz)/(64.*bH.w)+(nz2(wp.xz,9.)-.5)*.22);if(fz_>.02&&fz_>.02+.96*fract(ign(gl_FragCoord.xy)+zU.y*.618034))discard;}if(b<smoothstep(1.7,2.7,uv.x)*.72||mud&&b<1.-co.y*1.6)discard;
  if(qual>.5){vec2 g=nzSlope(wp.xz,.55)*.10+nzSlope(wp.xz+7.,.16)*(mud?.055:.030);n=normalize(mix(n,vec3(0,1,0),co.z>.5?0.:.30)-vec3(g.x,0.,g.y)*k*(bC.w>2.5?.20:bC.w<1.5?1.1:2.));}
  float lt=0.,la=1e3,rp=0.,rh=.6;bool sa=bC.w>2.5;
  if(qual>.5&&!mud&&co.z>.5){vec2 p=wp.xz,gx=dFdx(p),gy=dFdy(p);
    if(co.z>1.5&&dd<150.){// what was pressed, pushed up and slid: its slope, and how freshly it was turned over
      vec4 q=ls_(p);float e=max(lsW.w,nzP*.8);vec2 g=vec2(ls_(p+vec2(e,0)).r-ls_(p-vec2(e,0)).r,ls_(p+vec2(0,e)).r-ls_(p-vec2(0,e)).r)/(2.*max(e,.01));g*=1.-smoothstep(80.,150.,dd);n=normalize(vec3(n.x/max(n.y,.2)-g.x,1.,n.z/max(n.y,.2)-g.y));lt=clamp(q.g,0.,1.);if(q.b>.5)la=max(0.,lsT.w-q.b*4.);
      if(lt>.02&&dd<14.){vec2 j=nzSlope(p,.10)*.05+nzSlope(p+5.,.045)*.028;n=normalize(n-vec3(j.x,0.,j.y)*lt*(1.-smoothstep(5.,14.,dd)));}}
    if(lsT.z>.5&&dd<220.){vec2 w=lsT.xy,z=vec2(-w.y,w.x),u=vec2(dot(p,w),dot(p,z))+(vec2(nz2(p+13.,21.),nz2(p+31.,27.))-.5)*6.;vec2 ux=vec2(dot(gx,w),dot(gx,z))/6.,uy=vec2(dot(gy,w),dot(gy,z))/6.;
      vec4 r=mix(textureGrad(lsR,u/6.,ux,uy),textureGrad(lsR,u/7.7+.37,ux*.78,uy*.78),smoothstep(.40,.60,nz2(p+77.,29.)));rp=smoothstep(.20,.50,nz2(p,41.)*.62+nz(p+5.,11.)*.38)*(1.-smoothstep(.10,.55,lt))*smoothstep(.70,.90,n.y)*(co.z>1.5?smoothstep(.02,.06,co.y):1.);
      vec2 s=(r.rg-.5)*1.15*rp;s=w*s.x+z*s.y;n=normalize(vec3(n.x/max(n.y,.2)-s.x,1.,n.z/max(n.y,.2)-s.y));rh=mix(.6,r.b,rp);}}
  vec3 A=mud?vec3(.105,.073,.045)*(.60+.75*b):bC.w>2.5?desert_(wp.xz,dd)*(.96+.08*b):vec3(.80,.85,.90)*(.90+.14*b);
  if(sa){A*=.70+.30*smoothstep(.0,.42,rh)+.09*rh;/* freshly turned sand comes from below: darker, until the sun has dried it */A*=mix(vec3(1),vec3(.80,.775,.74),lt*(1.-smoothstep(25.,110.,la)))*mix(1.,.955,lt);if(dd<9.){float q=vn(wp.xz*230.)*.55+vn(wp.xz*520.+7.)*.45;A*=1.+(q-.5)*.34*(1.-smoothstep(2.5,9.,dd));}}else if(!mud)A*=mix(1.,.94,lt);
  float ro=mud?mix(.60,.34,fl?.45+.55*b:b*.5):bC.w>2.5?.95:.85;
  if(qual>.5&&bC.w<1.5){sA_=.5;sW_=vec3(.27,.34,.43);sC_=vec3(.62,.86,1.);nR_=n;}
  vec3 c=fogIt(shade(A,n,V,ro,0.,0.,fl?.86:mix(.74,1.,smoothstep(0.,.8,co.x)),wp),V,dd);o=vec4(clamp(c,vec3(0),vec3(6e4)),mk_(aS_,0.));}
#elif defined(GRS)
// the blades of map/grass.js. co: colour, ti: height on the blade, seen from above, how dark it is at the foot, dry. uv.x: from one edge to the other
void main(){float dd=length(eye-wp),fx_=max(length(vec2(dFdx(uv.x),dFdy(uv.x))),1e-4);vec3 V=(eye-wp)/max(dd,1e-3),n=normalize(wn);if(dot(n,V)<0.)n=-n;float y=ti.x,oc=mix(ti.z,1.,pow(clamp(y*1.12,0.,1.),1.5));// deep between the blades it is dark
  if(ti.w>1.5){// a flower: petals round a yellow middle
    float r_=length(uv),pe=dd>9.?.9:.60+.40*abs(cos(atan(uv.y,uv.x)*6.5));if(r_>pe)discard;vec3 A=r_<.30?(ti.w>3.5?vec3(.02,.015,.02):vec3(.62,.36,.03)):co.rgb*(.80+.20*r_);tt_=vec3(1.);mtF_=.5;vec3 c=fogIt(shade(A,normalize(n+vec3(0,.6,0)),V,.75,0.,.35,1.,wp),V,dd);o=vec4(clamp(c,vec3(0),vec3(6e4)),mk_(aS_,.04));return;}
  // far away many blades lie in one point: their light becomes that of the meadow
  vec3 gn=normalize(on);n=normalize(mix(n,gn,mix(.55,.97,co.w)));n=normalize(n+V*max(0.,mix(.10,.02,co.w)-dot(n,V)));
  // close by a leaf has a light line along its middle, fine veins and darker edges
  vec3 A=co.rgb;{float g_=smoothstep(1.2,3.5,1./fx_),m_=abs(uv.x);A*=1.+g_*(.15*(1.-smoothstep(0.,.20,m_))-.16*smoothstep(.55,1.,m_)+.05*sin(uv.x*19.)*smoothstep(9.,18.,1./fx_));}tt_=mix(vec3(1.),A/max(max(A.r,A.g),1e-4)*1.2,.8);float tr=.78*smoothstep(.22,.92,y)*(1.-.55*co.w);oc=mix(oc,1.,co.w*.45);
  if(snowy>0.){float k=snowy*smoothstep(.45,.95,y+(vn(wp.xz*5.)-.5)*.5)*(.35+.4*snA);A=mix(A,vec3(.80,.85,.90),k);}
  if(wet>0.){float l=dot(A,vec3(.3,.6,.1));A=mix(A,l*vec3(.80,1.10,.42),.50*wet*clamp(ti.w,0.,1.))*mix(1.,.74,wet);}
  mtF_=.16;vec3 c=fogIt(shade(A,n,V,mix(.82,.52,y*(1.-smoothstep(6.,18.,dd))),0.,tr,oc,wp),V,dd);o=vec4(clamp(c,vec3(0),vec3(6e4)),mk_(aS_,.04));}
#elif defined(FOL)
uniform float nrL;// 1 in the small pictures
void main(){int id=int(co.a*255.+.5)-1;bool pk=id>39,nd_=id==21||id==41,bk_=id==40||id==42;int ly=pk?id-40:id;vec2 uv_=id==41?clamp(uv,.002,.998):uv;vec4 a=texture(tA,vec3(uv_,ly),lb_);if(pk)a.rgb*=a.rgb;float dd=length(eye-wp),pd_=0.;vec3 fg_=cross(dFdx(wp),dFdy(wp));fg_*=(fg_.y<0.?-1.:1.)*inversesqrt(max(dot(fg_,fg_),1e-28));if(nd_&&snowy>0.&&qual>.5&&dd<70.)pd_=snowy*smoothstep(.34-.16*snA,.60-.16*snA,vn(wp.xz*2.3+wp.y*.7)*.40+vn(wp.xz*9.+wp.y*6.)*.14+fg_.y*.42)*step(0.,dot(fg_,eye-wp))*smoothstep(.10,.34,textureLod(tA,vec3(uv_,ly),id==41?5.5:4.5).a);{float av_=a.a+pd_*(.30+.25*snA);if(!nd_&&!bk_&&id!=22&&id!=43)av_*=mix(smoothstep(.03,.25,abs(dot(fg_,(eye-wp)/max(dd,.01)))),1.,smoothstep(45.,90.,dd));float cu_=pk?mix(.42,.22,smoothstep(8.,55.,dd)):mix(.45,.28,smoothstep(20.,90.,dd));/* how much of the pixel the leaf covers: over a few pictures its edge becomes soft */if(zU.y>.5&&nat_>.5?(av_-cu_)/clamp(fwidth(av_),.03,.6)+.5<.04+.92*fract(ign(gl_FragCoord.xy)+zU.y*.618034):av_<cu_)discard;}if((id==22||id==43)&&dd>1.){vec3 e_=(eye-wp)/dd;float u_=smoothstep(.40,.80,e_.y);if(u_>0.&&a.a*mix(1.,smoothstep(.06,.40,abs(dot(fg_,e_))),u_)<.24)discard;}if(dd<mix(1.2,6.5,nrL)&&ign(gl_FragCoord.xy)>smoothstep(mix(.45,4.,nrL),mix(1.2,6.5,nrL),dd))discard;
#ifdef PRE
  o=vec4(0);return;
#endif
  vec3 V=normalize(eye-wp),n=normalize(wn);
  // the length of the normal says how deep inside the crown this leaf hangs: .4 near the trunk, 1 outside
  float oc=clamp(length(wn)/length(nm[1]),.4,1.),nr=1.-smoothstep(25.,45.,dd),thk=nd_?.42:.85,tr=.75,sn_=0.;bool back=false;
  if(qual>.5){vec3 dx=dFdx(wp),dy=dFdy(wp);vec2 ux=dFdx(uv),uy=dFdy(uv);vec4 b=textureGrad(tB,vec3(uv_,ly),ux,uy);thk=bk_?0.:pk?.5:b.a;if(nr>0.){float de=ux.x*uy.y-ux.y*uy.x;vec3 T=dx*uy.y-dy*ux.y,B=dy*ux.x-dx*uy.x;float q=(de<0.?-1.:1.)*inversesqrt(max(max(dot(T,T),dot(B,B)),1e-24));T*=q;B*=q;back=dot(cross(T,B),V)<0.;vec2 e=(b.xy*2.-1.)*(back?-1.:1.);n=normalize(n+(T*e.x+B*e.y)*.85*nr);}}
  n=normalize(n+V*max(0.,.3-dot(n,V)));vec3 A=a.rgb*2.*pow(co.rgb,vec3(2.2));if(bk_){}else if(ti.a<0.){if(ti.g>0.)A=mix(A,dot(A,vec3(.32,.56,.12))*ti.rgb,-ti.a);}else A=mix(A,ti.rgb,ti.a);if(nd_)A*=mix(vec3(1),vec3(.84,.78,.66),nat_)*vec3(.84,.78,.74);else if(!bk_&&id!=22&&id!=43)A*=.86;if(wet>0.)A*=mix(1.,.74,wet);// a crown is no lighter than the meadow under it, and rain makes it as much darker as the grass (GRS above)
  if(id==21&&abs(uv.x-.512)+abs(uv.y-.3)<.0004){// the solid middle of far conifers: branches and gaps drawn as light and dark, with snow lying on them
    float w=wp.x+wp.z,b=vn(vec2(w*2.1,wp.y*3.1)),q=vn(vec2(w*7.+3.,wp.y*9.));A*=mix(.22,.95,smoothstep(.25,.75,b*.62+q*.38));if(snowy>0.)A=mix(A,vec3(.74,.79,.85),snowy*.8*smoothstep(.46,.6,b*.6+q*.4));}
  else if(snowy>0.&&id!=22){vec3 g=fg_;float k=smoothstep(.40-.17*snA,.62-.17*snA,vn(wp.xz*1.7+wp.y*.8)*.42+vn(wp.xz*7.+wp.y*5.)*.16+g.y*.42)*mix((.18+.22*snA)*(nd_?.95:1.),1.,step(0.,dot(g,V)))*skyVis(wp,n);k=max(k,pd_*.94);n=normalize(mix(n,g,pd_*.6));A=mix(A,vec3(.80,.85,.90),k*snowy);sn_=k*snowy;}
  // light through leaves: clearer in colour than what they throw back, none through veins and twigs, little deep inside. Grass: only its upper half
  {vec3 g=A/max(max(A.r,A.g),max(A.b,1e-4));tt_=mix(vec3(1.),g*1.22,.85);tr=1.02*thk*(id==22?smoothstep(.30,.85,uv.y):id==43?.7:1.)*mix(oc*oc,1.,.12);if(qual<.5)tr=.75*oc;if(bk_)tr=0.;}
  if(sn_>.05&&qual>1.5&&dd<50.){sA_=.5*sn_;sW_=vec3(.27,.34,.43);nR_=n;tt_=mix(tt_,vec3(.92,1.,1.06),sn_);tr=mix(tr,.28*oc,sn_);}// thin snow on twigs glows a little against the sun
  float ro=mix(.86,id==20?back?.80:.45:bk_?.84:nd_?.60:.62,nr);mtF_=qual<.5?.35:nd_?.16:bk_?.5:mix(.28,.60,nr);
  vec3 c=fogIt(shade(A,n,V,ro,0.,tr,oc,wp),V,dd);o=vec4(clamp(c,vec3(0),vec3(6e4)),mk_(aS_,.04));}
#elif defined(LINK)
// woven wire: diamonds 6 cm wide. Each wire is round, goes over one and under the next, and is zinc grey with a little rust and dirt low down.
// Where a diamond is smaller than a pixel only its mean density is left, so nothing flickers
void main(){float dd=length(eye-wp);vec3 V=(eye-wp)/dd;vec2 q=uv/.062;q.y+=.05*sin(uv.x*3.1);float w=max(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y))));vec2 g=vec2(q.x+q.y,q.x-q.y),c=fract(g)-.5,i=floor(g);float r=max(.029,min(w*.50,.10)),k=smoothstep(.30,.85,w),a1=1.-smoothstep(r-w*.5,r+w*.5,abs(c.x)),a2=1.-smoothstep(r-w*.5,r+w*.5,abs(c.y));
  float al=mix(max(a1,a2)*mix(1.,min(1.,.029/r*1.25),.80),.085,k)*mix(1.,.62,smoothstep(8.,55.,dd));if(al<ign(gl_FragCoord.xy)*.90+.05)discard;
  // which of the two lies in front here
  float up=mod(i.x+i.y,2.)<.5?1.:-1.;bool one=a1>.5&&(a2<.5||up>0.);float e=clamp((one?c.x:c.y)/r,-1.,1.),o_=one?abs(c.y):abs(c.x);bool und=one?up<0.:up>0.;
  vec3 dx=dFdx(wp),dy=dFdy(wp);vec2 ux=dFdx(uv),uy=dFdy(uv);vec3 X=dx*uy.y-dy*ux.y,Y=dy*ux.x-dx*uy.x;float de=sign(ux.x*uy.y-ux.y*uy.x+1e-12);X=normalize(X*de+1e-9);Y=normalize(Y*de+1e-9);vec3 F=normalize(cross(X,Y));if(dot(F,V)<0.)F=-F;
  vec3 A_=normalize(one?X+Y:X-Y),n=normalize(mix(normalize(A_*e+F*sqrt(max(1.-e*e,.02))),normalize(F+vec3(0,.45,0)),k));
  float d=vn(uv*vec2(1.7,1.1)+wp.xz*.3)*.6+vn(uv*7.+3.)*.4,ru=smoothstep(.62,.80,d)*.55,di=(1.-smoothstep(.05,.55,uv.y))*.5;vec3 a=mix(vec3(.23,.245,.25)*(.82+.36*d),vec3(.20,.105,.055),ru);a=mix(a,vec3(.16,.135,.10),di);
  float oc=und&&k<1.?mix(.45,1.,smoothstep(r,r*3.2,o_)):1.;vec3 c_=shade(a,n,V,mix(.58,.80,max(ru,di)),mix(.35,.05,max(ru,di)),0.,mix(oc,.9,k),wp);c_=fogIt(c_,V,dd);o=vec4(clamp(c_,vec3(0),vec3(6e4)),mk_(aS_,0.));}
#else
const vec4 SS[24]=vec4[24](${MATERIALS.map(m=>'vec4('+[m.sss||0,m.wrap||0,(m.thick||0)/100,0].map(v=>v.toFixed(4))+')')});const vec3 SC[24]=vec3[24](${MATERIALS.map(m=>'vec3('+(m.sssColor||[1,1,1]).map(v=>v.toFixed(3))+')')});
// RELIEF THAT WAS BUILT, not painted: the slope of a line and of a row of round heads. u: metres from the line, v: metres along it
float ditch(float u,float w){u/=w;return u*exp(1.-u*u);}
vec2 head(vec2 q,float r){q/=r;return -q*exp(1.-dot(q,q));}
float line(float x,float s,float o){return (fract(x/s+o)-.5)*s;}
const float TS[24]=float[24](${MATERIALS.map(m=>m.size.toFixed(4))});
flat in vec4 xm;flat in vec2 xo;// how the picture is turned on this side of the thing
uniform vec4 tsX[8],hM[10],hP[3];uniform sampler2DArray meT;uniform sampler2DArray dT;// fine relief: 0 brushed metal, 1 cast metal, 2 woven cloth, 3 mineral grain
// a picture can be laid on from three sides. 0: from the side, 1: from above, 2: from the front
vec2 pick(int x,vec3 v){return x==1?v.xz:x==0?v.zy:v.xy;}
void axes(int x,out vec3 T,out vec3 B){T=x==0?vec3(0,0,1):vec3(1,0,0);B=x==1?vec3(0,0,1):vec3(0,1,0);}
// noise on a wall, k: how much it is squeezed along and up. Round walls pass from one side to the other without a seam
vec4 wall(vec3 Q,vec3 m,vec2 k,float s){float w=smoothstep(.15,.85,m.x*m.x/max(m.x*m.x+m.z*m.z,1e-4));vec4 r=vec4(0);if(w<1.)r+=(1.-w)*nz4(Q.xy*k,s);if(w>0.)r+=w*nz4(Q.zy*k+17.,s);return r;}
// colours of the paint on weapons: 1 snow, 2 forest, 3 autumn, 4 desert, 5 rain and storm, 6 night
vec3 gunC(int k,int i){
  if(k==1)return i==0?vec3(.66,.69,.72):i==1?vec3(.74,.76,.78):i==2?vec3(.36,.39,.42):vec3(.20,.18,.155);
  if(k==2)return i==0?vec3(.085,.115,.040):i==1?vec3(.155,.180,.070):i==2?vec3(.105,.072,.038):vec3(.026,.032,.017);
  if(k==3)return i==0?vec3(.215,.130,.046):i==1?vec3(.300,.190,.075):i==2?vec3(.150,.055,.022):vec3(.050,.036,.018);
  if(k==4)return i==0?vec3(.450,.345,.205):i==1?vec3(.540,.435,.280):i==2?vec3(.275,.185,.100):vec3(.150,.108,.062);
  if(k==5)return i==0?vec3(.060,.075,.045):i==1?vec3(.100,.110,.075):i==2?vec3(.062,.050,.034):vec3(.022,.026,.022);
  return i==0?vec3(.026,.031,.038):i==1?vec3(.045,.052,.060):i==2?vec3(.034,.036,.030):vec3(.011,.012,.015);}
// the fine grain of the camera's skin: thin, soft wrinkles that run at a slant
float lea_(vec2 p){p=mat2(.82,.57,-.57,.82)*p;p+=(vec2(vn(p*.8),vn(p*.8+7.3))-.5)*1.3;p.x*=.62;float a=vn(p),b=vn(p*2.1+4.7);return (1.-abs(a*2.-1.))*.62+b*.38;}
uniform sampler2D lwT;uniform mat3 lwC,lwG;uniform vec4 lwK;
// the world as a lens mirrors it: the small picture of what lies behind you, beside it the plain colours of sky and land
vec3 lsky(vec3 d){vec3 s=mix(fogC,zen,smoothstep(.02,.65,d.y));return mix(gndC*.55+fogC*.10,s,smoothstep(-.12,.10,d.y));}
// the small picture ends somewhere: beyond its edge it goes on softer and softer, so there is no line in the glass where it stops. It is never brighter than the air of this moment allows
vec3 lworld(vec3 d,float b){if(lwK.x<.5)return lsky(d);vec3 k=lwC*d;vec2 u=k.xy/(max(-k.z,.16)*lwK.yz);float e=max(abs(u.x),abs(u.y));u=clamp(u,-.95,.95);const vec3 L_=vec3(.3,.59,.11);vec3 c=min(textureLod(lwT,u*.5+.5,.7+b+(4.5-b)*smoothstep(.70,1.6,e)).rgb,vec3(30.));float av=dot(textureLod(lwT,vec2(.5),9.).rgb,L_),rf=max(dot(fogC,L_),max(dot(zen,L_),dot(gndC,L_)*.5));return c*min(1.,2.2*rf/max(av,1e-5));}
// the cross deep inside: thin lines, thick posts outside, small marks. q: -1 to 1 over the bright spot, w: width of a point
float lcross(vec2 q,float w){vec2 a=abs(q);float t=.016+w*.5,p=.050+w*.5,l=max((1.-smoothstep(t,t+w,a.x))*step(a.y,.96),(1.-smoothstep(t,t+w,a.y))*step(a.x,.96)),s=max((1.-smoothstep(p,p+w,a.x))*smoothstep(.50-w,.50+w,a.y),(1.-smoothstep(p,p+w,a.y))*smoothstep(.50-w,.50+w,a.x));vec2 m=abs(fract(q*8.+.5)-.5)/8.;float d=max((1.-smoothstep(.022,.022+w,length(vec2(q.x,m.y))))*step(a.y,.46),(1.-smoothstep(.022,.022+w,length(vec2(m.x,q.y))))*step(a.x,.46));return max(max(l*.9,s),d*.9);}
// COATED GLASS: dark blue, clear, and on it the soft curved lights that the lenses inside throw back: a bright crescent on one side, a wide pale one on the other, both with one clean and one melting edge. They slide against each
// other when the weapon moves. What stands behind you is only a breath of light and dark in it, never a picture
float bow_(vec2 e,vec2 o,float R,float w,float b){float l=length(e-o);return smoothstep(R-w,R+w,l)*exp(-max(l-R,0.)*b);}
// germanium, the glass of thermal scopes: no light goes through it, its thin film shimmers from green over gold to violet and turns with every move; in it the dark ring of the sensor and the arcs of the inner lenses
float thl_=0.;
vec3 germ_(vec3 V,vec3 on_,vec3 wn_,float px){vec2 e=on_.xy/max(abs(on_.z),.3)/.26;float r=length(e),w=clamp(px/.017,.006,.5);vec3 n=normalize(wn_),ax=lwG[2],r1=reflect(-V,n);vec3 v=vec3(dot(V,lwG[0]),dot(V,lwG[1]),dot(V,ax));vec2 t=clamp(v.xy/max(v.z,.25),-1.2,1.2);
 vec3 sk=zen*.45+fogC*.40+skyC*.15;float li=dot(sk,vec3(.25,.55,.20)),ph=.46*r*r+.30*dot(e,vec2(-.35,.85))+.34*(1.-clamp(dot(n,V),0.,1.))+.22*t.x+.16*t.y;
 vec3 film=.5+.5*cos(6.2832*(vec3(.04,.36,.66)+ph));film=mix(film,vec3(.38,.86,.74),.28);float g=smoothstep(-.9,.9,e.y+.35*e.x);
 vec3 o=li*vec3(.016,.020,.028)+li*film*(.12+.50*g)*(.55+.45*smoothstep(.1,.85,r))+lworld(r1,3.6)*film*.16;
 float q=length(e-vec2(-.10,-.06)-t*.32);o*=1.-.70*(1.-smoothstep(.40,.45+w,q));o+=li*film*.22*exp(-(q-.47)*(q-.47)*900.);
 o+=li*(film*.34*bow_(e,vec2(.44,-.20)+t*.30,1.03,.016+w,3.)+mix(film,vec3(.8),.4)*.20*bow_(e,vec2(-.58,.52)-t*.20,1.12,.02+w,2.2));
 {vec2 p=(e-vec2(.30,.46)-t*.16)*mat2(.9,.43,-.43,.9)/vec2(.19,.08);o+=li*vec3(.9,1.,.96)*.42*exp(-dot(p,p)*1.3);}
 return o*(1.-.75*smoothstep(.80,1.03,r));}
vec3 lens_(vec3 c0,vec3 V,vec3 on_,vec3 wn_,float px){if(thl_>.5)return germ_(V,on_,wn_,px)+c0*.05;bool oc=on_.z<0.;vec2 e=on_.xy/max(abs(on_.z),.3)/.26;float r=length(e),w=clamp(px/.017,.006,.5);vec3 n=normalize(wn_),ax=lwG[2]*(oc?-1.:1.),r1=reflect(-V,n);
 float fr=pow(1.-clamp(dot(n,V),0.,1.),4.);vec3 v=vec3(dot(V,lwG[0]),dot(V,lwG[1]),dot(V,ax));vec2 t=clamp(v.xy/max(v.z,.25),-1.2,1.2);
 // how bright the sky over you is: all lights in the glass come from it
 vec3 sk=zen*.45+fogC*.40+skyC*.15;float li=dot(sk,vec3(.25,.55,.20));
 // the body of the glass: nearly black blue in the depth, lighter above
 float up=smoothstep(-.95,1.05,e.y+.35*e.x);vec3 o=li*mix(vec3(.018,.036,.085),vec3(.085,.165,.34),up*up*.8+.2*up)*(.70+.30*smoothstep(.15,.95,r));
 o+=lworld(r1,3.6)*vec3(.16,.27,.46)*(.20+fr*.7);
 float s1=bow_(e,vec2(.46,-.16)+t*.34,1.02,.016+w,3.2),s2=bow_(e,vec2(-.62,.50)-t*.22,1.10,.020+w,2.1),s3=bow_(e,vec2(.10,.70)+t*.55,1.30,.05+w,2.6);
 o+=li*(vec3(.34,.52,.86)*s1*.62+vec3(.24,.40,.74)*s2*.50+vec3(.30,.30,.62)*s3*.20);
 // the coating: a trace of violet on one rim, of green on the other
 o+=li*.10*smoothstep(.60,.98,r)*mix(vec3(.55,.20,.75),vec3(.15,.60,.45),smoothstep(-.7,.7,e.x-e.y*.4));
 // a small soft window of light
 {vec2 q=(e-vec2(-.34,.44)-t*.18)*mat2(.88,.47,-.47,.88)/vec2(.20,.085);o+=li*vec3(.75,.88,1.)*.38*exp(-dot(q,q)*1.3);}
 if(oc){vec2 p=-t*1.15;float l=length(p);p*=min(1.,.50/max(l,1e-3));vec2 q=(e-p)/.46;float k=1.-smoothstep(.15,1.15,length(q)),z=w*2.2;vec3 f=lsky(normalize(-ax+lwG[0]*q.x*.10+lwG[1]*q.y*.10));
  // the light that comes through from the front, without an edge, and in it the cross or the glowing dot
  if(lwK.w>.5){float d=length(q);o+=f*vec3(.10,.14,.20)*k;o=mix(o,vec3(1.7,.07,.03)*(.35+li),1.-smoothstep(.050,.062+z,d));o+=vec3(.55,.03,.01)*(.2+li)*exp(-d*d*90.)*.5;}
  else o=mix(o,f*vec3(.34,.42,.52)*mix(1.,.10,lcross(q,z)),k*.62);}
 // the shade of the rim on the glass
 o*=1.-.72*smoothstep(.80,1.03,r);return o+c0*.22;}
void main(){int id=int(co.a*255.+.5)-1;bool ins=id>=64&&id<128,raw=id>=128;id&=id<0?-1:63;bool gel=raw;if(ti.a<-.5&&ti.r!=0.&&on.z*ti.r<.5)raw=true;bool hull=id==24,dk=id==29,tk=id==25||dk,wo=id==30,gw=id==31,gs=id==32,mc=id==33,cvs=id==34,flg=id==35,ln_=id==36;/* the camera (weapons/camera-body.js): its leather, and the fleece of the gloves that hold it */bool lth=flg&&uv.x>2.,flc=flg&&raw&&!lth;if(lth||flc)flg=false;if(ln_){if(lwK.w>1.5)discard;id=13;}if(cvs||flg||flc)id=10;if(lth)id=12;if(gw)id=12;if(gs)id=13;if(mc)id=9;int jet=id>25&&id<29?id-25:0;if(hull||tk||wo||jet>0)id=0;int ex=0;if(id>47){ex=id>55?2:1;id=24+(id&7);}/* pictures added in the builder (textures/object-textures.js): 1 in their own colours, 2 tinted */vec3 a=pow(co.rgb,vec3(2.2)),V=normalize(eye-wp);float dd=length(eye-wp);
  // a model of your own (characters/own-character.js): its own pictures, laid on by its own coordinates
  if(id>36&&id<47){int k_=id-37;vec4 f_=hM[k_];vec4 b_=texture(meT,vec3(uv,k_*3));if(b_.a<f_.w)discard;vec3 q_=texture(meT,vec3(uv,k_*3+2)).rgb,m_=texture(meT,vec3(uv,k_*3+1)).xyz*2.-1.,A_=(f_.z>1.5?vec3(1):a)*pow(b_.rgb,vec3(2.2)),n=normalize(wn);if(!gl_FrontFacing)n=-n;
    if(qual>.5){vec3 dx=dFdx(wp),dy=dFdy(wp);vec2 ux=dFdx(uv),uy=dFdy(uv);float de=ux.x*uy.y-ux.y*uy.x;vec3 T_=(dx*uy.y-dy*ux.y)*sign(de),B_=(dy*ux.x-dx*uy.x)*sign(de);float s_=inversesqrt(max(max(dot(T_,T_),dot(B_,B_)),1e-24));n=normalize(T_*s_*m_.x-B_*s_*m_.y+n*max(m_.z,.05));}
    n=normalize(n+V*max(0.,.05-dot(n,V)));float ro_=clamp(f_.x*q_.g,.06,1.),me_=clamp(f_.y*q_.b,0.,1.);nzP=max(length(dFdx(wp)),length(dFdy(wp)));if(wet>0.){float w_=wet*skyVis(wp,n)*(1.-me_);A_*=mix(1.,.72,w_);ro_=mix(ro_,.42,w_*.7);}
    vec3 c_=fogIt(shade(A_,n,V,ro_,me_,0.,mix(1.,q_.r,.85),wp),V,dd);o=vec4(clamp(c_,vec3(0),vec3(6e4)),mk_(aS_,0.));return;}
  vec3 an=abs(on),n=normalize(wn),Nf=n,ox=dFdx(op),oy=dFdy(op),fw_=fwidth(on),T,Bt;nzP=max(length(dFdx(wp)),length(dFdy(wp)));int x1=an.y>an.x&&an.y>an.z?1:an.x>an.z?0:2,x2=x1;vec2 t=pick(x1,op),gx=pick(x1,ox)*exp2(lb_),gy=pick(x1,oy)*exp2(lb_);axes(x1,T,Bt);
  bool hi=qual>.5,veh=ti.a<-.05&&ti.a>-.2,fix=ti.a<-.01&&!veh;// fix: a building or another thing that stands still
  // round things: near the border between two sides (15 degrees wide) both pictures are mixed. Flat faces, planks and corrugated iron keep one
  float w2=0.;if(hi&&id>=0&&id!=3&&id!=5&&fw_.x+fw_.y+fw_.z>2e-4){int q=(x1+1)%3,r=(x1+2)%3;x2=an[q]>an[r]?q:r;w2=.5*(1.-smoothstep(0.,.185,an[x1]-an[x2]));}
  if(id<0){// a lamp behind its cover: brightest near the bulb, a little less towards the edges. Warm and coloured covers only, not screens
    float e=pow(max(dot(n,V),0.),1.6),k=step(a.b,a.r*.92)*step(.18,max(a.r,a.g))+step(a.r,a.g*.5)*step(a.b,a.g*.6);if(hi&&k>0.)a=mix(a*mix(.62,1.18,e),vec3(dot(a,vec3(.33)))*1.5,.22*e*e);o=vec4(fogIt(mix(a,ti.rgb,max(ti.a,0.))*5.5,V,dd),0);return;}
  float s=ex>0?tsX[id-24].w:TS[min(id,23)];if(id==0&&length(op)<1.2)s=.7;mat2 X_=mat2(xm.x,xm.z,xm.y,xm.w);vec2 t_=X_*t+xo,gX=X_*gx,gY=X_*gy;float xs=max(length(xm.xy),1e-4);vec3 Tw=nm*((T*xm.x+Bt*xm.y)/xs),Bw=nm*((T*xm.z+Bt*xm.w)/xs);float lT=length(Tw),lB=length(Bw),cv=0.,mud=0.;Tw/=lT;Bw/=lB;vec2 pz=t_/s,g1=gX/s,g2=gY/s;
  // real depth: joints between planks and shingles, cracks in concrete, stones
  float dp=!fix||gel||ins&&id!=3?0.:id==3?.01:id==6?.02:id==2?.01:id==7&&dot(a,vec3(1))>.12?.06:0.,far_=qual>1.5?1.-smoothstep(8.,12.,dd):1.-smoothstep(4.,6.,dd);
  if(hi&&dp>0.&&far_>0.){vec3 vT=V-Nf*dot(V,Nf),lt_=sunD-Nf*dot(sunD,Nf);pz+=dig(float(id),pz,g1,g2,vec3(dot(vT,Tw)/lT,dot(vT,Bw)/lB,dot(V,Nf)),vec3(dot(lt_,Tw)/lT,dot(lt_,Bw)/lB,dot(sunD,Nf)),dp/s*far_*(1.-2.*w2),gS_);}
  vec4 A=textureGrad(tA,vec3(pz,id),g1,g2),B=textureGrad(tB,vec3(pz,id),g1,g2);vec2 b=B.xy*2.-1.,b2=vec2(0);vec3 T2=vec3(0),B2=T2;
  if(hi&&dd<40.&&(id==2||id==3||id==6||id==7||id==8))cv=low_(float(id),pz,g1,g2,A.a)*(id==8?.7:.5)*(1.-smoothstep(15.,40.,dd));
  if(w2>0.){axes(x2,T2,B2);{vec3 a_=T2*xm.x+B2*xm.y;B2=normalize(nm*(T2*xm.z+B2*xm.w));T2=normalize(nm*a_);}vec2 p=(X_*pick(x2,op)+xo)/s,u=X_*pick(x2,ox)/s,v=X_*pick(x2,oy)/s;vec4 A2=textureGrad(tA,vec3(p,id),u,v),D=textureGrad(tB,vec3(p,id),u,v);b2=D.xy*2.-1.;A=mix(A,A2,w2);B.zw=mix(B.zw,D.zw,w2);}
  if(ex>0){A.rgb=pow(A.rgb,vec3(2.2));if(ex>1)A.rgb=vec3(dot(A.rgb,vec3(.21,.72,.07))/max(2.*tsX[id-24].x,.02));}
  float bk=mix(1.,.6,smoothstep(12.,60.,dd));if(uv.x>2.&&(id==12||id==13||id==4||id==0))bk*=.14;if(gel&&id<9){A.rgb=mix(A.rgb,vec3(.5),.9);bk*=.08;}
  if(hull){vec2 h=vec2(op.z*1.25+op.x*.45+op.y*.35,op.y*.95+abs(op.x)*.8);float q=vn(h+vec2(3.7,1.3))*.66+vn(h*2.1+7.)*.34;a=mix(a,vec3(.335,.35,.29),smoothstep(.50,.525,q));A.rgb=mix(vec3(.5),A.rgb,.3);bk*=.4;}
  // fighters: two or three tones with soft edges above, pale blue below, thin seams between the panels
  if(jet>0){vec2 h=vec2(op.z*.42+op.x*.13,abs(op.y)*.42+op.x*.40);float q=vn(h*1.25+vec2(2.3,8.1))*.7+vn(h*2.9+4.)*.3,r=vn(h.yx*1.4+vec2(9.7,1.9))*.72+vn(h*3.1+15.)*.28;vec3 u=a;if(jet==1){u=mix(u,vec3(.030,.135,.165),smoothstep(.47,.50,q));u=mix(u,vec3(.30,.56,.55),smoothstep(.60,.63,r));}else if(jet==2){u=mix(u,vec3(.085,.125,.175),smoothstep(.48,.51,q));u=mix(u,vec3(.36,.46,.54),smoothstep(.61,.64,r));}else{u=mix(u,vec3(.255,.40,.52),smoothstep(.50,.53,q));u=mix(u,vec3(.66,.70,.70),smoothstep(.58,.61,r));}
    a=mix(u,jet==1?vec3(.36,.53,.60):vec3(.47,.57,.64),(1.-smoothstep(-.38,-.12,on.y)));vec2 g=abs(fract(vec2(op.z/1.55,op.x/1.7)+.31)-.5),w=vec2(fwidth(op.z)/1.55,fwidth(op.x)/1.7)+.005;float l=max((1.-smoothstep(.5,1.6,(.5-g.x)/w.x*1.))*.9,(1.-smoothstep(.5,1.6,(.5-g.y)/w.y))*step(.5,an.y)*.8);a*=1.-.24*l*(1.-smoothstep(25.,70.,dd));A.rgb=mix(vec3(.5),A.rgb,.22);bk*=.12;}
  if(tk){vec2 h=vec2(op.z*1.05+op.x*.5,op.x*.9+op.y*1.2);float q=vn(h+vec2(5.1,2.7))*.68+vn(h*2.4+3.)*.32,r=vn(h.yx*1.1+vec2(11.3,7.9))*.7+vn(h*2.7+19.)*.3;a=mix(a,dk?vec3(.092,.115,.118):vec3(.47,.41,.27),smoothstep(dk?.50:.565,dk?.53:.585,q));a=mix(a,dk?vec3(.030,.037,.033):vec3(.040,.046,.056),smoothstep(dk?.57:.60,dk?.60:.62,r));A.rgb=mix(vec3(.5),A.rgb,.5);bk*=.6;a*=mix(vec3(.62,.55,.45),vec3(1),smoothstep(.1,1.,op.y+(vn(op.xz*2.)-.5)*.5));}
  // worn green: patches that faded bluish or yellowish, rain streaks, and mud that climbs up from the tracks
  if(wo){vec2 h=vec2(op.z*.9+op.x*.55,op.x*.8+op.y*1.1);float q=vn(h*1.1+vec2(3.1,8.7))*.62+vn(h*2.7+5.)*.38,r=vn(h.yx*1.3+vec2(17.3,2.9))*.6+vn(h*3.4+11.)*.4;a=mix(a,a*vec3(.74,.86,.84),smoothstep(.40,.66,q));a=mix(a,a*vec3(1.36,1.22,.92),smoothstep(.46,.70,r)*(.35+.65*max(on.y,0.)));
    if(an.y<.75){float k=vn(vec2(t.x*17.,t.y*1.7+3.))*.6+vn(vec2(t.x*41.,t.y*3.1))*.4;a*=1.-.34*smoothstep(.52,.8,k);}float e=op.y+(vn(op.xz*1.5+op.y*.8+4.)-.5)*.75+(vn(t*7.)-.5)*.22,k=(1.-smoothstep(.52,1.22,e));a=mix(a,vec3(.098,.070,.047)*(.70+.6*vn(t*11.)),k*.84);a=mix(a,vec3(.24,.19,.125),.16*smoothstep(.45,.8,vn(op.xz*2.3+7.))*max(on.y,0.));mud=k*.84;A.rgb=mix(vec3(.5),A.rgb,.55);bk*=.65;}
  // wood of a gun: long grain, darker figure, fine pores. Blued steel: rubbed bright on the edges, with light scratches
  float gr=0.;if(gw){float c=op.y+op.x*.55,f=1.-smoothstep(2.5,9.,dd),w=vn(vec2(op.z*5.+2.,c*13.)),r=.5+.5*sin((c*46.+w*3.4+op.z*2.2)*6.283),g=vn(vec2(op.z*7.+7.,c*230.+w*22.))*.5+vn(vec2(op.z*13.,c*620.+w*40.))*.3+vn(vec2(op.z*24.+5.,c*1700.+w*60.))*.2,p=vn(vec2(op.z*70.,c*2900.));a*=mix(vec3(1),mix(vec3(.50,.36,.28),vec3(1.34,1.30,1.22),smoothstep(.16,.86,g*.72+r*.28)),.35+.65*f);a*=1.-.26*f*smoothstep(.62,.9,p);a*=.82+.36*vn(vec2(op.z*13.,c*17.)+4.);A.rgb=mix(vec3(.5),A.rgb,.25);bk*=.25;gr=.34+.2*(1.-g);}
  if(gs){float e=smoothstep(.03,.22,1.-max(an.x,max(an.y,an.z))),q=vn(t*46.+3.)*.6+vn(t*131.)*.4,l=vn(vec2(t.x*24.,t.y*330.)+9.),k=clamp(e*smoothstep(.40,.72,q)*.62+smoothstep(.77,.9,l)*smoothstep(.45,.7,vn(t*19.))*.3,0.,1.)*(1.-smoothstep(4.,14.,dd));a=mix(a,vec3(.27,.275,.28),k);gr=.40-.12*k+.12*(q-.5);}
  bool age=hi&&(fix||veh)&&id<6&&!ins&&!gel;float me=B.w,ro=B.z,am_=age?open1(wp,Nf):1.;vec3 a0=a;a*=A.rgb*2.;if((id==1||id==2)&&!age){float g=vn(t*1.3)*.6+vn(t*4.1)*.4;a*=mix(vec3(.60,.55,.48),vec3(1),smoothstep(-.1,.95,op.y+g*.7-.2));a*=1.-.16*smoothstep(.45,.8,vn(vec2(t.x*5.,t.y*.35)))*step(an.y,.5);}
  // bare metal: chips in the paint show steel (or old rust, which never shines). Fighters are too well kept for it, other army paint has few
  if(id==0){float c=gel||gw||jet>0||!(fix||veh)?0.:me;if(c>0.)c*=step(veh||hull||tk||wo?.60:.47,vn(op.xz*1.1+op.y*.9+3.));ro=mix(ro,max(ro,.6),me-c);me=c*(1.-mud);a=mix(a,min(vec3(.34,.335,.325),a0*1.6+.07)*(.8+.4*A.g),me);me*=.75;ro=mix(ro,.9,mud);}
  else if(id==5){float r=ins?0.:1.-smoothstep(.05,.12,a0.r-a0.b),u=smoothstep(.3,.7,Nf.y);a=mix(a,a0*.75,(1.-me)*u*.5)*mix(.78,1.,r);me*=r*.35;}else if(gw)me=0.;else if(id==4||id==13){a*=mix(.55,1.,me);if(id==13){float r=1.-smoothstep(.03,.08,max(a0.r,max(a0.g,a0.b))-min(a0.r,min(a0.g,a0.b)));a*=mix(.75,1.,r);me*=r;}}// coloured gun parts are painted
  // black finish on a weapon is never as dark as a hole
  if(uv.x>2.&&(id==13||id==12||id==4))a+=(lth?.006:.016)*smoothstep(.0009,.0030,max(a.r,max(a.g,a.b)))*(1.-smoothstep(.02,.09,max(a.r,max(a.g,a.b))));
  if(gr>0.)ro=gr;
  // USE of a weapon, shown by shine alone: edges worn bright, grips and magazines polished by hands, dust and old oil in gaps, soot at the muzzle
  bool wpn=uv.x>2.;float cu=length(fw_)/max(length(fwidth(op)),1e-5);// how sharply the shape bends here, per metre
  if(hi&&wpn){float use=max(uv.x-4.,0.),soot=max(4.-uv.x,0.),px=length(gx),near_=1.-smoothstep(4.,12.,dd),k=smoothstep(.40,.70,vn(t*38.+5.)*.6+vn(t*110.)*.4);bool steel=id==13||id==4||id==0;
    if(gw||id==3)ro=mix(mix(.40,.55,k),.72,smoothstep(.60,.85,vn(t*vec2(90.,1400.)))*near_);
    if(steel){float e=smoothstep(110.,330.,cu)*(1.-smoothstep(.0008,.003,px));ro=mix(ro,.22+.08*k,e*(.45+.55*k)*near_);}
    ro-=.10*use*near_*(id==9||id==10?0.:1.);ro=mix(ro,.62+.08*k,smoothstep(.22,.55,uv.y)*.85);
    if(steel&&ro<.5&&dd<2.){vec2 g=t/.055,f=floor(g),q=fract(g)-.5-(vec2(h2(f+3.1),h2(f+7.7))-.5)*.5;q*=.055;q=mat2(.8,.6,-.6,.8)*q*vec2(1.,.72);float l=length(q),p=step(.74,h2(f+11.3))*(1.-smoothstep(.005,.0085,l))*(1.-smoothstep(.00012,.0004,px));ro+=.09*p*(.4+.6*smoothstep(-.3,.6,sin(l*11000.+vn(q*420.)*5.)));}
    ro=mix(ro,.80,soot);me*=1.-.7*soot;}
  if(age)// AGE: 60 parts of 100 on buildings, 25 on vehicles. Buildings by the place in the world, vehicles by their own, so nothing slides when they drive
  {bool spn=fix&&dot(op-wp,op-wp)<1e-4;float K=veh?.25:spn?.85:.6,y=spn?9.:op.y,up=smoothstep(.55,.85,abs(Nf.y)),px=nzP;bool U=up>.5;vec3 Q=veh?op:wp;vec4 m1=U?nz4(Q.xz,9.):wall(Q,Nf,vec2(1),9.),m2=U?nz4(Q.xz+5.,1.7):wall(Q+5.,Nf,vec2(1),1.7);float df=1.-(1.-smoothstep(.0,.55,y+(m2.r-.5)*.55))*(1.-up);
    if(id==1||id==2){float st=U?0.:smoothstep(.50,.70,wall(Q,Nf,vec2(1.,.07),.9).r)*smoothstep(.30,.60,m1.g+.1);
      a*=1.+K*.9*(m1.r-.5);a=mix(a,vec3(dot(a,vec3(.33)))*vec3(1.10,1.09,1.06),K*.55*smoothstep(.48,.70,m1.r));// patches that faded
      a*=1.-K*.42*st;a*=mix(vec3(.52,.48,.40),vec3(1),mix(1.,df,min(K*1.5,1.)));ro=mix(ro,.95,(1.-df)*K);// streaks of rain, damp and dirt near the ground
      if(spn&&!U){float d1=wall(Q+31.,Nf,vec2(1.,.030),.52).r,d2=wall(Q+3.,Nf,vec2(.45,.16),2.6).g,d3=wall(Q+57.,Nf,vec2(1.,.045),.21).r,dr=smoothstep(.50,.72,d1*.72+d3*.28)*smoothstep(.34,.62,d2);a*=1.-.52*dr;ro=mix(ro,.72,dr*.6);/* pale lime that has run out of joints */a=mix(a,a0*1.12,.45*smoothstep(.66,.80,d3)*smoothstep(.60,.42,d2));}else if(spn)a*=1.-.22*smoothstep(.42,.70,m2.r);
      vec4 m5=U?nz4(Q.zx+2.,.7):wall(Q+7.,Nf,vec2(1),.7);float cr=(1.-smoothstep(.001,.0065,abs(m2.r-.5+(m5.a-.5)*.012)))*smoothstep(.50,.62,m5.g)*smoothstep(.48,.62,m1.g)*(1.-smoothstep(.003,.012,px));a*=1.-K*.7*cr;
      float ch=smoothstep(.77,.79,m2.g+(m2.a-.5)*.22+(wall(Q+2.,Nf,vec2(1),.35).r-.5)*.16)*smoothstep(.48,.62,m1.g)*(1.-up);a=mix(a,(id==1?vec3(.245,.215,.18):a*.72)*(.75+.5*m2.a),ch*K*1.4);ro=mix(ro,.95,ch);}
    else if(id==0||id==5){// rust starts at the lower edges and runs down
      vec4 m3=U?nz4(Q.xz+9.,.55):wall(Q+9.,Nf,vec2(1),.55),m4=U?m2:wall(Q+3.,Nf,vec2(1.,.13),.75);float r=(m4.r-.5)*1.1+(m3.r-.5)*.55+(m1.r-.5)*.8+(1.-df)*.20+(1.-smoothstep(.0,1.6,y))*.07*(1.-up)-(.74-.55*K)-(1.-am_)*.35-(id==5?.14*up:.07+.6*up)-(veh?.10:0.),ru=smoothstep(.0,.07,r+(m3.a-.5)*.10+(m2.a-.5)*.06),ha=smoothstep(-.12,.02,r);
      a*=1.+K*.35*(m1.r-.5);a=mix(a,a*vec3(.80,.62,.46),ha*.65);a=mix(a,mix(vec3(.175,.070,.028),vec3(.080,.034,.018),m3.g),ru*.88);me*=1.-ru;ro=mix(ro,.90,ru);}
    else if(id==4){ro=clamp(ro+K*(m1.r-.5)*.55+K*(m2.r-.5)*.25,.12,.9);ro=mix(ro,ro*.72,smoothstep(.70,.80,wall(Q,Nf,vec2(.09,2.2),.5).g)*(1.-smoothstep(.004,.02,px)));}
    else if(id==3){float rw=floor(pz.y*5.),h=h2(vec2(rw,floor((wp.x-dot(vec3(nm[0].x,nm[1].x,nm[2].x),op))*.7+(wp.z-dot(vec3(nm[0].z,nm[1].z,nm[2].z),op))*1.3+.5))+3.7);// every plank has its own tone; where the rain reaches it turns grey
      a*=mix(1.,.72+.56*h,K*(1.-smoothstep(.05,.3,px)*.6));a=mix(a,vec3(dot(a,vec3(.33)))*vec3(1.16,1.13,1.08),K*1.1*am_*smoothstep(.34,.62,m1.r+(h-.5)*.2));a*=mix(vec3(.62,.60,.52),vec3(1),mix(1.,df,K));}}
  // RELIEF OF VEHICLES, fixed to them. R3: how steep the surface rises in the space of the vehicle. Seams, rivets and bolts end before they get finer than a pixel
  vec3 R3=vec3(0);if(hi&&veh&&id==0&&!gel&&dd<30.){float px=nzP,fd=1.-smoothstep(15.,30.,dd),f1=fd*(1.-smoothstep(.004,.012,px)),f2=fd*(1.-smoothstep(.0025,.007,px));bool U=an.y>.6,S=an.x>.6;float al=U?op.x:op.y;
    if(jet>0){float u=line(op.z,1.55,.81),w=U?line(op.x,1.7,.81):9.;R3.z+=ditch(u,.007)*.55*f1;R3.x+=ditch(w,.007)*.55*f1;
      vec2 q=head(vec2(abs(u)-.028,line(al,.055,0.)),.0055)*.5*f2;R3.z+=q.x*sign(u);if(U)R3.x+=q.y;else R3.y+=q.y;if(U){q=head(vec2(abs(w)-.028,line(op.z,.055,0.)),.0055)*.5*f2;R3.x+=q.x*sign(w);R3.z+=q.y;}}
    else if(tk||wo){vec2 s1=nzSlope(t+7.,.16)*.16+nzSlope(t,.05)*.05;R3+=(T*s1.x+Bt*s1.y)*.045*fd;
      float u=line(op.z,1.35,.37),r=sin(al*420.+u*60.)*.35+.65;R3.z-=ditch(u,.013)*.5*r*f1;if(U){float w=line(op.x,1.1,.5);R3.x-=ditch(w,.013)*.5*(sin(op.z*420.)*.35+.65)*f1;}
      vec2 q=vec2(abs(u)-.085,line(al,.31,.2)),h=head(q,.013)*.75*f1;R3.z+=h.x*sign(u);if(U)R3.x+=h.y;else R3.y+=h.y;}
    else{vec2 s1=nzSlope(t+3.,1.1)*1.1;R3+=(T*s1.x+Bt*s1.y)*.030*fd;}}
  // FOLDS in cloth, fixed to each part of the body: broad and soft, more of them where arms, legs and waist bend. On vests rows of stitches instead
  if(hi&&!veh&&!fix&&(id==9||id==10&&gel)&&dd<40.){float fd=1.-smoothstep(18.,40.,dd);if(id==9&&!gel){float y=op.y,j=max(max((1.-smoothstep(.02,.13,abs(y))),(1.-smoothstep(-.30,-.17,y))),smoothstep(.30,.42,y));vec2 p=vec2(op.x*.62+op.z*.48,y*1.5+op.x*.35-op.z*.25);vec2 a1=nzSlope(p+3.,.115)*.115,a2=nzSlope(p*1.3+9.,.05)*.05;vec2 q=a1*(.42+.55*j)+a2*(.14+.30*j)*(1.-smoothstep(10.,20.,dd));R3+=vec3(q.x*.62+q.y*.35,q.y*1.5,q.x*.48-q.y*.25)*fd;}
    else{float f1=1.-smoothstep(.0008,.003,nzP),u=line(t.y,.052,.3),w=line(t.x,.104,.5);R3+=(Bt*ditch(u,.0022)*smoothstep(-.1,.5,sin(t.x*1100.))+T*ditch(w,.0022)*smoothstep(-.1,.5,sin(t.y*1100.)))*.55*f1;}}
  // LEATHER: small raised grains with creases between them. FLEECE: soft tufts of wool
  if(hi&&(lth||flc)&&dd<3.){float z=lth?.00031:.00070,f=1.-smoothstep(z*.30,z*.95,nzP);vec2 e=vec2(.14,0.),p=(an.z>.62?op.xy:an.y>.62?op.xz:op.zy)/z;vec3 U=an.z>.62?vec3(1,0,0):an.y>.62?vec3(1,0,0):vec3(0,0,1),W=an.y>.62&&an.z<=.62?vec3(0,0,1):vec3(0,1,0);
    float h0,hx,hy;if(lth){h0=lea_(p);hx=lea_(p+e.xy);hy=lea_(p+e.yx);R3+=(U*(hx-h0)+W*(hy-h0))/e.x*.125*f;a*=mix(1.,.86+.22*h0,f);}
    else{p+=(vec2(vn(p*.7),vn(p*.7+9.))-.5)*1.6;h0=vn(p)*.6+vn(p*2.3+5.)*.4;hx=vn(p+e.xy)*.6+vn((p+e.xy)*2.3+5.)*.4;hy=vn(p+e.yx)*.6+vn((p+e.yx)*2.3+5.)*.4;R3+=(U*(hx-h0)+W*(hy-h0))/e.x*.48*f;a*=mix(1.,.56+.88*h0,f);}}
  // the relief, and for things close to the eye a finer one on top. On Medium only what you hold in your hands gets it
  {vec3 p1=normalize(vec3(b*1.1*bk,1)),N1;float f=1.-smoothstep(3.,8.,dd);int l=id==4?0:id==13||id==11?1:id==9||id==10||id==23?2:id==1||id==2||id==17?3:-1;if(l>=0&&f>0.&&hi&&(qual>1.5||dd<1.3&&l<3)){float z=l==0?.22:l==1?(id==11?.022:.036):l==2?(id==10?.030:.044):.38,k=l==0?.30:l==1?(id==11?.16:.22):l==2?.42:.36;if(wpn&&l==1){k*=.42;z*=.6;}vec4 D=textureGrad(dT,vec3(t_/z,l),gX/z,gY/z);
     vec3 q=normalize(vec3((D.xy*2.-1.)*k*f,1)),m=p1+vec3(0,0,1);p1=m*dot(m,q*vec3(-1,-1,1))/m.z-q*vec3(-1,-1,1);ro+=(D.b-.5)*(l==3?.10:.16)*f;}
   n=normalize(Tw*p1.x+Bw*p1.y+Nf*p1.z);if(w2>0.)n=normalize(mix(n,normalize(Nf+(T2*b2.x+B2*b2.y)*1.1*bk),w2));}
  if(dot(R3,R3)>0.){vec3 g=nm*R3/lT;n=normalize(n-(g-Nf*dot(g,Nf)));}
  // rain that still stands on a gun: small drops on everything that points up, each one a little lens
  if(hi&&wpn&&wet>.05&&!ln_&&dd<2.5&&id!=9&&id!=10&&id!=23&&id!=11){float w_=wet*skyVis(eye,vec3(0,1,0))*smoothstep(-.35,.35,n.y);for(int i=0;i<2;i++){float z=i==0?.0052:.0029;vec2 g=t/z+float(i)*7.3,f=floor(g);float h=h2(f+3.7),r=.20+.24*h2(f+9.1);vec2 q=fract(g)-.5-(vec2(h2(f+1.3),h2(f+5.9))-.5)*(1.-2.*r)*.9;float l=length(q)/r;if(h<w_*.62&&l<1.){float e=(1.-smoothstep(.86,1.,l));n=normalize(n+(Tw*q.x+Bw*q.y)/r*.42*l*e);ro=mix(ro,.16,e*.7);me*=1.-.3*e;a*=mix(1.,.90,e);}}}
  if(lth){ro=.50;me=0.;}if(flc){ro=.95;me=0.;a*=1.+1.7*pow(1.-max(dot(n,V),0.),3.);}
  if(ln_){n=normalize(wn);a=vec3(.115,.090,.150);me=1.;ro=.05;}// coated glass: black inside, the sky in it
  // where the shape bends faster than the picture can show, shine gets broader instead of flickering
  {vec3 du=dFdx(n),dv=dFdy(n);if(hi&&(wpn||me>.3||veh))ro=pow(clamp(ro*ro*ro*ro+min((dot(du,du)+dot(dv,dv))*.30,.18),0.,1.),.25);}
  // soft things: a shiny forehead, nose and lips, sweat in the heat; cloth with a faint light on its edges; leather boots, worn at the toe
  if(hi&&!wpn&&dd<40.){if(id==11){float x=abs(op.x),k=max(smoothstep(.108,.125,op.y)*step(op.y,.2),max(exp(-dot(vec2(x*1.1,op.y-.066),vec2(x*1.1,op.y-.066))*3200.),exp(-dot(vec2(x*.7,op.y-.032),vec2(x*.7,op.y-.032))*9000.)))*smoothstep(.03,.06,op.z);ro=mix(.55,.42,k)+(B.z-.53)*.45;if(cam==1)ro-=.12*smoothstep(.45,.65,vn(op.xy*170.)*.6+vn(op.zy*60.)*.4)*(.5+.5*k);}
    else if((id==9||id==10||id==23)&&!veh){a*=1.+(id==10?.18:.42)*pow(1.-max(dot(n,V),0.),3.);if(id==10)ro=mix(ro,.65,.6);}
    else if(id==12&&!veh&&!fix&&op.y<.06&&abs(op.z)<.2)ro=mix(mix(.80,.62,B.z),.45,smoothstep(.07,.15,op.z));}
  // light inside skin, cloth and plastic
  if(hi&&id<24&&SS[id].x>0.&&(!wpn||id==12)&&!cvs&&!flg&&dd<60.){sA_=SS[id].x*(1.-smoothstep(25.,60.,dd));sC_=SC[id];sW_=vec3(SS[id].y);nR_=n;
    if(id==11){float k=1.-smoothstep(12.,20.,dd),lum=dot(a,vec3(.33));sA_=SS[id].x*k*mix(.45,1.,smoothstep(.03,.25,lum));sW_=vec3(1.,.36,.14)*mix(.42,.13,smoothstep(25.,110.,cu));nR_=normalize(mix(n,Nf,.65));sT_=.0055;ro-=.05*(1.-smoothstep(.03,.2,lum));
      if(cam==2&&op.z>-.06&&op.y<.2){float x=abs(op.x),r=exp(-dot(vec2(x*1.2,op.y-.066),vec2(x*1.2,op.y-.066))*3500.)*step(.08,op.z)+.75*exp(-dot(vec2(x-.043,op.y-.066),vec2(x-.043,op.y-.066))*2600.)*step(.03,op.z)+smoothstep(.074,.082,x);a*=mix(vec3(1),vec3(1.14,.74,.72),min(r,1.)*.7*k);}}}
  // THIN CLOTH. Canvas of a tent: warm, dim light comes through; seams and double layers stay dark. A flag shines in its own colour against the sun. Wet cloth lets more through
  if(hi&&(cvs||flg)&&dd<220.){float db=0.;if(cvs){float w=max(.012,nzP*.7),z=abs(line(op.z,7./6.,0.));db=max(smoothstep(w+.012,w,z)*step(abs(op.z),3.45),max(smoothstep(w+.03,w,abs(op.x)),smoothstep(w+.03,w,abs(op.y-1.50))));a*=1.-.16*db*(1.-smoothstep(20.,50.,dd));}
    vec3 g=a/max(max(a.r,a.g),max(a.b,1e-3));float k=(1.-.78*db)*(1.+.3*wet)*(1.-smoothstep(140.,220.,dd));sA_=min((flg?.95:.80)*k,1.);sC_=flg?g*g*1.5:vec3(1.35,1.02,.62);sT_=flg?.05:.09;sW_=vec3(.12);nR_=n;tt_=sC_;cT_=(flg?.5:.75)*k;}
  ro=mix(ro,.95,cv*.7);
  // digital camouflage: patches cut into little squares, in the four colours of the season; far away it melts together
  // your own pattern: little squares in sage, pale and dark grey-green; in snow the same shapes in white and grey
  if(mc){float gr_=hP[0].w,ps=.0050*gr_,fw=max(length(gx),length(gy)),k=smoothstep(.35,1.1,fw/ps);vec2 q=floor(t/ps),w=mix((q+.5)*ps,t,k)/gr_*vec2(.80,1.15)+(gel?5.31:0.);float j=(h2(q+.5)-.5)*(1.-k),u=vn(w*17.+2.)*.52+vn(w*44.+7.)*.48+j*.40,r=vn(w.yx*vec2(20.,16.)+31.)*.52+vn(w*49.+3.)*.48+j*.38;vec3 d=mix(hP[0].rgb,hP[1].rgb,smoothstep(-.012,.012,u-.525));
   d=mix(d,hP[2].rgb,.92*smoothstep(-.012,.012,r-.600));d*=.88+.24*vn(w*3.1+71.);if(cam==2&&hP[1].w<.5)d=mix(vec3(.16,.17,.175),vec3(.80,.84,.87),smoothstep(.06,.23,dot(d,vec3(.35,.5,.15))));
   float l=clamp(dot(pow(co.rgb,vec3(2.2)),vec3(.35,.5,.15))/.245,.30,1.3);a=d*l*(.70+.60*A.a);}
  if(id==9&&!mc){float ps=.0062,fw=max(length(gx),length(gy)),k=smoothstep(.35,1.1,fw/ps);vec2 q=floor(t/ps),w=mix((q+.5)*ps,t,k)+(gel?3.71:0.);float j=(h2(q+.5)-.5)*(1.-k),v=vn(w*16.)*.50+vn(w*41.+5.)*.50+j*.42,v2=vn(w.yx*19.+41.)*.58+vn(w*47.+9.)*.42+j*.40,v3=vn(w*21.+83.)*.60+vn(w.yx*53.+3.)*.40+j*.38;vec3 d=v<du[0].w?du[0].rgb:du[1].rgb;d=mix(d,du[2].rgb,smoothstep(-.01,.01,v2-du[1].w));d=mix(d,du[3].rgb,smoothstep(-.01,.01,v3-du[2].w));
   float l=clamp(dot(pow(co.rgb,vec3(2.2)),vec3(.35,.5,.15))/.245,.35,1.25);if(gel)d=mix(d,dot(d,vec3(.35,.5,.15))*vec3(.92,1.,.78),.18)*.86;if(gel&&cam==2)d=mix(d,vec3(.17,.19,.13),.42);a=d*l*(.72+.56*A.a);}
  // cloth takes the colours of the season; army paint is put over walls and towers; vehicles (-.1) keep their own colours
  if(cam>0&&!ins&&!(ti.a<-.05&&ti.a>-.2)){
   if(id==10&&!gel){float l=dot(a,vec3(.35,.5,.15));a=mix(a,cam==2?vec3(.50,.53,.56)*(.35+1.5*pow(l,.5)):cam==1?vec3(.44,.32,.19)*(.4+1.6*pow(l,.5)):vec3(.25,.16,.07)*(.4+1.6*pow(l,.5)),cam==2?.8:.7);}
   if(ti.a<-.5&&id<7&&!raw){float bs=TS[1]>0.&&length(op)>9.?.42:.8,q=vn(op.xz*bs+op.y*bs*.8+3.)*.62+vn(op.zy*bs*2.1+op.x*bs*1.3+9.)*.38,q2=vn(op.zx*bs*1.4+op.y*bs+31.);float lt=.62+.75*A.a;vec3 W=cam==2?mix(vec3(.80,.835,.87),vec3(.45,.49,.53),smoothstep(.575,.60,q)):cam==1?mix(vec3(.60,.45,.28),vec3(.33,.22,.12),smoothstep(.56,.585,q)):mix(vec3(.29,.19,.075),vec3(.12,.075,.04),smoothstep(.55,.575,q));float k=smoothstep(cam==2?.30:.40,cam==2?.325:.425,q2)*(cam==2?.93:.85)*mix(.4,1.,skyVis(wp,n));a=mix(a,W*lt,k);me*=1.-k;ro=mix(ro,.8,k);}}
  // paint on a weapon: ti.r and ti.g are 10 + the pattern before and after, ti.b how far the change has come (weapons/scopes.js)
  if(wpn&&ti.a==0.&&ti.r>9.&&!ln_&&!ins&&id>=0){vec2 g=vec2(op.z*9.,op.y*15.+op.x*11.);g+=(vec2(vn(g*1.7+3.),vn(g*1.7+17.))-.5)*1.3;int k_=vn(g*.9+83.)*.8+.1<ti.b?int(ti.g+.5)-10:int(ti.r+.5)-10;
   if(k_>0&&k_<7){float q=vn(g+5.)*.68+vn(g*2.7+9.)*.32,q2=vn(g*.8+31.)*.65+vn(g*2.3+47.)*.35,q3=vn(g*1.9+71.)*.7+vn(g*5.+13.)*.3;vec3 W=mix(gunC(k_,0),gunC(k_,1),smoothstep(.49,.53,q));W=mix(W,gunC(k_,2),smoothstep(.56,.60,q2));W=mix(W,gunC(k_,3),smoothstep(.62,.65,q3));
    float k=(id==4?.55:.95)*(1.-.5*clamp(uv.x-4.,0.,1.)*smoothstep(.42,.62,vn(g*6.)));a=mix(a,W*(.74+.52*A.a),k);me*=1.-k;ro=mix(ro,.80,k);}}
  if(snowy>0.&&ti.a<-.3&&!ins){vec3 u=normalize(wn);float op_=smoothstep(.6,.9,skyVis(wp,u)),q=vn(wp.xz*1.9)*.65+vn(wp.xz*7.+wp.y*6.)*.35,s=smoothstep(.52-.22*snA,.74-.22*snA,u.y+(q-.5)*.40)*step(.02,u.y);
    // snow the wind has pressed against walls, more near the ground
    float w_=smoothstep(.15,.75,dot(u.xz,vec2(.67,-.75)))*smoothstep(.62-.14*snA,.78-.10*snA,vn(vec2(wp.x-wp.z,wp.y)*1.3)*.55+vn(vec2(wp.x-wp.z,wp.y)*5.1)*.30+.15*(1.-smoothstep(.1,1.6,uv.y)));s=max(s,w_*.8*step(abs(u.y),.5));if(snA>0.)s=max(s,smoothstep(snA*.62+.10,snA*.40,op.y+(q-.5)*(.16+snA*.4))*step(-.5,op.y));s*=op_;
    a=mix(a,vec3(.83,.875,.92),s*.96);me*=1.-s;ro=mix(ro,.85,s);if(hi){vec2 g=nzSlope(wp.xz,1.3)*.16*step(.3,u.y);u=normalize(u-vec3(g.x,0.,g.y));}n=normalize(mix(n,u,s*.85));if(hi&&s>.05&&dd<70.){sA_=max(sA_,.5*s);sW_=mix(sW_,vec3(.27,.34,.43),s);nR_=n;}}
  // vehicles keep their colours, but snow lies on what is flat and powder cakes on the lower hull, wheels and tracks
  if(snowy>0.&&veh&&!ins){vec3 u=normalize(wn);float q=vn(op.xz*3.1+op.y*2.3)*.6+vn(op.zx*9.+op.yx*7.)*.4,t_=smoothstep(.58,.84,u.y+(q-.5)*.6)*smoothstep(.60-.42*snA,.74-.42*snA,q+.08)*smoothstep(.6,.9,skyVis(wp,u)),l_=(1.-smoothstep(.30,1.45,op.y+(q-.5)*1.1))*smoothstep(.50-.16*snA,.66-.12*snA,q+.05)*smoothstep(-.7,-.2,u.y),s=max(t_*.94,l_*(.55+.35*snA));
    a=mix(a,vec3(.80,.845,.89),s);me*=1.-s;ro=mix(ro,.88,s);n=normalize(mix(n,u,s*.6));}
  // mud splashes up from the wheels and from the foot of walls; sand lies on what is flat and dusts everything low down
  if(mdA.x+mdA.y>0.&&!ins&&ti.a<-.01){vec3 u=normalize(wn);float q=vn(op.xz*2.7+op.y*2.1)*.6+vn(op.zx*8.+op.yx*6.)*.4;
   if(mdA.x>0.){float h=veh?.35+1.35*mdA.x:.10+.50*mdA.x,s=smoothstep(h,h*.25,op.y+(q-.5)*h*1.4)*smoothstep(.36,.54,q+.25*mdA.x)*(veh?1.:step(abs(u.y),.6))*min(1.,mdA.x*2.5);a=mix(a,vec3(.105,.073,.045)*(.65+.7*q),s*.92);me*=1.-s;ro=mix(ro,.55,s);}
   if(mdA.y>0.){float s=max(smoothstep(.55,.92,u.y+(q-.5)*.45)*(veh?.50:.65),(1.-smoothstep(.2,1.6,op.y+(q-.5)*1.3))*(veh?.70:.40))*mdA.y*smoothstep(.3,.75,skyVis(wp,u));a=mix(a,vec3(.58,.415,.235)*(.82+.36*q),s*.85);me*=1.-s;ro=mix(ro,.93,s);}}
  // dust on vehicles: matt on the lower third and on top. Rails: rolled bright on top, rust on the sides
  if(age&&veh&&id==0){float k=max((1.-smoothstep(.45,1.25,op.y+(vn(op.xz*2.3)-.5)*.4))*.75,smoothstep(.72,.95,Nf.y)*.45)*smoothstep(.25,.6,vn(op.xz*3.1+op.y*2.)*.7+vn(op.zx*9.+op.y*7.)*.4)*(1.-wet);ro=mix(ro,.92,k);}
  if(hi&&veh&&id==4&&dot(op-wp,op-wp)<1e-4&&!(Nf.y<.5&&Nf.y>-.5)&&Nf.y>0.){ro=.20+.12*vn(wp.xz*9.);}else if(hi&&veh&&id==4&&dot(op-wp,op-wp)<1e-4){ro=.9;me*=.15;a=mix(a,vec3(.145,.070,.035)*(.7+.6*vn(wp.xz*5.+wp.y*9.)),.75);}
  if(age&&(id==1||id==2)&&Nf.y<.5)ro+=clamp((wall(wp,Nf,vec2(1.4,.09),.7).r-.5)*.5,-.08,.08);// rain has run down here
  // floors: smooth where people walk, dusty in the corners
  if(hi&&fix&&ins&&Nf.y>.97&&(id==2||id==1)){float k=nz2(wp.xz,3.1);ro=mix(mix(.30,.46,smoothstep(.42,.62,k)),.95,smoothstep(.22,.60,uv.y+(vn(wp.xz*3.)-.5)*.12));}
  // WET: plaster, concrete, wood and cloth turn darker first and then smoother, metal and plastic only smoother. Walls get less than what lies flat
  if(wet>0.&&wn.y>-.3&&!ins){float w=wetAt(veh||!fix?op.xz+op.y*.7:wp.xz+wp.y*.7,A.a)*skyVis(wp,n)*mix(.55,1.,smoothstep(-.1,.6,Nf.y));bool po_=id>0&&id<4||id>5&&id<11||id==17||id==23;if(po_){a*=mix(1.,id==9||id==10||id==23?.70:.62,smoothstep(0.,.6,w));ro=mix(ro,min(ro,id==17?.26:id==2?Nf.y>.97?.22:.40:.52),smoothstep(.25,1.,w));}else ro=mix(ro,id==0?min(ro,.18+.12*smoothstep(.3,.7,A.a)):ro*.6,w*.9);}
  if(hi&&!veh&&ti.a<-.01&&Nf.y>.97&&ro<.36&&id!=4&&id!=13&&(ins||wet>0.))mkS_=.1+.8*clamp((.36-ro)/.36,0.,1.);
  bk_=1.-uv.y;if(cN>0&&ti.a<-.01&&!(ti.a<-.05&&ti.a>-.2)&&Nf.y>.6&&dd<70.)bk_=min(bk_,under(wp));
  a=mix(a,ti.rgb,max(ti.a,0.));vec3 c=shade(a,n,V,clamp(ro,.07,1.),me,0.,hi?1.-cv:mix(.72,1.,A.a),wp);if(ln_&&wpn&&lwK.w>-.5){thl_=step(.45,co.b);c=lens_(c,V,on,wn,nzP);}if(!ins&&!wpn)c=pelt(c,wp,Nf.y,V,dd,.7,0.);c=fogIt(c,V,dd);o=vec4(clamp(c,vec3(0),vec3(6e4)),mk_(aS_,mkS_));}
#endif`;
// the strip of a road or railway
const VSR=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec2 t;layout(location=3)in vec4 k;uniform mat4 VP;out vec3 wp,wn;out vec2 uv;out vec4 co;
void main(){wp=p;wn=vec3(n.x,sqrt(max(.01,1.-dot(n,n))),n.y);uv=t;co=k;gl_Position=VP*vec4(p,1);}`;
const VSS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;layout(location=3)in vec4 c;layout(location=4)in mat4 iM;uniform mat4 L;uniform float time,tk;uniform vec3 wnd;out vec3 u;// tk: metres in a point of the map
${BEND}
void main(){float id=floor(c.a*255.+.5)-1.;u=vec3(t,id);vec4 w=iM*vec4(p,1);if(id==8.||id>19.5&&id<21.5||id>39.5)w.xyz=bend(w.xyz,p.y*length(iM[1].xyz),iM[3].xz);if(id==8.)w.xyz+=normalize(mat3(iM)*n)*min(.035,tk*.4);gl_Position=L*w;/* the sun: what stands before the beginning of the map still throws its shadow */if(L[0][3]==0.&&L[1][3]==0.&&L[2][3]==0.)gl_Position.z=max(gl_Position.z,-.9999*gl_Position.w);}`;
const FSS=`#version 300 es
precision mediump float;void main(){}`;
const FSSF=`#version 300 es
precision highp float;precision highp sampler2DArray;in vec3 u;uniform sampler2DArray tA;uniform float tk;
// one leaf lets a quarter of the light through: every fourth spot of it is open. Several leaves behind each other close it. In coarse zones twigs and needles count sooner
void main(){if(u.z>39.5&&u.z<40.5||u.z>41.5)return;/* a trunk */if(texture(tA,u.z>39.5?vec3(clamp(u.xy,.002,.998),1.):u).a<mix(.4,.22,smoothstep(.02,.16,tk)))discard;vec2 q=floor(u.xy*90.)+u.z*7.;q=fract(q*vec2(.1031,.1130));q+=dot(q,q.yx+33.33);if(fract((q.x+q.y)*q.x*7.13)<.25)discard;}`;
const FSK=`#version 300 es
${COMMON}
in vec2 q;out vec4 o;uniform vec3 X,Y,Z;uniform vec2 tn,of;uniform float stars,cl,night,fl;uniform vec4 moP;uniform vec3 bD;uniform sampler2D aT,cA,cB;/* moP: from where the moon is lit (seen from here), and how clear the Milky Way is; bD: the way to the lightning */uniform vec4 cM,cK;uniform vec2 ov;
// one cloud picture, moved on by the wind since it was made
vec4 cloud(sampler2D t,vec3 d,vec2 m,vec2 w){float y=max(d.y,.012);vec3 e=normalize(vec3(d.xz/y*cK.w-m,cK.w)).xzy;vec4 c=textureLod(t,(e.xz/(1.+e.y)*.985+w)*.5+.5,0.);c.rgb*=cK.z;return c;}
float mn(vec2 p){return vn(p)*.55+vn(p*2.3+4.)*.3+vn(p*5.1+9.)*.15;}
void main(){vec2 k=(q+of)*tn;vec3 d=normalize(X*k.x+Y*k.y-Z);float s=dot(d,sunD),y=max(d.y,0.);
  // colour of the air, and the haze at the horizon that the far hills fade into
  vec2 a=normalize(d.xz+1e-5),b=normalize(skyD.xz+1e-5);float az=sqrt(acos(clamp(dot(a,b),-1.,1.))/3.14159265);vec3 c=textureLod(aT,vec2((az*63.+.5)/64.,(sqrt(y)*39.+.5)/40.),0.).rgb;vec3 hz=fogAt(d)+sunC*pow(max(s,0.),7.)*.11*(1.-aL);c=mix(hz,c,smoothstep(-.005,.035+ov.x,d.y));
  vec3 up=vec3(0);
  if(stars>0.&&d.y>0.){float ext=smoothstep(0.,.30,d.y),K_=ext*stars;vec3 g=vec3(d.x*.82+d.y*.57,d.y*.82-d.x*.57,d.z);vec2 bp=vec2(atan(g.z,g.x),g.y);
    // the band: its middle line wanders, bright clouds of stars lie in it, and dark lanes of dust in front of them, frayed out to the sides
    float w0=mn(bp*vec2(1.7,2.6)+20.),w1=mn(bp*vec2(4.6,7.)+11.+w0*1.3),w2=mn(bp*vec2(12.,17.)+7.+w1*1.1),w3=mn(bp*vec2(33.,43.)+3.),ce=g.y+.08+.20*(w0-.5)+.07*(w1-.5),al_=(abs(bp.x)-.75)*.95,hub=exp(-al_*al_),mw=exp(-ce*ce*mix(26.,15.,hub)),wid=exp(-ce*ce*4.2);
    float gm_=smoothstep(.26,.78,w1*.55+w2*.30+w3*.15),dl=ce-.015+.05*(w1-.5),du=smoothstep(.43,.60,w1*.34+w2*.40+w3*.20+.20*exp(-dl*dl*210.))*smoothstep(.10,.50,mw);
    vec3 mc=mix(vec3(.34,.50,.86),vec3(.74,.54,.86),smoothstep(.25,.95,mw*(.55+.6*w2)));mc=mix(mc,vec3(1.22,.86,.56),hub*smoothstep(.45,1.,mw)*smoothstep(.30,.70,w1));mc+=vec3(.55,.10,.34)*smoothstep(.66,.84,w2)*mw*.55;
    float mk=moP.w*K_;up+=mc*(mw*(.22+1.25*gm_*gm_)*(.55+.75*hub)*(1.-.90*du)+.13*wid)*.078*mk;
    // stars: a few bright ones, many faint ones, countless ones in the band. Each is a point, as large as the pixels need and no larger. High up they stand still, low down they twinkle
    float pa=max(length(fwidth(d))*.43,.00014),tw=mix(.36,.04,smoothstep(.05,.7,d.y));vec3 ab=abs(d);float am_=max(ab.x,max(ab.y,ab.z));vec2 f0=ab.y>ab.x&&ab.y>ab.z?d.xz/ab.y:ab.x>ab.z?d.zy/ab.x+7.:d.xy/ab.z+13.;
    for(int i=0;i<4;i++){float N=i==0?37.:i==1?96.:i==2?190.:330.;vec2 f=f0*N,c0=floor(f);float h=h2(c0*1.013+float(i)*31.7),cl_=h2(floor(f*.21)+float(i)*7.),de=(i==0?.075:i==1?.055:i==2?.030+.035*cl_:.012+.022*cl_)+(i==0?0.:i==1?.035:i==2?.10:.20)*mw*(1.-.85*du)*moP.w;if(h<de){float js=i==3?.62:.84;vec2 p=fract(f)-.5-(vec2(h2(c0+3.1),h2(c0+5.7))-.5)*js;float k=h2(c0+9.3),m=i==0?.55+pow(k,5.)*5.5:i==1?.26+k*k*k*.85:i==2?.12+k*k*.30:.06+k*k*.15,r=length(p)*am_/(N*pa*(i==0?1.+.16*min(m,4.):1.)),q=h2(c0+17.9);
      vec3 t=q<.10?vec3(1.18,.90,.70):q<.30?vec3(1.08,1.,.88):q<.62?vec3(1.):vec3(.84,.94,1.22);up+=t*m*2.3*(exp(-r*r*1.25)+(i==0&&m>2.2?.035*exp(-r*.75):0.))*(1.-tw+tw*sin(time*(2.5+6.*h2(c0+2.))+h*900.))*ext*mix(.55,1.,moP.w)*smoothstep(1.02-stars,1.35-stars,m+.35*stars+step(1.,stars));}}
    // now and then one falls
    {float T_=time/23.,n0=floor(T_),a_=h2(vec2(n0,4.))*6.2832,t_=fract(T_)*23./.75;if(t_<1.&&h2(vec2(n0,9.))<.6){vec3 P0=normalize(vec3(cos(a_),.75+.6*h2(vec2(n0,2.)),sin(a_))),Q=normalize(cross(P0,vec3(h2(vec2(n0,6.))-.5,.25,h2(vec2(n0,7.))-.5))),X_=normalize(P0+Q*.42*t_),B_=cross(P0,Q);float o_=dot(d,B_)/dot(d,P0+1e-5),l_=dot(d,Q)/max(dot(d,P0),.05),e_=.42*t_;up+=vec3(.9,1.,1.15)*step(0.,dot(d,P0))*exp(-o_*o_/(pa*pa*2.))*smoothstep(e_-.16,e_,l_)*step(l_,e_)*1.5*(1.-t_*t_)*ext*stars;}}}
  // sun with a darker rim, or the moon with its seas
  if(d.y>-.01&&sunK>.01){if(night<.5){float r=acos(min(s,1.))/.0068;if(r<1.4){float m=(1.-smoothstep(.94,1.06,r));up+=sunC*m*(16.+10.*sqrt(max(0.,1.-r*r)));}float g=acos(min(s,1.));up+=sunC*(exp(-g*52.)*1.5+exp(-g*14.)*.20+exp(-g*4.)*.03);}
    else{float r=acos(min(s,1.))/.0135;up+=sunC*(exp(-r*.55)*.20+exp(-r*.10)*.035);if(r<1.15&&moP.z>-.97){vec3 u=normalize(cross(vec3(0,1,0),sunD)),v=cross(sunD,u);vec2 p=vec2(dot(d,u),dot(d,v))/.0135;float z=sqrt(max(0.,1.-dot(p,p)));vec3 n=vec3(p,z);float lit=smoothstep(-.10,.55,dot(n,moP.xyz))+.012;float se=smoothstep(.36,.66,mn(p*1.5+vec2(3.7,1.2)));float cr=mn(p*6.5+11.);up=up*smoothstep(.9,1.1,r)+vec3(1.02,.99,.92)*1.15*lit*mix(1.,.56,se)*mix(.86,1.1,cr)*(1.-smoothstep(.96,1.03,r))+c*0.;}}}
  if(cK.x>0.&&d.y>.004){
    // small ragged edges finer than the picture itself; they travel with the clouds
    vec2 p=d.xz/max(d.y,.03)*cK.w-cM.xy;vec2 w=(vec2(vn(p*9.)+.5*vn(p*21.),vn(p*9.+37.)+.5*vn(p*21.+11.))-.75)*.0030*smoothstep(.03,.2,d.y);
    vec4 m=cloud(cA,d,cM.xy,w);if(cK.y<1.)m=mix(cloud(cB,d,cM.zw,w),m,smoothstep(0.,1.,cK.y));float f=cK.x*ov.y*smoothstep(.004,ov.x,d.y);float fk=fl*mix(.22,1.,exp((dot(d,bD)-1.)*5.));m.rgb*=1.+fk*3.2;m.rgb+=(1.-m.a)*fk*vec3(.35,.4,.55);c=mix(c,c*m.a+m.rgb,f);up*=mix(1.,m.a*m.a,f);}
  // in a thick snowfall, a downpour or fog the sky goes too
  if(night>.5){float k_=stars*(.35+.65*moP.w);c*=1.-.34*moP.w*stars*smoothstep(.0,.42,d.y);/* deep blue above, paler and a little warm over the horizon */float l_=dot(c,vec3(.3,.5,.2));c=mix(c,l_*2.1*mix(vec3(.86,.98,1.30),vec3(.02,1.15,3.1),smoothstep(-.02,.34,d.y)),.80*k_);}c+=up;if(vH.x>0.){float q=1.-exp(-min(vH.x*vH.y*exp(-max(eye.y,0.)/vH.y)/max(d.y,.015),1.6));c=mix(c,hazeAt(d),q*smoothstep(-.02,.0,d.y)*.8);}float th=max(fK-.0035,0.)*130./max(d.y,.03)+clamp(fK-.0008,0.,.0027)*75./max(d.y,.02)*exp(-max(eye.y,0.)/400.);if(th>0.)c=mix(c,(airAt(d)+sunC*pow(max(s,0.),7.)*.11*(1.-aL))*(1.-fD*smoothstep(.01,.20,d.y)),1.-exp(-th));o=vec4(c,1);}`;
// boot prints and scorch marks, multiplied onto the ground
// marks lie on the ground: they are pulled a few centimetres towards the eye, so that the ground does not swallow them,
// but never so far that they show through a vehicle or a house standing on them
const ONG=`uniform vec3 eye;vec4 onGround(vec3 p){vec3 v=eye-p;float d=length(v);vec4 a=VP*vec4(p,1),c=VP*vec4(p+v/d*min(clamp(.03+d*.0022,0.,.28),d*.4),1);a.z=c.z/c.w*a.w;return a;}`;
const VSD=`#version 300 es
layout(location=0)in vec4 A;layout(location=1)in vec4 B;layout(location=2)in float born;uniform mat4 VP;uniform float now,prj;out vec2 u;out vec3 wp;flat out float ag;flat out float kd;flat out vec2 hd;flat out float sd;${ONG}
void main(){int i=gl_VertexID%6;vec2 c=vec2((i==1||i==2||i==4)?1.:-1.,(i==2||i==4||i==5)?1.:-1.);float s=abs(B.w);if(B.z>2.5)s*=.25+.75*smoothstep(0.,14.,now-born);vec2 l=B.z<.5?vec2(c.x*.085,c.y*.185)*s:c*s;float S=sin(A.w),C=cos(A.w);vec2 d=vec2(l.x*C+l.y*S,-l.x*S+l.y*C);u=vec2(c.x*sign(B.w),c.y);wp=vec3(A.x+d.x,A.y+B.x*d.x+B.y*d.y+.022,A.z+d.y);kd=B.z;ag=B.z>1.5?1.-smoothstep(105.,120.,now-born):born>1e8?1.:1.-smoothstep(${(MARKS*.7).toFixed(1)},${MARKS.toFixed(1)},now-born);hd=vec2(S,C);sd=fract(A.x*3.7+A.z*1.9);gl_Position=prj>.5&&B.z>.5&&B.z<1.5?vec4(2,2,2,1):onGround(wp);}`;
const FSD=`#version 300 es
precision highp float;precision highp sampler2DArray;in vec2 u;in vec3 wp;flat in float ag;flat in float kd;flat in vec2 hd;flat in float sd;uniform sampler2DArray tA;uniform vec3 eye,sunD,tone;uniform float str,fr,air;out vec4 o;
float sole(vec2 p){float a=length((p-vec2(.04+.12*p.y,.42))/vec2(.62,.50)),b=length((p-vec2(-.04,-.60))/vec2(.50,.32)),m=length((p-vec2(.0,-.12))/vec2(.40,.42));return 1.-min(min(a,b),m);}
void main(){float d=length(wp-eye);if(ag<=0.)discard;if(kd<.5){float f=(1.-smoothstep(38.,60.,d))*exp(-d*air*1.9)*str*ag;vec2 p=u*1.12;float n=textureLod(tA,vec3(wp.xz*2.1,15.),1.).a-.5;float s=sole(p)+n*.10,k=smoothstep(-.02,.10,s);vec2 e=vec2(sole(p+vec2(.10,0.))-sole(p-vec2(.10,0.)),sole(p+vec2(0.,.05))-sole(p-vec2(0.,.05)));vec2 L=vec2(sunD.x*hd.y-sunD.z*hd.x,sunD.x*hd.x+sunD.z*hd.y);float w=(1.-smoothstep(.02,.30,abs(s-.02)))*dot(normalize(e+1e-4),-L);
  float tr=smoothstep(.05,.2,s)*step(.5,fract(p.y*4.2+.25*abs(p.x)));vec3 c=mix(vec3(1),tone*(1.-.13*tr),k);c*=1.+.55*w*(1.-.55*k);o=vec4(mix(vec3(1),c,f),1);}
 else if(kd>1.5){float r=length(u),n=textureLod(tA,vec3(u*.42+sd,15.),1.).a*.6+textureLod(tA,vec3(u*1.3+sd,16.),1.).a*.4,k=1.-smoothstep(kd>2.5?.62:.40,kd>2.5?.80:.62,r+(n-.5)*(kd>2.5?.75:1.1));k*=ag*(1.-smoothstep(45.,80.,d))*exp(-d*air*1.5);o=vec4(mix(vec3(1),mix(vec3(.42,.045,.035),vec3(.24,.018,.014),smoothstep(.75,.1,r)),k*.94),1);}
 else{float r=length(u),n=textureLod(tA,vec3(u*.55+sd,15.),1.).a*.6+textureLod(tA,vec3(u*1.7+sd,16.),1.).a*.4;float an=atan(u.y,u.x),st=.5+.5*sin(an*17.+sd*40.+n*7.);float k=(1.-smoothstep(.12,1.,r+(n-.5)*.65-.13*st*smoothstep(.2,.7,r)));k*=(1.-fr*.94*smoothstep(45.,190.,d))*exp(-d*air*1.5);o=vec4(mix(vec3(1),vec3(.10,.09,.085),k*.93),1);}}`;
const VSO=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 c;uniform mat4 VP;out vec4 co;void main(){gl_Position=VP*vec4(p,1);co=c;}`;
const FSO=`#version 300 es
precision mediump float;in vec4 co;out vec4 o;uniform float hdr;void main(){o=vec4((hdr>0.?pow(co.rgb,vec3(2.2))*hdr:co.rgb)*co.a,co.a);}`;
// CORNERS: how much of the sky and the surroundings a point sees past the things around it (horizon method). For some directions on the screen it is
// followed how high the depth picture rises on both sides. Two sizes: gaps of 35 cm (frames, crates, pipes) and, on High, spaces of 2.5 m (room corners,
// alleys) half as strong. The darker of both counts, never both together. Red: what is left of the light. Blue, alpha: the distance, for the blur
const AOZ=`uniform vec2 nf;vec2 zPack(float z){float v=clamp(log2(max(z,.02)/.02)/21.,0.,1.)*255.,a=floor(v);return vec2(a/255.,v-a);}
float zRead(vec2 p){return .02*exp2((floor(p.x*255.+.5)+p.y)/255.*21.);}
float zLin(float d){d=max((d-.06)/.94,0.);return 2.*nf.x*nf.y/(nf.y+nf.x-(d*2.-1.)*(nf.y-nf.x));}
`;
const FAO=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D D,nB;uniform vec4 pj;uniform vec2 px;uniform float rad,two,step_;uniform ivec3 N;
${AOZ}
vec3 at_(ivec2 c){ivec2 z=textureSize(D,0);c=clamp(c,ivec2(0),z-1);float d=zLin(texelFetch(D,c,0).r);return vec3(((vec2(c)+.5)/vec2(z)*2.-1.+pj.zw)*pj.xy*d,-d);}
// R: how far it looks, n: directions, m: steps on each side
float see(vec3 p,vec3 v,vec3 nn,vec2 u,float R,int n,int m,vec2 r){float k=R*.5/(pj.y*-p.z),c=min(k,.16);R*=c/k;vec2 z=vec2(textureSize(D,0));float sum=0.;if(c*z.y<1.5)return 1.;
  for(int i=0;i<n;i++){float a=(float(i)+r.x)*3.14159265/float(n);vec2 w=vec2(cos(a),sin(a));vec3 d=vec3(w,0),od=d-v*dot(d,v),ax=normalize(cross(od,v)),pn=nn-ax*dot(nn,ax);float l=max(length(pn),1e-4),g=sign(dot(od,pn))*acos(clamp(dot(pn,v)/l,0.,1.)),l0=cos(g+1.5708),l1=cos(g-1.5708),h0=l0,h1=l1;
    for(int j=0;j<m;j++){float t=(float(j)+r.y)/float(m);t=t*t*.92+.08*t;vec2 e=w*max(t*c*z.y,1.3+float(j));for(int s=0;s<2;s++){vec2 g_=u*z+(s==0?e:-e);if(any(lessThan(g_,vec2(0)))||any(greaterThanEqual(g_,z)))continue;vec3 f=at_(ivec2(g_))-p;float b=length(vec3(f.xy,f.z*1.35)),y=dot(f,v)/max(length(f),1e-4);// thin things in front (fences, cables) reach only a little way back
        float x=clamp(1.-(b/R-.25)/.75,0.,1.);if(s==0)h0=max(h0,mix(l0,y,x));else h1=max(h1,mix(l1,y,x));}}
    float A=acos(clamp(h0,-1.,1.)),B=-acos(clamp(h1,-1.,1.)),C=cos(g),S=sin(g);sum+=l*.25*(C+2.*A*S-cos(2.*A-g)+C+2.*B*S-cos(2.*B-g));}
  return clamp(sum/float(n),0.,1.);}
void main(){vec2 u=q*.5+.5;ivec2 z=textureSize(D,0),c=ivec2(u*vec2(z));float d0=texelFetch(D,c,0).r;if(d0<.0601||d0>.99999){o=vec4(1);return;}vec3 p=at_(c),l=at_(c-ivec2(1,0)),r=at_(c+ivec2(1,0)),b=at_(c-ivec2(0,1)),t=at_(c+ivec2(0,1)),dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p,n=normalize(cross(dx,dy)),v=normalize(-p);if(dot(n,v)<0.)n=-n;
  // another pattern in every picture while nothing moves: the pictures are averaged, and the grain is gone
  vec2 e=vec2(texelFetch(nB,ivec2(gl_FragCoord.xy)&63,0).a,texelFetch(nB,(ivec2(gl_FragCoord.xy)+ivec2(23,41))&63,0).a);e=fract(e+step_*vec2(.618034,.754878));p*=.9985;vec2 w=(vec2(c)+.5)/vec2(z);float y=-p.z,k=1.;
  float R=.35*rad,f=(1.-smoothstep(45.,130.,y/rad))*(1.-smoothstep(.0035,.016,y*y/(nf.x*1.5e7)/R));if(f>0.)k=mix(1.,pow(see(p,v,n,w,R,N.x,N.y,e),1.7),f);
  if(two>.5){R=2.5*rad;f=(1.-smoothstep(110.,320.,y/rad))*(1.-smoothstep(.0035,.016,y*y/(nf.x*1.5e7)/R));if(f>0.)k=min(k,mix(1.,.5+.5*pow(see(p,v,n,w,R,N.x,N.z,e.yx),1.5),f));}
  o=vec4(max(k,.25),0.,zPack(y/.9985));}`;
// lays the soft shadows in corners over the solid things of the picture, before anything see-through is drawn. The picture keeps in its
// alpha how much of each point is soft light. m 0: alpha becomes the part that is lost; then the colours are drawn once less that part. m 1: shows them alone
const FAP=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D A,D;uniform int m;
${AOZ}
// the half-size picture is brought to full size: of its four nearest points only those count that lie at the same distance
void main(){float d=texelFetch(D,ivec2(gl_FragCoord.xy),0).r,k=1.;if(d>.0601&&d<.99999){float z=zLin(d),W=1e-4,g=fwidth(z);k=W;ivec2 s=textureSize(A,0);vec2 u=(q*.5+.5)*vec2(s)-.5,i=floor(u),f=u-i;g=min(g,z*.05);for(int j=0;j<4;j++){ivec2 e=ivec2(j&1,j>>1);vec4 a=texelFetch(A,clamp(ivec2(i)+e,ivec2(0),s-1),0);float w=(e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y)+.02;w*=exp(-abs(zRead(a.ba)-z)/(g*2.+z*.004+.004));k+=a.r*w;W+=w;}k/=W;}
  k=max(k,.25);o=m==1?vec4(k,k,k,1):vec4(0,0,0,1.-k);}`;
// the blur of the corners. Points that do not lie on the same surface do not mix, so no shade crosses an edge
const FAB=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S;uniform vec4 pj;uniform ivec2 st;
${AOZ}
vec3 P_(ivec2 c,vec4 a){return vec3(((vec2(c)+.5)/vec2(textureSize(S,0))*2.-1.+pj.zw)*pj.xy,-1.)*zRead(a.ba);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy),z=textureSize(S,0)-1;vec4 a=texelFetch(S,c,0);if(a.b+a.a>1.99){o=a;return;}vec3 p=P_(c,a);vec4 L=texelFetch(S,max(c-ivec2(1,0),ivec2(0)),0),R=texelFetch(S,min(c+ivec2(1,0),z),0),B=texelFetch(S,max(c-ivec2(0,1),ivec2(0)),0),T=texelFetch(S,min(c+ivec2(0,1),z),0);vec3 l=p-P_(c-ivec2(1,0),L),r=P_(c+ivec2(1,0),R)-p,b=p-P_(c-ivec2(0,1),B),t=P_(c+ivec2(0,1),T)-p,n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
  float s=a.r,w=1.,e=1./(.006+.0035*-p.z);for(int i=-3;i<=3;i++){if(i==0)continue;ivec2 d=c+st*i;if(any(lessThan(d,ivec2(0)))||any(greaterThan(d,z)))continue;vec4 v=texelFetch(S,d,0);float k=exp(-float(i*i)*.16)*exp(-abs(dot(P_(d,v)-p,n))*e);s+=v.r*k;w+=k;}o=vec4(s/w,a.gba);}`;
const FBL=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S;uniform vec2 px;uniform int m;uniform vec2 th;
void main(){vec2 u=q*.5+.5;if(m==0){vec4 a=vec4(0);for(int y=0;y<4;y++)for(int x=0;x<4;x++)a+=textureLod(S,u+(vec2(x,y)-1.5)*px,0.);o=a/16.;return;}
 if(m<3){vec4 c=textureLod(S,u,0.)*4.;c+=textureLod(S,u+px*vec2(-1,-1),0.)+textureLod(S,u+px*vec2(1,-1),0.)+textureLod(S,u+px*vec2(-1,1),0.)+textureLod(S,u+px*vec2(1,1),0.);c/=8.;if(m==1){c=min(c,vec4(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th.x,th.y,l);}o=c;return;}
 vec4 c=textureLod(S,u+px*vec2(-1,0),0.)+textureLod(S,u+px*vec2(1,0),0.)+textureLod(S,u+px*vec2(0,-1),0.)+textureLod(S,u+px*vec2(0,1),0.);c*=2.;c+=textureLod(S,u+px*vec2(-.7,-.7),0.)+textureLod(S,u+px*vec2(.7,-.7),0.)+textureLod(S,u+px*vec2(-.7,.7),0.)+textureLod(S,u+px*vec2(.7,.7),0.);o=c/12.;}`;
// GTLOG_ GTTOP_ GTN_: the same numbers as GTLOG, GTTOP and GTN in materials/looks.js
const GTLOG_=128,GTTOP_=13,GTN_=32,FCM=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S,B,D;uniform float ex,bl,time,vg,gra;uniform vec4 bg;uniform int md;uniform float gn;uniform vec4 df;uniform float vw;uniform vec4 hz[4],hd;uniform int hN;uniform mediump sampler3D LA,LB;uniform sampler2D EX;uniform float lk,ae,sx;uniform vec4 sa;uniform vec3 st;uniform sampler2D HT,TW;uniform vec4 tv;uniform vec4 scp;/* the glass of a scope: radius, width of the picture, colour fringe, 1 when you look through it, 2 when there is a picture of what lies around it */uniform sampler2D LV,UI;uniform mat3 cH,cR;uniform vec4 cZ,cL,cT;/* the screen of the camera (weapons/camera-screen.js): what the lens sees, the writing on it, where the glass is, how deep, 1 live 2 writing only 3 a picture is taken; cL: chosen light, how dark it is around you */uniform sampler2D WV;uniform float cmB;/* how soft everything behind the camera in your hands is (core/camera-blur.js) */uniform mat3 wM;uniform vec4 wT;uniform vec3 sce,scc;/* the dark edge: where, how large; colour of the coating */uniform vec4 pip,pi2,pi3;/* the glass of the close combat scope (weapons/combat-scope.js): where, radius, size of the dot; how much it is there, width of the picture, how much of the small view it shows, points of that; how far your head has turned since, and the dark edge */// tv: kind of thermal picture, how much light counts as warm
// the table of colours (materials/looks.js), and a second one that is blended in while the look changes
vec3 graded(vec3 c){vec3 t=log2(1.+max(c,vec3(0))*${GTLOG_}.)/${GTTOP_}.*(${GTN_-1}./${GTN_}.)+.5/${GTN_}.,a=textureLod(LA,t,0.).rgb;float k=sx>0.?(gl_FragCoord.x<sx?1.:0.):lk;return k>0.?mix(a,textureLod(LB,t,0.).rgb,k):a;}
float ds(vec2 u){float z=(textureLod(D,u,0.).r-.06)/.94*2.-1.;return 2.*df.x*df.y/(df.y+df.x-z*(df.y-df.x));}
// WARMTH AS A PICTURE (human-player/thermal.js). HT: warm things alone
// the warmth that is ready (S, or TW while goggles come down and on phones), with soft edges: a step along a ridge or a wall is drawn out along its own direction
float wy(vec2 u){return tv.x>19.?textureLod(TW,u,0.).g:textureLod(S,u,0.).g;}
float wa(vec2 u){vec2 p=1./(tv.x>19.?vec2(textureSize(TW,0)):vec2(textureSize(S,0)));float c=wy(u),a=wy(u+vec2(-p.x,-p.y)),b=wy(u+vec2(p.x,-p.y)),d=wy(u+vec2(-p.x,p.y)),e=wy(u+p),lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));if(hi-lo<max(.05,hi*.22))return c;
 vec2 g=vec2(-((a+b)-(d+e)),(a+d)-(b+e));float k=1./(min(abs(g.x),abs(g.y))+max((a+b+d+e)*.03,.004));g=clamp(g*k,vec2(-8.),vec2(8.))*p;float A=.5*(wy(u-g*.1667)+wy(u+g*.1667)),B=A*.5+.25*(wy(u-g*.5)+wy(u+g*.5));return B<lo||B>hi?A:B;}
vec3 warm(vec2 u,vec3 c){vec2 sz=vec2(textureSize(S,0)),n=sz,p=1.5/sz,g=1./vec2(textureSize(HT,0));const vec3 W=vec3(.36,.50,.14);
 float K_=tv.x>19.?tv.x-20.:tv.x>9.?tv.x-10.:tv.x,y=0.;
 // worked out already and smooth (human-player/thermal-steady.js); what follows is for computers where pictures are not put together
 if(tv.x>9.)y=wa(u);else{
 // SMOOTH EDGES. The sky is cold and has no light of its own here, so it has to be cut out exactly: how much of this point is sky, how much your weapon, and what colour has the rest alone, without the bright sky
 // that runs into it? Asked at the 16 drawn points around
 vec2 zs=vec2(textureSize(D,0)),pd=u*zs-.5,fr=fract(pd);ivec2 b0=ivec2(floor(pd)),bm=ivec2(zs)-1;float ks=0.,kw=0.,kl=0.,zn=1.;vec3 cl=vec3(0);
 for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){vec2 e=vec2(i,j)-fr;float w=exp(-dot(e,e)*1.05);ivec2 q_=clamp(b0+ivec2(i,j),ivec2(0),bm);float zz=texelFetch(D,q_,0).r;if(zz>.99999)ks+=w;else{if(zz<.06)kw+=w;else zn=min(zn,zz);cl+=textureLod(S,(vec2(q_)+.5)/zs,0.).rgb*w;kl+=w;}}
 ks/=ks+kl;kw/=max(kl,1e-4);float ed=smoothstep(0.,.12,ks);c=mix(c,cl/max(kl,1e-4),ed*step(1e-3,kl));
 vec3 nb=(textureLod(S,u+vec2(p.x,0.),0.).rgb+textureLod(S,u-vec2(p.x,0.),0.).rgb+textureLod(S,u+vec2(0.,p.y),0.).rgb+textureLod(S,u-vec2(0.,p.y),0.).rgb)*.25;nb=mix(nb,c,ed);
 float z=texture(D,u).r,l0=pow(1.-exp(-dot(mix(c,nb,.30),W)*tv.y*2.7),.85),l1=pow(1.-exp(-dot(nb,W)*tv.y*2.7),.85),l=clamp(l0+(l0-l1)*1.1,0.,1.),gr=clamp((c.g-max(c.r,c.b))/max(c.g,1e-4)*2.,0.,1.),far;
 {float v=(min(zn,.9999)-.06)/.94*2.-1.;far=2.*df.x*df.y/(df.y+df.x-v*(df.y-df.x));if(ks<=0.&&z>=.06)far=ds(u);}
 y=.055+.52*l-.03*gr;
 // walls, trunks and rocks that face you keep a little more warmth than ground that looks up into the cold sky
 if(ks<=0.&&z>=.06){float a=6.*tv.w/sz.y*max(far,.1),dx=abs(ds(u+vec2(p.x,0.))-ds(u-vec2(p.x,0.))),dy=abs(ds(u+vec2(0.,p.y))-ds(u-vec2(0.,p.y))),q=max(dx,dy)/max(a,1e-4),s=1./(1.+.35*q*q);y+=(s*.07-.02)*smoothstep(9.,3.,q);}
 // haze: the land grows as cold and even as the air in front of it, and the sky over the horizon is that same air
 y=mix(y,.13,(1.-exp(-pow(far*tv.z,2.)*3.2))*.70);y=mix(y,.10+.42*l,kw);y=max(y,smoothstep(1.6,5.,c.r-c.b*1.3));
 float sy=mix(.05+.05*(1.-u.y),.13,clamp((1.-exp(-900.*tv.z))*mix(1.,.55,smoothstep(.45,1.,u.y)),0.,1.)*.70);y=mix(y,sy,ks);
 }if(K_>2.5)y*=.78;
 float h=textureLod(HT,u,0.).r,a=0.;for(int i=0;i<8;i++){float t=float(i)*.7854;a+=textureLod(HT,u+vec2(cos(t),sin(t))*g*1.6,0.).r;}a*=.125;float b=max(h,a*.75),on=smoothstep(.02,.16,b),ho=y;y=mix(y,.64+.35*pow(b,.70),on);
 float r=fract(sin(dot(floor(u*n)+fract(time*6.)*83.,vec2(12.9898,78.233)))*43758.5)-.5;y=clamp(y+r*.024,0.,1.);
 if(K_<1.5)return vec3(.97,1.,1.02)*y;if(K_<2.5)return vec3(1.,1.,.98)*(1.-y)*.93+.02;
 if(K_<3.5)return clamp(vec3(smoothstep(.10,.62,y),smoothstep(.42,.95,y),max(.62*sin(clamp(y*2.4,0.,1.)*3.14159)*step(y,.42)+.0,smoothstep(.82,1.,y)))+vec3(.02,.0,.05),0.,1.);
 if(K_<4.5){float t=y*1.02;return clamp(vec3(smoothstep(.44,.62,t),smoothstep(.12,.38,t)-smoothstep(.70,.96,t)*.92,1.-smoothstep(.30,.50,t))+smoothstep(.95,1.02,t),0.,1.)*mix(.55,1.,smoothstep(0.,.25,t));}
 if(K_<5.5){float v=min(ho*1.25,.62);return mix(vec3(v),mix(vec3(.95,.12,.04),vec3(1.,.86,.25),smoothstep(.45,1.,b)),on)+r*.02;}
 float e=smoothstep(.05,.30,abs(h-a)*2.4)*step(.02,a),v=ho*1.35;return mix(mix(vec3(.55,.75,.80)*v,vec3(.75,.42,.14)*(.35+.4*b),on*.55),vec3(1.,.66,.16),e)+r*.02;}
// the camera measures the light itself and lifts dark places
float auto_(){float a=dot(textureLod(LV,vec2(.5),9.).rgb,vec3(.3,.59,.11))*ex*(ae>.5?exp2(texelFetch(EX,ivec2(0),0).r):1.);if(cZ.w>2.5)a/=max(cL.x,.01);return clamp(.13/max(a,1e-5),1.,5.);}
void pic(){vec2 u=q*.5+.5;
 for(int i=0;i<hN;i++){float as=float(textureSize(S,0).x)/float(textureSize(S,0).y);vec2 e=(u-hz[i].xy)*vec2(as,1.)/hz[i].z;float f=exp(-dot(e,e)*2.2)*hz[i].w;if(f>.02&&ds(u)>hd[i])u+=f*hz[i].z*.030*vec2(sin(e.y*13.-time*11.+sin(e.x*7.+time*5.)*1.7),cos(e.x*11.+e.y*8.-time*13.)*.6);}if(scp.w>.5&&scp.w<2.5){vec2 e=(u-.5)*vec2(scp.y,1.);float r=min(dot(e,e)/(scp.x*scp.x),1.2);u=.5+(u-.5)*(1.-.030*r*r);}if(md==3){vec2 z=vec2(textureSize(S,0)),n=min(z,vec2(620.*z.x/z.y,620.));u=(floor(u*n)+.5)/n;}vec3 c=textureLod(S,u,0.).rgb;if(cmB>0.&&scp.w<.5&&textureLod(D,u,0.).r>.0601){vec4 t=textureLod(WV,u,0.);c=mix(c,t.rgb/max(t.a,.02),cmB);}if(scp.w>.5&&scp.w<2.5){vec2 e=(u-.5)*vec2(scp.y,1.);float r=min(dot(e,e)/(scp.x*scp.x),1.2),k=scp.z*r*r*2.;c.r=textureLod(S,.5+(u-.5)*(1.+k),0.).r;c.b=textureLod(S,.5+(u-.5)*(1.-k),0.).b;c*=1.-.20*r*r;}if(vw>.5){if(texture(D,u).r>.99999)c=vec3(.13,.19,.27);c=clamp(c,0.,1.);o=vec4(c,dot(c,vec3(.3,.59,.11)));return;}
  // the eye focuses on what is near: from half a kilometre on everything grows softer. Only far things are mixed, so nothing near gets a glow
  if(df.z>0.&&texture(D,u).r<.99999){float r=ds(u),k=smoothstep(500.,3800.,r)*df.z;if(k>.0003){vec2 a=vec2(k*float(textureSize(S,0).y)/float(textureSize(S,0).x),k);float w=1.;for(int i=0;i<10;i++){float t=float(i)*2.39996,m=sqrt((float(i)+.6)/10.);vec2 p=u+vec2(cos(t),sin(t))*a*m;float q=smoothstep(350.,800.,ds(p))*step(texture(D,p).r,.99999);c+=min(textureLod(S,p,0.).rgb,vec3(6.))*q;w+=q;}c/=w;}}
  c+=texture(B,u).rgb*bl;if(md==5){vec3 t=warm(u,c);o=vec4(t*(1.-.16*dot(q,q)),dot(t,vec3(.3,.59,.11)));return;}if(md==3){ // the camera of the drone: coarse pixels, hard contrast, lines and grain
  vec2 px=1.4/vec2(textureSize(S,0));vec3 nb=(textureLod(S,u+vec2(px.x,0.),0.).rgb+textureLod(S,u-vec2(px.x,0.),0.).rgb+textureLod(S,u+vec2(0.,px.y),0.).rgb+textureLod(S,u-vec2(0.,px.y),0.).rgb)*.25;float x=dot(c,vec3(.42,.45,.13))*gn,y=1.-exp(-x*1.15);y+=clamp((y-(1.-exp(-dot(nb,vec3(.42,.45,.13))*gn*1.15)))*1.1,-.12,.2);y=max(y,0.);y=smoothstep(.03,.98,pow(y,.92));y=mix(y,y*y*(3.-2.*y),.45)*.92;y+=.10*y*max(0.,1.-y*2.6);float h=fract(sin(dot(floor(u*vec2(500.,281.))+fract(time*9.)*71.,vec2(12.9898,78.233)))*43758.5),r=fract(sin(floor(u.y*281.)*7.13+floor(time*24.)*3.7)*4371.3);y+=(h-.5)*.085*(1.15-y)+(r>.992?.05:0.);y*=.90+.10*sin(gl_FragCoord.y*2.1);o=vec4((vec3(.035,.86,.20)*y+vec3(.62,.55,.55)*smoothstep(.72,1.05,y)+vec3(0.,.018,.006))*(1.-.30*dot(q,q)),y);return;}
 // your own goggles: two round tubes, green light with grain, halos around lamps, black outside. df.w: how far they have come down
 vec3 nc=vec3(0);vec2 nm=vec2(0);if(md==4){vec2 z=vec2(textureSize(S,0));float as=z.x/z.y,R=min(1.16,as*1.42),cx=clamp(as-1.12,0.,.72),s=length(vec2(max(abs(q.x*as)-cx,-cx),q.y-(1.-df.w)*2.7))/R;s=min(s,length(vec2(abs(q.x*as)-cx,q.y-(1.-df.w)*2.7))/R);
  float x=(dot(c,vec3(.40,.48,.12))+dot(texture(B,u).rgb,vec3(.40,.48,.12))*bl*1.5)*gn,y=pow(1.-exp(-x*1.1),.85);y+=.10*y*max(0.,1.-y*2.6);vec2 g=floor(gl_FragCoord.xy*min(1.,820./z.y));float h=fract(sin(dot(g+fract(time*7.)*83.,vec2(12.9898,78.233)))*43758.5),j=fract(sin(dot(floor(g*.5)+fract(time*5.)*47.,vec2(39.346,11.135)))*24634.6);y+=((h-.5)*.10+(j-.5)*.07)*(1.15-y)+(h>.9992?.35:0.);y=max(y,0.)*(1.-.34*s*s*s);
  nc=tv.x>.5?warm(u,c)*(1.-.30*s*s*s):vec3(.10,.94,.30)*y+vec3(.62,.32,.44)*smoothstep(.70,1.05,y)+vec3(0.,.020,.007);nm=vec2(1.-smoothstep(.93,1.,s),1.-smoothstep(1.17,1.20,s));if(df.w>=1.){o=vec4(nc*nm.x,y*nm.x);return;}}
 if(md==2){float x=dot(c,vec3(.35,.5,.15))*gn;float y=1.-exp(-x);y=pow(y,.82);y+=.10*y*max(0.,1.-y*2.6);float g=fract(sin(dot(floor(gl_FragCoord.xy*.7)+fract(time*7.)*83.,vec2(12.9898,78.233)))*43758.5);y=y*(.94+.06*sin(gl_FragCoord.y*1.9))+(g-.5)*.10*(1.1-y);c=vec3(.05,.98,.24)*y+vec3(.55,.5,.45)*smoothstep(.82,1.1,y);o=vec4(c*(1.-.22*dot(q,q)),y);return;}if(md==1&&!(dot(c,c)<1e8))c=vec3(.03);c*=ex*(cZ.w>2.5?auto_():1.)*(ae>.5?exp2(texelFetch(EX,ivec2(0),0).r):1.);if(md==1)c=min(c,vec3(.80));c=graded(c);if(md==1)c=mix(c,c*c*(3.-2.*c),.22);
 // what happens to you (Play.sitNow). sa: colour, contrast, darker edges, paleness; st: tint
 else{float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sa.x);c=max((c-.42)*sa.y+.42,0.)*st;c=mix(c,vec3(.98,.955,.92),sa.w);c*=1.-sa.z*smoothstep(.25,1.9,dot(q,q));}{float v=1.+vg*dot(q,q)*.092;c*=1./(v*v);}c+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5)-.5)*.012*gra;
 if(md==4)c=mix(c*(1.-nm.y),nc,nm.x);if(bg.a>0.&&texture(D,u).r>.99999)c=bg.rgb;o=vec4(c,dot(c,vec3(.3,.59,.11)));}
void back(){vec3 h=cH*vec3(q,1.);vec2 v=h.xy/(abs(h.z)<1e-6?1e-6:h.z),fw=max(fwidth(v),vec2(1e-5)),u=q*.5+.5,px=1./vec2(textureSize(D,0));if(h.z<=0.)return;vec2 e=max(abs(v-.5)-.5,vec2(0))*vec2(1.5,1.);float d=length(e);
 // the light of the screen falls on the camera and on your hands
 if(d>0.&&cL.y>0.&&textureLod(D,u,0.).r<.06){float g=cL.y*exp(-d*2.4);o.rgb=o.rgb*(1.+g*2.4)+g*vec3(.008,.010,.010);}
 vec2 a=clamp((.5-abs(v-.5))/fw+.5,0.,1.);float m=a.x*a.y;if(m<=0.)return;
 // a finger may lie before it
 float zp=dot(cZ.xyz,vec3(q,1.)),s=0.;for(int i=0;i<4;i++)s+=step(zp-1.2e-5,textureLod(D,u+px*vec2((i&1)==0?-.5:.5,i<2?-.5:.5),0.).r);m*=s*.25;
 float l=log2(max(fw.x*720.,fw.y*480.));vec4 i=textureLod(UI,v,max(l-.35,0.));vec3 w=vec3(.004,.005,.006);if(cZ.w<1.5){vec3 r=cR*vec3(vec2(v.x*2.-1.,1.-v.y*2.)*cT.xy,-1.);vec2 t=clamp(r.xy/max(-r.z,.05)*cT.zw*.5+.5,0.,1.);vec3 c=textureLod(LV,t,max(l-.6+log2(float(textureSize(LV,0).x)/720.),0.)).rgb;w=graded(min(c,vec3(60.))*ex*(ae>.5?exp2(texelFetch(EX,ivec2(0),0).r):1.)*auto_()*cL.x);}
 w=w*(1.-i.a)+i.rgb;w=w*.95+o.rgb*.16;if(md==4){float y=dot(w,vec3(.35,.5,.15));w=vec3(.10,.94,.30)*pow(y,.8);}o.rgb=mix(o.rgb,w,m);o.a=dot(o.rgb,vec3(.3,.59,.11));}
void glass_(){vec2 e=(q-pip.xy)*vec2(pi2.y,1.)/pip.z;float r=length(e);if(r>1.10)return;o.rgb*=mix(1.,mix(.35,1.,smoothstep(1.01,1.10,r)),pi2.x);if(r>1.03)return;vec2 u=clamp((e*(.955+.045*r*r)*pi2.z+pi3.xy)*.5+.5,0.,1.);float k=.6/pi2.w;vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(textureLod(LV,u+k*vec2((i&1)==0?-1.:1.,i<2?-1.:1.),0.).rgb,vec3(60.));c*=.25;
 if(md==4){float y=pow(1.-exp(-dot(c,vec3(.40,.48,.12))*gn*1.1),.85);c=vec3(.10,.94,.30)*y+vec3(.62,.32,.44)*smoothstep(.70,1.05,y);}
 else{c=graded(c*ex*(ae>.5?exp2(texelFetch(EX,ivec2(0),0).r):1.));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sa.x);c=max((c-.42)*sa.y+.42,0.)*st;c=mix(c,vec3(.98,.955,.92),sa.w);}
 c=mix(c,vec3(.36,.62,.50),.05*smoothstep(.4,1.,r));c*=(1.-.95*smoothstep(.82,1.14,length(e-pi3.zw)))*(1.-.65*smoothstep(.92,1.,r));
 float g=r/pip.w;c=mix(c,vec3(1.,.13,.07),1.-smoothstep(.55,1.,g))+vec3(.32,.02,.01)*exp(-g*g*.45);
 float m=pi2.x*(1.-smoothstep(.985,1.015,r));o.rgb=mix(o.rgb,c,m);o.a=dot(o.rgb,vec3(.3,.59,.11));}
void main(){if(scp.w<.5){pic();if(cZ.w>.5&&cZ.w<2.5)back();if(pi2.x>0.)glass_();return;}
 // the camera: only what lies in the frame of the viewfinder
 if(scp.w>2.5){vec2 a=abs(q)*.5*vec2(scp.y,1.);if(a.y>scp.x||a.x>scp.x*scp.z)o=vec4(.014,.016,.016,.015);else pic();return;}
 vec2 p=q*.5*vec2(scp.y,1.)/scp.x;float r_=length(p);
 if(r_<=1.01){pic();float e=length((p-sce.xy)/max(sce.z,.1)),d=1.-smoothstep(.80,1.05,e)*.98;vec2 g=(p-vec2(-.28,.86))*vec2(1.6,4.);vec3 c=mix(o.rgb,scc,.075*smoothstep(.55,1.,r_)+.10*exp(-dot(g,g)*2.2));c*=d*(1.-.92*smoothstep(.975,1.005,r_));o=vec4(c,dot(c,vec3(.3,.59,.11)));return;}
 // beside the scope: what your free eye sees, out of focus (core/around-scope.js), and the ring of the eyepiece
 vec3 w_=vec3(.010,.011,.012);if(scp.w>1.5&&r_>1.12){vec3 p_=wM*vec3(q*wT.xy,-1.);float z_=max(-p_.z,.08);/* where the kept picture ends, its edge goes on as soft colour, until the next one is there */vec2 v_=p_.xy/z_*wT.zw,m_=max(abs(v_)-vec2(.97),vec2(0));float l_=8.*smoothstep(0.,.55,max(m_.x,m_.y));vec2 b_=vec2(min(.5,exp2(l_)*.5/640.),min(.5,exp2(l_)*.5/360.));vec4 t_=textureLod(WV,clamp(v_*.5+.5,b_,1.-b_),l_);w_=t_.rgb/max(t_.a,.02);
   if(md==4){float y_=pow(1.-exp(-dot(w_,vec3(.40,.48,.12))*gn*1.1),.85);w_=tv.x>.5?vec3(.97,1.,1.02)*y_*.55:vec3(.10,.94,.30)*y_;}else{w_*=ex*(ae>.5?exp2(texelFetch(EX,ivec2(0),0).r):1.);w_=graded(w_);}w_*=mix(.90,.66,smoothstep(1.,2.3,r_));}
 float h=(r_-1.058)/.0085;vec3 k=vec3(.013,.015,.016)+vec3(.085,.095,.10)*exp(-h*h);w_=mix(w_,k,1.-smoothstep(1.13,1.36,r_));w_+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.008;o=vec4(w_,dot(w_,vec3(.3,.59,.11)));}`;
// UPSCALER: brings the drawn picture to the real pixels of the screen. Curves through 16 dots instead of 4, so edges stay firm,
// then a little sharpening that never goes beyond the colours around it. k: how much sharpening, 1 = sizes differ
const FUP=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S;uniform vec2 sz,k;
void main(){vec2 u=(q*.5+.5)*sz;vec3 r;if(k.y>.5){vec2 c=floor(u-.5)+.5,f=u-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),wm=w1+w2,a=(c-1.)/sz,b=(c+w2/wm)/sz,d=(c+2.)/sz;
   float e0=wm.x*w0.y,e1=w0.x*wm.y,e2=wm.x*wm.y,e3=w3.x*wm.y,e4=wm.x*w3.y;r=(textureLod(S,vec2(b.x,a.y),0.).rgb*e0+textureLod(S,vec2(a.x,b.y),0.).rgb*e1+textureLod(S,b,0.).rgb*e2+textureLod(S,vec2(d.x,b.y),0.).rgb*e3+textureLod(S,vec2(b.x,d.y),0.).rgb*e4)/(e0+e1+e2+e3+e4);}
 else r=texelFetch(S,ivec2(u),0).rgb;
 if(k.x>0.){vec2 p=1./sz,v=u/sz;vec3 a=textureLod(S,v-vec2(p.x,0),0.).rgb,b=textureLod(S,v+vec2(p.x,0),0.).rgb,c=textureLod(S,v-vec2(0,p.y),0.).rgb,d=textureLod(S,v+vec2(0,p.y),0.).rgb,m=textureLod(S,v,0.).rgb,lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d))),e=(hi-lo)*(.08+.14*min(k.x,1.5));float lm_=dot(lo,vec3(.3,.6,.1)),hm_=dot(hi,vec3(.3,.6,.1)),w_=-.19*sqrt(clamp(min(lm_,1.-hm_)/max(hm_,1e-3),0.,1.));r=clamp(r+k.x*((m+(a+b+c+d)*w_)/(1.+4.*w_)-m),lo-e,hi+e);}
 o=vec4(r,1);}`;
const FFX=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S;uniform vec2 px;
void main(){vec2 u=q*.5+.5;vec4 M=textureLod(S,u,0.);float m=M.a,a=textureLod(S,u+vec2(-1,-1)*px,0.).a,b=textureLod(S,u+vec2(1,-1)*px,0.).a,c=textureLod(S,u+vec2(-1,1)*px,0.).a,d=textureLod(S,u+vec2(1,1)*px,0.).a;float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));if(hi-lo<max(.03,hi*.09)){o=vec4(M.rgb,1);return;}
 vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=max((a+b+c+d)*.03125,.0078);r=clamp(r/(min(abs(r.x),abs(r.y))+k),-8.,8.)*px;vec3 A=.5*(textureLod(S,u+r*(1./3.-.5),0.).rgb+textureLod(S,u+r*(2./3.-.5),0.).rgb),B=A*.5+.25*(textureLod(S,u-r*.5,0.).rgb+textureLod(S,u+r*.5,0.).rgb);float l=dot(B,vec3(.3,.59,.11));o=vec4(l<lo||l>hi?A:B,1);}`;

// window glass: reflects sky and sun by angle, tints what is behind it
const VSG=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;layout(location=4)in vec4 a;layout(location=5)in vec4 b;layout(location=6)in vec4 c;layout(location=7)in vec4 d;uniform mat4 VP;out vec3 w,N;out vec2 uv;flat out vec3 id;flat out vec3 nl;
void main(){mat4 M=mat4(a,b,c,d);w=(M*vec4(p,1)).xyz;N=mat3(M)*n;uv=t;nl=n;id=vec3(floor(t.x),floor(t.y),fract(d.x*.137+d.z*.371));gl_Position=VP*vec4(w,1);}`;
// glass in its frame: smooth in the middle, dusty along the edges, wiped clean on windscreens. Every pane sits a little differently, so a row of windows never
// mirrors the same picture. Drops and running streaks in rain, frost from the edges in winter. In haze, rain and snow it fades exactly as the wall around it
const FSG=`#version 300 es
precision highp float;in vec3 w,N;in vec2 uv;flat in vec3 id;flat in vec3 nl;uniform vec3 eye,sunD,sunC,skyC,gndC,fogC,zen;uniform samplerCube sK;uniform float cuK,sunK,qual,wet,snowy,time,fK;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 V=normalize(eye-w),n=normalize(N);float dd=length(eye-w),ro=.07,dirt=0.,white=0.;
 if(qual>.5){float veh=step(63.5,id.x),sd=h2(vec2(id.x*3.1+7.,id.z*91.)),hh=floor(id.y/64.);vec2 z=vec2(id.y-hh*64.,hh)*.1,f=(vec2(uv.x-id.x,uv.y-id.y)-.002)/.996,m=f*z;vec3 T=normalize(abs(n.y)>.9?vec3(1,0,0):cross(vec3(0,1,0),n)),B=cross(n,T);
  n=normalize(n+(T*(sd-.5)+B*(h2(vec2(sd*77.,3.))-.5))*mix(.035,.012,veh)+(T*(vn(m*1.7+sd*40.)-.5)+B*(vn(m*1.7+sd*70.)-.5))*.012);
  float e=min(min(m.x,z.x-m.x),min(m.y,z.y-m.y)),c=length(vec2(min(m.x,z.x-m.x),min(m.y,z.y-m.y))),q=vn(m*9.+sd*30.)*.6+vn(m*31.)*.4;dirt=(1.-smoothstep(.0,.13,e+(q-.5)*.09))*.8+(1.-smoothstep(.03,.20,c+(q-.5)*.1))*.5+.10*vn(m*2.3+sd*9.);dirt*=.65+.7*h2(vec2(sd*31.,8.));
  // windscreens: two arcs wiped by the wipers, with a line of dirt where they turn back
  if(veh>.5&&nl.z>.5&&z.x>.5){float x=abs(m.x-z.x*.5),r=length(vec2(x-z.x*.25,m.y+.05))/min(z.y*.98,z.x*.36);float in_=(1.-smoothstep(.97,1.02,r))*smoothstep(.03,.06,m.y);dirt=mix(max(dirt,.32*q+.1),.02,in_)+.22*(1.-smoothstep(.0,.05,abs(r-1.)))*step(.05,m.y);}
  dirt=clamp(dirt,0.,1.);ro=mix(.07,.45,dirt);
  if(wet>0.){float fx=1.-smoothstep(8.,25.,dd);vec2 g=m/vec2(.022,.03),k=floor(g),r=fract(g)-.5;float h=h2(k+sd*13.),s=length(r-(vec2(h2(k+3.),h2(k+5.))-.5)*.5)/(.12+.2*h),dr=step(.55,h)*(1.-smoothstep(.5,1.,s));vec2 d=(r-(vec2(h2(k+3.),h2(k+5.))-.5)*.5)*dr*2.2;
    float col=floor(m.x/.05),ph=h2(vec2(col,sd*51.)),y=fract(m.y/.9+time*(.10+.22*ph)+ph*7.),wv=(vn(vec2(m.y*9.,col))-.5)*.02,l=abs(m.x-(col+.5)*.05-wv),st=step(.45,ph)*(1.-smoothstep(.002,.006,l))*smoothstep(.0,.05,y)*(1.-smoothstep(.35,1.,y));d.x+=st*sign(m.x-(col+.5)*.05-wv)*.6;n=normalize(n+(T*d.x+B*d.y)*fx);dirt*=.6;white+=(dr*.10+st*.12)*fx;ro=mix(ro,.07,max(dr,st));}
  if(snowy>0.){float fr=(1.-smoothstep(.02,.17,e+(q-.5)*.12))+(1.-smoothstep(.08,.26,c+(vn(m*14.+3.)-.5)*.16))*.8;fr=clamp(fr*(.55+.6*vn(m*vec2(60.,60.)+vn(m*23.)*4.)),0.,1.);ro=mix(ro,.60,fr);white+=fr*.42;}}
 if(dot(n,V)<0.)n=-n;float nv=max(dot(n,V),.02),f=.05+.95*pow(1.-nv,5.)*(1.-ro*.6);vec3 r=reflect(-V,n),s=r.y>0.?mix(fogC,zen,1.-exp(-r.y*3.2)):mix(fogC,gndC*1.6,min(1.,-r.y*4.));if(cuK>.5)s=textureLod(sK,r,max(ro*5.,.35)).rgb;
 float h;if(qual>.5){vec3 H=normalize(sunD+V);float a=ro*ro+.004,nh=max(dot(n,H),0.),k=nh*nh*(a*a-1.)+1.;h=sunK*step(0.,dot(n,sunD))*min(a*a/(3.1416*k*k)*.25/nv,9.)*(.05+.95*pow(1.-max(dot(V,H),0.),5.))*max(dot(n,sunD),0.)*1.2;}else h=sunK*pow(max(dot(r,sunD),0.),420.)*9.*(f+.1);
 // dust and frost are lit like any matt thing. Never so thick that a guard behind the glass could not be seen
 float d=min(dirt*.20+white,.42);vec3 du=mix(vec3(.30,.27,.22),vec3(.80,.85,.9),clamp(white*3.,0.,1.))*(skyC*.8+gndC*.3+sunC*sunK*max(abs(dot(n,sunD))*.35,0.));
 o=vec4(s*(f+.05)+sunC*h+skyC*vec3(.006,.016,.015)+du*d,clamp(f+.2*(1.-d)+d+min(h,1.)*.5,0.,.95))*exp(-(dd*dd/(dd+min(.35/max(fK,1e-5),12.))+max(dd-2000.,0.)*.95)*max(fK,0.)*(.80+.35*exp(-max(w.y,0.)/520.)));}`;
