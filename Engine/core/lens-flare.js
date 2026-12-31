"use strict";
// LENS FLARE: what a camera shows when it looks towards the sun: a glow, a star of fine rays, a blue line, a rainbow halo, and rings and spots with coloured edges
// on the other side of the middle.
// After the idea of Lensflare in three.js: one quad for each spot, on the line from the sun through the middle of the picture. How much of the sun can be
// seen is read from the finished light itself, at the place of the sun: behind a hill, a leaf, a cloud or smoke it is dark there, and so is the flare

// kind (0 glow, 1 thin ring, 2 six-sided spot, 3 line, 4 star, 5 rainbow halo, 6 round spot, 7 blinding light, 8 veil), place (0 sun, 1 middle, 2 as far on the other side), size, strength, colour
const FLARES=[[0,0,1.55,.20,1,.80,.56],[0,0,.60,.46,1,.90,.72],[0,0,.17,.85,1,.97,.90],[4,0,.80,.62,1,.94,.82],[3,0,1.75,.40,.62,.80,1],[3,0,.62,.42,1,.92,.80],[5,0,.92,.115,1,1,1],
  [2,.50,.060,.20,.55,1,.74],[6,.66,.026,.34,1,.80,.46],[2,.84,.034,.24,1,.66,.36],[6,1.16,.090,.11,.50,.78,1],[2,1.34,.074,.17,.46,.70,1],[6,1.47,.020,.42,.62,1,.86],[2,1.62,.044,.24,1,.56,.36],[1,1.80,.30,.10,.85,1,.80],[6,2.02,.150,.085,.62,.52,1],[2,2.30,.120,.12,.80,.58,1],[1,2.55,.46,.050,1,.82,.62],
  [7,0,2.30,2.10,1,.95,.86],[8,0,4.50,.26,1,.93,.82]],LFB=18;// from LFB on: what blinds you
const VSLF=`#version 300 es
precision highp float;uniform sampler2D S;uniform vec4 su;uniform vec2 dsk;uniform vec4 A[${FLARES.length}];uniform vec3 C[${FLARES.length}];out vec2 u;flat out vec4 co;flat out vec2 ph;
void main(){int i=gl_VertexID%6;vec2 c=vec2((i==1||i==2||i==4)?1.:-1.,(i==2||i==4||i==5)?1.:-1.);vec4 a=A[gl_InstanceID];u=c;float v=0.;
  for(int k=0;k<13;k++){float r=k==0?0.:k<7?.45:.85,t=float(k)*1.0472+(k<7?0.:.5236);vec2 p=su.xy*.5+.5+vec2(cos(t),sin(t))*r*dsk;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)continue;vec3 q=textureLod(S,p,0.).rgb*su.w;v+=smoothstep(1.7,4.8,dot(q,vec3(.3,.6,.1)));}
  v/=13.;float e=max(abs(su.x),abs(su.y)),l=length(su.xy);v*=1.-smoothstep(.88,1.,e);
  // looking straight at it the star and the glow are strongest; the spots come out when it stands to the side
  bool at_=a.y<.01;float near=at_?1.-.30*smoothstep(0.,1.2,l):.75+.55*smoothstep(.08,.65,l);if(a.x>7.5)near=1.-.70*smoothstep(.1,1.35,l);else if(a.x>6.5)near=1.;vec2 at=mix(su.xy,-su.xy,a.y*.5);
  // only half hidden, behind leaves or an edge, it sparkles: a smaller and sharper star
  float z=a.z*(a.x>3.5&&a.x<4.5?.55+.45*v:1.);vec2 s=a.x>2.5&&a.x<3.5?vec2(z,z*.020):vec2(z);ph=vec2(su.x*1.1+su.y*.7,atan(-su.y,-su.x/su.z));co=vec4(C[gl_InstanceID]*a.w*(at_?pow(v,.75):v)*near,a.x);gl_Position=v<.004?vec4(2,2,2,1):vec4(at+c*s*vec2(su.z,1.),0,1);}`;
const FSLF=`#version 300 es
precision highp float;in vec2 u;flat in vec4 co;flat in vec2 ph;out vec4 o;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
// rays of uneven length and strength round the sun: n places round the circle
float rays(float t,float n,float w){float x=t/6.2832*n,i=floor(x),k=0.;for(float j=-1.;j<2.;j++){float q=mod(i+j,n),d=x-(i+j+.5+(h1(q+n)-.5)*.7);k=max(k,exp(-d*d*w)*(.25+.75*h1(q*3.1+n)));}return k;}
vec3 hue(float x){return clamp(vec3(1.5-abs(x*4.-3.),1.5-abs(x*4.-2.),1.5-abs(x*4.-1.)),0.,1.);}
float hex(vec2 p){p=abs(p);return max(p.x*.866+p.y*.5,p.y);}
void main(){float r=length(u);vec3 c=vec3(0);
  if(co.a<.5)c=vec3(exp(-r*r*4.6)*(1.-smoothstep(.55,1.,r))+.35*pow(max(0.,1.-r),5.));
  else if(co.a<1.5)for(int i=0;i<3;i++){float q=r*(1.+.030*float(i-1));c[i]=smoothstep(.80,.91,q)*(1.-smoothstep(.91,.97,q));}
  else if(co.a<2.5){for(int i=0;i<3;i++){float q=hex(u)*(1.+.055*float(i-1));c[i]=(1.-smoothstep(.80,.86,q))*(.34+.66*smoothstep(.15,.84,q))+.55*smoothstep(.74,.82,q)*(1.-smoothstep(.82,.87,q));}}
  else if(co.a<3.5){float x=max(0.,1.-abs(u.x)),y=max(0.,1.-abs(u.y));c=vec3(pow(x,3.2)*(pow(y,5.)+.55*pow(y,40.)));}
  else if(co.a<4.5){float t=atan(u.y,u.x)+ph.x+3.1416,f=pow(max(0.,1.-r),1.7);// eight long blades of light, between them many fine ones
    float a=pow(abs(cos((t-ph.x)*4.+.35)),240.)*(1.-smoothstep(.55,1.,r)),b=rays(t,38.,26.)*(1.-smoothstep(.18,.78,r)),d=rays(t*1.+.7,97.,20.)*(1.-smoothstep(.10,.46,r));float g=1./(1.+r*9.);c=vec3(f*g*(1.15*a+.85*b+.60*d))*smoothstep(.0,.05,r);c*=mix(vec3(1),vec3(1.,.90,.74)+vec3(0.,.05,.20)*b,smoothstep(.1,.6,r));}
  else if(co.a<5.5){float x=(r-.80)/.15;if(x>0.&&x<1.){float t=atan(u.y,u.x),s=cos(t-ph.y);c=hue(1.-x)*sin(x*3.1416)*(.30+.70*smoothstep(-.2,.95,abs(s)))*(.75+.25*rays(t+3.1416,60.,10.));}}
  else if(co.a>7.5)c=vec3(1);
  // a white core far larger than the sun, and round it light that falls off slowly over the whole picture
  else if(co.a>6.5)c=vec3(exp(-r*r*150.)*1.2+.34*exp(-r*r*22.)+.17*exp(-r*3.4))*(1.-smoothstep(.75,1.,r));
  else for(int i=0;i<3;i++){float q=length(u+vec2(.05,.03)*float(i-1))*(1.+.04*float(i-1));c[i]=(1.-smoothstep(.86,.95,q))*(.45+.55*smoothstep(.0,.9,q));}
  o=vec4(co.rgb*c,1);}`;
Object.assign(Renderer.prototype,{
  // S: the picture, ex: how bright it is shown. Drawn onto the finished picture, before its edges are smoothed
  flare(S,ex){this.flN=0;const f=typeof GFX==='undefined'?null:GFX.f,E=S.env;if(!f?.lens&&S.vig===undefined||!this.hdr||S.bg||S.md||S.view||S.xray||S.flat||S.mir||S.fogD===0||E.night||!(E.sunK>0)||S.ins?.deep||!(this.nt?.fl>.01))return;
    const d=E.sunD,V=this.VP0&&this.tOn?this.VP0:this.VP,w=V[3]*d[0]+V[7]*d[1]+V[11]*d[2];if(w<=.05)return;const x=(V[0]*d[0]+V[4]*d[1]+V[8]*d[2])/w,y=(V[1]*d[0]+V[5]*d[1]+V[9]*d[2])/w;if(Math.abs(x)>1||Math.abs(y)>1)return;
    if(this.pLF===undefined){this.step='lens flare';this.pLF=this.prog(VSLF,FSLF)}if(!this.pLF||!this.ready(this.pLF))return;const gl=this.gl,u=this.pLF.u,n=FLARES.length;
    if(!this.lfA){this.lfA=new Float32Array(FLARES.flatMap(q=>q.slice(0,4)));this.lfC=new Float32Array(FLARES.flatMap(q=>q.slice(4)))}const c=E.sunC,m=Math.max(...c,1e-4),C=this.lfC.map((v,i)=>v*lerp(1,c[i%3]/m,.7));
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.ldr.f);gl.viewport(0,0,this.W,this.H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);gl.useProgram(this.pLF.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.main.t);gl.uniform1i(u.S,0);gl.uniform4f(u.su,x,y,this.H/this.W,ex);const s=.0048;gl.uniform2f(u.dsk,s*this.P[0]*.5,s*this.P[5]*.5);{const f=this.nt.fl,a=Math.min(1,f),b=Math.max(0,f-1),W=this.lfW||(this.lfW=new Float32Array(this.lfA));for(let i=0;i<n;i++){const q=FLARES[i];W[i*4+3]=q[3]*(i>=LFB?a:i<4?lerp([.30,.34,.55,.34][i]*a,1,b):b*1.45);if(i===4){const g=this.nt.gold||0;W[18]=lerp(q[2],2.7,g);W[19]=Math.max(W[19],.62*g*a)}}gl.uniform4fv(u.A,W)};gl.uniform3fv(u.C,C);
    gl.bindVertexArray(this.eV);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);gl.disable(gl.BLEND);this.flN=n;this.job('lens flare')}
});
