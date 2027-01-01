"use strict";
// PARTICLES: smoke, dust, fire, sparks, chips, leaves, drops, flashes. JavaScript only starts them: place, speed, weight, brake of the air, wind and
// how long they live go once into a picture of numbers (dat), and from then on the graphics card works out where each one is. Every particle is a small square that
// faces you, stretches along its way, tumbles, or lies on the ground. Large smoke is drawn at half size and laid over the picture without crossing edges.
// Old effects go on working: R.part() and R.puff() end up here

const PMAX=8192,PIMM=1024,PREC=28,PROW=256,PCAP=[1300,4000,8000],PKILL=.4;// places, places for one picture only, numbers for each, places in a row, limits on Low, Medium and High, seconds a surplus one takes to fade
// kinds. SOFT ones are sorted by distance, the others need no order
const PK={old:0,glow:1,fire:2,smoke:4,spark:5,chip:6,leaf:7,drop:8,mist:9,flash:10,dust:11,ring:12},SOFT=new Set([0,2,4,9,11]);
// the shapes, drawn once by the graphics card
const SHP={soft:0,leaf:1,willow:2,petal:3,chip:4,splinter:5,blade:6,glass:7,star:8,star2:9,cone:10,side:11,ring:12,moth:13,streak:14,clod:15};
const FSHP=`#version 300 es
precision highp float;precision highp int;in vec2 q;uniform int l;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float cut(float d){return (1.-smoothstep(-.03,.03,d));}
void main(){float r=length(q),a=0.,s=.8;float t=atan(q.y,q.x);
 if(l==0)a=(1.-smoothstep(0.,1.,r));
 else if(l==1){float y=q.y*1.05,w=.62*pow(max(1.-y*y,0.),.75)*(1.-.22*y)+.05*sin(y*22.);a=cut(abs(q.x)-w)*step(abs(y),1.);a=max(a,cut(abs(q.x)-.03)*step(-1.,q.y)*step(q.y,0.));s=.72+.28*smoothstep(.0,.05,abs(q.x))-.16*(1.-smoothstep(.0,.06,abs(fract((q.y+abs(q.x)*.7)*4.)-.5)*.5));}
 else if(l==2){float w=.24*pow(max(1.-q.y*q.y,0.),.7);a=cut(abs(q.x+.12*q.y*q.y)-w);s=.75+.25*smoothstep(0.,.05,abs(q.x+.12*q.y*q.y));}
 else if(l==3){float y=q.y*.5+.5,w=.78*pow(max(y,0.),.6)*sqrt(max(1.-pow(y,6.),0.));w-=.10*(1.-smoothstep(0.,.12,abs(q.x)))*smoothstep(.8,1.,y);a=cut(abs(q.x)-w);s=.8+.2*y;}
 else if(l==4||l==15){float n=l==4?.55+.40*vn(vec2(floor((t+3.2)*1.15)*3.1,7.)):.62+.30*vn(vec2(t*1.6+9.,3.));a=cut(r-n);s=.55+.6*vn(q*3.+5.);}
 else if(l==5){float w=.10*(1.-pow(abs(q.y),3.))+.05*vn(vec2(q.y*9.,2.));a=cut(abs(q.x+.05*sin(q.y*4.))-w);s=.7+.4*vn(vec2(q.x*20.,q.y*2.));}
 else if(l==6){float w=.07*(1.-smoothstep(-.6,1.,q.y));a=cut(abs(q.x+.16*q.y*q.y)-w);}
 else if(l==7){float e=max(max(dot(q,vec2(.86,.5)),dot(q,vec2(-.98,.2))*1.25),dot(q,vec2(.1,-1.))*.95);a=cut(e-.62);s=.5+.5*smoothstep(.45,.62,e);}
 else if(l==8||l==9){float n=l==8?5.:4.,k=0.;for(int i=0;i<7;i++){float g=float(i)/7.*6.2832+h2(vec2(float(i),float(l)))*.8,m=.55+.45*h2(vec2(float(i)*3.1,float(l)*1.7));vec2 d=vec2(cos(g),sin(g));float x=dot(q,d),y=abs(dot(q,vec2(-d.y,d.x)));k=max(k,step(0.,x)*smoothstep(m,0.,x)*smoothstep(.17*(1.-x/m)+.03,0.,y));}a=max(k,(1.-smoothstep(.05,.42,r)));}
 else if(l==10){float x=q.x*.5+.5,w=.12+.75*x;a=smoothstep(w,w*.25,abs(q.y))*smoothstep(0.,.08,x)*(1.-smoothstep(.35,1.,x))*(.55+.6*vn(vec2(x*5.,q.y*6.)));}
 else if(l==11){float x=abs(q.x),w=.10+.34*x;a=smoothstep(w,w*.15,abs(q.y+.18*x))*(1.-smoothstep(.25,1.,x))*(.6+.5*vn(q*7.));a=max(a,(1.-smoothstep(.0,.28,r)));}
 else if(l==12)a=(1.-smoothstep(.02,.16,abs(r-.82)));
 else if(l==13){vec2 e=vec2(abs(q.x)-.45,q.y-.12);a=max(cut(length(e*vec2(1.,1.35))-.42),cut(length(q*vec2(7.,1.4))-.8));s=.6+.4*vn(q*5.);}
 else {float w=.5*(1.-q.y*q.y);a=smoothstep(w,0.,abs(q.x))*(.4+.8*vn(vec2(q.x*7.,q.y*2.)));}
 o=vec4(clamp(a,0.,1.),clamp(s,0.,1.),0,1);}`;
const VPX=()=>`#version 300 es
${COMMON}
${SHE}
layout(location=0)in uint id;uniform highp sampler2D dat;uniform mat4 VP;uniform vec3 X,Y,Z;uniform float clk,fr,pxw;uniform mat4 MZ[4];uniform vec4 zW[4],zU;
out vec2 q;out vec4 co;flat out vec4 k;out vec3 am,su;out vec4 fg;out float vz;flat out vec3 sv;flat out float ny;
vec4 T(int j){return texelFetch(dat,ivec2(int(id&255u)*7+j,int(id>>8u)),0);}
float inSun(vec3 p){for(int i=0;i<int(zU.z);i++){if(zW[i].w<.5)continue;vec3 c=(MZ[i]*vec4(p,1)).xyz;vec2 e=abs(c.xy-.5);if(max(e.x,e.y)>.47||c.z>=1.)continue;return textureLod(sZ,vec3((c.xy+vec2(i&1,i>>1))*vec2(.5,.5*zU.w),c.z-.05*zW[i].y),0.);}return 1.;}
void main(){vec4 a=T(0),b=T(1),c=T(2),d=T(3),e=T(5),n=T(6);co=T(4);float t=max(clk-a.w,0.),u=t/b.w;
 if(u>=1.||clk>=e.z){gl_Position=vec4(2,2,2,1);return;}
 // where it is now: pushed by wind and weight, slowed by the air
 vec3 p=a.xyz,v=b.xyz,A=c.xyz;float D=max(c.w,.001),E=exp(-D*t);vec2 vt=A.xz/D;p.xz+=vt*t+(v.xz-vt)*(1.-E)/D;vec3 w=vec3(0);w.xz=vt+(v.xz-vt)*E;
 if(d.w>.001){float F=exp(-d.w*t),y=A.y/d.w;p.y+=y*t+(v.y-y)*(1.-F)/d.w;w.y=y+(v.y-y)*F;}else{p.y+=v.y*t+.5*A.y*t*t;w.y=v.y+A.y*t;}
 // heavy ones hit the ground, jump twice and lie still
 float tm=t;if(e.w>-1e8&&A.y<0.&&d.w<=.001){float g=-A.y,h=(v.y+sqrt(max(v.y*v.y+2.*g*(a.y-e.w),0.)))/g;if(t>h){float s=t-h,j=(g*h-v.y)*.36,y=j*s-.5*g*s*s,o=2.*j/g,G=exp(-D*h);if(s>o){s-=o;j*=.32;y=max(j*s-.5*g*s*s,0.);}
   vec2 x=a.xz+vt*h+(v.xz-vt)*(1.-G)/D;p.xz=x+(p.xz-x)*.42*exp(-(t-h)*.6);p.y=e.w+max(y,0.)+.012;w*=.4;w.y=j-g*s;tm=min(t,h*1.7+.15);if(t-h>o*1.4)w=vec3(0);}}
 float s=max(d.x+(d.z>.001?d.y*(1.-exp(-d.z*t))/d.z:d.y*t),0.),K=e.x;int vi=gl_VertexID;q=vec2((vi==1||vi==2||vi==4)?1.:-1.,(vi==2||vi==4||vi==5)?1.:-1.);
 vec3 x=X,y=Y;vec2 h=vec2(s*.5);float far=length(p-eye);
 if(K==5.||K==8.){float L=length(w);vec3 z=normalize(p-eye);y=L>.05?w/L:vec3(0,1,0);x=normalize(cross(y,z)+1e-5);h.x=max(h.x,far*pxw*.55);h.y=max(h.x,min(L*(K==5.?.016:.010),K==5.?.9:.25)+h.x);p-=y*(h.y-h.x)*.5;}
 else if(K==6.||K==7.){float r=e.y*6.2832+n.x*tm,f=e.y*37.7+n.y*tm;if(K==7.){r+=sin(tm*2.3+e.y*9.)*.9;}vec3 z=normalize(vec3(sin(f)*cos(r*.7),.35+cos(f),sin(f)*sin(r*.7)));if(e.w>-1e8&&length(w)<.01)z=vec3(0,1,0);x=normalize(cross(z,abs(z.y)>.9?vec3(1,0,0):vec3(0,1,0)));y=cross(z,x);float C=cos(r),S=sin(r);vec3 o=x*C+y*S;y=y*C-x*S;x=o;h=max(h,vec2(far*pxw*.7));}
 else if(K==12.){vec3 z=normalize(n.xyz);x=normalize(cross(z,abs(z.y)>.9?vec3(1,0,0):vec3(0,1,0)));y=cross(z,x);}
 else if(K==10.){float r=n.x>50.?0.:e.y*6.2832;if(n.x>50.){vec3 z=normalize(p-eye);x=v/max(length(v),1e-4);p-=v*t;p+=x*h.x;y=normalize(cross(x,z)+1e-5);}else{x=X*cos(r)+Y*sin(r);y=Y*cos(r)-X*sin(r);}}
 vec3 P=p+x*q.x*h.x+y*q.y*h.y;if(K==4.||K==11.||K==2.||K==0.||K==9.)P.y=max(P.y,e.w>-1e8?e.w-.4:-1e9);
 gl_Position=VP*vec4(P,1);vz=dot(eye-P,Z);k=vec4(K,e.y,u,n.w);sv=vec3(dot(X,sunD),dot(Y,sunD),dot(Z,sunD));vec3 N=cross(x,y);ny=abs(dot(N,sunD));
 // fades: out at the end of its life, when there are too many, right in front of the eye, and small dark smoke with distance
 float f=1.-u,al=co.a*clamp((e.z-clk)/${PKILL},0.,1.);if(K==4.||K==11.||K==9.)al*=min(1.,f*(K==4.?2.2:2.6))*min(1.,u*12.+.05);else if(K==2.)al*=min(1.,f*3.5);else if(K==6.||K==7.)al*=min(1.,f*b.w*2.);else al*=min(1.,f*1.6);
 if(K<=4.||K==9.||K==11.)al*=smoothstep(.4,1.2,dot(eye-p,Z)+(s<.3?.6:0.));
 if(K!=1.&&K!=5.&&K!=10.&&n.x!=77.)al*=1.-fr*${(.94).toFixed(3)}*smoothstep(40.,190.,far)*(1.-smoothstep(10.,16.,s));co.a=al;
 vec3 V=(p-eye)/max(far,1e-3);{vec2 r=inR(V);far-=clamp(min(far,r.y)-r.x,0.,far);far=max(far,1e-3);}float y0=exp(-max(p.y,0.)/520.);fg=vec4(airAt(V),1.-exp(-(far*far/(far+min(.35/max(fK,1e-5),12.))+max(far-2000.,0.)*.95)*max(fK,0.)*(.80+.35*y0)));
 // the light on it: sky, sun if nothing stands in the way, lamps and explosions
 am=skyC;su=vec3(0);if(K!=1.&&K!=5.&&K!=10.){su=sunC*(sunK>0.?inSun(P):.35);vec3 L=vec3(0);for(int i=0;i<nL;i++){vec3 o=LP[i].xyz-P;float g=dot(o,o);if(g>LP[i].w*LP[i].w)continue;g=sqrt(g);L+=LC[i]*smoothstep(LD[i].w,LD[i].w+.25,dot(-o/g,LD[i].xyz))*pow(1.-g/LP[i].w,1.6)*.38;}
  {vec3 o=boom.xyz-P;L+=boomC*boom.w*.16/(1.+dot(o,o)*.05);}am+=min(L,vec3(6.));}}`;
const FPX=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler3D;in vec2 q;in vec4 co;flat in vec4 k;in vec3 am,su;in vec4 fg;in float vz;flat in vec3 sv;flat in float ny;out vec4 o;
uniform sampler2D D;uniform sampler2DArray shp,tA;uniform sampler3D N;uniform vec2 vs,nf;uniform float n3,nv,nd;
void main(){float K=k.x,r=length(q);bool round_=K<=4.||K==9.||K==11.;if(round_&&r>=1.||co.a<.003)discard;
 // the depth of the picture: hidden parts go, and smoke ends softly where it meets a wall
 float z=nd>.5?1.:textureLod(D,gl_FragCoord.xy*vs,0.).r;if(z<.0601)discard;z=(z-.06)/.94*2.-1.;z=z>=.99999?1e6:2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));float dz=z-vz;if(dz<(K==12.?-.25:0.))discard;float al=co.a;if(round_&&K!=1.)al*=clamp(dz/.6,0.,1.);else if(K==5.||K==1.)al*=clamp(dz/.05,0.,1.);
 vec3 c;vec2 e=q*.5;
 if(K==1.){float a=(1.-smoothstep(0.,1.,r))*al*(1.-fg.a);if(a<.004)discard;c=pow(co.rgb,vec3(2.2))*(3.+5.*(1.-smoothstep(0.,.5,r)));o=vec4(c*a,0);return;}
 // fire at a muzzle: burning gas in torn tongues (20) or a ball (21). It only gives light, so it can never be darker than what lies behind it
 if(K==10.&&k.w>15.5){bool bl=k.w>20.5;float x=q.x*.5+.5,s=k.y;vec3 w=bl?vec3(normalize(q+1e-4)*.17+q*.16+s*7.3,s*3.1):vec3(x*.42-s*5.,q.y*.36+s*3.7,s*9.1);float n;
  if(n3>.5){vec4 a=textureLod(N,w,0.),b=textureLod(N,w*2.9+.37,0.);n=clamp((a.r*.46+a.g*.27+b.g*.27-.47)*4.2,-1.,1.);}else n=clamp((textureLod(tA,vec3(w.xy*1.3+w.z,19.),1.5).a-.55)*3.4,-1.,1.);
  float t;if(bl)t=1.06-pow(r,.62)*1.42+n*.52*smoothstep(.05,.45,r)-smoothstep(.55,1.,r)*.8;
  else{float y=abs(q.y+n*.20*x)/(.05+.62*pow(x,.6)*(1.-.88*x));t=(1.02-x*1.12-y*y*.55+n*.62*smoothstep(.02,.4,x))*smoothstep(0.,.05,x)-smoothstep(.45,1.,x)*.5;}
  float a=smoothstep(0.,.85,t);a*=(.35+.65*a)*al*(1.-fg.a);if(a<.004)discard;c=mix(vec3(1.5,.34,.03),vec3(2.7,1.05,.20),smoothstep(.05,.45,t));c=mix(c,vec3(8.,5.8,3.2),smoothstep(.42,1.,t));o=vec4(c*a*nv,a*.55);return;}
 if(K==10.){float a=textureLod(shp,vec3(e+.5,k.w),0.).r*al*(1.-fg.a)*nv;if(a<.004)discard;c=mix(pow(co.rgb,vec3(2.2)),vec3(1.,.93,.78),smoothstep(.45,1.,a))*9.*a;o=vec4(c,0);return;}
 if(K==5.){float a=(1.-smoothstep(.2,1.,abs(q.x)))*(1.-smoothstep(.3,1.,abs(q.y)))*al*(1.-fg.a),t=1.-k.z;if(a<.004)discard;c=mix(vec3(2.2,.18,.02),mix(vec3(5.,1.7,.32),vec3(8.,6.4,4.4),smoothstep(.55,.95,t)),smoothstep(0.,.45,t))*mix(vec3(1.),co.rgb,.4);o=vec4(c*a*(.35+.65*t),0);return;}
 if(K==12.){float a=(1.-smoothstep(.03,.22,abs(r-.80)))*al;if(a<.004)discard;c=mix(pow(co.rgb,vec3(2.2))*(am*1.25+su*.55),fg.rgb,fg.a);o=vec4(c*a,a);return;}
 if(K==6.||K==7.){vec4 s=texture(shp,vec3(e+.5,k.w));if(s.r<.35)discard;float g=k.w==7.?pow(ny,24.)*7.:0.;c=pow(co.rgb,vec3(2.2))*s.g*1.25*(am*1.05+su*(.25+.75*ny))+su*g;float a=min(al*(k.w==7.?.55+min(g,.45):1.),1.);c=mix(c,fg.rgb,fg.a);o=vec4(c*a,a);return;}
 if(K==8.){float a=(1.-smoothstep(.35,1.,length(vec2(q.x,q.y*.92))))*al;if(a<.004)discard;c=mix(co.rgb*(am*1.25+su*.30),fg.rgb,fg.a);o=vec4(c*a,a);return;}
 if(K==0.){float a=(1.-smoothstep(.3,1.,r))*al;if(a<.004)discard;c=mix(pow(co.rgb,vec3(2.2))*(am+su*.45)*(1.+.17*q.y),fg.rgb,fg.a);o=vec4(c*a,a);return;}
 if(K==9.){float n=.8;if(n3>.5)n=textureLod(N,vec3(e*.8+k.y*7.,k.y*3.+k.z*.4),0.).r*1.4;float a=pow(1.-r,1.4)*al*clamp(n,0.,1.3);if(a<.003)discard;c=mix(pow(co.rgb,vec3(2.2))*(am*1.25+su*.6),fg.rgb,fg.a);o=vec4(c*a,a);return;}
 // rolling smoke, dust and fire. The shape comes out of the block of cloud noise, and each one moves its own way through it
 bool fire=K==2.;float sd=k.y,an=sd*6.2832+(fire?k.z*.9:k.z*1.3*(sd-.5)),C=cos(an),S=sin(an);vec2 u=mat2(C,-S,S,C)*e;float n,n2,ed=0.;
 if(n3>.5){vec3 w=vec3(u*(fire?.95:.72)+vec2(sd*7.3,sd*3.1),sd*5.7+k.z*(fire?.85:.42));if(fire)w.xy+=(textureLod(N,w*.6+.3,0.).gb-.5)*.22-vec2(S,C)*k.z*.35;vec4 a=textureLod(N,w,0.);vec4 b=textureLod(N,w*vec3(2.7,2.7,1.6)+.31,0.);n=clamp((a.r*.50+a.g*.28+b.g*.22-.47)*4.2,-1.,1.);ed=b.b-.5;vec2 l=mat2(C,-S,S,C)*sv.xy*.16;vec4 a2=textureLod(N,w+vec3(l,.03),0.);n2=clamp((a2.r*.50+a2.g*.28+b.g*.22-.47)*4.2,-1.,1.);}
 else{n=textureLod(tA,vec3(u*.55+vec2(sd*7.3,sd*3.1),19.),1.5).a*.8+textureLod(tA,vec3(u*1.35+vec2(sd*2.7,sd*5.9),19.),2.).a*.53;n=clamp((n-.55)*3.4,-1.,1.);n2=n;}
 float h=sqrt(max(0.,1.-r*r));vec3 M=normalize(vec3(q,h+.25)+vec3(n*.5,n*.4,0.));float lt=clamp(max(dot(M,sv)*.6+.4,0.)+(n-n2)*.55,0.,1.5);vec3 sc=su;
 if(fire){float g=k.z,a=smoothstep(-.02,.34,(1.-r)+n*.62-g*.38)*(1.-smoothstep(.72,1.,r));/* through thick snow or fog only its glow is left, not the shape of the flames */a=mix(a,(1.-smoothstep(.05,1.,r))*.75,smoothstep(.35,.95,fg.a))*al;if(a<.004)discard;float t=clamp(1.2-g*1.25+n*.80-r*.42,0.,1.3);vec3 f=vec3(9.,3.1,.72)*pow(t,2.2)+vec3(5.,4.2,2.4)*pow(max(t-.72,0.)*2.,2.),m=vec3(.028,.024,.021)*(am*1.2+sc*lt*.8)*(1.+n*.6);c=mix(mix(m,fg.rgb,fg.a),mix(f,fg.rgb,fg.a),smoothstep(.10,.42,t));o=vec4(c*a,a*mix(.96,.55,smoothstep(.5,1.,t)));return;}
 bool du=K==11.;float er=mix(.50,.95,k.z),a=smoothstep(du?-.15:-.05,du?.80:.62,(1.-r)+n*er+ed*.35*k.z-k.z*.12)*(1.-smoothstep(.62,1.,r))*al;if(a<.004)discard;
 float th=1.-a/max(al,.01),bk=pow(max(-sv.z,0.),5.);c=pow(co.rgb,vec3(2.2))*(am*1.25*(1.+.22*q.y)+sc*lt*(du?.85:.75))*(1.+n*.38)+sc*bk*th*(du?.30:.16);c=mix(c,fg.rgb,fg.a);o=vec4(c*a,a);}`;
// large smoke comes from its half-size picture. Of the four points around, those at the same distance count
const FPU=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S,D;uniform vec2 nf;
float lz(float z){if(z<.0601)return .5;z=(z-.06)/.94*2.-1.;return min(2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)),1e5);}
void main(){vec2 u=q*.5+.5,n=vec2(textureSize(S,0)),p=u*n-.5,i=floor(p),f=p-i;vec4 s=vec4(0);float z=lz(textureLod(D,u,0.).r),w=0.;for(int k=0;k<4;k++){vec2 e=vec2(k&1,k>>1),c=clamp(i+e,vec2(0),n-1.);float a=lz(textureLod(D,(c+.5)/n,0.).r),g=mix(1.-f.x,f.x,e.x)*mix(1.-f.y,f.y,e.y)+.01;g/=.02+abs(log2(a/z));s+=g*texelFetch(S,ivec2(c),0);w+=g;}o=s/w;if(o.a<.002&&max(o.r,o.g)<.002)discard;}`;

class Particles{
  constructor(R){this.R=R;const n=PMAX+PIMM;this.D=new Float32Array(n*PREC);this.live=new Uint16Array(PMAX);this.used=new Uint8Array(PMAX);this.n=0;this.hd=0;this.clk=0;this.dirty=new Set();this.key=new Uint32Array(n);this.kb=new Uint32Array(n);this.ix=new Uint16Array(n*2);this.eye=[0,0,0];this.th=0;this.tall=!!LS.get('tallsmoke')}
  // the old list of particles is only ever emptied from outside
  clear(){this.n=0;this.used.fill(0);this.hd=0;this.clk=0;this.dirty.clear();for(let i=0;i<PMAX;i++)this.D[i*PREC+7]=1e-3}
  cap(){const R=this.R;return R.touch?1300:PCAP[R.qi]||1300}
  // o: x y z, vx vy vz, size, grow, life, r g b a, and as they are needed: drag, grav, up, wx (how much the wind takes it), gd (how soon it stops growing), k (kind), sd (its own
  // number from 0 to 1), sh (shape), sp, sq (how fast it turns), nx ny nz (surface), fl (height of the ground), tall (seen from far away)
  put(o,i=-1,now=0){const D=this.D,imm=i>=0;if(!imm){const c=this.cap(),n=this.n;if(n>c*.6){const e=this.eye,d=Math.hypot(o.x-e[0],o.y-e[1],o.z-e[2]);if(Math.random()<clamp((d-25)/120,0,.85)*(n/c-.6)/.4)return-1;if(n>=c)this.thin(24)}if(n>=PMAX-1)return-1;let h=this.hd;while(this.used[h])h=(h+1)%PMAX;i=h;this.hd=(h+1)%PMAX;this.used[i]=1;this.live[this.n++]=i;this.dirty.add(i>>8)}
    const a=o.add||0,K=o.k??(a>=4?4:a>1.5?2:a>.5?1:0),sd=o.sd??(a>=4?a-4:a>1.5&&o.r!==undefined?o.r:Math.random()),W=this.R.wv||[1,0,0],s=(o.wx||0)*(.6+2.*W[2]),g=o.grav||0,j=i*PREC;
    D[j]=o.x;D[j+1]=o.y;D[j+2]=o.z;D[j+3]=imm?this.clk-(o.age||0):this.clk+(o.wait||0);/* age: how far a part drawn for one picture only has burnt down, 0 to 1 */D[j+4]=o.vx||0;D[j+5]=o.vy||0;D[j+6]=o.vz||0;D[j+7]=imm?o.age!==undefined?1:1e4:Math.max(.01,o.life);D[j+8]=W[0]*s;D[j+9]=(o.drag?o.up||0:0)-g;D[j+10]=W[1]*s;D[j+11]=o.drag||1.6;D[j+12]=o.size;D[j+13]=o.grow||0;D[j+14]=o.gd||0;D[j+15]=o.dy??(o.drag||0);
    D[j+16]=o.r||0;D[j+17]=o.g||0;D[j+18]=o.b||0;D[j+19]=o.a??1;D[j+20]=K;D[j+21]=sd;D[j+22]=1e9;D[j+23]=o.fl??-1e9;D[j+24]=o.tall?77:o.nx??o.sp??0;D[j+25]=o.ny??o.sq??0;D[j+26]=o.nz||0;D[j+27]=o.sh||0;return i}
  // too many: the oldest and farthest ones begin to fade
  thin(m){const D=this.D,L=[],e=this.eye,t=this.clk;if(this.n<8)return;for(let q=0;q<m*4;q++){const i=this.live[Math.random()*this.n|0],j=i*PREC;if(D[j+22]<1e8)continue;L.push([(t-D[j+3])/D[j+7]+Math.hypot(D[j]-e[0],D[j+1]-e[1],D[j+2]-e[2])/80,i])}L.sort((a,b)=>b[0]-a[0]);for(const[,i]of L.slice(0,m)){this.D[i*PREC+22]=t+PKILL;this.dirty.add(i>>8)}}
  step(dt){this.clk+=dt;const D=this.D,t=this.clk;let k=0;for(let q=0;q<this.n;q++){const i=this.live[q],j=i*PREC;if(t>=D[j+3]+D[j+7]||t>=D[j+22]){this.used[i]=0;continue}this.live[k++]=i}this.n=k;if(!k){if(t>240)this.clk=0;return}if(k>this.cap()*.93&&(this.th-=dt)<0){this.th=.1;this.thin(Math.ceil(k*.02))}}
  init(){const R=this.R,gl=R.gl;this.t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,PROW*7,(PMAX+PIMM)/PROW);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
    this.vao=gl.createVertexArray();this.vb=gl.createBuffer();gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);gl.bufferData(gl.ARRAY_BUFFER,this.ix.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(null);
    const n=128,s=this.shp=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,s);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,8,gl.RGBA8,n,n,16);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const a of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,a,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer(),p=this.pS;gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,n,n);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.useProgram(p.p);gl.bindVertexArray(R.eV);for(let i=0;i<16;i++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,s,0,i);gl.uniform1i(p.u.l,i);gl.drawArrays(gl.TRIANGLES,0,3)}gl.deleteFramebuffer(f);gl.bindTexture(gl.TEXTURE_2D_ARRAY,s);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null);this.ok=true}
  // M: the mirrored view of a lake draws into its own picture, with the depth test of the card
  draw(S,M){const R=this.R,gl=R.gl,E=S.env,A=M||R.main,P=R.P,V=R.V,D=this.D,e=[...S.eye],I=S.parts||[];if(!M)this.eye=e;if(!this.n&&!I.length)return;if(!this.p){R.step='particles';this.p=R.prog(VPX(),FPX);this.pU=R.prog(VQ,FPU);this.pS=R.prog(VQ,FSHP)}if(!R.ready(this.p)||!R.ready(this.pU)||!R.ready(this.pS))return;if(!this.ok)this.init();
    const m=Math.min(I.length,PIMM);for(let i=0;i<m;i++)this.put(I[i],PMAX+i);
    // which ones are in sight, how large they look, and the order of the soft ones from far to near
    const kk=R.H*P[5]*.5,K=this.key,B=this.kb,X=this.ix,lim=R.W*R.H*(R.qi>1?10:6),t=this.clk,big=R.qi>0&&!R.touch&&!M?R.H*.16:1e9;let a=0,b=0,n=0,c=0;const add=PMAX+PIMM,all=this.n+m;for(let q=0;q<all;q++){const i=q<this.n?this.live[q]:PMAX+q-this.n,j=i*PREC,T_=t-D[j+3],T=T_<0&&T_>-.01?0:T_;if(T<0)continue;const d=D[j+11],k=Math.exp(-d*T),f=(1-k)/d,vx=D[j+8]/d,vz=D[j+10]/d,x=D[j]+vx*T+(D[j+4]-vx)*f,z=D[j+2]+vz*T+(D[j+6]-vz)*f,g=D[j+15];let y=D[j+1];if(g>.001){const u=D[j+9]/g;y+=u*T+(D[j+5]-u)*(1-Math.exp(-g*T))/g}else y+=D[j+5]*T+.5*D[j+9]*T*T;if(y<D[j+23])y=D[j+23];const s=D[j+12]+(D[j+14]>.001?D[j+13]*(1-Math.exp(-D[j+14]*T))/D[j+14]:D[j+13]*T);if(s<=0||!R.sees(x,y,z,s*.75+.4))continue;
      if(!SOFT.has(D[j+20])){X[add+n++]=i;continue}const r=Math.hypot(x-e[0],y-e[1],z-e[2]),w=s*kk/Math.max(r,.3),h=0x3ffff-Math.min(0x3ffff,Math.log2(1+r)*16000|0),v=(h*16384+i)>>>0,L=w>big,cv=Math.min(w*w,R.W*R.H*1.3)*.78*(L?.3:1);
      // smoke and fire may cover the screen only so many times; beyond that small far ones are left out
      if(c>lim&&w<60)continue;if(c>lim*1.6)continue;c+=cv;if(L)B[b++]=v;else K[a++]=v}
    this.cover=R.cover=c/(R.W*R.H);if(!a&&!b&&!n)return;K.subarray(0,a).sort();B.subarray(0,b).sort();let o=0;for(let i=0;i<b;i++)X[o++]=B[i]&16383;for(let i=0;i<a;i++)X[o++]=K[i]&16383;X.copyWithin(o,add,add+n);const tot=o+n;
    if(!M&&!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}
    gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,this.t);if(m)for(let r=0;r*PROW<m;r++)this.dirty.add(PMAX/PROW+r);/* rows that lie together go in one order */if(this.dirty.size){const Q=[...this.dirty].sort((x,y)=>x-y);for(let i=0;i<Q.length;){let k=i+1;while(k<Q.length&&Q[k]===Q[k-1]+1)k++;gl.texSubImage2D(gl.TEXTURE_2D,0,0,Q[i],PROW*7,k-i,gl.RGBA,gl.FLOAT,D,Q[i]*PROW*PREC);i=k}this.dirty.clear()}
    gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);gl.bufferData(gl.ARRAY_BUFFER,this.ix.byteLength,gl.DYNAMIC_DRAW);gl.bufferSubData(gl.ARRAY_BUFFER,0,X,0,tot);
    if(M)gl.enable(gl.DEPTH_TEST);else gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const T2=gl.TEXTURE_2D,use=(w,h)=>{R.uni(this.p,S,R.VP);const u=this.p.u,bind=(k,i,g,x)=>{if(u[k]===undefined)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(g,x);gl.uniform1i(u[k],i)};bind('dat',12,T2,this.t);bind('D',1,T2,M?R.nA:A.d);gl.uniform1f(u.nd,M?1:0);bind('shp',3,gl.TEXTURE_2D_ARRAY,this.shp);const n3=R.sky.st>=3&&R.sky.n3;bind('N',5,gl.TEXTURE_3D,n3||null);gl.uniform1f(u.n3,n3?1:0);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10]);gl.uniform1f(u.clk,this.clk);gl.uniform1f(u.fr,S.fogD===0?0:1);gl.uniform2f(u.vs,1/w,1/h);gl.uniform2f(u.nf,R.near,R.far);gl.uniform1f(u.nv,S.md===4?.3:1);if(u.pxw)gl.uniform1f(u.pxw,2/(P[5]*h))},
      go=(i,n)=>{if(!n)return;gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);gl.vertexAttribIPointer(0,1,gl.UNSIGNED_SHORT,2,i*2);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n)};
    if(b){const s=R.set,H=s.half||(s.half=R.target(s,Math.ceil(R.W/2),Math.ceil(R.H/2),R.hdr?gl.RGBA16F:gl.RGBA8,R.hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE));gl.bindFramebuffer(gl.FRAMEBUFFER,H.f);gl.viewport(0,0,H.w,H.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);use(H.w,H.h);go(0,b);R.quad(this.pU,{f:A.fc,w:R.W,h:R.H},[['S',H.t],['D',A.d]],u=>gl.uniform2f(u.nf,R.near,R.far))}
    if(a||n){gl.bindFramebuffer(gl.FRAMEBUFFER,M?A.f:A.fc);gl.viewport(0,0,R.W,R.H);use(R.W,R.H);go(b,a+n)}
    for(const i of[12,1,3,5,0]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(i===3?gl.TEXTURE_2D_ARRAY:i===5?gl.TEXTURE_3D:T2,null)}gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,R.W,R.H);gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(null)}
}
