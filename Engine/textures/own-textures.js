"use strict";
// YOUR OWN TEXTURES: pictures you upload in place of one of the 24 surfaces (interface/texture-room.js). They are kept in the mission, so they travel with
// it into the game and into every export. Mission file: textures {number: {name, c: colour, n: slopes, h: height, r: roughness}}, each a picture as text.
// Slopes point down the picture, as in textures/*/normal.webp; a normal map made for OpenGL is turned over while it is uploaded

const OTSIZE=512,OTMAX=3.2e6,OTKEYS=['c','n','h','r'];
function texClean(d){if(!d||typeof d!=='object')return null;const o={};let sum=0;for(const k of Object.keys(d)){const i=+k,q=d[k];if(!Number.isInteger(i)||i<0||i>=32||!q||typeof q!=='object')continue;const e={name:String(q.name||'').slice(0,60)};for(const f of OTKEYS)if(typeof q[f]==='string'&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(q[f])&&q[f].length<9e5){e[f]=q[f];sum+=q[f].length}if(i>23&&+q.s>=.05&&+q.s<=20)e.s=+q.s;if(i<24&&Number.isInteger(q.f)&&q.f>23&&q.f<32)e.f=q.f;if(OTKEYS.some(f=>e[f]))o[i]=e}return Object.keys(o).length&&sum<OTMAX*1.3?o:null}
const texWeight=t=>{let s=0;for(const k in t||{})for(const f of OTKEYS)s+=(t[k][f]||'').length;return s};
const picOf=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('This picture cannot be read'));i.src=src});
const pixelsAt=(im,n)=>{const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,0,0,n,n);return x.getImageData(0,0,n,n).data};
{const T=toFile,F=fromFile;toFile=function(M){const o=T(M);if(M.tex)o.textures=M.tex;return o};fromFile=function(d){const M=F(d),t=texClean(d.textures);if(t)M.tex=t;return M}}
Object.assign(Renderer.prototype,{
  // the pictures of one own surface at the size of this level, ready to be laid over the ones of the game
  async ownPics(o,n){const O={};for(const f of OTKEYS)if(o[f])try{O[f]=pixelsAt(await picOf(o[f]),n)}catch(e){console.warn(e)}return O},
  // C: colour and height, N: slopes, shine and metal of surface i as the game has them. Brightness stays as it was, because models colour their surfaces themselves
  ownLay(O,C,H,N,n){if(O.c){let a=0,b=0;for(let k=0;k<C.length;k+=4){a+=C[k]*.3+C[k+1]*.59+C[k+2]*.11;b+=O.c[k]*.3+O.c[k+1]*.59+O.c[k+2]*.11}const m=clamp(a/Math.max(1,b),.35,2.6);for(let k=0;k<C.length;k+=4)for(let j=0;j<3;j++)C[k+j]=Math.min(255,O.c[k+j]*m)}
    if(O.h||O.c)for(let k=0;k<H.length;k+=4){const v=O.h?O.h[k]:O.c[k]*.3+O.c[k+1]*.59+O.c[k+2]*.11;H[k]=H[k+1]=H[k+2]=v}
    if(O.n)for(let k=0;k<N.length;k+=4){N[k]=O.n[k];N[k+1]=O.n[k+1]}else if(O.h||O.c){const at=(x,y)=>H[(((y+n)%n)*n+(x+n)%n)*4],s=n/128*(O.h?1.5:.8);for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){N[k]=clamp(127.5-(at(x+1,y)-at(x-1,y))*s,0,255);N[k+1]=clamp(127.5-(at(x,y+1)-at(x,y-1))*s,0,255)}}
    if(O.r)for(let k=0;k<N.length;k+=4)N[k+2]=Math.max(18,O.r[k])},
  // the grass on the ground has a finer picture of its own
  ownGround(O,n){const gl=this.gl,A=gl.TEXTURE_2D_ARRAY,t=this.grdT;if(!t||!O.c)return;gl.bindTexture(A,t);gl.texSubImage3D(A,0,0,0,0,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(O.c.buffer));gl.generateMipmap(A);this.grOwn=true}
});
{const W=App.prototype,{open}=W;
  // another mission can have other pictures: they are put on in the background
  W.texSync=function(){const R=this.R,mt_=R.noOwn?null:this.M.tex,k=mt_?texWeight(this.M.tex)+Object.keys(this.M.tex).map(i=>i+(this.M.tex[i].name||'')+OTKEYS.map(f=>(this.M.tex[i][f]||'').length).join('.')).join():'';if(k===(R.ownK||''))return;R.ownK=k;R.own=mt_||null;const go=()=>{const d=R.texDir||TEXTURES[0][1];R.texJob=(R.texJob||0)+1;R.texNew='';const job=this.txJ=(this.txJ||0)+1;(async()=>{try{if(R.grOwn&&!R.own?.[14]){const old=R.grdT;await R.groundPics();if(old)R.gl.deleteTexture(old);R.grOwn=false}await R.textures(R.texNew||d);if(job===this.txJ){this.busy=2;this.pf=null;this.gd?.()}}catch(e){console.warn(e)}})()};if(R.tA)go();else setTimeout(go,900)};
  W.open=function(...a){const r=open.apply(this,a);try{this.texSync()}catch(e){console.warn(e)}return r}}
