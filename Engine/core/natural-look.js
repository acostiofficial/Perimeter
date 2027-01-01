"use strict";
// NATURAL LOOK: a soft film picture. The curve and the colours are in the table of colours (materials/looks.js, film 2: AgX, a little warmer, quieter greens,
// lifted cool shadows). Here is what cannot be in a table: glow only round the sun and lamps, haze, dark corners, grain, how much the sun flares, no sharpening.
// Every one has a slider in the look of the mission (M.look.u), where 0 is the look as it is meant
const GXTRA=[['bm','Glow','less','more'],['hz','Haze','clearer','hazier'],['fl','Sun flare','none','lens rings'],['vi','Dark corners','less','more'],['gr','Film grain','less','more']];
Object.assign(Renderer.prototype,{
  // fl: 0 nothing, up to 1 a faint star and glow at the sun, 2 everything a lens can show
  natK(S){const G=this.gset(),on=G.film===2&&!this.gStd,u=S.lookM?.u||{},k=(n,a,b)=>{const v=u[n]||0;return v<0?1+v*a:1+v*b},E=S.env||{},dk=clamp((E.dark||0)*1.6,0,1);
    return{on,bl:(on?lerp(.080,.055,dk):.055)*k('bm',1,2.4),th:on?[lerp(2.3,.9,dk),lerp(6.5,2.6,dk)]:[.9,2.6],vg:(on?.44:1)*k('vi',1,2.2),gr:(on?1.3:1)*k('gr',1,2.2),sh:on?0:1,hz:(on?1.22:1)*k('hz',.75,2.2),fl:on?(v=>v<0?2+2*v:2+v)(u.fl||0):(v=>v<0?2+2*v:2)(u.fl||0)}}
});
{const r=Renderer.prototype.render;Renderer.prototype.render=function(S){this.nt=S.bg||S.md===1||S.md===2||S.md===3||S.md===5?{on:false,bl:S.noSky?0:.055,th:[.9,2.6],vg:1,gr:1,sh:1,hz:1,fl:0}:this.natK(S);return r.call(this,S)}}
// the natural look comes with this version, once, also for those who have chosen a curve before
if(!LS.get('look53')){LS.set('look53',1);const c=LS.get('colour');if(c&&c.film!==2)LS.set('colour',{...c,film:2})}
