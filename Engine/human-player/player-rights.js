"use strict";
// WHAT THE PLAYER MAY DO, chosen in the Builder with the weapons (Player start). On the start: may [..]: extra keys that are off unless they are chosen; tk [..]: the kinds of thermal picture the character has (numbers of THERM), without it all six.
// Mission file: playerMay ['alarm','view','hand'], thermalKinds ['white hot', ..]. While you only walk around (Walk here) every key works
const MAYKEYS=[['alarm','Start and stop the alarm anywhere (O)'],['view','See himself from behind (V)'],['hand','Change the hand that holds the weapon (H)']],mayClean=a=>{const L=Array.isArray(a)?MAYKEYS.map(q=>q[0]).filter(k=>a.includes(k)):[];return L.length?L:null},
  kindsClean=a=>{const L=Array.isArray(a)?[...new Set(a)].filter(k=>Number.isInteger(k)&&k>0&&k<THERM.length).sort((x,y)=>x-y):[];return L.length&&L.length<THERM.length-1?L:null},allKinds=()=>THERM.slice(1).map((_,i)=>i+1);
{const F=packObj,D=readObj;packObj=function(o){const q=F(o);if(o.t==='start'){const m=mayClean(o.may),k=kindsClean(o.tk);if(m)q.playerMay=m;if(k)q.thermalKinds=k.map(i=>HEATNAMES[i])}return q};
  readObj=function(d){const o=D(d);if(o?.t==='start'){const m=mayClean(d.playerMay),k=kindsClean(Array.isArray(d.thermalKinds)?d.thermalKinds.map(n=>HEATNAMES.indexOf(n)):null);if(m)o.may=m;if(k)o.tk=k}return o}}
{const P=Play.prototype,{visNext}=P;
  P.may=function(k){return!!this.peace||!!mayClean(this.kit_?.may)?.includes(k)};
  P.heatKinds=function(){return kindsClean(this.kit_?.tk)||allKinds()};
  // T goes only through the kinds the character has. A scope with a thermal of its own keeps what was chosen for it
  P.visNext=function(d=1){if(this.p.dead||this.map||this.state!=='run')return;const L=[0,...this.heatKinds()],next=v=>L[(Math.max(0,L.indexOf(v))+d+L.length)%L.length],U=this.uav,o=this.optic();
    if(U&&!this.nanoHand(U)){U.tv=next(U.tv||0);if(U.tv)U.nv=true;this.fx('beep',{v:.4});return}
    if(o===2&&this.heatOwn()===undefined){const v=this.oth=next(this.oth);if(v)(this.othL||(this.othL={}))[this.heatKey()]=v;this.fx('beep',{v:.35});this.say(v?'Thermal scope: '+THERM[v].toLowerCase():'Clear glass',1.4);return}
    if(o||!this.heatGog())return visNext.call(this,d);if(!this.nvOn)this.goggles();this.vis=next(this.vis);this.fx('beep',{v:.35});this.say(this.vis?'Thermal: '+THERM[this.vis].toLowerCase():'Night vision',1.4)}}
{const A=App.prototype,{pkey,kitRows}=A;
  A.pkey=function(e){const P=this.play;if(P&&!this.paused&&P.state==='run'){if(e.code==='KeyO'&&!P.may('alarm')&&P.p.gun!=='cam')return;const foot=!P.map&&!P.uav&&!P.p.ride&&!P.zip;if(foot&&(e.code==='KeyV'&&!P.may('view')||e.code==='KeyH'&&!P.may('hand')))return}return pkey.call(this,e)};
  // the rows under the weapons
  A.kitRows=function(s,done,...a){const R=kitRows.call(this,s,done,...a),out=[],keep=(k,v)=>{if(v)s[k]=v;else delete s[k];this.commit();done()};
    if(s.tg!==false||s.ts){const on=kindsClean(s.tk)||allKinds();out.push(el('div',{cls:'fld'},el('span',{textContent:'Kinds of thermal picture the character can use'}),el('div',{cls:'kita'},...allKinds().map(i=>btn(THERM[i],()=>{const n=on.includes(i)?on.filter(k=>k!==i):[...on,i];if(!n.length){this.toast('At least one kind has to stay. Without any: take the thermal goggles away');return}keep('tk',kindsClean(n))},{cls:'chip','aria-pressed':String(on.includes(i))})),on.length<allKinds().length?btn('All',()=>keep('tk',null),{cls:'chip'}):null)))}
    const at=R.findIndex(n=>/^Thermal goggles/.test(n?.textContent||''));if(at<0)R.push(...out);else R.splice(at+1,0,...out);
    const m=mayClean(s.may)||[],k=el('div',{cls:'fld'},el('span',{textContent:'Extra keys in the mission'}),...MAYKEYS.map(([id,t])=>el('label',{cls:'row kitc'},el('input',{type:'checkbox',checked:m.includes(id),on:{change:e=>keep('may',mayClean(e.target.checked?[...m,id]:m.filter(q=>q!==id)))}}),el('span',{cls:'grow',textContent:t}))));let j=R.findIndex(n=>/^Thermal in the binoculars/.test(n?.textContent||''));if(j<0)R.push(k);else R.splice(j+1,0,k);return R}}
