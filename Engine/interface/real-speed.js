"use strict";
// THE REAL SPEED: the automatic quality used to listen to the clock of the graphics card only. What counts is how long a picture takes in all: the program, the card,
// and the time the browser holds the program up. The last one is measured here and stands in the speed display
{const P=App.prototype,{adapt,perfTick,safe}=P,CAPS=[5.2e6,3.4e6,2.1e6],now=()=>performance.now();
  // the largest picture that is sent to the screen; it is stretched to the window when it is smaller
  const screen=Renderer.prototype.screen;Renderer.prototype.screen=function(w0=this.cv.clientWidth||innerWidth,h0=this.cv.clientHeight||innerHeight){const s=screen.call(this,w0,h0),k=window.perimeter?.play?this.cap_||0:0;return k?Math.min(s,Math.sqrt(CAPS[k]/Math.max(1,w0*h0))):s};
  // how long the browser keeps the program after a picture: a message to itself arrives only when it is let go
  const ch=new MessageChannel();let sent=0;ch.port1.onmessage=()=>{if(!sent||typeof A==='undefined'||!A)return;const d=Math.min(400,now()-sent);sent=0;A.holdMs=(A.holdMs??d)*.92+d*.08};
  P.safe=function(ms){const o=this.own;if(o){if(o.on&&!this.play){o.set(false);this.tr_=null;this.busy=1}try{o.pump();o.settle()}catch(e){this.ownOff(true)}}const n=this.R.submitted||0,r=safe.call(this,ms);if((this.R.submitted||0)>n&&!sent){sent=now();ch.port2.postMessage(0)}return r};
  P.ownOff=function(forever){const o=this.own;if(!o)return;o.set(false);if(forever){this.ownNo=true;LS.set('show',{v:VER,k:showKey(),on:0,t:Date.now()})}if(this.play)this.pf=null};
  const showKey=()=>(GCARD.backend||'')+'|'+(GCARD.raw||'').slice(0,60),was=()=>{const q=LS.get('show');return q&&q.k===showKey()&&(q.on||q.v===VER&&Date.now()-q.t<864e5)?q.on:null};
  // the trial: a few seconds as usual, a few seconds without waiting, and the faster way stays
  P.ownTry=function(dt){const R=this.R,t=now();if(this.ownNo||R.touch||this.manual)return;if(!this.play||R.compat){if(this.own?.on)this.ownOff();this.tr_=null;return}
    if(this.own?.on&&this.own.bad){this.ownOff(true);return}if(this.own?.on&&!this.tr_)return;const q=was();if(q===0){this.ownNo=true;return}
    if(!this.own)this.own=new OwnShow(R);if(q===1&&!this.own.on){this.own.set(true);return}
    let T=this.tr_;if(!T){const goal=1000/(this.fpsTarget||60);if(this.ema*1000<goal*1.12||!(this.holdMs>5)){this.slowT=0;return}this.slowT=(this.slowT||0)+dt;if(this.slowT<2)return;T=this.tr_={i:0,t,s:[0,0,0],n:[0,0,0]}}
    // usual, new, usual again: so that a change of the scene does not decide it
    const e=t-T.t,d=t-(T.l||t);T.l=t;if(e>450&&d>0&&d<900){T.s[T.i]+=d/1000;T.n[T.i]++}if(e<2300||T.n[T.i]<12&&e<7000)return;T.t=t;T.i++;if(T.i<3){this.own.set(T.i===1);return}const m=T.s.map((s,i)=>s/Math.max(1,T.n[i])*1000),win=m[1]<Math.min(m[0],m[2])*.94&&m[1]<(m[0]+m[2])/2*.9;this.ownRes=m;this.tr_=null;if(win){this.own.set(true);LS.set('show',{v:VER,k:showKey(),on:1})}else this.ownOff(true)};
  P.adapt=function(dt){const R=this.R;if(!this.play||this.paused||R.still){R.slow_=0;this.ownTry?.(dt);return adapt.call(this,dt)}
    const goal=1000/(this.fpsTarget||60),f=(this.ema||.016)*1000,t=now(),late=f/goal;/* what grows in the land gets less time as soon as pictures are late */R.slow_=clamp((late-1.05)*2.5,0,1);this.ownTry(dt);
    if(late>1.1)this.cool=Math.max(this.cool||0,t+4000);const gq=this.gq;adapt.call(this,dt);if(R.wait||this.tr_||this.lv||gq!==this.gq||this.manual)return;
    // late although the card says it is not to blame: smaller output first, then fewer pixels, then a lower level when that is left to the computer
    if(late>1.18){this.okT=0;this.lateT=(this.lateT||0)+dt;if(this.lateT>1.6&&R.gs>5){this.lateT=0;const lo=Math.min(1,(this.fpsTarget===30?.78:.68)/R.dens(R.Q)),big=R.cw*R.ch,k=R.cap_||0,c=CAPS.findIndex((v,i)=>i>k&&v<big*.97);if(!R.res&&c>0){R.cap_=c;this.capT=t;R.gs=0}else if(!R.res&&R.scale>lo+.02){R.scale=Math.max(lo,R.scale*.85);R.gs=0}else if(this.auto&&this.gq>0&&late>1.35&&t-(this.lvT||0)>9000&&!(this.lvF&&f>this.lvF*.92&&t-this.lvT<3e5)){/* a lower level that did not help is not followed by another one */this.lvF=f;this.lvT=t;this.cool=t+9e4;this.level(this.gq-1,1)}}}
    else{this.lateT=0;const load=(this.jsMs||0)+(R.gpu||0);if(late<1.04&&load<goal*.62){this.okT=(this.okT||0)+dt;if(this.okT>(this.capW||12)&&R.cap_){this.okT=0;R.cap_--;this.upT=t;R.gs=0}}else this.okT=0}
    // it did not last: the next attempt comes much later
    if(late>1.18&&this.upT&&t-this.upT<9000){this.upT=0;this.capW=Math.min(600,(this.capW||12)*3)}};
  P.perfTick=function(ms){const o=$('perfMonitor'),b=this.perf?.at;perfTick.call(this,ms);if(o.hidden||this.perf?.at===b||!o.textContent)return;if(this.holdMs!==undefined)o.textContent=o.textContent.replace(/ · program ([\d.]+) ms/,(m,v)=>' · program '+v+' ms · browser '+this.holdMs.toFixed(1)+' ms')+(this.own?.on&&!this.tr_?' · direct copy':this.tr_?' · testing':'')}}
