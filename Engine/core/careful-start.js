"use strict";
// CAREFUL START: the heavy parts of the picture are switched on one after the other, never two at once. The name of the part
// that is being tried is written down first. If the graphics card stops during the try, that part stays off from then on
// and everything else goes on. A part that has worked once on this computer starts at once the next time

const PARTS={snow:'falling snow',rain:'falling rain',splash:'rain splashes',volume:'clouds',grass:'grass',ao:'soft shadows in corners and glow',far:'forest far away',mirror:'reflections in water',contact:'small shadows',lamps:'shadows of lamps and of the weapon',cloudsun:'shadows of clouds',large:'large textures',air:'light in the air',bands:'bands of light under clouds',motion:'motion blur',steady:'steady picture'},TRYMS=3000,EXTRA=['lamps','contact','cloudsun'];
// EXTRA: shadows of lamps, of the weapon and of clouds, and the small ones. They wait for the switch in Graphics, and a stop of the card turns that switch off.
// STOPS: how often the card has stopped with this version. Every version begins at 0. After each stop the picture is lighter: 1 no extras and no reflections, 2 not High, 3 Low
const GUILTY={'lamp shadows':'lamps','mirror picture':'mirror','small shadows':'contact',corners:'ao',glow:'ao',clouds:'volume',grass:'grass','forest far away':'far',splashes:'splash','light in the air':'air','light under clouds':'bands','motion blur':'motion','steady picture':'steady'};
class Careful{
  constructor(){const o=LS.get('parts')||{};this.ok=o.v===VER?o.ok||{}:{};this.bad=o.bad||{};this.off={...o.v===VER?o.off:0,...this.bad};this.cur='';this.t=this.seen=this.n=0;this.last='';this.lt=-1e9;const t=LS.get('try');this.extra=LS.get('extra')===VER;const st=LS.get('stops')||{};/* a stop of an older version no longer makes this one careful */this.stops=st.v===VER?st.n:0;if(this.stops)this.off.mirror=1;if(this.stops>1)this.off.air=this.off.motion=1;if(t){this.off[t]=1;LS.del('try');this.found=t}this.save()}
  save(){LS.set('parts',{v:VER,ok:this.ok,off:this.off,bad:this.bad})}
  // may this part be drawn now?
  no(k){return!!this.compatOff?.has(k)||!!this.off[k]||!this.extra&&EXTRA.includes(k)}
  may(k){if(this.no(k))return false;if(this.ok[k]||this.free)return true;const t=performance.now();if(this.cur===k){this.seen=t;if(++this.n>25&&t-this.t>TRYMS)this.done();return true}if(this.cur){if(t-this.seen<1500)return false;this.cur='';LS.del('try')}if(t-this.lt<400)return false;this.cur=k;this.t=this.seen=t;this.n=0;LS.set('try',k);return true}
  // for something that takes its own time: begin, keep waiting, and done a moment after it is there
  begin(k){if(this.no(k))return false;if(this.ok[k]||this.free)return true;const t=performance.now();if(this.cur&&t-this.seen<1500||t-this.lt<400)return false;this.cur=k;this.t=this.seen=t;LS.set('try',k);const h=setInterval(()=>{if(this.cur===k)this.seen=performance.now();else clearInterval(h)},500);return true}
  end(k){setTimeout(()=>{if(this.cur===k)this.done()},TRYMS)}
  done(){const k=this.cur;this.ok[k]=1;this.last=k;this.lt=performance.now();this.cur='';LS.del('try');this.save()}
  // the card stopped: the part on trial is to blame, or the one that was switched on just before
  // at: the job the card was working on. If that job is a part that can be left out, it is the guilty one, and it stays off in later versions too
  blame(at){this.stops++;LS.set('stops',{v:VER,n:this.stops});this.extra=false;LS.del('extra');const g=GUILTY[at];if(g&&!this.off[g])this.bad[g]=1;const k=g&&!this.off[g]?g:this.cur||(performance.now()-this.lt<6000?this.last:'');LS.del('try');if(k){this.off[k]=1;delete this.ok[k];this.save()}return k}
  again(){this.stops=0;LS.del('stops');this.off={};this.bad={};this.ok={};this.save()}
}
