"use strict";
// THE SUN IN THE LENS: what you really see when you look towards the sun. A small disc too bright to look at, light that falls off softly round it, a few uneven rays that are never the same twice, and a veil that
// takes a little contrast from the whole view. On the line from the sun through the middle of the picture lie a few small soft spots, green, white and orange (kind 10). No rings, no hexagons. How much of the sun can be seen is read from the
// finished light at the place of the sun: behind a hill, a leaf, a cloud or smoke it is dark there, and so is all of this

// kind (0 glow, 4 rays, 7 the blinding middle, 8 veil, 9 soft patch), place (0 sun, 1 middle, 2 as far on the other side), size, strength, colour
const FLARES=[[0,0,2.3,.15,1,.86,.66],[0,0,.85,.20,1,.93,.80],[4,0,1.05,.30,1,.95,.86],[9,.62,.20,.040,1,.88,.66],[9,1.34,.42,.026,.80,.94,.80],[9,1.86,.15,.034,1,.78,.58],[7,0,2.30,1.9,1,.96,.88],[8,0,4.50,.15,1,.94,.84],[10,0.27,0.022,0.3,0.95,1,0.45],[10,0.45,0.034,0.22,0.55,1,0.55],[10,0.53,0.05,0.1,0.85,1,0.85],[10,1.44,0.05,0.17,1,0.8,0.74],[10,1.66,0.06,0.2,0.5,1,0.72],[10,1.73,0.036,0.55,1,1,0.92],[10,2,0.052,0.34,1,0.56,0.38],[10,2.39,0.095,0.34,0.78,1,0.66],[10,1.9,0.42,0.045,0.95,0.95,0.8]],LFB=6;// from LFB on: what blinds you
const VSLF=`#version 300 es
precision highp float;uniform sampler2D S;uniform vec4 su;uniform vec2 dsk;uniform vec4 A[${FLARES.length}];uniform vec3 C[${FLARES.length}];out vec2 u;flat out vec4 co;flat out vec3 ph;
void main(){int i=gl_VertexID%6;vec2 c=vec2((i==1||i==2||i==4)?1.:-1.,(i==2||i==4||i==5)?1.:-1.);vec4 a=A[gl_InstanceID];u=c;float v=0.;
  for(int k=0;k<13;k++){float r=k==0?0.:k<7?.45:.85,t=float(k)*1.0472+(k<7?0.:.5236);vec2 p=su.xy*.5+.5+vec2(cos(t),sin(t))*r*dsk;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)continue;vec3 q=textureLod(S,p,0.).rgb*su.w;v+=smoothstep(1.7,4.8,dot(q,vec3(.3,.6,.1)));}
  v/=13.;float e=max(abs(su.x),abs(su.y)),l=length(su.xy);v*=1.-smoothstep(.88,1.,e);
  bool at_=a.y<.01;float near=at_?1.-.30*smoothstep(0.,1.2,l):smoothstep(.10,.75,l);if(a.x>7.5&&a.x<8.5)near=1.-.70*smoothstep(.1,1.35,l);else if(a.x>6.5&&a.x<7.5)near=1.;
  // the soft patches lie beside the way through the middle, each on its own side and farther off the farther the sun is from it
  vec2 at=mix(su.xy,-su.xy,a.y*.5);if(a.x>8.5&&a.x<9.5){float s=(gl_InstanceID&1)==0?1.:-1.;at+=vec2(-su.y*su.z,su.x/max(su.z,.2))*s*(.10+.07*float(gl_InstanceID-3));}
  float z=a.z*(a.x>3.5&&a.x<4.5?.60+.40*v:1.);ph=vec3(su.x*1.1+su.y*.7,normalize(vec2(su.x/su.z,su.y)+1e-4));co=vec4(C[gl_InstanceID]*a.w*(at_?pow(v,.75):v)*near,a.x);gl_Position=v<.004?vec4(2,2,2,1):vec4(at+c*z*vec2(su.z,1.),0,1);}`;
const FSLF=`#version 300 es
precision highp float;in vec2 u;flat in vec4 co;flat in vec3 ph;out vec4 o;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
// uneven rays round the sun: n places round the circle, most of them empty
float rays(float t,float n,float w,float few){float x=t/6.2832*n,i=floor(x),k=0.;for(float j=-1.;j<2.;j++){float q=mod(i+j,n),h=h1(q*3.1+n),d=x-(i+j+.5+(h1(q+n)-.5)*.8);k+=exp(-d*d*w*(.5+h1(q*5.7+n)))*smoothstep(few,1.,h);}return k;}
void main(){float r=length(u);if(r>1.)discard;vec3 c;float en=1.-smoothstep(.55,1.,r);
  if(co.a<.5)c=vec3(exp(-r*r*4.2)*.75+.25*exp(-r*5.))*en;
  else if(co.a<4.5){float t=atan(u.y,u.x)+3.1416,w=ph.x*2.;// they turn a little when you move your head, each at its own pace
    float a=rays(t+w*.21,17.,30.,.35)*exp(-r*5.2),b=rays(t-w*.34+1.3,61.,16.,.45)*exp(-r*8.5),d=rays(t+w*.5+4.1,139.,9.,.30)*exp(-r*13.);c=vec3((a*.55+b*.50+d*.45)*en*smoothstep(.0,.035,r));c*=mix(vec3(1),vec3(1.,.90,.76),smoothstep(.05,.5,r));}
  // the middle: bright only where the sun is, then falling off the way light does in an eye, over a long distance and without an edge
  else if(co.a<7.5){float q=r/.021,m=pow(1.+q*q,-1.15);c=vec3(m*1.15+.060*exp(-r*5.5)+.030*exp(-r*2.6))*en;}
  else if(co.a<8.5)c=vec3(1);
  // out of focus: brighter towards the side of the sun, cut off softly on the other one
  // the spots of the lens: a little longer than wide, soft at the edge, red on one side and blue on the other
  else if(co.a>9.5){vec2 p=vec2(dot(u,ph.yz),dot(u,vec2(-ph.z,ph.y))*1.28);vec3 e=vec3(length(p+vec2(.17,0.)),length(p),length(p-vec2(.17,0.)));c=(1.-smoothstep(vec3(.22),vec3(.80),e))*(.62+.38*smoothstep(vec3(.05),vec3(.55),e));}
  else{float s=dot(u,ph.yz);c=vec3(exp(-r*r*3.4)*(1.-smoothstep(.45,1.,r)))*(.55+.45*smoothstep(-.7,.8,s));c*=vec3(1.+.10*s,1.,1.-.10*s);}
  o=vec4(co.rgb*c,1);}`;
Object.assign(Renderer.prototype,{
  // S: the picture, ex: how bright it is shown. Drawn onto the finished picture, before its edges are smoothed
  flare(S,ex){this.flN=0;const f=typeof GFX==='undefined'?null:GFX.f,E=S.env;if(!f?.lens&&S.vig===undefined||!this.hdr||S.bg||S.md||S.view||S.xray||S.flat||S.mir||S.fogD===0||E.night||!(E.sunK>0)||S.ins?.deep||!(this.nt?.fl>.01))return;
    const d=E.sunD,V=this.VP0&&this.tOn?this.VP0:this.VP,w=V[3]*d[0]+V[7]*d[1]+V[11]*d[2];if(w<=.05)return;const x=(V[0]*d[0]+V[4]*d[1]+V[8]*d[2])/w,y=(V[1]*d[0]+V[5]*d[1]+V[9]*d[2])/w;if(Math.abs(x)>1||Math.abs(y)>1)return;
    if(this.pSun===undefined){this.step='lens flare';this.pSun=this.prog(VSLF,FSLF)}if(!this.pSun||!this.ready(this.pSun))return;const gl=this.gl,u=this.pSun.u,n=FLARES.length;
    if(!this.lfA){this.lfA=new Float32Array(FLARES.flatMap(q=>q.slice(0,4)));this.lfC=new Float32Array(FLARES.flatMap(q=>q.slice(4)))}const c=E.sunC,m=Math.max(...c,1e-4),C=this.lfC.map((v,i)=>v*lerp(1,c[i%3]/m,.7));
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.ldr.f);gl.viewport(0,0,this.W,this.H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);gl.useProgram(this.pSun.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.main.t);gl.uniform1i(u.S,0);gl.uniform4f(u.su,x,y,this.H/this.W,ex);const s=.0048;gl.uniform2f(u.dsk,s*this.P[0]*.5,s*this.P[5]*.5);
    {const f=this.nt.fl,a=Math.min(1,f),b=Math.max(0,f-1),g=this.nt.gold||0,W=this.lfW||(this.lfW=new Float32Array(this.lfA));for(let i=0;i<n;i++){const q=FLARES[i];W[i*4+3]=q[3]*(i>=LFB?a:i<3?lerp([.55,.60,.55][i]*a,1,b):b)}/* a low golden sun fills more of the view with its light */W[2]=lerp(FLARES[0][2],3.1,g);W[3]*=1+.8*g;gl.uniform4fv(u.A,W)}gl.uniform3fv(u.C,C);
    gl.bindVertexArray(this.eV);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);gl.disable(gl.BLEND);this.flN=n;this.job('lens flare')}
});
