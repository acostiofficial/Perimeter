"use strict";
// SHARPNESS: how clear the finished picture is. It is the last step (FUP in materials/shaders.js, FFIN in core/film-picture.js): fine detail is made stronger where there is room for it,
// less at edges that are strong already, so no white lines appear along them
const SHARPQ={N:['Soft','Normal','Sharp','Very sharp'],K:[.25,.6,1,1.6],get i(){if(this.v===undefined){const q=LS.get('sharp');this.v=q==null?2:clamp(q|0,0,3)}return this.v},set i(v){this.v=v;LS.set('sharp',v)},get k(){return this.K[this.i]}};
if(!LS.get('set84')){LS.set('set84',1);LS.set('film67',1);LS.del('nosteady70');FILMP.v=undefined;MSAAQ.i=0}
{const P=App.prototype,{gfxRows}=P;
  P.gfxRows=function(d){const o=gfxRows.call(this,d),n='Sharpness',s=segs(SHARPQ.N,SHARPQ.i,i=>{SHARPQ.i=i;this.busy=2;d()});s.setAttribute('aria-label',n);s.classList.add('gcy');s.style.flex='1';const at=o.findIndex(e=>e.textContent?.startsWith('MSAA'));o.splice(at<0?4:at+1,0,el('div',{cls:'gcr'},el('span',{textContent:n}),el('div',{cls:'gcc'},s)));return o}}
