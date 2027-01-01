"use strict";
// SIDE BY SIDE: the processor prepares the next picture while the graphics card still draws the last one.
// A page normally starts every picture on the clock of the screen. Where the finished picture has to be copied (core/own-show.js, mostly Vulkan), that clock only ticks again when the card has
// finished: program + browser + card, one after the other, 14 + 7 + 26 ms = 22 pictures a second although the card alone could draw 38. So in that case the game has a clock of its own:
// the next picture starts as soon as fewer than two are waiting. And a second thread puts the pictures on the screen, the game never does it itself.
const SIDE={on:0,run:0,n:0,t:0,fps:0,
  want(A){return!!(this.ok!==0&&A&&A.play&&!A.paused&&!A.lost&&!A.manual&&!document.hidden&&(A.own?.on&&!A.own.bad||A.R.gl.webgpu&&this.more(A))&&!A.tr_&&!A.R.compat&&!LOADER.on)},
  // does the screen ask less often than pictures are wanted? Its own beat is measured
  more(A){return this.hz>20&&FPSMAX.of(A)>this.hz*1.15},
  ch:new MessageChannel(),
  // a timer that is started from a message is not slowed down to 4 ms by the browser
  soon(ms){this.run=1;this.wait=ms;this.ch.port2.postMessage(0)},
  tick(){const A=window.perimeter;if(!this.want(A)){this.run=0;A&&(A.R.side=0);return}const R=A.R,n=R.submitted||0;R.side=1;A.safe(performance.now());if(this.run)this.soon((R.submitted||0)>n?0:clamp(Math.floor((A.next||0)-performance.now()-1),1,8))},
  start(){if(!this.run&&this.want(window.perimeter)){this.soon(0)}return!!this.run}};
{let a=0,L=[];const f=t=>{requestAnimationFrame(f);if(a&&t>a){L.push(t-a);if(L.length>50){L.sort((p,q)=>p-q);SIDE.hz=1000/L[8];L=[]}}a=t};requestAnimationFrame(f)}
SIDE.ch.port1.onmessage=()=>{if(SIDE.wait)setTimeout(()=>SIDE.tick(),SIDE.wait);else SIDE.tick()};
// ---- the picture goes to the screen in a thread of its own
{const P=OwnShow.prototype,{canvas,pump,drop}=P,CODE='let c,x;onmessage=e=>{const m=e.data;if(m.c){c=m.c;x=c.getContext("2d",{alpha:false,willReadFrequently:true});return}if(c.width!==m.w||c.height!==m.h){c.width=m.w;c.height=m.h}x.putImageData(new ImageData(new Uint8ClampedArray(m.b),m.w,m.h),0,0);postMessage(m.b,[m.b])}';
  P.thread=function(){if(this.th!==undefined)return this.th;this.th=null;try{if(!HTMLCanvasElement.prototype.transferControlToOffscreen||this.cv)return null;const c=document.createElement('canvas'),u=URL.createObjectURL(new Blob([CODE],{type:'text/javascript'})),w=new Worker(u);c.id='glShow';c.setAttribute('aria-hidden','true');c.style.cssText='position:fixed;pointer-events:none;display:block;visibility:hidden';const o=c.transferControlToOffscreen();w.postMessage({c:o},[o]);
      w.onmessage=e=>{this.shown++;this.out--;if(e.data.byteLength===this.w*this.h*4&&this.bufs.length<3)this.bufs.push(e.data);if(c.style.visibility!=='visible'&&this.on)c.style.visibility='visible'};w.onerror=e=>{console.warn('picture thread:',e.message);this.bad=true};this.bufs=[];this.out=0;this.cv=c;this.R.cv.after(c);this.th=w;setTimeout(()=>URL.revokeObjectURL(u),4000)}catch(e){console.warn('picture thread:',e.message);this.th=null;this.cv=null}return this.th};
  P.pump=function(){const th=this.thread();if(!th)return pump.call(this);if(!this.S.length)return;const gl=this.R.gl;let u=null;while(this.S.length){const q=this.S[0],k=gl.clientWaitSync(q.s,0,0);if(k===gl.TIMEOUT_EXPIRED)break;this.S.shift();gl.deleteSync(q.s);if(u)this.free.push(u);u=q.b;if(k===gl.WAIT_FAILED){this.bad=true;break}}
    if(!u)return;canvas.call(this);/* the second thread is behind: this picture is left out, the next one is newer anyway */if(this.out>2){this.free.push(u);return}const n=this.w*this.h*4;let b=this.bufs.pop();if(!b||b.byteLength!==n)b=new ArrayBuffer(n);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,u);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,new Uint8Array(b));gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);this.free.push(u);this.out++;th.postMessage({b,w:this.w,h:this.h},[b])};
  P.drop=function(){if(this.bufs)this.bufs.length=0;return drop.call(this)}}
// ---- what costs the time: with the speed display on, one step of the picture is measured in every picture, and the most expensive ones are named
const COST={m:new Map(),i:0,q:null,name:'',cur:'start',L:[],
  top(n=6){return[...this.m].filter(q=>q[1]>=.3).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>k+' '+v.toFixed(1)).join(', ')},
  poll(R){const gl=R.gl;if(!this.q||this.run)return;if(!gl.getQueryParameter(this.q,gl.QUERY_RESULT_AVAILABLE))return;const ms=gl.getQueryParameter(this.q,gl.QUERY_RESULT)/1e6;if(!gl.getParameter(R.tq.GPU_DISJOINT_EXT)&&ms<400)this.m.set(this.name,lerp(this.m.get(this.name)??ms,ms,.3));gl.deleteQuery(this.q);this.q=null},
  open(R,n){const gl=R.gl;this.name=n;this.q=gl.createQuery();gl.beginQuery(R.tq.TIME_ELAPSED_EXT,this.q);this.run=R.qo=true},
  close(R){if(this.run){R.gl.endQuery(R.tq.TIME_ELAPSED_EXT);this.run=R.qo=false}}};
{const R=Renderer.prototype,{timer,job}=R;
  R.timer=function(on){const A=window.perimeter;if(!this.tq||!A?.perfOn||!A.play||this.compat){if(COST.run)COST.close(this);return timer.call(this,on)}
    if(on){COST.poll(this);COST.n=(COST.n||0)+1;COST.turn=0;COST.at=0;/* every second picture: one step instead of the whole */if(COST.n%2&&!COST.q&&!this.qo&&!this.aRun&&!this.mRun&&!this.aWant&&!this.mWant){if(COST.i>=COST.L.length){COST.i=0;COST.L=COST.N||[];COST.N=[]}COST.turn=1;COST.N=[];if(!COST.L.length||COST.i===0){COST.open(this,COST.L[0]||'shadows 0')}return}COST.N=[];return timer.call(this,on)}
    if(COST.turn){COST.close(this);COST.turn=0;COST.i++;if(COST.N.length)COST.L=COST.N;return}if(COST.N?.length)COST.L=COST.N;return timer.call(this,on)};
  R.job=function(n){const A=window.perimeter;if(COST.N&&A?.perfOn&&A.play&&this.tq){if(COST.turn){if(COST.run)COST.close(this);COST.N.push(n);const nx=COST.L[COST.N.length];if(COST.N.length===COST.i&&nx&&!this.qo&&!this.aRun&&!this.mRun)COST.open(this,nx)}else COST.N.push(n)}return job.call(this,n)}}
{const P=App.prototype,{perfTick}=P;P.perfTick=function(ms){const o=$('perfMonitor'),b=this.perf?.at;perfTick.call(this,ms);if(o.hidden||this.perf?.at===b||!o.textContent)return;const S=this.own;if(S?.on){const d=ms-(SIDE.t||ms),n=S.shown||0;if(d>0)SIDE.fps=Math.round((n-SIDE.n)*1000/d);SIDE.t=ms;SIDE.n=n;o.textContent=o.textContent.replace(/Display callbacks \d+ Hz/,'On the screen '+SIDE.fps+' FPS')}
  if(this.play){o.textContent+=(SIDE.run?' \u00B7 side by side':'')+(S?.th?' \u00B7 own thread':'');const t=COST.top();if(t)o.textContent+='\nMost of the card: '+t+' ms'}}}
