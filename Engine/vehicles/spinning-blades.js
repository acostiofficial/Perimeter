"use strict";
// SPINNING BLADES: what you see of a propeller or a rotor while it turns. Standing still it is the model with its blades.
// The faster it turns, the longer the blades smear behind themselves, until they are a see-through disc with the pattern
// of the blades still running round in it. The smear comes from the real speed of that moment, so starting up, slowing
// down and full throttle all look different. Shape, colour and number of the blades are read from the models

// how long the eye holds on to a passing blade (seconds), and the steps along a blade
const EYET=1/32,BLN=16,BLAX={rot:1,rotb:1,propL:1,propR:1,tail:0};
// the two directions across the axis, in the order in which M4.pose turns them
const BLUV=[[2,1,0],[2,0,1],[0,1,2]];
// read the blades out of a model: m the mesh, pv the middle, ax the axis it turns round (0 x, 1 y, 2 z)
function bladesOf(m,pv,ax){const[U,V,H]=BLUV[ax],F=m.f,n=m.n,rad=i=>Math.hypot(F[i*8+U]-pv[U],F[i*8+V]-pv[V]);let R=0;for(let i=0;i<n;i++)R=Math.max(R,rad(i));
  // where the surface crosses a circle of radius r: angle, height, colour
  const cross=r=>{const out=[];for(let i=0;i<n;i+=3)for(let j=0;j<3;j++){const a=i+j,b=i+(j+1)%3,u=F[a*8+U]-pv[U],v=F[a*8+V]-pv[V],du=F[b*8+U]-pv[U]-u,dv=F[b*8+V]-pv[V]-v,A=du*du+dv*dv,B=u*du+v*dv,C=u*u+v*v-r*r,D=B*B-A*C;if(A<1e-12||D<0)continue;for(const s of[-1,1]){const t=(-B+s*Math.sqrt(D))/A;if(t>=0&&t<=1)out.push([Math.atan2(v+dv*t,u+du*t),lerp(F[a*8+H],F[b*8+H],t),m.c[a]])}}return out};
  const L=cross(R*.7).map(q=>q[0]).sort((a,b)=>a-b),G=[];for(const a of L){const g=G[G.length-1];if(g&&a-g[1]<.24)g[1]=a;else G.push([a,a])}if(G.length>1&&G[0][0]+6.28318-G[G.length-1][1]<.24){G[0][0]=G.pop()[0]-6.28318}const N=G.length||1,P=2*Math.PI/N,a0=(G[0][0]+G[0][1])/2,prof=new Float32Array(BLN*2),col=new Float32Array(BLN*3);
  for(let k=0;k<BLN;k++){const r=R*lerp(.05,.985,k/(BLN-1)),q=cross(r);let lo=0,hi=0,y0=1e9,y1=-1e9;const c=[0,0,0];for(const[a,h,w]of q){const e=a-a0-Math.round((a-a0)/P)*P;lo=Math.min(lo,e);hi=Math.max(hi,e);y0=Math.min(y0,h);y1=Math.max(y1,h);for(let i=0;i<3;i++)c[i]+=Math.pow((w>>>(i*8)&255)/255,2.2)/q.length}if(q.length){prof[k*2]=(y0+y1)/2;prof[k*2+1]=Math.min((hi-lo)/2,P*.49)*r;col.set(c,k*3)}else if(k){prof[k*2]=prof[k*2-2];prof[k*2+1]=prof[k*2-1];col.set(col.subarray(k*3-3,k*3),k*3)}}
  // the middle without the blades stays a solid model
  const h=new Mesh(),cut=R*.16;for(let i=0;i<n;i+=3)if(Math.max(rad(i),rad(i+1),rad(i+2))<=cut){for(let j=i*8;j<(i+3)*8;j++)h.f.push(F[j]);h.c.push(m.c[i],m.c[i+1],m.c[i+2]);h.n+=3}
  return{N,P,a0,R,ax,pv,prof,col,hub:h.n?h.build(KGL):null}}
// the speed of one rotor, and the angle to draw it at. A picture 60 times a second shows a fast blade in the same few
// places again and again, as if it stood still. So the pattern moves at most a fifth of the way to the next blade
function bladeSpin(o,key,a,P,now){const A=o._sp||(o._sp={}),s=A[key]||(A[key]={a,r:a,t:now,w:null}),dt=now-s.t;if(dt>1e-5||dt<0){const d=a-s.r,l=P*.2;if(dt>0&&dt<.4){const w=d/dt;s.w=s.w===null?w:lerp(s.w,w,Math.min(1,dt*12))}s.a+=l*Math.tanh(d/l);s.r=a;s.t=now}return s}
const VSBL=`#version 300 es
layout(location=0)in vec2 q;uniform mat4 VP,M;uniform vec2 pf[${BLN}];uniform vec3 pv;uniform ivec3 ax;uniform float R;out vec2 uv;out vec3 w,N;
void main(){float t=clamp((q.x-.05)/.935,0.,1.)*${BLN-1}.;int i=min(int(t),${BLN-2});float h=mix(pf[i].x,pf[i+1].x,t-float(i));uv=q.x*R*vec2(cos(q.y),sin(q.y));vec3 p=pv,n=vec3(0);p[ax.x]+=uv.x;p[ax.y]+=uv.y;p[ax.z]=h;n[ax.z]=1.;w=(M*vec4(p,1)).xyz;N=mat3(M)*n;gl_Position=VP*vec4(w,1);}`;
const FSBL=`#version 300 es
precision highp float;in vec2 uv;in vec3 w,N;uniform vec2 pf[${BLN}];uniform vec3 pc[${BLN}],eye,sunD,sunC,skyC,gndC,fogS[6];uniform vec4 bl;uniform float R,dir,fK;out vec4 o;
void main(){float r=length(uv),px=max(length(dFdx(uv)),length(dFdy(uv)));if(r>R+px)discard;float t=clamp((r/R-.05)/.935,0.,1.)*${BLN-1}.;int i=min(int(t),${BLN-2});float f=t-float(i),P=bl.y,hw=mix(pf[i].y,pf[i+1].y,f),h=min(hw/max(r,1e-5),P*.49);vec3 a=mix(pc[i],pc[i+1],f);
  // how much of the time that the eye holds on to was a blade here: 1 on the blade itself, less and less behind it
  float L=max(bl.z,px/max(r,1e-5)),x=mod(dir*(bl.x-atan(uv.y,uv.x))+h,P),c=exp(-max(x-2.*h,0.)/L)-exp(-x/L)+(exp(-(x+P-2.*h)/L)-exp(-(x+P)/L))/(1.-exp(-P/L));c=clamp(c,0.,1.);
  float A=(1.-pow(1.-c,mix(1.,5.+11.*r/R,smoothstep(.05,.5,bl.z/P))))*clamp((R-r)/px+.5,0.,1.);vec3 V=normalize(eye-w),n=normalize(N);if(dot(n,V)<0.)n=-n;
  vec3 g=a*(mix(gndC,skyC,n.y*.5+.5)+sunC*(.22+.55*abs(dot(n,sunD))))+sunC*.025*pow(max(dot(reflect(-V,n),sunD),0.),30.);
  A*=exp(-distance(eye,w)*max(fK,0.));o=vec4(g*A,A);}`;
class SpinningBlades{
  constructor(R){this.R=R;this.L=[]}
  // The smear grows with the speed but never closes completely: the pattern in the disc stays visible.
  // true when the smear is drawn in place of the blades: then only the middle is needed as a model
  put(b,M,s){const w=Math.abs(s.w||0)*EYET;if(w<.05)return false;const R=this.R;if(!this.p){this.p=R.prog(VSBL,FSBL);return false}if(!R.ready(this.p))return false;const p=b.pv,x=M[0]*p[0]+M[4]*p[1]+M[8]*p[2]+M[12],y=M[1]*p[0]+M[5]*p[1]+M[9]*p[2]+M[13],z=M[2]*p[0]+M[6]*p[1]+M[10]*p[2]+M[14];this.L.push([b,M,w,Math.sign(s.w),x,y,z]);return true}
  // draw a rotor: whole, or its middle and the smear
  add(m,b,M,s,cast){const R=this.R;if(!cast&&this.put(b,M,s)){if(b.hub)R.add(b.hub,M)}else for(const q of Array.isArray(m)?m:[m])R.add(q,M)}
  // rings of a flat disc: how far out (0-1) and the angle
  make(){const gl=this.R.gl,E=[0,.05,.16,.3,.45,.6,.75,.88,1.004],n=64,d=[];for(let i=0;i<E.length-1;i++)for(let j=0;j<n;j++){const a=j/n*6.283185,b=(j+1)/n*6.283185,u=E[i],v=E[i+1];d.push(u,a,v,a,v,b,u,a,v,b,u,b)}this.n=d.length/2;this.va=gl.createVertexArray();const vb=gl.createBuffer();gl.bindVertexArray(this.va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);gl.bindVertexArray(null)}
  draw(S){const L=this.L;if(!L.length)return;const R=this.R,gl=R.gl,e=S.eye;if(!this.va)this.make();R.uni(this.p,S,R.VP);const u=this.p.u;gl.bindVertexArray(this.va);for(const q of L)q.d=Math.hypot(q[4]-e[0],q[5]-e[1],q[6]-e[2]);L.sort((a,b)=>b.d-a.d);
    for(const[b,M,w,d]of L){gl.uniformMatrix4fv(u.M,false,M);gl.uniform2fv(u.pf,b.prof);gl.uniform3fv(u.pc,b.col);gl.uniform3fv(u.pv,b.pv);gl.uniform3i(u.ax,...BLUV[b.ax]);gl.uniform1f(u.R,b.R);gl.uniform1f(u.dir,d);gl.uniform4f(u.bl,b.a0,b.P,b.P*.62*(1-Math.exp(-w/(b.P*.62))),0);gl.drawArrays(gl.TRIANGLES,0,this.n)}gl.bindVertexArray(null);L.length=0}
}
