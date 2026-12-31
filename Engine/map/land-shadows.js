"use strict";
// THE SHADOWS OF THE LAND. With a low sun a hill far behind you shades the foot of a cliff in front of you. Every piece of ground between a zone of the shadow map and the sun is
// drawn into it, as far as 420 metres away, and from both sides (Renderer.depth), so no light comes through under a hill. Farther away: map/mountain-shade.js
{const R=Renderer.prototype,D=420,SINK=(()=>{const m=M4.id();m[13]=-1.6;return m})();
  // f, r: middle and half side of the zone, back: how far behind it things are still looked up in it, put: takes a piece
  R.landCast=function(S,f,r,back,put){const w=this.wld,s=S.env.sunD,h=Math.hypot(s[0],s[2]);if(!w||!S.fill||!(s[1]>.004)||h<.05||s[1]/h>.75)return;const u=s[0]/h,v=s[2]/h,far=Math.min(D,140*h/s[1])+r,side=r*1.42;
    const see=c=>{const x=c.c[0]-f[0],z=c.c[2]-f[2],a=x*u+z*v;return a>-back-c.r&&a<far+c.r&&Math.abs(x*v-z*u)<side+c.r&&/* too low to reach up into the light of this zone */c.bb[4]>f[1]-back+(a-c.r-r)*s[1]/h};
    for(const L of[w.chunks,w.tm.values()])for(const c of L)if(c&&c.n&&!c.far&&see(c))put(c,w.I);
    // the coarse land around the square lies a little lower here, so that it never reaches through the fine one
    for(const c of w.rms||[]){if(!c.n||!see(c))continue;const q=c.lsh||(c.lsh={...c,one:false,noSh:false,later:null,k:0,f:null,vm:null,fl:null,lsh:null});q.vao=c.vao;put(q,SINK)}}}
