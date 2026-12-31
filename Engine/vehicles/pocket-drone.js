"use strict";
// POCKET DRONE: a tiny helicopter that fits in a hand. Grey body with a round belly, black nose with two cameras, a
// two-bladed rotor and a long thin tail. Drawn in real metres. How it flies is in human-player/pocket-drone.js

const NDG=0x74797a,NDL=0x8a8f90,NDB=0x17191b;
function nanoBody(m){const G={mt:GEL},B=(a,b,c,d,e,f,q=NDG,o={})=>m.box(a,b,c,d,e,f,q,{mt:GEL,bv:0,...o});
  // body and the belly under it, a black band between them
  m.tube([[0,.0045,-.05],[0,.005,-.036],[0,.005,-.012],[0,.004,.014],[0,.0035,.04]],[[.0058,.0055],[.0092,.0085],[.0142,.0122],[.0158,.0138],[.0152,.0135]],20,NDG,{...G,cap:.1});
  m.tube([[0,-.0055,-.04],[0,-.0085,-.026],[0,-.0112,-.004],[0,-.0118,.018],[0,-.0095,.043]],[[.0028,.002],[.0088,.0058],[.0134,.0092],[.0142,.0098],[.0128,.0088]],20,NDL,{...G,cap:.2});
  for(const s of[-1,1]){m.extrude([[-.022,-.0045],[-.004,-.0065],[.041,-.0062],[.041,.0005],[-.004,-.0018]],s>0?.0132:-.0163,s>0?.0163:-.0132,.0006,NDB,G);
    // panel steps and screws
    B(s*.0148-.0014,.0062,.004,s*.0148+.0014,.0112,.0135,0x5d6263);for(const z of[-.014,.02,.033])m.tube([[s*.0146,.0072,z],[s*.0163,.0076,z]],.0009,6,0x2c3032,{mt:4,cap:.1})}
  // nose: a faceted black block that leans back at the top
  m.extrude([[.034,-.0142],[.034,.0172],[.049,.0166],[.0625,.0088],[.0655,-.0092],[.0588,-.0158]],-.0162,.0162,.0022,NDB,G);
  B(-.0088,-.0112,.0632,.0088,.0086,.0652,0x0b0c0d,{mt:12});for(const[y,r,x]of[[.0042,.0036,.0022],[-.0052,.0048,-.0008]]){m.tube([[x,y,.063],[x,y,.0672]],r,16,0x33383b,{mt:4,cap:0});m.tube([[x,y,.0662],[x,y,.0668]],r*.72,14,0x1b2440,{mt:7,cap:.4})}
  m.box(-.0028,.0098,.0605,.0028,.0112,.0625,0xffb52e,{lit:0,bv:0});
  // mast, and the tail with its little gearbox
  m.cone(0,0,.0165,.0085,.0205,.0055,16,NDG,G);m.tube([[0,.02,0],[0,.0285,0]],.002,8,0x9aa0a2,{mt:4,cap:.1});
  m.tube([[0,.005,-.046],[0,.0058,-.078],[0,.0066,-.113]],[[.0056,.0055],[.0042,.0044],[.0032,.0036]],12,NDG,{...G,cap:.1});B(-.0045,.0036,-.071,.0045,.0095,-.0635,0x9fb4b8);
  m.tube([[-.0045,.0066,-.1165],[.0045,.0066,-.1165]],.0056,14,NDB,{mt:12,cap:.2});rod({m},[[0,-.006,-.036],[-.0005,-.03,-.041],[.0005,-.058,-.0395]],.0005,NDB,12)}
// the rotor turns round y, the tail rotor round x
function nanoRotor(m){const Y=.027;m.tube([[0,Y-.0012,0],[0,Y+.0042,0]],[.0052,.0042],12,0x2a2d2f,{mt:4,cap:.2});m.box(-.0028,Y-.001,-.0165,.0028,Y+.0022,.0165,NDB,{mt:4,bv:0});for(const s of[-1,1]){m.tube([[-.0095*s,Y+.0008,0],[.0002,Y+.0008,0]],.0011,6,0x4a4e50,{mt:4,cap:.1});m.blob([-.0108*s,Y+.0008,0],[.0024,.0024,.0024],1,0,0x5a5e60,{mt:4});
    // carbon blade: wide in the middle, a slight twist, with a small weight near its tip
    const E=[[.014,.0036,.0012],[.026,.0068,.0017],[.044,.0074,.0013],[.057,.0064,.0008],[.061,.0032,.0005]];m.mt=12;for(let i=0;i<4;i++){const[a,w,t]=E[i],[b,v,u]=E[i+1],P=(r,q,h,k)=>[k*q,Y+h*k+.0006,s*r];for(const e of[.0004,-.0004])m.quad(P(a,-w,t*s,1).map((x,j)=>j===1?x+e:x),P(a,w,t*s,1).map((x,j)=>j===1?x+e-t*2*s:x),P(b,v,u*s,1).map((x,j)=>j===1?x+e-u*2*s:x),P(b,-v,u*s,1).map((x,j)=>j===1?x+e:x),0x24272a,[0,Y-e*900,s*.04])}
    m.blob([.0058,Y+.0004,s*.05],[.0014,.0014,.0018],1,0,0x3a3e40,{mt:4})}}
function nanoTail(m){m.tube([[.0045,.0066,-.1165],[.0068,.0066,-.1165]],.0018,8,0x4a4e50,{mt:4,cap:.2});for(const s of[-1,1])m.extrude([[-.0012,s*.001],[.0012,s*.001],[.0028,s*.012],[.0014,s*.0215],[-.0022,s*.0215],[-.0028,s*.012]].map(([a,b])=>[-.1165+a,.0066+b]),.0056,.0064,0,0x24272a,{mt:12})}
