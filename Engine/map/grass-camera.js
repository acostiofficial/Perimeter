"use strict";
// GRASS ON THE SCREEN OF THE CAMERA. The screen shows a small picture of its own (R.small in core/around-scope.js). It gets the squares of grass that are ready around you, as far as the lens can see
// them, with fewer blades. The mirror picture of a lake and the surroundings of a scope stay without grass. None of these small pictures may touch the list of what you see yourself:
// before, each of them put its own in its place, and grass beside it was missing for a moment
// all squares as far as a glass can show them, the nearest first
const TFALL=[];{const r=Math.floor(TFP/2)-1;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(Math.hypot(i,j)<=r+.5)TFALL.push([i,j]);TFALL.sort((a,b)=>Math.hypot(a[0]+.5,a[1]+.5)-Math.hypot(b[0]+.5,b[1]+.5))}
{const W=World.prototype,R_=Renderer.prototype,{grass}=W;
  W.grass=function(o){if(!o.lo||o.map)return grass.call(this,o);const R=this.R,q=R.tf_;R.tfS_=null;if(!o.turf||!q||!q.V)return;const e=o.eye,a=Math.round(e[0]/TFC),b=Math.round(e[2]/TFC),glass=o.turf>.6,end=glass?(TFP/2-1)*8:q.end||q.far,V=[],t0=performance.now();
    for(const[i,j]of glass?TFALL:TFORD){const A=a+i,B=b+j,x=(A+.5)*TFC,z=(B+.5)*TFC,d=Math.hypot(x-e[0],z-e[2])-TFC*.71;if(d>end)continue;const k=tuftSlot(A,B),id=(A+4096)*8192+B+4096;if(q.id[k]!==id){/* not there yet */if(!glass||performance.now()-t0>2.5||!detailChunk(this.M,A,B,TFC)||!R.sees(x,this.h(x,z)+.3,z,TFC*1.1))continue;const[n,C]=this.tuftsOf(A,B,o.play,TFN*3/8);q.id[k]=id;q.v[k]=this.tfv||0;q.l[k]=0;q.n[k]=n;q.c[k]=C;q.y[k]=this.h(x,z);const F=n?tuftBuf.slice(0,n*TFF):null;(q.F||(q.F=[]))[k]=F;if(n)q.Q.push([k,F])}if(!q.n[k]||!R.sees(x,q.y[k]+.3,z,TFC*.95))continue;V.push([k,Math.max(0,d)])}
    if(V.length)R.tfS_=Object.assign({},q,{V,...(glass?{far:Math.max(q.far,120),end}:{}),blades:(q.blades||1)*o.turf,wide:(q.wide||1)*1.08})};
  // called by R.small, after the ground and the trees
  R_.turfSmall=function(S){const q=this.tfS_;if(!q)return;this.tfS_=null;const was=this.tf_;this.tf_=q;try{this.turf(Object.assign({},S,{turf:1}))}finally{this.tf_=was}}}
