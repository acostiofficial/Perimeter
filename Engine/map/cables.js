"use strict";
// CABLES: a steel cable between the platforms of two towers. You can slide down it from the higher to the lower one.
// A tower that has one carries a short name, o.tid; o.ties lists the names of the towers its cables go to.
// The cable is held by a small pole on the edge of the platform, GRIP metres above the floor.

// CABLE_R: half the thickness in metres. CABLE_SEE: from how many metres it can be seen
const GRIP=2.12,CABLE_MAX=600,CABLE_R=.007,CABLE_SEE=55;
hidden('cable_seg',{name:'Cable',cat:2,fn(k){k.m.tube([[0,0,0],[0,0,1]],1,6,0x5d6569,{mt:GEL,cap:0});k.col(-.01,0,-.01,.01,.01,.01,0)}});
// the pole with its arm and wheel; z looks along the cable
hidden('cable_end',{name:'Cable post',cat:2,fn(k){const g=GRIP;k.m.tube([[0,0,-.1],[0,g+.1,-.1]],.05,8,0x5b6468,{mt:4});k.m.box(-.13,0,-.23,.13,.03,.03,0x5b6468,{mt:4,bv:0});k.m.tube([[0,g*.55,-.1],[0,.03,-.75]],.026,6,0x5b6468,{mt:4});k.m.box(-.035,g-.06,-.12,.035,g+.03,.1,0xc4432a,{mt:0,bv:.006});k.m.tube([[-.035,g,.06],[.035,g,.06]],.075,14,0x23282b,{mt:4,cap:.1});k.col(-.05,0,-.15,.05,g,-.05,0)}});
Object.assign(World.prototype,{
  // the floor you stand on up there, in the tower's own space
  deck(t){const T=need(t);if(T.deck)return T.deck;const y=T.post[1]||T.post,D=[9,9,-9,-9];for(const b of T.c)if(b[6]&1&&Math.abs(b[4]-y)<.09&&(b[3]-b[0])*(b[5]-b[2])>.6){D[0]=Math.min(D[0],b[0]);D[1]=Math.min(D[1],b[2]);D[2]=Math.max(D[2],b[3]);D[3]=Math.max(D[3],b[5])}return T.deck=D[2]<D[0]?{x0:-1.5,z0:-1.5,x1:1.5,z1:1.5,y}:{x0:D[0],z0:D[1],x1:D[2],z1:D[3],y}},
  // where the cable leaves a tower on its way to (x,z), and a place on the platform beside it
  hook(o,x,z){const D=this.deck(o.t),s=o.s||1,cx=(D.x0+D.x1)/2,cz=(D.z0+D.z1)/2,c=Math.cos(o.r),q=Math.sin(o.r),W=(u,v)=>[o.x+(u*c+v*q)*s,o.z+(-u*q+v*c)*s],m=W(cx,cz),h=Math.atan2(x-m[0],z-m[1]),dx=Math.sin(h),dz=Math.cos(h),u=dx*c-dz*q,v=dx*q+dz*c,k=Math.min(Math.abs(u)<1e-6?99:(D.x1-D.x0)/2/Math.abs(u),Math.abs(v)<1e-6?99:(D.z1-D.z0)/2/Math.abs(v)),y=(o._y??this.oy(o))+D.y*s,e=W(cx+u*(k-.12),cz+v*(k-.12)),i=W(cx+u*Math.max(.3,k-.85),cz+v*Math.max(.3,k-.85));
    return{p:[e[0],y+GRIP,e[1]],in:[i[0],y,i[1]],y,h}},
  cable(o,p){const D=q=>{const d=this.deck(q.t),s=q.s||1,u=(d.x0+d.x1)/2,v=(d.z0+d.z1)/2,c=Math.cos(q.r),n=Math.sin(q.r);return[q.x+(u*c+v*n)*s,q.z+(-u*n+v*c)*s]},a=D(o),b=D(p),P=this.hook(o,...b),Q=this.hook(p,...a),up=P.p[1]>=Q.p[1],A=up?P:Q,B=up?Q:P,L=Math.hypot(A.p[0]-B.p[0],A.p[2]-B.p[2]),drop=A.p[1]-B.p[1],sag=Math.min(L*.012,drop*.2,2.6);
    return{a:up?o:p,b:up?p:o,A,B,L,drop,sag,h:Math.atan2(B.p[0]-A.p[0],B.p[2]-A.p[2]),ok:drop>=1.5&&drop/L>=.015,at(t){return[lerp(A.p[0],B.p[0],t),lerp(A.p[1],B.p[1],t)-4*sag*t*(1-t),lerp(A.p[2],B.p[2],t)]}}},
  // something solid in the way of a person who hangs on it
  cableHits(c){const f=c.at(Math.min(.2,1.2/c.L)),g=c.at(1-Math.min(.2,2.2/c.L)),n=6;let e=f;for(let i=1;i<=n;i++){const q=i===n?g:c.at(lerp(Math.min(.2,1.2/c.L),1-Math.min(.2,2.2/c.L),i/n)),d=v3.sub(q,e),l=Math.hypot(...d),r=this.ray(e[0],e[1]-1.7,e[2],d[0]/l,d[1]/l,d[2]/l,l,1,{skip:c.a});if(r.t<l-.02&&r.obj!==c.b)return true;e=q}return false},
  strings(){const T=new Map(),L=this.cables=[],S=new Set();for(const o of this.M.obj)if(o.tid&&TYPES[o.t].post)T.set(o.tid,o);for(const o of T.values())for(const id of o.ties||[]){const p=T.get(id),k=[o.tid,id].sort().join();if(!p||p===o||S.has(k))continue;S.add(k);L.push(this.cable(o,p))}return L},
  // only the part near you is drawn. In the editor all of it shows while one of its towers is selected
  drawCables(o){if(!this.cables?.length)return;const R=this.R,e=o.eye,zf=o.zf||1,S=need('cable_seg'),E=need('cable_end');for(const c of this.cables){if(c.a._gone||c.b._gone)continue;const all=!o.play&&this.tieSel&&(c.a===this.tieSel||c.b===this.tieSel),n=clamp(Math.ceil(c.L/4),6,150);let p=c.at(0);for(let i=1;i<=n;i++){const q=c.at(i/n),d=v3.sub(q,p),l=Math.hypot(...d),m=v3.mix(p,q,.5);if(R.sees(...m,l/2+.3)){const z=v3.mul(d,1/l),u=v3.sub(e,p),g=clamp(v3.dot(u,z),0,l),far=Math.hypot(...v3.sub(u,v3.mul(z,g)))/zf,w=all?Math.max(CABLE_R,far*.0005):CABLE_R*(1+far*.012);if(!all&&far>CABLE_SEE){p=q;continue}
        // finer than a dot of the screen: a soft line that gets fainter, so nothing flickers
        if(o.play&&far>5){const M=(this.env.skyC[1]+this.env.sunC[1]*.12)*.11,P=(k)=>{const v=v3.sub(e,k),D=Math.hypot(...v)/zf,s=v3.norm(v3.cross(z,v)),h=Math.max(CABLE_R,D*.00075),a=clamp(CABLE_R/h*1.25,0,1)*(1-sstep(CABLE_SEE*.35,CABLE_SEE,D));return[v3.add(k,s,h),v3.add(k,s,-h),[M,M*1.05,M*1.08,a]]},[A,B,ka]=P(p),[C,G,kb]=P(q),k=ka.map((v,i)=>(v+kb[i])/2);if(k[3]>.02){R.otri(A,B,G,k);R.otri(A,G,C,k)}p=q;continue}
        const x=v3.norm(v3.cross([0,1,0],z)),y=v3.cross(z,x);for(const s of S.lo)R.add(s,new Float32Array([x[0]*w,x[1]*w,x[2]*w,0,y[0]*w,y[1]*w,y[2]*w,0,d[0],d[1],d[2],0,...p,1]))}p=q}
      for(const[H,k]of[[c.A,c.h],[c.B,c.h+Math.PI]])if(R.sees(...H.p,2.5)&&(all||Math.hypot(H.p[0]-e[0],H.p[1]-e[1],H.p[2]-e[2])<160*zf))for(const s of E.parts)R.add(s,M4.pose(H.p[0],H.y,H.p[2],k,0,0))}}
});
{const h=World.prototype.hang,d=World.prototype.drawDoors,n=World.prototype.nudge;World.prototype.hang=function(){h.call(this);this.strings()};World.prototype.drawDoors=function(o){d.call(this,o);this.drawCables(o)};World.prototype.nudge=function(o){n.call(this,o);if(o.tid)this.strings()}}
