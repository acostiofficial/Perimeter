"use strict";
// FILES: one way to read any file of the project.
// Online it is fetched. Opened from a folder (file://) a browser refuses that, so the copies in
// offline/files.js are used. In an exported game everything is already inside the page.

window.FILES=window.FILES||{};
const STANDALONE=!!window.FILES['sounds/sounds.json'],ONDISK=location.protocol==='file:'&&!STANDALONE;
let packing=null;
const unpacked=()=>packing||(packing=new Promise((ok,no)=>{const s=document.createElement('script');s.src='offline/files.js';s.onload=ok;s.onerror=()=>no(Error('offline/files.js is missing'));document.head.append(s)}));
// MANY FILES IN ONE: Data/sounds.pack has all sounds, Data/music.pack your songs (made in the Builder, sounds/music-pack.js). "PMPACK", the length of the list (4 bytes, the smallest first), the list {name: [from, length, kind]}, and then
// one file after the other. It is fetched once, and each file is a slice of it. Where there is no such file, the single files in the folders sounds and music are read as before. Data/tools/pack-sounds.py takes it apart and puts it together
const PACKED={at:{},
  async read(b){const h=await b.slice(0,10).arrayBuffer(),v=new DataView(h);if(b.size<10||String.fromCharCode(...new Uint8Array(h,0,6))!=='PMPACK')throw Error('not a pack');const n=v.getUint32(6,true),f=JSON.parse(await b.slice(10,10+n).text());for(const k in f)if(10+n+f[k][0]+f[k][1]>b.size)throw Error('the pack is not complete');return{b,off:10+n,f}},
  open(d){return this.at[d]||(this.at[d]=(async()=>{for(let i=0;i<2;i++)try{const r=await fetch(d+'.pack');if(!r.ok)return null;return await this.read(await r.blob())}catch(e){if(i)console.warn(d+'.pack',e);else await new Promise(r=>setTimeout(r,250))}return null})())},
  cut:(q,n)=>{const e=q.f[n];return q.b.slice(q.off+e[0],q.off+e[0]+e[1],e[2])},
  async get(path){const i=path.indexOf('/'),d=path.slice(0,i),n=path.slice(i+1);if(d!=='sounds'&&d!=='music')return null;const q=await this.open(d);return q&&Object.hasOwn(q.f,n)?this.cut(q,n):null},
  // bytes of a pack taken apart: [name, bytes]
  async all(u){const q=await this.read(new Blob([u])),L=[];for(const n in q.f)L.push([n,new Uint8Array(await this.cut(q,n).arrayBuffer())]);return L},
  kind:n=>({mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',m4a:'audio/mp4',aac:'audio/aac',flac:'audio/flac',weba:'audio/webm',json:'application/json',txt:'text/plain'}[n.split('.').pop().toLowerCase()]||'application/octet-stream'),
  // F: name -> Blob
  make(F){const f={};let a=0;for(const[n,b]of F){f[n]=[a,b.size,this.kind(n)];a+=b.size}const j=new TextEncoder().encode(JSON.stringify(f)),h=new Uint8Array(10);h.set([80,77,80,65,67,75]);new DataView(h.buffer).setUint32(6,j.length,true);return new Blob([h,j,...F.values()],{type:'application/octet-stream'})},
  // in the browser every song is a file of its own, fetched when it is its turn (interface/web-game.js)
  async song(path){const W=window.perimeterWeb,S=W?.songs;if(!S||!path.startsWith('music/'))return null;const n=path.slice(6);if(n==='list.json')return new Blob([JSON.stringify(S.list)]);const e=Object.hasOwn(S.files,n)&&S.files[n];if(!e)return null;const P=[];for(let i=0;i<e[1];i++){const r=await fetch('music-'+e[0]+'-'+i+'.bin?v='+W.v);if(!r.ok)throw Error(n+' did not load');P.push(await r.blob())}return new Blob(P,{type:e[2]})}};
async function getFile(path){
  {const s=await PACKED.song(path);if(s)return s}
  if(ONDISK)await unpacked();
  const v=window.FILES[path];
  if(v instanceof Blob)return v;
  if(v!==undefined){if(!v.startsWith('data:'))return new Blob([v]);const i=v.indexOf(','),b=atob(v.slice(i+1)),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return new Blob([u],{type:v.slice(5,v.indexOf(';'))})}
  if(STANDALONE)throw Error(path+' is not part of this exported game');
  {const p=ONDISK?null:await PACKED.get(path);if(p)return p}
  for(let n=0;;n++)try{const r=await fetch(path.endsWith('.js')?'../Engine/'+path.replace(/^engine\//,'core/'):path);if(!r.ok)throw Error(path+' did not load ('+r.status+')');return await r.blob()}catch(e){if(n>1)throw e;await new Promise(r=>setTimeout(r,400*(n+1)))}
}
const getText=async p=>(await getFile(p)).text();
// the page as it was delivered, kept for the export
const PAGE=[...document.body.children].filter(e=>!['SCRIPT','STYLE','LINK','NOSCRIPT'].includes(e.tagName)).map(e=>e.outerHTML).join('\n');
// a browser does not use a picture from a folder as a cut-out shape either
if(ONDISK)unpacked().then(()=>{for(const[k,f]of[['--sil','health-shape'],['--guns','weapon-icons']])document.documentElement.style.setProperty(k,`url("${window.FILES[`interface/${f}.webp`]}")`)}).catch(()=>{});
