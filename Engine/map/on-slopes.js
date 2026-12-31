"use strict";
// ON SLOPES: perimeter items and vehicles follow the ground they stand on. The look, bullets, C4 and walking all use
// the same shape.
//   lay    lies on the slope as a whole: barriers, blocks, sandbags, wire, tank traps
//   run    rises along its length while the posts stay upright; pieces next to each other join: fences, walls, signs
//   stand  its foot follows the slope both ways, the rest stays upright: gates, nets, searchlights
// Vehicles stand on their wheels, tracks or landing gear: seat() says how high, how far the nose is up and how they lean.
// The same numbers are used in the editor, for patrols that wait, after landing and for wrecks.
// Floodlights stand on one post, so they simply stay upright. What is placed on a floor or a roof stays level.

const SLOPES={fence:'run',wall:'run',sign:'run',gate:'stand',boomgate:'run',net:'stand',searchlight:'stand',sandbags:'lay',barrier:'lay',blocks:'lay',wire:'lay',trap:'lay'},STEEP=1.3;
Object.assign(World.prototype,{
  // works out o._up (how far the middle moves), o._m (the matrix), o._iv (its inverse) and o._tl (rise sideways and forwards)
  lies(t){return!!SLOPES[t]||!!TYPES[t].drive},
  lie(o){const k=SLOPES[o.t],V=TYPES[o.t].drive;if(!k&&!V)return;o._m=o._tl=o._iv=o._pr=undefined;if((o.y||0)>.05)return;if(V){this.park(o);return}const T=need(o.t),s=o.s||1,c=Math.cos(o.r),q=Math.sin(o.r),b=T.bb,H=(u,v)=>this.h(clamp(o.x+(u*c+v*q)*s,-LIM,LIM),clamp(o.z+(-u*q+v*c)*s,-LIM,LIM))/s,l=T.line?T.line/2:0,x0=l?-l:b[0],x1=l||b[3],z0=b[2],z1=b[5],h0=this.h(o.x,o.z)/s;
    let gx,gz=0,y;if(k==='run'||z1-z0<.3){const a=H(x0,0),e=H(x1,0);gx=clamp((e-a)/(x1-x0),-STEEP,STEEP);y=(a+e)/2-gx*(x0+x1)/2}else{const xm=(x0+x1)/2,zm=(z0+z1)/2,a=H(x0,zm),e=H(x1,zm),f=H(xm,z0),g=H(xm,z1);gx=clamp((e-a)/(x1-x0),-STEEP,STEEP);gz=clamp((g-f)/(z1-z0),-STEEP,STEEP);y=l?(a+e)/2-gx*xm:(a+e+f+g)/4-gx*xm-gz*zm}
    const up=(y-h0)*s;if(Math.abs(gx)+Math.abs(gz)<.006&&Math.abs(up)<.012)return;o._up=up;o._y=this.h(o.x,o.z)+(o.y||0)+up;o._tl=[gx,gz];
    // the three axes. Lying things turn, but keep their length over the ground so that a row has no gaps
    const X=[c,gx,-q];let Y=[0,1,0],Z=[q,gz,c];if(k==='lay'){Y=v3.norm(v3.cross(Z,X));if(Y[1]<0)Y=v3.mul(Y,-1);Z=v3.norm(v3.cross(X,Y))}
    o._m=new Float32Array([X[0]*s,X[1]*s,X[2]*s,0,Y[0]*s,Y[1]*s,Y[2]*s,0,Z[0]*s,Z[1]*s,Z[2]*s,0,o.x,o._y,o.z,1]);o._iv=this.inv3(o._m)},
  // a vehicle at rest: height of its foot, nose up (pt), lean (rl). Measured where it touches the ground
  seat(T,x,z,r,s=1){const D=T.drive,H=hullOf(T),S=Math.sin(r),C=Math.cos(r),at=(a,b)=>this.h(clamp(x+(S*a+C*b)*s,-LIM,LIM),clamp(z+(C*a-S*b)*s,-LIM,LIM)),A=D.jet?3.6:D.fly?H.z+H.L*.62:H.L*.75,B=D.jet?-1.5:D.fly?H.z-H.L*.62:-H.L*.75,W=D.jet?1.8:H.W*(D.fly?.85:.8),f=at(A,0),b=at(B,0),l=at(0,W),q=at(0,-W);
    return{y:Math.max(b+(f-b)*-B/(A-B),(l+q)/2-.05),pt:clamp(Math.atan2(f-b,(A-B)*s),-.8,.8),rl:clamp(Math.atan2(l-q,2*W*s),-.8,.8)}},
  park(o){const p=this.seat(need(o.t),o.x,o.z,o.r,o.s||1),h=this.h(o.x,o.z);if(Math.abs(p.pt)+Math.abs(p.rl)<.004&&Math.abs(p.y-h)<.012)return;o._up=p.y-h;o._y=p.y+(o.y||0);o._pr=[p.pt,p.rl];this.leaned(o,M4.pose(o.x,o._y,o.z,o.r,p.pt,p.rl,o.s||1))},
  // gives a thing its matrix, and what follows from it
  leaned(o,M){o._m=M;if(Math.abs(M[1])+Math.abs(M[9])<.004){o._iv=o._tl=undefined;return}o._iv=this.inv3(M);o._tl=[clamp(M[1]/Math.max(.05,Math.hypot(M[0],M[2])),-STEEP,STEEP),clamp(M[9]/Math.max(.05,Math.hypot(M[8],M[10])),-STEEP,STEEP)]},
  // from the world into the object's own space: nine numbers, row by row
  inv3(M){const[a,d,g,,b,e,h,,c,f,i]=M,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=1/(a*A+b*B+c*C);return[A*D,(c*h-b*i)*D,(b*f-c*e)*D,B*D,(a*i-c*g)*D,(c*d-a*f)*D,C*D,(b*g-a*h)*D,(a*e-b*d)*D]},
  // a surface direction of the object, seen from the world
  outN(I,n){return v3.norm([0,1,2].map(i=>I[i]*n[0]+I[3+i]*n[1]+I[6+i]*n[2]))},
  // how much higher the object sits at a spot than at its middle, in its own units
  rise(o,x,z){const t=o._tl;if(!t)return 0;const b=TYPES[o.t].bb,[u,v]=this.loc(o,x,z);return clamp(u,b[0],b[3])*t[0]+clamp(v,b[2],b[5])*t[1]},
  // the matrix for something that is only being shown, not placed yet
  tryAt(t,x,z,r,s=1){const o={t,x,z,r,y:0,s};this.lie(o);return o._m||M4.pose(x,this.h(x,z),z,r,0,0,s)}
});
