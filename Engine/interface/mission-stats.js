"use strict";
// WHAT YOU DID IN A MISSION is counted while you play, kept in saved games, and shown when it is over: steps, the way you walked, shots and how many of them hit, shots in the head, what you took yourself. The next mission
// begins only when you press its button
{const P=Play2.prototype,{step,shoot,hitMark}=P;
  P.step=function(dt){const p=this.p,b=Math.floor((p.bob||0)/Math.PI),hp=p.hp,r=step.call(this,dt);if(!p.ride&&!this.uav&&!this.zip&&!p.dead&&p.spd>.4&&p.spd<14){const n=Math.floor((p.bob||0)/Math.PI)-b;if(n>0&&n<4)this.steps=(this.steps||0)+n;this.walked=(this.walked||0)+p.spd*dt}if(p.hp<hp)this.hurtN=(this.hurtN||0)+hp-Math.max(0,p.hp);return r};
  // one pull of the trigger counts once, also with a shotgun
  P.shoot=function(...a){const p=this.p,g=p.gun,n=p.ammo[g],G=GUNS[g]||{};this.stOn=!G.cam&&!G.bomb;this.stHit=this.stHead=0;try{return shoot.apply(this,a)}finally{if(this.stOn&&p.ammo[g]<n){this.shotsN=(this.shotsN||0)+1;if(this.stHit)this.hitsN=(this.hitsN||0)+1;if(this.stHead)this.headN=(this.headN||0)+1}this.stOn=0}};
  if(hitMark)P.hitMark=function(t,head,...a){if(this.stOn){this.stHit=1;if(head)this.stHead=1}return hitMark.call(this,t,head,...a)}}
const missionStats=P=>{const n=v=>Math.round(v||0).toLocaleString('en-US'),T=Math.floor(P.time),h=Math.floor(T/3600),m=Math.floor(T/60)%60,s=String(T%60).padStart(2,'0'),sh=P.shotsN||0,w=P.walked||0,J=P.objs||[],L=[['Time',h?h+':'+String(m).padStart(2,'0')+':'+s:m+':'+s],['Steps',n(P.steps)],['Distance walked',w<1000?n(w)+' m':(w/1000).toFixed(2)+' km'],
    ...(J.length?[['Tasks done',J.filter(j=>j.done).length+' of '+J.length]]:[]),['Soldiers down',P.kills+' of '+(P.men??P.guards.length)],['Shots fired',n(sh)],['Hits',sh?Math.round((P.hitsN||0)/sh*100)+' %':'-'],['Headshots',n(P.headN)],['Alarms raised',n(P.raised)],['Damage taken',n(P.hurtN)],...(P.wrecks?[['Vehicles destroyed',n(P.wrecks)]]:[])],
    B=P.state==='won'?[P.raised?0:'No alarm was raised',P.hurtN?0:'Nobody hurt you',sh&&!P.kills||!sh?'Nobody was shot':0].filter(Boolean):[];
  return el('div',{cls:'msts'},...L.map(([a,b])=>el('div',{},el('b',{textContent:b}),el('span',{textContent:a}))),B.length?el('p',{textContent:B.join('.  ')+'.'}):null)};
