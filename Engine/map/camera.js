"use strict";
// SECURITY CAMERA: how it looks. A steel post with a pan motor, and a weatherproof camera head with a sun shield,
// a dark front glass, the lens, a ring of infrared diodes and one small status light. What it does: computer/cameras.js

const CAMS=1.3;                                       // size of the head: a little larger than life, so that you can spot it
const CAMW=0xd2d4cd,CAMD=0x23282a;
// the head turns round the joint at 0,0,0 and looks along z
function cameraHead(m){const Y=.115,P=(a,r,z,k=1)=>[Math.cos(a)*r,Y+Math.sin(a)*r*k,z];
  m.blob([0,0,0],[.032,.032,.032],1,0,CAMD,{mt:4});m.tube([[0,0,0],[0,.055,0]],.022,10,CAMD,{mt:4,cap:.2});m.box(-.035,.036,-.07,.035,.05,.07,CAMD,{mt:4,bv:.004});
  // housing with its front ring and back cover
  m.tube([[0,Y,-.2],[0,Y,-.185],[0,Y,.19]],[[.062,.058],[.071,.067],[.071,.067]],22,CAMW,{mt:GEL,sq:.22,cap:.3});m.tube([[0,Y,.186],[0,Y,.215]],[[.076,.072],[.074,.07]],22,CAMD,{mt:GEL,sq:.22,cap:.05});m.tube([[0,Y,-.13],[0,Y,-.138]],[[.0725,.0685],[.0725,.0685]],22,0x8d918c,{mt:GEL,sq:.22,cap:0});
  // glass, lens, diodes
  m.tube([[0,Y,.214],[0,Y,.2165]],.062,22,0x0b0e11,{mt:7,cap:.02});m.tube([[0,Y,.214],[0,Y,.228]],[.031,.028],18,0x3a4044,{mt:4,cap:.05});m.blob([0,Y,.222],[.022,.022,.012],2,0,0x14233a,{mt:7});m.blob([-.008,Y+.009,.232],[.004,.004,.002],1,0,0x9fb8d8,{mt:7});
  if(!Mesh.lod)for(let i=0;i<12;i++){const a=i*.5236+.2618;m.tube([P(a,.047,.216),P(a,.047,.219)],.0062,8,0x471315,{mt:7,cap:.2})}
  m.tube([[0,Y-.0565,.214],[0,Y-.0565,.2185]],.0085,10,0x3b4144,{mt:4,cap:.1});
  // sun shield: a thin curved sheet over the top, longer in front
  const n=9,A=i=>-.12+i/n*3.3816,o=[[-.205,.088],[.285,.088]],q=(i,e,r)=>P(A(i),r,o[e][0],.97);for(let i=0;i<n;i++){m.mt=GEL;m.quad(q(i,0,.088),q(i,1,.088),q(i+1,1,.088),q(i+1,0,.088),CAMW,[0,Y,.04]);const c=P(A(i+.5),.3,.04);m.quad(q(i,0,.084),q(i,1,.084),q(i+1,1,.084),q(i+1,0,.084),0x7d817b,c);for(const e of[0,1])m.quad(q(i,e,.084),q(i,e,.088),q(i+1,e,.088),q(i+1,e,.084),CAMW,[0,Y,e?-9:9])}
  // cable out of the back, down to the motor
  m.tube([[0,Y-.01,-.195],[0,Y-.01,-.222]],.014,10,CAMD,{mt:4,cap:.2});m.tube([[0,Y-.01,-.22],[0,Y-.035,-.262],[0,Y-.1,-.255],[0,Y-.17,-.17],[0,Y-.2,-.06]],.0075,6,0x15181a,{mt:GEL,cap:.1});for(let i=0;i<m.f.length;i+=8)for(let j=0;j<3;j++)m.f[i+j]*=CAMS}
// the status light, in front below the lens and small at the back beside the cable
const CAMLED=[[0,.0585,.2185],[.034,.128,-.2015]].map(p=>p.map(v=>v*CAMS));
function cameraLed(m,c){for(const p of CAMLED)m.blob(p,[.0085,.0085,.006],1,0,c,{lit:0})}
def('camera','Security camera',4,k=>{const m=k.m,G=0x6f7678;
  m.tube([[0,-1,0],[0,.02,0],[0,2.2,0],[0,3.86,0]],[.052,.052,.047,.042],14,G,{mt:4,cap:.1});k.b(-.15,-.4,-.15,.15,.018,.15,0x5c6264,{f:0});if(!Mesh.lod)for(const x of[-.11,.11])for(const z of[-.11,.11])m.cone(x,z,.018,.018,.04,.016,6,0x8b9092,{mt:4});
  // pan motor on top, junction box with its pipe
  m.tube([[0,3.84,0],[0,3.855,0],[0,3.955,0],[0,3.975,0]],[.05,.062,.062,.045],18,CAMD,{mt:GEL,cap:.2});m.tube([[0,3.97,0],[0,4.03,0]],.024,10,0x7d8385,{mt:4,cap:.1});
  k.b(-.095,2.55,-.135,.095,2.85,-.045,0xa9ada8,{f:0,mt:GEL});if(!Mesh.lod){k.b(-.08,2.565,-.14,.08,2.835,-.134,0x9a9e99,{f:0,bv:0,mt:GEL});for(const y of[2.5,2.9])m.tube([[0,y-.015,0],[0,y+.015,0]],.054,14,0x8b9092,{mt:4,cap:0})}
  m.tube([[0,2.85,-.09],[0,3.2,-.085],[0,3.72,-.075],[0,3.86,-.055]],.011,7,0x2a2e30,{mt:4,cap:.1});k.col(-.06,0,-.06,.06,3.86,.06,1);k.col(-.25,3.6,-.25,.25,4.35,.35,4)},{kind:'cam'});
