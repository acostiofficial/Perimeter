"use strict";
// YOUR OWN SHADOW: it falls wherever a soldier's does, from the sun, the moon and lamps, on every quality level. Where no light has a direction, in rain or in the shade, there is the soft
// dark spot under your feet that everybody else has too. Graphics: Your shadow
const MYSHADOW={get on(){if(this.v===undefined)this.v=LS.get('myshadow')!==0;return this.v},set on(v){this.v=!!v;LS.set('myshadow',v?1:0)}};
{const R=Renderer.prototype,{touching}=R,{gfxRows}=App.prototype;
  R.touching=function(S){touching.call(this,S);const P=window.perimeter?.play;if(!MYSHADOW.on||!P||!S.fill||S.bg||S.flat||S.mir||this.noSun()||P.uav||P.zip||P.behind?.())return;const p=P.p;if(p.dead||p.ride)return;
    // the nearest things come first in the list; when it is full the farthest one makes room
    const n=Math.min(this.cN_||0,11),q=n*4,c=Math.cos(p.h),s=Math.sin(p.h),w=.13,st=Math.sin((p.bob||0))*Math.min(.24,(p.spd||0)*.07);this.tA_.set([p.x,p.y,p.z,-1],q);this.tB_.set([p.x+c*w+s*st,p.z-s*w+c*st,p.x-c*w-s*st,p.z+s*w-c*st],q);this.tC_.set([1,p.y+.09,p.y+.09,0],q);this.cN_=n+1};
  App.prototype.gfxRows=function(d){const o=gfxRows.call(this,d),n='Your shadow',s=segs(['Yes','No'],MYSHADOW.on?0:1,i=>{MYSHADOW.on=!i;this.busy=2;d()});s.setAttribute('aria-label',n);s.classList.add('gcy');const at=o.findIndex(e=>e.textContent?.startsWith('Shadows'));o.splice(at<0?o.length-2:at+1,0,el('div',{cls:'gcr'},el('span',{textContent:n}),el('div',{cls:'gcc'},s)));return o}}
