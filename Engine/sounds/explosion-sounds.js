"use strict";
// WHAT AN EXPLOSION SOUNDS LIKE. It follows from its power (BKG in human-player/explosions.js): a sharp bang for a grenade, up to a blow with a long crash behind it for a storage tank. Fuel bursts into flames, vehicles
// add torn metal, water throws up a column, and far away only the deep part arrives. Recordings: see Data/sounds/CREDITS.txt. When they are missing, the older sound is played
{const X={ex_small:[1.15,20,.55],ex_mid:[1.35,26,.6],ex_big:[1.5,34,.6],ex_huge:[1.6,46,.6],ex_fuel:[1.45,30,.55],ex_metal:[.7,20,.45],ex_far:[1.0,110,.3],ex_water:[1.3,28,.3],ex_nuke:[1.5,230,.3]};for(const n in X)SFX[n]=X[n];
// from how many kilograms on, and the power each recording is made for
const SET=[['ex_small',0,.3],['ex_mid',1.2,2.8],['ex_big',6,11],['ex_huge',24,45]],P=Play.prototype;
P.boomSound=function(at,W,kd,vol=1){const S=this.sx;if(!S?.has('ex_mid'))return false;const C=Math.cbrt(W),p=this.p,U=this.uav&&!this.uav.dead?this.uav.p:null,d=U?Math.hypot(U[0]-at[0],U[1]-at[1],U[2]-at[2]):Math.hypot(p.x-at[0],p.y-at[1],p.z-at[2]);
  let s=SET[0];for(const q of SET)if(W>=q[1])s=q;let n=s[0],mid=s[2];if(kd==='fuel'&&W>=1.2&&W<24){n='ex_fuel';mid=11}
  // between two recordings the same one sounds a little deeper and louder, or higher and softer
  const rate=clamp(Math.pow(mid/W,.09),.84,1.22)*rnd(.95,1.05),v=clamp(Math.pow(W/mid,.16),.7,1.3)*vol*(kd==='salvo'?.8:1),reach=130*C,near=1-.75*sstep(reach*.6,reach*2.2,d),wet=at[1]<this.w.h(at[0],at[2])+3&&this.soil(at[0],at[2]).u==='water',max=Math.min(2200,620*C);
  this.fx(wet&&W>1?'ex_water':n,{at,rate,v:v*near,max});if(wet&&W>1)this.fx(n,{at,rate,v:v*near*.55,max});
  if(kd==='vehicle'&&d<160)this.fx('ex_metal',{at,rate:rnd(.88,1.12),v:.9*vol,delay:rnd(.01,.06),max:320});if(kd==='fuel'&&W>=24&&d<reach*1.5)this.fx('ex_fuel',{at,rate:rnd(.8,.9),v:.7*vol,delay:.08,max});
  if(W>=1&&d>reach*.55&&kd!=='pop')this.fx('ex_far',{at,rate:clamp(1.12-.07*C,.72,1.1)*rnd(.95,1.05),v:clamp(.3+.24*C,.4,1.5)*sstep(reach*.55,reach*1.6,d)*vol,max:Math.min(2600,900*C)});return true};
// the big one: its own blow, crashing behind it, and rolling thunder that comes back from the hills
P.nukeSound=function(k,e,pw){const S=this.sx;if(!S?.has('ex_nuke'))return false;const at=[k[0],k[1]+20,k[2]],big=pw>1;this.fx('ex_nuke',{at,rate:big?.80:.94,v:big?1.25:1,delay:e,max:4000});this.fx('ex_huge',{at,rate:.62,v:big?3:2.4,delay:e+.05,max:4000});this.fx('ex_far',{at,rate:.62,v:1.5,delay:e+1.6,max:4000});this.fx('ex_far',{at,rate:.5,v:big?1.6:1.1,delay:e+4.2,max:4000});if(big)this.fx('ex_far',{at,rate:.44,v:1.3,delay:e+7.5,max:4000});return true}}
