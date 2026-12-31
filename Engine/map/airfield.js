"use strict";
// AIRFIELD: runway, taxiway, windsock and the very tall airport tower with a working elevator (map/elevators.js)

const RWY=0x55585a,PAINTW=0xe4e2d6,PAINTY=0xd9ab2e;
// big round-cornered numbers for the ends of the runway, drawn from strokes; up is the direction you read them in
function groundNo(k,txt,x,z,h,up){const w=h*.5,t=h*.14;[...txt].forEach((c,i)=>{const cx=(i-(txt.length-1)/2)*(w+t*1.5),S={a:[0,h-t,w,h],d:[0,0,w,t],g:[0,h/2-t/2,w,h/2+t/2],b:[w-t,h/2,w,h],c:[w-t,0,w,h/2],f:[0,h/2,t,h],e:[0,0,t,h/2]};for(const q of DIG[c]){const[a,b,d,e]=S[q],X=v=>x-up*(cx-w/2+v),Z=v=>z+up*(v-h/2);k.b(Math.min(X(a),X(d)),.1,Math.min(Z(b),Z(e)),Math.max(X(a),X(d)),.112,Math.max(Z(b),Z(e)),PAINTW,{f:0,bv:0,mt:0})}})}
def('runway','Runway',0,k=>{const W=12,L=108;for(let i=0;i<18;i++)k.b(-W,-1.6,-L+i*12,W,.1,-L+i*12+12,i%2?RWY:0x505355,{bv:0,f:0});k.col(-W,-1.6,-L,W,.1,L);const P=(a,b,c,d,q=PAINTW)=>k.b(a,.1,b,c,.112,d,q,{f:0,bv:0,mt:0});
  // edges, middle line, threshold bars, touchdown blocks, numbers
  for(const s of[-1,1]){P(s*(W-.9)-.2,-L+1,s*(W-.9)+.2,L-1);for(let i=0;i<4;i++)for(const q of[-1,1]){const x=q*(1.9+i*2.3);P(x-.7,s>0?L-13:-L+3,x+.7,s>0?L-3:-L+13)}for(const q of[-1,1]){const x=q*5;P(x-1,s>0?L-52:-L+38,x+1,s>0?L-38:-L+52);for(const z of[62,78])P(x-.35,s*(L-z)-4,x+.35,s*(L-z)+4)}}
  for(let i=-6;i<=6;i++)P(-.22,i*11.5-3.4,.22,i*11.5+3.4);groundNo(k,'09',0,-L+22,9,1);groundNo(k,'27',0,L-22,9,-1);
  // the lamps along both edges
  for(const s of[-1,1])for(let i=0;i<=18;i++){const z=-L+3+i*(L*2-6)/18;k.b(s*(W-.35)-.10,.1,z-.10,s*(W-.35)+.10,.16,z+.10,0x3a3b3c,{bv:0,f:0});k.b(s*(W-.35)-.065,.16,z-.065,s*(W-.35)+.065,.25,z+.065,0xffe2b0,{lit:0,bv:0,f:0})}
  // rubber marks where planes touch down
  for(const s of[-1,1])for(let i=0;i<9;i++){const x=(i%2?-1:1)*(1.6+(i*.37)%1.3),z=s*(L-46+((i*5.7)%26));P(x-.13,z-5,x+.13,z+5,0x2c2d2e)}
  // lamps: white along the sides, green where it begins, red where it ends
  for(let z=-L+6;z<=L-6;z+=16)for(const s of[-1,1]){k.m.cone(s*(W-.35),z,.1,.09,.26,.06,8,0x3b3f41,{mt:4});lit(k,s*(W-.35)-.06,.26,z-.06,s*(W-.35)+.06,.36,z+.06,0xfff0c4)}for(const e of[-1,1])for(let i=0;i<9;i++){const x=-W+2+i*(W-2)/4;lit(k,x-.07,.1,e*(L-.5)-.07,x+.07,.24,e*(L-.5)+.07,i%2?0xff3a28:0x3dff7a)}
  },{flat:1,box:[-14,-150,14,150],rug:1});
def('taxiway','Taxiway',0,k=>{k.b(-5,-1.6,-5.5,5,.095,5.5,0x585b5c,{bv:0,f:0});k.col(-5,-1.6,-5.5,5,.095,5.5);k.b(-5,.095,-.11,5,.106,.11,PAINTY,{f:0,bv:0,mt:0});for(const s of[-1,1]){k.b(-5,.095,s*5-.09,5,.106,s*5+.09,PAINTY,{f:0,bv:0,mt:0});lit(k,-.07,.095,s*5.28-.07,.07,.26,s*5.28+.07,0x4f8dff)}},{line:10,flat:1,box:[-5,-6,5,6],rug:1});
def('windsock','Windsock',2,k=>{k.m.cone(0,0,0,.09,5.6,.05,10,WHT,{mt:0});k.m.cone(0,0,0,.35,.12,.35,14,CON);const n=6,P=[];for(let i=0;i<=n;i++)P.push([0,5.5-i*i*.018,.12+i*.38]);for(let i=0;i<n;i++)k.m.tube([P[i],P[i+1]],[lerp(.32,.14,i/n),lerp(.32,.14,(i+1)/n)],14,i%2?WHT:0xd8521f,{mt:10,cap:0});rod(k,[[0,5.5,0],[0,5.5,.14]],.03);lit(k,-.05,5.62,-.05,.05,5.74,.05,0xff4030);k.col(-.12,0,-.12,.12,5.6,.12)});
// the tower: entrance hall, a tall shaft with the elevator in it, a glass room at the top with a balcony round it
const ATC={x:0,z:-1.1,w:2.2,d:2.2,y0:.15,y1:34.15};
def('atc','Airport tower',0,k=>{const c=0xb9b6aa,cd=0x8f8d84,H=34.15,A=ATC,m=k.m,L=Mesh.lod,W=3.1;
  // entrance hall round the foot of the shaft
  k.room(11,10,3.2,.15,c,{s:[[0,1.5,0,2.3],[-3.6,2,.9,2.2],[3.6,2,.9,2.2]],e:[[-2,1.8,.9,2.2],[2.2,1.8,.9,2.2]],o:[[-2,1.8,.9,2.2],[2.2,1.8,.9,2.2]]},DCON);
  for(const[a,b,e,f]of[[-5.8,-5.3,-W,5.3],[W,-5.3,5.8,5.3],[-W,W-1.1,W,5.3],[-W,-5.3,W,-W-1.1]])k.b(a,3.35,b,e,3.6,f,0x6d706c,{roof:1,mt:MT.CON??1});k.b(-1.9,2.75,5.2,1.9,2.9,6.6,cd,{roof:1});
  // the shaft: four walls all the way up, open only at the two landings. sh: x and z of its middle
  const zc=A.z,t=.25,x0=-W,x1=W,z0=zc-W,z1=zc+W,yt=H-.2;k.b(x0,.15,z0,x0+t,yt,z1,c,{bv:0});k.b(x1-t,.15,z0,x1,yt,z1,c,{bv:0});k.b(x0+t,.15,z0,x1-t,yt,z0+t,c,{bv:0});k.wall('x',z1-t/2,x0+t,x1-t,.15,yt-.15,c,[[0,1.5,0,2.3]],t);k.d.pop();
  // ribs, bands and narrow windows, so that the height shows
  for(const x of[-W-.12,W-.18])for(const z of[z0-.12,z1-.18])k.b(x,3.6,z,x+.3,yt,z+.3,cd,{f:0,bv:0});for(let y=8;y<33;y+=5.2){k.b(x0-.06,y,z0-.06,x1+.06,y+.22,z1+.06,cd,{f:0,bv:0});for(const s of[-1,1]){k.glass([[s*(W+.012),y+1.4,zc-.35],[s*(W+.012),y+1.4,zc+.35],[s*(W+.012),y+3.4,zc+.35],[s*(W+.012),y+3.4,zc-.35]],[0,y+2,zc],1);k.b(s*W-.05,y+1.3,zc-.43,s*W+.05,y+1.4,zc+.43,WHT,{f:0,bv:0})}}
  // walls round the car, so that you do not see an empty hall: the well is a little wider than the car
  const a=A.w/2+.12,b0=zc-A.d/2-.12,b1=zc+A.d/2+.1;for(const s of[-1,1]){k.b(Math.min(s*a,s*(a+.12)),.15,b0,Math.max(s*a,s*(a+.12)),H+2.75,z1-t,0x9d9b92,{bv:0});for(const z of[zc-.8,zc+.8])k.b(s*a-.03,.15,z-.04,s*a+.03,H+2.6,z+.04,0x4a4f52,{f:0,bv:0,mt:4})}k.b(-a,.15,b0-.12,a,H+2.75,b0,0x9d9b92,{bv:0});k.b(-a-.12,H+2.6,b0-.12,a+.12,H+2.75,b1+.25,cd,{bv:0});
  // front of the well, at the bottom and at the top, with the frame of the sliding door
  const lf=(y,h)=>{const z=b1;k.wall('x',z+.07,-a-.12,a+.12,y,h,0x9d9b92,[[0,1.3,0,2.2]],.14,0x6c7275);k.d.pop();k.b(.86,y+1.05,z+.14,1.02,y+1.35,z+.18,0x2b2f31,{f:0,mt:4});lit(k,.9,y+1.14,z+.18,.98,y+1.2,z+.19,0xffb040);lit(k,.9,y+1.23,z+.18,.98,y+1.29,z+.19,0x7fe0a0);lit(k,-.3,y+2.36,z+.14,.3,y+2.5,z+.16,0xffc266)};lf(.15,3.2);lf(H,2.6);k.b(-a,3.35,b1,a,H-.02,b1+.14,0x9d9b92,{bv:0,f:7});
  // hall: desk, benches, lamps
  k.b(-4.7,.15,3.4,-2.6,1.2,4,WOOD);k.b(3.2,.15,3.9,5,.6,4.4,0x4a5a66,{mt:10});for(const x of[-4,4])lit(k,x-.5,3.28,2.9,x+.5,3.34,3.3,0xfff2d0);lit(k,-.5,3.28,3.6,.5,3.34,4,0xfff2d0);lit(k,-.35,3.27,1.0,.35,3.34,1.3,0xfff2d0);
  // the platform at the top, wider than the shaft, on a cone of brackets
  const Q=5.6,q=4.1,y=H;for(const s of[-1,1])for(const e of[-1,1]){rod(k,[[s*W,y-3.2,zc+e*W],[s*(Q-.4),y-.3,zc+e*(Q-.4)]],.16,cd,0)}m.mt=0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const P=(r,h,w)=>u?[u*r,h,zc+w]:[w,h,zc+v*r];m.quad(P(W,y-2.1,-W),P(W,y-2.1,W),P(Q-.15,y-.3,Q-.15),P(Q-.15,y-.3,-Q+.15),cd,[0,y,zc])}
  // floor with a hole for the elevator
  for(const[A0,B0,A1,B1]of[[-Q,zc-Q,-a,zc+Q],[a,zc-Q,Q,zc+Q],[-a,b1,a,zc+Q],[-a,zc-Q,a,b0]])k.b(A0,y-.3,B0,A1,y,B1,DCON,{bv:0});
  // railing of the balcony
  for(const[A0,B0,A1,B1]of[[-Q,zc-Q,Q,zc-Q+.08],[-Q,zc+Q-.08,Q,zc+Q],[-Q,zc-Q,-Q+.08,zc+Q],[Q-.08,zc-Q,Q,zc+Q]]){for(const h of[.35,.7,1.05])k.b(A0,y+h-.03,B0,A1,y+h+.03,B1,STEEL,{f:0,bv:0});k.col(A0,y,B0,A1,y+1.1,B1,1)}for(let i=0;i<=8;i++){const u=-Q+.04+i*(2*Q-.08)/8;for(const s of[-1,1]){k.b(u-.03,y,zc+s*(Q-.04)-.03,u+.03,y+1.05,zc+s*(Q-.04)+.03,STEEL,{f:0,bv:0});k.b(s*(Q-.04)-.03,y,zc+u-.03,s*(Q-.04)+.03,y+1.05,zc+u+.03,STEEL,{f:0,bv:0})}}
  // the glass room: low wall, big panes, thin posts, a door to the balcony
  const g=0x59646a;for(const s of[-1,1]){k.wall('z',s*q,zc-q+.1,zc+q-.1,y,2.75,g,[[zc-2.05,3.5,.85,2.6],[zc+2.05,3.5,.85,2.6]],.18,0x39424a)}k.wall('x',zc-q,-q-.09,q+.09,y,2.75,g,[[-2.05,3.5,.85,2.6],[2.05,3.5,.85,2.6]],.18,0x39424a);k.wall('x',zc+q,-q-.09,q+.09,y,2.75,g,[[-2.3,3,.85,2.6],[.2,1.1,0,2.2],[2.5,2.6,.85,2.6]],.18,0x39424a);
  k.b(-q-.7,y+2.75,zc-q-.7,q+.7,y+3.05,zc+q+.7,0x4c5559,{roof:1});k.b(-1.4,y+3.05,zc-1.4,1.4,y+3.9,zc+1.4,cd,{roof:1});
  // consoles along the windows, radar screens, chairs
  for(const s of[-1,1]){k.b(Math.min(s*3.95,s*3.15),y,zc-3.4,Math.max(s*3.95,s*3.15),y+.8,zc+1.6,0x4a5358,{bv:0});for(let i=0;i<4;i++){const z=zc-2.9+i*1.2;deskPC(k,s*3.7,y+.8,z,-s*Math.PI/2)}}k.b(-2.8,y,zc-3.95,2.8,y+.8,zc-3.2,0x4a5358,{bv:0});for(let i=0;i<4;i++){const x=-2.1+i*1.4;deskPC(k,x,y+.8,zc-3.71)}
  for(const[x,z]of[[-2.5,-1.6],[2.5,-.4],[1.0,-2.65]]){k.b(x-.24,y+.42,zc+z-.24,x+.24,y+.5,zc+z+.24,0x2b3236,{f:0});k.b(x-.24,y+.5,zc+z+.18,x+.24,y+1,zc+z+.26,0x2b3236,{f:0});m.cone(x,zc+z,y,.2,y+.42,.04,10,0x33383a,{mt:4})}lit(k,-2.8,y+2.68,zc-.3,-2.2,y+2.74,zc+.3,0xffe2b0);lit(k,2.2,y+2.68,zc-.3,2.8,y+2.74,zc+.3,0xffe2b0);
  // roof: radar dome, aerials, red lamp
  const RR=k.r;RR.mt=0;RR.blob([1.6,y+4.05,zc-1.9],[1.05,1.05,1.05],L?1:2,0,0xe2e1d8,{mt:0});for(const[x,z,h]of[[-2.6,-2.6,3.4],[-3.2,1.4,2.6],[2.9,2.4,3]])RR.tube([[x,y+3.05,zc+z],[x,y+3.05+h,zc+z]],[.035,.012],6,STEEL,{mt:4,cap:.2});RR.tube([[0,y+3.9,zc],[0,y+8.2,zc]],[.12,.05],8,0xc4402c,{mt:0,cap:.2});RR.box(-.11,y+8.2,zc-.11,.11,y+8.42,zc+.11,0xff3020,{lit:0});k.col(-1.4,y+3.05,zc-1.4,1.4,y+3.9,zc+1.4)
  },{flat:1,inl:1,post:[1.9,34.17,3.8],pc:[[-3.62,34.15,-2.8],[.7,34.15,-4.6]],light:[0,36.4,-1.1,10,[1.5,1.4,1.15]],lights:[[0,2.6,3.4,7,[1.4,1.25,1]],[0,2.5,1.1,4,[1,.9,.7]]],lift:ATC});
