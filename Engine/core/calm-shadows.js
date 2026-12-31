"use strict";
// CALM SHADOWS. On foot the two near shadow maps took turns, one in each picture. While you walked, your own shadow stayed behind for one picture and caught up in the next: at 25 pictures a second it trembled.
// Now a map that shows somebody who moves is drawn in every picture; it rests only while everybody near you stands still.
// The sun goes on in tiny steps for the shadows, the same step for all near maps, so that no two of them disagree
{const R=Renderer.prototype,{shRest}=R,MOVE=.012,STEP=.99999997;
  const who=G=>{const p=G.p;let k=0;for(const g of G.guards||[])if(!g.dead&&Math.abs(g.x-p.x)<16&&Math.abs(g.z-p.z)<16)k+=g.x*1.31+g.z*2.17+(g.h||0)*.4;return[p.x,p.y+(p.eye||0),p.z,(p.h||0)*.6,(p.pitch||0)*.3,k]};
  R.shRest=function(i,ev){if(!shRest.call(this,i,ev))return false;const G=window.perimeter?.play;if(!G?.p||i>1)return true;const L=this.shW_||(this.shW_=[]),q=who(G),o=L[i];
    // the second map is wider: your shadow reaches into it only when the sun is low
    if(i===1&&(G.w?.env?.sunD?.[1]??0)>.30&&!(G.guards||[]).length)return true;
    if(o&&q.every((v,j)=>Math.abs(v-o[j])<MOVE))return true;L[i]=q;return false};
  R.shadowSun=function(S){const d=S.env.sunD,q=this.sd_;if(q&&this.sdE===S.env&&q[0]*d[0]+q[1]*d[1]+q[2]*d[2]>STEP)return q;this.sdE=S.env;return this.sd_=[...d]}}
