"use strict";
// FAR TREES: from about 60 metres on a tree is a picture of itself. The pictures are taken from the real 3D trees when the
// game starts, each from 32 directions: 16 around it from the side, 8 from above, 8 from high above. With every picture goes a
// second one that says how far away each leaf is. So the shader finds for every point of the screen the leaf that really lies
// there: the tree looks solid and stays the same tree when you walk around it. They stand in pieces of 200 metres, made in
// the background, first the ones you look at; a tree that is close enough to be drawn in 3D leaves its picture out

// the pictures: kind of tree, shape, without leaves, from what part of the usual distance on the picture is used, layer
const FTK=[['pine',0,0,1,0],['pine',1,0,1,1],['pine',2,0,1,2],['youngpine',0,0,.5,3],['oak',0,0,1,4],['oak',1,0,1,5],['birch',0,0,1,6],['deadtree',0,1,1.2,7],['oak',0,1,1.5,4],['oak',1,1,1.5,5],['birch',0,1,1.5,6],['spruce',0,0,1,8],['fir',0,0,1,9],['boulder',0,0,1,10],['bush',0,0,.5,11],['pine',3,0,1,12],['pine',4,0,1,13],['snag',0,0,1.2,14],['snag',1,0,1.2,15]];
const FTL=16,FTE=[.05,.55,1.25],FTM=.94,FTC=20,FTS=200; // layers; the heights they are taken from; how much of its field a tree fills; places for kinds; side of a piece in metres
const ftOf=(t,f,bare)=>FTK.findIndex(q=>q[0]===t&&q[1]===f&&(!!q[2]===!!bare||t==='deadtree'));
const FTR=(()=>{const L=[];for(let j=-33;j<=33;j++)for(let i=-33;i<=33;i++)L.push([i,j,Math.hypot(i,j)*FTS]);return L.sort((a,b)=>a[2]-b[2])})();
const ftRow=(q,z)=>{const L=FTK.map(q);while(L.length<FTC)L.push(z);return L.join()};
// a picture has 8 x 4 fields: two rows for the 16 directions from the side, one row for each of the two others
const FTG=`const float FE[3]=float[3](${FTE.map(v=>v.toFixed(3))}),FN[3]=float[3](16.,8.,8.),FB[3]=float[3](0.,16.,24.),FL_[${FTC}]=float[${FTC}](${ftRow(q=>q[4].toFixed(1),'0.')});
vec2 ftAt(int f,float t,vec2 q){float c=FB[f]+mod(t,FN[f]);return(vec2(mod(c,8.),floor(c/8.))+.5+q*${(FTM/2).toFixed(3)})/vec2(8,4);}
void ftWay(int f,float t,float r,out vec3 X,out vec3 Y,out vec3 Z){float a=t/FN[f]*6.2831853+r,c=cos(FE[f]);Z=vec3(sin(a)*c,sin(FE[f]),cos(a)*c);X=vec3(cos(a),0,-sin(a));Y=cross(Z,X);}`;

const VSA=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;layout(location=3)in vec4 c;uniform mat4 M;uniform vec3 X,Y,Z;uniform vec2 dz;out vec3 vn_,op;out vec2 uv;out vec4 co;out float dp;
void main(){op=p;uv=t;co=c;vn_=vec3(dot(n,X),dot(n,Y),dot(n,Z));dp=.5+.5*dot(p-vec3(0,dz.x,0),Z)/dz.y;gl_Position=M*vec4(p,1);}`;
const FSA=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;in vec3 vn_,op;in vec2 uv;in vec4 co;in float dp;uniform sampler2DArray tA;uniform int fol;layout(location=0)out vec4 a;layout(location=1)out vec4 b;
void main(){int id=int(co.a*255.+.5)-1;vec3 A;vec3 n=normalize(vn_);if(fol==1){bool pk=id>39;vec4 q=texture(tA,pk?vec3(id==41?clamp(uv,.002,.998):uv,id-40):vec3(uv,id));if(q.a<(pk?.26:.45))discard;if(pk)q.rgb*=q.rgb;A=q.rgb*2.*pow(co.rgb,vec3(2.2))*.90;}
 else A=pow(co.rgb,vec3(2.2))*2.*texture(tA,vec3(vec2(op.x+op.z,op.y)*.7,max(id,0))).rgb;
 n=normalize(n+vec3(0,0,max(0.,.3-n.z)));a=vec4(sqrt(clamp(A,0.,1.)),1);b=vec4(n.xy*.5+.5,clamp(dp,0.,1.),fol==1?.5+.5*clamp(length(vn_),.4,1.):0.);}`;
const VSI=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec4 a0;layout(location=1)in vec2 a1;layout(location=2)in vec4 a2;uniform mat4 VP;uniform vec3 eye,wnd;uniform float time;uniform vec4 ce;uniform float th;uniform vec3 KD[${FTC}];uniform sampler2D nA;
${GUST}
${SWAY}
${FTG}
out vec3 wp;flat out vec3 bR,bU,bV,hd;flat out vec4 im;out vec2 uv;out vec4 co,ti;const float TK[${FTC}]=float[${FTC}](${ftRow(q=>/pine|spruce|fir/.test(q[0])?'.42':'.85','.85')});
void main(){int k=int(a1.x);float h=a1.y,s=a0.w,r=fract(a1.x)*6.2831853;vec2 D=KD[k].xy*s*th;vec3 b=a0.xyz-vec3(0,D.y*.013,0);float d=distance(eye,b+vec3(0,2,0));
 if(d<=ce.z*KD[k].z*(.85+.15*h)||d>ce.w*(.78+.22*h)||D.x<=0.){gl_Position=vec4(2,2,2,1);return;}
 vec3 C=b+vec3(0,D.y*.5,0),V=normalize(eye-C);float e=asin(clamp(V.y,0.,1.)),g=e+(fract(h*7.3)-.5)*.2;int f=g<.30?0:g<.90?1:2;
 vec3 R=normalize(cross(vec3(0,1,0),V)+vec3(1e-4,0,0)),U=cross(V,R);
 vec2 c=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:-1.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:-1.);
 float hy=D.y*.5*cos(e)+D.x*sin(e);wp=C+R*c.x*D.x+U*c.y*hy;{float gg;wp+=sway(max(c.y+1.,0.)*.5*D.y,b.xz,gg);}
 uv=c;bR=R;bU=U;bV=V;hd=vec3(D,hy);im=vec4(float(f),(atan(V.x,V.z)-r)/6.2831853*FN[f],r,FL_[k]);co=vec4(h,(wp.y-b.y)/D.y,s,TK[k]);ti=a2;gl_Position=VP*vec4(wp,1);}`;

// the same picture, seen from the sun and pushed a little behind the tree, so that the tree does not shade itself
const VSU=`#version 300 es
precision highp float;precision highp int;layout(location=0)in vec4 a0;layout(location=1)in vec2 a1;uniform mat4 L;uniform vec3 sunD,KD[${FTC}];uniform float th;out vec3 uv;
${FTG}
void main(){int k=int(a1.x);float r=fract(a1.x)*6.2831853;vec2 D=KD[k].xy*a0.w*th;if(D.x<=0.){gl_Position=vec4(2,2,2,1);return;}float e=asin(clamp(sunD.y,.05,1.));int f=e<.30?0:e<.90?1:2;float t=floor((atan(sunD.x,sunD.z)-r)/6.2831853*FN[f]+.5);vec3 X,Y,Z;ftWay(f,t,r,X,Y,Z);vec2 c=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:-1.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:-1.);
 vec3 P=a0.xyz+vec3(0,D.y*.5,0)+X*c.x*D.x+Y*c.y*(D.y*.5*cos(FE[f])+D.x*sin(FE[f]))-Z*D.x*.5;uv=vec3(ftAt(f,t,c),FL_[k]);gl_Position=L*vec4(P,1);}`,FSU=`#version 300 es
precision highp float;precision highp sampler2DArray;in vec3 uv;uniform sampler2DArray iA;void main(){vec2 q=fract(floor(gl_FragCoord.xy)*vec2(.1031,.1130));q+=dot(q,q.yx+33.33);if(texture(iA,uv).a<.4||fract((q.x+q.y)*q.x*7.13)<.25)discard;}`;

class FarTrees{
  constructor(R){this.R=R;this.big=new Map();this.bigG=-1;this.ok=false;this.tex=null;this.cells=new Map();this.inner=[];this.gen=0;this.done=new Uint8Array(FTC);this.more=new Set();this.kd=new Float32Array(FTC*3)}
  // is there a picture of this kind of tree?
  has(t,bare){const k=FTX[t];return k!==undefined&&this.done[bare&&k>3&&k<7?k+4:k]>0}
  // the shadows of all trees around f, for the map that lies over the whole view. hi: how high the viewer is
  sun(){const R=this.R;if(!this.pU){this.pU=R.prog(VSU,FSU);return false}return R.ready(this.pU)}
  cast(s,M,E,f,r,hi){const R=this.R,gl=R.gl,u=this.pU.u;gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.viewport(s.x||0,s.y||0,s.sz,s.sz);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.useProgram(this.pU.p);gl.uniformMatrix4fv(u.L,false,R.lastL);gl.uniform3fv(u.sunD,E.sunD);gl.uniform3fv(u.KD,this.kd);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.tx);gl.uniform1i(u.iA,0);for(const q of[...this.inner,...this.cells.values()]){if(!q||!q.vao)continue;const h=Math.hypot(q.x-f[0],q.z-f[2])-q.r;if(h>r*1.42)continue;const k=clamp(Math.pow(1700/Math.max(Math.hypot(Math.max(0,h),hi),1),1.25),.2,1);gl.uniform1f(u.th,Math.pow(k,-.42));gl.bindVertexArray(q.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,6,Math.ceil(q.n*k))}gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  // ---- taking the pictures, one kind of tree in every frame. bare: leaf trees without leaves; dry: the desert. What a land
  // does not grow is only pictured when somebody places it
  shoot(bare,dry){const R=this.R,gl=R.gl;if(gl.isContextLost()||!R.tA)return;if(!this.pA){R.step='far trees';this.pA=R.prog(VSA,FSA);R.pr.IMP=R.prog(VSI,FSM.replace('#version 300 es','#version 300 es\n#define IMP\n#define FTH '+(FTM/2).toFixed(3)).replace(/\/\/FTG.*/,FTG));return}
    if(this.of!==R.tA){if(!R.ready(this.pA)||!R.ready(R.pr.IMP))return;this.of=R.tA;this.done.fill(0);
      if(!this.tx){const w=R.touch?512:1024,mk=()=>{const t=gl.createTexture(),A=gl.TEXTURE_2D_ARRAY;gl.bindTexture(A,t);gl.texStorage3D(A,5,gl.RGBA8,w,w,FTL);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(A,a,b);return t};gl.activeTexture(gl.TEXTURE0);this.w=w;this.tx=mk();this.tn=mk();const d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,w);this.fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d)}}
    const no=q=>!!q[2]!==!!bare&&(q[0]==='oak'||q[0]==='birch'),k=(dry?[7,13,14]:[0,1,2,15,16,3,...(bare?[8,9,10]:[4,5,6]),17,18,13]).concat([...this.more]).find(k=>!this.done[k]&&!no(FTK[k]));
    if(k===undefined){if(this.mip){this.mip=false;gl.activeTexture(gl.TEXTURE0);for(const t of[this.tx,this.tn]){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)}this.ok=true;R.fresh_=true}return}
    const[id,form,dead,near,ly]=FTK[k],T=need(id),V=T.T?(T.F?T.F[form]:T.T)[0]:null,L=V?[[V.m,0],dead?[V.w,0]:[V.f,1]]:T.parts.map(m=>[m,m.mat===5?1:0]);let W=.5,H=1;for(const[m]of L)if(m){W=Math.max(W,-m.bb[0],-m.bb[2],m.bb[3],m.bb[5]);H=Math.max(H,m.bb[4])}W*=1.06;
    this.kd.set([W,H,near],k*3);const w=this.w,cw=w/8,ch=w/4,u=this.pA.u;gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,this.tx,0,ly);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,this.tn,0,ly);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.useProgram(this.pA.p);gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,w,w);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthRange(0,1);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.COLOR,1,[0,0,0,0]);gl.clearBufferfv(gl.DEPTH,0,[1]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,R.tA);gl.uniform1i(u.tA,0);gl.enable(gl.SCISSOR_TEST);
    for(const[q,g]of L)if(q){gl.uniform1i(u.fol,g);gl.bindTexture(gl.TEXTURE_2D_ARRAY,q.pk?R.pkA:R.tA);gl.bindVertexArray(q.vao);for(let i=0;i<32;i++){const f=i<16?0:i<24?1:2,e=FTE[f],a=(f?i%8/8:i/16)*2*Math.PI,c=Math.cos(e),s=Math.sin(e),sa=Math.sin(a),ca=Math.cos(a),hx=W/FTM,hy=(H*.5*c+W*s)/FTM,dz=H*.5*s+W*c,Z=[sa*c,s,ca*c],X=[ca,0,-sa],Y=[Z[1]*X[2]-Z[2]*X[1],Z[2]*X[0]-Z[0]*X[2],Z[0]*X[1]-Z[1]*X[0]],x=i%8*cw,y=(i>>3)*ch,h=H*.5,d=dz*1.3;gl.viewport(x,y,cw,ch);gl.scissor(x,y,cw,ch);
      gl.uniformMatrix4fv(u.M,false,[X[0]/hx,Y[0]/hy,-Z[0]/d,0, X[1]/hx,Y[1]/hy,-Z[1]/d,0, X[2]/hx,Y[2]/hy,-Z[2]/d,0, -X[1]*h/hx,-Y[1]*h/hy,Z[1]*h/d,1]);gl.uniform3fv(u.X,X);gl.uniform3fv(u.Y,Y);gl.uniform3fv(u.Z,Z);gl.uniform2f(u.dz,h,dz);gl.drawArrays(gl.TRIANGLES,0,q.n)}}
    gl.disable(gl.SCISSOR_TEST);gl.depthRange(.06,1);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.done[k]=1;this.mip=true;/* leaf trees with and without leaves share a place */if(k>3&&k<7)this.done[k+4]=0;if(k>7&&k<11)this.done[k-4]=0}
  // ---- a piece of forest as one small buffer. L: x, y, z, size, kind, chance, colour. The trees are put in an order by
  // chance, so that far away a part of them, a little larger, can stand for all
  piece(L){{const n=L.length/8,I=Array.from({length:n},(_,i)=>i).sort((a,b)=>L[a*8+5]*7.31%1-L[b*8+5]*7.31%1),Q=new Array(L.length);I.forEach((q,i)=>{for(let j=0;j<8;j++)Q[i*8+j]=L[q*8+j]});L=Q}if(!L.length)return null;const gl=this.R.gl,n=L.length/8,b=new ArrayBuffer(n*28),F=new Float32Array(b),U=new Uint32Array(b);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n;i++){const q=i*8,o=i*7;for(let j=0;j<6;j++)F[o+j]=L[q+j];U[o+6]=L[q+6];const x=L[q],y=L[q+1],z=L[q+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
    const vao=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW);for(const[l,s,t,m,o]of[[0,4,gl.FLOAT,false,0],[1,2,gl.FLOAT,false,16],[2,4,gl.UNSIGNED_BYTE,true,24]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,t,m,28,o);gl.vertexAttribDivisor(l,1)}gl.bindVertexArray(null);return{vao,vb,n,raw:b,x:(x0+x1)/2,y:(y0+y1)/2+9,z:(z0+z1)/2,r:Math.hypot(x1-x0,y1-y0+22,z1-z0)/2+6}}
  free(c){if(c&&c.vao){this.R.gl.deleteVertexArray(c.vao);this.R.gl.deleteBuffer(c.vb)}}
  // Far away sixteen pieces lie together in one large one, so that the whole forest goes to the card in a few dozen orders and not in hundreds.
  // One is put together in a picture at most, when nothing in it has changed for a while
  bundles(){const B=this.big;if(this.bigG!==this.gen){this.bigG=this.gen;for(const g of B.values())g.L=[];for(const q of this.cells.values()){if(!q.vao)continue;const k=(q.a+512>>2)*512+(q.b+512>>2);let g=B.get(k);if(!g)B.set(k,g={L:[],key:'',t:0,m:null});g.L.push(q)}for(const[k,g]of B){if(!g.L.length){this.free(g.m);B.delete(k);continue}let key='';for(const q of g.L)key+=(q.id||(q.id=++this.ids||(this.ids=1)))+'.';if(key!==g.key){g.key=key;g.t=performance.now();this.free(g.m);g.m=null;let x=0,y=0,z=0;for(const q of g.L){x+=q.x;y+=q.y;z+=q.z}const n=g.L.length;x/=n;y/=n;z/=n;let r=0;for(const q of g.L)r=Math.max(r,Math.hypot(q.x-x,q.y-y,q.z-z)+q.r);Object.assign(g,{x,y,z,r})}}}return B}
  bundle(g){const gl=this.R.gl,L=g.L;let n=0;for(const q of L)n+=q.n;const b=new ArrayBuffer(n*28),O=new Uint32Array(b),I=[];/* every part of the row holds the same share of each piece, so thinning it out thins all of them */for(let i=0;i<L.length;i++)for(let j=0;j<L[i].n;j++)I.push([(j+.5)/L[i].n,i,j]);I.sort((p,q)=>p[0]-q[0]);const S=L.map(q=>new Uint32Array(q.raw));for(let k=0;k<n;k++){const s=S[I[k][1]],o=I[k][2]*7;for(let i=0;i<7;i++)O[k*7+i]=s[o+i]}
    const vao=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW);for(const[l,s,t,m,o]of[[0,4,gl.FLOAT,false,0],[1,2,gl.FLOAT,false,16],[2,4,gl.UNSIGNED_BYTE,true,24]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,t,m,28,o);gl.vertexAttribDivisor(l,1)}gl.bindVertexArray(null);g.m={vao,vb,n,x:g.x,y:g.y,z:g.z,r:g.r}}
  draw(S,e){const R=this.R,gl=R.gl,p=R.pr.IMP;this.n=0;if(!this.ok||S.bg||S.near||!this.set)return;R.uni(p,S,R.VP);const u=p.u,c=this.set;gl.uniform1f(u.edge,e);gl.uniform4f(u.ce,c[0],c[1],c[2],c[3]);gl.uniform3fv(u.KD,this.kd);gl.activeTexture(gl.TEXTURE22);gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.tx);gl.uniform1i(u.iA,22);gl.activeTexture(gl.TEXTURE23);gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.tn);gl.uniform1i(u.iN,23);gl.activeTexture(gl.TEXTURE0);gl.disable(gl.CULL_FACE);
    let lf=0;const zf=Math.max(1,S.zf||1),go=q=>{if(!q||!q.vao||Math.hypot(q.x-c[0],q.z-c[1])-q.r>(c[4]||c[3])||!R.sees(q.x,q.y,q.z,q.r))return;const d=Math.max(0,Math.hypot(q.x-S.eye[0],q.y-S.eye[1],q.z-S.eye[2])-q.r)/zf,f=clamp(Math.pow(2000/Math.max(d,1),1.25),.24,1),n=Math.ceil(q.n*f);if(f!==lf){lf=f;gl.uniform1f(u.th,Math.pow(f,-.42))}gl.bindVertexArray(q.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);this.n+=n};for(const q of this.inner)go(q);const now=performance.now(),E=S.eye;let made=e>0;for(const g of this.bundles().values()){const d=Math.hypot(g.x-E[0],g.y-E[1],g.z-E[2])-g.r;if(d>(c[4]||c[3])+300||!R.sees(g.x,g.y,g.z,g.r))continue;if(d>420&&g.L.length>1){if(!g.m&&!made&&now-g.t>700){made=true;this.bundle(g);gl.useProgram(p.p)}if(g.m){go(g.m);continue}}for(const q of g.L)go(q)}}
}
// the first picture of every kind
const FTX={};FTK.forEach((q,k)=>{if(FTX[q[0]]===undefined)FTX[q[0]]=k});
// a colour in four bytes: up to three times as bright, the last one how much of it
const ftTint=c=>c?((Math.min(255,-c[3]*255)<<24|Math.min(255,c[2]*85)<<16|Math.min(255,c[1]*85)<<8|Math.min(255,c[0]*85))>>>0):0;

// how far this tree is drawn in 3D; the same sum stands in VSI above
const ftNear=(t,T,th)=>T.low?.5:t==='deadtree'||t==='snag'?1.2:th===2&&T.leafy?1.5:1;

Object.assign(World.prototype,{
  // what has a picture; bushes only in the desert, where they stand alone
  hasPic(t,T){return T.tree&&!T.low&&!T.herb||t==='youngpine'||t==='deadtree'||t==='snag'||t==='boulder'||t==='bush'&&this.K1},
  // true when the picture of this tree is shown instead of the tree
  pic(b,T,d){const A=this.R.ft;return A.ok&&A.set&&this.hasPic(b.t,T)&&A.has(b.t,this.M.theme===2)&&d>A.set[2]*ftNear(b.t,T,this.M.theme)*(.85+.15*(b._q??(b._q=hash(b.x,b.z))))},
  // height and steepness of the ground, quickly
  landAt(x,z){const e=Math.max(Math.abs(x),Math.abs(z));if(e<HALF+RS+2||this.tileAt(x,z)||!this.rc)return[this.outerT(x,z),this.slopeT(x,z)];if(e>=RN*RS/2){const h=this.R.hor,q=h?.pick(x,z,env_id(this));if(q){const F=h.cur.F,w=q[3],a=q[0]*8,b=q[1]*8,c=q[2]*8,nx=F[a+3]*w[0]+F[b+3]*w[1]+F[c+3]*w[2],nz=F[a+4]*w[0]+F[b+4]*w[1]+F[c+4]*w[2],s=Math.hypot(nx,nz);return[F[a+1]*w[0]+F[b+1]*w[1]+F[c+1]*w[2],s/Math.sqrt(Math.max(.04,1-s*s))]}return[rollP(x,z),0]}const s=this.slopeAt(x,z);return[this.netAt(x,z),Math.hypot(s[0],s[1])]},
  // every wild tree outside the square between x0, z0 and x0+size, z0+size, by the one rule for the whole world
  treesIn(x0,z0,size,f){const M=this.M,G=GROWTH[M.wild??1],g=G[1]?G:GROWTH[1],th=M.theme,K=kindOf(M),c1=100/Math.sqrt(g[1]*1.75),T=LANDS[M.land??0]||LANDS[0],top=(K===1?300:(T.trees||9e3))-PLACE.y,I=v=>Math.floor((v+REF-3)/c1),x1=x0+size,z1=z0+size,mk=this.mk;let m=null,mi=-1;
    for(let j=I(z0);j<=I(z1);j++)for(let i=I(x0);i<=I(x1);i++){const x=-REF+3+(i+.12+hash(i*1.7+3,j*2.9+1)*.76)*c1,z=-REF+3+(j+.12+hash(i*3.3+7,j*1.3+5)*.76)*c1;if(x<x0||z<z0||x>=x1||z>=z1||inMap(x,z)||!treeAllowed(M,x,z))continue;const q=hash(i*2.1+9,j*3.7+2);if(q>(K===1?.16:sstep(.40,.60,woodAt(x,z))*.92+.06)*treeThin(M,x,z)||this.bareAt(x,z))continue;
      if(mk&&mk.size){const k=(Math.floor(x/FCELL)+512)*1024+Math.floor(z/FCELL)+512;if(k!==mi){mi=k;m=mk.get(k)}if(m&&m.get(Math.floor(x/4)*8192+Math.floor(z/4)))continue}
      const[y,s]=this.landAt(x,z);if(tooSteep(s,T.map,i,j)||y>top-60+hash(i,j)*110||!G[1]&&q>bareF(x,z,y))continue;if(this.cut?.size&&this.cut.has(cutKey(x,z)))continue;f(i,j,x,z,y,K,th)}},
  ftPut(L,t,x,y,z,s,r,b){const T=TYPES[t],th=this.M.theme,o=b||{t,x,z,r,s},k=ftOf(t,T.forms?this.form(o,T):0,th===2&&T.leafy);if(k<0)return;if(!this.R.ft.done[k])this.R.ft.more.add(k);L.push(x,y,z,s,k+((r/6.2831853%1+1)%1)*.998,b?b._q??(b._q=hash(x,z)):hash(x,z),T.tree&&!(th===2&&T.leafy)?ftTint(leafTint(o,T,th)):0,0)},
  // the trees of the square and all placed ones
  ftInner(){const A=this.R.ft;if(!A)return;const C=new Map();for(const L of[this.wild,this.M.obj])for(const o of L){const T=TYPES[o.t];if(o._gone||!T.nat||!this.hasPic(o.t,T))continue;const k=Math.floor(o.x/FTS)*4096+Math.floor(o.z/FTS);let q=C.get(k);if(!q)C.set(k,q=[]);this.ftPut(q,o.t,o.x,o._y,o.z,o.s||1,o.r,o)}A.gen++;for(const c of A.inner)A.free(c);A.inner=[...C.values()].map(L=>A.piece(L)).filter(Boolean)},
  // trees blown up are taken out of the pictures too, a few times a second at most
  fell(o){o._gone=true;this.ver++;if(inMap(o.x,o.z)||!o._out)this.fellIn=true;else{(this.cut||(this.cut=new Set())).add(cutKey(o.x,o.z));(this.fellAt||(this.fellAt=new Set())).add((Math.floor(o.x/FTS)+512)*1024+Math.floor(o.z/FTS)+512)}},
  felled(){const A=this.R.ft,t=performance.now();if(!this.fellIn&&!this.fellAt?.size||t-(this.fellT||0)<350)return;this.fellT=t;if(this.fellIn)this.ftInner();this.fellIn=false;for(const k of this.fellAt||[]){const c=A.cells.get(k);if(c)c.k=''}this.fellAt?.clear()},
  ftSig(A,B){let s='';if(this.mk?.size||this.M.X?.size||this.M.W?.size||this.M.ways?.length||CARP.on)for(let i=0;i<4;i++)for(let j=0;j<4;j++)s+=this.farSig(A*4+i,B*4+j);return s},
  ftSet(){const A=this.R.ft;if(!A)return;const k=this.farKey();for(const c of A.cells.values())if(c.k!==k||c.s!==this.ftSig(c.a,c.b))c.k=''},
  ftGrow(x,z,R,ms){if(compactMap(this.M)){const h=treeHalf(this.M);R=Math.min(R,Math.hypot(Math.abs(x)+h,Math.abs(z)+h))}const A=this.R.ft;if(!A)return false;const a=Math.floor(x/FTS),b=Math.floor(z/FTS),t=performance.now(),k=this.farKey(),E=LIM/FTS;let miss=0;this.ftD=1e9;const see=(p,q,d)=>d<300||this.R.sees((p+.5)*FTS,this.outer((p+.5)*FTS,(q+.5)*FTS),(q+.5)*FTS,190);for(const all of this.R.pl?[0,1]:[1])for(const[i,j,d]of FTR){if(d-150>R)break;const p=a+i,q=b+j;if(p<-E||q<-E||p>=E||q>=E||!treeChunk(this.M,p,q,FTS))continue;const id=(p+512)*1024+q+512,o=A.cells.get(id);if(o&&o.k===k||!all&&!see(p,q,d))continue;A.gen++;if(o)A.free(o);const L=[];if(!(p*FTS>=-HALF&&q*FTS>=-HALF&&(p+1)*FTS<=HALF&&(q+1)*FTS<=HALF))this.treesIn(p*FTS,q*FTS,FTS,(i,j,x,z,y,K,th)=>{const[t,s,d]=treeKind(i,j,x,z,K,th);need(t);this.ftPut(L,t,x,y-d,z,s,hash(x*1.3,z*2.1)*6.2832)});A.cells.set(id,Object.assign(A.piece(L)||{n:0},{k,s:this.ftSig(p,q),a:p,b:q,cx:(p+.5)*FTS,cz:(q+.5)*FTS}));if(performance.now()-t>ms){this.ftD=d-FTS;for(const[i,j,e]of FTR){if(e-150>R)break;const p=a+i,q=b+j;if(p<-E||q<-E||p>=E||q>=E||!treeChunk(this.M,p,q,FTS))continue;if(!A.cells.has((p+512)*1024+q+512)&&see(p,q,e)){miss=e;break}}this.ftD=miss?Math.max(1,miss-FTS*.8):1e9;return true}}
    if(A.cells.size>3600)for(const[i,c]of A.cells)if(Math.hypot(c.cx-x,c.cz-z)>R+900){A.free(c);A.cells.delete(i)}return false}
});
