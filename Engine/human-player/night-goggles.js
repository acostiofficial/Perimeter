"use strict";
// NIGHT VISION GOGGLES: N swings them down over your eyes and up again. The green picture is made in materials/shaders.js (md==4)

// NVDOWN, NVUP: seconds they need to come down and to go up. NVLAMP: strength of their own lamp, which only they can see
const NVDOWN=.32,NVUP=.24,NVLAMP=2;
Object.assign(Play.prototype,{
  goggles(){if(this.state!=='run'||this.p.dead||this.map||this.uav&&!this.nanoHand(this.uav))return;this.nvOn=!this.nvOn;this.nvF=this.nvOn?1:0;this.fx('cloth',{v:.8});this.fx('beep',{v:.3})},
  // how bright the world is, so that the picture is as clear at night as by day
  nightLum(){const E=this.w.env;return E.sunC[1]*Math.max(.12,E.sunD[1])*.45+E.skyC[1]},
  // what the last step of the picture needs to know: how far down they are, how strongly they lift the light
  nightEye(){const t=this.time,dt=clamp(t-(this.nvT??t),0,.1),k0=this.nvK||0;this.nvT=t;if(this.p.dead)this.nvOn=false;const k=this.nvK=clamp(k0+(this.nvOn?dt/NVDOWN:-dt/NVUP),0,1);if(k0>=1&&k<1)this.nvA=1;this.nvA=(this.nvA||0)*Math.exp(-dt*2.2);
    // switched on, the tubes glow up and settle; without them your eyes first have to get used to the dark again
    if(k>=1)this.nvF=(this.nvF||0)*Math.exp(-dt*4.5);const eye=((this.nvK||0)>0?this.ex||1:this.eyeK(1))*(1+(this.lit||0)*.5);if(k<=0)return this.nvA>.01?{eye1:eye*(1-.55*this.nvA)}:{};
    return{md:4,nvS:k>=1?1:sstep(0,1,k)*.999,gn:[2.7,1.5,.85][kindOf(this.w.M)]/Math.max(this.nightLum(),.05)*(1+1.8*(this.nvF||0))*(this.fl>0?.6:1)}},
  // their lamp helps in rooms where no light comes in
  nightLamp(L,e,f){if((this.nvK||0)<1||this.uav)return;const k=Math.min(this.nightLum(),.3)*NVLAMP;L.unshift({ng:1,p:[...e],r:30,c:[k,k,k],d:[...f],cos:.80})}
});
