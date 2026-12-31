"use strict";
// SHADOWS OF LAMPS, of the weapon in your hands, and the fine ones where small things touch a wall.
// All of them live in a strip of the large shadow map of the sun (Z), so no shader needs another picture: first 1024 points for the weapon,
// then four squares of 512 for lamps. Low has none of them
const LSTRIP=1024,LSIZE=512,LMAX=[0,2,4],WPNR=.62;   // height of the strip; points for one lamp; lamps with shadows on Low, Medium, High; half the width in metres that the map of the weapon shows
// is there sun where the weapon is? The mean of eight places around it, mixed slowly into a picture of one point
const FWL=`#version 300 es
precision highp float;precision highp sampler2DShadow;out vec4 o;uniform sampler2DShadow sZ;uniform mat4 M;uniform vec3 p;uniform vec2 a;uniform float hs,k,on;
void main(){float s=0.,n=0.;for(int i=0;i<8;i++){float f=float(i)*2.3999;vec3 c=(M*vec4(p+vec3(cos(f),sin(f*1.7)*.4,sin(f))*(.08+.03*float(i)),1)).xyz;vec2 e=abs(c.xy-.5);if(max(e.x,e.y)>.49)continue;n+=1.;s+=textureLod(sZ,vec3((c.xy+a)*vec2(.5,.5*hs),c.z-.0006),0.);}o=vec4(vec3(n>0.&&on>.5?s/n:1.),k);}`;
// from each point 25 cm towards the sun through the depth of the picture. Only thin things count (under 8 cm), or there would be dark rims
const FCN=`#version 300 es
precision highp float;out vec4 o;uniform sampler2D D,C,nB;uniform vec4 pj;uniform vec3 L;uniform int N;uniform float st;
${AOZ}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);float d=texelFetch(D,i,0).r;float z=zLin(d),a=texelFetch(C,i,0).a;bool no=d<.0601||d>.99999||z>25.||a>.96;vec2 S=vec2(textureSize(D,0));float lf=fract(a*64.);lf=lf>.012&&lf<.07?.22:1.;// leaves and grass carry a mark: there only a hint, or they get dark dots

  vec3 p=vec3(((gl_FragCoord.xy)/S*2.-1.+pj.zw)*pj.xy*z,-z);float j=fract(texelFetch(nB,i&511,0).a+st*.618034),k=0.;for(int n=0;n<N&&!no;n++){float t=(float(n)+.65+.35*j)/float(N);t*=mix(.6,1.,t);vec3 q=p+L*(t*.25+.004+z*.0012);if(q.z>-.08)break;vec2 u=((q.xy/-q.z)/pj.xy-pj.zw)*.5+.5;if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)break;
    float e=-q.z-zLin(textureLod(D,u,0.).r);if(e>.007+z*.0022&&e<.08+z*.002){k=1.-.55*t;break;}}
  {vec2 od=.5-mod(gl_FragCoord.xy-.5,2.);float s=k+od.x*dFdx(k);s+=od.y*dFdy(s);if(fwidth(z)<.05*z)k=s;}if(k<=0.||no)discard;o=vec4(vec3(1.-k*.85*lf*(1.-a)*(1.-smoothstep(15.,25.,z))),1);}`;

Object.assign(Renderer.prototype,{
  // draws something else with the same models and puts the list of visible things back as it was
  aside(f){const keep=this.list.map(q=>[q,q.k,q.f]);for(const q of this.list){q.k=0;q.f=q.f2||null}try{f()}finally{for(const[q,k,g]of keep){q.f2=q.f;q.k=k;q.f=g}}},
  // ---- which lamps get a shadow: the ones that light most of what you see. Searchlights first, then headlights, lamps on masts, lamps in rooms. A lamp keeps its place until
  // another one is clearly more important; then its shadow fades out in .3 s and the other one fades in
  lampMaps(S){const ok_=!this.noSun()&&this.zq>0&&this.go.may('lamps');const T=this.lam||(this.lam={s:[null,null,null,null],M:new Float32Array(64),F:new Float32Array(4),T:new Float32Array(16),t:0}),L=S.lights||[],n=LMAX[this.zq]||0,t=performance.now(),dt=clamp((t-T.t)/1000,0,.1);T.t=t;T.F.fill(0);if(!n||!ok_||S.bg||S.flat||!S.fill||S.mir){T.s.fill(null);return}
    const e=S.eye,R=[];for(const l of L){if(!l.id||l.r>100)continue;const d=Math.hypot(l.p[0]-e[0],l.p[1]-e[1],l.p[2]-e[2]);if(d>l.r+70)continue;let w=(l.c[0]+l.c[1]+l.c[2])*l.r/Math.max(3,d-l.r*.4)*[1.7,1.5,1.3,1][l.kd||0];if(!this.sees(...l.p,l.r))w*=.30;R.push([w,l])}R.sort((a,b)=>b[0]-a[0]);const want=R.slice(0,n).filter(r=>r[0]>.15),low=want.length<n?0:want[n-1][0],by=new Map(R.map(r=>[r[1].id,r]));
    for(let i=0;i<4;i++){const s=T.s[i];if(!s)continue;const r=by.get(s.id);if(i>=n||!r){T.s[i]=null;continue}s.l=r[1];s.keep=r[0]*1.8>=low;s.k=clamp(s.k+(s.keep?dt:-dt)/.3,0,1);if(!s.keep&&s.k<=0)T.s[i]=null}
    for(const[,l]of want){if(T.s.some(s=>s&&s.id===l.id))continue;const i=T.s.findIndex((s,i)=>!s&&i<n);if(i<0)break;T.s[i]={id:l.id,l,k:0,keep:true,key:'',rec:null}}
    // lamps with a shadow come first in the list, each at the number of its square
    const own=new Set(T.s.filter(Boolean).map(s=>s.l)),rest=L.filter(l=>!own.has(l)),O=[];for(let i=0;i<8;i++){const s=T.s[i];O[i]=s?s.l:rest.shift()||(T.s.slice(i+1).some(Boolean)?{p:[0,-1e4,0],r:.01,c:[0,0,0],d:[0,-1,0],cos:2}:null);if(!O[i]){O.length=i;break}}S.lights=O;
    if(!T.s.some(Boolean))return;const Z=this.sh.Z,y0=this.zn[0].sz*2;this.aside(()=>{T.s.forEach((s,i)=>{if(!s)return;const l=s.l,p=l.p,d=l.d,half=Math.min(1.27,Math.acos(clamp(Math.max(l.cos,.26),0,1))+.04),near=[.30,.28,.62,.24][l.kd||0],mv=S.moves?S.moves(p,l.r+1.5):0,key=[S.ver,...p.map(v=>v.toFixed(3)),...d.map(v=>v.toFixed(3)),l.r].join();T.F[i]=s.k;
        const c=[p[0]+d[0]*l.r*.45,p[1]+d[1]*l.r*.45,p[2]+d[2]*l.r*.45],P=M4.persp(half*2,1,near,l.r+1),V=M4.look(p,[p[0]+d[0],p[1]+d[1],p[2]+d[2]],Math.abs(d[1])>.94?[0,0,1]:[0,1,0]),f=l.r+1;T.T.set([2*Math.tan(half)/LSIZE,near,f,f*near/(f-near)],i*4);
        // a lamp that stands still with nobody near it is drawn once
        if(s.key===key&&s.at===i&&s.mv===0&&mv===0){T.M.set(s.m,i*16);return}
        if(s.key!==key||mv===2||s.mv===2||!s.rec){s.rec=[];S.fill((m,M)=>{if(m.mat!==1)s.rec.push([m,M])},l.cos<0?p:c,l.r*(l.cos<0?1:.8),false,true)}
        const Q=this.fresh();for(const[m,M]of s.rec)this.add(m,M,null,Q);if(S.men)S.men((m,M)=>this.add(m,M,null,Q),p,l.r+1.5);const q={f:Z.f,sz:LSIZE,x:LSTRIP+(i&1)*LSIZE,y:y0+(i>>1)*LSIZE};this.upload(Q);this.depth(q,M4.mul(P,V),Q,'N');this.reset(Q);s.key=key;s.at=i;s.mv=mv;s.m=q.m;T.M.set(q.m,i*16)})})},
  // ---- the weapon in your hands: its own small map, so the scope shades the barrel and the hand the grip. Whether the sun reaches it at all is asked once for the whole weapon
  weaponMap(S){this.wOn=false;if(this.noSun()||!(this.zq>0)||!this.go.may('lamps')||!this.hdr||!this.vm.length||!S.fill)return;const gl=this.gl,E=S.env,e=S.eye,V=this.V;if(!this.wT_){const t=this.wT_=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,1,1,0,gl.RGBA,gl.FLOAT,new Float32Array([1,1,1,1]));for(const a of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST);this.wF_=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.wF_);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);this.pWL=this.prog(VQ,FWL)}
    if(!this.ready(this.pWL))return;const c=[e[0]-V[2]*.42,e[1]-V[6]*.42,e[2]-V[10]*.42],y0=this.zn[0].sz*2;
    if(E.sunK>0){this.upload(this.vm);const q={f:this.sh.Z.f,sz:LSTRIP,x:0,y:y0};this.depth(q,this.sunM(E.sunD,c,WPNR,LSTRIP,8),this.vm,'N');this.wpM=q.m}
    const z=this.zn.findIndex(z=>z.has),o=this.zn[Math.max(0,z)],u=this.pWL.u,t=performance.now(),dt=clamp((t-(this.wAt||0))/1000,0,1);this.wAt=t;gl.bindFramebuffer(gl.FRAMEBUFFER,this.wF_);gl.viewport(0,0,1,1);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(this.pWL.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.sh.Z.t);gl.uniform1i(u.sZ,0);gl.uniformMatrix4fv(u.M,false,o.m);gl.uniform2f(u.a,z&1,z>>1);gl.uniform1f(u.hs,this.zh);gl.uniform1f(u.on,z>=0&&E.sunK>0?1:0);gl.uniform1f(u.k,dt>.6?1:1-Math.exp(-dt/.06));
    // the place that is asked lies a little towards the sun, so that your own body never darkens the weapon
    gl.uniform3f(u.p,c[0]+E.sunD[0]*1.3,c[1]+E.sunD[1]*1.3,c[2]+E.sunD[2]*1.3);gl.bindVertexArray(this.eV);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.wOn=!!this.wpM},
  // what the shaders need: places of the squares, the views of the lamps, how much each shadow counts. vm: true for what you hold
  lampU(u,vm,S){const gl=this.gl,T=this.lam,W=this.zn[0].sz*2,H=W/this.zh;if(u.LF)gl.uniform4fv(u.LF,T&&!vm&&!S.mir&&!S.bg?T.F:[0,0,0,0]);if(T&&u.LM){gl.uniformMatrix4fv(u.LM,false,T.M);gl.uniform4fv(u.LT,T.T);gl.uniform4f(u.LA,LSTRIP/W,W/H,LSIZE/W,LSIZE/H)}
    if(u.vmO!==undefined){const on=vm&&this.wOn;gl.uniform4f(u.vmO,on?1:0,W/H,LSTRIP/W,LSTRIP/H);if(on)gl.uniformMatrix4fv(u.WM,false,this.wpM);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,this.wT_||this.nA);gl.uniform1i(u.wL,6);gl.activeTexture(gl.TEXTURE0)}},
  // ---- small contact shadows, only where the sun shines. They darken nothing but direct sunlight, so in the shade they do nothing
  contact(S){const E=S.env;return !this.noSun()&&this.qi>0&&this.hdr&&!S.bg&&!S.flat&&S.fogD!==0&&!S.view&&E.sunK>0&&!E.night&&!this.wide&&this.go.may('contact')},
  touches(S){if(!this.ccOn)return;if(!this.pCN)this.pCN=this.prog(VQ,FCN);if(!this.ready(this.pCN))return;const gl=this.gl,A=this.main,P=this.P,V=this.V,d=S.env.sunD;if(!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}
    gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.DST_COLOR,gl.ZERO,gl.ZERO,gl.ONE);this.quad(this.pCN,{f:A.fc,w:this.W,h:this.H},[['D',A.d],['C',this.set.sc.t],['nB',this.nB]],u=>{gl.uniform4f(u.pj,1/P[0],1/P[5],P[8],P[9]);gl.uniform2f(u.nf,this.near,this.far);gl.uniform3f(u.L,V[0]*d[0]+V[4]*d[1]+V[8]*d[2],V[1]*d[0]+V[5]*d[1]+V[9]*d[2],V[2]*d[0]+V[6]*d[1]+V[10]*d[2]);gl.uniform1i(u.N,this.qi>1?10:6);gl.uniform1f(u.st,S.acc>0?S.acc%64:0)});
    for(const i of[0,1]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null)}gl.activeTexture(gl.TEXTURE0);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,this.W,this.H);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)}
});
