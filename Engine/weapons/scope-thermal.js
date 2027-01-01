"use strict";
// THERMAL IN EACH SCOPE. On the start, att {weapon: {h: {scope: kind}}}: nothing: like the mission says (Player start), 0 no thermal, 1 to 6 only this kind (THERM), 9 all kinds, J changes them.
// Mission file: weaponSetup {weapon: {thermal: {scope: 'none' | 'all' | 'white hot' ..}}}. A scope with its own thermal has it switched on when you look through it; N switches it off and on, and it stays as you left it
const HEATNAMES=['none',...THERM.slice(1).map(n=>n.toLowerCase())],heatClean=h=>{const o={};if(h&&typeof h==='object')for(const s of SCOPES){const v=h[s.id];if(v===9||Number.isInteger(v)&&v>=0&&v<THERM.length)o[s.id]=v}return Object.keys(o).length?o:null},
  heatOut=h=>Object.fromEntries(Object.entries(h).map(([k,v])=>[k,v===9?'all':HEATNAMES[v]])),heatIn=d=>{if(!d||typeof d!=='object')return null;const o={};for(const k in d){const i=d[k]==='all'?9:HEATNAMES.indexOf(d[k]);if(i>=0)o[k]=i}return heatClean(o)};
// sky, ground and a warm soldier in each kind of picture, for the Builder. The numbers follow warm() in materials/shaders.js
const HEATPIC=[null,['#121312','#3e4041','#ebf2f7'],['#e2e2dd','#b7b7b4','#111110'],['#05004c','#1e00ab','#ffffd8'],['#00008f','#003ce6','#ff2a14'],['#161616','#4f4f4f','#fcb536'],['#0e1314','#304144','#6b4a2e','#ffa829']];
{const P=Play.prototype;
  // what the scope before your eye has of its own; undefined: like the mission says. The binoculars always follow the mission
  P.heatOwn=function(){const p=this.p;return p.b01>.55?undefined:this.att_?.[p.gun]?.h?.[this.scopeId()]};
  P.heatScope=function(){const h=this.heatOwn();return h===undefined?!!this.kit_?.ts:h>0};
  P.heatKey=function(){return this.optic()!==2?'':this.heatOwn()===undefined?'mission':this.p.gun+' '+this.scopeId()};
  // the picture in the scope now: 0 clear glass. Each scope with its own thermal remembers how you left it
  Object.defineProperty(P,'oth',{configurable:true,get(){const k=this.heatKey();if(!k)return 0;const v=this.othS?.[k];if(v!==undefined)return v;const h=this.heatOwn();return h===undefined?0:h===9?1:h},set(v){const k=this.heatKey();if(k)(this.othS||(this.othS={}))[k]=v}});
  const heatTo=(G,v)=>{G.oth=v;if(v)(G.othL||(G.othL={}))[G.heatKey()]=v;G.fx('beep',{v:.35});G.say(v?'Thermal scope: '+THERM[v].toLowerCase():'Clear glass',1.4)},one=h=>h>0&&h<9;
  const{visNext,goggles,nextScope}=P;
  P.visNext=function(d=1){if(this.p.dead||this.map||this.state!=='run'||this.optic()!==2)return visNext.call(this,d);const h=this.heatOwn(),n=THERM.length;heatTo(this,one(h)?this.oth?0:h:(this.oth+d+n)%n)};
  P.goggles=function(){if(this.optic()!==2||this.nvOn)return goggles.call(this);const h=this.heatOwn();heatTo(this,this.oth?0:one(h)?h:this.othL?.[this.heatKey()]||(h===undefined?this.heatKinds()[0]:1))};
  P.heatSays=function(){const h=this.heatOwn();return!h?'':h===9?', thermal':', thermal '+HEATNAMES[h]}}
// the list in the Builder: one line for each scope
const heatRows=(s,t,S,keep)=>{const L=t.x?[S]:SCOPES.filter(q=>!q.pip&&!q.none),sel={},set=(id,v)=>{const h={...(t.h||{})};if(v==='')delete h[id];else h[id]=+v;const c=heatClean(h);if(c)t.h=c;else delete t.h},O=[['','Like the mission ('+(s.ts?'all 6 kinds':'no thermal')+')'],['0','No thermal'],['9','All 6 kinds, T changes them'],...THERM.slice(1).map((n,i)=>[String(i+1),'Only '+n.toLowerCase()])];
  return[el('h3',{textContent:t.x?'Thermal in this scope':'Thermal in each scope'}),el('div',{cls:'thrs'},...L.map(q=>el('label',{cls:'thr'},el('span',{textContent:q.name+(q===S&&!t.x?' (on the weapon at the start)':'')}),sel[q.id]=el('select',{'aria-label':'Thermal in '+q.name,on:{change:e=>{set(q.id,e.target.value);keep()}}},...O.map(([v,n])=>el('option',{value:v,textContent:n,selected:v===String(t.h?.[q.id]??'')})))))),
    t.x?null:el('div',{cls:'row'},btn('Give all scopes the same as '+S.name,()=>{const v=String(t.h?.[S.id]??'');for(const q of L){set(q.id,v);sel[q.id].value=v}keep()})),el('p',{textContent:'It is on when you look through the scope. N switches it off and on. A scope with thermal is a thermal device with a red laser: Y switches the laser on, and the cross goes away.'})].filter(Boolean)};
