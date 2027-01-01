"use strict";
// PHONES AND TABLETS. A strong one gets the full picture of the computer (Medium at most by itself), all others the light picture (core/light-picture.js), which has grass, relief,
// soft shadows and shine as well. Which one it is, is decided from the card and the memory. When the full picture turns out to be too slow, the next start uses the light one
const PHONE={coarse:matchMedia('(pointer:coarse)').matches,
  card(){return((GCARD.raw||'')+' '+(WG.gl?.info||'')).toLowerCase()},
  // the strong ones: Adreno 730 and newer, Mali G710 and newer, the chips of iPad and newer iPhones (only with WebGPU, which needs such a chip), Xclipse
  strong(){if(!this.coarse)return true;const s=this.card(),m=navigator.deviceMemory||8,wg=!!WG.gl&&!WG.gl.lost,a=/adreno[^0-9]{0,12}(\d)(\d\d|xx)/.exec(s),g=/mali-g(\d+)/.exec(s);if(m<6)return false;if(a)return+a[1]>7||+a[1]===7&&(a[2]==='xx'?m>=8:+a[2]>=30);if(g)return+g[1]>=710&&+g[1]<1000;if(/fifth-gen|gen-5|5th-gen/.test(s))return true;if(/valhall/.test(s))return m>=12;if(/xclipse|rdna|tegra|nvidia/.test(s))return true;if(/apple/.test(s))return wg;return false},
  // after a quarter of a minute of play: fewer than 24 pictures a second although everything has been turned down
  slow(A,dt){if(!this.coarse||LITE.on||!WEBGAME||this.told||!A.play||A.paused||LOADER.on||LITE.kept!==null)return;if((A.ema||0)>1/24&&A.gq===0){if((this.t=(this.t||0)+dt)>15){this.told=1;LITE.put(1);A.play.say('Too slow with the full picture. The next start uses the light one',5)}}else this.t=Math.max(0,(this.t||0)-dt)}};
{const P=App.prototype,{adapt}=P;P.adapt=function(dt){PHONE.slow(this,dt);return adapt.call(this,dt)}}
// GRASS on phones: fewer and broader blades, so the meadow stays as thick
{const W=World.prototype,{grass}=W;W.grass=function(o){grass.call(this,o);const R=this.R,q=R.tf_;if(!q||o.lo||!R.touch)return;const k=LITE.on?.85:.82;q.blades=(q.blades||1)*k;q.wide=(q.wide||1)*(LITE.on?1.45:1.24);if(LITE.on){q.dens=Math.min(1,q.dens*1.5);q.far=Math.max(q.far,Math.min(q.end,q.far*1.4))}}}
