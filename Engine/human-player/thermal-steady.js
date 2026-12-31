"use strict";
// THERMAL VISION WITHOUT FLICKER. How warm each drawn point is used to be worked out at the very end, from the smooth picture and a depth that moves by a part of a point in every frame. So the edges of trees and
// ridges jumped, and the bright sky ran into them as a white line. Now it is worked out here, where colour and depth still belong to the very same points, and then the warmth itself is smoothed over several
// pictures like everything else (core/steady.js, core/film-picture.js). The last step (warm in materials/shaders.js) only adds what is hot and gives it its colours
const FTHW=`#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform sampler2D S,D;uniform vec4 tv;uniform vec2 nf;
float lz(float z){z=(min(z,.99999)-.06)/.94*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
float li(vec3 c){return pow(1.-exp(-max(dot(c,vec3(.36,.50,.14)),0.)*tv.y*2.7),.85);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(D,0)-1;float z=texelFetch(D,p,0).r,uy=q.y*.5+.5,y;
 // the sky: cold, a little warmer where there is much air before it
 if(z>.99999){y=mix(.05+.05*(1.-uy),.13,clamp((1.-exp(-900.*tv.z))*mix(1.,.55,smoothstep(.45,1.,uy)),0.,1.)*.70);o=vec4(vec3(y),1);return;}
 vec3 c=texelFetch(S,p,0).rgb;if(!(dot(c,c)<1e8))c=vec3(0);bool w=z<.06;float f=w?.5:lz(z),l=li(c),n=0.,k=0.;vec2 g=vec2(1e9);
 // the neighbours, but only those that belong to the same thing
 for(int i=0;i<4;i++){ivec2 e=clamp(p+ivec2(i<2?i*2-1:0,i<2?0:i*2-5),ivec2(0),m);float d=texelFetch(D,e,0).r;if(d>.99999||(d<.06)!=w)continue;float r=w?.5:lz(d),a=abs(r-f);if(i<2)g.x=min(g.x,a);else g.y=min(g.y,a);if(a>f*.03+.15)continue;n+=li(min(texelFetch(S,e,0).rgb,vec3(60)));k+=1.;}
 if(k>0.){n/=k;l=clamp(mix(l,n,.22)+(l-n)*.40,0.,1.);}
 float gr=clamp((c.g-max(c.r,c.b))/max(c.g,1e-4)*2.,0.,1.);
 if(w)y=.10+.42*l;else{y=.055+.52*l-.03*gr;
  // walls, trunks and rocks that face you keep a little more warmth than ground that looks up into the cold sky. Far away nobody can tell
  float s=1.-smoothstep(50.,130.,f);if(s>0.&&max(g.x,g.y)<1e8){float a=2.*tv.w/float(m.y+1)*max(f,.1),t=max(g.x,g.y)/max(a,1e-4);y+=(.07/(1.+.35*t*t)-.02)*smoothstep(9.,3.,t)*s;}
  y=mix(y,.13,(1.-exp(-pow(f*tv.z,2.)*3.2))*.70);}
 o=vec4(vec3(clamp(max(y,smoothstep(1.6,5.,c.r-c.b*1.3)),0.,1.)),1);}`;
{const R=Renderer.prototype,{steady}=R;
  R.steady=function(S){const v=S.tv&&S.tv[0]&&(S.md===5||S.md===4&&(S.nvS||0)>=1),gl=this.gl,A=this.main,T=this.set;S.thN=0;
    if(v&&!this.pTHW)this.pTHW=this.prog(VQ,FTHW);const on=v&&this.ready(this.pTHW)?1:0;
    // what was there before the goggles changed is of no use
    if(on!==(this.thWas||0)){this.thWas=on;this.tP=this.tPf=null}
    if(on){if(!T.thw)T.thw=this.target(T,this.W,this.H,gl.RGBA16F,gl.HALF_FLOAT);if(!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);const sg=this.heatFar(S);this.quad(this.pTHW,T.thw,[['S',A.t],['D',A.d]],u=>{gl.uniform4f(u.tv,S.tv[0],S.tv[1],1/sg,1/(this.P[5]||1.7));gl.uniform2f(u.nf,this.near,this.far)});
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.thw.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,A.fc);gl.blitFramebuffer(0,0,this.W,this.H,0,0,this.W,this.H,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);S.thN=1}
    return steady.call(this,S)}}
