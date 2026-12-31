"use strict";
// TEXTURES TURNED ON A THING: every surface of an object can be flipped, turned, made larger or smaller, moved and coloured, on all sides or on one side only.
// Entry of a surface: [texture (-1: the one it has), 1 own colours or 0 those of the part, x]. x: a turned to the left (degrees), m 1 mirrored, s size, x y moved
// (parts of a picture), w 1 upright and readable on every side, c colour, f {side: {a m s x y}}. The points of a changed model carry the turn with them
// (attributes 9 and 10), so nothing else in the game has to know about it

const TXSIDE=[['pz','Front'],['nz','Back'],['px','Left'],['nx','Right'],['py','Top'],['ny','Bottom']],TXEYE={px:[-1,1],nz:[-1,1],py:[1,-1]};// how a side is seen from outside: to the right and up, against the axes its picture is laid on with
function txTurned(v){if(!v||typeof v!=='object')return null;const o={},n=(k,a,b,d)=>{const q=+v[k];if(Number.isFinite(q)&&q!==d)o[k]=Math.round(clamp(q,a,b)*1000)/1000};if(v.a)n('a',-1e5,1e5,0);if(o.a!==undefined){o.a=((o.a%360)+360)%360;if(!o.a)delete o.a}if(v.m)o.m=1;n('s',.1,10,1);n('x',-1,1,0);n('y',-1,1,0);return Object.keys(o).length?o:null}
function txExtra(v){if(!v||typeof v!=='object')return null;const o=txTurned(v)||{};if(v.w)o.w=1;if(typeof v.c==='string'&&/^#[0-9a-f]{6}$/i.test(v.c))o.c=v.c.toLowerCase();if(v.f&&typeof v.f==='object'){const f={};for(const[k]of TXSIDE)if(v.f[k]&&typeof v.f[k]==='object')f[k]=txTurned(v.f[k])||{};if(Object.keys(f).length)o.f=f}return Object.keys(o).length?o:null}
// flips and quarter turns as you see them on the thing
const TXFLIP={h:q=>({...q,m:q.m?0:1,a:-(q.a||0)}),v:q=>({...q,m:q.m?0:1,a:180-(q.a||0)}),l:q=>({...q,a:(q.a||0)+90}),r:q=>({...q,a:(q.a||0)-90})};
// the turn as numbers for the points. side: which one, c: its middle in metres, z: width of a picture in metres
function txMatrix(q,side,w,c,z){const[ex,ey]=TXEYE[side]||[1,1],mir=ex*ey<0,s=q.s||1,a=(q.a||0)*Math.PI/180*(w||mir?-1:1),p=q.m?a:-a,C=Math.cos(p)/s,S=Math.sin(p)/s;let M=[C,-S,S,C];if(q.m){M[0]=-M[0];M[2]=-M[2]}const wx=w?ex:1,wy=w?-ey:1;M[0]*=wx;M[2]*=wx;M[1]*=wy;M[3]*=wy;
  const dx=(q.x||0)*z*s*ex,dy=(q.y||0)*z*s*ey,X=c[0]+dx,Y=c[1]+dy;return[...M,c[0]*wx-(M[0]*X+M[1]*Y),c[1]*wy-(M[2]*X+M[3]*Y)]}
Object.assign(Renderer.prototype,{
  // the points of a model as they were made, kept once somebody changes it
  srcOf(m){if(m.srcB&&m.srcV===m.vb)return m.srcB;const gl=this.gl,b=new Uint8Array(m.n*36);gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.getBufferSubData(gl.ARRAY_BUFFER,0,b);gl.bindBuffer(gl.ARRAY_BUFFER,null);m.srcV=m.vb;return m.srcB=b},
  txWidth(id,t){const i=t<0?txBase(id):t;return i>=XTRA?this.tsX?.[(i-XTRA)*4+3]||1.5:MATERIALS[i]?.size||1},
  // the copy of model m with the surfaces of sw
  swapped(m,sw){if(!sw.m||m.mat||m.pk||m.one||!m.vb)return m;if(m.later){const f=m.later;m.later=null;f()}const V=m.sv||(m.sv=new Map()),now=this.submitted||0;let v=V.get(sw.k);if(v&&v.src===m.vb){v.use=now;return v.same?m:v}
    const gl=this.gl,S=this.srcOf(m),b=S.slice(),F=new Float32Array(b.buffer),N=m.n;let n=0,X=null;const mean={},T_=sw.T,bb=T_&&(m===T_.roof||T_.parts.includes(m)||T_.lo?.includes(m))?T_.bb:m.bb||[-1,-1,-1,1,1,1],mid=[(bb[0]+bb[3])/2,(Math.max(bb[1],Math.min(0,bb[4]))+bb[4])/2,(bb[2]+bb[5])/2],pow=this.linT||(this.linT=Float32Array.from({length:256},(_,v)=>Math.pow(v/255,2.2))),hexL=h=>[1,3,5].map(i=>pow[parseInt(h.slice(i,i+2),16)]),out=v=>Math.round(255*Math.pow(clamp(v,0,1),1/2.2));
    for(const f in sw.m)if(sw.m[f][2]?.c&&!sw.m[f][1])mean[f]=[0,0,0,0];
    if(Object.keys(mean).length)for(let i=0,p=32;i<N;i++,p+=36){const a=b[p+3];if(!a)continue;const e=mean[a-1&63];if(e){e[0]+=pow[b[p]];e[1]+=pow[b[p+1]];e[2]+=pow[b[p+2]];e[3]++}}
    const mats={};
    for(let i=0,p=32;i<N;i++,p+=36){const a=b[p+3];if(!a)continue;const id=a-1,f=id&63,q=sw.m[f];if(!q)continue;n++;const ins=id<128?id&64:0,[t,own,x]=q;if(t>=0){b[p+3]=(t<XTRA?t:(own?48:56)+t-XTRA)+ins+1;if(own){const c=t<XTRA?TXCOL[t]:TXOWN*0x10101;b[p]=c>>16&255;b[p+1]=c>>8&255;b[p+2]=c&255}}
      if(x?.hl){b[p]=255;b[p+1]=120;b[p+2]=20}else if(x?.c&&!own){const e=mean[f],c=hexL(x.c);for(let j=0;j<3;j++)b[p+j]=out(c[j]*clamp(pow[S[p+j]]/Math.max(1e-4,e[j]/e[3]),.25,2.6))}
      if(x&&(x.a||x.m||x.s||x.x||x.y||x.w||x.f)){if(!X){X=new Float32Array(N*6);for(let k=0;k<N;k++){X[k*6]=1;X[k*6+3]=1}}const k=i-i%3,g=k*9;let nx=F[g+3]+F[g+12]+F[g+21],ny=F[g+4]+F[g+13]+F[g+22],nz=F[g+5]+F[g+14]+F[g+23];const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz),d=ay>ax&&ay>az?(ny>0?'py':'ny'):ax>az?(nx>0?'px':'nx'):nz>0?'pz':'nz',K=f+d;const M=mats[K]||(mats[K]=txMatrix(x.f?.[d]||x,d,x.w,d[1]==='y'?[mid[0],mid[2]]:d[1]==='x'?[mid[2],mid[1]]:[mid[0],mid[1]],this.txWidth(f,t)));X.set(M,i*6)}}
    if(!n){V.set(sw.k,{src:m.vb,same:true,use:now});return m}
    const vao=gl.createVertexArray(),vb=gl.createBuffer();let xb=null;gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,b,gl.STATIC_DRAW);[[3,0],[3,12],[2,24]].forEach(([s,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,36,o)});gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,36,32);
    if(X){xb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,xb);gl.bufferData(gl.ARRAY_BUFFER,X,gl.STATIC_DRAW);gl.enableVertexAttribArray(9);gl.vertexAttribPointer(9,4,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(10);gl.vertexAttribPointer(10,2,gl.FLOAT,false,24,16)}gl.bindVertexArray(null);
    const drop=e=>{if(e.same||!e.vao)return;gl.deleteVertexArray(e.vao);gl.deleteBuffer(e.vb);if(e.xb)gl.deleteBuffer(e.xb)};
    if(v&&!v.same){drop(v);Object.assign(v,{vao,vb,xb,n:N,src:m.vb,use:now})}else{V.set(sw.k,v={...m,vao,vb,xb,src:m.vb,use:now,sv:null,srcB:null,k:0,f:null,f2:null,vm:null,fl:null});
      /* while you drag a slider a copy is made in every picture: those nobody has drawn for a while go again */if(V.size>8)for(const[k,e]of V)if(e!==v&&(e.use||0)<now-4&&!e.k){drop(e);V.delete(k)}}return v}
});
// ---- whole textures, for the ground, roads and "everywhere": the pictures themselves are turned
const picTurned=async(src,op,n)=>{const im=await picOf(src),w=im.width,h=im.height,q=op==='l'||op==='r',c=document.createElement('canvas');c.width=q?h:w;c.height=q?w:h;const x=c.getContext('2d',{willReadFrequently:true});x.setTransform(...(op==='h'?[-1,0,0,1,w,0]:op==='v'?[1,0,0,-1,0,h]:op==='l'?[0,-1,1,0,0,w]:[0,1,-1,0,h,0]));x.drawImage(im,0,0);x.setTransform(1,0,0,1,0,0);
  if(n){const I=x.getImageData(0,0,c.width,c.height),d=I.data;for(let k=0;k<d.length;k+=4){const a=d[k],b=d[k+1];if(op==='h')d[k]=255-a;else if(op==='v')d[k+1]=255-b;else if(op==='l'){d[k]=255-b;d[k+1]=a}else{d[k]=b;d[k+1]=255-a}}x.putImageData(I,0,0)}
  let s=c.toDataURL('image/webp',.92);if(!s.startsWith('data:image/webp'))s=c.toDataURL('image/jpeg',.92);return s};
