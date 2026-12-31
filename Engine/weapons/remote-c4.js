"use strict";
// REMOTE C4: charges you stick anywhere, as many as you carry, and set off yourself with a hand trigger, all at once and
// from any distance. Left button sticks one on, right button (or T, whatever you hold) squeezes the trigger.
// The timed C4 is in weapons/c4.js; both kinds share the list this.bombs, the remote ones have rc:1

// n how many you start with, gap seconds between two charges going off, box how many an ammo box gives
const RC4={n:5,gap:.14,box:3};
GUNS.rc4={name:'Remote C4',mag:1,dmg:0,gap:.6,noise:0,spread:0,zoom:1.05,rel:.75,kick:0,bomb:1,remote:1,hand:1,hip:[-.03,-.105,.36],ads:[0,-.1,.34],vol:.2};SLOTS.push('rc4');

// ---- the charge: a wrapped block with straps, a receiver with a lamp and an aerial, two wires. g: with the part the hand holds
function rc4Charge(m,g){const P=0x7f6f4c,D=0x24282a,K=(a,b,c,d,e,f,q,mt,bv=.002)=>m.box(a,b,c,d,e,f,q,{mt,bv});K(-.05,-.02,-.074,.05,.044,.074,P,MT.NYLON,.007);
  // folded paper at both ends, a dark plain label, two straps with buckles
  for(const s of[-1,1]){const z=s*.0745,F=(a,b,c,q)=>{m.mt=MT.NYLON;m.tri(a,b,c,q,[0,0,0])};F([-.048,-.018,z],[.048,-.018,z],[0,.014,z+s*.0025],shade(P,.86));F([-.048,.042,z],[.048,.042,z],[0,.010,z+s*.004],shade(P,1.1))}
  K(-.0508,.0,-.03,.0508,.032,.03,0x3a3830,MT.NYLON,.001);for(const z of[-.05,.05]){K(-.0525,-.022,z-.0085,.0525,.0465,z+.0085,0x5e6468,MT.NYLON,.0015);K(-.0535,.012,z-.006,-.0505,.026,z+.006,D,MT.POLY)}
  // receiver: box, rim, screws, switch
  K(-.033,.044,-.042,.027,.064,.034,D,MT.POLY,.004);K(-.029,.0635,-.038,.023,.0665,.03,0x343a3d,MT.POLY,.0015);for(const x of[-.0245,.0185])for(const z of[-.033,.025])m.tube([[x,.066,z],[x,.0682,z]],.0026,8,0x8d9294,{mt:MT.STEEL,cap:.1});K(-.022,.066,-.004,-.012,.0705,.012,0x9a9fa2,MT.STEEL,.001);m.tube([[.004,.066,-.012],[.004,.069,-.012]],.0095,14,0x15181a,{mt:MT.POLY,cap:.05});
  // aerial with a spring at its foot
  m.tube([[-.018,.064,.026],[-.019,.074,.03]],[.0062,.0045],10,0x15181a,{mt:MT.POLY,cap:.2});m.tube([[-.019,.072,.029],[-.026,.112,.044],[-.040,.186,.072]],[.0022,.0017,.0013],7,0x9aa0a4,{mt:MT.STEEL,cap:.3});m.tube([[-.0398,.184,.0712],[-.0407,.190,.0733]],.0032,8,0x15181a,{mt:MT.POLY,cap:.8});
  // wires into the block
  m.tube([[.026,.055,.016],[.047,.066,.03],[.058,.044,.05],[.047,.030,.058]],.0024,6,0xb02a1c,{mt:MT.POLY});m.tube([[.026,.053,.004],[.05,.070,.012],[.064,.046,.03],[.048,.022,.046]],.0024,6,0x23262a,{mt:MT.POLY});
  if(g)m.extrude([[-.056,-.018],[-.004,-.018],[-.012,-.06],[-.026,-.1],[-.036,-.132],[-.076,-.122],[-.064,-.08]],-.0145,.0145,.0062,P,{mt:MT.NYLON})}
// ---- the trigger: a green case with a black lever that the fingers squeeze, and a stub aerial
const RCH=[.017,.014];
function rc4Trigger(m){const G=0x53603c,D=0x1b1e1f;m.extrude([[-.052,.044],[-.042,.054],[.014,.054],[.024,.044],[.024,.014],[.001,-.004],[-.035,-.118],[-.043,-.128],[-.076,-.122],[-.083,-.110],[-.052,-.008]],-.0175,.0175,.005,G,{mt:MT.POLY});
  for(const s of[-1,1]){const x=s*.0174;m.extrude([[-.040,.028],[.004,.028],[-.026,-.074],[-.062,-.074]],Math.min(x,x+s*.0016),Math.max(x,x+s*.0016),.0007,shade(G,1.12),{mt:MT.POLY});for(const[z,y]of[[-.043,.043],[.014,.043],[-.045,-.116],[-.071,-.111]])m.tube([[x,y,z],[x+s*.0016,y,z]],.0042,10,D,{mt:MT.GUN,cap:.15});m.tube([[x,RCH[1],RCH[0]],[x+s*.0025,RCH[1],RCH[0]]],.0048,12,D,{mt:MT.GUN,cap:.2})}
  m.tube([[0,.052,-.022],[0,.060,-.022],[0,.066,-.022],[0,.092,-.022]],[.0135,.0135,.0100,.0082],16,D,{mt:MT.POLY,cap:.1});for(let i=0;i<3;i++)m.tube([[0,.070+i*.007,-.022],[0,.0725+i*.007,-.022]],.0100-.0006*i,14,0x26292b,{mt:MT.POLY,cap:.1});m.tube([[0,.092,-.022],[0,.150,-.022],[0,.176,-.022]],[.0066,.0054,.0042],12,D,{mt:MT.POLY,cap:.9});m.tube([[.0095,.0535,.008],[.0095,.0555,.008]],.0036,10,0x3a0f0a,{mt:MT.POLY,cap:.4})}
function rc4Lever(m){m.extrude([[.009,.021],[.024,.019],[.0285,.006],[.012,-.034],[-.014,-.104],[-.024,-.110],[-.029,-.102],[.004,-.012]],-.0118,.0118,.003,0x1b1e1f,{mt:MT.POLY})}

Object.assign(Play.prototype,{
  rcN(){return this.p.ammo.rc4+this.p.res.rc4},
  rcSet(){let n=0;for(const b of this.bombs)if(b.rc&&!b.go)n++;return n},
  // what the hand shows: a charge, or the trigger when it is in use or when there is nothing left to place
  handOf(){const p=this.p;return p.gun==='rc4'&&(p.tr||!this.rcN())?'rct':p.gun},
  useRC(){const p=this.p;if(p.ammo.rc4>0)p.ammo.rc4--;else p.res.rc4=Math.max(0,p.res.rc4-1)},
  // which kind goes on a target when you press E: the one in your hand, otherwise the one you have
  c4Kind(){const r=this.rcN()>0;return this.p.gun==='rc4'&&r||!this.c4n()&&r?1:0},
  canTrig(){return this.state==='run'&&!this.p.dead&&!this.p.tr},
  trigger(){const p=this.p;if(!this.canTrig())return;if(!this.rcSet()){this.fx('dry');this.say(this.rcN()?'No charge placed yet. Left button sticks one on':'No remote C4 left',1.8);return}
    const busy=p.ride||this.uav||this.climb||this.zip||this.nest||this.map;if(busy){this.setOff();return}
    p.tr={t:0,from:p.gun};if(p.gun!=='rc4'){p.gun='rc4';this.fx('cloth')}else this.fx('cloth',{v:.6});p.rel=0;p.zoom=0;p.z01=0;p.draw=0;this.bino=false},
  // the charges get the signal one after another, the nearest first
  setOff(){const p=this.p,L=this.bombs.filter(b=>b.rc&&!b.go).sort((a,b)=>Math.hypot(a.p[0]-p.x,a.p[2]-p.z)-Math.hypot(b.p[0]-p.x,b.p[2]-p.z));this.fx('bolt',{v:1.1,rate:1.5});if(!this.sx)this.snd.tone(1800,900,.04,.2);L.forEach((b,i)=>{b.go=1;b.t=.05+i*RC4.gap})},
  trigStep(dt){const p=this.p,T=p.tr;if(!T)return;if(p.gun!=='rc4'||p.dead){p.tr=null;p.sq=0;return}if(p.draw<.92)return;T.t+=dt;p.sq=T.t<.12?T.t/.12:T.t<.5?1:Math.max(0,1-(T.t-.5)/.12);if(T.t>.12&&!T.done){T.done=1;this.setOff()}
    if(T.t>.95){p.tr=null;p.sq=0;if(T.from!=='rc4')this.equip(T.from);else if(this.rcN()){p.draw=0;this.fx('cloth',{v:.6})}}}
});
{const S=Play.prototype.stick,A=Play.prototype.arm,F=Play.prototype.fuses,H=Play.prototype.shoot,Q=Play.prototype.equip,ST=Play.prototype.step;
  Play.prototype.stick=function(){this.rcNext=GUNS[this.p.gun].remote;const u=this.useC4;if(this.rcNext)this.useC4=this.useRC;try{S.call(this)}finally{if(this.rcNext)delete this.useC4;this.rcNext=0}};
  Play.prototype.arm=function(k,n,o){A.call(this,k,n,o);if(!this.rcNext)return;const b=this.bombs[this.bombs.length-1],m=this.rcSet()+1;b.rc=1;b.t=1e9;b.bt=0;this.say(m===1?this.desk?'Charge placed. Press T or the right button to set it off':'Charge placed. Tap Set off when you are clear':m+' charges placed',2.4)};
  // remote charges wait: a slow lamp, no beeping. The rest of the list goes on as before
  Play.prototype.fuses=function(dt){for(const b of this.bombs)if(b.rc&&!b.go&&b.t>1e6){const lost=b.o&&b.o._gone;b.beep=9;F_seat(this,b,lost)}F.call(this,dt);for(const b of this.bombs)if(b.rc&&b.t>1e6){b.bt=(b.bt+dt)%1.5;b.on=b.bt<.18}};
  Play.prototype.shoot=function(){const p=this.p;if(p.tr)return;if(p.gun==='rc4'&&!this.rcN()&&p.draw>.75){this.in.fire=0;if(p.cd<=0){p.cd=.4;this.fx('dry');this.say(this.rcSet()?this.desk?'All charges are placed. Right button or T sets them off':'All charges are placed. Tap Set off':'No remote C4 left. An ammo box has some',1.8)}return}H.call(this)};
  Play.prototype.equip=function(g){if(this.p.tr&&this.p.tr.t<.95&&!this.p.tr.done)return;const t=this.p.tr;if(t){this.p.tr=null;this.p.sq=0}Q.call(this,g)};
  Play.prototype.step=function(dt){ST.call(this,dt);if(this.p.tr&&this.state==='run')this.trigStep(dt)}}
// what a charge was stuck to is gone and left nothing behind: it drops to the ground
function F_seat(P,b,lost){if(!lost)return;const o=b.o,q=P.w.ex.find(e=>e._rv&&e._rv.src&&e._rv.src===o);if(q)return;b.o=null;const y=P.w.floor(b.p[0],b.p[2],b.p[1]+.2);b.p=[b.p[0],y+.03,b.p[2]];b.n=[0,1,0];P.seat(b)}
// how the trigger is turned in the hand, so that you see its side and the lever
const RCPOSE=M4.pose(.02,.035,.06,1.12,.05,-.12);
