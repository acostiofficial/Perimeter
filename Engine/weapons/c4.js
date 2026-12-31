"use strict";
// C4: sticks to walls, ground and vehicles, goes off after 20 seconds

Object.assign(Play.prototype,{
  c4n(){return this.p.ammo.c4+this.p.res.c4},
  useC4(){const p=this.p;if(p.ammo.c4>0)p.ammo.c4--;else p.res.c4=Math.max(0,p.res.c4-1)},
  // which way a surface faces, from the box or ground that was hit
  facing(o,k){const w=this.w;if(!o){const e=.4,x=w.h(k[0]+e,k[2])-w.h(k[0]-e,k[2]),z=w.h(k[0],k[2]+e)-w.h(k[0],k[2]-e);return v3.norm([-x,2*e,-z])}const I=o._iv,D=[k[0]-o.x,k[1]-o._y,k[2]-o.z],[lx,ly,lz]=I?[0,3,6].map(i=>D[0]*I[i]+D[1]*I[i+1]+D[2]*I[i+2]):(([a,c])=>[a,D[1]/(o.s||1),c])(w.loc(o,k[0],k[2]));let b=9,n=[0,1,0];for(const c of TYPES[o.t].c){if(lx<c[0]-.05||lx>c[3]+.05||ly<c[1]-.05||ly>c[4]+.05||lz<c[2]-.05||lz>c[5]+.05)continue;for(const[d,v]of[[lx-c[0],[-1,0,0]],[c[3]-lx,[1,0,0]],[ly-c[1],[0,-1,0]],[c[4]-ly,[0,1,0]],[lz-c[2],[0,0,-1]],[c[5]-lz,[0,0,1]]])if(Math.abs(d)<b){b=Math.abs(d);n=v}}if(I)return w.outN(I,n);const c=Math.cos(o.r),s=Math.sin(o.r);return[n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c]},
  stick(){const p=this.p,w=this.w,e=[p.x,p.y+p.eye,p.z],[h,q]=[p.h,p.pitch],d=[Math.sin(h)*Math.cos(q),Math.sin(q),Math.cos(h)*Math.cos(q)],r=w.ray(...e,...d,2.7,4,{step:.3});let k,o=null;if(r.t<2.69){k=v3.add(e,d,r.t);o=r.obj}else{k=[p.x+d[0]*.9,0,p.z+d[2]*.9];k[1]=w.floor(k[0],k[2],p.y+.6)}p.cd=.6;p.shot=0;this.useC4();this.arm(k,this.facing(o,k),o)},
  arm(k,n,o){const b={p:v3.add(k,n,.03),n,t:20,beep:0,o:null};if(o){const M=this.w.mat(o),q=v3.sub(b.p,[M[12],M[13],M[14]]),I=this.w.inv3(M),L=v=>[0,3,6].map(i=>v[0]*I[i]+v[1]*I[i+1]+v[2]*I[i+2]);b.o=o;b.lp=L(q);b.ln=L(n)}this.seat(b);this.bombs.push(b);this.say('C4 set. 20 seconds, get clear',2.4);this.fx('take',{v:.8});this.snd.tone(1200,1200,.06,.16)},
  seat(b){if(b.o&&!b.o._gone){const M=this.w.mat(b.o);b.p=mpt(M,b.lp);const T=[0,1,2].map(i=>M[i]*b.ln[0]+M[4+i]*b.ln[1]+M[8+i]*b.ln[2]);b.n=v3.norm(T)}const y=b.n,x=v3.norm(v3.cross(y,Math.abs(y[1])>.8?[0,0,1]:[0,1,0])),z=v3.cross(x,y);b.M=new Float32Array([...v3.mul(x,1.5),0,...v3.mul(y,1.5),0,...v3.mul(z,1.5),0,...b.p,1])},
  fuses(dt){if(!this.bombs.length)return;for(const b of this.bombs){b.t-=dt;if(b.o){const r=b.o._rv;if(b.o._gone){const q=this.w.ex.find(e=>e._rv&&e._rv.src&&e._rv.src===b.o||e._rv&&b.src&&e._rv===b.src);b.o=q||null}if(b.o)this.seat(b)}if((b.beep-=dt)<=0){b.beep=b.t<3?.14:b.t<8?.45:1;this.fx('beep',{at:b.p,v:b.t<3?1.3:1});if(!this.sx||!this.sx.has('beep'))this.snd.tone(1200,1200,.05,.12)}b.on=b.beep>(b.t<3?.07:.5*Math.min(1,b.t<8?.45:1))||b.t<.3}
    const L=this.bombs.filter(b=>b.t<=0);if(!L.length)return;this.bombs=this.bombs.filter(b=>b.t>0);for(const b of L){this.blast(b.p,b.o,v3.mul(b.n,-1),true)}
    if(!this.bombs.length){for(const j of this.objs)if(j.armed&&!j.done)j.armed=0;if(!this.c4n()&&this.objs.some(j=>!j.done&&j.o.kind==='destroy')){this.p.res.c4=1;this.say('One C4 left in your pack',2.4)}}}
});
