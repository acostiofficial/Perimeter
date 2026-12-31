"use strict";
// MISSILE TRUCK: a heavy eight-wheeler with four launch tubes that lie along its back and stand up to fire.
// Two items in the Build tray, tubes down and tubes up; it is the same truck. Front is +z

const NKC=0x4f5a3e,NKD=0x343a2e,NKT=0x566048,NKB=0x1b1e1c;
// hinge of the launch tubes at the tail, foot of the lifting ram, and where the ram holds the frame (seen from the hinge)
const NKH=[0,1.5,-4.55],NKR=[0,1.24,-1.55],NKA=[0,-.06,1.62],NKTUBE=[[.56,1.99],[-.56,1.99],[.56,3.07],[-.56,3.07]];
// both launchers: hinge, ram, what stands in its tubes, seconds to raise them, size of the flame, length of the closed ram
const NKRIG={nuke:{id:'nuke',H:NKH,R:NKR,A:NKA,T:NKTUBE,b:1.3,up:6.5,m:'nk_missile',s:1,z:-1.6,mouth:1.6,c:.7,rise:24,w:'tubes'},
  icbm:{id:'icbm',H:[0,1.55,-8.4],R:[0,1.3,1.1],A:[0,.72,5.3],T:[[0,3.3]],b:4.3,up:11,m:'nk_heavy',s:2.2,z:-1.4,mouth:6.8,c:1.15,rise:36,w:'tube'}};
// where a moving part is, for tubes that are up by e (0 to 1)
function nkPose(name,e,rig=NKRIG.nuke){const NKH=rig.H,NKR=rig.R,NKA=rig.A;const u=e*e*(3-2*e),a=u*Math.PI/2;if(name.startsWith('mlj')){const t=M4.id();t[13]=-.5*clamp(e*3,0,1);return t}
  if(name.startsWith('mlr')){const s=Math.sin(a),c=Math.cos(a),y=NKH[1]+NKA[1]*c+NKA[2]*s-NKR[1],z=NKH[2]-NKA[1]*s+NKA[2]*c-NKR[2],d=Math.hypot(y,z),i=+name[3];return M4.mul(M4.pose(...NKR,0,Math.atan2(-y,-z),0),M4.pose(0,0,-Math.max(0,d-rig.b)*i/2,0))}
  const t=M4.id();t[12]=-NKH[0];t[13]=-NKH[1];t[14]=-NKH[2];return M4.mul(M4.pose(...NKH,0,a,0),t)}
// a part that moves: kept apart while it drives, otherwise put where it belongs
function nkPart(k,name,fn,up,rig){const m=k.m;if(k.mv){const q=new Mesh();fn(q);k.subs.push({name,pv:[0,0,0],m:q});return}const q=new Mesh();fn(q);const M=nkPose(name,up,rig);for(let i=0;i<q.f.length;i+=8){const f=q.f,p=[f[i],f[i+1],f[i+2]],n=[f[i+3],f[i+4],f[i+5]];for(let j=0;j<3;j++){f[i+j]=M[j]*p[0]+M[4+j]*p[1]+M[8+j]*p[2]+M[12+j];f[i+3+j]=M[j]*n[0]+M[4+j]*n[1]+M[8+j]*n[2]}}for(const v of q.f)m.f.push(v);for(const v of q.c)m.c.push(v);m.n+=q.n}
function missileTruck(k,up){const m=k.m,L=Mesh.lod,c=NKC,B=(a,b,d,e,f,g,q=c,o={})=>m.box(a,b,d,e,f,g,q,{mt:GEL,bv:0,...o}),CAM={mt:29};
  const part=(name,fn)=>nkPart(k,name,fn,up,NKRIG.nuke);
  // frame, axles, wheels
  for(const s of[-1,1])B(s*.45-.07,.86,-4.4,s*.45+.07,1.16,5.1,0x23272a,{mt:4});for(const z of[4.15,2.32,-1.95,-3.65]){for(const s of[-1,1])bigWheel(k,[s*1.13,.66,z]);if(L)m.tube([[-.9,.66,z],[.9,.66,z]],.095,5,0x262b27,{mt:4,cap:0});m.tube([[-.26,.66,z],[0,.66,z],[.26,.66,z]],[.1,.25,.1],L?6:14,0x262b27,{mt:4,cap:.2})}if(!L)rod(k,[[0,.8,3.9],[0,.78,-3.5]],.05,0x262b27);
  // mudguards: an arch over each wheel
  const arch=(z,a0,a1)=>{const n=L?5:12;for(const s of[-1,1]){const r=.8,t=.05,P=(a,q)=>[z+Math.cos(a)*q,.66+Math.sin(a)*q];for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n);m.extrude([P(a,r),P(b,r),P(b,r+t),P(a,r+t)],Math.min(s*.82,s*1.46),Math.max(s*.82,s*1.46),0,c,{mt:GEL});m.extrude([P(a,r-.04),P(b,r-.04),P(b,r+.09),P(a,r+.09)],Math.min(s*1.43,s*1.475),Math.max(s*1.43,s*1.475),0,NKB,{mt:12})}}};
  arch(4.15,-.05,3.0);arch(2.32,.1,3.1);arch(-1.95,.75,3.0);arch(-3.65,.12,2.4);
  // ---- cab: tall and flat-fronted, armoured, the lower half leaning out to a blunt nose
  m.extrude([[3.0,1.44],[3.0,2.2],[5.3,2.2],[5.62,1.9],[5.6,1.46]],-1.42,1.42,L?0:.05,c,CAM);
  m.extrude([[5.0,1.0],[5.0,1.5],[5.58,1.5],[5.52,1.0]],-1.2,1.2,L?0:.03,c,CAM);
  cabin(k,{mt:29,cab:[[3.6,2.17],[3.6,2.9],[4.9,2.9],[5.3,2.17]],cw:1.34,col:c,rear:false,seat:SEATS.nuke,posts:[4.62]});
  B(-1.36,2.17,2.98,1.36,2.94,3.62,c,{...CAM,bv:L?0:.03});B(-1.4,2.9,2.95,1.4,3.05,4.98,c,{...CAM,bv:L?0:.05});B(-1.3,3.03,3.1,1.3,3.1,4.8,c,{...CAM,bv:L?0:.03});
  // windscreen frame and the post in its middle
  m.extrude([[5.29,2.17],[4.89,2.9],[4.97,2.92],[5.38,2.17]],-.055,.055,0,c,CAM);for(const s of[-1,1])m.extrude([[5.28,2.17],[4.88,2.9],[4.95,2.92],[5.36,2.17]],Math.min(s*1.27,s*1.37),Math.max(s*1.27,s*1.37),0,c,CAM);if(!L)for(const s of[-1,1]){rod(k,[[s*.98,2.2,5.33],[s*.5,2.55,5.15]],.011,NKB,12);rod(k,[[s*.3,2.2,5.33],[s*.3,2.3,5.29],[s*.68,2.42,5.22]],.009,NKB,13)}
  // grille, brow, lamps and bumper
  B(-.78,1.52,5.58,.78,1.86,5.64,0x0f1211,{mt:12});if(!L)for(let i=0;i<5;i++)B(-.78,1.54+i*.068,5.62,.78,1.57+i*.068,5.665,NKD);
  B(-1.45,.84,5.35,1.45,1.3,5.78,c,{...CAM,bv:L?0:.05});for(const s of[-1,1]){B(s*1.1-.24,.93,5.77,s*1.1+.24,1.2,5.795,0x111413,{mt:12});m.tube([[s*1.2,1.065,5.78],[s*1.2,1.065,5.815]],.085,L?8:18,0xfff0c8,{lit:0,cap:.3});m.tube([[s*.98,1.065,5.78],[s*.98,1.065,5.81]],.07,L?8:16,0xd5dcda,{mt:0,cap:.3});B(s*1.41-.03,1.12,5.4,s*1.41+.05,1.2,5.6,0xe08a28,{mt:0});if(!L){rod(k,[[s*.52,1.0,5.77],[s*.52,.97,5.93],[s*.4,.97,5.93],[s*.4,1.0,5.77]],.028,0x3a3f3c);rod(k,[[s*.6,1.24,5.78],[s*.3,1.13,5.83],[0,1.1,5.84]],.022,0x8b8f8a);rod(k,[[s*.6,1.2,5.78],[s*.3,1.07,5.83],[0,1.04,5.84]],.022,0x7d817c)}}
  // doors with their steps, handles and mirrors
  for(const s of[-1,1]){if(!L){for(const z of[3.66,4.98])B(s*1.42-.006,1.5,z-.009,s*1.42+.007,2.18,z+.009,0x14171a);B(s*1.42-.006,1.5,3.66,s*1.42+.007,1.515,4.98,0x14171a);rod(k,[[s*1.43,2.02,3.8],[s*1.47,2.02,3.83],[s*1.47,2.02,3.99]],.014,STEEL);for(const y of[1.68,2.05])m.tube([[s*1.43,y-.06,5.0],[s*1.43,y+.06,5.0]],.022,6,NKD,{mt:0,cap:.2});rod(k,[[s*1.44,1.6,3.55],[s*1.5,1.62,3.55],[s*1.5,2.75,3.55],[s*1.38,2.8,3.55]],.016,NKB)}
    B(s*1.36-.13,.52,4.86,s*1.36+.12,.57,5.32,NKB,{mt:4});B(s*1.36-.1,.86,4.96,s*1.36+.12,.9,5.32,NKB,{mt:4});if(!L)for(const z of[4.9,5.28])rod(k,[[s*1.4,.54,z],[s*1.38,1.1,z+.02]],.018,NKB);
    rod(k,[[s*1.36,2.85,5.0],[s*1.66,2.8,5.26],[s*1.66,2.25,5.26],[s*1.42,2.14,5.2]],.017,NKB);B(s*1.66-.12,2.3,5.22,s*1.66+.12,2.76,5.27,NKB,{mt:12,bv:L?0:.02});B(s*1.66-.1,2.32,5.212,s*1.66+.1,2.74,5.222,0x9fb6c0,{mt:4})}
  // on the roof: marker lamps, search lamp, hatch, aerial
  if(!L){for(const x of[-.3,0,.3])m.blob([x,3.07,4.96],[.05,.03,.04],1,0,0xe08a28,{mt:0});m.tube([[0,3.08,3.9],[0,3.13,3.9]],.33,18,c,{...CAM,cap:.1});rod(k,[[-1.05,3.08,3.3],[-1.1,4.6,3.15]],.012,NKB)}rod(k,[[1.08,3.08,4.55],[1.08,3.2,4.55]],.022,NKB);m.tube([[1.08,3.27,4.46],[1.08,3.27,4.62]],[.06,.11],L?8:14,NKB,{mt:0,cap:.2});m.tube([[1.08,3.27,4.62],[1.08,3.27,4.635]],.095,L?8:14,0xe8e4d2,{mt:0,cap:.3});
  // ---- behind the cab: spare wheel, machinery box, tube rack
  B(-1.4,1.44,1.62,1.4,1.52,2.98,NKD);m.tube([[-.62,2.24,2.02],[-.62,2.24,2.1],[-.62,2.24,2.38],[-.62,2.24,2.46]],[.55,.64,.64,.55],L?10:28,0x262724,{mt:12,cap:.02});m.tube([[-.62,2.24,2.0],[-.62,2.24,2.03]],.36,L?8:20,0x3b3f33,{mt:GEL,cap:.1});m.tube([[-.62,2.24,2.45],[-.62,2.24,2.5]],.36,L?8:20,0x3b3f33,{mt:GEL,cap:.1});if(!L)for(let i=0;i<20;i++){const a=i/20*6.2832,C=Math.cos(a),S=Math.sin(a);m.tube([[-.62+C*.635,2.24+S*.635,2.09],[-.62+C*.635,2.24+S*.635,2.39]],.034,4,0x2b2c29,{mt:12,cap:0})}
  B(.1,1.5,1.78,1.36,2.72,2.72,c,{...CAM,bv:L?0:.03});if(!L){for(let i=0;i<6;i++)B(1.355,1.74+i*.1,1.95,1.375,1.79+i*.1,2.55,NKD);B(.2,1.56,1.765,1.26,2.64,1.785,NKD);B(.68,2.0,1.75,.8,2.05,1.77,STEEL,{mt:4})}
  for(const s of[-1,1]){rod(k,[[s*1.36,1.5,2.86],[s*1.36,3.0,2.86],[s*1.2,3.18,2.86],[0,3.18,2.86]],.032,NKB);rod(k,[[s*1.36,1.5,1.7],[s*1.36,2.75,1.7],[s*1.36,3.0,2.86]],.028,NKB)}
  // ---- load frame: deck, lockers between the wheels, fuel tank, tail
  B(-1.4,1.4,-4.5,1.4,1.47,1.62,NKD);for(const s of[-1,1]){B(s*1.37-.06,1.36,-4.5,s*1.37+.06,1.5,1.62,c,{bv:L?0:.01});B(s*1.12-.32,.72,-.02,s*1.12+.32,1.36,1.28,c,{...CAM,bv:L?0:.025});if(!L){for(const z of[.3,.96])B(s*1.44-.012,.78,z-.29,s*1.44+.014,1.3,z+.29,c,{...CAM,bv:.008});for(const z of[.3,.96])B(s*1.455-.01,1.02,z-.06,s*1.455+.016,1.06,z+.06,STEEL,{mt:4})}}
  m.tube([[1.1,1.02,-1.0],[1.1,1.02,-.1]],.3,L?10:20,c,{mt:GEL,cap:.12});if(!L)for(const z of[-.8,-.3])m.tube([[1.1,1.02,z-.03],[1.1,1.02,z+.03]],.312,20,NKB,{mt:4,cap:.02});for(const y of[.9,1.2])m.tube([[-1.12,y,-1.0],[-1.12,y,-.1]],.135,L?8:14,c,{mt:GEL,cap:.4});
  B(-1.3,.9,-4.62,1.3,1.38,-4.44,NKD);for(const s of[-1,1]){B(s*1.05-.18,1.02,-4.66,s*1.05+.18,1.16,-4.61,0x141716,{mt:12});m.tube([[s*1.14,1.09,-4.64],[s*1.14,1.09,-4.68]],.055,L?8:12,0xb02414,{mt:13,cap:.2});m.tube([[s*.98,1.09,-4.64],[s*.98,1.09,-4.68]],.05,L?8:12,0xe08a28,{mt:0,cap:.2});B(s*.24-.07,1.2,-4.78,s*.24+.07,1.66,-4.34,NKD,{mt:4,bv:L?0:.02});B(s*1.13-.3,.36,-4.44,s*1.13+.3,.95,-4.415,0x1d1f1e,{mt:12})}m.tube([[-.4,...NKH.slice(1)],[.4,...NKH.slice(1)]],.075,L?6:14,0x6b706a,{mt:4,cap:.1});
  // jacks that hold it steady when it fires
  for(const z of[-4.28,1.45])for(const s of[-1,1])m.tube([[s*1.32,.8,z],[s*1.32,1.42,z]],.085,L?6:12,c,{mt:GEL,cap:.1});part('mlj',q=>{for(const z of[-4.28,1.45])for(const s of[-1,1]){q.tube([[s*1.32,.6,z],[s*1.32,1.36,z]],.058,L?6:10,0x9ba19c,{mt:4,cap:.1});q.tube([[s*1.32,.54,z],[s*1.32,.6,z]],.17,L?8:16,NKD,{mt:4,cap:.1})}});
  // the ram: three tubes sliding out of each other
  for(let i=0;i<3;i++)part('mlr'+i,q=>{for(const s of[-1,1])q.tube([[s*.2,0,.04],[s*.2,0,-1.26]],[.125,.098,.072][i],L?6:14,i?i>1?0xc3cbd0:0x8f9aa2:NKD,{mt:4,cap:.1})});
  // ---- the frame that carries the tubes
  part('mlt',q=>{const Q=(a,b,d,e,f,g,h=NKD)=>q.box(a,b,d,e,f,g,h,{mt:GEL,bv:0});for(const y of[1.5,2.53,3.5])for(const s of[-1,1])Q(s*.06-.045,y-.05,-5.3,s*.06+.045,y+.05,1.2);Q(-.1,1.46,-5.5,.1,3.56,-5.32);for(const z of[-4.7,-3.0,-1.2,.6])Q(-.05,1.46,z-.06,.05,3.56,z+.06);
    for(const z of[-4.5,-2.1,.3]){Q(-1.02,2.48,z-.09,1.02,2.58,z+.09);for(const s of[-1,1]){Q(s*1.07-.03,1.7,z-.08,s*1.07+.03,3.36,z+.08);if(!L)Q(s*1.09-.03,2.42,z-.13,s*1.09+.045,2.64,z+.13,NKB)}}
    if(!L)for(const s of[-1,1])q.tube([[s*.13,2.53,-5.1],[s*.13,2.53,1.0]],.022,6,NKB,{mt:12,cap:0});
    // four tubes: ribs, bands, a flat plate at the tail
    NKTUBE.forEach(([x,y],i)=>{const n=26,T=i%2?NKT:shade(NKT,.96);q.tube([[x,y,-5.86],[x,y,1.42]],.485,n,T,{mt:29,cap:.02});q.tube([[x,y,-5.96],[x,y,-5.93],[x,y,-5.84]],[.2,.36,.47],n,shade(NKT,.85),{mt:GEL,cap:.05});for(const z of L?[-5.6,-2.2,1.25]:[-5.72,-4.95,-3.9,-2.85,-1.8,-.75,.3,1.0])q.tube([[x,y,z-.045],[x,y,z-.03],[x,y,z+.03],[x,y,z+.045]],[.49,.518,.518,.49],n,shade(T,.9),{mt:GEL,cap:0});q.tube([[x,y,1.3],[x,y,1.47]],.525,n,shade(T,.85),{mt:GEL,cap:.02});
      // the dark mouth, seen once its lid has flown off
      q.tube([[x,y,1.46],[x,y,1.475]],.44,n,0x0b0c0c,{mt:12,cap:.02});
      if(!L){for(const s of[-1,1]){const u=Math.sign(x);if(s===u)q.box(x+u*.47,y-.05,-4.6,x+u*.515,y+.05,.8,NKD,{mt:GEL,bv:0})}for(const z of[-3.4,-.2])q.box(x-.09,y+.47,z-.16,x+.09,y+.53,z+.16,NKD,{mt:4,bv:.01})}})});
  NKTUBE.forEach(([x,y],i)=>part('mlc'+i,q=>{q.tube([[x,y,1.44],[x,y,1.52],[x,y,1.6],[x,y,1.66],[x,y,1.69]],[.5,.485,.4,.24,.04],26,shade(NKT,1.04),{mt:29,cap:.02});if(!L)for(let j=0;j<8;j++){const a=j*.7854;q.box(x+Math.cos(a)*.505-.03,y+Math.sin(a)*.505-.03,1.4,x+Math.cos(a)*.505+.03,y+Math.sin(a)*.505+.03,1.5,NKB,{mt:4,bv:0})}}));
  // ---- what it is solid with
  k.col(-1.45,0,-4.6,1.45,1.0,5.75,1);k.col(-1.44,1.0,-4.6,1.44,1.5,5.75);k.col(-1.42,1.5,2.98,1.42,2.2,5.55,5);k.col(-1.38,2.2,2.95,1.38,3.08,5.0,3);k.col(-1.3,1.5,1.75,1.4,2.9,2.86);if(up){k.col(-1.1,.1,-7.0,1.1,7.8,-4.7)}else k.col(-1.1,1.5,-5.9,1.1,3.6,1.66)}
SEATS.nuke=SEATS.nukeup=[.62,1.95,4.42];
def('nuke','Nuclear missile truck',5,k=>missileTruck(k,0));def('nukeup','Nuclear truck, tubes up',5,k=>missileTruck(k,1));
for(const id of['nuke','nukeup'])Object.assign(TYPES[id],{hull:{W:1.46,L:5.18,z:.57},silo:1,rig:'nuke'});
// while it moves both are the same truck
Object.defineProperty(TYPES.nukeup,'mv',{enumerable:false,configurable:true,get(){return moving('nuke')},set(){}});
