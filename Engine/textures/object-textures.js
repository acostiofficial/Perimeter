"use strict";
// OTHER TEXTURES ON SINGLE THINGS: a building, a vehicle, a lamp or a crate can wear another surface than the one its model was made with.
// Object: tx {from: [to, own, more]}, from and to are numbers of surfaces (to -1: unchanged), more: turned-textures.js, own 1: with the colours of the picture, 0: in the colour the part had.
// Mission: M.txt {type: the same}, for all things of one type. Surfaces 24 to 31 are pictures you added yourself (M.tex, textures/own-textures.js).
// A changed model is a copy with other surface numbers in its points; it is made the first time it is drawn

const XTRA=24,XMAX=32,TXN=37,
  // special surfaces of the models and the picture they are made from
  TXBASE={24:0,25:0,26:0,27:0,28:0,29:0,30:0,31:12,32:13,33:9,34:10,35:10,36:13},
  TXSPEC={24:'patched green paint',25:'desert camouflage paint',26:'jet paint, blue',27:'jet paint, grey',28:'jet paint, light',29:'dark camouflage paint',30:'worn green paint',31:'gun wood',32:'gun steel',33:'uniform cloth',34:'canvas',35:'flag cloth',36:'line'},
  // the natural colour of each surface, for "colours of the texture"
  TXCOL=[0x9a9d95,0xc9c1a8,0xa3a39b,0x9b744d,0x7d868a,0x8b9894,0x6f5c50,0x918c83,0x5f4a36,0x74794f,0x7e8060,0xb98d70,0x2a2a29,0x3c3f41,0x93a064,0x8b6f50,0xb3ac9d,0x67696a,0xc59d68,0xeef2f5,0x6f8040,0x4e6044,0x7f8f50,0xa59069];
const txBase=i=>TXBASE[i]??i,TXOWN=186;// 186: a grey that leaves the colours of an added picture as they are
function txMap(d){if(!d||typeof d!=='object')return null;const o={};let n=0;for(const k of Object.keys(d)){const i=+k,v=d[k];if(!Number.isInteger(i)||i<0||i>=TXN||!Array.isArray(v))continue;const t=+v[0];if(!Number.isInteger(t)||t<-1||t>=XMAX)continue;const x=txExtra(v[2]);o[i]=x?[t,v[1]?1:0,x]:[t,v[1]?1:0];n++}return n?o:null}
{const P=packObj,Q=readObj,T=toFile,F=fromFile;
  packObj=o=>{const q=P(o);if(o.tx)q.textures=o.tx;return q};
  readObj=o=>{const q=Q(o),t=txMap(o.textures);if(t)q.tx=t;return q};
  toFile=function(M){const o=T(M);if(M.txt&&Object.keys(M.txt).length)o.typeTextures=M.txt;return o};
  fromFile=function(d){const M=F(d),t=d.typeTextures;if(t&&typeof t==='object'){const o={};for(const k of Object.keys(t))if(TYPES[k]){const m=txMap(t[k]);if(m)o[k]=m}if(Object.keys(o).length)M.txt=o}return M}}
Object.assign(World.prototype,{
  // what object b wears: null or {k: name of this mix, m: from -> [to, own]}
  swOf(b){const M=this.M,a=M.txt?.[b._tt||b.t],o=b.tx;if(!a&&!o)return null;if(b._sw&&b._swa===a&&b._swo===o&&b._swt===M.tex)return b._sw;const m={...a,...o},L=[];for(const f in m){let[t,w,x]=m[f];if(t>=XTRA&&!M.tex?.[t]){t=-1;w=0;m[f]=[t,w,x]}if((t<0||t===+f)&&!w&&!x){delete m[f];continue}L.push(f+'>'+t+'.'+w+(x?JSON.stringify(x)+(t>=XTRA?M.tex[t].s||'':''):''))}b._swa=a;b._swo=o;b._swt=M.tex;return b._sw=L.length?{k:L.join(),m,T:TYPES[b.t]}:{k:'',m:null}}
});
Object.assign(Renderer.prototype,{
  // an added picture as it is laid into the list: colour with height, slopes. Its mean brightness and size go to the shaders (tsX)
  async extraPics(i,n){const o=this.own?.[i],C=new Uint8ClampedArray(n*n*4).fill(128),H=new Uint8ClampedArray(n*n*4).fill(128),N=new Uint8ClampedArray(n*n*4),q=(i-XTRA)*4,X=this.tsX||(this.tsX=new Float32Array(32).fill(1));for(let k=0;k<N.length;k+=4){N[k]=N[k+1]=128;N[k+2]=190}X.set([.25,.25,.25,1],q);if(!o)return{C,N};const O=await this.ownPics(o,n);this.ownLay({...O,c:O.c||C},new Uint8ClampedArray(C),H,N,n);if(O.c)C.set(O.c);let s=0;const L=this.linT||(this.linT=Float32Array.from({length:256},(_,v)=>Math.pow(v/255,2.2)));for(let k=0;k<C.length;k+=4){s+=L[C[k]]*.21+L[C[k+1]]*.72+L[C[k+2]]*.07;C[k+3]=H[k]}for(let k=3;k<N.length;k+=4)N[k]=0;const m=Math.max(.01,s/(n*n));X.set([m,m,m,o.s||1.5],q);return{C,N}}
});
const extraTop=t=>{let n=XTRA;for(const k in t||{})if(+k>=n)n=+k+1;return n>XTRA?XMAX:XTRA};
// which surfaces a type has: [{id, part: share of its area, col: mean colour as the shader reads it, pk}], the largest first
function surfacesOf(R,id){const t=need(id);if(t.sfc)return t.sfc;const gl=R.gl,A=new Map();let sum=0;for(const m of[t.mesh,t.roof,t.fol]){if(!m||!m.n||!m.vb)continue;const b=new Uint8Array(m.n*36),F=new Float32Array(b.buffer);gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.getBufferSubData(gl.ARRAY_BUFFER,0,b);for(let i=0;i+2<m.n;i+=3){const a=b[i*36+35];if(!a)continue;const p=i*9,ux=F[p+9]-F[p],uy=F[p+10]-F[p+1],uz=F[p+11]-F[p+2],vx=F[p+18]-F[p],vy=F[p+19]-F[p+1],vz=F[p+20]-F[p+2],w=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2,k=(m.pk||a-1>39&&m.mat===5?'t'+((a-1&63)-40):a-1&63);let e=A.get(k);if(!e)A.set(k,e={id:k,part:0,col:[0,0,0]});e.part+=w;sum+=w;for(let c=0;c<3;c++)e.col[c]+=Math.pow(b[i*36+32+c]/255,2.2)*w}}
  const L=[...A.values()].map(e=>({id:e.id,part:e.part/sum,col:e.col.map(c=>c/Math.max(e.part,1e-9))})).filter(e=>e.part>.002).sort((a,b)=>b.part-a.part);return t.sfc=L}
