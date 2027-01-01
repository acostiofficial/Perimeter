"use strict";
// WHAT THE CAMERAS DO: they sweep, notice you, and then beep for CAMWARN seconds before the alarm goes. Get out of
// their sight in that time and nothing happens

const CAMWARN=5,CAMLOSE=1.5;                         // seconds of warning; seconds out of sight until it gives up
Object.assign(Play.prototype,{
  watch(dt){const p=this.p,w=this.w;this.camT=0;const can=this.alarm<=0&&!(this.quiet>0)&&(this.alarms.some(a=>a.on)||!this.alarms.length&&!this.alarmed);
    for(const c of this.cams){if(!c.on||this.camOff>0){c.hot=false;c.warn=0;continue}const y=c.o._y+4.12,dx=p.x-c.o.x,dz=p.z-c.o.z,d=Math.hypot(dx,dz);
      // it follows the place where it last saw you, otherwise it sweeps
      const tk=c.at&&(c.det>.12||c.hot);if(!tk)c.ph+=dt;const s=clamp(Math.sin(c.ph*.62)*1.45,-1,1),q=tk?clamp(wrapA(Math.atan2(c.at[0]-c.o.x,c.at[1]-c.o.z)-c.o.r),-1.35,1.35):s*1.2,e=wrapA(c.o.r+q-c.h);c.h=wrapA(c.h+clamp(e*4,-1.15,1.15)*dt);
      if(this.peace)continue;const seen=d<this.seeR(24)&&Math.abs(wrapA(Math.atan2(dx,dz)-c.h))<.42&&!p.dead&&w.clear([c.o.x,y,c.o.z],[p.x,p.y+p.eye*.8,p.z],c.o);
      if(seen){c.at=[p.x,p.z];c.det=Math.min(1.2,c.det+dt*(p.crouch?.55:.9))}else c.det=Math.max(0,c.det-dt*.4);
      c.bl=(c.bl||0)-dt;if(!can){c.hot=false;c.warn=0;continue}
      if(!c.hot){c.warn=Math.max(0,(c.warn||0)-dt*.4);if(seen&&c.det>=1){c.hot=true;c.lost=0;c.bt=0;this.say('A camera sees you. Hide!',2.4)}else continue}
      if(seen){c.lost=0;c.warn+=dt}else if((c.lost+=dt)>CAMLOSE){c.hot=false;c.det=Math.min(c.det,.3);this.say('The camera lost you',1.8);this.camBeep(c,d,.62);continue}
      if(c.warn>=CAMWARN){for(const o of this.cams){o.hot=false;o.warn=0}c.det=.4;this.camT=0;this.raise();return}
      const left=CAMWARN-c.warn;this.camT=this.camT?Math.min(this.camT,left):left;if((c.bt-=dt)<=0){c.bt=left<1.2?.16:left<2.6?.33:.6;c.bl=.1;this.camBeep(c,d,1.16)}}},
  // loud enough to hear from wherever the camera can see you, and from its side
  camBeep(c,d,rate){if(this.sx&&this.sx.has('beep'))this.fx('beep',{at:[c.o.x,c.o._y+4.1,c.o.z],v:1.5*Math.max(1,d/6),rate});else this.snd.tone(1900*rate,1900*rate,.09,.09)},
  camHeads(R,X){for(const c of this.cams){const L=c.on&&this.camOff<=0,m=M4.pose(c.o.x,c.o._y+(c.on?4.05:4.02),c.o.z,c.h,c.on?L?-.32:-.75:-1.1,0);R.add(X.camhead,m);c.led=!L?0:c.hot?c.bl>0?2:0:(this.time*.8+c.ph0)%1<.32?1:0;c.hm=m;if(c.led)R.add(c.led>1?X.camred:X.camled,m)}},
  // a small halo round the light, just enough to find it from far away
  camGlow(e){for(const c of this.cams)if(c.led)CAMLED.forEach((l,i)=>{const q=mpt(c.hm,[l[0],l[1],l[2]+(i?-.012:.012)]),d=Math.hypot(q[0]-e[0],q[1]-e[1],q[2]-e[2]),r=c.led>1;this.gl.push({x:q[0],y:q[1],z:q[2],size:clamp(d*.011,.055,.3)*(r?1.3:1)*(i?.7:1),r:r?1:.16,g:r?.13:1,b:r?.07:.36,a:.6,add:1,t:1,life:1})})}
});
