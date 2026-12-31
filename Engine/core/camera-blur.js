"use strict";
// WHILE YOU USE THE CAMERA your eyes rest on it, and everything behind it is out of focus. From the finished view a small copy is made without the camera and your hands in it, spread out like the light in a real lens,
// and laid behind them in the last step (cmB in materials/shaders.js). It costs little: four passes over a small picture
{const R=Renderer.prototype,{aroundKeep,aroundU}=R,SH=FARO.replace('vec3(2.2)','vec3(30.)'),H_=400,SOFT=.0125;
  const amount=(r,S)=>{const C=typeof DSLR==='undefined'?null:DSLR.C,s=r.cs;return C&&s&&s.m&&s.m<3&&!C.snap&&!r.scp&&!S.bg&&!S.view&&!S.tv&&!S.thN&&S.md!==3&&S.md!==5?clamp(C.near||0,0,1):0};
  R.aroundKeep=function(S){aroundKeep.call(this,S);this.cmK=0;const k=amount(this,S);if(k<.03||this.cbBad)return;const gl=this.gl,W=this.cb_||(this.cb_={s:{all:[]}});
    try{if(!W.p)W.p=this.prog(VQ,SH);if(!this.ready(W.p)){this.wantR=1;return}const h=H_,w=Math.max(16,Math.round(h*this.W/this.H/2)*2);if(!W.a||W.a.w!==w){for(const t of[W.a,W.b])if(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f)}const f=this.hdr?gl.RGBA16F:gl.RGBA8,y=this.hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;W.s={all:[]};W.a=this.target(W.s,w,h,f,y);W.b=this.target(W.s,w,h,f,y)}
      const M=this.main,go=(a,b,m,x,y)=>this.quad(W.p,b,[['S',a],['D',M.d]],u=>{gl.uniform2f(u.px,x,y);gl.uniform1f(u.m,m)}),q=SOFT*(.35+.65*k);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.depthMask(false);gl.colorMask(true,true,true,true);
      go(M.t,W.b,0,1/w,1/h);go(W.b.t,W.a,3,1/w,1/h);go(W.a.t,W.b,1,q*h/w,q);go(W.b.t,W.a,2,1/w,1/h);gl.depthMask(true);this.cmK=sstep(.03,.45,k)}
    catch(e){this.cbBad=1;console.warn('Behind the camera:',e)}};
  R.aroundU=function(u){aroundU.call(this,u);if(!u.cmB)return;const gl=this.gl,k=this.cmK||0;gl.uniform1f(u.cmB,k);if(k>0&&u.WV){gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.cb_.a.t);gl.uniform1i(u.WV,3);gl.activeTexture(gl.TEXTURE0)}}}
