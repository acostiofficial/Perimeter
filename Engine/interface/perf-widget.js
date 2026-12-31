"use strict";
// THE PERFORMANCE MONITOR: a small panel with the frame rate. It comes by itself while you test (Walk here, Test Play); in the builder it stands under the
// view buttons. In a test you can drag it: the mouse steers while you play, so press Escape first. F3 shows and hides it, a double click puts it back

const PERFMODE=['Off','While testing','Always'];
{const P=App.prototype,{perfTick}=P,o=$('perfMonitor');
  const mode=()=>{const m=LS.get('perfShow');return m===0||m===1||m===2?m:LS.get('perfMonitor')?2:GAMEONLY?0:1};
  P.perfMode=function(m){if(m===undefined)return mode();LS.set('perfShow',m);this.perfTick(performance.now())};
  // In the builder it stands under the buttons Scene view, Game preview, Camera, whatever the size of the window. While testing it stays where you put it.
  // Its width does not depend on the numbers in it, so it stands still
  const where=()=>A?.play?'p':'b',PW='74ch';o.style.boxSizing='content-box';o.style.width=PW;o.style.minHeight='6em';o.style.right='auto';
  const place=()=>{if(o.hidden)return;const S=document.body.classList.contains('studio-active'),r=!A?.play&&S?$('studioViewportBar')?.firstElementChild?.getBoundingClientRect():null;let x,y,room=innerWidth-24;
    if(r&&r.width){x=r.left;y=r.bottom+8;const R=$('studioViewportBar').getBoundingClientRect();room=R.right-r.left}else if(!A?.play){const b=$('bar').getBoundingClientRect();x=12;y=(b.height?b.bottom:36)+8}
    const w=Math.max(150,room-22),mw=w+'px';if(o.style.maxWidth!==mw)o.style.maxWidth=mw;if(A?.play?.map){/* over the map: in the lower right corner, away from its buttons and lists */x=innerWidth-o.offsetWidth-22;y=innerHeight-o.offsetHeight-60}if(x===undefined){const W=Math.max(0,innerWidth-o.offsetWidth),H=Math.max(0,innerHeight-o.offsetHeight),q=LS.get('perfPos')?.p;if(Array.isArray(q)&&q.every(Number.isFinite)){x=q[0]*W;y=q[1]*H}else{x=W-12;y=44}x=clamp(x,0,W);y=clamp(y,0,H)}
    x=Math.round(x);y=Math.round(y);const k=x+','+y;if(o.dataset.at!==k){o.dataset.at=k;o.style.left=x+'px';o.style.top=y+'px'}};
  addEventListener('resize',()=>place());let seen=0,look='';
  const keep=(x,y)=>{const a=LS.get('perfPos')||{},W=Math.max(1,innerWidth-o.offsetWidth),H=Math.max(1,innerHeight-o.offsetHeight);a[where()]=[clamp(x/W,0,1),clamp(y/H,0,1)];LS.set('perfPos',a)};
  let d=null;o.style.touchAction='none';o.style.userSelect='none';o.title='Drag to move. Double click: back to its corner. F3 hides it';
  o.addEventListener('pointerdown',e=>{if(e.button)return;const r=o.getBoundingClientRect();d=[e.clientX-r.left,e.clientY-r.top];o.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation()});
  o.addEventListener('pointermove',e=>{if(!d)return;keep(e.clientX-d[0],e.clientY-d[1]);place()});for(const k of['pointerup','pointercancel'])o.addEventListener(k,()=>d=null);
  o.addEventListener('dblclick',()=>{const a=LS.get('perfPos')||{};delete a[where()];LS.set('perfPos',a);place()});
  P.perfTick=function(ms){const m=mode();if(this.fpsTarget===undefined)this.fpsTarget=fpsGoal();this.perfOn=m===2||m===1&&!!this.play;const free=!!this.play&&this.paused;if(o.dataset.free!==String(free)){o.dataset.free=String(free);o.style.pointerEvents=free?'auto':'none';o.style.cursor=free?'move':'';o.style.outline=free?'1px solid #61c7ad88':''}perfTick.call(this,ms);const n=(this.play?this.play.map?'m':'p':'b')+o.hidden+document.body.classList.contains('studio-active');if(n!==look||ms-seen>250||ms<seen){look=n;seen=ms;place()}};
  addEventListener('keydown',e=>{if(e.code!=='F3'||e.ctrlKey||e.altKey||e.metaKey)return;e.preventDefault();if(e.repeat||!A||A.lost)return;A.perfMode(A.perfOn?0:A.play?1:2);A.gd?.()},true)}
