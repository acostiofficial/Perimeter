"use strict";
// KAMIKAZE DRONE: a grey delta wing with a pushing propeller, lying on its launch rail. One item in the Build tray.
// How it flies is in human-player/drone-flight.js, what you see on its screen in interface/drone-screen.js

const DRG=0x9ba09b,DRD=0x828783,DRB=0x1b1e20,DRR=0x4a5440;
// where the drone lies on the rail
const DRONE_AT=[0,1.36,.12],DRONE_UP=.2;
// put a finished mesh into another one, moved by M
function meshInto(m,q,M){const f=q.f;for(let i=0;i<f.length;i+=8){const a=f[i],b=f[i+1],c=f[i+2],d=f[i+3],e=f[i+4],g=f[i+5];for(let j=0;j<3;j++){f[i+j]=M[j]*a+M[4+j]*b+M[8+j]*c+M[12+j];f[i+3+j]=M[j]*d+M[4+j]*e+M[8+j]*g}}for(const v of f)m.f.push(v);for(const v of q.c)m.c.push(v);m.n+=q.n}
function droneBody(m){const L=Mesh.lod,k={m},G={mt:GEL},B=(a,b,c,d,e,f,q=DRG)=>m.box(a,b,c,d,e,f,q,{mt:GEL,bv:0});
  // body: a long nose, then a ridge that runs into the wing
  m.tube([[0,0,-1.32],[0,.005,-1.2],[0,.015,-.4],[0,.02,.35],[0,.02,.74]],[[.12,.1],[.17,.14],[.19,.17],[.19,.18],[.185,.185]],L?10:26,DRG,{...G,cap:.1});m.tube([[0,.02,.72],[0,.02,.79]],.19,L?10:26,DRB,{...G,cap:0});m.tube([[0,.02,.78],[0,.02,1.15],[0,.02,1.42],[0,.02,1.6],[0,.02,1.7],[0,.02,1.735]],[.187,.182,.155,.11,.06,.008],L?10:26,shade(DRG,1.04),{...G,cap:0});
  // wing: a flat diamond section, thick at the body, with a blunt leading edge
  for(const s of[-1,1]){const P=(x,y,z)=>[s*x,y,z],LE=[P(.1,.02,.80),P(1.25,.0,-.88)],TE=[P(.1,.02,-1.3),P(1.25,.0,-1.3)],up=[P(.1,.135,.1),P(1.25,.022,-1.02)],dn=[P(.1,-.105,.1),P(1.25,-.02,-1.02)],o=P(.5,0,-.7);m.mt=GEL;for(const[e,q]of[[up,DRG],[dn,shade(DRG,.93)]]){m.quad(LE[0],LE[1],e[1],e[0],q,o);m.quad(e[0],e[1],TE[1],TE[0],q,o)}
    // elevons with their hinges and push rods
    for(const[a,b]of[[.2,.72],[.74,1.2]]){m.mt=GEL;m.box(Math.min(s*a,s*b),-.012,-1.45,Math.max(s*a,s*b),.018,-1.31,DRD,{...G,bv:0});if(!L){const x=(a+b)/2;rod(k,[P(x,.035,-1.12),P(x,.06,-1.28),P(x,.03,-1.38)],.006,0x3a3f42,4);m.box(s*x-.018,.012,-1.16,s*x+.018,.05,-1.08,0x3a3f42,{mt:4,bv:0})}}
    // wing tips: fins above and below, swept back
    m.extrude([[-.86,.02],[-1.12,.36],[-1.46,.36],[-1.52,.02],[-1.46,-.3],[-1.2,-.3]],s*1.262-.012,s*1.262+.012,0,shade(DRG,.96),G);
    // panel lines, rivets, the plate with four round antennas
    if(!L){const top=(x,z)=>{const u=(x-.1)/1.15,a=lerp(.1,-1.02,u),y=lerp(.135,.022,u),te=-1.3;return z<a?lerp(y,lerp(.02,0,u),(a-z)/(a-te)):lerp(y,lerp(.02,0,u),(z-a)/(lerp(.8,-.88,u)-a))},ln=(Q)=>{for(let i=0;i<Q.length;i++){const[a,b]=Q[i],[c,d]=Q[(i+1)%Q.length];rod(k,[P(a,top(a,b)+.0015,b),P(c,top(c,d)+.0015,d)],.0035,0x5f6562,0)}};ln([[.32,-.42],[.46,-.42],[.5,-.78],[.32,-.78]]);ln([[.32,-.94],[.68,-.94],[.68,-1.22],[.32,-1.22]]);ln([[.8,-.98],[1.12,-.98],[1.12,-1.22],[.8,-1.22]]);rod(k,[P(.74,top(.74,-.16)+.001,-.16),P(.74,top(.74,-1.29)+.001,-1.29)],.0035,0x5f6562,0);rod(k,[P(s>0?.72:.66,.0,-.12),P(s>0?.72:.66,.0,.3)],.006,DRB,4)}}
  if(!L){m.box(-.62,.082,-.9,-.44,.092,-.72,shade(DRG,1.1),{...G,bv:0});for(const x of[-.575,-.485])for(const z of[-.855,-.765])m.cone(x,z,.09,.032,.112,.022,12,shade(DRG,1.16),G);for(const[a,b]of[[.5,.12],[-.3,-.62],[-.7,-1.1]])rod(k,[[-.07,.2,a],[.07,.2,a],[.07,.19,b],[-.07,.19,b],[-.07,.2,a]],.0035,0x5f6562,0);m.blob([0,-.17,.42],[.07,.06,.09],2,0,DRB,{mt:7})}
  // engine: four cylinders with fins behind the wing, the hub of the propeller
  m.tube([[0,.02,-1.28],[0,.02,-1.36],[0,.02,-1.58]],[.1,.085,.06],L?8:16,0x4d5356,{mt:4,cap:.2});for(const s of[-1,1])for(const z of[-1.39,-1.5]){m.tube([[s*.05,.02,z],[s*.2,.02,z]],.046,L?6:12,0x6b7276,{mt:4,cap:.2});if(!L){for(let i=0;i<5;i++)m.tube([[s*(.085+i*.022),.02,z],[s*(.092+i*.022),.02,z]],.058,12,0x8a9195,{mt:4,cap:0});m.tube([[s*.12,-.03,z],[s*.13,-.11,z-.02]],.018,6,0x5a3a28,{mt:4,cap:.2})}}}
function droneProp(m){m.tube([[0,.02,-1.58],[0,.02,-1.68],[0,.02,-1.73]],[.05,.048,.02],Mesh.lod?6:12,DRB,{mt:4,cap:.2});for(const s of[-1,1]){m.extrude([[-.012,.03],[.012,.03],[.016,.2],[.012,.44],[-.014,.44],[-.02,.2]].map(([a,b])=>[-1.65+a*1.2,.02+s*b]),-.03,.03,0,0x202325,{mt:12});m.box(-.028,Math.min(.02+s*.4,.02+s*.445),-1.668,.028,Math.max(.02+s*.4,.02+s*.445),-1.632,0xd8d9d2,{mt:GEL,bv:0})}}
// launch rail: a steel frame on four feet, two rails that rise to the front
function droneRack(k){const m=k.m,L=Mesh.lod,Y=z=>DRONE_AT[1]-.24+(z-DRONE_AT[2])*Math.tan(DRONE_UP),t=(P,r=.028,c=DRR)=>rod(k,P,r,c,GEL);for(const s of[-1,1]){t([[s*.3,Y(-1.7),-1.7],[s*.3,Y(1.7),1.7]],.04);for(const z of[-1.35,1.35]){t([[s*.3,Y(z),z],[s*.62,.05,z+Math.sign(z)*.12]],.032);m.tube([[s*.62,0,z+Math.sign(z)*.12],[s*.62,.05,z+Math.sign(z)*.12]],.1,L?8:14,0x343b2e,{mt:GEL,cap:.1})}t([[s*.5,.42,-1.4],[s*.5,.42+.1,1.42]],.022);t([[s*.42,.72,-1.38],[s*.4,Y(.2)-.05,.2],[s*.42,.95,1.39]],.02)}for(const z of[-1.6,-.6,.5,1.6])t([[-.3,Y(z),z],[.3,Y(z),z]],.026);for(const z of[-1.4,1.42])t([[-.58,.28,z],[.58,.28,z]],.024);
  // control box with a folding screen and its cable
  m.box(.62,.0,-.55,1.1,.34,-.1,0x4b5340,{mt:GEL,bv:L?0:.02});m.extrude([[-.52,.34],[-.5,.34],[-.62,.66],[-.64,.66]],.64,1.08,0,0x3b4234,{mt:GEL});m.mt=0;m.quad([.67,.37,-.518],[1.05,.37,-.518],[1.05,.63,-.612],[.67,.63,-.612],0x3f9c62,[.86,.5,-1],0);if(!L)rod(k,[[.64,.12,-.3],[.5,.03,-.2],[.4,.02,.1],[.32,.5,.2],[.28,Y(.2),.2]],.014,DRB,12);k.col(-.7,0,-1.6,.7,.95,1.6,1);k.col(.62,0,-.62,1.1,.62,-.1,1)}
def('drone','Kamikaze drone',5,k=>{droneRack(k);const q=new Mesh();droneBody(q);droneProp(q);
  // the small rocket under it that throws it off the rail
  q.tube([[0,-.2,-1.25],[0,-.2,-.5]],.062,Mesh.lod?8:14,0x5a3f2c,{mt:GEL,cap:.2});q.tube([[0,-.2,-1.34],[0,-.2,-1.24]],[.055,.035],Mesh.lod?8:14,DRB,{mt:4,cap:.1});meshInto(k.m,q,M4.pose(...DRONE_AT,0,DRONE_UP,0));k.col(-1.25,1.05,-1.4,1.25,1.75,1.85,6)},{uav:1});
