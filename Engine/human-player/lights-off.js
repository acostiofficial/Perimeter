"use strict";
// THE LIGHTS OF VEHICLES BURN ONLY WHILE SOMEBODY SITS IN THEM. The glass of every lamp on a vehicle is dark (Mesh.dark in core/math.js, switched on while a vehicle is built). A lamp that burns gets a bright glass over it here,
// and its glow comes from human-player/vehicle-lamps.js. You switch yours with L, on a phone with the button Lights. When you get out they go off
const ofVehicle=t=>!!t&&!t.nat&&(!!t.drive||t.cat===5||t.cat===8);
{const P=Play.prototype,{getOut,leaveTrain,items,vehLamps}=P;
  // night: crews switch their lights on by themselves, and so are yours until you press the button
  P.lampOn=function(r){const N=!!this.w.env.tk;if(!r||r.fall||r.b?._gone)return false;if(r===this.p.ride)return r.lamp??N;if(r instanceof Ride)return false;return N&&!r.out&&!r.idle};
  const leave=f=>function(...a){const r=this.p.ride,q=f.apply(this,a);if(r&&this.p.ride!==r)r.lamp=undefined;return q};
  if(getOut)P.getOut=leave(getOut);if(leaveTrain)P.leaveTrain=leave(leaveTrain);
  let G=null;const glass=()=>G||(G=[0xfff6dc,0xff3a24,0x3cff70].map(c=>{const m=new Mesh(0);m.box(-.5,-.5,-.5,.5,.5,.5,c,{lit:0,bv:0});return m.build(KGL)}));
  // which colour the lamp at c has: white in front, on aircraft red on the left side and green on the right one, a red one on top
  const kind=(c,H,air)=>!air?(c[2]>0?0:1):Math.abs(c[0])>1.25?(c[0]>0?1:2):c[2]>H.z+H.L*.35&&c[1]<2?0:c[1]>3.2?1:-1;
  P.items=function(...a){const q=items.apply(this,a),R=this.R,p=this.p,w=this.w;for(const r of[...this.rovers,...this.rides]){if(!this.lampOn(r)||!r.b?._m||(r.x-p.x)**2+(r.z-p.z)**2>90000)continue;const B=TYPES[r.b.t]?.bulbs||TYPES[r.T?.id]?.bulbs;if(!B?.length)continue;const H=r.H||(r.H=hullOf(r.T)),M=w.mat(r.b),D=this.dk?.get(r.b),air=!!(r.fly||r.D?.jet),X=glass();
      B.forEach((b,i)=>{if(b.no||D?.has(i))return;const k=kind(b.c,H,air);if(k<0||!air&&k)return;const far_=.010+Math.hypot(r.x-p.x,r.z-p.z)*.0008,z=[0,1,2].map(c=>b.hi[c]-b.lo[c]+far_);R.add(X[k],M4.mul(M,new Float32Array([z[0],0,0,0,0,z[1],0,0,0,0,z[2],0,...b.c,1])))})}return q};
  // the glow round the lamps of aircraft
  P.vehLamps=function(...a){const q=vehLamps.apply(this,a),p=this.p,w=this.w,K=lerp(.45,1,w.env.dark||0);for(const r of[...this.rovers,...this.rides]){if(!(r.fly||r.D?.jet)||!this.lampOn(r)||!r.b?._m||Math.hypot(r.x-p.x,r.z-p.z)>900)continue;const B=TYPES[r.b.t]?.bulbs||TYPES[r.T?.id]?.bulbs,H=r.H||(r.H=hullOf(r.T)),D=this.dk?.get(r.b),C=[[1,.93,.76],[1,.12,.06],[.15,1,.35]];if(r===p.ride&&this.nose)continue;
      (B||[]).forEach((b,i)=>{if(b.no||D?.has(i))return;const k=kind(b.c,H,true);if(k<0)return;const q_=b.c,o_=b.hi.map((h,c)=>(h-b.lo[c])/2+.07),m=mpt(r.b._m,k===0?[q_[0],q_[1],b.hi[2]+.07]:Math.abs(q_[0])>1.25?[q_[0]+Math.sign(q_[0])*o_[0],q_[1],q_[2]]:[q_[0],q_[1]+o_[1],q_[2]]),[x,y,z]=C[k];this.gl.push({x:m[0],y:m[1],z:m[2],size:k?.32:.5,r:x,g:y,b:z,a:.75*K,add:1,t:1,life:1},{x:m[0],y:m[1],z:m[2],size:k?.9:1.7,r:x,g:y,b:z,a:.13*K,add:1,t:1,life:1})})}return q}}
