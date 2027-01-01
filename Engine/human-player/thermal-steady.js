"use strict";
// THERMAL VISION WITHOUT FLICKER. How warm each drawn point is used to be worked out at the very end, from the smooth picture and a depth that moves by a part of a point in every frame. So the edges of trees and
// ridges jumped, and the bright sky ran into them as a white line. Now it is worked out here, where colour and depth still belong to the very same points, and then the warmth itself is smoothed over several
// pictures like everything else (core/steady.js, core/film-picture.js). The last step (warm in materials/shaders.js) only adds what is hot and gives it its colours
const FTHW=`#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform sampler2D S,D;uniform vec4 tv;uniform vec2 nf;
float lz(float z){z=(min(z,.9999995)-.06)/.94*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
float li(vec3 c){return pow(1.-exp(-max(dot(c,vec3(.36,.50,.14)),0.)*tv.y*2.7),.85);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(D,0)-1;float z=texelFetch(D,p,0).r,uy=q.y*.5+.5,y;
 // the sky: cold, a little warmer where there is much air before it
 if(z>.9999995){y=mix(.05+.05*(1.-uy),.13+.11*smoothstep(.0003,.0015,tv.z)*(1.-smoothstep(.45,.95,uy)),clamp((1.-exp(-900.*tv.z))*mix(1.,.55,smoothstep(.45,1.,uy)),0.,1.)*mix(.35,.70,smoothstep(.0004,.002,tv.z)));/* clouds are warmer than the clear sky: they are seen as in night vision */{vec3 c=texelFetch(S,p,0).rgb;if(dot(c,c)<1e8){float b_=max(c.b,1e-5),g_=1.-smoothstep(.18,.52,(b_-c.r)/b_);y+=g_*(.02+.15*li(c));}}o=vec4(vec3(y),1);return;}
 vec3 c=texelFetch(S,p,0).rgb;if(!(dot(c,c)<1e8))c=vec3(0);bool w=z<.06;float f=w?.5:lz(z),l=li(c),n=0.,k=0.;vec2 g=vec2(1e9);
 // the neighbours, but only those that belong to the same thing
 for(int i=0;i<4;i++){ivec2 e=clamp(p+ivec2(i<2?i*2-1:0,i<2?0:i*2-5),ivec2(0),m);float d=texelFetch(D,e,0).r;if(d>.9999995||(d<.06)!=w)continue;float r=w?.5:lz(d),a=abs(r-f);if(i<2)g.x=min(g.x,a);else g.y=min(g.y,a);if(a>f*.03+.15)continue;n+=li(min(texelFetch(S,e,0).rgb,vec3(60)));k+=1.;}
 if(k>0.){n/=k;l=mix(l,n,mix(.10,.45,smoothstep(120.,900.,f)));}
 // ridges, rocks and crowns stand out from what is around them, the more the farther away they are, as in night vision
 if(!w){float a=0.,b=0.,R_=max(3.,float(m.y)*.010);for(int i=0;i<8;i++){float t=float(i)*.7854+.4;ivec2 e=clamp(p+ivec2(vec2(cos(t),sin(t))*R_*((i&1)==0?1.:.55)),ivec2(0),m);float d=texelFetch(D,e,0).r;if(d>.9999995||d<.06||abs(lz(d)-f)>f*.45+6.)continue;a+=li(min(texelFetch(S,e,0).rgb,vec3(60)));b+=1.;}
  if(b>1.){a/=b;/* far away single trees melt into the slope they stand on, so that its shape is seen */l=mix(l,a,.50*smoothstep(500.,3000.,f));l+=clamp(l-a,-.12,.12)*mix(.18,.50,smoothstep(150.,1200.,f));}l=pow(clamp(l,0.,1.),mix(.90,.68,smoothstep(300.,1800.,f)));}
 float gr=clamp((c.g-max(c.r,c.b))/max(c.g,1e-4)*2.,0.,1.);
 if(w)y=.10+.42*l;else{y=.045+.55*l;
  // walls, trunks and rocks that face you keep a little more warmth than ground that looks up into the cold sky. Far away nobody can tell
  float s=1.-smoothstep(50.,130.,f);if(s>0.&&max(g.x,g.y)<1e8){float a=2.*tv.w/float(m.y+1)*max(f,.1),t=max(g.x,g.y)/max(a,1e-4);y+=.05/(1.+.35*t*t)*smoothstep(9.,3.,t)*s*(1.-smoothstep(.05,.30,gr));}
  y=mix(y,.13+.11*smoothstep(.0003,.0015,tv.z),(1.-exp(-pow(f*tv.z,2.)*3.2))*mix(.10,.80,smoothstep(.0003,.0015,tv.z)));/* each ridge a little paler than the one before it */y=mix(y,.21,.52*smoothstep(700.,8000.,f));}
 o=vec4(vec3(clamp(max(y,smoothstep(1.6,5.,c.r-c.b*1.3)),0.,1.)),1);}`;
{const R=Renderer.prototype,{steady,heatMap}=R,
  // the warmth of every drawn point, put into T.thw. It has to be made while colour and depth still belong together
  make=(r,S)=>{const gl=r.gl,A=r.main,T=r.set;if(!r.pTHW)r.pTHW=r.prog(VQ,FTHW);if(!r.ready(r.pTHW))return false;if(!T.thw)T.thw=r.target(T,r.W,r.H,r.hdr?gl.RGBA16F:gl.RGBA8,r.hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);const sg=r.heatFar(S);r.quad(r.pTHW,T.thw,[['S',A.t],['D',A.d]],u=>{gl.uniform4f(u.tv,S.tv[0],S.tv[1],1/sg,1/(r.P[5]||1.7));gl.uniform2f(u.nf,r.near,r.far)});return true};
  // where pictures are not put together (phones, Simple), it is made here, just before it is shown
  R.heatMap=function(S){if(S.tv&&S.tv[0]&&!S.thN&&!S.thT&&!S.thS){S.thT=make(this,S)?1:0;this.gl.depthMask(true)}return heatMap.call(this,S)};
  R.steady=function(S){const v=S.tv&&S.tv[0]&&(S.md===5||S.md===4&&(S.nvS||0)>=1),gl=this.gl,A=this.main,T=this.set;S.thN=0;S.thT=0;S.thS=1;/* goggles on their way down: the picture beside them is still the plain one, so the warmth stays in a picture of its own */if(!v&&S.tv&&S.tv[0]){S.thT=make(this,S)?1:0;const A=this.main;if(!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc)}
    if(v&&!this.pTHW)this.pTHW=this.prog(VQ,FTHW);const on=v&&this.ready(this.pTHW)?1:0;
    // what was there before the goggles changed is of no use
    if(on!==(this.thWas||0)){this.thWas=on;this.tP=this.tPf=null}
    if(on){if(!T.thw)T.thw=this.target(T,this.W,this.H,gl.RGBA16F,gl.HALF_FLOAT);if(!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);const sg=this.heatFar(S);this.quad(this.pTHW,T.thw,[['S',A.t],['D',A.d]],u=>{gl.uniform4f(u.tv,S.tv[0],S.tv[1],1/sg,1/(this.P[5]||1.7));gl.uniform2f(u.nf,this.near,this.far)});
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.thw.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,A.fc);gl.blitFramebuffer(0,0,this.W,this.H,0,0,this.W,this.H,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);S.thN=1}
    return steady.call(this,S)}}
