"use strict";
// PUTTING A WEAPON DOWN (Z). It falls in front of you with its rounds. When another weapon lies at your feet, you take that one up in the same move. E takes a weapon from the ground in addition.
// Only rounds are picked up by walking over them, for weapons you carry. On a phone everything is, as before
{const P=Play.prototype,{take,step}=P;
  const keeps=g=>!g||GUNS[g].bomb||GUNS[g].cam;
  P.autoTake=function(d){return this.p.has[d.gun]?!d.mine:!!this.app.touchUI&&!d.mine};
  P.canDrop=function(){const p=this.p;return this.state==='run'&&!p.dead&&!p.ride&&!this.uav&&!this.climb&&!this.zip&&!this.nest&&!this.map&&!this.bino&&!p.tr&&!keeps(p.gun)};
  P.dropGun=function(){const p=this.p,w=this.w,g=p.gun;if(!this.canDrop()){if(this.state==='run'&&!p.dead&&!p.ride&&keeps(g))this.say('You keep this with you',1.6);return}
    const near=this.loot(),other=near&&!p.has[near.gun]?near:null,rest=held(p).filter(q=>q!==g);if(!other&&!rest.length){this.say('This is your only weapon',1.6);return}
    // a little in front of you, but never behind a wall
    const s=Math.sin(p.h),c=Math.cos(p.h),free=w.ray(p.x,p.y+.9,p.z,s,0,c,1.3,3,{step:.25}).t,k=clamp(free-.3,.1,.85),x=p.x+s*k,z=p.z+c*k,y=p.y+(p.crouch?.7:1.05);this.drops.push({gun:g,x,z,y,fy:w.floor(x,z,p.y+.5)+.03,h:p.h+rnd(-.5,.5),vy:.9,n:p.ammo[g]||0,extra:p.res[g]||0,pistol:0,mine:1});
    p.has[g]=0;p.ammo[g]=p.res[g]=0;p.rel=0;p.rz=0;p.zoom=0;this.in.aim=0;this.in.fire=0;
    if(other){this.take(other);this.equip(other.gun);this.say(GUNS[other.gun].name+' for the '+midName(GUNS[g].name),1.8)}else{const real=rest.filter(q=>!keeps(q)),L=real.length?real:rest;this.equip(L.includes(this.lastGun)?this.lastGun:L[0]);this.say(GUNS[g].name+' dropped',1.6)}};
  // which weapon you had before this one
  const{equip}=P;P.equip=function(g,...a){const was=this.p.gun,r=equip.call(this,g,...a);if(this.p.gun!==was)this.lastGun=was;return r};
  P.take=function(d){const g=d.gun,had=this.p.has[g],r=take.call(this,d);if(!had&&!d.n&&!d.extra)this.say(GUNS[g].name+' picked up, but it is empty',2);return r};
  P.step=function(dt){step.call(this,dt);const p=this.p;for(const d of this.drops){/* the sound when it hits the ground, once */if(!d.hit){if(d.air){if(d.y<=d.fy){d.hit=1;this.fx('gundrop',{at:[d.x,d.y,d.z],gun:d.gun})}}else if(d.y>d.fy+.02)d.air=1;else d.hit=1}
      const q=Math.hypot(d.x-p.x,d.z-p.z);if(d.mine&&q>2.6)d.mine=0;/* the rounds for your pistol in the pocket of a soldier, also when you leave his weapon */if(d.pistol&&q<1.7&&!p.ride&&!p.dead&&p.has.pistol&&Math.abs(d.fy-p.y)<1.4&&!p.has[d.gun]){p.res.pistol+=d.pistol;this.say('+'+d.pistol+' pistol rounds',1.4);d.pistol=0;this.fx('take',{v:.7})}}}}
{const A=App.prototype,{pkey}=A;A.pkey=function(e){const G=this.play;if(e.code==='KeyZ'&&G&&!this.paused&&!G.map&&!G.radio&&G.state==='run'&&!e.ctrlKey&&!e.metaKey){if(!e.repeat)G.dropGun();return}return pkey.call(this,e)}}
