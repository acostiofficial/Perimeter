"use strict";
// TURNING ROTORS WITH DIRECTX AND OPENGL. The way of vehicles/spinning-blades.js lets the card pick the direction of the axis and the shape of the blade out of lists by a number it works out itself. Nothing else in the game
// does that, and with DirectX the card has stopped a moment after an explosion, when the first helicopter starts. Here the disc is worked out once for every rotor: each corner has its place, the width of the blade and
// its colour, and the card only joins them. The picture is the same. Vulkan and Metal go on as before
const VSRO=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 u;layout(location=2)in vec3 c;uniform mat4 VP,M;uniform vec3 ax;out vec3 uv;out vec3 w,N,co;
void main(){uv=u;co=c;w=(M*vec4(p,1)).xyz;N=mat3(M)*ax;gl_Position=VP*vec4(w,1);}`,
FSRO=`#version 300 es
precision highp float;in vec3 uv;in vec3 w,N,co;uniform vec3 eye,sunD,sunC,skyC,gndC;uniform vec4 bl;uniform float R,dir,fK;out vec4 o;
void main(){float r=length(uv.xy),px=max(max(length(dFdx(uv.xy)),length(dFdy(uv.xy))),1e-5),P=bl.y,h=min(uv.z/max(r,1e-4),P*.49),L=max(bl.z,px/max(r,1e-4)),x=mod(dir*(bl.x-atan(uv.y,uv.x+1e-7))+h,P),c=exp(-max(x-2.*h,0.)/L)-exp(-x/L)+(exp(-(x+P-2.*h)/L)-exp(-(x+P)/L))/max(1.-exp(-P/L),1e-4);
 float A=(1.-pow(1.-clamp(c,0.,.9999),mix(1.,5.+11.*r/R,smoothstep(.05,.5,bl.z/P))))*clamp((R-r)/px+.5,0.,1.);vec3 V=normalize(eye-w),n=normalize(N);n*=dot(n,V)<0.?-1.:1.;
 vec3 g=co*(mix(gndC,skyC,n.y*.5+.5)+sunC*(.22+.55*abs(dot(n,sunD))))+sunC*.025*pow(max(dot(reflect(-V,n),sunD),0.),30.);A*=exp(-distance(eye,w)*max(fK,0.));o=vec4(g*A,A);}`;
{const S0=SpinningBlades.prototype,{put,draw}=S0,plain=()=>otherWay()||LITE.on>0;
  // rings where the blade has its steps, so that everything between them is a straight line, as in the lists
  S0.disc=function(b){const n=64,[U,V,H]=BLUV[b.ax],E=[[0,0]];for(let k=0;k<BLN;k++)E.push([.05+.935*k/(BLN-1),k]);E.push([1.004,BLN-1]);const F=new Float32Array((E.length-1)*n*6*9);let i=0;
    const pt=([e,k],a)=>{const p=[...b.pv],x=e*b.R*Math.cos(a),y=e*b.R*Math.sin(a);p[U]+=x;p[V]+=y;p[H]=b.prof[k*2];F.set([p[0],p[1],p[2],x,y,b.prof[k*2+1],b.col[k*3],b.col[k*3+1],b.col[k*3+2]],i);i+=9};
    for(let q=0;q<E.length-1;q++)for(let j=0;j<n;j++){const a=j/n*6.2831853,c=(j+1)/n*6.2831853,s=E[q],t=E[q+1];pt(s,a);pt(t,a);pt(t,c);pt(s,a);pt(t,c);pt(s,c)}return F};
  S0.put=function(b,M,s){if(!plain())return put.call(this,b,M,s);const w=Math.abs(s.w||0)*EYET;if(w<.05||SF.L.includes('rotors'))return false;const R=this.R;if(!this.pq){this.pq=R.prog(VSRO,FSRO);return false}if(!R.ready(this.pq))return false;const p=b.pv;this.L.push([b,M,w,Math.sign(s.w),M[0]*p[0]+M[4]*p[1]+M[8]*p[2]+M[12],M[1]*p[0]+M[5]*p[1]+M[9]*p[2]+M[13],M[2]*p[0]+M[6]*p[1]+M[10]*p[2]+M[14]]);return true};
  S0.draw=function(S){const L=this.L;if(!L.length)return;if(!plain()){draw.call(this,S);return}const R=this.R,gl=R.gl,e=S.eye,E=S.env,u=this.pq.u,D=this.dq||(this.dq=new Map());for(const q of L)q.d=Math.hypot(q[4]-e[0],q[5]-e[1],q[6]-e[2]);L.sort((a,b)=>b.d-a.d);
    gl.useProgram(this.pq.p);gl.uniformMatrix4fv(u.VP,false,R.VP);gl.uniform3fv(u.eye,e);for(const k of['sunD','sunC','skyC','gndC'])gl.uniform3fv(u[k],E[k]);gl.uniform1f(u.fK,S.bg?0:(S.fogD??E.fogD)*thinAir(S)*(R.nt?.hz||1));
    for(const[b,M,w,d]of L){let q=D.get(b);if(!q){const F=this.disc(b),va=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,F,gl.STATIC_DRAW);for(const i of[0,1,2]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}q={va,n:F.length/9};D.set(b,q)}
      gl.bindVertexArray(q.va);gl.uniformMatrix4fv(u.M,false,M);gl.uniform3f(u.ax,...[0,1,2].map(i=>i===BLUV[b.ax][2]?1:0));gl.uniform1f(u.R,b.R);gl.uniform1f(u.dir,d);gl.uniform4f(u.bl,b.a0,b.P,b.P*.62*(1-Math.exp(-w/(b.P*.62))),0);gl.drawArrays(gl.TRIANGLES,0,q.n)}
    gl.bindVertexArray(null);L.length=0;R.job('rotors')};
  SF.can.push('rotors');
  // whatever is drawn for the first time in a mission is watched part by part again, so that the log can name it (stop-finder.js)
  const Q=Renderer.prototype,{ready}=Q;Q.ready=function(q){const was=q?.ok,r=ready.call(this,q);if(r&&!was&&otherWay()&&window.perimeter?.play&&SF.G&&!SF.hit){SF.n=0;SF.on=true}return r}}
