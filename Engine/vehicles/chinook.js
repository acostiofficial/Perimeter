"use strict";
// CH-47 CHINOOK: the big transport helicopter with two rotors that takes you out (human-player/extraction.js). It is
// drawn in real metres and then made smaller by CHS, like the planes. The ramp at the back is a part of its own (ramp)

const CHS=.82,CHC=0x5d5944,CHD=0x494636,CHK=0x191b19;
const CHROT=[[5.55,4.42],[-6.05,5.62]];                 // the two rotors: place along the body, height
def('ch47','CH-47 Chinook',5,k=>{const L=Mesh.lod,m=k.m,G=GEL,C=CHC,D=CHD,N=L?12:28,pw=.6;
  // ---- body: rounded box sections [z, middle height, half width, half height, lower edge]. Behind the hinge of the
  // ramp the sides end on its slope, so the back is open when it is down
  const Z=[[5.3,1.93,1.3,1.32],[4.6,1.96,1.36,1.38],[3.6,1.97,1.37,1.4],[1.6,1.97,1.37,1.4],[-.6,1.97,1.37,1.4],[-3.7,1.97,1.37,1.4],[-3.72,1.97,1.37,1.4,.62],[-5,1.98,1.36,1.4,1.25],[-6.4,2.0,1.31,1.38,1.93],[-7.45,2.03,1.2,1.34,2.45]];
  const ring=(q,ins=0)=>{const[z,yc,w,h,lo]=q,W=w-ins,H=h-ins,P=[];let a0=-Math.PI/2;if(lo!==undefined){const v=clamp((lo-yc)/H,-1,1);a0=Math.sign(v)*Math.asin(Math.pow(Math.abs(v),1/pw))}
    for(let i=0;i<=N;i++){const a=a0+(Math.PI-2*a0)*i/N,c=Math.cos(a),s=Math.sin(a),x=Math.sign(c)*Math.pow(Math.abs(c),pw),y=Math.sign(s)*Math.pow(Math.abs(s),pw),n=v3.norm([Math.sign(c)*Math.pow(Math.abs(c),2-pw)/W,Math.sign(s)*Math.pow(Math.abs(s),2-pw)/H,0]);P.push([[x*W,yc+y*H,z],n])}return P};
  const skin=(A,B,col,ins)=>{const a=ring(A,ins),b=ring(B,ins);m.mt=ins?MT.POLY:G;for(let i=0;i<N;i++){const q=[a[i],a[i+1],b[i+1],b[i]];m.face(q.map(p=>p[0]),q.map(p=>ins?v3.mul(p[1],-1):p[1]),col)}};
  for(let i=0;i<Z.length-1;i++)if(i!==5)skin(Z[i],Z[i+1],C,0);
  {const e=ring(Z[Z.length-1]);m.mt=G;for(let i=0;i<N/2;i++)m.quad(e[i][0],e[i+1][0],e[N-i-1][0],e[N-i][0],C,[0,2.4,0]);const f=ring(Z[0]);m.mt=MT.POLY;for(let i=0;i<N/2;i++)m.quad(f[i][0],f[i+1][0],f[N-i-1][0],f[N-i][0],CHK,[0,2,0])}
  // the hold, seen through the open back: walls, floor, red folding seats, lamps
  const IN=0x55594c;skin([-.6,1.97,1.37,1.4],[-3.7,1.97,1.37,1.4],IN,.07);for(let i=6;i<Z.length-1;i++)skin(Z[i],Z[i+1],IN,.07);m.box(-1.25,.74,-3.72,1.25,.8,-.62,0x3b3d38,{mt:4,bv:0});m.mt=MT.POLY;m.quad([-1.3,.75,-.62],[1.3,.75,-.62],[1.3,3.3,-.62],[-1.3,3.3,-.62],0x2a2d28,[0,2,9]);
  if(!L){for(const s of[-1,1]){m.box(s*1.08-.18,1.18,-3.6,s*1.08+.18,1.23,-.75,0x7c2a20,{mt:10,bv:0});m.box(s*1.25-.02,1.25,-3.6,s*1.25+.02,1.85,-.75,0x7c2a20,{mt:10,bv:0})}for(const z of[-1.4,-2.8,-4.2,-5.6])m.box(-.12,3.2,z-.12,.12,3.24,z+.12,0xffdca0,{lit:0,bv:0})}
  // ---- ramp: closed on the slope; it turns round its front edge
  {const R=k.sub('ramp',[0,.62,-3.72]),q=(x,z,d)=>[x,.62+(-3.72-z)*.49+d,z],b=(w,z0,z1,d0,d1,c,mt)=>{const P=[q(-w,z0,d0),q(w,z0,d0),q(w,z1,d0),q(-w,z1,d0)],U=[q(-w,z0,d1),q(w,z0,d1),q(w,z1,d1),q(-w,z1,d1)],o=[0,(P[0][1]+U[2][1])/2,(z0+z1)/2];R.mt=mt;R.quad(...P,c,o);R.quad(...U,c,o);for(let i=0;i<4;i++){const j=(i+1)%4;R.quad(P[i],P[j],U[j],U[i],c,o)}};b(1.27,-3.72,-7.44,-.05,.0,C,G);b(1.18,-3.8,-7.36,.0,.03,0x3b3d38,4);if(!L)for(const x of[-.75,.75])b(.0,-3.9,-7.2,.03,.05,0x2a2c29,4),[0]}
  // ---- nose: a round tub below, glass all round above it
  m.tube([[0,1.26,5.3],[0,1.26,6.2],[0,1.3,6.95],[0,1.36,7.42],[0,1.4,7.6]],[[1.3,.68],[1.2,.68],[.9,.6],[.48,.4],[.2,.2]],N,C,{mt:G,sq:.3,cap:.4});
  const A=[[0,1.94,7.32],[.6,1.94,7.12],[1.12,1.92,6.3],[1.3,1.9,5.3]],B=[[0,3.0,6.5],[.52,2.98,6.36],[.94,2.95,5.95],[1.12,2.92,5.3]],T=[0,3.32,5.3],V=(s,q)=>[s*q[0],q[1],q[2]],O=[0,2.3,5.6];
  m.mt=MT.POLY;m.quad([-1.28,1.9,5.3],[1.28,1.9,5.3],[.62,1.9,7.05],[-.62,1.9,7.05],CHK,[0,0,6]);
  for(const s of[-1,1]){for(let i=0;i<3;i++){k.glass([V(s,A[i]),V(s,A[i+1]),V(s,B[i+1]),V(s,B[i])],O);rod(k,[V(s,A[i+1]),V(s,B[i+1])],.036,D,G)}rod(k,A.map(q=>V(s,q)),.036,D,G);rod(k,B.map(q=>V(s,q)),.036,D,G);if(!L)rod(k,[[s*1.24,1.92,5.72],[s*1.07,2.94,5.66]],.026,D,G);
    m.mt=G;const n=[[0,.7,.7],[s*.35,.65,.66],[s*.75,.62,.2],[s*.8,.6,0]].map(v3.norm);for(let i=0;i<3;i++)m.face([V(s,B[i]),V(s,B[i+1]),T],[n[i],n[i+1],[0,1,0]],C);
    // window at the feet, round windows of the hold with their frames
    k.glass([[s*.36,1.12,7.18],[s*.8,1.12,6.86],[s*.86,1.62,6.86],[s*.38,1.62,7.22]],[0,1.3,5.8],1);
    for(const[i,z]of[2.55,.95,-.65,-2.25,-3.55].entries()){const x=s*1.378,y=2.24,P=[],r=.215;for(let q=0;q<8;q++){const a=q*.7854+.39;P.push([x-s*Math.max(0,Math.sin(a))*.02,y+Math.sin(a)*r,z+Math.cos(a)*r])}if(i<4||s>0)k.glass(P,[0,y,z],1);if(!L)m.tube([[x-s*.05,y,z],[x-s*.003,y,z]],.265,16,D,{mt:G,cap:.02})}
    // long tanks on both sides, with a seam and a step
    m.tube([[s*1.44,1.12,3.55],[s*1.46,1.1,3.2],[s*1.46,1.1,-3.9],[s*1.44,1.14,-4.7]],[[.2,.26],[.4,.52],[.4,.52],[.2,.28]],L?8:18,C,{mt:G,sq:.42,cap:.35});if(!L)for(const z of[2.1,.3,-1.5,-3.3])m.tube([[s*1.46,1.1,z],[s*1.46,1.1,z-.02]],[[.406,.526],[.406,.526]],18,D,{mt:G,sq:.42,cap:0});
    // engine beside the tail: rounded cowling in front, dark ribbed exhaust drum behind, its pylon
    m.tube([[s*1.62,3.62,-3.35],[s*1.62,3.62,-3.6],[s*1.62,3.62,-4.15],[s*1.62,3.6,-5.05]],[[.12,.12],[.34,.34],[.47,.47],[.45,.45]],L?8:20,C,{mt:G,cap:.6});m.tube([[s*1.62,3.6,-5.0],[s*1.62,3.6,-6.35]],[.5,.47],L?8:20,0x1d1f20,{mt:4,cap:.05});m.tube([[s*1.62,3.6,-6.34],[s*1.62,3.6,-6.37]],.36,L?8:16,0x0b0c0c,{mt:4,cap:.02});if(!L)for(let i=0;i<6;i++)m.tube([[s*1.62,3.6,-5.1-i*.22],[s*1.62,3.6,-5.17-i*.22]],.535,20,0x2c2f30,{mt:4,cap:.02});m.box(Math.min(s*.4,s*1.5),3.38,-5.2,Math.max(s*.4,s*1.5),3.72,-4.2,C,{mt:G,bv:.03});
    // wheels: two in front on each side, one at the back
    rod(k,[[s*1.35,.95,2.75],[s*1.55,.42,2.75]],.075,D,G);for(const q of[-.17,.17])k.sub('w',[s*1.6+q,.36,2.75],{r:.36}).wheel(.36,.11,12,0x1f1f1d,0x85877c,[s*1.6+q,.36,2.75]);rod(k,[[s*1.35,.95,-4.1],[s*1.62,.45,-4.2]],.075,D,G);rod(k,[[s*1.4,1.05,-3.6],[s*1.62,.45,-4.15]],.045,D,G);k.sub('w',[s*1.76,.36,-4.2],{r:.36}).wheel(.36,.13,12,0x1f1f1d,0x85877c,[s*1.76,.36,-4.2]);
    // lamps, aerial rail along the body
    m.box(s*1.38-.03,2.5,4.4,s*1.38+.03,2.6,4.55,s>0?0xff3020:0x30ff60,{lit:0,bv:0});if(!L){rod(k,[[s*1.2,3.12,3.3],[s*1.27,3.12,3.2],[s*1.27,3.12,-2.4],[s*1.2,3.12,-2.5]],.014,D,G);m.box(s*.55-.09,.78,6.9,s*.55+.09,.92,7.06,0xfff2cf,{lit:0,bv:0})}}
  rod(k,[V(-1,B[3]),T,V(1,B[3])],.036,D,G);rod(k,[A[0],B[0]],.036,D,G);
  // cockpit: panel, two seats, bulkhead
  m.box(-.95,1.9,6.35,.95,2.32,6.62,CHK,{mt:12,bv:.02});m.box(-.17,1.9,5.6,.17,2.12,6.4,CHK,{mt:12,bv:.02});for(const x of[-.56,.56]){m.box(x-.27,1.9,5.34,x+.27,2.72,5.44,0x3b3d33,{mt:10,bv:.03});m.box(x-.27,1.86,5.4,x+.27,2.02,5.95,0x3b3d33,{mt:10,bv:.03})}if(!L)for(let i=0;i<4;i++)m.box(-.8+i*.42,2.05,6.33,-.5+i*.42,2.25,6.345,i%2?0x3f9f78:0x59a7b8,{lit:0,bv:0});
  // crew door on the right side, open: dark hold behind it, frame, step
  m.box(-1.392,1.02,3.35,-1.34,2.95,4.2,CHK,{mt:MT.POLY,bv:0});for(const[a,b,c,d]of[[.98,1.04,3.3,4.25],[2.93,2.99,3.3,4.25],[.98,2.99,3.29,3.35],[.98,2.99,4.2,4.26]])m.box(-1.42,a,c,-1.35,b,d,D,{mt:G,bv:0});if(!L){m.box(-1.4,1.05,3.38,-1.394,1.2,4.17,0x3d4038,{mt:4,bv:0});rod(k,[[-1.42,2.86,3.45],[-1.46,2.86,3.45],[-1.46,2.86,4.1],[-1.42,2.86,4.1]],.018,D,G);m.box(.0+1.366,1.05,3.4,1.39,2.6,4.1,D,{mt:G,bv:0});m.box(1.372,1.09,3.44,1.398,2.56,4.06,C,{mt:G,bv:0})}
  // ---- the two pylons that carry the rotors, the spine with the shaft between them
  m.tube([[0,2.95,4.95],[0,3.5,5.1],[0,3.95,5.32],[0,4.2,5.45]],[[.74,1.55],[.62,1.2],[.5,.86],[.4,.6]],N,C,{mt:G,sq:.3,cap:.25});m.tube([[0,2.9,-5.2],[0,3.7,-5.6],[0,4.6,-5.95],[0,5.2,-6.08],[0,5.42,-6.1]],[[.8,2.2],[.6,1.75],[.48,1.32],[.42,1.02],[.32,.7]],N,C,{mt:G,sq:.3,cap:.2});
  m.tube([[0,3.33,4.0],[0,3.36,3.4],[0,3.36,-3.2],[0,3.33,-4.2]],[[.2,.08],[.3,.16],[.3,.16],[.2,.08]],L?8:14,C,{mt:G,sq:.4,cap:.4});if(!L){for(const z of[3,1.6,.2,-1.2,-2.6])m.box(-.31,3.37,z-.012,.31,3.53,z+.012,D,{mt:G,bv:0});rod(k,[[.45,3.3,1.2],[.47,3.72,1.1]],.012,CHK);rod(k,[[0,.55,1.0],[0,.2,.9]],.012,CHK);m.box(-.22,4.55,-7.37,.22,4.75,-7.2,D,{mt:G,bv:.02});m.box(-.05,5.05,-7.18,.05,5.15,-7.05,0xff3020,{lit:0,bv:0});rod(k,[[-.35,1.45,7.4],[-.35,1.45,8.1]],.016,0x9a9d90);rod(k,[[.35,1.45,7.4],[.35,1.45,8.1]],.016,0x9a9d90);for(const z of[-6.2,-5.4])m.box(-.62,4.0,z-.25,.62,4.3,z+.25,0x23261f,{mt:4,bv:0})}
  // three wide blades on each, turning against each other
  CHROT.forEach(([z,y],i)=>{m.cone(0,z,y-.35,.2,y,.15,14,0x3c4146,{mt:4});const R=k.sub(i?'rotb':'rot',[0,0,z]);R.cone(0,z,y-.05,.34,y+.12,.3,16,0x3c4146,{mt:4});R.cone(0,z,y+.12,.2,y+.3,.16,14,0x565b5d,{mt:4});
    for(let b=0;b<3;b++){const a=b*2.0944+(i?.5236:0)+.2,c=Math.cos(a),s=Math.sin(a),w=.38,at=(r,h)=>[c*r,h,z+s*r],d=r=>y+.1+.02*r-.0072*r*r,P=(r,e,h)=>[c*r-s*w*e,d(r)+h+e*.02,z+s*r+c*w*e];R.tube([at(.2,y+.06),at(.95,y+.1),at(1.7,d(1.7))],[.13,.1,.09],8,0x3c4146,{mt:4,cap:.2});const n=5,r0=1.55,q=(9.05-r0)/n;R.mt=4;for(let j=0;j<n;j++)for(const h of[.022,-.022])R.quad(P(r0+q*j,-1,h),P(r0+q*(j+1),-1,h),P(r0+q*(j+1),1,h),P(r0+q*j,1,h),j===n-1?0x6b6a4e:0x2f3330,[0,h>0?-99:99,z])}});
  // ---- colliders
  k.col(-1.37,.57,-3.72,1.37,3.4,5.3);k.col(-1.32,1.45,-7.4,1.32,3.4,-3.72);k.col(-1.2,.6,5.3,1.2,1.95,7.5);k.col(-1.05,1.95,5.3,1.05,3.1,6.6,3);k.col(-.55,3.4,3.7,.55,4.3,6.4);k.col(-.5,3.4,-7.3,.5,5.5,-3.9);k.col(-1.86,.6,-4.7,1.86,1.6,3.55);for(const s of[-1,1])k.col(Math.min(s*1.1,s*2.12),3.1,-6.35,Math.max(s*1.1,s*2.12),4.1,-3.35);k.col(-1.85,0,2.35,1.85,.6,3.1,1);k.col(-1.85,0,-4.6,1.85,.6,-3.8,1);
  shrink(k,CHS)});
SEATS.ch47=[.46,1.62,4.56];TYPES.ch47.seat2=[-.46,1.62,4.56];
const RAMP=.68;                                         // how far the ramp goes down, in radians
