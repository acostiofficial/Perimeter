"use strict";
// THE BUTTONS THAT FLOAT OVER THE MAP: satellite or night vision, whole width, centre on you, close

Object.assign(Play.prototype,{
  mapMe(){const m=this.map,p=this.p;if(!m)return;m.et=Math.min(m.et,Math.max(120,this.mapFit().e*.45));m.cx=m.cy=0;[m.x,m.z]=this.mapIn(p.x,p.z,Math.min(m.e,m.et));m.dr=false},
  mapWide(){const m=this.map,f=this.mapFit();if(!m)return;m.cx=m.cy=0;m.et=m.fit=f.e;[m.x,m.z]=[f.x,f.z];m.dr=false}
});
App.prototype.mapButtons=function(){if(this.mapB)return;this.mapB=1;const on=(i,f)=>{const b=$(i);b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();const P=this.play;b.blur();if(P?.map&&!this.paused)f(P)})};on('mSat',P=>{P.map.nv=false});on('mNv',P=>{P.map.nv=true});on('mFit',P=>P.mapWide());on('mMe',P=>P.mapMe());on('mShut',P=>P.closeMap());on('mFold',()=>{const s=$('mside'),f=s.classList.toggle('fold');$('mFold').textContent=f?'+':'–';$('mFold').setAttribute('aria-expanded',String(!f))})};
