"use strict";
// THE PICTURE WITHOUT WAITING. On some computers the browser cannot put a 3D picture on the screen inside the card. It then copies every picture back, and the whole
// program stands still until the card has finished it: processor and card work one after the other instead of side by side. This is a way round it: the
// picture is drawn into a texture, copied in the background, and shown on a flat canvas as soon as it is ready. The program never waits for it.
// It is only tried in play, only when that waiting has been measured, and only kept when it is really faster (see real-speed.js)
class OwnShow{
  constructor(R){this.R=R;this.on=false;this.S=[];this.free=[];this.shown=0;this.bad=false;const q=this,quad=R.quad,mark=R.mark;
    R.quad=function(p,to,tex,set){if(to===null&&q.on)to=q.target();return quad.call(this,p,to,tex,set)};
    R.mark=function(t0){if(q.on&&q.drawn)q.copy();return mark.call(this,t0)}}
  target(){const R=this.R,gl=R.gl,k=R.cw+'x'+R.ch;if(this.k!==k){this.drop();this.k=k;const own=this.own={all:[]};this.a=R.target(own,R.cw,R.ch,gl.RGBA8,gl.UNSIGNED_BYTE);this.b=R.target(own,R.cw,R.ch,gl.RGBA8,gl.UNSIGNED_BYTE);this.w=R.cw;this.h=R.ch}this.drawn=true;return this.a}
  drop(){const gl=this.R.gl;for(const s of this.S){gl.deleteSync(s.s);gl.deleteBuffer(s.b)}for(const b of this.free)gl.deleteBuffer(b);this.S=[];this.free=[];if(this.own)this.R.freeTargets(this.own);this.own=null;this.k='';this.drawn=false}
  // the finished picture, turned the right way up, goes into a buffer; nothing waits for it
  copy(){this.drawn=false;const gl=this.R.gl,{a,b,w,h}=this;gl.bindFramebuffer(gl.READ_FRAMEBUFFER,a.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,b.f);gl.blitFramebuffer(0,0,w,h,0,h,w,0,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);let u=this.free.pop();if(!u){u=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,u);gl.bufferData(gl.PIXEL_PACK_BUFFER,w*h*4,gl.STREAM_READ)}else gl.bindBuffer(gl.PIXEL_PACK_BUFFER,u);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!s){gl.deleteBuffer(u);return}gl.flush();this.S.push({s,b:u})}
  // called at the start of every picture of the screen: the newest finished one is shown
  pump(){if(!this.S.length)return;const gl=this.R.gl;let u=null;while(this.S.length){const q=this.S[0],k=gl.clientWaitSync(q.s,0,0);if(k===gl.TIMEOUT_EXPIRED)break;this.S.shift();gl.deleteSync(q.s);if(u)this.free.push(u);u=q.b;if(k===gl.WAIT_FAILED){this.bad=true;break}}
    if(!u)return;if(!this.img||this.img.width!==this.w||this.img.height!==this.h)this.img=new ImageData(this.w,this.h);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,u);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,this.img.data);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);this.free.push(u);
    const c=this.canvas();if(c.width!==this.w||c.height!==this.h){c.width=this.w;c.height=this.h}this.cx.putImageData(this.img,0,0);this.shown++;if(c.style.visibility!=='visible')c.style.visibility='visible'}
  canvas(){if(!this.cv){const c=this.cv=document.createElement('canvas');c.id='glShow';c.setAttribute('aria-hidden','true');c.style.cssText='position:fixed;pointer-events:none;display:block;visibility:hidden';this.cx=c.getContext('2d',{alpha:false,willReadFrequently:true});this.R.cv.after(c)}const r=this.R.cv.getBoundingClientRect(),k=[r.left,r.top,r.width,r.height].join();if(k!==this.at){this.at=k;Object.assign(this.cv.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})}return this.cv}
  set(v){if(v===this.on)return;this.on=v;if(!v)this.off_=2;else this.off_=0}
  // after switching off the flat canvas stays until a picture has been drawn the usual way
  settle(){if(!this.on&&this.off_&&--this.off_===0){if(this.cv)this.cv.style.visibility='hidden';if(!this.R.gl.isContextLost())this.drop();this.img=null}}
}
