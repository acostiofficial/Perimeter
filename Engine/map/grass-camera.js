"use strict";
// GRASS ON THE SCREEN OF THE CAMERA. The screen shows a small picture of its own (R.small in core/around-scope.js). It gets the squares of grass that are ready around you, as far as the lens can see
// them, with fewer blades. The mirror picture of a lake and the surroundings of a scope stay without grass. None of these small pictures may touch the list of what you see yourself:
// before, each of them put its own in its place, and grass beside it was missing for a moment
{const W=World.prototype,R_=Renderer.prototype,{grass}=W;
  W.grass=function(o){if(!o.lo||o.map)return grass.call(this,o);const R=this.R,q=R.tf_;R.tfS_=null;if(!o.turf||!q||!q.V)return;const e=o.eye,a=Math.round(e[0]/TFC),b=Math.round(e[2]/TFC),end=q.end||q.far,V=[];
    for(const[i,j]of TFORD){const A=a+i,B=b+j,x=(A+.5)*TFC,z=(B+.5)*TFC,d=Math.hypot(x-e[0],z-e[2])-TFC*.71;if(d>end)continue;const k=tuftSlot(A,B);if(q.id[k]!==(A+4096)*8192+B+4096||!q.n[k]||!R.sees(x,q.y[k]+.3,z,TFC*.95))continue;V.push([k,Math.max(0,d)])}
    if(V.length)R.tfS_=Object.assign({},q,{V,blades:(q.blades||1)*o.turf,wide:(q.wide||1)*1.08})};
  // called by R.small, after the ground and the trees
  R_.turfSmall=function(S){const q=this.tfS_;if(!q)return;this.tfS_=null;const was=this.tf_;this.tf_=q;try{this.turf(Object.assign({},S,{turf:1}))}finally{this.tf_=was}}}
