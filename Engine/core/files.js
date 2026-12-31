"use strict";
// FILES: one way to read any file of the project.
// Online it is fetched. Opened from a folder (file://) a browser refuses that, so the copies in
// offline/files.js are used. In an exported game everything is already inside the page.

window.FILES=window.FILES||{};
const STANDALONE=!!window.FILES['sounds/sounds.json'],ONDISK=location.protocol==='file:'&&!STANDALONE;
let packing=null;
const unpacked=()=>packing||(packing=new Promise((ok,no)=>{const s=document.createElement('script');s.src='offline/files.js';s.onload=ok;s.onerror=()=>no(Error('offline/files.js is missing'));document.head.append(s)}));
async function getFile(path){
  if(ONDISK)await unpacked();
  const v=window.FILES[path];
  if(v instanceof Blob)return v;
  if(v!==undefined){if(!v.startsWith('data:'))return new Blob([v]);const i=v.indexOf(','),b=atob(v.slice(i+1)),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return new Blob([u],{type:v.slice(5,v.indexOf(';'))})}
  if(STANDALONE)throw Error(path+' is not part of this exported game');
  for(let n=0;;n++)try{const r=await fetch(path.endsWith('.js')?'../Engine/'+path.replace(/^engine\//,'core/'):path);if(!r.ok)throw Error(path+' did not load ('+r.status+')');return await r.blob()}catch(e){if(n>1)throw e;await new Promise(r=>setTimeout(r,400*(n+1)))}
}
const getText=async p=>(await getFile(p)).text();
// the page as it was delivered, kept for the export
const PAGE=[...document.body.children].filter(e=>!['SCRIPT','STYLE','LINK','NOSCRIPT'].includes(e.tagName)).map(e=>e.outerHTML).join('\n');
// a browser does not use a picture from a folder as a cut-out shape either
if(ONDISK)unpacked().then(()=>{for(const[k,f]of[['--sil','health-shape'],['--guns','weapon-icons']])document.documentElement.style.setProperty(k,`url("${window.FILES[`interface/${f}.webp`]}")`)}).catch(()=>{});
