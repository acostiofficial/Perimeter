"use strict";
// WHICH PART STOPS THE CARD. With DirectX the card stops answering about two seconds after play begins, and after two seconds Windows resets it. What was noted down until now were
// the parts still waiting, several at once. Here the program waits for the card after every single part of the first pictures. The one it waits for in vain is the guilty one:
// it goes into the log with its name, and from the next start on it is left out or drawn in the simplest way. Vulkan never does any of this
const SF={frames:50,n:0,on:false,hit:'',ms:{},key:'dxskip',get L(){const q=LS.get(this.key);return q&&q.v===VER?q.L:[]},
  // parts that have a switch of their own already (GUILTY in careful-start.js) are switched off there
  can:['ground','buildings and things','trees','weapon','fences','land far away','water','roads and trails','smoke and fire'],base:n=>n.replace(/ \d+ of \d+$/,'')};
const FSIMPLE=(k)=>`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;in vec3 wp,wn;in vec2 uv;in vec4 co,ti;out vec4 o;uniform vec3 sunD,sunC,skyC,gndC,fogC,eye,g3[3];uniform float fogD;${k==='FOL'?'uniform sampler2DArray tA;':''}
void main(){vec3 n=normalize(wn),A=${k==='GROUND'?'(g3[0]+g3[1]+g3[2])/3.':'pow(max(co.rgb,vec3(0)),vec3(2.2))'};${k==='FOL'?'int id=int(co.a*255.+.5)-1;vec4 a=texture(tA,vec3(uv,float(id>39?id-40:id)));if(a.a<.35)discard;A*=a.rgb*2.;':k==='STD'?'if(ti.a>0.)A=mix(A,ti.rgb,ti.a);':''}
 vec3 c=A*(sunC*max(dot(n,sunD),0.)*.32+mix(gndC,skyC,n.y*.5+.5));c=mix(fogC,c,exp(-length(eye-wp)*fogD));o=vec4(clamp(c,vec3(0),vec3(6e4)),0.);}`;
{const R=Renderer.prototype,{job,lots,begin,stuck}=R,px=new Uint8Array(4);
  // wait until the card has really done everything up to here
  R.probe=function(n){const gl=this.gl;if(!SF.on||gl.isContextLost())return;if(!this.sfF){const t=gl.createTexture(),b=gl.getParameter(gl.TEXTURE_BINDING_2D),d=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),r=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([37,37,37,37]));gl.bindTexture(gl.TEXTURE_2D,b);this.sfF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.sfF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,d);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,r)}
    const r=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),t=performance.now();px[0]=0;gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.sfF);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const ms=performance.now()-t;
    if(px[0]!==37){SF.on=false;SF.hit=SF.base(n);gpuPhase('THE CARD STOPPED EXACTLY AT: '+n+', after '+ms.toFixed(0)+' ms, picture '+SF.n);return}gl.bindFramebuffer(gl.READ_FRAMEBUFFER,r);const b=SF.base(n);if(ms>(SF.ms[b]||0))SF.ms[b]=ms};
  R.job=function(n){const r=job.call(this,n);if(SF.on&&!/ \d+ of \d+$/.test(n))this.probe(n);return r};
  // long lists in small bundles, so that no single errand is long and the log can say where in the list it was
  R.lots=function(L,n){if(!otherWay()||!window.perimeter?.play)return lots.call(this,L,n);for(let i=0;i<L.length;i++){this.draw(L[i]);if(i%12===11){if(SF.on)this.probe(n+' '+(i+1)+' of '+L.length);else this.gl.flush()}}this.job(n)};
  R.begin=function(S){if(otherWay()&&window.perimeter?.play&&!S.bg){const G=window.perimeter.play;if(SF.G!==G){SF.G=G;SF.n=0;SF.ms={};SF.on=true;gpuPhase('play begins, waiting for the card after every part'+(SF.L.length?'; made simple: '+SF.L.join(', '):''));this.simple()}
      if(SF.on&&++SF.n>SF.frames){SF.on=false;gpuPhase('the first '+SF.frames+' pictures are done. Slowest parts: '+Object.entries(SF.ms).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([k,v])=>k+' '+v.toFixed(1)+' ms').join(', '))}}else SF.on=false;return begin.call(this,S)};
  R.stuck=function(){return SF.hit||stuck.call(this)};
  // from the next start on
  R.simple=function(){const L=SF.L;for(const[n,k]of[['ground','GROUND'],['buildings and things','STD'],['weapon','STD'],['trees','FOL']])if(L.includes(n)&&!this['sf'+k]){const p=this['sf'+k]=this.prog(VSM.replace('#version 300 es','#version 300 es\n#define '+k),FSIMPLE(k));p.sfK=k}};
  const{uni}=R;R.uni=function(p,S,...a){if(this.sfGROUND||this.sfSTD||this.sfFOL)if(window.perimeter?.play&&!S.bg)for(const k of['GROUND','STD','FOL'])if(p===this.pr[k]&&this['sf'+k]&&this.ready(this['sf'+k])){p=this['sf'+k];break}return uni.call(this,p,S,...a)};
  const off=(o,f,n)=>{const g=o?.[f];if(g)o[f]=function(...a){if(otherWay()&&window.perimeter?.play&&SF.L.includes(n))return false;return g.apply(this,a)}};
  off(Horizon.prototype,'draw','land far away');off(R,'shine','water');off(R,'roads','roads and trails');off(R,'drawTrails','roads and trails');
  globalThis.stopFound=()=>{const n=SF.hit;if(!n)return false;if(GUILTY[n])return true;if(!SF.can.includes(n)||SF.L.includes(n))return false;LS.set(SF.key,{v:VER,L:[...SF.L,n]});gpuPhase('from the next start on '+n+' is drawn in the simplest way');return true}}
