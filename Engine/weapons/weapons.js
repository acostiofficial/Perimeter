"use strict";
// WEAPONS: magazine, damage, rate of fire, noise, zoom and position on screen

const GUNS={rifle:{name:'Carbine',mag:30,dmg:44,gap:.088,noise:95,spread:.010,zoom:3.4,auto:1,rel:2.2,scope:1,kick:.7,hip:[-.098,-.152,.27],ads:[0,-.103,.17],vol:.75},pistol:{name:'Silenced pistol',mag:12,dmg:40,gap:.2,noise:11,spread:.009,zoom:1.5,rel:1.6,kick:.8,hip:[-.082,-.115,.38],ads:[0,-.0425,.36],vol:.22},
  ak:{name:'AK-47',mag:30,dmg:56,gap:.1,snd:'_ak',noise:110,spread:.014,zoom:1.7,auto:1,rel:2.5,kick:1.05,hip:[-.098,-.142,.27],ads:[0,-.0766,.25],vol:.9},sniper:{name:'Sniper rifle',mag:5,dmg:180,gap:1.25,noise:150,spread:.03,zoom:7.5,rel:3,scope:1,kick:2.3,hip:[-.10,-.158,.27],ads:[0,-.107,.17],vol:1.1,bolt:1},
  smg:{name:'Submachine gun',mag:32,dmg:27,gap:.068,noise:62,spread:.017,zoom:1.5,auto:1,rel:1.9,kick:.5,hip:[-.094,-.138,.31],ads:[0,-.0795,.27],vol:.6},
  shotgun:{name:'Shotgun',mag:7,dmg:17,pel:9,sp:.034,gap:.86,noise:120,spread:.012,zoom:1.35,rel:.56,tube:1,pump:1,kick:2.1,hip:[-.098,-.142,.27],ads:[0,-.0605,.25],vol:1.05},
  lmg:{name:'Machine gun',mag:100,dmg:48,gap:.082,noise:125,spread:.02,zoom:1.5,auto:1,rel:4.6,kick:.95,hip:[-.1,-.15,.25],ads:[0,-.0925,.22],vol:.95,slow:.82},
  magnum:{name:'Heavy pistol',mag:8,dmg:78,gap:.24,noise:95,spread:.011,zoom:1.5,rel:1.7,hand:1,kick:1.9,hip:[-.082,-.115,.38],ads:[0,-.0505,.36],vol:.85},
  dmr:{name:'Marksman rifle',mag:10,dmg:92,gap:.24,noise:130,spread:.016,zoom:5,rel:2.5,scope:1,far:1,kick:1.35,hip:[-.1,-.156,.26],ads:[0,-.108,.17],vol:1}},SLOTS=['rifle','pistol','ak','sniper','smg','shotgun','lmg','magnum','dmr','rpg','c4'];
GUNS.c4={name:'C4',mag:1,dmg:0,gap:.6,noise:0,spread:0,zoom:1.05,rel:.75,kick:0,bomb:1,hand:1,hip:[-.03,-.105,.36],ads:[0,-.1,.34],vol:.2};
GUNS.rpg={name:'Rocket launcher',mag:1,dmg:0,gap:.9,noise:150,spread:.004,zoom:1.7,rel:3.1,kick:2.6,rocket:1,hip:[-.115,-.15,.24],ads:[0,-.1365,.2],vol:1,slow:.86};
Object.assign(GUNS.pistol,{hand:1,sil:1});GUNS.sniper.far=1;// the weapons you carry, in your own order when the mission has one (human-player/start-kit.js)
const held=p=>{const L=SLOTS.filter(g=>p.has[g]);if(!p.ord)return L;const k=g=>{const i=p.ord.indexOf(g);return i<0?99+SLOTS.indexOf(g):i};return L.sort((a,b)=>k(a)-k(b))};
// a name inside a sentence: small letters, but not for AK-47
const midName=n=>/\d/.test(n)?n:n.toLowerCase();
