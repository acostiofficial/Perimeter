"use strict";
// PAGE PARTS: buttons, choices and what this browser remembers

const $=i=>document.getElementById(i);
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a){if(k==='on')for(const n in a.on)e.addEventListener(n,a.on[n]);else if(k==='cls')e.className=a[k];else if(k in e&&k!=='list')e[k]=a[k];else e.setAttribute(k,a[k])}for(const x of c)if(x!=null)e.append(x);return e};
const btn=(s,fn,a={})=>el('button',{textContent:s,...a,on:{click:fn}});
const segs=(opts,cur,fn)=>el('div',{cls:'seg',role:'group'},...opts.map((o,i)=>btn(o,()=>fn(i),{'aria-pressed':String(i===cur)})));
const TOOLS=['Select','Build','Terrain','Paint','Mission','Roads'],BR=['Raise','Lower','Smooth','Flatten'];
// Missions (m:id) are large and the memory of the page is not. When one does not fit, the old copy goes away, so that it can never come back in place of the new one; the program then has it in its file (Builder/program.js, window.perimeterGiven).
// mt:id is the time of the copy that is really in here
const GAVE=window.perimeterGiven||null,LS={get(k){try{const t=localStorage.getItem('perimeter:'+k);return JSON.parse(t===null&&GAVE&&k.startsWith('m:')?GAVE[k.slice(2)]??null:t)}catch(e){return null}},
  set(k,v){const m=k.startsWith('m:')&&GAVE?k.slice(2):null;let t;try{t=JSON.stringify(v);localStorage.setItem('perimeter:'+k,t);if(m){delete GAVE[m];localStorage.setItem('perimeter:mt:'+m,String(Date.now()))}return true}catch(e){if(m&&t){try{localStorage.removeItem('perimeter:'+k);localStorage.removeItem('perimeter:mt:'+m)}catch(q){}GAVE[m]=t;window.perimeterGpuLog?.('the memory of the page is full: the mission ('+Math.round(t.length/1024)+' KB) is kept in its file only')}return false}},
  del(k){try{localStorage.removeItem('perimeter:'+k);if(k.startsWith('m:')){localStorage.removeItem('perimeter:mt:'+k.slice(2));if(GAVE)delete GAVE[k.slice(2)]}}catch(e){}}};
// a name inside a sentence: small letters, but a type number such as T-80U stays as it is
const lc=n=>/\d/.test(n)?n:n.toLowerCase();
