"use strict";
// CALLING A VEHICLE while you walk around freely: near the extraction point press K, choose a helicopter or anything that drives,
// see it come and wait, get on, or press K again to send it away

const CALLR=90;// how close to the extraction point you have to be, in metres
const capName=t=>t[0].toUpperCase()+t.slice(1),onWheels=v=>v==='truck'||!!VIA[v]?.g;
function callList(){if(callList.L)return callList.L;const L=[];for(const id in TYPES){const T=TYPES[id],D=T.drive;if(!D||D.jet||T.wreck||T.hidden_)continue;const k=Object.keys(VIA).find(k=>VIA[k].t===id)||'v_'+id;if(!VIA[k])VIA[k]={t:id,n:T.name,g:!D.fly};L.push([k,T.name,!!D.fly])}L.sort((a,b)=>b[2]-a[2]||(b[0]==='heli')-(a[0]==='heli'));const seen=new Set();return callList.L=L.filter(q=>!seen.has(q[1])&&seen.add(q[1]))}
Object.assign(Play.prototype,{
  // where it comes to: the extraction point, or where you stand when the map has none
  callHere(){const p=this.p,x=this.exit0||this.exit;return x?Math.hypot(x.x-p.x,x.z-p.z)<CALLR:true},
  callable(){return this.peace&&this.state==='run'&&!this.p.dead&&!this.p.ride&&!this.uav&&!this.map},
  callKey(){if(this.radio){this.radio=null;return}if(this.p.ride?.lift)return;if(this.lift||this.callT!==undefined){this.sendAway();return}if(!this.callHere()){const x=this.exit;this.say('Go to the extraction point to call a vehicle. It is '+Math.round(Math.hypot(x.x-this.p.x,x.z-this.p.z))+' m away',2.6);return}const L=callList();this.radio={i:Math.max(0,L.findIndex(q=>q[0]===(this.callV||this.exit?.via||'heli')))};this.fx('beep',{v:.4})},
  callMove(d){const n=callList().length;this.radio.i=(this.radio.i+d+n)%n;this.fx('beep',{v:.2})},
  callGo(v){callList();const p=this.p,w=this.w,k=v||callList()[this.radio.i][0];this.radio=null;if(this.exit0)this.exit=this.exit0;else if(this.exit)this.exit0=this.exit;else this.exit={t:'exit',x:p.x+Math.sin(p.h)*16,z:p.z+Math.cos(p.h)*16,y:0,r:0};this.callV=k;this.noLift=false;this.cand=null;this.lift=null;if(onWheels(k)&&!w.nav2){this.say('One moment');w.bake(true)}this.callT=onWheels(k)?.6:1.6;this.fx('beep',{v:.6,rate:.8});this.say(capName(VIA[k].n)+' called. It is on its way',3)},
  sendAway(){const L=this.lift;if(!L){this.callT=undefined;this.callV=null;this.say('Called off',1.6);return}if(L.ph==='out')return;this.driveOff(L);this.say(capName(VIA[L.via].n)+' is leaving',2.4);this.fx('beep',{v:.5})},
  // off it goes, with you or without
  driveOff(L){const w=this.w;L.ph='out';L.t0=0;const l=Math.hypot(L.x,L.z)||1,q=Math.hypot(L.x,L.z)<12?[Math.sin(L.h),Math.cos(L.h)]:[L.x/l,L.z/l];L.away=[lerp(Math.sin(L.h),q[0],.6),lerp(Math.cos(L.h),q[1],.6)];if(onWheels(L.via)){const n=w.nav;w.nav=w.nav2||n;L.path=w.path(L.x,L.z,...L.pts[0]);w.nav=n;L.pts=[[L.x,L.z],L.pts[0]];L.wp=1;L.wait=-1}},
  callStep(dt){const L=this.lift,p=this.p;if(L){if(!this.rovers.includes(L)){this.lift=null;this.callT=undefined;this.callV=null;this.say('The vehicle is destroyed. You can call another one',3);return}
      if(L.ph==='out'){const d=Math.hypot(L.x-p.x,L.z-p.z),on=p.ride===L;if(on&&(L.t0>16||onWheels(L.via)&&!L.path?.length&&L.t0>3)){this.backHere(L);return}if(!on&&(d>420||L.t0>45||onWheels(L.via)&&(!L.path?.length&&L.t0>4)))this.dropLift(L)}return}
    if(this.callT!==undefined){this.liftStep(dt);if(this.noLift){this.noLift=false;this.callT=undefined;this.callV=null}}},
  dropLift(L){this.rovers=this.rovers.filter(r=>r!==L);this.w.ex=this.w.ex.filter(e=>e!==L.b);this.lift=null;this.callT=undefined;this.callV=null},
  // a flight in free walk ends where it began
  backHere(L){const p=this.p,w=this.w,x=this.exit0||this.exit||{x:0,z:0};p.ride=null;L.b._noSee=false;p.x=x.x+3;p.z=x.z+3;p.y=w.floor(p.x,p.z,w.h(p.x,p.z)+.6);p.vy=0;p.wx=p.wz=0;this.dropLift(L);this.say('You are back at the extraction point',3)}
});
{const P=Play.prototype,{via,step,nearThing,board}=P;
  P.via=function(){return this.peace?this.callV||null:via.call(this)};
  P.step=function(dt){step.call(this,dt);if(this.peace)this.callStep(dt)};
  P.board=function(L){if(!this.peace)return board.call(this,L);board.call(this,L);this.driveOff(L)};
  P.nearThing=function(){const n=nearThing.call(this);if(n||!this.callable()||this.lift||this.callT!==undefined||this.radio||!this.exit)return n;const x=this.exit;return Math.hypot(x.x-this.p.x,x.z-this.p.z)<9?{text:'Call a vehicle',go:()=>this.callKey()}:null}}
{const A=App.prototype,{pkey,mdown,hud}=A;
  A.pkey=function(e){const P=this.play;if(P&&P.peace&&!this.paused&&!e.ctrlKey&&!e.metaKey){if(e.code==='KeyK'&&!e.repeat&&(P.callable()||P.radio)){P.callKey();return}
      if(P.radio){const c=e.code,L=callList();if(c==='ArrowUp'||c==='KeyQ'){P.callMove(-1);e.preventDefault();return}if(c==='ArrowDown'){P.callMove(1);e.preventDefault();return}if(e.repeat)return;if(c==='KeyE'||c==='Enter'||c==='KeyF'){P.callGo();e.preventDefault();return}if(c==='Escape'){P.radio=null;return}if(/^Digit[1-9]$/.test(c)){const q=L[+c[5]-1];if(q)P.callGo(q[0]);return}}}return pkey.call(this,e)};
  A.mdown=function(e){const P=this.play;if(P?.radio&&!this.paused&&e.button===0&&(document.pointerLockElement||this.free)){e.preventDefault();P.callGo();return}return mdown.call(this,e)};
  addEventListener('wheel',e=>{const P=window.perimeter?.play;if(P?.radio&&!window.perimeter.paused){P.callMove(e.deltaY>0?1:-1);e.stopImmediatePropagation();e.preventDefault()}},{capture:true,passive:false});
  // a small box at the side: what K does now, or the list to choose from
  A.hud=function(){hud.call(this);const P=this.play,b=$('callbox');if(!b||!P)return;let s='';const L=P.lift;if(P.peace&&P.state==='run'&&!P.map&&!P.uav&&!P.p.ride)s=P.radio?'r'+P.radio.i:L?L.ph+L.via+(L.ph==='in'?Math.round(Math.hypot(L.x-L.at.x,L.z-L.at.z)/10):''):P.callT!==undefined?'c':P.callHere()&&P.exit?'k':'';if(s===this.cbK)return;this.cbK=s;b.hidden=!s;if(!s)return;const K=(t,k='K')=>el('div',{cls:'cbk'},el('b',{textContent:k}),t);
    if(P.radio){const A_=callList(),i=P.radio.i,n=A_.length,W=9,a=clamp(i-4,0,Math.max(0,n-W));b.replaceChildren(el('h4',{textContent:'Call a vehicle'}),...A_.slice(a,a+W).map((q,j)=>el('div',{cls:'cbr'+(a+j===i?' on':'')},el('b',{textContent:a+j<9?String(a+j+1):''}),el('span',{textContent:q[1]}),el('i',{textContent:q[2]?'flies':'drives'}))),el('p',{textContent:'Wheel or arrows choose, E or left click calls, K closes.'}));return}
    if(L)b.replaceChildren(el('h4',{textContent:capName(VIA[L.via].n)+(L.ph==='in'?Math.hypot(L.x-L.at.x,L.z-L.at.z)<15?' is landing'.replace('landing',onWheels(L.via)?'here':'landing'):' is coming, '+Math.round(Math.hypot(L.x-L.at.x,L.z-L.at.z)/10)*10+' m':L.ph==='wait'?' is waiting':' is leaving')}),...(L.ph==='out'?[]:[K('Send it away')]));else b.replaceChildren(K(s==='c'?'Call it off':'Call a vehicle'))}}
