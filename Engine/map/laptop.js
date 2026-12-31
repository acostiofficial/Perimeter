"use strict";
// MILITARY COMPUTER: a rugged laptop, open and running, for objectives of the kind "Take". Its screen looks along +z

function laptopMesh(m){const C=0x666a50,D=0x4b4f3b,K=0x191b1b,G=128,B=(x0,y0,z0,x1,y1,z1,c,o={})=>m.box(x0,y0,z0,x1,y1,z1,c,{mt:G,bv:0,...o}),knob=(x,y,z,r,l,c=K)=>m.tube([[x,y,z],[x,y,z+l]],r,10,c,{mt:MT.POLY,cap:.25});
  // the case: a thick lower half with cooling slits, feet and a raised rim round the keys
  B(-.262,.012,-.205,.262,.092,.205,C,{bv:.010});B(-.258,.052,-.2065,.258,.056,.2065,D);for(const x of[-.2,.2])for(const z of[-.15,.15])m.cone(x,z,0,.018,.014,.018,10,K,{mt:MT.POLY});for(const s of[-1,1])for(let i=0;i<13;i++)B(s*.262-.0015,.022,-.182+i*.0135,s*.262+.0015,.078,-.1755+i*.0135,0x20221b);
  B(-.236,.0915,-.092,.236,.0945,.142,D,{bv:.002});B(-.226,.094,-.082,.226,.0955,.112,0x101212,{mt:MT.POLY});
  // keys: six rows, a long bar in front, a red pointing stick, two buttons
  const w=.0300;for(let r=0;r<6;r++){const z=-.0745+r*.0305,n=r===5?3:14;if(r<5)for(let i=0;i<n;i++){const x=-.2145+i*w+(r%2?.006:0);if(x+w>.222)continue;B(x+.0015,.0955,z,x+w-.0015,.1022,z+(r?.0265:.019),0x232526,{mt:MT.POLY,tx:.0022,tf:.002,tb:.002})}else for(const[a,b]of[[-.2145,-.128],[-.125,.068],[.071,.2175]])if(a===-.125)B(a,.0955,z,b,.1022,z+.0265,0x232526,{mt:MT.POLY,tx:.0022,tf:.002,tb:.002});else for(let i=0;i<Math.round((b-a)/w);i++)B(a+i*w+.0015,.0955,z,a+i*w+w-.0015,.1022,z+.0265,0x232526,{mt:MT.POLY,tx:.0022,tf:.002,tb:.002})}
  m.cone(.012,-.0005,.1015,.0042,.1065,.0036,8,0xa82a1e,{mt:MT.POLY});B(-.052,.0945,.119,-.004,.0985,.134,K,{mt:MT.POLY});B(.000,.0945,.119,.048,.0985,.134,K,{mt:MT.POLY});
  // status lights and a warning label
  for(let i=0;i<3;i++)B(.150+i*.018,.0925,.158,.158+i*.018,.0945,.163,i?0x4dff7a:0xffb03a,{lit:0});B(-.232,.0918,-.142,-.180,.0932,-.112,0xd6c23a);B(-.232,.0920,-.142,-.216,.0934,-.112,0xc04a22);
  // front: latch in the middle, two hinged clasps, knobs; a folding handle on the left side
  B(-.026,.030,.204,.026,.084,.214,D,{bv:.004});m.tube([[0,.052,.212],[0,.052,.226]],[.026,.023],18,K,{mt:MT.POLY,cap:.15});B(-.014,.060,.212,.014,.100,.222,K,{mt:MT.POLY,bv:.004});for(const s of[-1,1]){const x=s*.158;B(x-.026,.020,.204,x+.026,.040,.216,K,{mt:4,bv:.003});B(x-.020,.044,.204,x+.020,.062,.214,K,{mt:4,bv:.003});m.tube([[x-.028,.041,.213],[x+.028,.041,.213]],.0055,8,0x2c2f2f,{mt:4,cap:.2});knob(x+s*.012,.053,.213,.007,.009);knob(s*.078,.070,.204,.0085,.010);knob(s*.236,.064,.204,.0085,.010)}
  m.tube([[-.264,.060,-.052],[-.284,.052,-.052],[-.286,.030,-.050],[-.286,.030,.050],[-.284,.052,.052],[-.264,.060,.052]],.006,8,C,{mt:4,cap:.3});for(const z of[-.052,.052])B(-.272,.046,z-.012,-.260,.074,z+.012,D,{bv:.002});
  // ---- the lid leans back. L turns (across, up the lid, towards you) into a place in space
  const a=.30,u=[Math.cos(a),-Math.sin(a)],n=[Math.sin(a),Math.cos(a)],y0=.104,z0=-.168,Q=(v,d)=>[z0+v*u[1]+d*n[1],y0+v*u[0]+d*n[0]],slab=(x0,x1,v0,v1,d0,d1,c,bv=0,mt=G,lit=1)=>{const q=[Q(v0,d0),Q(v1,d0),Q(v1,d1),Q(v0,d1)];if(bv)m.extrude(q,x0,x1,bv,c,{mt});else{m.mt=mt;const P=(x,i)=>[x,q[i][1],q[i][0]],k=[(x0+x1)/2,(q[0][1]+q[2][1])/2,(q[0][0]+q[2][0])/2];for(let i=0;i<4;i++){const j=(i+1)%4;m.quad(P(x0,i),P(x1,i),P(x1,j),P(x0,j),c,k,lit)}for(const x of[x0,x1])m.quad(P(x,0),P(x,1),P(x,2),P(x,3),c,k,lit)}};
  for(const s of[-1,1])m.tube([[s*.236,y0,z0+.002],[s*.120,y0,z0+.002]],.020,14,C,{mt:G,cap:.1});m.tube([[-.118,y0-.002,z0],[.118,y0-.002,z0]],.012,10,D,{mt:G,cap:.1});
  slab(-.262,.262,.008,.372,-.016,.012,C,.007);slab(-.252,.252,.020,.362,-.022,-.014,D,.004);for(const v of[.09,.19,.29])slab(-.215,.215,v-.004,v+.004,-.0245,-.021,C,0);
  // the frame stands proud of the glass
  slab(-.262,-.226,.008,.372,.010,.020,C,.003);slab(.226,.262,.008,.372,.010,.020,C,.003);slab(-.228,.228,.342,.372,.010,.020,C,.003);slab(-.228,.228,.008,.056,.010,.020,C,.003);slab(-.034,.034,.022,.042,.019,.022,D,.001);slab(-.016,.016,.366,.378,.004,.016,D,.002);
  const nail=(x,v)=>{const p=Q(v,.0195),q=Q(v,.0225);m.tube([[x,p[1],p[0]],[x,q[1],q[0]]],.0036,6,K,{mt:MT.POLY,cap:.2})};for(let i=0;i<5;i++)for(const s of[-1,1])nail(s*.245,.03+i*.081);for(let i=0;i<5;i++){nail(-.165+i*.0825,.358);if(i!==2)nail(-.165+i*.0825,.016)}
  // the picture: a map with height lines, a sweep, and a column of text
  slab(-.227,.227,.055,.343,.010,.0125,0x05070a,0,MT.POLY);const S=(x0,x1,v0,v1,c,d=.0132)=>slab(x0,x1,v0,v1,d,d+.0004,c,0,0,0);S(-.216,.216,.064,.334,0x061a2c,.0128);S(-.216,.216,.316,.334,0x0d3c58);S(-.208,-.110,.322,.328,0x5fb4d6,.0137);for(let i=0;i<3;i++)S(.150+i*.02,.162+i*.02,.321,.329,[0x3f8fae,0x3f8fae,0xb0602a][i],.0137);
  const c=[-.078,.190],line=(p,q,w,col)=>{const A=Q(p[1],.0138),E=Q(q[1],.0138);m.tube([[p[0],A[1],A[0]],[q[0],E[1],E[0]]],w,3,col,{mt:0,lit:0,cap:0})};for(const[r,wb,k]of[[.108,.10,0],[.080,.16,1],[.053,.22,2],[.028,.18,3]])for(let i=0;i<22;i++){const f=j=>{const t=j/22*6.2832,R=r*(1+wb*Math.sin(t*3+k)*.6+wb*.5*Math.cos(t*2-k*2));return[c[0]+Math.cos(t)*R*1.12,c[1]+Math.sin(t)*R]};line(f(i),f(i+1),.0009,k===3?0x3fae88:0x1f6a6e)}
  line([-.206,.190],[.050,.190],.0006,0x174a5e);line([c[0],.074],[c[0],.306],.0006,0x174a5e);line(c,[c[0]+.082,c[1]+.074],.0014,0x7dffc4);for(const[x,v]of[[-.02,.236],[-.130,.150],[-.108,.262]])S(x-.004,x+.004,v-.004,v+.004,0xff5a2c,.0142);S(.064,.066,.074,.306,0x14506a);for(let i=0;i<11;i++){const l=.05+.075*((i*37%11)/11);S(.076,.076+l,.290-i*.0195,.2965-i*.0195,i===4?0xc9a63a:0x3f9f78)}}
const TAKES=[['laptop','Military computer'],['papers','Documents']];
const LIES=new Set(['objective','medkit','ammo','vest','weapon']);
const itemOf=o=>TAKES.some(t=>t[0]===o.item)?o.item:'laptop';
// what stands for an objective in the 3D view
const propOf=(X,o)=>X[o.kind==='take'&&itemOf(o)==='laptop'?'laptop':o.kind];
