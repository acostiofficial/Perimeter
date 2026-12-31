"use strict";
// LADDERS: E at the foot takes you up, E at the top takes you down. Or walk into one and hold forward.
// TYPES[..].ladder = [x, z, bottom, side it is climbed from, height of the top]

Object.assign(Play.prototype,{
  // how high a ladder takes you. A loose ladder ends where there is a roof to step onto on its other side
  ladTop(o,L,side){if(o.t!=='ladder')return L[4];const q=this.stepOff({o,L,side});return q?Math.min(L[4],(q.y-o._y)/(o.s||1)+.05):L[4]},
  // a loose ladder against a wall cannot be used from behind that wall
  ladFree(o,L,side,y){if(o.t!=='ladder')return true;const s=o.s||1,z=L[1]+side*.4;return!this.w.collide({x:o.x+z*o._s*s,z:o.z+z*o._c*s,y},.2,1.5)},
  // the ladder in front of you: dir 1 at its foot, -1 at its top
  ladderNear(){const p=this.p,w=this.w;if(p.ride||p.dead||this.climb)return null;let b=null,bd=9;for(const o of w.near(p.x,p.z)){const L=TYPES[o.t].ladder;if(!L||o._gone)continue;const s=o.s||1,free=o.t==='ladder',[lx,lz]=w.loc(o,p.x,p.z),y=(p.y-o._y)/s,sd=free?lz>=L[1]?1:-1:L[3],d=(lz-L[1])*sd,q=Math.hypot(lx-L[0],lz-L[1]);
      const at=Math.atan2(o.x+(L[0]*o._c+L[1]*o._s)*s-p.x,o.z+(-L[0]*o._s+L[1]*o._c)*s-p.z),face=Math.abs(wrapA(at-p.h));
      const tp=this.ladTop(o,L,sd),tb=free?this.ladTop(o,L,-sd):tp,up=free&&Math.abs(y-tb)<.6;if(!up&&y>-1&&y<tp-1.2&&Math.abs(lx-L[0])<.95&&d>-.4&&d<1.6&&face<1.25&&q<bd&&this.ladFree(o,L,sd,p.y)){bd=q;b={o,L,side:sd,dir:1}}
      else if(Math.abs(y-tb)<(free?.6:1.6)&&q<(free?2.4:2)&&(face<1.3||q<.7)&&p.y-w.h(p.x,p.z)>1.5&&q<bd){bd=q;b={o,L,side:free?-sd:sd,dir:-1}}}return b},
  // what E does here, besides objectives, computers and vehicles
  nearThing(){const c=this.ladderNear();if(c)return{text:c.dir>0?'Climb the ladder':'Climb down',go:()=>this.startClimb(c,true)};const g=this.doorNear();return g?{text:this.doorText(g),go:()=>this.pick||this.doorUse(g)}:null},
  startClimb(c,auto){this.climb={...c,auto,rung:0,top:this.ladTop(c.o,c.L,c.side)};const p=this.p;p.vy=0;p.zoom=0;p.crouch=false;this.pick=null;if(this.bino)this.bino=false;this.fx('cloth')},
  // walking into a ladder, or out over the edge where one stands
  walkLadder(vx,vz){const p=this.p,w=this.w;if(vx*vx+vz*vz<.02)return;for(const o of w.near(p.x,p.z)){const L=TYPES[o.t].ladder;if(!L||o._gone)continue;const s=o.s||1,[lx,lz]=w.loc(o,p.x,p.z),y=(p.y-o._y)/s;if(Math.abs(lx-L[0])>.62||y<-1||y>L[4]+.6)continue;const sd=o.t==='ladder'?lz>=L[1]?1:-1:L[3],d=(lz-L[1])*sd,up=-(vx*o._s+vz*o._c)*sd;
      const tp=this.ladTop(o,L,sd);if(up>.3&&o.t==='ladder'&&Math.abs(y-this.ladTop(o,L,-sd))<.6){if(d>-.1&&d<.6){this.startClimb({o,L,side:-sd,dir:-1},false);return}continue}if(up>.3&&y<tp-.45&&d>-.1&&d<.72&&this.ladFree(o,L,sd,p.y)){this.startClimb({o,L,side:sd,dir:1},false);return}if(up<-.2&&y>tp-1&&d>-.2&&d<.7&&w.floor(p.x,p.z,p.y+.3)<p.y-1){this.startClimb({o,L,side:sd,dir:-1},false);return}}},
  // a place to stand beside the top: first straight ahead, then to the sides
  stepOff(C){const w=this.w,o=C.o,L=C.L,s=o.s||1,top=o._y+L[4]*s,g=w.h(o.x,o.z),W=(x,z)=>[o.x+(x*o._c+z*o._s)*s,o.z+(-x*o._s+z*o._c)*s],T=[];for(let d=.45;d<2.5;d+=.15)T.push([L[0],L[1]-C.side*d]);for(const a of[-1,1])for(let d=.5;d<1.6;d+=.2){T.push([L[0]+a*d,L[1]-C.side*.5]);T.push([L[0]+a*d,L[1]])}
    for(const q of T){const[x,z]=W(...q),y=w.floor(x,z,top+.75,0);if(o.t!=='ladder'&&y<top-1.6||y<g+1)continue;let ok=true;for(const[a,b]of[[.24,0],[-.24,0],[0,.24],[0,-.24]])if(Math.abs(w.floor(x+a,z+b,y+.4,0)-y)>.25)ok=false;const k={x,z,y};if(ok&&!w.collide(k,.27,1.7))return{x,y,z}}return null},
  climbStep(dt){const p=this.p,w=this.w,I=this.in,C=this.climb,o=C.o,L=C.L,s=o.s||1,top=o._y+C.top*s,at=(x,z)=>[o.x+(x*o._c+z*o._s)*s,o.z+(-x*o._s+z*o._c)*s];p.eye=lerp(p.eye,1.6,Math.min(1,dt*8));p.vy=0;p.wx=p.wz=0;p.run=0;p.zoom=0;p.draw=0;p.spd=0;I.fire=0;
    // the last step, over the edge
    if(C.off){C.k=Math.min(1,C.k+dt*2.6);const k=C.k,f=C.from,q=C.off;p.x=lerp(f[0],q.x,k);p.z=lerp(f[2],q.z,k);p.y=lerp(f[1],q.y,k)+Math.sin(k*Math.PI)*.18;if(k===1){this.climb=null;p.y=q.y}I.jump=0;return}
    if(o._gone||I.jump){const[x,z]=at(L[0],L[1]+C.side*.8);p.x=x;p.z=z;this.climb=null;I.jump=0;return}
    const n=[o._s*C.side,o._c*C.side],face=-(Math.sin(p.h)*n[0]+Math.cos(p.h)*n[1])>-.15?1:-1;let go=0;if(Math.abs(I.my)>.2){go=C.dir=Math.sign(I.my)*face;C.auto=false}else if(C.auto)go=C.dir;
    const[X,Z]=at(L[0],L[1]+C.side*.37),e=Math.min(1,dt*9);p.x=lerp(p.x,X,e);p.z=lerp(p.z,Z,e);if(go){const v=go*(I.run?3.9:2.8)*dt;p.y+=v;p.spd=.9;if((C.rung+=Math.abs(v))>.36){C.rung=0;this.fx('step_hard',{v:.75,rate:rnd(1.05,1.2)});this.snd.noise(.04,1600,500,.06)}}
    if(p.y>=top){p.y=top;if(go>0){const q=this.stepOff(C);if(q){C.off=q;C.k=0;C.from=[p.x,p.y,p.z];this.fx('cloth')}else{C.auto=false;if(!C.said){C.said=1;this.say('There is nothing to step onto up here',1.8)}}}}
    const f=w.floor(p.x,p.z,p.y+.45);if(go<0&&p.y<top-.9&&p.y<=f+.03){p.y=f;const[x,z]=at(L[0],L[1]+C.side*.62);p.x=x;p.z=z;this.climb=null}}
});
