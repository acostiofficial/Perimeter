"use strict";
// V-22 OSPREY: a plane that takes off like a helicopter. The engines at the ends of the wing stand upright near the
// ground and turn forwards when it flies fast (D.tilt, Rover.sync in computer/vehicle-crews.js). Drawn in real metres
// and then made smaller by OSS. It can also take you out (human-player/extraction.js)

const OSS=.8,OSC=0x43505b,OSD=0x323d47,OSK=0x16191b;
const OSN=[7.05,3.3,1.3],OSH=6.2;                       // hinge of an engine: aside, height, forward; height of its rotor
def('v22','V-22 Osprey',5,k=>{const L=Mesh.lod,m=k.m,G=GEL,C=OSC,D=OSD,N=L?12:28,pw=.62;
  // ---- body: rounded box sections [z, middle height, half width, half height, lower edge], open below the tail
  const Z=[[5.35,1.76,1.17,1.2],[4.3,1.78,1.23,1.26],[2.5,1.78,1.24,1.27],[-.4,1.78,1.24,1.27],[-2.6,1.8,1.24,1.27],[-2.62,1.8,1.24,1.27,.62],[-3.9,1.88,1.22,1.22,1.12],[-5.1,2.02,1.12,1.08,1.62],[-6.1,2.2,.96,.86,2.04]];
  const ring=(q,ins=0)=>{const[z,yc,w,h,lo]=q,W=w-ins,H=h-ins,P=[];let a0=-Math.PI/2;if(lo!==undefined){const v=clamp((lo-yc)/H,-1,1);a0=Math.sign(v)*Math.asin(Math.pow(Math.abs(v),1/pw))}
    for(let i=0;i<=N;i++){const a=a0+(Math.PI-2*a0)*i/N,c=Math.cos(a),s=Math.sin(a),x=Math.sign(c)*Math.pow(Math.abs(c),pw),y=Math.sign(s)*Math.pow(Math.abs(s),pw);P.push([[x*W,yc+y*H,z],v3.norm([Math.sign(c)*Math.pow(Math.abs(c),2-pw)/W,Math.sign(s)*Math.pow(Math.abs(s),2-pw)/H,0])])}return P};
  const skin=(A,B,col,ins)=>{const a=ring(A,ins),b=ring(B,ins);m.mt=ins?MT.POLY:G;for(let i=0;i<N;i++){const q=[a[i],a[i+1],b[i+1],b[i]];m.face(q.map(p=>p[0]),q.map(p=>ins?v3.mul(p[1],-1):p[1]),col)}};
  for(let i=0;i<Z.length-1;i++)if(i!==4)skin(Z[i],Z[i+1],C,0);
  {const e=ring(Z[Z.length-1]);m.mt=G;for(let i=0;i<N/2;i++)m.quad(e[i][0],e[i+1][0],e[N-i-1][0],e[N-i][0],D,[0,2.2,0]);const f=ring(Z[0]);m.mt=MT.POLY;for(let i=0;i<N/2;i++)m.quad(f[i][0],f[i+1][0],f[N-i-1][0],f[N-i][0],OSK,[0,2,0])}
  // hold: walls, floor, seats, lamps
  const IN=0x50585a;skin([.2,1.78,1.24,1.27],[-2.6,1.8,1.24,1.27],IN,.07);for(let i=5;i<Z.length-1;i++)skin(Z[i],Z[i+1],IN,.07);m.box(-1.1,.7,-2.62,1.1,.76,.18,0x35393a,{mt:4,bv:0});m.mt=MT.POLY;m.quad([-1.18,.7,.18],[1.18,.7,.18],[1.18,3,.18],[-1.18,3,.18],0x25292a,[0,2,9]);
  if(!L){for(const s of[-1,1]){m.box(s*.96-.17,1.12,-2.5,s*.96+.17,1.17,.1,0x7c2a20,{mt:10,bv:0});m.box(s*1.12-.02,1.2,-2.5,s*1.12+.02,1.75,.1,0x7c2a20,{mt:10,bv:0})}for(const z of[-.6,-2,-3.4,-4.6])m.box(-.1,2.86-Math.max(0,-z-3)*.04,z-.1,.1,2.9-Math.max(0,-z-3)*.04,z+.1,0xffdca0,{lit:0,bv:0})}
  // ---- ramp under the tail
  {const R=k.sub('ramp',[0,.62,-2.62]),q=(x,z,d)=>[x,.6+(-2.62-z)*.412+d,z],b=(w,z0,z1,d0,d1,c,mt)=>{const P=[q(-w,z0,d0),q(w,z0,d0),q(w,z1,d0),q(-w,z1,d0)],U=[q(-w,z0,d1),q(w,z0,d1),q(w,z1,d1),q(-w,z1,d1)],o=[0,(P[0][1]+U[2][1])/2,(z0+z1)/2];R.mt=mt;R.quad(...P,c,o);R.quad(...U,c,o);for(let i=0;i<4;i++){const j=(i+1)%4;R.quad(P[i],P[j],U[j],U[i],c,o)}};b(1.12,-2.62,-6.08,-.05,0,C,G);b(1.0,-2.7,-6.0,0,.03,0x35393a,4)}
  // ---- nose: tub, glass above it, sensor ball, bumps
  m.tube([[0,1.24,5.35],[0,1.24,6.3],[0,1.28,7.2],[0,1.34,7.95],[0,1.38,8.3]],[[1.17,.74],[1.1,.74],[.84,.62],[.46,.4],[.16,.15]],N,C,{mt:G,sq:.3,cap:.5});
  const A=[[0,1.98,7.42],[.55,1.98,7.24],[1.0,1.96,6.4],[1.17,1.94,5.35]],B=[[0,2.8,6.62],[.46,2.79,6.5],[.82,2.76,6.08],[.98,2.74,5.35]],T=[0,3.0,5.35],V=(s,q)=>[s*q[0],q[1],q[2]],O=[0,2.2,5.7];
  m.mt=MT.POLY;m.quad([-1.15,1.94,5.35],[1.15,1.94,5.35],[.56,1.94,7.18],[-.56,1.94,7.18],OSK,[0,0,6]);
  for(const s of[-1,1]){for(let i=0;i<3;i++){k.glass([V(s,A[i]),V(s,A[i+1]),V(s,B[i+1]),V(s,B[i])],O);rod(k,[V(s,A[i+1]),V(s,B[i+1])],.04,D,G)}rod(k,A.map(q=>V(s,q)),.036,D,G);rod(k,B.map(q=>V(s,q)),.036,D,G);
    m.mt=G;const n=[[0,.75,.65],[s*.35,.7,.6],[s*.75,.62,.2],[s*.8,.6,0]].map(v3.norm);for(let i=0;i<3;i++)m.face([V(s,B[i]),V(s,B[i+1]),T],[n[i],n[i+1],[0,1,0]],C);
    // windows of the hold in their frames, crew door in front on the right
    for(const z of s<0?[4.45,-.35]:[3.4,-.35]){const x=s*1.243,y=2.12,h=.2,w=.19;if(!L)m.box(Math.min(x-s*.03,x+s*.008),y-h-.13,z-w-.13,Math.max(x-s*.03,x+s*.008),y+h+.13,z+w+.13,D,{mt:G,bv:.004});k.glass([[x+s*.012,y-h,z-w],[x+s*.012,y-h,z+w],[x+s*.012,y+h,z+w],[x+s*.012,y+h,z-w]],[0,y,z],1)}
    if(!L){const x=s*1.246;for(const[a,b]of s<0?[[3.85,5.05]]:[[2.9,3.9]]){for(const z of[a,b])m.box(x-.012,.95,z-.012,x+.012,2.78,z+.012,D,{mt:G,bv:0});for(const y of[.95,2.78])m.box(x-.012,y-.012,a,x+.012,y+.012,b,D,{mt:G,bv:0})}for(let i=0;i<5;i++)m.box(x-.01,1.62,1.7+i*.07,x+.012,1.86,1.735+i*.07,OSK,{mt:4,bv:0})}
    // big side bodies for fuel and wheels
    m.tube([[s*1.2,1.2,2.6],[s*1.36,1.12,1.6],[s*1.46,1.08,.3],[s*1.48,1.1,-2.9],[s*1.38,1.2,-4.0],[s*1.2,1.32,-4.7]],[[.1,.16],[.32,.42],[.5,.56],[.52,.56],[.36,.4],[.1,.14]],L?8:20,C,{mt:G,sq:.3,cap:.4});if(!L){for(const z of[.2,-.95,-2.4])m.tube([[s*1.475,1.09,z],[s*1.475,1.09,z-.02]],[[.525,.566],[.525,.566]],20,D,{mt:G,sq:.3,cap:0});m.blob([s*1.92,1.0,-3.0],[.1,.1,.12],1,0,OSK,{mt:7})}
    // lamps
    m.box(s*.5-.08,.62,7.0,s*.5+.08,.74,7.12,0xfff2cf,{lit:0,bv:0});
    // tail: plane, tall fin with rudder line, small lower fin
    m.extrude([[-7.2,2.62],[-7.5,2.74],[-8.9,2.66],[-7.5,2.56]],s>0?0:-2.8,s>0?2.8:0,.01,C,{mt:G});m.extrude([[-6.75,2.75],[-7.95,5.35],[-9.15,5.35],[-9.05,2.0],[-8.75,1.55],[-7.0,1.62]],s*2.8-.075,s*2.8+.075,.035,C,{mt:G});if(!L){for(const q of[-1,1])m.box(s*2.8+q*.077-.004,2.0,-8.62,s*2.8+q*.077+.004,5.25,-8.59,OSK,{mt:G,bv:0});m.tube([[s*2.8,3.55,-9.05],[s*2.8,3.55,-9.45]],[.09,.05],8,D,{mt:G,cap:.4});m.box(s*2.88,4.6,-8.4,s*2.89,4.68,-8.3,s>0?0xff3020:0x30ff60,{lit:0,bv:0})}
    // wing: a thick straight blade, flap line, fence
    m.extrude([[2.62,3.24],[2.45,3.4],[1.8,3.5],[.8,3.42],[-.1,3.2],[-.12,3.17],[.8,3.06],[1.9,3.02],[2.45,3.1]],Math.min(s*.6,s*6.55),Math.max(s*.6,s*6.55),.02,C,{mt:G});if(!L){m.box(Math.min(s*1.35,s*6.4),3.335,.56,Math.max(s*1.35,s*6.4),3.405,.59,OSK,{mt:G,bv:0});m.box(s*3.9-.015,3.18,-.1,s*3.9+.015,3.37,.55,OSK,{mt:G,bv:0})}
    // hinge at the end of the wing
    m.tube([[s*6.3,3.28,1.3],[s*7.0,3.3,1.3]],[.34,.34],L?8:18,D,{mt:G,cap:.05});
    // ---- engine, standing: slim gear housing behind, square engine box in front, dark exhaust below
    {const E=k.sub(s>0?'nacL':'nacR',[s*OSN[0],OSN[1],OSN[2]]),x=s*OSN[0],z=1.3,R=(P,r,sg,c,o)=>E.tube(P.map(([y,d])=>[x,y,z+d]),r,L?8:sg,c,{mt:G,...o});
      R([[1.75,-.1],[2.3,-.12],[3.4,-.1],[4.6,-.02],[5.5,0],[5.9,0]],[[.16,.2],[.46,.5],[.58,.6],[.55,.56],[.46,.46],[.42,.42]],22,C,{cap:.5});R([[1.35,.62],[1.6,.62],[3.3,.6],[4.15,.5],[4.5,.4]],[[.42,.4],[.5,.47],[.52,.5],[.46,.42],[.34,.26]],20,C,{sq:.55,cap:.12});
      R([[1.02,.62],[1.38,.62]],[[.4,.36],[.43,.4]],18,0x25292b,{sq:.55,cap:.03,mt:4});R([[1.0,.62],[1.03,.62]],[[.3,.27],[.3,.27]],16,0x0a0b0b,{sq:.55,cap:.02,mt:4});if(!L){for(const y of[2.1,3.0,3.8])E.box(x-.535,y-.012,z+.1,x+.535,y+.012,z+1.0,D,{mt:G,bv:0});for(const q of[-1,1])E.box(x+q*.49-.03,1.7,z+.4,x+q*.49+.03,2.0,z+.85,OSK,{mt:4,bv:0});E.box(x-.26,4.42,z+.52,x+.26,4.62,z+.86,OSK,{mt:4,bv:.02});E.box(x+s*.57,4.5,z-.05,x+s*.59,4.58,z+.05,s>0?0xff3020:0x30ff60,{lit:0,bv:0})}
      // three wide twisted blades and the round cap
      const Q=k.sub(s>0?'propL':'propR',[s*OSN[0],OSN[1],OSN[2]]),h=OSH;Q.tube([[x,5.86,z],[x,6.0,z],[x,6.35,z],[x,6.62,z],[x,6.74,z]],[.42,.47,.43,.25,.08],L?8:22,0x23272a,{mt:G,cap:.4});
      for(let b=0;b<3;b++){const a=b*2.0944+(s>0?.4:.9),c=Math.cos(a),n=Math.sin(a),n0=6,r0=.95,dr=(5.75-r0)/n0,w=r=>r<1.6?.3+(r-.95)*.25:lerp(.46,.27,(r-1.6)/4.15),tw=r=>lerp(.62,.08,Math.pow(clamp((r-r0)/4.8,0,1),.7)),P=(r,e,u)=>{const W=w(r),t=tw(r)*s;return[x+c*r-n*W*e*Math.cos(t),h+.012*r*r*.35+e*W*Math.sin(t)+u,z+n*r+c*W*e*Math.cos(t)]};Q.tube([[x+c*.25,h,z+n*.25],[x+c*.7,h,z+n*.7],[x+c*1.15,h+.01,z+n*1.15]],[.2,.17,.12],10,0x2c3134,{mt:G,cap:.2});Q.mt=4;for(let j=0;j<n0;j++)for(const u of[.02,-.02])Q.quad(P(r0+dr*j,-1,u),P(r0+dr*(j+1),-1,u),P(r0+dr*(j+1),1,u),P(r0+dr*j,1,u),j===n0-1?0x55594f:0x2a2e30,[x,u>0?-99:99,z])}}
    // main wheels, which fold into the side bodies
    {const W=k.sub(s>0?'gearL':'gearR',[s*1.35,1.0,-1.4]);W.tube([[s*1.4,1.05,-1.35],[s*1.5,.42,-1.4]],.07,8,0xb9bdb8,{mt:G,cap:.2});for(const q of[-.16,.16])W.wheel(.37,.11,12,0x1f1f1d,0xa9ada8,[s*1.5+q,.37,-1.4])}}
  rod(k,[V(-1,B[3]),T,V(1,B[3])],.036,D,G);rod(k,[A[0],B[0]],.04,D,G);
  {const W=k.sub('gearN',[0,.95,5.0]);W.tube([[0,.95,4.95],[0,.3,5.05]],.06,8,0xb9bdb8,{mt:G,cap:.2});for(const s of[-1,1])W.wheel(.29,.09,12,0x1f1f1d,0xa9ada8,[s*.15,.29,5.05])}
  m.blob([.32,.74,7.55],[.2,.22,.22],L?1:2,0,0x2b3033,{mt:G});m.blob([.32,.7,7.74],[.08,.08,.05],1,0,0x0d1420,{mt:7});m.tube([[0,1.62,7.8],[0,1.66,8.45]],[.2,.12],L?8:14,D,{mt:G,cap:.6});if(!L){rod(k,[[-.5,1.75,7.0],[-.62,1.8,8.6],[-.62,1.8,9.3]],.05,D,G);rod(k,[[-.62,1.8,9.25],[-.62,1.8,9.55]],.075,0x8d9498,4)}
  // cockpit: panel, seats
  m.box(-.85,1.94,6.35,.85,2.28,6.6,OSK,{mt:12,bv:.02});m.box(-.15,1.94,5.6,.15,2.1,6.4,OSK,{mt:12,bv:.02});for(const x of[-.5,.5]){m.box(x-.25,1.92,5.38,x+.25,2.62,5.48,0x33383a,{mt:10,bv:.03});m.box(x-.25,1.88,5.45,x+.25,2.02,5.95,0x33383a,{mt:10,bv:.03})}if(!L)for(let i=0;i<4;i++)m.box(-.74+i*.39,2.03,6.33,-.46+i*.39,2.22,6.345,i%2?0x3f9f78:0x59a7b8,{lit:0,bv:0});
  // back: fairing under the wing, tail boom, aerials
  m.tube([[0,2.86,4.5],[0,3.02,3.5],[0,3.12,2.6],[0,3.1,.2],[0,2.95,-1.6],[0,2.86,-3.4]],[[.4,.1],[.95,.3],[1.12,.44],[1.1,.42],[.8,.3],[.4,.14]],L?8:20,C,{mt:G,sq:.3,cap:.4});m.tube([[0,2.42,-5.2],[0,2.5,-6.3],[0,2.58,-7.6],[0,2.62,-9.0]],[[.92,.62],[.7,.46],[.42,.32],[.2,.18]],L?8:20,C,{mt:G,sq:.3,cap:.5});
  if(!L){m.box(-.16,2.98,-2.7,.16,3.2,-2.2,OSK,{mt:G,bv:.03});m.box(-.05,3.02,-3.5,.05,3.35,-3.3,D,{mt:G,bv:0});rod(k,[[0,3.18,-2.4],[.06,3.1,-4],[0,2.86,-6.4]],.02,OSK,G);rod(k,[[0,.5,2.2],[0,.18,2.05]],.012,OSK);m.box(-.06,.46,3.4,.06,.52,3.5,0xff3020,{lit:0,bv:0})}
  // ---- colliders
  k.col(-1.24,.5,-2.62,1.24,3.05,5.35);k.col(-1.2,1.3,-6.1,1.2,3.05,-2.62);k.col(-1.05,.55,5.35,1.05,2.0,8.1);k.col(-.95,2.0,5.35,.95,2.85,6.8,3);k.col(-.5,2.36,-9.0,.5,2.9,-6.1);k.col(-1.98,.55,-4.2,1.98,1.65,2.0);k.col(-6.5,3.02,-.1,6.5,3.5,2.6);k.col(-2.85,2.5,-8.9,2.85,2.75,-7.2);for(const s of[-1,1]){k.col(Math.min(s*6.5,s*7.6),1.0,.6,Math.max(s*6.5,s*7.6),6.7,2.45);k.col(s*2.8-.1,1.55,-9.1,s*2.8+.1,5.35,-6.9);k.col(s*1.5-.35,0,-1.8,s*1.5+.35,.6,-1.0,1)}k.col(-.3,0,4.7,.3,.6,5.4,1);
  shrink(k,OSS)});
SEATS.v22=[.4,1.36,4.62];Object.assign(TYPES.v22,{seat2:[-.4,1.36,4.62],ramp:.6,hull:{W:1.55*OSS,L:7.2*OSS,z:.9*OSS},rotors:[-1,1].map(s=>[s*OSN[0]*OSS,OSN[2]*OSS,OSH*OSS])});
TYPES.ch47.rotors=CHROT.map(([z,y])=>[0,z*CHS,y*CHS]);
