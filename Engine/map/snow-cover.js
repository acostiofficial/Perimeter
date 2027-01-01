"use strict";
// THE SNOW COVER: one surface of real snow over the whole map, as deep as the Mission panel says (M.cov). It is a fine net of
// points around you (40 cm near you, coarser farther out) that lies on the ground plus the depth of the snow. The heights
// come from two small tables on the graphics card, half a metre and two metres from point to point, filled piece by piece while
// you move. Roads carry less, floors under a roof none, small things that must be found lie in a hollow. Where wheels,
// tracks and feet have pressed it down it is gone, so they leave real grooves. The shape is worked out in VSB (vehicles/tracks.js)

const QLS=[.5,2],QLN=16,QLP=32,QLT=QLN*QLP;             // metres between points in the two tables; points in a piece; pieces in a row
const QGN=128,QREACH=[10.6,5.8],QMESH=[[[1,0],[2,1]],[[.5,0],[1,0],[2,1]],[[.5,0],[1,0],[2,1]]]; // squares in a row of the net; for each level: size of a square, table. They fit into the 2 m squares of the ground
// where the simulation runs, the net is finer near you, so that ruts and banks have a real shape
const LSMESH=[QMESH[0],[[.25,0],[.5,0],[1,0],[2,1]],[[.125,0],[.25,0],[.5,0],[1,0],[2,1]]];
const quiltId=(a,b)=>(a+2048)*4096+b+2048;
Object.assign(World.prototype,{
  // the height of the ground as it is drawn: two flat triangles in every square, cut the same way as in chunk() (map/world.js)
  hTri(x,z){if(x>=HALF||x<=-HALF||z>=HALF||z<=-HALF)return this.topY(x,z);const u=(x+HALF)/CELL,v=(z+HALF)/CELL,i=Math.min(GN-1,Math.floor(u)),j=Math.min(GN-1,Math.floor(v)),f=u-i,g=v-j,H=this.M.H,k=j*G1+i,L=this.lids?.size?this.lids:null,o=GN/2,a=L?.get(lkey(i-o,j-o))??H[k],b=L?.get(lkey(i+1-o,j-o))??H[k+1],c=L?.get(lkey(i-o,j+1-o))??H[k+G1],d=L?.get(lkey(i+1-o,j+1-o))??H[k+G1+1];if((i+j)&1)return f+g<=1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g);return g>=f?a+(c-a)*g+(d-c)*f:a+(b-a)*f+(d-b)*g},
  // how thick the snow lies here: 1 everywhere, less on what is driven on, 0 inside, on water and under bridges
  quiltAt(x,z,y){const M=this.M;let k=1,pile=0,over=false;if(this.tunnels().length){k=this.mouthK(x,z);if(!k)return 0;over=this.lidAt(x,z)!==null}if(M.W?.size){const l=this.water(x,z);if(l>y-.05)return 0;if(l>NONE)k*=sstep(.05,.7,y-l)}const N=this.near(x,z);const wd=this.env.wnd||[1,0];
    for(const o of N){if(o._gone||o._rv||o.sg!==undefined&&o.g)continue;const T=TYPES[o.t];if(!T||!T.bb||T.tree||T.nat||T.line&&o.t!=='wall')continue;const s=o.s||1,q=this.loc(o,x,z),B=T.bb,d=Math.hypot(Math.max(B[0]-q[0],0,q[0]-B[3]),Math.max(B[2]-q[1],0,q[1]-B[5]))*s;
      // the wind piles it against walls: high where it blows onto them, lower behind
      if(d<2.8&&d>.02&&B[4]*s>1.5&&T.cat<=2&&!T.drive&&!(B[1]>.6)){const f=((o.x-x)*wd[0]+(o.z-z)*wd[1])/Math.max(.5,Math.hypot(o.x-x,o.z-z));pile=Math.max(pile,(1-d/2.8)**2*(f>.2?1.15:f>-.3?.6:.35))}if(T.line)continue;
      // under a roof there is none; what is small stays visible
      if(d<.75&&B[4]*s>=1.9&&T.cat<=1&&(this.ceil(x,z,y+.5)<y+7||d<.01&&T.roof)){k=0;break}if(T.drive&&d<.2)k=Math.min(k,.22);else if(B[4]*s<1.15)k=Math.min(k,.12+.88*sstep(.25,1.4,d))}
    if(!k)return 0;k*=1+pile;{const a=this.hTri(x-.8,z),b=this.hTri(x+.8,z),c=this.hTri(x,z-.8),d=this.hTri(x,z+.8),s=Math.max(Math.abs(a-y),Math.abs(b-y),Math.abs(c-y),Math.abs(d-y))/.8;if(s>1.15){k*=1-sstep(1.15,2.2,s);if(k<.02)return 0}}if(over)return k;const p=this.paintAt(x,z);const rd=this.wayAt(x,z,3.2);if(rd){const e=rd.d-rd.w.w/2-(rd.w.k==='rail'?1.1:.25);if(e<=0)return 0;return k*sstep(0,1.5,e)*(1+.38*sstep(.5,1.4,e)*(1-sstep(1.6,3,e)))}if(p>2)return k*.42;return k*(p?.8:1)},
  quilt(e,play){const E=this.env,R=this.R,D=E.soK===1||E.soK===3?E.soD:0;if(!(D>.03))return null;let q=this.ql;if(!q||q.R!==R)q=this.ql={R,L:QLS.map(()=>({id:new Float64Array(QLP*QLP).fill(-1),v:new Array(QLP*QLP)})),Q:[],buf:new Float32Array(QLN*QLN*4)};const ver=play?-1:this.ver,t=performance.now(),first=play&&!q.ready,ms=first?70:play?3.2:6;q.D=D;q.e=e;q.miss=false;/* another mission or place, or ground that has changed since these pieces were made: all of them go, at once, also on the card */const old=this.qClr||play&&!q.on&&q.L.some(T=>T.id.some((d,k)=>d>=0&&T.g?.[k]!==this.gv));q.on=play;if(old){this.qClr=false;for(const T of q.L){T.id.fill(-1);T.g=[]}q.Q.length=0;q.clr=true;if(play)q.ready=false}
    if(!QORD.length){for(let j=-QLP/2;j<QLP/2;j++)for(let i=-QLP/2;i<QLP/2;i++)QORD.push([i,j]);QORD.sort((a,b)=>Math.hypot(a[0]+.5,a[1]+.5)-Math.hypot(b[0]+.5,b[1]+.5))}
    for(let l=0;l<2&&!q.miss;l++){const s=QLS[l],w=s*QLN,a=Math.round(e[0]/w),b=Math.round(e[2]/w),T=q.L[l];for(const[i,j]of QORD){if(Math.hypot(i+.5,j+.5)>QREACH[l])break;const A=a+i,B=b+j,k=(B&QLP-1)*QLP+(A&QLP-1),id=quiltId(A,B);if(T.id[k]===id&&(ver<0||T.v[k]===ver))continue;if(performance.now()-t>ms){q.miss=true;break}
        const F=new Float32Array(QLN*QLN*4);for(let v=0;v<QLN;v++)for(let u=0;u<QLN;u++){const x=(A*QLN+u)*s,z=(B*QLN+v)*s,y=this.hTri(x,z),o=(v*QLN+u)*4;F[o]=y;F[o+1]=this.quiltAt(x,z,y);F[o+2]=id}T.id[k]=id;T.v[k]=ver;(T.g||(T.g=[]))[k]=this.gv;q.Q.push([l,(A&QLP-1)*QLN,(B&QLP-1)*QLN,F])}}
    if(play&&!q.miss)q.ready=true;return q}
});
const QORD=[];
{const W=World.prototype,{load,flush}=W;W.load=function(M){this.gv=(this.gv||0)+1;this.qClr=true;this.dr=null;return load.call(this,M)};W.flush=function(n){if(this.dirty.size||this.tdirty.size)this.gv=(this.gv||0)+1;return flush.call(this,n)}}
Object.assign(Renderer.prototype,{
  quilt(S){const q=this.sh_,gl=this.gl;if(!q||S.bg||S.mir||S.md===3)return;const p=this.bankProg();if(!p)return;
    if(!this.qlT){const U=new Uint32Array(QGN*QGN*6),n=QGN+1;let o=0;for(let j=0;j<QGN;j++)for(let i=0;i<QGN;i++){const a=j*n+i;if((i+j)&1){U[o++]=a;U[o++]=a+n;U[o++]=a+1;U[o++]=a+1;U[o++]=a+n;U[o++]=a+n+1}else{U[o++]=a;U[o++]=a+n;U[o++]=a+n+1;U[o++]=a;U[o++]=a+n+1;U[o++]=a+1}}this.qlV=gl.createVertexArray();gl.bindVertexArray(this.qlV);const b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,U,gl.STATIC_DRAW);gl.bindVertexArray(null);
      this.qlT=QLS.map(()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,QLT,QLT);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const Z=new Float32Array(QLT*QLT*4).fill(-1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,QLT,QLT,gl.RGBA,gl.FLOAT,Z);return t})}
    if(q.clr){q.clr=false;const Z=new Float32Array(QLT*QLT*4).fill(-1);gl.activeTexture(gl.TEXTURE0);for(const t of this.qlT){gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,QLT,QLT,gl.RGBA,gl.FLOAT,Z)}}
    if(q.Q.length){gl.activeTexture(gl.TEXTURE0);for(const[l,x,y,F]of q.Q){gl.bindTexture(gl.TEXTURE_2D,this.qlT[l]);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,QLN,QLN,gl.RGBA,gl.FLOAT,F)}q.Q.length=0}
    this.uni(p,S,this.VP);const u=p.u,e=q.e,k_=S.env.soK,L=LSD.on?LSMESH[this.qi]||LSMESH[1]:QMESH[this.qi]||QMESH[1];gl.uniform4f(u.bC,...LSSAND,k_);
    // what presses it down right now: vehicles, people who fell, weapons on the ground (human-player/in-snow.js)
    const d=q.dents||[],n=Math.min(20,d.length),A=this.qlA||(this.qlA=new Float32Array(80)),B=this.qlB||(this.qlB=new Float32Array(80));for(let i=0;i<n;i++){A.set(d[i][0],i*4);B.set(d[i][1],i*4)}gl.uniform1i(u.dN,n);gl.uniform4fv(u.dA,A);gl.uniform4fv(u.dB,B);
    gl.activeTexture(gl.TEXTURE17);gl.bindTexture(gl.TEXTURE_2D,this.wT||this.nA);gl.uniform1i(u.pM,17);gl.uniform1i(u.qH,16);gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.qlV);gl.activeTexture(gl.TEXTURE16);
    L.forEach(([s,l],i)=>{const g=s*4,x=Math.floor(e[0]/g)*g,z=Math.floor(e[2]/g)*g;gl.bindTexture(gl.TEXTURE_2D,this.qlT[l]);gl.uniform4f(u.bH,x,-2,z,s);gl.uniform4f(u.qP,QLS[l],k_===3?sandDeep(q.D):Math.min(.72,q.D*.75),(this.wN||0)>1&&this.wT?1:0,i===L.length-1?1:0);const I=i?L[i-1]:null,h=I?I[0]*4:0;gl.uniform4f(u.qI,I?Math.floor(e[0]/h)*h:0,I?Math.floor(e[2]/h)*h:0,I?I[0]*QGN/2*(I[0]>.75?.9:.985)-s*1.02:-1,Math.atan2((S.env.wnd||[1,0])[1],(S.env.wnd||[1,0])[0]));gl.drawElements(gl.TRIANGLES,QGN*QGN*6,gl.UNSIGNED_INT,0)});
    gl.bindVertexArray(null);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE17);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);this.job('snow cover')}
});
