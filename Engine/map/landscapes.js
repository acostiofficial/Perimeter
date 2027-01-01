"use strict";
// LANDSCAPES: the mountains on the horizon, all round the map, from 1 to about 12 kilometres away. They are real shapes,
// not a picture: worked out ring by ring in the background, so opening a mission does not wait for them, and drawn in one
// go together with everything else. What they look like close up (rock, forest, meadow, snow) is in GROUND
// of materials/shaders.js.
// You can fly, drive, walk and build there. A mission stores only which landscape it has, the snow and the season of the mountains

// amp: height in metres. near, full, back: where they begin to rise, reach their height and sink again (metres from the
// middle). size: how large the piece of range is laid, rot, at: how it is turned and moved. big: how uneven the range is.
// front: height of the hills before them. cliff: steps in the rock. mass: how much of the height is broad mountain, the rest is ridges and valleys. snow: height where snow begins in summer. trees: height where the forest ends. a, b: the two colours of the rock. peaks: single great mountains [direction, distance, height, width]
const LANDS=[
  {name:'Snowy Alps',id:'alps',ice:1,amp:1440,mass:.56,near:2300,full:5600,back:10200,size:9800,rot:.4,at:[.13,.42],big:.5,front:440,cliff:0,snow:660,trees:450,a:0x6b6864,b:0x8e877e},
  {name:'Carpathians',id:'carpathians',map:1,amp:1500,near:1600,back:11400,size:26000,rot:0,at:[.5,.5],cliff:.15,snow:1010,trees:800,a:0x65615a,b:0x8d8679},
  {name:'High peaks',id:'high',amp:2200,mass:.55,near:2900,full:7600,back:13200,size:11800,rot:2.1,at:[.61,.07],big:.42,front:530,cliff:0,snow:720,trees:210,a:0x5b616d,b:0x7d838c},
  {name:'Rocky wall',id:'rock',amp:1030,mass:.12,near:2400,full:4500,back:8400,size:7000,rot:1.2,at:[.33,.71],big:.36,front:280,cliff:.7,snow:800,trees:280,a:0x58534e,b:0x9a8468},
  {name:'Lone giant',id:'lone',amp:580,mass:.2,near:2500,full:4600,back:9600,size:8200,rot:3.3,at:[.29,.12],big:.5,front:310,cliff:0,snow:510,trees:170,a:0x6b6055,b:0x8f7c68,peaks:[[.9,7600,1900,3300],[1.32,8500,1440,2700],[4.1,8000,1750,3100],[3.6,8800,1220,2400],[5.6,8600,990,2300]]},
  {name:'Green hills',id:'hills',amp:680,mass:.5,near:1600,full:4300,back:9600,size:9000,rot:.9,at:[.77,.23],big:.5,front:320,cliff:0,snow:2400,trees:770,a:0x7b7466,b:0x948a76},
  {name:'None',id:'none',size:9000,rot:0,at:[0,0],back:9600,near:3000,cliff:0}];
const LANDSNOW=['By season','No snow','On the peaks','Everywhere'],LANDTIME=['Same as mission','Spring','Summer','Autumn','Winter'],LANDTH=[-1,3,0,4,2];
// meadow, forest, second forest colour with how much of it, and how far snow comes down, by season in the order of THEMES
const LANDCOL=[
  {g:0x74804c,t:0x33452f,u:0x4d5f36,m:.35,tops:0x666c42,down:0},
  {g:0xb98d5a,t:0x8d6a44,u:0xa57b4d,m:.5,tops:0xb98a5c,down:1e5,red:1},
  {g:0xa39c82,t:0x2f3f36,u:0x6b655a,m:.4,tops:0x9a9484,down:0},
  {g:0x8a9f54,t:0x3b5534,u:0x7f9648,m:.5,tops:0x727e48,down:-190},
  {g:0xa58a48,t:0x3a4a2a,u:0xa86f2c,m:.5,tops:0x9a7544,down:-90}];
// what a mission has: the numbers its mountains are drawn with. E: the light of the mission
function landOf(M,E,W){const T=LANDS[M.land??0]||LANDS[0],th=M.lsea?LANDTH[M.lsea]:M.theme,C=LANDCOL[th],s=M.lsnow||0,snow=s===1||!T.amp&&s!==3?1e5:s===2?T.amp*.62+(T.peaks?300:0):s===3?-1e4:th===2?-700:!T.ice?1e5:T.snow+(C.down>9e4?1e5:C.down),rock=C.red?[lin(0xa4694a),lin(0xcf9b6a)]:[lin(T.a||0x6b6864),lin(T.b||0x8e877e)];
  return{T,playEdge:missionHalf(M),treeEdge:treeHalf(M),key:T.id+[PLACE.x,PLACE.z,PLACE.y]+E.sunD.map(v=>v.toFixed(2)),sun:E.sunD,snow,trees:C.red?-1e4:T.trees||9e3,rock,top:lin(T.map&&!C.red?[0x626b3c,0,0x9a9484,0x6f7a40,0x8a6836][th]:C.tops),g:lin(C.g),own:th===M.theme?0:1,map:T.map?1:0,fields:(FIELDS[th]||FIELDS[0]).flatMap(c=>lin(c)),white:M.theme===2?1:0,...(th===4?autumnLand(M,C):{})}}

// ---- shape. Everything is made of one square piece of mountain range, worn down by rivers in a long calculation
// (tools/erode-mountains.c) and kept in textures/landscape/mountains.webp: slope east, slope south, hollows, height.
// It repeats without a seam. A landscape uses it at its own size and direction, and makes it rise and sink around the map
const TILE={n:512,h:null,m:6144,top:1360};          // m, top: length of a side and height of its highest peak, in metres
const LNZ=(()=>{const r=new Float32Array(65536);let s=1234567;for(let i=0;i<65536;i++){s=(Math.imul(s,1103515245)+12345)>>>0;r[i]=(s>>>8&65535)/65535}return r})();
function lnoise(x,z){const a=Math.floor(x),b=Math.floor(z),u=x-a,w=z-b,i=a&255,j=(b&255)<<8,i1=a+1&255,j1=(b+1&255)<<8,U=u*u*(3-2*u),V=w*w*(3-2*w),A=LNZ[j+i],C=LNZ[j1+i];return lerp(A+(LNZ[j+i1]-A)*U,C+(LNZ[j1+i1]-C)*U,V)}
function tileH_(u,v){const n=TILE.n,H=TILE.h;u=(u-Math.floor(u))*n-.5;v=(v-Math.floor(v))*n-.5;const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,q=(x,y)=>H[(y+n)%n*n+(x+n)%n];return lerp(lerp(q(i,j),q(i+1,j),a),lerp(q(i,j+1),q(i+1,j+1),a),b)}
// height at x, z. LE keeps how many metres the highest peak of the piece would have here: the surface needs it too
let LE=0;
// natural ground: long soft hills with smaller ones on them near the middle. All landscapes stand on it
// soft hills all over the basin between the mountains; the middle stays open
const softH=(x,z)=>{const r=Math.hypot(x,z);if(r<620)return 0;const k=sstep(620,1300,r+(lnoise(x/300+77,z/300+15)-.5)*300)*(1-.7*sstep(3400,5600,r));return k?k*(sstep(.36,.90,lnoise(x/760+19.3,z/760+4.7))*50+sstep(.30,.92,lnoise(x/330+8.1,z/330+27.9))*15):0};
const rollH=(x,z)=>{const r=Math.hypot(x,z);return softH(x,z)-7+lnoise(x/430+11,z/430+7)*25+lnoise(x/187+3,z/187+21)*9*(1-sstep(1500,2500,r))+(r<1500?lnoise(x/71+31,z/71+5)*3.6*(1-sstep(1000,1500,r)):0)};
// the place of the open mission on its landscape: metres east and south of its middle, and how high that place is. Everything in a mission counts
// from its own middle, so a base on a peak lies at height 0 of its own world and the valleys lie below it (M.place, chosen in interface/place.js)
const PLACE={x:0,z:0,y:0},placeClean=p=>{if(!p||typeof p!=='object')return null;const n=(v,a)=>typeof v==='number'&&isFinite(v)?Math.round(clamp(v,-a,a)):0,q={x:n(p.x,10500),z:n(p.z,10500),y:n(p.y,4000)};return q.x||q.z||q.y?q:null};
const landHeight=(T,x,z)=>landHeight0(T,x+PLACE.x,z+PLACE.z)-PLACE.y,rollP=(x,z)=>rollH(x+PLACE.x,z+PLACE.z)-PLACE.y;
let rndHeight=null;/* map/random-lands.js */
function landHeight0(T,x,z){if(T.rnd)return rndHeight(T,x,z);LE=0;if(T.map)return CARP.height(x,z);if(!T.amp)return rollH(x,z);const r0=Math.hypot(x,z);if(r0<1000)return rollH(x,z);const r=r0+((lnoise(x/900+61,z/900+23)-.5)*1300+(lnoise(x/390+7,z/390+43)-.5)*420)*sstep(1000,1500,r0)*(1-sstep(5200,7000,r0));const c=Math.cos(T.rot),s=Math.sin(T.rot),t=tileH_((x*c+z*s)/T.size+T.at[0],(z*c-x*s)/T.size+T.at[1]),fall=1-sstep(T.back*.80,T.back*1.13,r),big=lnoise(x/7100+7.3,z/7100+2.1)*.62+lnoise(x/3100+31.7,z/3100+11.9)*.38,B=clamp(1+(big-.5)*2.6*T.big,.25,1.9);
  // foothills first, then the range itself
  let e=(T.front*sstep(1450,2600,r)*(.55+.9*lnoise(x/1500+3,z/1500+8))+T.amp*(1-T.mass)*sstep(T.near,T.full,r)*B)*fall,h=e*(t+.16*sstep(T.near,T.full,r));
  // the broad bodies of the mountains, on which the ridges stand
  if(T.mass){const m=lnoise(x/2700+51,z/2700+13),m2=lnoise(x/1250+5,z/1250+77),k=1-Math.sqrt((2*m-1)*(2*m-1)+.02);h+=T.amp*T.mass*sstep(T.near,T.full*.96,r)*B*fall*(.18+.95*Math.pow(k,1.3)*(.7+.6*m2))}
  if(T.peaks)for(const[az,d,H,w]of T.peaks){const X=x-Math.sin(az)*d,Z=z-Math.cos(az)*d,q=Math.hypot(X,Z)/w*(1+.28*(lnoise(x/900+3,z/900)-.5));if(q<1.3){const k=1-sstep(.05,1.3,q),p=H*Math.pow(k,1.25);h=h*(1-k*.5)+p*(.74+.42*t);e=e*(1-k*.5)+p*.42+H*.30*k*(1-k)*2}}
  if(T.cliff){const st=T.amp/10,v=h/st+lnoise(x/2100+5,z/2100+8)*2.4,f=v-Math.floor(v);h+=(Math.floor(v)+sstep(.2,.6,f)*.86+f*.14-v)*st*T.cliff*sstep(T.amp*.22,T.amp*.42,h)}
  LE=e;return rollH(x,z)+h}

class Horizon{
  constructor(R){this.R=R;this.show=0;this.cur=null;this.job=null}
  // the picture is only fetched when a mission has mountains, and unpacked in two steps
  async load(){if(this.ld)return;this.ld=1;try{const b=await getFile('textures/landscape/mountains.webp'),im=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}),c=document.createElement('canvas');c.width=2048;c.height=1536;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);im.close?.();await nap();const n=1024,P=new Uint8Array(n*n*4),H=new Float32Array(512*512);
      const D=x.getImageData(0,0,2048,1024).data;await nap();for(let i=0;i<n*n;i++){const k=((i>>10)*2048+(i&1023))*4;P[i*4]=D[k];P[i*4+1]=D[k+4096];if((i&262143)===262143)await nap()}const d=x.getImageData(0,1024,1024,512).data;for(let i=0;i<n*n;i++)P[i*4+2]=d[((i>>11)*1024+((i&1023)>>1))*4];for(let i=0;i<H.length;i++)H[i]=d[((i>>9)*1024+(i&511)+512)*4]/255;await nap();
      const gl=this.R.gl;if(gl.isContextLost())return;const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,P);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(this.R.af)gl.texParameterf(gl.TEXTURE_2D,this.R.af.TEXTURE_MAX_ANISOTROPY_EXT,4);TILE.h=H;this.tx=t;this.R.landReady?.()}catch(e){console.warn(e);this.dead=true}}
  // how finely: directions all round, rings outwards
  res(T,L){return L?.playEdge<=1000?(T.map?[600,90]:[600,48]):T.map?this.R.touch?[900,110]:[1200,180]:[1200,72]}
  // works for about ms milliseconds. True when a new landscape has just been finished
  work(L,ms=3){if(!L||this.dead||this.R.gl.isContextLost())return false;const R=this.R;if(!R.pr.FARG){R.pD0=R.prog(VSD0,FSD0);R.pr.FARG=R.prog(...[VSM,FSM].map(x=>x.replace('#version 300 es','#version 300 es\n#define GROUND\n#define FAR')));return false}if(L.T.map){CARP.load(R);if(!CARP.tx)return false}else if(L.T.amp){if(!this.ld)this.load();if(!TILE.h)return false}else if(!this.tx0){const gl=R.gl;this.tx0=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.tx0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,128]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)}const k=L.key+this.res(L.T,L);if(this.cur?.k===k)return false;if(!this.job||this.job.k!==k)this.job={k,g:this.build(L,...this.res(L.T,L)),L};const t=performance.now();do{const q=this.job.g.next();if(q.done){const o=this.cur;this.cur={...q.value,k,id:L.T.id};this.job=null;if(o){const gl=this.R.gl;gl.deleteVertexArray(o.vao);gl.deleteBuffer(o.vb);if(o.ib!==this.cur.ib)gl.deleteBuffer(o.ib)}/* only the sun has moved: the ground is the same */if(o?.sk!==this.cur.sk)this.R.landNew?.(o?.id!==L.T.id);return true}}while(performance.now()-t<ms);return false}
  shape(L,N,K){return L.T.id+[PLACE.x,PLACE.z,PLACE.y,N,K]+(L.T.map&&CARP.h?'m':'')}
  *build(L,N,K){const old=this.cur,sk=this.shape(L,N,K);if(old&&old.sk===sk){yield*this.shade(L,old);return this.sh_}const T=L.T,R=[],W=N+1,H=new Float32Array(W*K),Q=new Float32Array(W*K),r0=RN*RS/2-30,r1=Math.max(T.back*1.14,12600);
    // rings lie closest together where the mountains stand
    for(let j=0;j<K;j++){const t=j/(K-1),a=Math.max(T.near,2400),u=t<.24?lerp(r0,a,t/.24):t<.88?lerp(a,T.back*.88,Math.pow((t-.24)/.64,1.10)):lerp(T.back*.88,r1,Math.pow((t-.88)/.12,1.25));R.push(T.map?r0*Math.pow(r1/r0,t):u)}
    const S=new Float32Array(W),C=new Float32Array(W);for(let i=0;i<W;i++){const a=i%N/N*6.283185307;S[i]=Math.sin(a);C[i]=Math.cos(a)}
    for(let j=0;j<K;j++){for(let i=0;i<N;i++){H[j*W+i]=landHeight(T,S[i]*R[j],C[i]*R[j]);Q[j*W+i]=LE;if(i%300===299)yield}H[j*W+N]=H[j*W];Q[j*W+N]=Q[j*W];yield}
    const at=(x,z)=>{const r=Math.hypot(x,z);if(r<=r0||r>=r1)return-1e3;let u=Math.atan2(x,z)/6.283185307*N;if(u<0)u+=N;const i=Math.min(N-1,u|0),f=u-i;let a=0,b=K-1;while(b-a>1){const m=a+b>>1;if(R[m]>r)b=m;else a=m}const g=(r-R[a])/(R[b]-R[a]);return lerp(lerp(H[a*W+i],H[a*W+i+1],f),lerp(H[b*W+i],H[b*W+i+1],f),g)};
    const F=new Float32Array(W*K*8),s=L.sun;let mx=0;for(let j=0;j<K;j++){for(let i=0;i<W;i++){const h=H[j*W+i],x=S[i]*R[j],z=C[i]*R[j],i0=(i%N+N-1)%N,i1=(i%N+1)%N,ja=Math.max(0,j-1),jb=Math.min(K-1,j+1),ha=(H[j*W+i1]-H[j*W+i0])/(2*R[j]*6.283185307/N),hr=(H[jb*W+i]-H[ja*W+i])/(R[jb]-R[ja]),nx=-(ha*C[i]+hr*S[i]),nz=-(-ha*S[i]+hr*C[i]),l=Math.hypot(nx,1,nz),o=(j*W+i)*8;if(h>mx)mx=h;
        // is the sun hidden behind another mountain
        let sh=1;if(h>60)for(let k=0,d=70;k<13;k++,d*=1.42){const q=at(x+s[0]*d,z+s[2]*d)-(h+s[1]*d+8);if(q>-d*.06){sh=Math.min(sh,clamp(-q/(d*.06),0,1));if(sh<=0)break}}
        // valleys see less of the sky than ridges
        const n3=3,m=(H[j*W+(i%N+n3)%N]+H[j*W+(i%N+N-n3)%N]+H[Math.min(K-1,j+2)*W+i]+H[Math.max(0,j-2)*W+i])/4;F[o]=x;F[o+1]=h;F[o+2]=z;F[o+3]=nx/l;F[o+4]=nz/l;F[o+5]=sh;F[o+6]=clamp(1+(h-m)/170,.45,1.2);F[o+7]=Q[j*W+i]/TILE.top*TILE.m/T.size;if(i%200===199)yield}yield}
    // soft edges for those shadows
    for(let j=0;j<K;j++){const q=new Float32Array(N);for(let i=0;i<N;i++){const f=k=>F[(j*W+(i+k+N)%N)*8+5];q[i]=(f(-2)+f(2)+2*(f(-1)+f(1))+2*f(0))/8}for(let i=0;i<W;i++)F[(j*W+i)*8+5]=q[i%N];if(j%12===11)yield}
    const I=new Uint32Array((K-1)*W*2);let o=0;for(let j=K-2;j>=0;j--)for(let i=0;i<W;i++){I[o++]=j*W+i;I[o++]=(j+1)*W+i}yield;
    const gl=this.R.gl,vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,F,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,32,28);gl.bindVertexArray(null);
    // balls round pieces of every ring, to leave out what cannot be seen
    const P=30,Z=new Float32Array((K-1)*P*4);for(let j=0;j<K-1;j++){for(let q=0;q<P;q++){const a=q*N/P,b=(q+1)*N/P;let lo=1e9,hi=-1e9;for(let i=a;i<=b;i+=3)for(const k of[j,j+1]){const h=H[k*W+Math.min(i,N)];if(h<lo)lo=h;if(h>hi)hi=h}const m=(a+b)/2|0,r=(R[j]+R[j+1])/2,x=S[m]*r,z=C[m]*r,X=S[a]*R[j+1]-x,Q=C[a]*R[j+1]-z;Z.set([x,(lo+hi)/2,z,Math.hypot(X,Q,(hi-lo)/2+40)],(j*P+q)*4)}if(j%20===19)yield}
    return{vao,vb,ib,N,K,R,H,F,W,P,Z,top:mx,sk}}
  // the same ground under a sun that stands a little elsewhere: only which slopes lie behind other mountains is worked out again. The new numbers go to the graphics card in small pieces
  *shade(L,o){const{N,K,R,H,W}=o,s=L.sun,F=o.F.slice(),r0=R[0],r1=R[K-1];yield;
    const at=(x,z)=>{const r=Math.hypot(x,z);if(r<=r0||r>=r1)return-1e3;let u=Math.atan2(x,z)/6.283185307*N;if(u<0)u+=N;const i=Math.min(N-1,u|0),f=u-i;let a=0,b=K-1;while(b-a>1){const m=a+b>>1;if(R[m]>r)b=m;else a=m}const g=(r-R[a])/(R[b]-R[a]);return lerp(lerp(H[a*W+i],H[a*W+i+1],f),lerp(H[b*W+i],H[b*W+i+1],f),g)};
    for(let j=0;j<K;j++){const q=new Float32Array(N);for(let i=0;i<N;i++){const k=(j*W+i)*8,x=F[k],h=F[k+1],z=F[k+2];let sh=1;if(h>60)for(let n=0,d=70;n<13;n++,d*=1.42){const v=at(x+s[0]*d,z+s[2]*d)-(h+s[1]*d+8);if(v>-d*.06){sh=Math.min(sh,clamp(-v/(d*.06),0,1));if(sh<=0)break}}q[i]=sh;if(i%200===199)yield}
      for(let i=0;i<W;i++){const f=n=>q[(i+n+N)%N];F[(j*W+i)*8+5]=(f(-2)+f(2)+2*(f(-1)+f(1))+2*f(0))/8}yield}
    const gl=this.R.gl,vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=o.ib,PART=65536;gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,F.byteLength,gl.STATIC_DRAW);for(let i=0;i<F.length;i+=PART){gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,i*4,F.subarray(i,Math.min(F.length,i+PART)));gl.bindBuffer(gl.ARRAY_BUFFER,null);yield}
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,32,28);gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);this.sh_={...o,vao,vb,ib,F}}
  // the triangle of this land that lies at x, z as it is drawn: three points and how much each counts. Null before it has been made
  pick(x,z,id){const B=this.cur;if(!B||id&&B.id!==id)return null;const{R,N,W,K}=B,r=Math.hypot(x,z),D=6.283185307/N;let u=Math.atan2(x,z)/D;if(u<0)u+=N;const i=Math.min(N-1,u|0),rr=r*Math.cos((u-i-.5)*D)/Math.cos(D/2);let a=0,b=K-1;while(b-a>1){const m=a+b>>1;if(R[m]>rr)b=m;else a=m}
    // the cell is cut from its inner right to its outer left corner
    const s0=Math.sin(i*D),c0=Math.cos(i*D),s1=Math.sin((i+1)*D),c1=Math.cos((i+1)*D),k=[a*W+i,b*W+i,a*W+i+1,b*W+i+1],P=[[s0*R[a],c0*R[a]],[s0*R[b],c0*R[b]],[s1*R[a],c1*R[a]],[s1*R[b],c1*R[b]]],w=(p,q,o)=>{const d=(q[0]-p[0])*(o[1]-p[1])-(q[1]-p[1])*(o[0]-p[0]),e=((x-p[0])*(o[1]-p[1])-(z-p[1])*(o[0]-p[0]))/d,f=((q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0]))/d;return[1-e-f,e,f]};
    const A=w(P[0],P[1],P[2]);return A[0]>=0?[k[0],k[1],k[2],A]:[k[3],k[1],k[2],w(P[3],P[1],P[2])]}
  height(x,z,id){const q=this.pick(x,z,id);if(!q)return null;const H=this.cur.H,w=q[3];return H[q[0]]*w[0]+H[q[1]]*w[1]+H[q[2]]*w[2]}
  // everything the surface needs at a point: slope, shade, hollows, how fine its ridges are
  look(x,z,id){const q=this.pick(x,z,id);if(!q)return null;const F=this.cur.F,w=q[3],o=[];for(let i=3;i<8;i++)o.push(F[q[0]*8+i]*w[0]+F[q[1]*8+i]*w[1]+F[q[2]*8+i]*w[2]);return o}
  tick(S){const L=S.env.land;if(S.bg||!L)return;this.work(L,this.cur?2.5:4)}
  // the editor stands still most of the time: go on building, and draw again when there is something new
  idle(E){const L=E&&E.land;if(!L)return false;const n=this.work(L,6);return n||!!this.cur&&this.show<1}
  finish(E){const L=E.land;for(let i=0;L&&i<4000&&(!this.R.pr.FARG||this.job||this.cur?.k!==L.key+this.res(L.T,L));i++)this.work(L,200);this.show=1}
  // from the farthest ring to the nearest, together with all other things in the same depth. The nearer land has its own net
  draw(S){const R=this.R,gl=R.gl,E=S.env,L=E.land,B=this.cur,p=R.pr.FARG;this.tris=0;if(!L||S.bg||S.near||!B||!p||!R.ready(p)||!R.ready(R.pD0)||(L.T.map?!CARP.tx:L.T.amp&&!this.tx))return;const T0=LANDS.find(t=>t.id===B.id)||L.T,T=this.tiles||[];this.show=Math.min(1,this.show+.03);
    R.uni(p,S,R.VP);const u=p.u,v3u=(n,v)=>u[n]&&gl.uniform3fv(u[n],v);v3u('rA',L.rock[0]);v3u('rB',L.rock[1]);v3u('oC',L.top);gl.uniform4f(u.lA,L.snow,L.trees,L.T.cliff,L.white);gl.uniform4f(u.lG,...L.g,L.own);gl.uniform4f(u.lC,Math.cos(T0.rot)/T0.size,Math.sin(T0.rot)/T0.size,T0.at[0]+(PLACE.x*Math.cos(T0.rot)+PLACE.z*Math.sin(T0.rot))/T0.size,T0.at[1]+(PLACE.z*Math.cos(T0.rot)-PLACE.x*Math.sin(T0.rot))/T0.size);gl.uniform1f(u.lS,T0.size);gl.uniform1f(u.eS,this.show);gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,T0.map?CARP.tx:this.tx||this.tx0);if(u.lF)gl.uniform3fv(u.lF,L.fields);gl.uniform1i(u.mT,12);
    const{N,K,W,P,Z}=B,st=N/P;gl.disable(gl.CULL_FACE);gl.bindVertexArray(B.vao);let n=0;/* all visible pieces of all rings in one order, where the card can do that */const F=R.far_<SIGHTL?R.far_:1e9,ey=S.eye,see=k=>(F>1e8||Math.hypot(Z[k]-ey[0],Z[k+1]-ey[1],Z[k+2]-ey[2])-Z[k+3]<F)&&R.sees(Z[k],Z[k+1],Z[k+2],Z[k+3]),ZB=this.blocks(B),BS=this.bs_?.length>=ZB.length/4?this.bs_:(this.bs_=new Uint8Array(ZB.length/4)),MD=R.md_===undefined?R.md_=gl.getExtension('WEBGL_multi_draw'):R.md_,CN=this.cn?.length>=K*P?this.cn:(this.cn=new Int32Array(K*P)),OF=this.of_?.length>=K*P?this.of_:(this.of_=new Int32Array(K*P));let c=0;for(let i=0,n=ZB.length/4;i<n;i++){const k=i*4,x=ZB[k],y=ZB[k+1],z=ZB[k+2],r=ZB[k+3];BS[i]=!R.sees(x,y,z,r)?0:F>1e8&&R.sees(x,y,z,-r)?1:2}const vis=(j,q)=>{const s=BS[(j/6|0)*P+q];return s===1||s===2&&see((j*P+q)*4)};for(let j=K-2;j>=0;j--){const o=(K-2-j)*W*2;let q=0;while(q<P){if(!vis(j,q)){q++;continue}let e=q+1;while(e<P){if(!vis(j,e))break;e++}CN[c]=((e-q)*st+1)*2;OF[c++]=(o+q*st*2)*4;n+=(e-q)*st*2;q=e+1}}const go=U=>{gl.uniform1f(U.tl,0);if(c){if(MD)MD.multiDrawElementsWEBGL(gl.TRIANGLE_STRIP,CN,0,gl.UNSIGNED_INT,OF,0,c);else for(let i=0;i<c;i++)gl.drawElements(gl.TRIANGLE_STRIP,CN[i],gl.UNSIGNED_INT,OF[i])}if(tc){gl.uniform1f(U.tl,1);gl.bindVertexArray(TZ.vao);if(MD)MD.multiDrawArraysWEBGL(gl.TRIANGLES,TF,0,TC,0,tc);else for(let i=0;i<tc;i++)gl.drawArrays(gl.TRIANGLES,TF[i],TC[i]);gl.uniform1f(U.tl,0);gl.bindVertexArray(B.vao)}};let tc=0;const TZ=T.length?this.tileRow(T):null,TF=this.tf1?.length>=T.length?this.tf1:(this.tf1=new Int32Array(T.length+32)),TC=this.tc1?.length>=T.length?this.tc1:(this.tc1=new Int32Array(T.length+32));for(const m of T)if(m.n&&R.sees(m.c[0],m.c[1],m.c[2],m.r)&&(F>1e8||Math.hypot(m.c[0]-ey[0],m.c[1]-ey[1],m.c[2]-ey[2])-m.r<F)){TF[tc]=TZ.own.get(m)*TZ.V;TC[tc++]=m.n}gl.bindVertexArray(B.vao);
    if(!c&&!tc)return;
    // depth first, then the colours over the sky
    const o=R.pD0;gl.useProgram(o.p);gl.uniformMatrix4fv(o.u.VP,false,R.VP);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,R.kT);gl.uniform1i(o.u.kT,9);gl.colorMask(false,false,false,false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,2);go(o.u);gl.disable(gl.POLYGON_OFFSET_FILL);gl.colorMask(true,true,true,true);
    gl.useProgram(p.p);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ZERO);gl.vertexAttrib4f(3,0,0,0,0);go(p.u);gl.disable(gl.BLEND);this.tris=n}
}
