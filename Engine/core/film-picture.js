"use strict";
// FILM PICTURE. The land is drawn with the resolution you chose, every picture shifted by another part of a point. Here all of them are laid together in a finer net, up to twice as
// fine each way, so the finished picture has far more real points than were drawn at once. Leaves, grass and wires get soft edges instead of steps, and the window is no
// longer filled by stretching. It takes the place of core/steady.js in play (same method, see there: TRAANode of three.js r188, MIT License); the net of its own is new.
// Then a lens: hardly visible colour fringes towards the corners, and light grain that lies on the finished points.
const FILMP={get on(){if(this.v===undefined)this.v=LS.get('film67')!==0;return this.v},set on(v){this.v=!!v;LS.set('film67',v?1:0)},/* how much finer, and how many points at most */K:[[1.35,1.9e6],[1.5,2.4e6],[1.75,3.7e6],[2,5.2e6]],/* points that are drawn */D:[1e6,1.15e6,1.3e6,1.44e6,1.8e6,2.3e6,3e6,4.1e6,5.9e6,8.3e6]};
{// sz: points that were drawn, os: points of the finer net. ip: this place in drawn points, ji: how far the drawn points are shifted
  let s=FTAA;const put=(a,b)=>{if(!s.includes(a))throw Error('film picture: '+a.slice(0,40));s=s.replace(a,()=>b)};
  put('uniform vec2 nf,sz,jn;','uniform vec2 nf,sz,jn,os;');
  put('vec2 p=u*sz,c=floor(p-.5)','vec2 p=u*os,c=floor(p-.5)');put('a=(c-1.)/sz,b=(c+w2/wm)/sz,d=(c+2.)/sz;','a=(c-1.)/os,b=(c+w2/wm)/os,d=(c+2.)/os;');
  put('ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(sz)-1;vec2 u=gl_FragCoord.xy/sz;vec3 c=vec3(0);','ivec2 m=ivec2(sz)-1,om=ivec2(os)-1;vec2 u=gl_FragCoord.xy/os,ip=u*sz,ji=jn*sz*.5;ivec2 p=clamp(ivec2(floor(ip-ji)),ivec2(0),m);float up_=os.x/sz.x,near_=0.;vec3 c=vec3(0);');
  put('vec2 e=vec2(i,j)+jn*sz*.5;float k=exp(-3.2*dot(e,e));','vec2 e=vec2(p+ivec2(i,j))+.5+ji-ip;float k=exp(-2.6*up_*dot(e,e));near_=max(near_,k);');
  put('ivec2 hp=ivec2(h*sz);','ivec2 hp=ivec2(h*os);');put('clamp(hp+(ivec2(i%3,i/3)-1)*2,ivec2(0),m)','clamp(hp+(ivec2(i%3,i/3)-1)*3,ivec2(0),om)');put('texelFetch(H,clamp(hp,ivec2(0),m),0).a','texelFetch(H,clamp(hp,ivec2(0),om),0).a');
  // a place that no drawn point has come near this time keeps more of what it has
  put('vec2 px=v*sz;','vec2 px=v*os;');put('w=clamp(w+mv+(wp?.10:0.),0.,1.);','w=clamp((w+(wp?.10:0.))*mix(.30,1.45,near_)+mv,0.,1.);');
  globalThis.FTUP=s}
const FTUD=`#version 300 es
precision highp float;out vec4 o;uniform sampler2D S;uniform vec2 sz;void main(){vec3 c=textureLod(S,gl_FragCoord.xy/sz,0.).rgb;o=vec4(c/max(1.-max(c.r,max(c.g,c.b)),1e-3),1);}`,
// what was drawn into the small picture afterwards (blur of movement, rain, rotors) is brought into the fine one; everything else stays fine
FTUM=`#version 300 es
precision highp float;precision highp int;out vec4 o;uniform sampler2D S,A;uniform vec2 sz,os;
vec3 up(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),1e-3);}
void main(){vec2 u=gl_FragCoord.xy/os,p=u*sz-.5,f=fract(p);ivec2 b=ivec2(floor(p)),m=ivec2(sz)-1;vec3 h=up(texelFetch(S,ivec2(gl_FragCoord.xy),0).rgb),d=vec3(0),a=vec3(0);float k=0.;
 for(int i=0;i<4;i++){ivec2 e=ivec2(i&1,i>>1),t=clamp(b+e,ivec2(0),m);float w=(e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y);vec3 n=texelFetch(A,t,0).rgb,v=up(textureLod(S,(vec2(t)+.5)/sz,0.).rgb),q=abs(n-v)/(max(n,v)+.02);d+=(n-v)*w;a+=n*w;k=max(k,max(q.r,max(q.g,q.b)));}
 o=vec4(max(mix(h,mix(h+d,a,smoothstep(.10,.45,k)),smoothstep(.015,.05,k)),vec3(0)),1);}`,
FFIN=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D S,E_;uniform vec2 sz,k;uniform float time,rd_;
vec3 at(vec2 u){vec2 p=u*sz,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),wm=w1+w2,a=(c-1.)/sz,b=(c+w2/wm)/sz,d=(c+2.)/sz;float e0=wm.x*w0.y,e1=w0.x*wm.y,e2=wm.x*wm.y,e3=w3.x*wm.y,e4=wm.x*w3.y;
 return(textureLod(S,vec2(b.x,a.y),0.).rgb*e0+textureLod(S,vec2(a.x,b.y),0.).rgb*e1+textureLod(S,b,0.).rgb*e2+textureLod(S,vec2(d.x,b.y),0.).rgb*e3+textureLod(S,vec2(b.x,d.y),0.).rgb*e4)/(e0+e1+e2+e3+e4);}
void main(){vec2 u=q*.5+.5,p=1./sz,pr=p*max(rd_,1.);vec3 r=at(u);
 vec3 a=textureLod(S,u-vec2(pr.x,0),0.).rgb,b=textureLod(S,u+vec2(pr.x,0),0.).rgb,c=textureLod(S,u-vec2(0,pr.y),0.).rgb,d=textureLod(S,u+vec2(0,pr.y),0.).rgb,lo=min(r,min(min(a,b),min(c,d))),hi=max(r,max(max(a,b),max(c,d))),e=(hi-lo)*(.06+.14*min(k.x,1.5));float lm_=dot(lo,vec3(.3,.6,.1)),hm_=dot(hi,vec3(.3,.6,.1)),w_=-.19*sqrt(clamp(min(lm_,1.-hm_)/max(hm_,1e-3),0.,1.));r=clamp(r+k.x*((r+(a+b+c+d)*w_)/(1.+4.*w_)-r),lo-e,hi+e);
 if(k.x>0.){vec3 s_=textureLod(E_,u,0.).rgb-textureLod(S,u,0.).rgb;r+=s_*.5;}
 // the fringe of a real lens: nothing in the middle, half a point at the edge, a little more in the corners
 float l=dot(q,q);if(k.y>0.&&l>.2){vec2 g=q*(l-.2)*k.y*p;r.r+=textureLod(S,u+g,0.).r-textureLod(S,u,0.).r;r.b+=textureLod(S,u-g,0.).b-textureLod(S,u,0.).b;}
 o=vec4(r,1);}`;
{const R=Renderer.prototype,{steady,resize,render,uni,begin}=R,P=App.prototype,{adapt,perfTick,gfxRows}=P;
  // why it is not there, for the speed display
  R.filmWhy=function(){return this.compat?'safe mode':dxWay()?'not on DirectX':this.touch?'touch':!FILMP.on?'Picture is Simple':!this.hdr?'no HDR':!this.steadyWant()?'steady picture is off':this.go.no('steady')?'steady picture stopped the card before':this.cw/this.W<1.04?'window not larger':!this.filmReady()?'being prepared':'waiting'};
  R.filmWant=function(){return FILMP.on&&this.hdr&&!this.compat&&!this.touch&&!dxWay()&&this.steadyWant()&&!!window.perimeter?.play};
  // how many points are drawn: never more than the resolution you chose or than the window has, and as many as the card can do in time (App.adapt below)
  R.drawOf=function(w,h,w0,h0){this.dCap=0;if(!this.filmWant())return[w,h];if(this.res){/* chosen by you: never changed, however fast or slow the card is */this.dCap=w*h;this.wantW=w;return[w,h]}const d=Math.min(devicePixelRatio||1,2),top=Math.min(w*h,Math.max(9.2e5,w0*h0*d*d)),px=Math.min(top,FILMP.D[this.dk??3]);this.dCap=top;this.wantW=w;if(px>w*h*.97)return[w,h];const k=Math.sqrt(px/(w*h));return[Math.round(w*k/2)*2,Math.round(h*k/2)*2]};
  // the near shadow maps take turns while you are on foot, the third is drawn in every fourth picture. In a vehicle both near ones are always new
  R.shRest=function(i,ev){const G=window.perimeter?.play;if(i===2)return G?(ev&3)!==0:(ev&1)===1;return!!G&&!G.p?.ride&&((ev+i)&1)===1};
  // how large the finished picture is, for a resolution you chose: as fine as the window, up to twice what is drawn, and less when the computer is late
  R.outOf=function(w,h,w0,h0){/* RULE: a resolution you chose is never changed and never scaled */if(this.res||!this.filmWant())return[w,h];const d=Math.min(devicePixelRatio||1,2),[f,px]=FILMP.K[this.res?1:this.fk??1],k=Math.max(1,Math.min(Math.max(f,Math.min(2,(this.wantW||0)/w)),Math.max(w0*d/w,h0*d/h),Math.sqrt(px/(w*h))));return k<1.05?[w,h]:[Math.round(w*k),Math.round(h*k)]};
  // Resolution on Auto: the finished picture is as fine as the window, and how much is drawn for it follows the speed of the card (App.adapt below), as with a chosen resolution
  R.resize=function(w0=this.cv.clientWidth||innerWidth,h0=this.cv.clientHeight||innerHeight){if(this.res||this.still||!this.filmWant())return resize.call(this,w0,h0);const D=Math.min(devicePixelRatio||1,2,Math.sqrt(5.2e6/Math.max(1,w0*h0))),[w,h]=this.drawOf(Math.max(16,Math.round(w0*D)),Math.max(16,Math.round(h0*D)),w0,h0);this.asp=w0/h0;this.mp=w*h;this.size(w,h,...this.outOf(w,h,w0,h0))};
  R.filmSet=function(T){const gl=this.gl,W=Math.min(this.cw,this.W*2),H=Math.min(this.ch,this.H*2),k=W+'x'+H;if(T.fk===k)return T.film;if(T.film)for(const t of Object.values(T.film).flat()){gl.deleteFramebuffer(t.f);gl.deleteTexture(t.t);const i=T.all.indexOf(t);if(i>=0)T.all.splice(i,1)}
    const F=()=>this.target(T,W,H,gl.RGBA16F,gl.HALF_FLOAT),L=()=>this.target(T,W,H,gl.RGBA8,gl.UNSIGNED_BYTE);T.fk=k;return T.film={h:[F(),F()],m:F(),l:L(),x:L()}};
  R.filmReady=function(){if(!this.pUP){this.step='film picture';this.pUP=this.prog(VQ,FTUP);this.pUD=this.prog(VQ,FTUD);this.pUM=this.prog(VQ,FTUM);this.pFI=this.prog(VQ,FFIN);return false}return this.ready(this.pUP)&&this.ready(this.pUD)&&this.ready(this.pUM)&&this.ready(this.pFI)};
  // textures as sharp as the finished picture needs them
  R.render=function(S){this.film=null;return render.call(this,S)};
  R.uni=function(p,S,...a){uni.call(this,p,S,...a);if(p.u.lb_)this.gl.uniform1f(p.u.lb_,this.lb_&&this.tOn&&!S.mir&&!S.bg?this.lb_:0)};
  R.begin=function(S){const r=this.cw/this.W;this.lb_=this.tOn&&r>1.04&&this.pUP&&this.filmWant()?-Math.min(1,Math.log2(r))*.85-.2:this.tOn?-.4:0;return begin.call(this,S)};
  R.steady=function(S){if(S.acc>=0||!this.filmWant()||this.cw/this.W<1.04||!this.filmReady())return steady.call(this,S);const gl=this.gl,A=this.main,T=this.set,G=this.filmSet(T),P=this.P,V=this.V,W=this.W,H=this.H,e=S.eye,O=G.m;if(!A.fc){A.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,A.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,A.t,0)}
    const o=this.tPf,z=[V[2],V[6],V[10]],now=performance.now(),go=o&&o.G===G&&now-o.ms<5000&&Math.hypot(e[0]-o.e[0],e[1]-o.e[1],e[2]-o.e[2])<30&&v3.dot(z,o.z)>.6&&Math.abs(Math.log(P[5]/o.p))<.45,i=this.fK_=(this.fK_||0)^1,at=M=>{const R=new Float32Array(M);for(let k=0;k<4;k++)R[12+k]=M[k]*e[0]+M[4+k]*e[1]+M[8+k]*e[2]+M[12+k];return R};
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(false);const B=[];if(go)for(const b of S.steady||[]){const M=b.M,s=M[0]*M[0]+M[1]*M[1]+M[2]*M[2]||1,I=new Float32Array(16);for(let r=0;r<3;r++)for(let c=0;c<3;c++)I[c*4+r]=M[r*4+c]/s;for(let r=0;r<3;r++)I[12+r]=-(I[r]*M[12]+I[4+r]*M[13]+I[8+r]*M[14]);I[15]=1;const L=at(I);B.push([L,M4.mul(o.VP,M4.mul(b.old,L)),b.bb])}
    this.quad(this.pUP,G.h[i],[['S',A.t],['H',G.h[i^1].t],['D',A.d]],u=>{gl.uniform4f(u.pj,1/P[0],1/P[5],P[8],P[9]);gl.uniform2f(u.nf,this.near,this.far);gl.uniform2f(u.sz,W,H);gl.uniform2f(u.os,O.w,O.h);gl.uniform2f(u.jn,this.jx*2/W,this.jy*2/H);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10]);gl.uniform1i(u.on,go?1:0);gl.uniform1f(u.wS,this.vmS||0);gl.uniform1f(u.wK,clamp(.12+(S.env.wnd?.[2]||0)*.6,0,1));gl.uniformMatrix4fv(u.C0,false,go?at(o.VP):this.id);const n=Math.min(STBOX,B.length);gl.uniform1i(u.bN,n);if(n){const a=new Float32Array(n*16),c=new Float32Array(n*16),l=new Float32Array(n*3),h=new Float32Array(n*3);for(let k=0;k<n;k++){a.set(B[k][0],k*16);c.set(B[k][1],k*16);l.set(B[k][2].slice(0,3),k*3);h.set(B[k][2].slice(3,6),k*3)}gl.uniformMatrix4fv(u.BL,false,a);gl.uniformMatrix4fv(u.BC,false,c);gl.uniform3fv(u.ba,l);gl.uniform3fv(u.bb,h)}});
    // the small picture gets the calm version too: glow, blur and everything drawn after this go on from it
    gl.colorMask(true,true,true,false);this.quad(this.pUD,{f:A.fc,w:W,h:H},[['S',G.h[i].t]],u=>gl.uniform2f(u.sz,W,H));gl.colorMask(true,true,true,true);for(const k of[2,1,0]){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,null)}
    this.film={G,i};this.tPf={VP:this.VP0,e:[...e],z,p:P[5],G,ms:now};this.tP=null;gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);this.job('steady picture')};
  // called by render before the colours: the fine picture, with everything in it
  R.filmMix=function(){const F=this.film;if(!F)return null;const gl=this.gl,G=F.G;this.quad(this.pUM,G.m,[['S',G.h[F.i].t],['A',this.main.t]],u=>{gl.uniform2f(u.sz,this.W,this.H);gl.uniform2f(u.os,G.m.w,G.m.h)});return G};
  R.filmShow=function(G){const gl=this.gl,W=G.l.w,H=G.l.h;const ms=this.msN>=2;if(!ms)this.quad(this.pF,G.x,[['S',G.l.t]],u=>gl.uniform2f(u.px,1/W,1/H));this.quad(this.pFI,null,[['S',G.l.t],['E_',ms?G.l.t:G.x.t]],u=>{gl.uniform2f(u.sz,W,H);gl.uniform1f(u.rd_,clamp(W/this.W*.85,1,1.6));gl.uniform2f(u.k,(this.nt.on?.90:1)*SHARPQ.k*(this.thSh??1),this.nt.on?.55:0)})};
  // late: a less fine net, as long as that helps. Early for a while: a finer one
  P.adapt=function(dt){const R=this.R;adapt.call(this,dt);if(!this.play||this.paused||R.res/* chosen: nothing to adapt */||!R.filmWant()||R.still||this.tr_||R.wait)return;const late=(this.ema||.016)*(this.fpsTarget||60),t=performance.now(),k=R.fk??1,set=v=>{R.fk=v;R.gs=0;R.resize();this.pf=null},load=((this.jsMs||0)+(R.gpu||0))/1000*(this.fpsTarget||60);
    // the card first: fewer points when it needs too long, more when it has time to spare
    {const f_=(this.ema||.016)*1000,c=R.gpu||0,g=Math.max(1000/(this.fpsTarget||60),c<f_*.62?Math.min(f_*.8,26):0,/* what is left for the card in a thirtieth of a second: sharpness goes before more than 30 pictures */clamp(32-(this.jsMs||0)-(this.holdMs||0),12,24)),d=R.dk??3,now=R.W*R.H,L=FILMP.D,go=(v,up)=>{R.dk=v;this.dkA=t;if(up)this.dkU=t;R.gs=0;this.dkO=0;R.resize();this.pf=null};if(R.gs>7&&t-(this.dkA||0)>1500){
      if(c>g*.86&&d>0){let v=d-1;const want=now*g*.70/c;while(v>0&&L[v]>want)v--;if(this.dkU&&t-this.dkU<15000)this.dkW=Math.min(600,(this.dkW||5)*3);go(v);return}
      if(c>0&&d<L.length-1&&now<R.dCap*.97&&c*Math.min(R.dCap,L[d+1])/now<g*.64){if((this.dkO=(this.dkO||0)+dt)>(this.dkW||5)){go(d+1,1);return}}else this.dkO=0}
      if(c>g*.80&&d>0)return}
    if(late>1.22){this.fkO=0;if((this.fkL=(this.fkL||0)+dt)>1.3&&k>0&&t-(this.fkA||0)>6000){this.fkL=0;if(this.fkU&&t-this.fkU<15000)this.fkW=Math.min(900,(this.fkW||25)*3);this.fkA=t;set(k-1)}}else{this.fkL=0;if(late<1.05&&load<.60){if((this.fkO=(this.fkO||0)+dt)>(this.fkW||25)&&k<FILMP.K.length-1){this.fkO=0;this.fkA=this.fkU=t;set(k+1)}}else this.fkO=0}};
  P.perfTick=function(ms){const o=$('perfMonitor'),b=this.perf?.at;perfTick.call(this,ms);if(!o.hidden&&this.perf?.at!==b&&o.textContent)o.textContent+=' · '+(QUAL[this.R.qi]?.name||'')+(this.R.film?' · film':this.play?' · no film: '+this.R.filmWhy():'')};
  P.gfxRows=function(d){const o=gfxRows.call(this,d),n='Picture',s=segs(['Film','Simple'],FILMP.on?0:1,i=>{FILMP.on=!i;this.R.resize();this.busy=2;this.pf=null;d()});s.setAttribute('aria-label',n);s.classList.add('gcy');o.splice(3,0,el('div',{cls:'gcr'},el('span',{textContent:n}),el('div',{cls:'gcc'},s)));return o}}

// once: the steady picture is needed for all this, so it is switched on again where an older version had left it off
if(!LS.get('film67s')){LS.set('film67s',1);LS.del('nosteady');const at=setInterval(()=>{const g=typeof A!=='undefined'&&A?.R?.go;if(!g)return;clearInterval(at);A.R.stK=undefined;const was=Object.keys(g.bad);g.again();if(was.length)gpuPhase('switched on again: '+was.join(', '))},200)}
