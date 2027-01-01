"use strict";
// LIVING SAND (and snow): the loose ground around you is a simulation on the graphics card, not a painted mark. A wheel, a track or a foot presses it down; what it pushes away is put beside it,
// grain for grain the same amount, and where that stands too steep it slides until it lies at its natural angle. Nothing is lost, so ruts get banks, banks fall in, and a second car widens them.
//   fine field:   about 25 m around you or your vehicle, 4 to 6 cm from point to point, worked out only while something moves
//   wide field:   164 m around you, 8 cm from point to point: it keeps what was driven, so your tracks stay when you come back
// Both are rings: the place of a point in the texture is its place in the world, modulo the size, so nothing is copied when you move.
// r: height against the untouched surface in metres, g: how much it was turned over (ripples are gone there), b: when (in steps of 4 seconds)
// The wind has laid ripples into untouched sand: ridges that fork and join. They are worked out once into a picture that repeats (rip), the wind turns it
const LSQ={cell:[.06,.05,.04],n:[384,512,640],wide:2048,wc:.08,rip:6,segs:24};
const LSV=`#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}`;
// one wheel, foot or blast. A: from, to. B: half width (or radius), depth, kind (0 wheel, 1 lugs, 2 track, 3 foot, 4 blast), how much of it lands beside
const LSPRESS=`#version 300 es
precision highp float;precision highp int;uniform highp sampler2D H,W;uniform ivec2 cN,cO;uniform vec4 P;uniform vec4 wD;uniform vec4 sA[${LSQ.segs}],sB[${LSQ.segs}];uniform int n;uniform float now;out vec4 o;
// P: metres from point to point, points, is the old field good, time. wD: middle of the wide field, half its size, its width in metres
vec4 old(ivec2 w){ivec2 N=ivec2(int(P.y)),d=w-cO;if(P.z>.5&&d.x>=-N.x/2&&d.y>=-N.y/2&&d.x<N.x/2&&d.y<N.y/2)return texelFetch(H,((w%N)+N)%N,0);vec2 p=(vec2(w)+.5)*P.x;vec2 q=abs(p-wD.xy);if(wD.z>0.&&max(q.x,q.y)<wD.z)return vec4(textureLod(W,p/wD.w,0.).rg,0,0);return vec4(0);}
float pr(float s){return 1.-smoothstep(.72,1.,s);}
float tread(int k,float u,float s){if(k==1){float f=fract(u/.21+abs(s)*.35);return 1.-.20*smoothstep(.40,.60,f)*(1.-smoothstep(.85,1.,f));}if(k==2){float f=fract(u/.165);return 1.-.28*smoothstep(.5,.7,f)*(1.-smoothstep(.88,1.,f));}return 1.;}
// the edge of a crater is never a circle
float rag(vec2 e,vec4 a){float t=atan(e.y,e.x),q=a.x*3.1+a.y*1.7;return 1.+.085*sin(t*3.+q)+.06*sin(t*5.-q*2.)+.045*sin(t*11.+q*3.)+.03*sin(t*19.-q);}
// how much is taken away at a point
float cut(float h,vec2 p,vec4 a,vec4 b){int k=int(b.z+.5);if(k==4){float r=length(p-a.xy)/(b.x*rag(p-a.xy,a));if(r>=1.)return 0.;float q=1.-r*r;return max(0.,h+b.y*q*q);}
 vec2 d=a.zw-a.xy;float l=max(length(d),1e-4);d/=l;vec2 e=p-a.xy;float u=dot(e,d),s=abs(dot(e,vec2(-d.y,d.x)));if(u<-.02||u>l+.02||s>=b.x)return 0.;return max(0.,h+b.y*pr(s/b.x)*tread(k,dot(p,d),s/b.x));}
void main(){ivec2 N=ivec2(int(P.y)),lo=cN-N/2,i=ivec2(gl_FragCoord.xy),w=lo+((i-lo)%N+N)%N;vec2 p=(vec2(w)+.5)*P.x;vec4 v=old(w);float off=0.,on=0.;
 for(int k=0;k<${LSQ.segs};k++){if(k>=n)break;vec4 a=sA[k],b=sB[k];vec2 m=(a.xy+a.zw)*.5;float R=length(a.zw-a.xy)*.5+b.x*2.2;vec2 f=abs(p-m);if(max(f.x,f.y)>R)continue;off=max(off,cut(v.r,p,a,b));
  // what lands here was cut at the mirrored place inside
  vec2 q;float j=1.;if(int(b.z+.5)==4){vec2 e=p-a.xy;float r=length(e),bx=b.x*rag(e,a);if(r<bx*1.9){v.g=max(v.g,1.-smoothstep(bx*1.45,bx*1.9,r));v.b=floor(now*.25);}if(r<=bx||r>=bx*1.8)continue;float ri=bx-(r-bx)/.8;q=a.xy+e/r*ri;j=ri/r/.8;}
  else{vec2 d=a.zw-a.xy;float l=max(length(d),1e-4);d/=l;vec2 e=p-a.xy,z=vec2(-d.y,d.x);float s=dot(e,z),u=dot(e,d);if(abs(s)<=b.x||abs(s)>=2.*b.x||u<-.02||u>l+.02)continue;q=p-z*sign(s)*2.*(abs(s)-b.x);}
  on+=cut(old(ivec2(floor(q/P.x))).r,q,a,b)*b.w*j;}
 v.r=clamp(v.r-off+on,-1.2,.9);float t=max(smoothstep(.002,.012,off),smoothstep(.002,.010,on)*.9);if(t>.02){v.g=max(v.g,t);if(off+on>.006)v.b=floor(now*.25);}o=v;}`;
// the slide: what is steeper than the angle of rest flows to the lower neighbour. What one point gives the other gets
const LSSLIDE=`#version 300 es
precision highp float;precision highp int;uniform highp sampler2D H;uniform ivec2 cN;uniform vec4 P;uniform vec3 G;out vec4 o;// G: slope of the land, tangent of the angle of rest
ivec2 N,lo;float rn(vec2 p){p=mod(p,997.);return fract(sin(dot(p,vec2(12.71,31.17)))*4375.85);}
float at(ivec2 w,float own){ivec2 d=w-lo;if(d.x<0||d.y<0||d.x>=N.x||d.y>=N.y)return own;return texelFetch(H,((w%N)+N)%N,0).r;}
void main(){N=ivec2(int(P.y));lo=cN-N/2;ivec2 i=ivec2(gl_FragCoord.xy),w=lo+((i-lo)%N+N)%N;vec4 v=texelFetch(H,i,0);float h=v.r,f=0.;
 for(int k=0;k<8;k++){ivec2 e=k<4?ivec2(k==0?1:k==1?-1:0,k==2?1:k==3?-1:0):ivec2((k&1)*2-1,(k>>1&1)*2-1);float l=(k<4?1.:1.4142)*P.x,g=dot(vec2(e),G.xy)*P.x,d=at(w+e,h)-h;/* the same limit seen from both sides */float li=l*G.z*(.82+.36*rn(vec2(w*2+e))),D=d+g;if(abs(d)<1e-5)continue;f+=(k<4?.12:.06)*(D>li?D-li:D<-li?D+li:0.);}
 v.r=h+f;if(abs(f)>.0006)v.g=max(v.g,.75);o=v;}`;
// into the wide field
const LSKEEP=`#version 300 es
precision highp float;precision highp int;uniform highp sampler2D H;uniform vec4 P,wD;uniform ivec2 cN;out vec4 o;
void main(){float c=${LSQ.wc.toFixed(3)};ivec2 N=ivec2(${LSQ.wide}),mid=ivec2(floor(wD.xy/c+.5)),lo=mid-N/2,i=ivec2(gl_FragCoord.xy),w=lo+((i-lo)%N+N)%N;vec2 p=(vec2(w)+.5)*c,q=abs(p-(vec2(cN))*P.x);if(max(q.x,q.y)>P.x*(P.y*.5-3.))discard;o=vec4(textureLod(H,p/(P.x*P.y),0.).rg,0,0);}`;
// RIPPLES: many short waves of nearly the same length are added up, and only the phase of the sum is used: that gives ridges that fork. Flat backs, a narrow steep side away from the wind
const LSRIP=`#version 300 es
precision highp float;out vec4 o;const float L=${LSQ.rip.toFixed(1)};const vec2 C=vec2(17.,8.);
float r1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float ph(vec2 p){p=fract(p/L)*C;vec2 i=floor(p),s=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y),m=mod(c,C);for(int k=0;k<4;k++){float e=float(k)*7.;vec2 a=c+vec2(r1(vec3(m,e)),r1(vec3(m,e+1.))),d=(p-a)/C*L;/* metres */float t=(r1(vec3(m,e+2.))-.5)*.42,f=7.6*(.90+.20*r1(vec3(m,e+3.))),w=exp(-3.1416*(d.x*d.x/.125+d.y*d.y/.56)),q=6.28318*(dot(d,vec2(cos(t),sin(t)))*f+r1(vec3(m,e+4.)));s+=w*vec2(cos(q),sin(q));}}return atan(s.y,s.x)/6.28318+.5;}
float hh(vec2 p){float t=ph(p);/* rises slowly, falls fast */return smoothstep(0.,.72,t)*(1.-smoothstep(.72,1.,t));}
void main(){vec2 p=gl_FragCoord.xy/1024.*L;float e=.004,h=0.;vec2 g=vec2(0);for(int k=0;k<4;k++){vec2 q=p+(vec2(k&1,k>>1)-.5)*.003;h+=hh(q)*.25;g+=vec2(hh(q+vec2(e,0))-hh(q-vec2(e,0)),hh(q+vec2(0,e))-hh(q-vec2(0,e)))*.25;}o=vec4(clamp(g/(2.*e)*.022*.5+.5,0.,1.),h,1);}`;
// how the surface reads it: ls_() in VSB (vehicles/tracks.js) and in the BERM part of materials/shaders.js. 163.84 there is wide * wc
const LSSAND=[.58,.415,.235];
const LSD={on:0,Q:[],t:-1,live:0,
  // the sum of all this only where it can be seen: full picture, medium and high
  may(R,S){const E=S?.env;return!!(R.hdr&&!R.compat&&!LITE.on&&R.qi>0&&E&&(E.soK===3||E.soK===1)&&E.soD>.03&&this.ok!==0)},
  make(R){if(this.R===R&&this.qi===R.qi)return true;const gl=R.gl;if(this.R===R)this.free();this.R=R;this.qi=R.qi;const c=this.c=LSQ.cell[R.qi]||.05,n=this.n=LSQ.n[R.qi]||512;
    const tex=(w,h,f,ty,fm,rep,mip)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,mip?11:1,f,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const a of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.REPEAT);const b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('no room for the sand');if(!mip){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}return{t,f:b,w,h}};
    gl.activeTexture(gl.TEXTURE0);this.F=[0,1].map(()=>tex(n,n,gl.RGBA16F));this.W=tex(LSQ.wide,LSQ.wide,gl.RG16F);this.old=0;this.cx=this.cz=this.wx=this.wz=null;
    if(!this.p){const p=this.p={};for(const[k,f]of[['press',LSPRESS],['slide',LSSLIDE],['keep',LSKEEP],['rip',LSRIP]])p[k]=R.prog(LSV,f)}
    if(!this.rip){this.rip=tex(1024,1024,gl.RGBA8,0,0,1,1);this.ripN=1}gl.bindTexture(gl.TEXTURE_2D,null);return true},
  free(){const gl=this.R.gl;for(const q of[...(this.F||[]),this.W])if(q){gl.deleteTexture(q.t);gl.deleteFramebuffer(q.f)}this.F=this.W=null},
  // new mission: untouched ground
  clear(){this.old=0;this.cx=this.wx=null;this.Q.length=0;this.live=0;this.wipe=1},
  inside(x,z,m=1){const r=(this.n||0)*(this.c||0)/2-m;return this.on&&this.cx!=null&&Math.abs(x-this.cx)<r&&Math.abs(z-this.cz)<r},
  put(ax,az,bx,bz,hw,d,kind,keep){if(this.Q.length<400)this.Q.push([ax,az,bx,bz,hw,d,kind,keep])},
  pass(p,to,set,n=3){const R=this.R,gl=R.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,to.f);gl.viewport(0,0,to.w,to.h);gl.useProgram(p.p);set(p.u);gl.bindVertexArray(R.eV);gl.drawArrays(gl.TRIANGLES,0,n)},
  // ---- what moves in the field. Between two pictures every wheel has gone a little way: that way is pressed
  who(G,env){const Q=LSD,sand=env.soK===3,k=sand?1:Math.max(.5,env.soD*.75*.8/.075),keep=sand?1:.45;
    for(const V of[G.rovers,G.rides])for(const r of V||[]){const T=r.b&&TREADS[r.b.t];if(!T||r.x===undefined||r.fall)continue;if(!this.inside(r.x,r.z,3)){r.lsw=null;continue}const fly=r.fly&&!(r.D.jet&&r.gnd&&r.sp);if(fly||r.air===true||r.y>G.w.h(r.x,r.z)+.6){r.lsw=null;continue}
      const s=r.b.s||1,S=Math.sin(r.h),C=Math.cos(r.h),tr=T[0],O=r.lsw,N=[],D=r.D;let moved=0;if(tr===2){const[,[z,x,hw]]=T;for(const q of[-x*s,x*s])N.push(r.x+C*q+S*z*s,r.z-S*q+C*z*s,r.x+C*q-S*z*s,r.z-S*q-C*z*s);if(O&&O.length===N.length)for(let i=0;i<N.length;i+=2)moved=Math.max(moved,Math.hypot(N[i]-O[i],N[i+1]-O[i+1]));if(!O||moved>.02){r.lsw=N;for(let i=0;i<N.length;i+=4)this.put(N[i],N[i+1],N[i+2],N[i+3],hw*s*1.05,.075*k,2,keep)}continue}
      for(const[z,x,hw]of T.slice(1))for(const q of[-x*s,x*s])N.push(r.x+C*q+S*z*s,r.z-S*q+C*z*s);if(!O||O.length!==N.length){r.lsw=N;continue}for(let i=0;i<N.length;i+=2)moved=Math.max(moved,Math.hypot(N[i]-O[i],N[i+1]-O[i+1]));if(moved<.03)continue;r.lsw=N;if(moved>4)continue;
      // a wheel that slips or spins digs itself in
      const side=r.vx!==undefined?Math.abs(r.vx*C-r.vz*S):0,a=Math.abs((r.v||0)-(r.lsv||0));r.lsv=r.v||0;const d=(D.hv?.082:.060)*k*(1+Math.min(.7,side*.10)+Math.min(.35,a*.8));let j=0;for(const[,,hw]of T.slice(1))for(let e=0;e<2;e++,j+=2)this.put(O[j],O[j+1],N[j],N[j+1],hw*s*1.12,d,tr===1?1:0,keep)}
    // feet: yours and those of the soldiers
    const foot=(g,x,z,h,y)=>{if(!this.inside(x,z,1)||Math.abs(y-G.w.h(x,z))>.25){g.lsf=null;return}const q=g.lsf||(g.lsf=[x,z,1]),d=Math.hypot(x-q[0],z-q[1]);if(d<.66)return;if(d>3){g.lsf=null;return}const a=Math.atan2(x-q[0],z-q[1]),f=q[2]=-q[2],c=Math.cos(a)*.11*f,s=Math.sin(a)*.11*f,u=Math.sin(a)*.09,v=Math.cos(a)*.09;this.put(x+c-u,z-s-v,x+c+u,z-s+v,.062,(sand?.034:.05)*k,3,keep*.8);q[0]=x;q[1]=z};
    const p=G.p;if(!p.ride&&!p.dead&&!G.uav)foot(p,p.x,p.z,p.h,p.y);for(const g of G.guards||[])if(!g.dead&&!g.src)foot(g,g.x,g.z,g.h,g.y)},
  // ---- once in every picture, before anything is drawn
  run(R,S){const G=window.perimeter?.play;if(!G||S.bg||!this.may(R,S)){this.on=0;return}if(this.t===S.time&&this.on)return;const gl=R.gl;try{this.make(R)}catch(e){console.warn(e);this.ok=0;this.on=0;return}for(const k in this.p)if(!R.ready(this.p[k])){this.on=0;return}
    const dt=clamp(S.time-this.t,0,.2);this.t=S.time;const r=G.p.ride,x=r&&!r.fly?r.x:G.p.x,z=r&&!r.fly?r.z:G.p.z,c=this.c,n=this.n,A=this.F,cull=gl.isEnabled(gl.CULL_FACE),depth=gl.isEnabled(gl.DEPTH_TEST),bl=gl.isEnabled(gl.BLEND);if(!Number.isFinite(x+z))return;
    gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);const end=()=>{gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);if(cull)gl.enable(gl.CULL_FACE);if(depth)gl.enable(gl.DEPTH_TEST);if(bl)gl.enable(gl.BLEND)};
    if(this.ripN){this.ripN=0;this.pass(this.p.rip,this.rip,()=>{});gl.bindTexture(gl.TEXTURE_2D,this.rip.t);gl.generateMipmap(gl.TEXTURE_2D)}
    if(this.wipe){this.wipe=0;gl.bindFramebuffer(gl.FRAMEBUFFER,this.W.f);gl.viewport(0,0,LSQ.wide,LSQ.wide);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
    // the middle moves in steps of 4 m: then the strips that come in are emptied in the wide field
    const st=4,mx=Math.round(x/st)*st,mz=Math.round(z/st)*st,wc=LSQ.wc,half=LSQ.wide*wc/2,far=this.wx!=null&&Math.max(Math.abs(mx-this.wx),Math.abs(mz-this.wz))>half;
    if(this.wx==null||far||mx!==this.wx||mz!==this.wz){gl.bindFramebuffer(gl.FRAMEBUFFER,this.W.f);gl.clearColor(0,0,0,0);if(far)gl.clear(gl.COLOR_BUFFER_BIT);else if(this.wx!=null){gl.enable(gl.SCISSOR_TEST);const N=LSQ.wide,band=(ax,a,b)=>{/* world points a to b */for(let i=a;i<b;){const m=((i%N)+N)%N,l=Math.min(b-i,N-m);ax?gl.scissor(0,m,N,l):gl.scissor(m,0,l,N);gl.clear(gl.COLOR_BUFFER_BIT);i+=l}},I=v=>Math.floor(v/wc+.5);
        for(const[ax,o,q]of[[0,this.wx,mx],[1,this.wz,mz]])if(q>o)band(ax,I(o)+N/2,I(q)+N/2);else if(q<o)band(ax,I(q)-N/2,I(o)-N/2);gl.disable(gl.SCISSOR_TEST)}this.wx=mx;this.wz=mz}
    const gx=Math.round(x/2)*2,gz=Math.round(z/2)*2,move=this.cx!==gx||this.cz!==gz||!this.old,I=v=>Math.round(v/c),oc=[I(this.cx||0),I(this.cz||0)];this.on=1;const ok=this.old&&this.cx!=null;this.cx=gx;this.cz=gz;this.who(G,S.env);
    const cn=[I(gx),I(gz)],sz=c*n;let did=0;while(this.Q.length||move&&!did){const L=this.Q.splice(0,LSQ.segs),a=this.a_||(this.a_=new Float32Array(LSQ.segs*4)),b=this.b_||(this.b_=new Float32Array(LSQ.segs*4));L.forEach((q,i)=>{a.set(q.slice(0,4),i*4);b.set(q.slice(4),i*4)});const from=A[0],to=A[1],first=!did;
        this.pass(this.p.press,to,u=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,from.t);gl.uniform1i(u.H,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.W.t);gl.uniform1i(u.W,1);gl.activeTexture(gl.TEXTURE0);gl.uniform2i(u.cN,...cn);gl.uniform2i(u.cO,...(first?oc:cn));gl.uniform4f(u.P,c,n,first?ok?1:0:1,0);gl.uniform4f(u.wD,this.wx,this.wz,half-.5,LSQ.wide*wc);gl.uniform4fv(u.sA,a);gl.uniform4fv(u.sB,b);gl.uniform1i(u.n,L.length);gl.uniform1f(u.now,S.time)});A.reverse();this.old=1;if(L.length)this.live=S.time+1.6;if(++did>3){this.Q.length=0;break}}
    // it slides as long as something has moved lately
    if(S.time<this.live){const h=G.w,e=3,sx=(h.h(x+e,z)-h.h(x-e,z))/(2*e),sl=(h.h(x,z+e)-h.h(x,z-e))/(2*e),L=Math.hypot(sx,sl),q=L>.5?.5/L:1,t=S.env.soK===3?.64:1.35;for(let i=Math.round(clamp(dt*120,2,5));i--;){const from=A[0],to=A[1];this.pass(this.p.slide,to,u=>{gl.bindTexture(gl.TEXTURE_2D,from.t);gl.uniform1i(u.H,0);gl.uniform2i(u.cN,...cn);gl.uniform4f(u.P,c,n,1,0);gl.uniform3f(u.G,sx*q,sl*q,t)});A.reverse()}did=1}
    if(did&&S.time<this.live+.1){gl.enable(gl.SCISSOR_TEST);const N=LSQ.wide,i0=Math.floor((gx-sz/2)/wc),j0=Math.floor((gz-sz/2)/wc),m=Math.ceil(sz/wc)+1,cut=a=>{const q=((a%N)+N)%N;return q+m<=N?[[q,m]]:[[q,N-q],[0,m-N+q]]};for(const[X,w]of cut(i0))for(const[Y,h]of cut(j0)){gl.scissor(X,Y,w,h);this.pass(this.p.keep,this.W,u=>{gl.bindTexture(gl.TEXTURE_2D,A[0].t);gl.uniform1i(u.H,0);gl.uniform4f(u.P,c,n,1,0);gl.uniform4f(u.wD,this.wx,this.wz,half,0);gl.uniform2i(u.cN,...cn)})}gl.disable(gl.SCISSOR_TEST)}
    end();R.job('living ground')},
  bind(R,p,S){const gl=R.gl,u=p.u,on=this.on&&this.F&&this.R===R;if(u.lsW===undefined)return;/* heaps and banks do not use these two, but the card wants to know where they are */if(u.qH!==undefined)gl.uniform1i(u.qH,16);if(u.pM!==undefined)gl.uniform1i(u.pM,17);const T=(i,k,t)=>{if(u[k]===undefined)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u[k],i)};T(26,'lsH',on?this.F[0].t:R.nA);T(27,'lsC',on?this.W.t:R.nA);T(28,'lsR',this.rip&&!this.ripN?this.rip.t:R.nA);gl.activeTexture(gl.TEXTURE0);
    gl.uniform4f(u.lsW,this.cx||0,this.cz||0,on?this.n*this.c/2-3*this.c:0,on?this.c:0);gl.uniform4f(u.lsD,this.wx||0,this.wz||0,on?LSQ.wide*LSQ.wc/2-1:0,on?1/(this.n*this.c):0);const w=S.env.wnd||[1,0,.3];gl.uniform4f(u.lsT,w[0],w[1],this.rip&&!this.ripN&&S.env.soK===3?1:0,S.time||0)}};
{const P=Renderer.prototype,{render,uni}=P,W=World.prototype,{load,flush}=W;
  P.render=function(S,...a){try{LSD.run(this,S)}catch(e){console.warn('living sand',e);LSD.ok=0;LSD.on=0}return render.call(this,S,...a)};
  P.uni=function(p,S,...a){const r=uni.call(this,p,S,...a);if(p===this.pBM)LSD.bind(this,p,S);return r};
  W.load=function(...a){LSD.clear();return load.apply(this,a)};
  // a blast makes a crater with a rim
  for(const K of[Play,Play2]){if(!Object.hasOwn(K.prototype,'explode'))continue;const X=K.prototype.explode;K.prototype.explode=function(x,y,z,...a){if(LSD.inside(x,z,2)&&Math.abs(y-this.w.h(x,z))<2){const C=this.kgNow?Math.cbrt(this.kgNow(a[0]||this.boomKind||'rocket',a[1])):1.26,r=clamp(1.15*C,.3,5);LSD.put(x,z,x+.01,z,r,clamp(.30*C,.06,.9),4,.8)}return X.call(this,x,y,z,...a)}}
  // where the simulation works, the painted strips of a track are not needed
  const T=Play.prototype.trackTo;Play.prototype.trackTo=function(r,k,X,Z,...a){const R=this.R,E=this.w.env,n=R.rutQ.length,m=R.rutN;const q=T.call(this,r,k,X,Z,...a);if(R.rutN>m&&R.rutQ.length>n&&LSD.inside(X,Z,1.5)&&(E.soK===3||E.soK===1)){const s=R.rutQ[R.rutQ.length-1][1],f=Math.floor(s[11]/8);if(f<3)s[16]=s[17]=0}return q}}
