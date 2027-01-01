"use strict";
// REFLECTIONS. Three ways, from the best to the cheapest:
// 1. The lake that fills most of the screen gets a real mirrored view: everything above the water is drawn once more, from a camera
//    that stands upside down below the surface, into a smaller picture. At most one in a picture, and none when no lake is in sight.
// 2. Rivers, other lakes, wet asphalt and smooth floors follow the reflected ray through a copy of the finished picture (ssr in materials/shaders.js).
// 3. Low, the map, the drone and everything a ray does not find: the map of the sky.
// The water shader puts them together. Guards know nothing about any of this

const MIRSIZE=[0,1/3,1/2],MIREDGE=.05;   // size of the mirrored picture on Low, Medium, High; metres below the surface that are still drawn
const FMA=`#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(0,0,0,1);}`;
// wet asphalt and smooth floors: their shine was written into the picture (mk_ in materials/shaders.js). Here they get what stands on them
const FWF=`#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform vec3 X,Y,Z,eye;uniform vec2 tn,of;uniform float qual,ms_;uniform sampler2D nB;
${SSR}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);float a=texelFetch(sC,i,0).a,s=fract(a*64.);if(a<=0.||a>=1.||s<.07)discard;if(ms_>.5){ivec2 m_=textureSize(sC,0)-1;for(int j=0;j<4;j++){ivec2 e=j==0?ivec2(1,0):j==1?ivec2(-1,0):j==2?ivec2(0,1):ivec2(0,-1);if(abs(fract(texelFetch(sC,clamp(i+e,ivec2(0),m_),0).a*64.)-s)>.16)discard;}}float ro=.36-(s-.1)/.8*.36,w=lz(texelFetch(sD,i,0).r);if(w>100.)discard;vec2 k=(q+of)*tn;vec3 D=X*k.x+Y*k.y-Z,P=eye+D*w,V=-normalize(D);
  vec2 f=normalize(V.xz+1e-5);float j=texelFetch(nB,(i+ivec2(37,91))&511,0).a-.5;vec3 n=normalize(vec3(f.x*j*ro*.30,1.,f.y*j*ro*.30));vec3 R=reflect(-V,n);R.y=max(R.y,.03);vec4 r=ssr(P+vec3(0,.03+w*.006,0),R,clamp(w*2.,12.,80.),ro*8.);
  float F=.04+.96*pow(1.-clamp(V.y,0.,1.),5.)*(1.-ro);o=r*F*mix(.35,1.,(1.-smoothstep(.20,.36,ro)))*(1.-smoothstep(45.,100.,w));}`;

Object.assign(Renderer.prototype,{
  // is this a view that shows reflections at all?
  mirrors(S){return this.qi>0&&this.hdr&&!S.bg&&!S.flat&&S.fogD!==0&&(!S.md||S.md===4)&&!S.view&&this.go.may('mirror')},
  // which level of water gets the mirrored view: the one that fills most of the screen. Another one must be a third larger, then the picture fades over
  lakes(S){const m=this.mir||(this.mir={key:null,k:0,lv:0,t:0,n:0,slow:0,w:0}),T=this.wtr,t=performance.now(),dt=clamp((t-m.t)/1000,0,.1);m.t=t;m.other=false;if(!T?.size||!this.mirrors(S)||!this.pr.WATER?.ok){m.key=null;m.k=0;return m}
    const G=new Map(),e=S.eye;for(const c of T.values()){if(!this.sees(...c.c,c.r))continue;if(!c.lake){m.other=true;continue}const h=e[1]-c.c[1];if(h<.02)continue;const d=Math.max(12,Math.hypot(e[0]-c.c[0],h,e[2]-c.c[2])),k=Math.round(c.c[1]/.03),g=G.get(k)||{w:0,y:0,n:0,L:[]};g.w+=Math.min(1.5,c.n/6*CELL*CELL*h/(d*d*d));g.y+=c.c[1];g.n++;g.L.push(c);G.set(k,g)}
    let b=null,bk=null;for(const[k,g]of G)if(!b||g.w>b.w){b=g;bk=k}const zoom=(1.05/(2*Math.atan(1/this.P[5])))**2,big=g=>g&&g.w*zoom>.0025;let on=true;if(!big(b)||!S.again){b=null;bk=null}
    const cur=m.key===null?null:G.get(m.key);if(m.key===null||!cur){m.key=bk;m.k=0}else if(bk===null||bk!==m.key&&b.w>cur.w*1.3){on=false;if(m.k<=0){m.key=bk;on=true}}
    if(G.size>1)m.other=true;const g=m.key===null?null:G.get(m.key);if(!g)return m;m.k=clamp(m.k+(on?dt:-dt)/.15,0,1);m.y=g.y/g.n;m.L=g.L;
    // a card that falls behind first gets a smaller picture, then every second one, then only the sky
    if(this.gs>6){m.slow=clamp(m.slow+(this.gpu>14.5?dt:this.gpu<8?-dt*.25:0),-4,1.5);if(m.slow>=1.5&&m.lv<3){m.lv++;m.slow=0}else if(m.slow<=-4&&m.lv>0){m.lv--;m.slow=0}}if(m.lv>2)m.k=0;m.g=g;return m},
  // the mirrored view. It leaves everything as it was: camera, lists, sizes
  mirrored(S){const m=this.lakes(S);if(!m.g||!(m.k>0)){m.k=m.g?m.k:0;m.g=null;return}const gl=this.gl,E=S.env,ice=E.snowy>0,g=m.g;m.g=null;m.on=true;m.n++;if((m.lv>1||window.perimeter?.play)&&m.n&1&&m.t_&&m.M&&m.was===m.key)return;m.was=m.key;
    if(!this.pMA)this.pMA=this.prog(VQ,FMA);if(!this.ready(this.pMA)){m.k=0;return}
    const f=MIRSIZE[this.qi]*(m.lv?.7:1)*(ice?.6:1),w=Math.max(64,Math.round(Math.min(this.cw,2560)*f/8)*8),h=Math.max(40,Math.round(w*this.H/this.W/4)*4);if(!m.t_||m.w!==w||m.h!==h){this.noMirror();const s={all:[]},o=this.target(s,w,h,gl.RGBA16F,gl.HALF_FLOAT,true);gl.bindTexture(gl.TEXTURE_2D,o.t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);m.t_=o;m.w=w;m.h=h}
    const V0=this.V,P0=this.P,VP0=this.VP,pl0=this.pl,W0=this.W,H0=this.H,cN=this.cN_,oN=this.oN,sb=this.sb.L.length,L0=this.list,keep=L0.map(q=>[q,q.k,q.f]),st=['woodR','railF','tieF','bareF'].map(k=>[k,this[k]]),set=this.ft.set,y=m.y,e=S.eye;for(const q of L0){q.k=0;q.f=q.f2||null}this.list=[];
    try{
      // the world turned over at the level of the water; the near side of the view is laid along the surface, so nothing below it shows
      const V=M4.mul(V0,new Float32Array([1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,2*y,0,1])),P=new Float32Array(P0),n=[V[4],V[5],V[6]],d=-(y-MIREDGE)-(n[0]*V[12]+n[1]*V[13]+n[2]*V[14]),q=[(Math.sign(n[0])+P[8])/P[0],(Math.sign(n[1])+P[9])/P[5],-1,(1+P[10])/P[14]],k=2/(n[0]*q[0]+n[1]*q[1]+n[2]*q[2]+d*q[3]);
      P[2]=n[0]*k;P[6]=n[1]*k;P[10]=n[2]*k+1;P[14]=d*k;this.V=V;this.P=P;this.VP=M4.mul(P,V);this.pl=this.planes(this.VP);this.W=w;this.H=h;this.cN_=0;m.M=this.VP;const S2=Object.assign({},S,{eye:[e[0],2*y-e[1],e[2]],mir:1,acc:-1});
      S.again(S2.eye);if(S.self)S.self();
      // only the part of the picture that the water covers
      let x0=1,x1=-1,y0=1,y1=-1;for(const c of g.L)for(let i=0;i<4;i++){const X=c.c[0]+(i&1?.52:-.52)*TS,Z=c.c[2]+(i&2?.52:-.52)*TS,M=VP0,cw=M[3]*X+M[7]*y+M[11]*Z+M[15];if(cw<.3){x0=y0=-1;x1=y1=1;break}const a=(M[0]*X+M[4]*y+M[8]*Z+M[12])/cw,b=(M[1]*X+M[5]*y+M[9]*Z+M[13])/cw;x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
      const sx=Math.max(0,Math.floor((x0*.5+.46)*w)),sy=Math.max(0,Math.floor((y0*.5+.42)*h)),sw=Math.min(w,Math.ceil((x1*.5+.54)*w))-sx,sh=Math.min(h,Math.ceil((y1*.5+.58)*h))-sy;
      gl.bindFramebuffer(gl.FRAMEBUFFER,m.t_.f);gl.viewport(0,0,w,h);gl.depthRange(.06,1);gl.depthMask(true);gl.colorMask(true,true,true,true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(sw>0&&sh>0){gl.enable(gl.SCISSOR_TEST);gl.scissor(sx,sy,sw,sh);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.frontFace(gl.CW);
        // things smaller than three points of the picture are left out
        const z=P0[5]*h*.5,far_=q=>{if(!q.bb)return true;const r=Math.hypot(q.bb[3]-q.bb[0],q.bb[4]-q.bb[1],q.bb[5]-q.bb[2])/2;return q.k>1||r*z>3*Math.hypot(q.f[12]-e[0],q.f[13]-e[1],q.f[14]-e[2])},Q=this.list.filter(q=>q.mat!==7&&q.mat!==4&&(q.mat===1||far_(q)));this.upload(Q);
        for(const[k,a]of[['STD',[0,2,3]],['FOL',[5]],['GROUND',[1]]]){const L=Q.filter(q=>a.includes(q.mat));if(!L.length)continue;this.uni(this.pr[k],S2,this.VP);if(k==='FOL')gl.disable(gl.CULL_FACE);else gl.enable(gl.CULL_FACE);for(const q of L)this.draw(q)}
        gl.disable(gl.CULL_FACE);this.ft.draw(S2,0);this.hor.draw(S2);
        // where something stands the picture is closed, everywhere else the sky shows through
        gl.colorMask(false,false,false,true);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.depthFunc(gl.GREATER);gl.useProgram(this.pMA.p);gl.bindVertexArray(this.eV);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LEQUAL);gl.colorMask(true,true,true,true);
        // fires, explosions and tracer rounds
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);this.oN=oN;if(oN&&!S.xray)this.overlay(1.6);this.pts.draw(S2,m.t_);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.frontFace(gl.CCW);gl.disable(gl.SCISSOR_TEST)}
      gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,m.t_.t);gl.generateMipmap(gl.TEXTURE_2D);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0)}
    finally{gl.frontFace(gl.CCW);gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);gl.depthMask(true);gl.depthRange(0,1);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.reset(this.list);this.list=L0;for(const[q,k,f]of keep){q.f2=q.f;q.k=k;q.f=f}for(const[k,v]of st)this[k]=v;this.ft.set=set;this.sb.L.length=sb;this.oN=oN;this.cN_=cN;this.V=V0;this.P=P0;this.VP=VP0;this.pl=pl0;this.W=W0;this.H=H0}},
  noMirror(){const m=this.mir,gl=this.gl;if(!m?.t_)return;gl.deleteFramebuffer(m.t_.f);gl.deleteTexture(m.t_.t);gl.deleteTexture(m.t_.d);m.t_=null},
  // a copy of the finished solid things with their depth, for rays. Only when something in the picture asks for it
  copied(S){this.scOn=false;const all=this.mirrors(S)&&(S.env.wet>0||S.floors||this.mir?.other);this.ccOn=this.contact(S);if(!all&&!this.ccOn)return;const gl=this.gl,s=this.set,A=this.main;if(!s.sc){const o=s.sc=this.target(s,this.W,this.H,gl.RGBA16F,gl.HALF_FLOAT,true);gl.bindTexture(gl.TEXTURE_2D,o.t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST)}
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,A.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,s.sc.f);gl.blitFramebuffer(0,0,this.W,this.H,0,0,this.W,this.H,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);if(!all)return;gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,s.sc.t);gl.generateMipmap(gl.TEXTURE_2D);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);this.scOn=true},
  // what the shaders need for both
  reflect(u,S){const gl=this.gl,b=(k,i,t)=>{if(u[k]===undefined)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t||this.nA);gl.uniform1i(u[k],i);gl.activeTexture(gl.TEXTURE0)};if(u.sN!==undefined){const s=this.scOn&&this.set.sc;b('sC',9,s&&s.t);b('sD',10,s&&s.d);gl.uniform3f(u.sN,this.near,this.far,s?1:0)}
    if(u.mR!==undefined){const m=this.mir;b('mR',5,m?.t_?.t);if(m?.M)gl.uniformMatrix4fv(u.mM,false,m.M)}},
  shine(S){if(!this.scOn)return;const gl=this.gl,V=this.V,P=this.P;if(!this.pWF)this.pWF=this.prog(VQ,FWF);if(!this.ready(this.pWF))return;const p=this.pWF,u=p.u;gl.useProgram(p.p);this.reflect(u,S);gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,this.nB);gl.uniform1i(u.nB,14);gl.activeTexture(gl.TEXTURE0);gl.uniformMatrix4fv(u.VP,false,this.VP);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10]);gl.uniform2f(u.tn,1/P[0],1/P[5]);gl.uniform2f(u.of,P[8],P[9]);gl.uniform3fv(u.eye,S.eye);gl.uniform1f(u.qual,this.qi);if(u.ms_)gl.uniform1f(u.ms_,this.msN>1?1:0);
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(this.eV);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST)}
});
