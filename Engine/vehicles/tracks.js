"use strict";
// TRACKS: the marks wheels and tank tracks leave on the ground. One long ring of short strips, drawn in a single
// call; they fade away after MARKS seconds (data/settings.js). Driving the same way again does not draw them twice

// for each vehicle: axles as [z, half the distance between the wheels, half the width of a tyre], and the tread:
// 0 road tyre, 1 heavy off-road lugs, 2 tank track. The first axle always marks, a second one only in bends
const TREADS={jeep:[1,[-1.15,.7,.13],[1.2,.7,.13]],car:[0,[-1.32,.76,.12],[1.36,.76,.12]],pickup:[1,[-1.55,.82,.13],[1.55,.82,.13]],van:[0,[-1.5,.88,.13],[1.6,.88,.13]],bus:[0,[-2.8,1.07,.16],[2.75,1.07,.16]],truck:[1,[-3.27,1.05,.24],[2.4,1.05,.24]],tanker:[1,[-3.27,1.05,.24],[2.4,1.05,.24]],forklift:[0,[-.8,.44,.1],[.55,.46,.11]],apc:[2,[-2.1,1.27,.27]],tos:[2,[-2.06,1.27,.28]],arty:[1,[-3.72,1.08,.25],[2.2,1.08,.25]],howitzer:[0,[.7,1.3,.11]],howup:[0,[.7,1.3,.11]],nuke:[1,[-3.65,1.13,.25],[4.15,1.13,.25]],nukeup:[1,[-3.65,1.13,.25],[4.15,1.13,.25]],icbm:[1,[-7.05,1.42,.3],[5.4,1.42,.3]],icbmup:[1,[-7.05,1.42,.3],[5.4,1.42,.3]]};
const VST=`#version 300 es
layout(location=0)in vec4 A;layout(location=1)in vec4 B;layout(location=2)in vec4 C;layout(location=3)in vec4 D;layout(location=4)in vec4 E;uniform mat4 VP;uniform float head,cap,now;out vec3 wp;out vec2 u;out float st;flat out float kd;flat out vec2 hd;${ONG}
void main(){int i=gl_VertexID%6;bool r=i==1||i==2||i==4,f=i==2||i==4||i==5;vec3 p=f?(r?D.xyz:C.xyz):(r?B.xyz:A.xyz);wp=p;u=vec2(r?1.35:-1.35,A.w+(f?B.w:0.));st=(f?E.y:E.x)*(1.-smoothstep(.85,.99,(head-E.z)/cap))*(1.-smoothstep(${(MARKS*.75).toFixed(1)},${MARKS.toFixed(1)},now-E.w));if(st<=0.){gl_Position=vec4(2,2,2,1);return;}kd=C.w;vec2 d=C.xz+D.xz-A.xz-B.xz;hd=d/max(length(d),1e-4);gl_Position=onGround(p);}`;
const FST=`#version 300 es
precision highp float;precision highp sampler2DArray;in vec3 wp;in vec2 u;in float st;flat in float kd;flat in vec2 hd;uniform sampler2DArray tA;uniform vec3 eye,sunD,air;out vec4 o;/* air: how thick the haze is, 1 when the sun shines, how wet the ground is */
void main(){float d=length(wp-eye),f=st*(1.-smoothstep(45.,130.,d))*exp(-d*air.x*1.6);if(f<.01)discard;/* they sink into the haze like the ground they lie on */int k=int(kd+.5),sf=k/8,tr=k%8;float ax=abs(u.x),n=textureLod(tA,vec3(wp.xz*1.3,15.),1.).a-.5,m=textureLod(tA,vec3(wp.xz*.31,16.),1.).a-.5,fw=fwidth(u.y);
  // how deep each surface takes the mark, and its colour there
  vec3 t=sf==0?vec3(.73,.68,.58):sf==1?vec3(.80,.765,.715):sf==2?vec3(.62,.69,.80):sf==3?vec3(.80,.785,.77):sf==4?vec3(.74,.74,.75):sf==6?vec3(.80,.74,.70):vec3(.38,.38,.39);float deep=sf<3||sf==6?1.:sf==3?.45:0.;
  // tread: lugs in a herringbone, plain blocks with grooves, or the plates of a tank track
  float q=tr==1?u.y/.21+(u.x>0.?.5:0.)-ax*.55:tr==2?u.y/.165:u.y/.085+step(.33,ax)*.5,w=fract(q),aa=fw/(tr==1?.21:tr==2?.165:.085),b=tr==1?smoothstep(.0,.10,w)*(1.-smoothstep(.46,.56,w))*smoothstep(.03,.10,ax):tr==2?smoothstep(.0,.12,w)*(1.-smoothstep(.68,.80,w)):smoothstep(.0,.12,w)*(1.-smoothstep(.6,.72,w))*smoothstep(.02,.07,abs(ax-.33));b=mix(b,.45,smoothstep(.25,.7,aa));
  float e=ax+n*(deep>.5?.22:.10),floor_=1.-smoothstep(deep>.5?.52:.78,1.04,e);float uneven=.86+.40*m+.22*n;vec3 c=mix(vec3(1),mix(vec3(1),t*(1.13-.32*b+.14*n),clamp(uneven,.45,1.)),floor_);
  // the pressed edge: one side catches the sun, the other lies in shade, with a little ridge outside
  vec2 s=vec2(hd.y,-hd.x);float l=dot(s,sunD.xz)*sign(u.x),wall=smoothstep(.70,.90,e)*(1.-smoothstep(.98,1.08,e)),rim=smoothstep(.96,1.08,e)*(1.-smoothstep(1.12,1.34,ax));c*=1.+deep*air.y*(.24*l*wall-.13*l*rim);
  // on hard ground only patches of dust and rubber stay
  if(sf==4)f*=smoothstep(-.30,.22,m+n*.6);if(sf==0)f*=.30+.70*smoothstep(-.20,.16,m+n*.7);else if(sf<4)f*=.62+.38*smoothstep(-.2,.15,m+n*.5);f=min(1.,f*(1.+.05*air.z));/* grass stands between the marks, so they are broken up */o=vec4(mix(vec3(1),c,clamp(f,0.,1.)),1);}`;
// SNOW, MUD AND SAND THROWN UP BESIDE THE TRACKS: from the same strips two low banks are built left and right of every wheel or track, as
// high as the snow is deep, so a track in snow is a real groove. bH: newest strip, how many there are, height of the banks in metres, time. bC: colour of the sand, 1 snow 2 mud 3 sand.
// In mud the wheels also tear the grass away: the bottom of the groove is drawn as wet earth
const VSB=`#version 300 es
layout(location=0)in vec4 A;layout(location=1)in vec4 B;layout(location=2)in vec4 C;layout(location=3)in vec4 D;layout(location=4)in vec4 E;uniform mat4 VP;uniform vec4 bH,bC;${ONG}out vec3 wp,wn;out vec2 uv;out vec4 co;
const vec2 PR[5]=vec2[5](vec2(.90,0.),vec2(1.08,.92),vec2(1.36,1.),vec2(1.95,.42),vec2(2.7,-.10));
uniform highp sampler2D qH,pM;uniform vec4 qP,qI,dA[20],dB[20];uniform int dN;
uniform highp sampler2D lsH,lsC;uniform highp vec4 lsW,lsD;/* the living sand (map/living-sand.js) */highp vec4 ls_(highp vec2 p){highp vec2 d=abs(p-lsW.xy);if(max(d.x,d.y)<lsW.z)return textureLod(lsH,p*lsD.w,0.);d=abs(p-lsD.xy);if(max(d.x,d.y)<lsD.z)return vec4(textureLod(lsC,p/163.84,0.).rg,0,0);return vec4(0);}
float lsh_=0.;
// bH.y below 0: heaps (map/drifts.js). A: middle and height, B: half length, half width, direction, C: slope, chance
float hill(vec2 q,float s){float r=dot(q,q);if(r>=1.)return 0.;float k=1.-r;return k*k*(.86+.14*sin(q.x*4.+s*17.)*cos(q.y*3.+s*9.)+.10*sin(q.x*9.+q.y*7.+s*31.));}
void heap(){int v=gl_VertexID,i=v%6,e=v/6;vec2 g=vec2(e%6,e/6)+vec2(i==1||i==2||i==4,i==2||i==4||i==5);g=g/3.-1.;g*=sqrt(1.-g.yx*g.yx*.5);float d=distance(A.xz,bH.zw),H=A.w*(1.-smoothstep(bH.x*.66,bH.x*.98,d));if(H<.012){gl_Position=vec4(2,2,2,1);return;}
 vec2 l=g*B.xy,w=vec2(l.x*B.z-l.y*B.w,l.x*B.w+l.y*B.z);float r=dot(g,g),h=hill(g,C.z),a=.06;wp=A.xyz+vec3(w.x,qP.x+H*h+dot(C.xy,w)-.05*smoothstep(.80,1.,r)-.004,w.y);
 vec2 s=vec2(hill(g+vec2(a,0),C.z)-hill(g-vec2(a,0),C.z),hill(g+vec2(0,a),C.z)-hill(g-vec2(0,a),C.z))/(2.*a)*H/B.xy;s=vec2(s.x*B.z-s.y*B.w,s.x*B.w+s.y*B.z)+C.xy;wn=vec3(-s.x,1,-s.y);uv=vec2(1.+r*1.25,0);co=vec4(.8,1,1,0);gl_Position=VP*vec4(wp,1);}
// bH.y -2: the snow cover (map/snow-cover.js). bH: middle, size of a square; qP: metres between two points of the table, depth, are there marks, is it the
// outermost net; qI: the square that the finer net inside already covers. dA: middle, half length, half width, dB: direction, how high the snow may be there
float qr(vec2 i){return fract(sin(dot(i,vec2(12.71,31.17)))*4375.85);}
float qn(vec2 p){vec2 i=floor(p),f=p-i;i=mod(i,289.);f=f*f*(3.-2.*f);return mix(mix(qr(i),qr(i+vec2(1,0)),f.x),mix(qr(i+vec2(0,1)),qr(i+1.),f.x),f.y);}
// height of the ground, height of the snow on it, and 1 where the table is not ready
vec3 snow_(vec2 p){vec4 ls=ls_(p);vec2 q=p/qP.x,f=fract(q);ivec2 i=ivec2(floor(q));vec2 v=vec2(0);float bad=0.;for(int k=0;k<4;k++){ivec2 j=i+ivec2(k&1,k>>1),b=j>>4;vec4 t=texelFetch(qH,j&511,0);if(abs(t.b-float((b.x+2048)*4096+b.y+2048))>.5)bad=1.;v+=t.rg*((k&1)==1?f.x:1.-f.x)*((k>>1)==1?f.y:1.-f.y);}
 // blown by the wind (qI.w: where to): long low waves that lie across it, finer ones on them, and hollows between
 float cw=cos(qI.w),sw=sin(qI.w);vec2 u=vec2(p.x*cw+p.y*sw,p.y*cw-p.x*sw);float a=qn(u*vec2(.095,.040)+3.),b=qn(u*vec2(.31,.12)+11.),T=qP.y*v.y*(.62+.95*a*a+.26*(b-.4))+min(qP.y,.16)*.30*v.y*(qn(u*vec2(.95,.42))-.5);
 if(qP.z>.5){vec2 u=(p+${HALF}.)/${SZ}.;if(min(u.x,u.y)>0.&&max(u.x,u.y)<1.)T*=1.-smoothstep(.18,.80,textureLod(pM,u,0.).r)*(1.-smoothstep(.0,.25,ls.g));}
 {float t0=T;T=max(T+ls.r*smoothstep(.0,.25,v.y),min(T,.018));lsh_=T-t0;}// what the simulation has moved (map/living-sand.js)
 for(int k=0;k<20;k++){if(k>=dN)break;vec2 e=p-dA[k].xy;vec2 l=abs(vec2(e.x*dB[k].y+e.y*dB[k].x,e.x*dB[k].x-e.y*dB[k].y));float d=length(max(l-dA[k].zw,0.));if(d<.5)T=mix(min(T,dB[k].z),T,smoothstep(.02,.45,d));}
 return vec3(v.x,max(T,0.),bad);}
void cover(){int v=gl_VertexID;vec2 p=vec2(bH.x,bH.z)+(vec2(v%129,v/129)-64.)*bH.w;vec3 a=snow_(p);float sa_=lsh_,e=bH.w,bad=a.z;vec2 q=abs(p-qI.xy);if(max(q.x,q.y)<qI.z)bad=1.;float g=max(abs(p.x-bH.x),abs(p.y-bH.z))/(64.*bH.w);if(qP.w>.5)a.y*=1.-(bC.w>2.5?smoothstep(.60,1.15,g):smoothstep(.42,.97,g));float lim=qP.w<.5&&e>.75?.90:.985;if(g>lim)bad=max(bad,qP.w>.5?0.:1.);
 // the edge of a finer net takes the heights of the coarser one around it, so there is no step between them
 if(qP.w<.5&&g>lim-.18&&bad<.5){vec2 o=mod(floor(p/e+.5),2.)*e;if(o.x+o.y>.01){if(o.x*o.y>0.)o.y=-o.y;vec3 l=snow_(p-o),r=snow_(p+o);a.xy=mix(a.xy,.5*(l.xy+r.xy),smoothstep(lim-.18,lim-.04,g));}}
 float E=max(e,.5);vec3 x=snow_(p+vec2(E,0));x.y-=lsh_-sa_;vec3 z=snow_(p+vec2(0,E));z.y-=lsh_-sa_;float y=a.x+a.y;wp=vec3(p.x,y,p.y);wn=vec3(y-x.x-x.y,E,y-z.x-z.y);if(x.z+z.z>0.)wn=vec3(0,1,0);uv=vec2(1,0);co=vec4(.9,a.y,2,bad);gl_Position=VP*vec4(wp,1);if(bad<.5&&a.y<.02)gl_Position.z+=.00002*gl_Position.w;}
void main(){if(bH.y<-1.5){cover();return;}if(bH.y<0.){heap();return;}int v=gl_VertexID,i=v%6,q=(v%24)/6;float sd=v<24?-1.:1.;bool r=i==1||i==2||i==4,f=i==2||i==4||i==5;vec3 L=f?C.xyz:A.xyz,R=f?D.xyz:B.xyz,c=(L+R)*.5,h=(R-L)*.5;
 float st=(f?E.y:E.x)*(1.-smoothstep(.85,.99,(bH.x-E.z)/bH.y))*(1.-smoothstep(${(MARKS*.6).toFixed(1)},${MARKS.toFixed(1)},bH.w-E.w)),d=distance(c,eye);st*=1.-smoothstep(70.,130.,d);
 int k=int(C.w+.5)/8;if(st<=.01||(bC.w<1.5?k!=2:bC.w<2.5?k!=6:k>1)){gl_Position=vec4(2,2,2,1);return;}vec2 P=PR[q+(r?1:0)];float n=sin(c.x*2.7+c.z*3.3+sd*1.7)*.22+sin(c.x*7.1-c.z*6.3+sd*4.)*.16+.86,H=bH.z*st*n;
 if(v>47){if(bC.w<1.5||bC.w>2.5){gl_Position=vec4(2,2,2,1);return;}wp=c+h*(r?.72:-.72);wp.y-=.012;wn=vec3(0,1,0);uv=vec2(0,A.w);co=vec4(0,st,0,0);gl_Position=onGround(wp);return;}
 wp=c+h*sd*P.x/1.35*(P.x>1.2?.88+.16*n:1.);wp.y+=P.y*H-.022;wn=vec3(0,1,0);uv=vec2(P.x,A.w);co=vec4(P.y,st,0,0);gl_Position=VP*vec4(wp,1);}`;
Object.assign(Renderer.prototype,{
  // has something just driven over this spot?
  pressed(x,z){const n=this.wN,M=this.wM;if(!M||n<2)return false;const c=SZ/n,i=Math.floor((x+HALF)/c),j=Math.floor((z+HALF)/c);return i>=0&&j>=0&&i<n&&j<n&&M[j*n+i]>120},
  berms(S){const gl=this.gl,E=S.env,D=E.soD||0,k=E.soK;if(!k||!(D>.03)||!this.rutN||!this.rutV||S.bg||S.mir||!this.ready(this.pRut))return;if(!this.bankProg())return;
    this.uni(this.pBM,S,this.VP);gl.uniform4f(this.pBM.u.bH,this.rutN,this.rutMax,k===1?Math.min(D*.46,.30):k===2?Math.min(D*.5,.15):Math.min(D*.55,.09),S.time||0);gl.uniform4f(this.pBM.u.bC,...LSSAND,k);gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.rutV);gl.drawArraysInstanced(gl.TRIANGLES,0,k===2?54:48,Math.min(this.rutN,this.rutMax));this.job('snow beside tracks')}
});
Object.assign(Renderer.prototype,{
  // a map of the ground, half a metre a dot, that says where wheels pressed the grass down
  flat(n){const gl=this.gl;if(this.wN===1&&n===1)return;if(!this.wT){this.wT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.wT);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b)}this.wN=n;this.wM=n>1?new Uint8Array(n*n):null;gl.bindTexture(gl.TEXTURE_2D,this.wT);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,n,n,0,gl.RED,gl.UNSIGNED_BYTE,this.wM||new Uint8Array(1));gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)},
  press(ax,az,bx,bz,r,now=0){const n=this.wN,M=this.wM,c=SZ/n;if(!M)return;const q=v=>(v+HALF)/c-.5,x0=clamp(Math.floor(q(Math.min(ax,bx)-r)),0,n-1),x1=clamp(Math.ceil(q(Math.max(ax,bx)+r)),0,n-1),z0=clamp(Math.floor(q(Math.min(az,bz)-r)),0,n-1),z1=clamp(Math.ceil(q(Math.max(az,bz)+r)),0,n-1),dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,w=x1-x0+1,B=new Uint8Array(w*(z1-z0+1));let ch=false;
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=(i+.5)*c-HALF,z=(j+.5)*c-HALF,t=clamp(((x-ax)*dx+(z-az)*dz)/l,0,1),d=Math.hypot(ax+dx*t-x,az+dz*t-z),v=Math.round(255*clamp((r+.12-d)/.3,0,1)),k=j*n+i;if(v>0)this.wA[k]=now%251;if(v>M[k]){M[k]=v;ch=true}B[(j-z0)*w+i-x0]=M[k]}if(ch)this.wQ.push([x0,z0,w,z1-z0+1,B]);this.wE.push([now+MARKS*.8,x0,z0,w,z1-z0+1])},
  // grass that was pressed down stands up again
  rise(now){const E=this.wE,M=this.wM,n=this.wN;if(!M)return;for(let q=0;q<4&&E&&E.length&&E[0][0]<now;q++){const[,x,z,w,h]=E.shift(),B=new Uint8Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(z+j)*n+x+i;if(M[k]&&((now-this.wA[k])%251+251)%251>MARKS*.75)M[k]=0;B[j*w+i]=M[k]}this.wQ.push([x,z,w,h,B])}},
  trails(cap){const gl=this.gl;this.flat(this.compat?512:SZ*2);this.wQ=[];this.wE=[];this.wA=new Uint8Array(this.wN*this.wN);this.rutN=0;this.rutM=new Map();this.rutQ=[];if(this.pRut&&this.rutMax===cap)return;if(!this.pRut){this.pRut=this.prog(VST,FST);this.rutV=gl.createVertexArray();this.rutB=gl.createBuffer()}this.rutMax=cap;gl.bindVertexArray(this.rutV);gl.bindBuffer(gl.ARRAY_BUFFER,this.rutB);gl.bufferData(gl.ARRAY_BUFFER,cap*80,gl.DYNAMIC_DRAW);for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);this.rutQ=[]},
  drawTrails(S){const gl=this.gl,p=this.pRut;if(this.wQ.length){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.wT);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);for(const[x,z,w,h,B]of this.wQ)gl.texSubImage2D(gl.TEXTURE_2D,0,x,z,w,h,gl.RED,gl.UNSIGNED_BYTE,B);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);this.wQ.length=0}if(!this.ready(p))return;const u=p.u;if(this.rutQ.length){gl.bindBuffer(gl.ARRAY_BUFFER,this.rutB);for(const[i,a]of this.rutQ)gl.bufferSubData(gl.ARRAY_BUFFER,i*80,a);this.rutQ.length=0}gl.useProgram(p.p);gl.blendFunc(gl.DST_COLOR,gl.ZERO);gl.uniformMatrix4fv(u.VP,false,this.VP);gl.uniform3fv(u.eye,S.eye);gl.uniform3fv(u.sunD,S.env.sunD);gl.uniform3f(u.air,S.fogD===0?0:(S.fogD??S.env.fogD)*thinAir(S),S.env.sunK>0?1:.15,S.env.wet||0);gl.uniform1f(u.now,S.time);gl.uniform1f(u.head,this.rutN);gl.uniform1f(u.cap,this.rutMax);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.tA);gl.uniform1i(u.tA,0);gl.bindVertexArray(this.rutV);gl.drawArraysInstanced(gl.TRIANGLES,0,6,Math.min(this.rutN,this.rutMax));gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
});
Object.assign(Play.prototype,{
  tracks(){const R=this.R;if(!R.rutMax)return;R.rise(this.time);for(const L of[this.rovers,this.rides])for(const r of L)if((!r.fly||r.D.jet&&r.gnd&&r.sp)&&!r.fall&&TREADS[r.b.t])this.track(r)},
  track(r){const w=this.w,[tr,...ax]=TREADS[r.b.t],K=r.tk||(r.tk=[]),s=r.b.s||1,S=Math.sin(r.h),C=Math.cos(r.h);if(r.air===true){for(const k of K)if(k)k.on=0;return}
    const D=r.D,slip=r.vx!==undefined&&r.on!==undefined?Math.abs(r.vx*C-r.vz*S):0,brake=r.on&&this.in.up&&Math.abs(r.v)>3,skid=slip>2.4||brake;r.tb=Math.abs(r.st)>(r.tb?.05:.1);
    for(let a=0;a<ax.length;a++){const[z,x,hw]=ax[a];for(let i=0;i<2;i++){const j=a*2+i,k=K[j]||(K[j]={on:0,y:0});if(a&&!r.tb&&!skid){k.on=0;continue}const q=(i?1:-1)*x*s,X=r.x+C*q+S*z*s,Z=r.z-S*q+C*z*s;
        if(!k.on){k.on=1;k.x=X;k.z=Z;k.f=null;k.s=0;continue}const dx=X-k.x,dz=Z-k.z,d=Math.hypot(dx,dz);if(d>4){k.on=0;continue}if(d<(k.f&&Math.abs(dx*k.f[0]+dz*k.f[1])<d*.995?.4:.95))continue;this.trackTo(r,k,X,Z,dx/d,dz/d,d,hw*1.35*s,tr,skid)}}},
  // one more strip, from the last spot to this one
  trackTo(r,k,X,Z,fx,fz,d,W,tr,skid){const R=this.R,w=this.w;if(k.f&&fx*k.f[0]+fz*k.f[1]<.5){k.on=0;return}
    const g=r.b._gone;r.b._gone=true;const h=w.h(X,Z),fl=w.floor(X,Z,r.y+.6,.02);r.b._gone=g;const slab=fl>h+.05,at=(x,z,q)=>{const p=[x+q*fz*W,0,z-q*fx*W];p[1]=slab?fl+.012:w.h(p[0],p[2])+.022;return p};if(k.f&&k.slab!==slab){k.on=0;return}k.slab=slab;
    if(!k.f){k.f=[fx,fz];k.L=at(k.x,k.z,-1);k.Q=at(k.x,k.z,1)}const L=at(X,Z,-1),Q=at(X,Z,1);
    // the same rut again, driven the same way or back: leave it as it is
    const mx=(k.x+X)/2,mz=(k.z+Z)/2,key=Math.round(mx/.45)*4001+Math.round(mz/.45),old=R.rutM.get(key),end=()=>{k.x=X;k.z=Z;k.f=[fx,fz];k.L=L;k.Q=Q;k.y+=d};
    if(!skid&&old&&this.time-old[3]<MARKS*.3&&R.rutN-old[0]<R.rutMax*.6&&R.rutN-old[0]>10&&Math.abs(old[1]*fx+old[2]*fz)>.93){end();k.s=0;return}
    const u=slab?'hard':w.under(X,Z,h),hard=u==='hard',sf=hard?skid?5:4:u!=='gravel'&&w.env.soK===2?6:{grass:0,dirt:1,snow:2,gravel:3}[u],s1=hard&&!skid?(tr===2?.62:.42):skid&&hard?.8:.92,n=R.rutN%R.rutMax;
    if(!hard)R.press(k.x,k.z,X,Z,W,this.time);R.rutQ.push([n,new Float32Array([...k.L,k.y,...k.Q,d,...L,sf*8+tr,...Q,0,k.s,s1,R.rutN,this.time])]);R.rutN++;R.rutM.set(key,[R.rutN-1,fx,fz,this.time]);if(R.rutM.size>R.rutMax*2)for(const[a,b]of R.rutM)if(R.rutN-b[0]>R.rutMax)R.rutM.delete(a);end();k.s=s1}
});
