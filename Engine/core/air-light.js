"use strict";
// LIGHT IN THE AIR: shafts of sun through trees, windows and gates, beams of lamps, ground mist that drifts, veils of rain, and wide bands of light under
// broken clouds. Each line of sight is followed in a few steps through the shadow maps that are there already. It is worked out small, each picture is added
// to the ones before it (as the clouds do), and then laid over the finished land without crossing the edges of things.
// The haze itself stays in fogIt (materials/shaders.js). What is added here is taken off there (aL), so the air is not brighter on the whole. Low has only the lamp beams

const AIRQ=[[4,0],[4,16],[4,20]],AIRR=120;// on Low, Medium, High: how much smaller than the screen, steps; how far the steps go, in metres
const MISTN=64,MISTC=40;                  // the map of hollows for the mist: points on a side, metres between two of them
// kinds of lamps (kd in World.near8): strength of the beam, length in metres, cosine of its edge
const BEAMS=[[1.15,120,.982],[.50,35,.86],[.30,14,.45],[.06,7,-2]];
const FAL=()=>`#version 300 es
${COMMON}
in vec2 q;out vec4 o;uniform sampler2D D,vT;uniform vec3 X,Y,Z;uniform vec2 tn,of,nf;uniform mat4 MZ[4],LM[4];uniform vec4 zW[4],zU,LF,LT[4],LA,BK[8],a0,a1,vP,EX[4],SM[2];uniform vec3 EC[4],a2;
// a0: steps, number of the picture, in a room, mist. a1: rain, snow, dust, how patchy the fog is. vP: middle of the map of hollows, one over its size, is there one
float hg(float c,float g){return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
// a2: how strong the added light is, brightest it may get, metres the steps reach. EX, EC: balls of light in the air. SM: thick smoke that takes the sun away behind it
vec3 ball(int i,vec3 d,float s){vec4 e=EX[i];vec3 c=eye-e.xyz;float R2=e.w*e.w,t=-dot(c,d),h=dot(c,c)-t*t;if(e.w<=0.||h>=R2)return vec3(0);float m=sqrt(R2-h),a=max(-m,-t),b=min(m,s-t);if(b<=a)return vec3(0);float A=1.-h/R2;vec3 u=vec3(a,b,0);float F=A*A*(b-a)-2.*A*(b*b*b-a*a*a)/(3.*R2)+(b*b*b*b*b-a*a*a*a*a)/(5.*R2*R2);return EC[i]*F/e.w;}
float murk(vec3 p){float k=0.;for(int i=0;i<2;i++){if(SM[i].w<=0.)continue;vec3 c=SM[i].xyz-p;float t=dot(c,sunD),h=dot(c,c)-t*t,r=SM[i].w*SM[i].w;if(t>0.&&h<r)k+=sqrt(r-h)*.35;}return exp(-k);}
// does the sun reach this point? The finest zone that holds it. Beyond 70 m the shafts fade before they get coarse
float lit(vec3 p,float t){for(int i=0;i<int(zU.z);i++){if(zW[i].w<.5)continue;vec3 c=(MZ[i]*vec4(p,1)).xyz;vec2 e=abs(c.xy-.5);if(max(e.x,e.y)>.47||c.z>=1.||zW[i].w<1.5&&abs(c.z-.5)/zW[i].y*zW[i].x>.67)continue;float s=textureLod(sZ,vec3((c.xy+vec2(i&1,i>>1))*vec2(.5,.5*zU.w),c.z-.05*zW[i].y),0.);return mix(s,1.,smoothstep(a2.z*.58,a2.z,t));}return 1.;}
// curtains of rain: wide grey veils that hang from the clouds to the ground and wander with the wind, thick here and open there
float veil_(vec2 p){if(a1.x<=0.)return 0.;vec2 w=p-wnd_*time*1.5;float a=textureLod(nA,w/610.+.2,0.).r,b=textureLod(nA,w.yx/233.+.6,0.).r;return min(a1.x,2.2)*.0018*smoothstep(.40,.74,a*.68+b*.32);}
float open_(vec3 p){vec3 c=(MS*vec4(p,1)).xyz;vec2 e=abs(c.xy-.5);return onS.z<=0.||max(e.x,e.y)>.49?1.:textureLod(sS,c-vec3(0,0,.0012),0.);}
// mist lies in the hollows, 2 to 12 m deep, thicker beside water, in patches of 60 and 14 m that drift with the wind
float mist(vec3 p){if(a0.w<=0.)return 0.;vec2 u=(p.xz-vP.xy)*vP.z+.5;vec2 e=abs(u-.5);float in_=1.-smoothstep(.40,.5,max(e.x,e.y));if(in_<=0.)return 0.;vec4 v=textureLod(vT,u,0.);float y=p.y-v.r;if(y>14.)return 0.;vec2 w=p.xz-wnd_*time;float a=textureLod(nA,w/480.,1.).r,b=textureLod(nA,w*1.13/112.+.3,0.).r,c=textureLod(nA,(w*1.9+p.y*3.)/37.+.6,0.).r,n=smoothstep(.24,.82,a*.50+b*.33+c*.17)*(.62+.76*smoothstep(.30,.72,c*.6+b*.4));
 float top=mix(1.6,9.,clamp(a*.75+v.g*.45-.1,0.,1.))*(.75+.5*c);return a0.w*.034*in_*(.16+1.15*n)*(.35+.9*v.g)*exp(-max(y,0.)/max(top*.42,.6))*(1.-smoothstep(top*.7,top*1.5,y));}
// sheets of rain or snow that the storm drives past, one after the other: for a moment the land behind is gone, then it opens again
float sheet_(vec3 p,float t){float k=clamp(max(a1.x,a1.y)/1.8,0.,1.);if(k<=0.)return 0.;vec2 w=p.xz-wnd_*time*3.2;float a=textureLod(nA,w/140.+p.y*.0021,0.).r,b=textureLod(nA,w.yx/47.+p.y*.0065+.4,0.).r;return k*fK*1.5*smoothstep(.44,.72,a*.64+b*.36)*smoothstep(4.,22.,t);}
// the light in one lamp's cone along the line of sight, worked out with a formula, so there is no grain in it
vec3 beam(int i,vec3 d,float s,float j){vec4 K=BK[i];vec3 co=eye-LP[i].xyz,A=LD[i].xyz;float tc=-dot(co,d),qq=dot(co,co),h2_=max(qq-tc*tc,0.),R=K.z;if(h2_>R*R)return vec3(0);float m=sqrt(R*R-h2_),ta=max(tc-m,0.),tb=min(tc+m,s);
 if(K.w>-1.){float c2=K.w*K.w,da=dot(d,A),ca=dot(co,A),a=da*da-c2,b=da*ca-c2*dot(d,co),c=ca*ca-c2*qq,e=b*b-a*c;
  if(e<=0.){if(a<=0.||c<=0.)return vec3(0);}else{e=sqrt(e);float r0=(-b-e)/a,r1=(-b+e)/a;if(a<0.){float x=r0;r0=r1;r1=x;if(ca+da*(r0+r1)*.5<=0.)return vec3(0);ta=max(ta,r0);tb=min(tb,r1);}else if(da>0.)ta=max(ta,max(r0,r1));else tb=min(tb,min(r0,r1));}}
 if(tb<=ta+.001)return vec3(0);float h=sqrt(h2_)+.30,I=(atan((tb-tc)/h)-atan((ta-tc)/h))/h,f=0.,w=0.;
 for(int k=0;k<4;k++){float t=mix(ta,tb,(float(k)+.5)/4.);vec3 v=co+d*t;float r=length(v),x=K.w>-1.?smoothstep(K.w,1.,dot(v,A)/max(r,.05)):1.,g=1./(r*r+.4);f+=x*(.15+.85*x)*g*pow(max(1.-r/R,0.),.8);w+=g;}
 f/=w;float on=1.;
 if(a0.x>0.&&i<4&&LF[i]>0.&&f>.002){on=0.;w=0.;for(int k=0;k<12;k++){float t=mix(ta,tb,(float(k)+j)/12.);vec3 p=eye+d*t,v=co+d*t;float g=1./(dot(v,v)+1.),r=1.;vec4 c=LM[i]*vec4(p,1);if(c.w>LT[i].y){vec3 u=c.xyz/c.w;vec2 e=abs(u.xy-.5);if(max(e.x,e.y)<.49)r=textureLod(sZ,vec3(LA.xy+(vec2(i&1,i>>1)+u.xy)*LA.zw,u.z-.03*LT[i].w/(c.w*c.w)),0.);}on+=r*g;w+=g;}on=mix(1.,on/w,LF[i]);}
 // a searchlight is a narrow bundle from a wide mirror: its light spreads with the square of the distance, counted from 5 m behind the glass, and the air takes some of it on the way
 if(K.w>.9){float rm=length(co+d*mix(ta,tb,.5));I=(tb-ta)*7./((rm+5.)*(rm+5.))*exp(-rm*(.004+fK*1.2));}
 float md=mix(ta,tb,.4),ph=.55+.9*pow(max(dot(-normalize(co+d*md),-d)*.5+.5,0.),3.);I=I/(1.+I*(K.w>.9?.5:1.3));
 // however thick the air is, a beam stays something you can see through
 vec3 l=LC[i]*I*f*on*K.x*ph*exp(-md*(fK*1.2+a1.z*.05+a1.y*.004));return l/(1.+max(l.r,max(l.g,l.b))*1.6);}
void main(){vec2 k=(q+of)*tn;vec3 dv=X*k.x+Y*k.y-Z,d=normalize(dv);float z=textureLod(D,q*.5+.5,0.).r,s=.5;if(z>=.0601){z=(z-.06)/.94*2.-1.;s=z>=.99999?1e5:2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x))*length(dv);}
 float j=fract(texelFetch(nB,ivec2(gl_FragCoord.xy)&511,0).a+a0.y*.618034),T=1.;vec3 L=vec3(0);int N=int(a0.x);
 if(N>0){float E=min(s,a2.z),c=dot(d,sunD),Ph=.0058*hg(c,.7),Pd=.045+.035*hg(c,.7),Pm=.024+.030*min(hg(c,.62),6.),lo=.80+.35*exp(-max(eye.y+d.y*E*.4,0.)/520.),t0=0.;vec2 ri=inR(d);bool tu=inIa[0].w>0.;vec3 amb=airAt(d),S=sunC*sunK,sh_=amb*.42*min(1.,sunK*dot(sunC,vec3(.34))*2.);float wt=clamp(a1.x+a1.y,0.,1.),ws=max(wt,smoothstep(.003,.009,fK));
  for(int i=0;i<N;i++){float t1=E*pow(float(i+1)/float(N),1.65),ds=t1-t0,t=mix(t0,t1,j);t0=t1;vec3 p=eye+d*t;float nr=t>ri.x&&t<ri.y?0.:1.,op=tu&&nr<.5?0.:open_(p),rb=fK*lo*nr,m=nr>.5?mist(p)+sheet_(p,t)*op:0.,v=tu&&nr<.5?0.:sunK>0.?mix(lit(p,t),1.,.85*wt)*murk(p):0.,
    // under a roof or under trees there is more dust in the air
    du=(tu&&nr<.5?0.:max(min(rb*3.,.012),mix(.0016,nr>.5?.012:.007,a0.z))*(1.-op))*(1.-.5*wt),pt=0.;
   // fog and rain come in clouds and veils, thicker here and thinner there, the same on the whole
   if(a1.w>0.){vec2 w=p.xz-wnd_*time;float n=textureLod(nA,(w+p.y*2.)/480.,1.).r*.6+textureLod(nA,(w*1.1+p.y*3.)/112.+.5,0.).r*.4;pt+=(n-.5)*rb*a1.w;}
   if(a1.x>0.){vec2 w=p.xz-wnd_*time*2.6;pt+=(textureLod(nA,w/170.+p.y*.0016,0.).r-.5)*.0042*nr*min(a1.x,2.5)*smoothstep(6.,30.,t);}
   // it may get thicker as it likes, but hardly thinner than nothing. And what thick fog does far away is hidden by the fog before it
   if(ws>0.)pt=clamp(pt,-.0008,.03);float rh=rb*mix(1.,exp(-rb*t),smoothstep(.006,.015,rb));
   float x=m+pt+du*.3,tr=exp(-x*ds),in_=T*(1.-tr)/max(abs(x),1e-6)*sign(x);if(abs(x)<1e-6)in_=T*ds;
   float dp_=1.-T,sc_=mix(1.,.34,smoothstep(.15,.85,dp_));L+=in_*(S*v*(rh*Ph+(m*.40*sc_+du)*Pm*a2.x)+sh_*rh*(1.-.5*ws)*(v-1.)*step(.001,sunK)*a2.x+amb*(m*mix(.62,1.,mix(1.,v,step(.001,sunK)))*mix(.35,1.,op)+pt+du*.3*op*.8));T*=tr;}
  // farther away only the mist is followed, in long steps
  for(int i=0;i<4;i++)L+=ball(i,d,s)*mix(1.,T,.5)*a2.x;
  if(a0.w>0.&&s>a2.z){float e=min(s,a1.x>0.?3200.:1300.),a=a2.z;for(int i=0;i<9;i++){float b=min(e,a*1.45),t=mix(a,b,j),ds=b-a;if(ds<=0.)break;a=b;float m=t>ri.x&&t<ri.y?0.:mist(eye+d*t)+veil_(eye.xz+d.xz*t),tr=exp(-m*ds),v=exp(-t*fK);L+=T*(1.-tr)*amb*mix(.80,.94,v);T*=tr;}}
  /* however thick it is, you still make out the land behind it, and it is never brighter than the sky it gets its light from */if(a0.w>0.||wt>0.){float lm=dot(L,vec3(.21,.72,.07)),mx=max(dot(amb,vec3(.21,.72,.07))*(1.15+1.1*smoothstep(.55,.98,c)),.02),nT=max(T,mix(.16,.05,wt*clamp(fK*50.,0.,1.)));if(lm>mx*.7){float e=mx*.7+(mx*.5)*(1.-exp(-(lm-mx*.7)/(mx*.5)));L*=e/lm;}if(T<.999)L*=(1.-nT)/(1.-T);T=nT;}
  /* never more light than the air has, never less than none */T=clamp(T,.02,1.06);L=clamp(L,-amb*mix(.25,.08,ws),(amb+S*.6)*4.);/* where mist hides something, the mist itself is seen: never a black hole */if(!tu)L=max(L,amb*mix(.30,.62,ws)*max(1.-T,0.));}
 for(int i=0;i<nL;i++)if(BK[i].x>0.)L+=beam(i,d,s,j)*mix(1.,T,.7)*a2.x;
 L=min(L,vec3(a2.y));if(!(dot(L,L)<1e8))L=vec3(0);
 o=vec4(L,T);}`;
// add it to the pictures before. The place where the air was seen last time is taken half way to the thing behind it
const FAT=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S,H,D;uniform mat4 PV;uniform vec3 X,Y,Z,eye;uniform vec2 tn,of,px,nf;uniform float k0;
float lz(vec2 u){float z=textureLod(D,u,0.).r;if(z<.0601)return .5;z=(z-.06)/.94*2.-1.;return min(2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)),1e5);}
void main(){vec2 u=q*.5+.5;vec4 c=textureLod(S,u,0.),m=c,v=c*c;float w_=1.,z0=lz(u);for(int i=0;i<8;i++){int j=i<4?i:i+1;vec2 e=u+vec2(j%3-1,j/3-1)*px;vec4 s=textureLod(S,e,0.);float w=1./(1.+24.*abs(log2(lz(e)/z0)));m+=s*w;v+=s*s*w;w_+=w;}m/=w_;v=sqrt(max(v/w_-m*m,0.));vec2 k=(q+of)*tn;vec3 r=X*k.x+Y*k.y-Z;float z=textureLod(D,u,0.).r,s=1.;if(z>=.0601){z=(z-.06)/.94*2.-1.;s=min(2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x))*length(r),${AIRR}.)*.5;}
 vec4 p=PV*vec4(eye+normalize(r)*s,1);vec2 h=p.xy/p.w*.5+.5;if(k0>.99||p.w<=0.||min(h.x,h.y)<0.||max(h.x,h.y)>1.){o=mix(c,m,.5);return;}vec4 h_=textureLod(H,h,0.);if(!(dot(h_,h_)<1e8))h_=m;/* a broken point is not carried on from picture to picture */vec4 b=clamp(h_,m-v*1.35-.0006,m+v*1.35+.0006);o=mix(b,mix(c,m,.3),mix(k0,.25,clamp(length((h-u)/px)*.10,0.,1.)));}`;
// BANDS OF LIGHT under broken clouds: 12 long steps from 120 m to 6 km through the map of cloud shadows (engine/sky.js). At most 12 % brighter than the haze there
const FBD=()=>`#version 300 es
${COMMON}
in vec2 q;out vec4 o;uniform sampler2D D,cW;uniform vec4 cB_;uniform vec3 X,Y,Z;uniform vec2 tn,of,nf;uniform float bK;
void main(){vec2 k=(q+of)*tn;vec3 dv=X*k.x+Y*k.y-Z,d=normalize(dv);float z=textureLod(D,q*.5+.5,0.).r,s=0.;if(z>=.0601){z=(z-.06)/.94*2.-1.;s=z>=.99999?6000.:2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x))*length(dv);}s=min(s,6000.);{vec2 r=inR(d);if(s>r.x&&s<r.y){o=vec4(0,0,0,1);return;}}float b=0.,W=0.,t0=120.,me=textureLod(cW,vec2(.5),9.).g;
 for(int i=0;i<12;i++){float t1=min(t0*1.386,s),ds=t1-t0;if(ds<=0.)break;float t=t0+ds*.5;t0=t1;vec3 p=eye+d*t;if(p.y>cB_.w)break;vec2 u=(p.xz-sunD.xz/cB_.z*p.y)/8000.+cB_.xy,e=abs(u-.5);float r=max(e.x,e.y)>.49?me:textureLod(cW,u,clamp(log2(ds/40.),1.,4.)).g,w=exp(-t*fK)*(1.-exp(-ds*fK));b+=w*r;W+=w;}
 vec3 h=airAt(d);o=vec4(W>1e-4?h*W*.12*clamp((b/W-me)*5.,-.5,1.)*bK*(.7+.3*pow(max(dot(d,sunD),0.),2.)):vec3(0),1);}`;
// lay it over the picture. Of the four small points around, those at the same distance as this one count
const FAC=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S,B,D;uniform vec2 nf;uniform float on;
float lz(float z){if(z<.0601)return .5;z=(z-.06)/.94*2.-1.;return min(2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)),1e5);}
vec4 up(sampler2D t,vec2 u,float z){vec2 n=vec2(textureSize(t,0)),p=u*n-.5,i=floor(p),f=p-i;vec4 s=vec4(0);float w=0.;for(int k=0;k<4;k++){vec2 e=vec2(k&1,k>>1),c=clamp(i+e,vec2(0),n-1.);float a=lz(textureLod(D,(c+.5)/n,0.).r),g=mix(1.-f.x,f.x,e.x)*mix(1.-f.y,f.y,e.y)+.02;g/=.015+abs(log2(a/z));s+=g*texelFetch(t,ivec2(c),0);w+=g;}return s/w;}
void main(){vec2 u=q*.5+.5;float z=lz(textureLod(D,u,0.).r);o=up(S,u,z);if(on>.5)o.rgb+=up(B,u,z).rgb;}`;

Object.assign(Renderer.prototype,{
  // asked once at the beginning of a picture: 0 nothing, 1 only beams, 2 all. The haze must know it before the first thing is drawn
  airPlan(S){this.aN=this.aF=0;this.aB=false;if(S.md===3||S.md===5||!this.hdr||S.bg||S.flat||S.fogD===0||S.mir||S.view||this.wide>=1||!S.fill)return;const E=S.env,G=this.go;if(G.off.air)return;const full=this.qi>0;if(!full&&!this.beamsOf(S))return;
    try{if(!this.pAL){this.step='light in the air';this.pAL=this.prog(VQ,FAL());this.pAT=this.prog(VQ,FAT);this.pAC=this.prog(VQ,FAC)}if(!this.ready(this.pAL)||!this.ready(this.pAT)||!this.ready(this.pAC))return}catch(e){console.warn(e);G.off.air=1;return}
    if(!G.may('air'))return;this.aN=full?2:1;if(full)this.aF=1-Math.exp(-AIRR*(S.fogD??E.fogD)*thinAir(S)*1.12);this.beamsOf(S);this.aB=full&&this.bandsOf(S)&&!!this.sky.csN},
  // how much of the beams there is to see. Dry night air shows 15 %, mist or rain all of it
  beamsOf(S){const B=this.bk||(this.bk=new Float32Array(32)),E=S.env,W=S.wx||{},L=S.lights||[];B.fill(0);const a=clamp(.15+.85*sstep(.0004,.005,(S.fogD??E.fogD)+(W.rain||0)*.003+(W.snow||0)*.003+(E.mist||0)*.006)*(S.ins?.in?0:1),.15,1),n=Math.min(8,L.length);let any=false;for(let i=0;i<n;i++){const l=L[i];if(l.bolt||!l.id||l.tn)continue;const k=BEAMS[l.kd||0],v=k[0]*a*(l.kd===3?1:.15+.85*E.dark);if(v<.012)continue;const soft=(W.snow||0)>0?.05:0;B.set([v,k[1],Math.min(l.r>100?1:3,k[1]/l.r)*l.r,k[2]>-1?Math.max(.3,k[2]-soft):-2],i*4);B[i*4+2]=k[1];any=true}return any},
  // broken clouds (40 to 80 %), some haze, and the sun 5 to 35 degrees high
  bandsOf(S){const E=S.env,c=E.cl;if(!c||S.high>400||!(this.qi>0)||this.go.off.bands||!E.sunK||E.night)return 0;const e=Math.asin(clamp(E.sunD[1],-1,1))*180/Math.PI;return sstep(.34,.42,c.cov)*sstep(.86,.78,c.cov)*sstep(3,8,e)*sstep(39,32,e)*sstep(.0001,.00022,S.fogD??E.fogD)},
  airSet(S){const gl=this.gl,W=this.W,H=this.H,s=this.set,q=[...(AIRQ[this.qi]||AIRQ[1])];if((this.aLv||0)>1)q[0]*=1.4;const key='air'+q[0].toFixed(1);if(s[key])return s[key];const F=gl.RGBA16F,y=gl.HALF_FLOAT,t=()=>this.target(s,Math.ceil(W/q[0]),Math.ceil(H/q[0]),F,y);return s[key]={qi:this.qi,a:t(),h:this.qi?[t(),t()]:[],b:this.qi?this.target(s,Math.ceil(W/8),Math.ceil(H/8),F,y):null,i:0,n:0,at:-1e9,old:null}},
  airDraw(S){if(!this.aN)return;const gl=this.gl,E=S.env,A=this.main,P=this.P,V=this.V,W=S.wx||{},wnd=E.wnd;if(!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}
    this.airClock();const T=this.airSet(S),lv=this.aLv||0,zo=clamp(P[5]/1.9,1,5),bind=(u,n,i,t)=>{if(u[n]===undefined)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u[n],i)},rays=u=>{if(u.X){gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10])}if(u.tn)gl.uniform2f(u.tn,1/P[0],1/P[5]);if(u.of)gl.uniform2f(u.of,P[8],P[9]);if(u.nf)gl.uniform2f(u.nf,this.near,this.far)},go=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);gl.bindVertexArray(this.eV);gl.drawArrays(gl.TRIANGLES,0,3)};
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);const full=this.aN>1,now=performance.now(),dt=clamp((now-(this.aAt||0))/1000,0,.2);this.aAt=now;this.aRoom=lerp(this.aRoom||0,S.room?1:0,1-Math.exp(-dt*3));this.aJ=((this.aJ||0)+1)%64;
    this.uni(this.pAL,S,this.VP);let u=this.pAL.u;rays(u);bind(u,'D',0,A.d);const M=full&&E.mist>0&&S.mistMap?this.mistTex(S.mistMap):null;bind(u,'vT',3,M||this.nA);gl.uniform4f(u.a0,full?Math.round((AIRQ[this.qi]||AIRQ[1])[1]*[1,.65,.6,.4][lv]):0,S.acc>=0?S.acc%64:this.aJ,this.aRoom,M?E.mist*(S.gK!==undefined?lerp(1,S.tv?.70:.90,S.gK):lerp(.35,1,clamp((S.fogD??E.fogD)/Math.max(E.fogD,1e-6),0,1))):0);const fg=S.fogD??E.fogD;
    gl.uniform4f(u.a1,W.rain||0,W.snow||0,Math.max(0,(W.dust||0)-.6),1.5*sstep(.002,.006,fg)*(W.dust?.7:1));const m=S.mistMap;gl.uniform4f(u.vP,m?m.x:0,m?m.z:0,1/(MISTN*MISTC),M?1:0);if(u.wnd_)gl.uniform2f(u.wnd_,wnd[0]*this.windWay(S),wnd[1]*this.windWay(S));{const X=this.exA||(this.exA=new Float32Array(16)),C=this.exC||(this.exC=new Float32Array(12)),K=this.smA||(this.smA=new Float32Array(8)),a=clamp(.10+.9*sstep(.0003,.006,fg+(W.rain||0)*.002+(W.snow||0)*.002+(E.mist||0)*.005),.10,1);X.fill(0);C.fill(0);K.fill(0);if(full&&lv<3)(S.balls||[]).forEach((b,i)=>{X.set(b.slice(0,4),i*4);const k=a*(b[3]>400?.30:.11)*(.25+.75*E.dark);C.set([b[4]*k,b[5]*k,b[6]*k],i*3)});(S.smk||[]).forEach((b,i)=>K.set(b,i*4));gl.uniform4fv(u.EX,X);gl.uniform3fv(u.EC,C);gl.uniform4fv(u.SM,K);gl.uniform3f(u.a2,(this.aK??(this.aK=LS.get('airk')||1))===2?1:.62,S.md===4?lerp(6,.42/Math.max(S.gn||1,.01),S.gK??1):1e4,AIRR*zo)}gl.uniform4fv(u.BK,this.bk);go(T.a);this.job('light in the air');let out=T.a;
    if(full){const fresh=!T.old||now-T.at>700||T.e!==E.cl||Math.abs(P[5]/(T.zo||P[5])-1)>.04||T.md!==S.md;T.zo=P[5];T.md=S.md;if(S.flashy)this.aFl=now+200;T.e=E.cl;T.n=fresh?0:Math.min(T.n+1,16);T.at=now;const i=T.i^=1,p=this.pAT;gl.useProgram(p.p);u=p.u;rays(u);gl.uniform3fv(u.eye,S.eye);bind(u,'S',0,T.a.t);bind(u,'H',1,T.h[i^1].t);bind(u,'D',2,A.d);if(T.old)gl.uniformMatrix4fv(u.PV,false,T.old);gl.uniform2f(u.px,1/T.a.w,1/T.a.h);gl.uniform1f(u.k0,fresh?1:Math.max(1/(T.n+1),now<(this.aFl||0)?.55:.10));go(T.h[i]);T.old=this.VP.slice();out=T.h[i]}
    let bands=0;if(this.aB&&(bands=this.bandsOf(S))>0){if(!this.pBD)this.pBD=this.prog(VQ,FBD());if(this.ready(this.pBD)&&this.go.may('bands')){const n=this.sky.csN,o=this.sky.off;this.uni(this.pBD,S,this.VP);u=this.pBD.u;rays(u);bind(u,'D',0,A.d);bind(u,'cW',8,this.sky.sun);gl.uniform4f(u.cB_,.5-(n.x+(n.off[0]-o[0])*CLM)/CSW,.5-(n.z+(n.off[1]-o[1])*CLM)/CSW,Math.max(E.sunD[1],.12),cloudFoot(E.cl));gl.uniform1f(u.bK,bands);go(T.b);this.job('light under clouds')}else bands=0}
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.SRC_ALPHA,gl.ZERO,gl.ONE);const p=this.pAC;gl.useProgram(p.p);u=p.u;rays(u);bind(u,'S',0,out.t);bind(u,'B',1,bands>0?T.b.t:out.t);bind(u,'D',2,A.d);gl.uniform1f(u.on,bands>0?1:0);go({f:A.fc,w:this.W,h:this.H});
    for(const i of[0,1,2,3,8]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null)}gl.activeTexture(gl.TEXTURE0);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,this.W,this.H);gl.enable(gl.DEPTH_TEST);if(this.aRun){gl.endQuery(this.tq.TIME_ELAPSED_EXT);this.aRun=false}this.job('light in the air')},
  // its own time on the graphics card, measured now and then: 1.5 ms on Medium, 2.5 ms on High. Too slow: fewer steps, then a smaller picture, then only sun, mist and lamps
  airClock(){const gl=this.gl,q=this.tq;if(!q)return;if(this.aQ&&!this.aRun&&gl.getQueryParameter(this.aQ,gl.QUERY_RESULT_AVAILABLE)){const ms=gl.getQueryParameter(this.aQ,gl.QUERY_RESULT)/1e6;if(!gl.getParameter(q.GPU_DISJOINT_EXT)){const m=this.aMs=lerp(this.aMs??ms,ms,.4),b=this.qi>1?2.5:1.5;this.aBad=clamp((this.aBad||0)+(m>b?1:m<b*.4?-.25:0),-3,3);if(this.aBad>=3&&(this.aLv||0)<3){this.aLv=(this.aLv||0)+1;this.aBad=0;this.aMs=undefined}else if(this.aBad<=-3&&this.aLv>0&&!this.aDone){this.aLv--;this.aBad=0;this.aDone=1;this.aMs=undefined}}gl.deleteQuery(this.aQ);this.aQ=null}if(this.aWant&&!this.qo&&!this.aQ){this.aWant=false;this.aQ=gl.createQuery();gl.beginQuery(q.TIME_ELAPSED_EXT,this.aQ);this.aRun=true}},
  mistTex(m){const gl=this.gl;let t=this.mT_;if(!t){t=this.mT_=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b)}if(this.mV!==m){this.mV=m;gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,MISTN,MISTN,0,gl.RGBA,gl.FLOAT,m.d)}return t}
});
