"use strict";
// REAL SPEEDS: every figure in one place, taken from the real machines. Change a number here and the vehicle changes.
// Wheels and tracks: top speed on a road (km/h), the same on open ground, engine power that reaches the wheels (watts for
// each kilogram: this decides how long it takes to get there), grip when starting and climbing (m/s²), and the speed at
// which crews drive their patrols (km/h)

const ROADSPEED={
  jeep:[120,75,34,5.6,40],     // light 4x4
  car:[180,60,62,6.0,40],
  pickup:[165,75,50,5.8,38],
  van:[140,55,38,5.4,36],
  bus:[95,40,18,4.6,32],
  truck:[71,42,15,5.0,34],     // KrAZ-255
  tanker:[80,38,14,4.4,30],
  forklift:[20,12,14,3.6,10],
  apc:[70,48,26,6.2,36],       // T-80U
  btr:[80,50,20,5.8,40],       // BTR-80
  arty:[85,40,16,4.8,32],      // 8x8 truck with a towed gun
  tos:[60,42,18,5.6,30],       // TOS-1A
  nuke:[70,40,15,4.8,32],      // 8x8 launcher
  nukeup:[70,40,15,4.8,32],
  icbm:[45,28,9,4.0,25],       // 16x16 launcher
  icbmup:[45,28,9,4.0,25]};
// Helicopters: top speed (km/h), climb (m/s), how hard it speeds up (m/s²), patrol speed of crews (km/h)
const AIRSPEED={
  heli:[335,12.5,5.5,160],     // Mi-24
  mi8:[250,9,4.6,150],         // Mi-8
  ch47:[310,12,5,150],         // CH-47F
  v22:[510,16,6.5,240]};       // V-22, engines tilted forwards
// Jets near the ground: top speed (km/h), thrust against weight (m/s²), hardest turn (times gravity)
const JETSPEED={su34:[1400,11.5,7],su35:[1400,14,9],su27:[1380,13,8.5]};
// crews of planes: speed at which the nose lifts, on patrol, and when landing (metres a second)
const JETV={rot:58,crew:130,land:52};
// Deep snow: ground clearance in metres, and how much the snow holds this vehicle back. Tracks carry the weight on a large
// surface and sink little; narrow tyres sink to the ground. Once the snow reaches the belly the vehicle pushes it along
// (rules after CRREL report 95-1, U.S. Army cold regions laboratory: resistance times 2.5 to 4 from there on)
const SNOWGO={jeep:[.21,1.7],car:[.16,2.2],pickup:[.23,1.8],van:[.18,2],bus:[.25,1.9],truck:[.36,1.35],tanker:[.27,1.6],forklift:[.12,2.4],
  apc:[.45,.8],btr:[.475,1.1],arty:[.40,1.3],tos:[.47,.9],nuke:[.40,1.35],nukeup:[.40,1.35],icbm:[.47,1.3],icbmup:[.47,1.3]};
const KMH=1/3.6,GRAV=9.81;
for(const[i,[v,off,pw,grip,crew]]of Object.entries(ROADSPEED))Object.assign(TYPES[i].drive,{mx:v*KMH,off:off/v,pw,ac:grip,v:crew*KMH});
for(const i in SNOWGO)if(TYPES[i]?.drive)TYPES[i].drive.sn=SNOWGO[i];
for(const[i,[v,cl,ac,crew]]of Object.entries(AIRSPEED))Object.assign(TYPES[i].drive,{mx:v*KMH,cl,ac,v:crew*KMH});
for(const[i,[v,ac,g]]of Object.entries(JETSPEED))Object.assign(TYPES[i].drive,{mx:v*KMH,ac,gmax:g,v:JETV.crew,see:150});

Object.assign(World.prototype,{
  // how deep the wheels can sink in at this spot. Snow: thin on roads that are cleared, half in a fresh track. Mud: none on
  // roads and little on gravel, deeper where wheels have already churned it up. Sand: a thin layer blown over roads, firmer where it was pressed
  snowAt(x,z){const E=this.env,s=E.soD||0,k=E.soK;if(!s)return 0;const p=this.paintAt(x,z);if(p>2||this.wayAt(x,z,.3))return k===1?s*.30:k===3?s*.12:0;const t=this.R.pressed(x,z);
    return k===1?s*(p?.6:1)*(t?.5:1):k===2?s*(p===2?.3:p===1?1.15:1)*(t?1.15:1):s*(p?.6:1)*(t?.7:1)},
  // what is left of the speed of vehicle D there: 1 nothing lost
  snowGo(D,x,z){const s=this.snowAt(x,z);if(!s||!D.sn)return 1;const[c,k]=D.sn,q=s/c;return clamp(1/((1+k*q)*(q>1?1+.6*Math.min(1,(q-1)*1.5):1)),.10,1)}
});
Object.assign(Ride.prototype,{
  // what the engine and the air do to the speed f in one moment. At low speed the wheels' grip is the limit, later the
  // power of the engine, and at top speed the air takes all of it. Off the road the ground holds it back much sooner
  pull(f,my,dt){const D=this.D,w=this.G.w;if((this.sut=(this.sut||0)-dt)<0){this.sut=.2;this.soft=w.under(this.x,this.z,w.floor(this.x,this.z,this.y+.6))==='hard'||w.wayAt(this.x,this.z,.3)?0:1;/* the snow in front of it */const q=this.L+.8;this.snT=w.snowGo(D,this.x+Math.sin(this.h)*q*Math.sign(my),this.z+Math.cos(this.h)*q*Math.sign(my));/* mud and sand let the wheels slip sideways */const so=w.env.soK;this.grp=this.snT<1?so===2?1-.55*Math.min(1,w.env.soD/.3):so===3?.8:1:1}const go=this.snk=lerp(this.snk??1,this.snT??1,Math.min(1,dt*1.3));this.sof=lerp(this.sof??this.soft,this.soft,Math.min(1,dt*1.5));
    const top=go*(my>0?D.mx*lerp(1,D.off,this.sof):Math.min(5.5,D.mx*.35))*Math.max(.35,Math.abs(my)),s=Math.abs(f),vb=Math.min(top*.8,D.pw/D.ac),a=D.ac*Math.min(1,vb/Math.max(s,.1)),k=D.ac*vb/top*Math.pow(s/top,2);return f+Math.sign(my)*(a-(go<1?Math.min(k,8):k))*(go<1?.45+.55*go:1)*dt},
  // how fast it can turn before the tyres or tracks slide
  hold(f){return(this.D.hv?6.5:9.5)*(.6+.4*(this.grp??1))/Math.max(Math.abs(f),.5)}
});
