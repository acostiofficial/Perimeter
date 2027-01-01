"use strict";
// STEADY PICTURE: while you move, every picture is shifted by a part of a pixel and put together with the ones before it, each point
// brought to the place where it is now. Leaves, grass, fences, wires and soft shadows stop flickering, and edges are as smooth as if
// each point had been worked out many times.
//
// The method (closest depth, checking the way back, variance clipping, subpixel correction, flicker reduction) follows TRAANode and
// TAAUtils of three.js r188, https://github.com/mrdoob/three.js - written again here for this engine. three.js is under the MIT License:
//   Copyright © 2010-2026 three.js authors. Permission is hereby granted, free of charge, to any person obtaining a copy of this software
//   and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
//   rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom
//   the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be
//   included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
//   OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
//   EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT
//   OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

const STBOX=8,STJIT=16;      // moving things that are followed, places inside a pixel
const FTAA=`#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform sampler2D S,H,D;uniform vec4 pj;uniform vec2 nf,sz,jn;uniform vec3 X,Y,Z;uniform mat4 C0,BL[${STBOX}],BC[${STBOX}];uniform vec3 ba[${STBOX}],bb[${STBOX}];uniform int bN,on;uniform float wK,wS;/* wS: how fast the thing in your hands moves over the screen */
float lz(float d){float z=(d-.06)/.94*2.-1.;return min(2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)),6e4);}
// bright points count less, so a single glint does not run through the picture
vec3 dn(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 up(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),1e-3);}
vec3 rd(ivec2 p,ivec2 m){vec3 c=texelFetch(S,clamp(p,ivec2(0),m),0).rgb;return dn(clamp(c,vec3(0),vec3(6e4)));}
vec3 old(vec2 u){vec2 p=u*sz,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),wm=w1+w2,a=(c-1.)/sz,b=(c+w2/wm)/sz,d=(c+2.)/sz;
 float e0=wm.x*w0.y,e1=w0.x*wm.y,e2=wm.x*wm.y,e3=w3.x*wm.y,e4=wm.x*w3.y;return max((textureLod(H,vec2(b.x,a.y),0.).rgb*e0+textureLod(H,vec2(a.x,b.y),0.).rgb*e1+textureLod(H,b,0.).rgb*e2+textureLod(H,vec2(d.x,b.y),0.).rgb*e3+textureLod(H,vec2(b.x,d.y),0.).rgb*e4)/(e0+e1+e2+e3+e4),vec3(0));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(sz)-1;vec2 u=gl_FragCoord.xy/sz;vec3 c=vec3(0);{/* the point of this picture nearest to the middle counts most */float g=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 e=vec2(i,j)+jn*sz*.5;float k=exp(-3.2*dot(e,e));c+=rd(p+ivec2(i,j),m)*k;g+=k;}c/=g;}
 // the nearest of the nine points around decides how this one moves, so edges move with the thing in front
 float dc=2.,df=-1.;ivec2 pc=p;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ivec2 e=clamp(p+ivec2(i,j),ivec2(0),m);float d=texelFetch(D,e,0).r;if(d<dc){dc=d;pc=e;}df=max(df,d);}
 bool wp=dc<.06,sky=dc>.99999;float zc=wp?.01:sky?6e4:lz(dc);if(on<1){o=vec4(c,zc);return;}
 vec2 qc=(vec2(pc)+.5)/sz*2.-1.,v=vec2(0);float want=zc;
 if(!wp){vec3 r=vec3((qc+pj.zw)*pj.xy,-1.);vec3 w=X*r.x+Y*r.y+Z*r.z;vec4 k=C0*(sky?vec4(w,0):vec4(w*zc,1));if(!sky&&zc<400.)for(int i=0;i<${STBOX};i++){if(i>=bN)break;vec3 l=(BL[i]*vec4(w*zc,1)).xyz;if(all(greaterThan(l,ba[i]))&&all(lessThan(l,bb[i]))){k=BC[i]*vec4(w*zc,1);break;}}
  if(k.w<=1e-4){o=vec4(c,zc);return;}v=(qc+jn-k.xy/k.w)*.5;want=sky?6e4:k.w;}
 vec2 h=u-v;if(min(h.x,h.y)<0.||max(h.x,h.y)>1.){o=vec4(c,zc);return;}
 // was something else in front there a moment ago? Then there is nothing to go on with, except along edges
 // thin leaves come and go from picture to picture, so all around the place must have been nearer
 ivec2 hp=ivec2(h*sz);float was=0.;for(int i=0;i<9;i++)was=max(was,texelFetch(H,clamp(hp+(ivec2(i%3,i/3)-1)*2,ivec2(0),m),0).a);float w1_=texelFetch(H,clamp(hp,ivec2(0),m),0).a;bool edge=(df>.99999?6e4:lz(max(df,.0601)))>zc*1.15+.4;
 if(wp?w1_>.5:(want>was*1.10+.30&&!edge)||w1_<.02&&was<.5){o=vec4(c,zc);return;}
 vec2 px=v*sz;float mv=clamp(length(px)/128.,0.,1.);vec2 ph=abs(fract(px)),pw=max(ph,1.-ph);float ST_=(1.-smoothstep(.02,.12,length(px)))*(1.-wK*smoothstep(60.,14.,zc)),w=mix(.045,.025,ST_)+(1.-pw.x*pw.y)/.75*.16+(wp?wS:wK*.12*smoothstep(60.,8.,zc));w=clamp(w+mv+(wp?.10:0.),0.,1.);
 // what was seen before may not differ more from now than the neighbours differ from each other
 vec3 m1=c,m2=c*c,lo=c,hi=c;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){if(i==0&&j==0)continue;vec3 n=rd(p+ivec2(i,j),m);m1+=n;m2+=n*n;lo=min(lo,n);hi=max(hi,n);}m1/=9.;vec3 s=sqrt(max(m2/9.-m1*m1,vec3(0)))*mix(.75,mix(1.30,2.5,ST_),(1.-mv)*(1.-mv)),a=max(m1-s,lo*.82),b=max(min(m1+s,hi*1.12+.004),a+1e-5);// and it is never darker or more colourful than all its neighbours together
 vec3 x=old(h),pq=(b+a)*.5,eq=(b-a)*.5+1e-6,vq=x-pq,un=abs(vq/eq);float mu=max(un.x,max(un.y,un.z));if(mu>1.)x=pq+vq/mu;
 float lc=dot(c,vec3(.2126,.7152,.0722)),lx=dot(x,vec3(.2126,.7152,.0722)),wc=w/(1.+lc),wx=(1.-w)/(1.+lx);o=vec4((c*wc+x*wx)/max(wc+wx,1e-5),zc);}`;
const FTAC=`#version 300 es
precision highp float;out vec4 o;uniform sampler2D S;void main(){vec3 c=texelFetch(S,ivec2(gl_FragCoord.xy),0).rgb;o=vec4(c/max(1.-max(c.r,max(c.g,c.b)),1e-3),1);}`;

Object.assign(Renderer.prototype,{
  steadyWant(){return this.stK??(this.stK=!LS.get('nosteady70'))},
  // before the camera of a picture is set: is it on, and which part of a pixel comes next
  steadyNext(){this.jx=this.jy=0;this.tOn=false;if(!this.hdr||(this.compat||this.touch||dxWay())&&this.qi<1||!this.steadyWant()||this.go.no('steady'))return;if(!this.pTA){this.step='steady picture';this.pTA=this.prog(VQ,FTAA);this.pTC=this.prog(VQ,FTAC);return}if(!this.ready(this.pTA)||!this.ready(this.pTC)||!this.go.may('steady'))return;
    const h=(i,b)=>{let f=1,v=0;while(i>0){f/=b;v+=f*(i%b);i=Math.floor(i/b)}return v-.5},n=this.tI=((this.tI||0)+1)%STJIT;this.jx=h(n+1,2);this.jy=h(n+1,3);this.tJ=n+1;this.tOn=true},
  // put this picture together with the ones before. S.steady: the moving things (Play.steadyThings)
  steady(S){const gl=this.gl,A=this.main,T=this.set,P=this.P,V=this.V,W=this.W,H=this.H,e=S.eye;if(!T.ta)T.ta=[0,1].map(()=>this.target(T,W,H,gl.RGBA16F,gl.HALF_FLOAT));if(!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}
    const o=this.tP,z=[V[2],V[6],V[10]],now=performance.now(),go=o&&o.T===T&&now-o.ms<5000&&Math.hypot(e[0]-o.e[0],e[1]-o.e[1],e[2]-o.e[2])<30&&v3.dot(z,o.z)>.6&&Math.abs(Math.log(P[5]/o.p))<.45,i=this.tK=(this.tK||0)^1,at=M=>{const R=new Float32Array(M);for(let k=0;k<4;k++)R[12+k]=M[k]*e[0]+M[4+k]*e[1]+M[8+k]*e[2]+M[12+k];return R};
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);const B=[];if(go)for(const b of S.steady||[]){const M=b.M,s=M[0]*M[0]+M[1]*M[1]+M[2]*M[2]||1,I=new Float32Array(16);for(let r=0;r<3;r++)for(let c=0;c<3;c++)I[c*4+r]=M[r*4+c]/s;for(let r=0;r<3;r++)I[12+r]=-(I[r]*M[12]+I[4+r]*M[13]+I[8+r]*M[14]);I[15]=1;const L=at(I);B.push([L,M4.mul(o.VP,M4.mul(b.old,L)),b.bb])}
    this.quad(this.pTA,T.ta[i],[['S',A.t],['H',T.ta[i^1].t],['D',A.d]],u=>{gl.uniform4f(u.pj,1/P[0],1/P[5],P[8],P[9]);gl.uniform2f(u.nf,this.near,this.far);gl.uniform2f(u.sz,W,H);gl.uniform2f(u.jn,this.jx*2/W,this.jy*2/H);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10]);gl.uniform1i(u.on,go?1:0);gl.uniform1f(u.wS,this.vmS||0);gl.uniform1f(u.wK,clamp(.12+(S.env.wnd?.[2]||0)*.6,0,1));gl.uniformMatrix4fv(u.C0,false,go?at(o.VP):this.id);const n=Math.min(STBOX,B.length);gl.uniform1i(u.bN,n);if(n){const a=new Float32Array(n*16),c=new Float32Array(n*16),l=new Float32Array(n*3),h=new Float32Array(n*3);for(let k=0;k<n;k++){a.set(B[k][0],k*16);c.set(B[k][1],k*16);l.set(B[k][2].slice(0,3),k*3);h.set(B[k][2].slice(3,6),k*3)}gl.uniformMatrix4fv(u.BL,false,a);gl.uniformMatrix4fv(u.BC,false,c);gl.uniform3fv(u.ba,l);gl.uniform3fv(u.bb,h)}});
    gl.colorMask(true,true,true,false);this.quad(this.pTC,{f:A.fc,w:W,h:H},[['S',T.ta[i].t]],()=>{});gl.colorMask(true,true,true,true);for(const k of[2,1,0]){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,null)}
    this.tP={VP:this.VP0,e:[...e],z,p:P[5],T,ms:now};gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);this.job('steady picture')}
});
// the things that move by themselves: your own vehicle first, then the nearest. M: where it is, old: where it was in the last picture
Play.prototype.steadyThings=function(e){const R=this.R,p=this.p,O=[],F=this.stF=(this.stF||0)+1;{const G=this.moG,V=R.V;let L=null,m=0;if(G&&R.vm.length){const f=R.H*.5/Math.tan((this.moVf||.86)/2);L=[[0,.03,.12],[.05,-.03,0],[0,0,.35]].map(q=>{const a=mpt(G,q),d=[a[0]-e[0],a[1]-e[1],a[2]-e[2]],z=Math.max(.06,-(d[0]*V[2]+d[1]*V[6]+d[2]*V[10]));return[(d[0]*V[0]+d[1]*V[4]+d[2]*V[8])/z*f,(d[0]*V[1]+d[1]*V[5]+d[2]*V[9])/z*f]});const o=this.hnL;if(o)L.forEach((a,i)=>m=Math.max(m,Math.hypot(a[0]-o[i][0],a[1]-o[i][1])))}this.hnL=L;R.vmS=sstep(.7,6,m)*.55}if(!R.tOn)return O;const put=(o,M,bb,far,first)=>{const d=first?-1:Math.hypot(M[12]-e[0],M[13]-e[1],M[14]-e[2]);if(d>far)return;const a=o._tp;o._tp={M:new Float32Array(M),F};if(!a||a.F!==F-1||!first&&!R.sees(M[12],M[13]+1,M[14],Math.max(2,bb[5]-bb[2])))return;let q=0;for(let i=0;i<16;i++)q=Math.max(q,Math.abs(a.M[i]-M[i]));if(q>1e-4)O.push([d,{M:o._tp.M,old:a.M,bb}])},
  hull=T=>[T.bb[0]-.1,T.bb[1]+.05,T.bb[2]-.1,T.bb[3]+.1,T.bb[4]+.1,T.bb[5]+.1];
  for(const V of[this.rides,this.rovers])for(const r of V){const b=r.b;if(b?._m&&!b._gone)put(r,b._m,hull(TYPES[b.t]),160,r===p.ride)}const g=p.ride?.tow?.b;if(g?._m&&TYPES[g.t]?.bb)put(g,g._m,hull(TYPES[g.t]),160,true);
  for(const q of this.guards)if(!q.dead&&(q.x-e[0])**2+(q.z-e[2])**2<3600)put(q,M4.pose(q.x,q.y,q.z,q.h||0),[-.5,.03,-.6,.5,1.95,.7],60);for(const T of this.w.trains||[])for(const c of T.cars)if(c._m)put(c,c._m,hull(TYPES[c.t]),260);
  const U=this.uav;if(U?.far)put(U,M4.pose(...U.p,U.h,U.pt||0,0),U.nano?[-.4,-.25,-.4,.4,.25,.4]:[-1.4,-.5,-1.9,1.4,.6,1.9],99,true);O.sort((a,b)=>a[0]-b[0]);return O.slice(0,STBOX).map(q=>q[1])};
