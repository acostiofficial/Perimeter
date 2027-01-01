"use strict";
// CONTROLLER: PS Vita (through Moonlight, where the Vita appears as an Xbox controller), Xbox and PlayStation. Two layouts:
// "vita" needs only what a Vita has: two sticks, L, R, four buttons, the arrows, Select and Start. "full" aims and fires with L2 and R2.
// The last thing you touched decides what the screen shows: buttons of the controller, or keys

// PDEAD: how far a stick has to move before it counts. PTURN: how fast you turn, radians a second. PSLOW: turning near a soldier
const PDEAD=.17,PTURN=[3.1,2.1],PSLOW=.55,PSPEED=[.65,1,1.45];
const PAD={on:false,b:[],was:[],ax:[0,0,0,0],kind:LS.get('padKind')==='full'?'full':'vita',inv:!!LS.get('padInv'),sp:LS.get('padSpeed')??1,run:0,push:-9,sel:0,fd:0,ad:0,i:-1,rep:0,
  get N(){return this.kind==='vita'?{x:'\u2715',o:'\u25cb',s:'\u25a1',t:'\u25b3',L:'L',R:'R'}:{x:'A / \u2715',o:'B / \u25cb',s:'X / \u25a1',t:'Y / \u25b3',L:'L2',R:'R2'}},
  // ---- reading it
  read(){let g=null;try{for(const q of navigator.getGamepads?.()||[])if(q&&q.connected&&(q.mapping==='standard'||!g))g=q}catch(e){}this.was=this.b;if(!g){this.b=[];this.ax=[0,0,0,0];return false}
    this.b=g.buttons.map(q=>q.pressed||q.value>.4);const st=(x=0,y=0)=>{const l=Math.hypot(x,y);if(l<PDEAD)return[0,0];const k=Math.min(1,(l-PDEAD)/(.94-PDEAD))/l;return[x*k,y*k]};this.ax=[...st(g.axes[0],g.axes[1]),...st(g.axes[2],g.axes[3])];
    if(!this.on&&(this.b.some((v,i)=>v&&!this.was[i])||this.ax.some(v=>Math.abs(v)>.4)))this.turn(true);return true},
  hit(i){return!!this.b[i]&&!this.was[i]},
  turn(v){if(this.on===v)return;this.on=v;this.look()},
  look(){const c=document.body.classList;c.toggle('pad',this.on);c.toggle('vita',this.on&&this.kind==='vita');const A=window.perimeter;if(A)A.rk0=null},
  // ---- while you play. Runs after the keyboard was read, just before the world moves on
  play(A,P,dt){if(!this.read()||!this.on)return;const p=P.p,I=P.in,H=i=>!!this.b[i],V=this.kind==='vita',aim=V?4:6,fire=V?5:7,[lx,ly,rx,ry]=this.ax;
    
    // a button that was let go while a menu or the map was open must not stay down
    if(this.fd&&!H(fire)){this.fd=0;I.fire=0}if(this.ad&&!H(aim)){this.ad=0;p.zoom=0;p.rz=0;I.aim=I.fire2=0}if(this.hit(9)){A.pause();return}if(P.state!=='run'||p.dead){I.fire=0;return}
    const key=c=>{const h=A.keys.has(c);A.pkey({code:c,repeat:false,ctrlKey:false,preventDefault(){}});if(!h)A.keys.delete(c)};
    // Select: the map. Held down: the alarm
    if(this.hit(8))this.sel=1e-3;if(this.sel>0){if(H(8)){this.sel+=dt;if(this.sel>.6){this.sel=0;if(!P.map&&P.may('alarm'))P.toggleAlarm()}}else{this.sel=0;key('KeyM');return}}
    if(P.map){const m=P.map;I.mx=I.my=I.run=0;if(lx||ly||rx||ry)P.mapMove((lx+rx)*innerHeight*.75*dt,(ly+ry)*innerHeight*.75*dt);const z=(H(4)||H(6)?1:0)-(H(5)||H(7)?1:0);if(z)P.mapZoom(z*900*dt,innerWidth/2,innerHeight/2);if(this.hit(0))P.mapPick(innerWidth/2,innerHeight/2);if(this.hit(12))m.nv=!m.nv;if(this.hit(3))key('Space');if(this.hit(1))P.closeMap();return}
    if(lx||ly){I.mx=clamp((I.mx||0)+lx,-1,1);I.my=clamp((I.my||0)-ly,-1,1)}
    // the right stick: gentle near the middle, slower when a soldier is in front of the sights
    if(rx||ry){const f=v=>Math.sign(v)*Math.pow(Math.abs(v),1.7),k=PSPEED[this.sp]*dt*(P.bino||p.ride||P.uav?1:this.near(P)?PSLOW:1);A.look(f(rx)*PTURN[0]*k,f(ry)*PTURN[1]*k*(this.inv?-1:1))}
    const zs=P.scoping?.()&&!p.ride&&!P.uav;if(zs){const z=(H(13)?1:0)-(H(12)?1:0);if(z)P.scopeZoom(z*800*dt)}else if(this.hit(12))key('KeyN');
    if(p.ride||P.uav){const r=p.ride;if(this.hit(2))I.use=1;if(this.hit(3))key('KeyV');I.up=A.desk&&I.up||(r?(r.D.jet?H(13):!r.fly&&H(0)):H(0))?1:0;I.dn=A.desk&&I.dn||!r&&H(1)?1:0;if(r?.fly){if(H(0))I.tu=1;if(H(1))I.td=1}if(r?.D.jet&&this.hit(14))key('KeyI');
      if(this.hit(fire))this.fd=I.fire=1;if(this.hit(aim)){this.ad=1;if(r)I.fire2=1;else p.zoom=1}return}
    // sprint: push the stick forward twice, or press it (L3). It lasts until you let go of the stick
    const fw=-ly>.75;if(fw&&!this.fw){const t=P.time-this.push;if(t>0&&t<.38)this.run=1;this.push=P.time}this.fw=fw;if(this.hit(10))this.run=1;if(-ly<.45)this.run=0;if(this.run)I.run=1;
    if(P.bino){const z=(H(fire)?1:0)-(H(aim)?1:0);if(z){const o=p.bz;p.bz=clamp(o*Math.exp(z*1.5*dt),2,20);if(p.bz!==o)P.zoomFx(z>0,.55)}if(this.hit(13)||this.hit(1))key('KeyB');return}
    if(this.hit(fire))this.fd=I.fire=1;if(this.hit(aim)){if(p.gun==='rc4')P.trigger();else{this.ad=p.zoom=I.aim=1}}
    if(this.hit(0))I.jump=1;if(this.hit(1))key('KeyC');if(this.hit(2)){if(!$('tUse').hidden||P.climb)I.use=1;else P.reload()}if(this.hit(3))P.swap(1);if(!V){if(this.hit(4))P.swap(-1);if(this.hit(5))P.swap(1)}
    if(!zs&&this.hit(13))key('KeyB');if(this.hit(14))key('KeyG');if(this.hit(15)){if(zs&&P.hasLaser?.())key('KeyY');else if(P.rcSet())P.trigger();else P.swap(-1)}},
  near(P){const p=P.p,c=Math.cos(p.pitch),d=[Math.sin(p.h)*c,Math.sin(p.pitch),Math.cos(p.h)*c];for(const g of P.guards){if(g.dead)continue;const x=g.x-p.x,y=g.y+1.1-p.y-p.eye,z=g.z-p.z,l=Math.hypot(x,y,z);if(l<2||l>160)continue;const t=x*d[0]+y*d[1]+z*d[2];if(t>0&&Math.sqrt(Math.max(0,l*l-t*t))<Math.max(.9,l*.035))return true}return false},
  // ---- menus: arrows or stick choose, the lower button presses, the right one goes back
  menu(ms){const A=window.perimeter,w=$('wrap'),box=!w.hidden?$('card'):document.getElementById('cover');if(!box){if(A&&!A.play&&this.hit(9))$('play').click();return}
    const L=[...box.querySelectorAll('button,input,textarea')].filter(e=>!e.disabled&&e.offsetParent!==null&&e.id!=='quit0');if(!L.length)return;const put=i=>{this.i=i;L[i].focus({focusVisible:true});L[i].scrollIntoView({block:'nearest'})};
    if(!L.includes(document.activeElement)){const h=L.findIndex(e=>e.classList.contains('hot'));put(this.box===box.firstElementChild&&L[this.i]?this.i:Math.max(0,h))}this.box=box.firstElementChild;this.i=L.indexOf(document.activeElement);
    const x=(this.b[15]||this.ax[0]>.6?1:0)-(this.b[14]||this.ax[0]<-.6?1:0),y=(this.b[13]||this.ax[1]>.6?1:0)-(this.b[12]||this.ax[1]<-.6?1:0);if(!x&&!y)this.rep=0;else if(ms>this.rep){this.rep=ms+(this.rep?140:380);const c=e=>{const r=e.getBoundingClientRect();return[(r.left+r.right)/2,(r.top+r.bottom)/2]},a=c(L[this.i]);let b=-1,bd=1e9;L.forEach((e,i)=>{if(i===this.i)return;const q=c(e),u=q[0]-a[0],v=q[1]-a[1],t=y?v*y:u*x,o=Math.abs(y?u:v);if(t<6||!y&&o>26)return;const s=t+o*(y?.35:3);if(s<bd){bd=s;b=i}});if(b>=0)put(b)}
    if(this.hit(0))L[this.i].click();else if(this.hit(1)||this.hit(9)){if(A?.play&&A.paused&&A.play.state==='run')A.pkey({code:'Escape',preventDefault(){}});else L.find(e=>/^(Back|Cancel)$/.test(e.textContent))?.click()}},
  tick(ms){requestAnimationFrame(PAD.tick);const A=window.perimeter;if(A?.play&&!A.paused&&!A.lost)return;if(PAD.read()&&PAD.on)PAD.menu(ms)},
  // ---- what the screen says
  use(A){return A.touchUI?'':this.on?` (${this.N.s})`:' (E)'},
  keys(r){const n=this.N,q=[[window.perimeter?.play?.may('alarm')?'Map, hold for alarm':'Map','Select']];if(!r)return[['Jump',n.x],['Crouch',n.o],['Use, reload',n.s],['Weapon',n.t],['Sprint','stick twice'],['Night vision','\u2191'],['Binoculars','\u2193'],['Pocket drone','\u2190'],['Set off, last weapon','\u2192'],...q];
    const g=r.D.nuke||r.D.sal||r.D.how,f=r.D.tank?[['Cannon',n.R],['Machine gun',n.L]]:r.D.jet?[['Cannon',n.R],['Missile',n.L]]:g?[['Fire',n.R],[r.D.nuke?'Tubes up, down':r.D.sal?'Box up, down':'Set up, pack up',n.L]]:r.D.gun?[['Fire',n.R]]:[];
    return r.lift?[['View',n.t]]:[...f,...(r.D.jet?[['Throttle up',n.x],['Throttle down',n.o],['Brakes','\u2193'],['Swap nose up and down','\u2190']]:r.fly?[['Climb',n.x],['Come down',n.o]]:[['Brake',n.x]]),['View',n.t],[r.D.jet?'Get out, eject':'Get out',n.s],...q]},
  drone(nano){const n=this.N;return['RIGHT STICK steer','LEFT STICK speed',...(nano?[n.x+' / '+n.o+' up, down']:[]),n.R+' explode',n.L+' zoom',n.t+' view','\u2191 night vision',n.s+(nano?' call back':' leave')]},
  say(s){const n=this.N;return this.on?String(s).replace('Press M and click on the map to pick a target',`Press Select, move the map and press ${n.x} to pick a target`).replace('Shift gives throttle, Ctrl takes it away. WASD or the arrows fly it',`${n.x} gives throttle, ${n.o} takes it away. The left stick flies it`).replace('Hold Shift to climb, Ctrl to come down. WASD or the arrows fly it',`Hold ${n.x} to climb, ${n.o} to come down. The left stick flies it`):s},
  // the settings, in the pause menu and on the title screen
  panel(){const o=el('div',{cls:'fld'}),d=()=>{o.replaceChildren(segs(['PS Vita','Xbox, PlayStation'],this.kind==='vita'?0:1,i=>{this.kind=i?'full':'vita';LS.set('padKind',this.kind);this.look();d()}),segs(['Turn slow','Normal','Fast'],this.sp,i=>{this.sp=i;LS.set('padSpeed',i);d()}),segs(['Stick up looks up','Stick up looks down'],this.inv?1:0,i=>{this.inv=!!i;LS.set('padInv',this.inv);d()}),el('p',{cls:'padk'},...[['Move','left stick'],['Look','right stick'],['Aim',this.N.L],['Fire',this.N.R],...this.keys()].map(q=>el('span',{},q[0]+' ',el('b',{textContent:q[1]})))))};d();return o},
  start(){addEventListener('gamepadconnected',()=>{if(!PAD.t){PAD.t=1;requestAnimationFrame(PAD.tick)}});const off=e=>{if(e.isTrusted&&PAD.on)PAD.turn(false)};addEventListener('keydown',off,true);addEventListener('pointerdown',off,true);addEventListener('mousemove',e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>9)off(e)},true);
    const k=document.querySelector('.mkey');if(k){const n=k.cloneNode(false);n.classList.add('mpad');for(const[a,b]of[['Stick','move the map'],['L, R','zoom'],['\u2715 / A','pick a target'],['\u25b3 / Y','back to you'],['\u2191','night vision'],['Select','close the map']])n.append(el('b',{textContent:a}),el('span',{textContent:b}));k.after(n)}}
};
PAD.start();
{const P=Play.prototype,o=P.say;P.say=function(s,...a){return o.call(this,PAD.say(s),...a)}}
