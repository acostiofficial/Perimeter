"use strict";
// JACKHAMMER: a 12-gauge automatic shotgun. Ten shells sit in a drum behind the grip, which turns by one shell with every shot.
// The empty shells stay in the drum and leave with it, so nothing is thrown out. mag: shells, gap: seconds between shots (.2 is 5 a second, .3 is 3.3),
// pel: pellets in a shell, sp: how wide they spread, rel: seconds to change the drum
GUNS.jack={name:'Jackhammer',mag:10,dmg:17,pel:9,sp:.038,gap:.2,noise:122,spread:.015,zoom:1.4,auto:1,rel:2.9,keep:1,kick:1.75,hip:[-.1,-.17,.3],ads:[0,-.1262,.21],vol:1.05,slow:.93};
SLOTS.splice(SLOTS.indexOf('shotgun')+1,0,'jack');
// JOL: its green. JB: height of the barrel, JD: height of the middle of the drum
const JOL=0x4b4e2f,JOD=0x3a3d25,JBK=0x232527,JB=.052,JD=-.007;
// a plate that stands along the gun, with holes in it. lo, hi: lower and upper edge at z; hole(z): [from, to] or nothing
function jackPlate(m,Z,w,lo,hi,hole,col){m.use(col,{mt:MT.GUN});const F=(a,b,c,d,n)=>m.face([a,b,c,d],[n,n,n,n],col);
  for(let i=0;i<Z.length-1;i++){const a=Z[i],b=Z[i+1],h=hole((a+b)/2)&&[hole(a),hole(b)].map((q,k)=>{const o=hole((a+b)/2),y=(o[0]+o[1])/2;return q||[y,y]}),L=[lo(a),lo(b)],H=[hi(a),hi(b)],S=h?[[L,[h[0][0],h[1][0]]],[[h[0][1],h[1][1]],H]]:[[L,H]];
    for(const s of[-1,1])for(const[p,q]of S)F([s*w,p[0],a],[s*w,p[1],b],[s*w,q[1],b],[s*w,q[0],a],[s,0,0]);
    const edge=(p,s)=>{const n=v3.norm([0,s*(b-a),-s*(p[1]-p[0])]);F([-w,p[0],a],[w,p[0],a],[w,p[1],b],[-w,p[1],b],n)};edge(H,1);if(h){edge([h[0][0],h[1][0]],1);edge([h[0][1],h[1][1]],-1)}}
  for(const[z,s]of[[Z[0],-1],[Z[Z.length-1],1]])if(hi(z)-lo(z)>.0005)F([-w,lo(z),z],[w,lo(z),z],[w,hi(z),z],[-w,hi(z),z],[0,0,s])}
// part of a round skin along the gun, from angle a0 to a1
function jackShell(m,r,z0,z1,a0,a1,y,col){m.use(col,{mt:MT.GUN});const n=Mesh.lod?8:26,P=(a,r,z)=>[Math.cos(a)*r,y+Math.sin(a)*r,z];for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n),N=(a,s)=>[Math.cos(a)*s,Math.sin(a)*s,0];for(const[q,s]of[[r,1],[r-.003,-1]])m.face([P(a,q,z0),P(b,q,z0),P(b,q,z1),P(a,q,z1)],[N(a,s),N(b,s),N(b,s),N(a,s)],col)}
  for(const[a,s]of[[a0,-1],[a1,1]]){const t=[-Math.sin(a)*s,Math.cos(a)*s,0];m.face([P(a,r,z0),P(a,r,z1),P(a,r-.003,z1),P(a,r-.003,z0)],[t,t,t,t],col)}}
// a tube whose front is cut at an angle: the muzzle
function jackMuzzle(m,z0,top,bot,r,ri,col){m.use(col,{mt:MT.GUN});const n=Mesh.lod?8:26,E=a=>(top+bot)/2+(top-bot)/2*Math.sin(a),P=(a,r,z)=>[Math.cos(a)*r,JB+Math.sin(a)*r,z],q=v3.norm([0,-(top-bot)/(2*r),1]);
  for(let i=0;i<n;i++){const a=i/n*6.28319,b=(i+1)/n*6.28319,N=(a,s)=>[Math.cos(a)*s,Math.sin(a)*s,0];m.face([P(a,r,z0),P(b,r,z0),P(b,r,E(b)),P(a,r,E(a))],[N(a,1),N(b,1),N(b,1),N(a,1)],col);m.face([P(a,ri,z0),P(b,ri,z0),P(b,ri,E(b)),P(a,ri,E(a))],[N(a,-1),N(b,-1),N(b,-1),N(a,-1)],0x121314);m.face([P(a,r,E(a)),P(b,r,E(b)),P(b,ri,E(b)),P(a,ri,E(a))],[q,q,q,q],0x3a3d40)}}
const jackRing=(m,x,y,z,r,ax,t=.0016)=>m.tube(Array.from({length:Mesh.lod?6:13},(_,i,)=>{const a=i/(Mesh.lod?5:12)*6.28319,c=Math.cos(a)*r,s=Math.sin(a)*r;return ax?[x+c,y+s,z]:[x,y+s,z+c]}),t,6,0x1b1c1d,{mt:MT.STEEL,cap:0});
const jackPin=(m,y,z,r,col=0x55585a,x=.0205)=>{for(const s of[-1,1])m.tube([[s*(x-.002),y,z],[s*(x+.0008),y,z]],r,10,col,{mt:MT.STEEL,cap:.15})};

// ---- the gun without its drum
function jackBody(m){const P={mt:MT.POLY},G={mt:MT.GUN},lo=Mesh.lod;
  // butt: two arms, the plate with its ridges, the catch of the drum
  m.extrude([[-.238,.03],[-.238,.062],[-.33,.069],[-.35,.063],[-.35,.03]],-.0205,.0205,.008,JOL,P);m.extrude([[-.238,-.06],[-.238,-.034],[-.35,-.034],[-.35,-.066]],-.0195,.0195,.007,JOL,P);
  m.extrude([[-.322,.066],[-.322,-.064],[-.338,-.068],[-.352,-.06],[-.358,-.02],[-.358,.04],[-.35,.064],[-.338,.07]],-.0215,.0215,.005,JOL,P);if(!lo)for(let i=0;i<13;i++)m.box(-.0185,-.056+i*.0088,-.3625,.0185,-.0515+i*.0088,-.352,JOD,{mt:MT.POLY,bv:.001});
  m.tube([[0,.034,-.262],[0,.012,-.263],[0,-.004,-.259],[0,-.012,-.25]],[.0035,.0032,.0026,.0016],7,0x1b1c1d,{mt:MT.STEEL});jackPin(m,-.052,-.336,.0032);
  m.box(-.003,.066,-.334,.003,.076,-.322,JBK,G);jackRing(m,0,.079,-.328,.0062,0);m.box(-.003,-.077,-.336,.003,-.064,-.326,JBK,G);jackRing(m,0,-.083,-.331,.0062,0);
  // housing of the drum: a disc in front, one behind, a roof above; below it is open
  tubeZ(m,[[-.135,.0755],[-.127,.0755],[-.121,.069]],{y:JD,seg:36,cap:.05,col:JBK});tubeZ(m,[[-.246,.068],[-.24,.0755],[-.232,.0755]],{y:JD,seg:36,cap:.05,col:JBK});jackShell(m,.0755,-.2325,-.1345,-.12,3.2616,JD,JBK);
  if(!lo){for(const z of[-.216,-.184,-.152])m.tube([[.026,JD+.0703,z],[.0263,JD+.0718,z]],.0026,8,0x6b6e70,{mt:MT.STEEL,cap:.2});for(const s of[-1,1])for(const z of[-.226,-.141])m.tube([[s*.0745,JD+.004,z],[s*.0765,JD+.004,z]],.0024,8,0x6b6e70,{mt:MT.STEEL,cap:.2})}
  for(const s of[-1,1])m.tube([[s*.018,-.012,-.126],[s*.0205,-.012,-.108],[s*.0195,-.013,-.082]],[.0135,.0105,.0022],12,JBK,{mt:MT.GUN,cap:.5});
  // receiver: green below, a black round top with two rows of holes
  m.extrude([[-.126,.046],[-.126,-.028],[-.07,-.027],[-.02,-.023],[.084,-.021],[.084,.046]],-.0205,.0205,.004,JOL,P);
  tubeZ(m,[[-.124,.0225],[.09,.0225],[.094,.0205]],{y:JB,seg:24,cap:.05,col:JBK});if(!lo)for(const s of[-1,1])for(let i=0;i<8;i++)for(const a of[.1,.72]){const c=Math.cos(a)*s,q=Math.sin(a),z=-.092+i*.0205;m.tube([[c*.0212,JB+q*.0212,z],[c*.0229,JB+q*.0229,z]],.0044,10,0x0d0e0f,{mt:MT.POLY,cap:.05})}
  jackPin(m,.02,-.098,.0042,0x161718);jackPin(m,-.004,-.052,.0032);jackPin(m,.012,-.028,.002);jackPin(m,.004,.012,.0042,0x6b6e70);jackPin(m,-.012,-.074,.002);jackPin(m,.026,.03,.0018);
  // grip with the frame behind it, trigger and guard, the red safety dot
  m.extrude([[-.062,-.022],[-.002,-.022],[-.012,-.06],[-.026,-.1],[-.034,-.131],[-.04,-.139],[-.084,-.134],[-.08,-.118],[-.066,-.076]],-.0142,.0142,.006,JOL,P);
  m.extrude([[-.124,-.024],[-.106,-.024],[-.106,-.07],[-.096,-.117],[-.076,-.122],[-.07,-.137],[-.1,-.135],[-.111,-.126],[-.121,-.08]],-.0125,.0125,.004,JOL,P);m.extrude([[-.108,-.026],[-.09,-.026],[-.106,-.05]],-.0115,.0115,.003,JOL,P);
  for(const s of[-1,1]){m.tube([[s*.0138,-.05,-.041],[s*.0146,-.05,-.041]],.0088,14,JOD,{mt:MT.POLY,cap:.05});m.extrude([[-.0505,-.05],[-.0325,-.05],[-.045,-.106],[-.063,-.106]],Math.min(s*.0132,s*.0148),Math.max(s*.0132,s*.0148),.0006,JOD,P);m.tube([[s*.0138,-.106,-.054],[s*.0146,-.106,-.054]],.0088,14,JOD,{mt:MT.POLY,cap:.05})}jackPin(m,-.05,-.041,.0024,0x55585a,.0146);jackPin(m,-.106,-.054,.0024,0x55585a,.0146);
  m.tube([[0,-.02,-.008],[0,-.05,-.006],[0,-.064,.008],[0,-.066,.034],[0,-.058,.05]],[[.0105,.005],[.0105,.005],[.0105,.0045],[.0105,.0045],[.0105,.006]],10,JOL,{mt:MT.POLY,sq:.5,cap:0});m.tube([[0,-.022,.012],[0,-.038,.019],[0,-.054,.012]],[.0042,.003,.0022],7,0x1b1c1d,{mt:MT.STEEL});
  m.extrude([[.038,-.02],[.084,-.02],[.066,-.056],[.056,-.066],[.044,-.068],[.05,-.048],[.046,-.03]],-.0125,.0125,.004,JOL,P);for(const s of[-1,1]){m.tube([[s*.012,-.036,.06],[s*.0128,-.036,.06]],.0062,12,0x161718,{mt:MT.POLY,cap:.1});m.tube([[s*.0126,-.034,.061],[s*.0136,-.034,.061]],.0034,10,0xd01f1a,{mt:MT.PAINT,cap:.3})}
  // fore end with its rough panels, open in front
  m.extrude([[.08,.05],[.08,-.022],[.262,-.018],[.274,-.006],[.281,.02],[.276,.046],[.268,.056]],-.0265,.0265,.008,JOL,P);for(const s of[-1,1]){const x=(a,b)=>[Math.min(s*a,s*b),Math.max(s*a,s*b)],[a,b]=x(.0255,.0272),[c,d]=x(.0262,.0278);m.box(a,-.0115,.092,b,.0275,.246,JOD,{mt:MT.POLY,bv:.0012});if(!lo)for(let i=0;i<20;i++)m.box(c,-.008,.0965+i*.0073,d,.024,.1+i*.0073,0x32351f,{mt:MT.POLY,bv:.0005})}
  foreGrip(m,-.0190,.222,JOD);tubeZ(m,[[.2765,.0125],[.2822,.0125]],{y:.012,seg:18,cap:.02,col:0x0f1011});jackPin(m,.04,.086,.0016,0x6b6e70,.0265);jackPin(m,-.015,.086,.0016,0x6b6e70,.0265);
  // barrel, collar, muzzle cut at an angle, sling ring
  tubeZ(m,[[.09,.0195],[.335,.019]],{y:JB,seg:24,cap:.05,col:JBK});tubeZ(m,[[.328,.0225],[.332,.0268],[.344,.0268],[.348,.0255]],{y:JB,seg:26,cap:.02,col:JBK});jackMuzzle(m,.344,.434,.39,.0255,.0215,JBK);tubeZ(m,[[.35,.0214],[.354,.0214]],{y:JB,seg:20,cap:.02,col:0x1a1b1c});tubeZ(m,[[.353,.0095],[.3555,.0095]],{y:JB,seg:16,cap:.02,col:0x050505});
  if(!lo)for(const s of[-1,1])for(let i=0;i<4;i++)m.tube([.95,1.1,1.25,1.4].map(a=>[s*Math.cos(a)*.0252,JB+Math.sin(a)*.0252,.364+i*.0105]),.0017,6,0x08090a,{mt:MT.POLY});m.box(-.0028,.012,.336,.0028,.028,.342,JBK,G);jackRing(m,0,.004,.339,.0085,1);
  // carrying handle: one long hole, three round ones, the sight channel on top
  const W=(z,c,r,l=0)=>{const d=Math.max(0,Math.abs(z-c)-l);return d<r?[.0895-Math.sqrt(r*r-d*d),.0895+Math.sqrt(r*r-d*d)]:null},hole=z=>W(z,-.036,.0162,.04)||W(z,.071,.0155)||W(z,.131,.0155)||W(z,.191,.0155),up=z=>z<-.112?lerp(.074,.1165,(z+.134)/.022):z>.206?lerp(.1165,.0695,(z-.206)/.056):.1165,Z=[-.134,-.112,.206,.262],n=lo?5:14;
  for(const[c,r,l]of[[-.036,.0162,.04],[.071,.0155,0],[.131,.0155,0],[.191,.0155,0]])for(let i=0;i<=n;i++){const t=Math.cos(i/n*Math.PI);Z.push(c+t*r+(l?Math.sign(t)*l:0));if(l&&i===0)Z.push(c-l,c+l)}Z.sort((a,b)=>a-b);
  jackPlate(m,Z.filter((z,i)=>!i||z-Z[i-1]>1e-5),.0066,()=>.0695,up,hole,JBK);m.extrude([[-.128,.068],[-.126,.077],[.256,.077],[.268,.068]],-.0098,.0098,.002,JBK,G);
  m.extrude([[-.113,.114],[-.117,.1205],[.2,.1205],[.21,.114]],-.0125,.0125,.002,JBK,G);for(const s of[-1,1])m.extrude([[-.117,.119],[-.115,.1295],[-.108,.1325],[.192,.1325],[.2,.1285],[.204,.119]],Math.min(s*.0078,s*.0125),Math.max(s*.0078,s*.0125),.0014,JBK,G);
  // sights: a ring near the eye, a post in front
  m.box(-.004,.119,-.1,.004,.1225,-.094,0x3a3d3f,{mt:MT.STEEL,bv:.0006});jackRing(m,0,.1262,-.097,.0042,1,.0009);m.box(-.0009,.119,.186,.0009,.1262,.189,0x8d9294,{mt:MT.STEEL,bv:.0002});for(const s of[-1,1])m.tube([[s*.0028,.119,.1875],[s*.0046,.128,.1875]],.0008,5,JBK,G)}

// ---- the drum: ten green shells, their steel bases behind, and the grooves that turn it
function jackDrum(m){const C=0x1c1e1f,lo=Mesh.lod;tubeZ(m,[[-.2305,.0685],[-.2285,.0715],[-.1385,.0715],[-.1365,.0685]],{y:JD,seg:36,cap:.02,col:C});if(lo)return;
  const at=(a,r,z)=>[Math.cos(a)*r,JD+Math.sin(a)*r,z];for(let i=0;i<10;i++){const a=i*.62832;m.tube([[-.224],[-.205],[-.186],[-.166],[-.146]].map(([z],k)=>at(a+[0,0,.314,.314,0][k],.0716,z)),.0011,5,0x0c0d0e,{mt:MT.GUN});if(i%2)m.tube([at(a+.1,.0716,-.2),at(a+.22,.0716,-.216),at(a+.4,.0716,-.216)],.0009,5,0x3a3d3f,{mt:MT.STEEL});
    const o=at(a,.0535,0),Q=(z0,z1,r,c,mt)=>tubeZ(m,[[z0,r,o[0],o[1]],[z1,r,o[0],o[1]]],{seg:14,cap:.05,col:c,mt});Q(-.137,-.1355,.0102,0x060707,MT.POLY);Q(-.136,-.1348,.0086,0x2f5a3a,MT.POLY);for(let k=0;k<3;k++){const b=k*1.0472+.2,c=Math.cos(b)*.0075,s=Math.sin(b)*.0075;m.tube([[o[0]-c,o[1]-s,-.1343],[o[0]+c,o[1]+s,-.1343]],.0006,4,0x1c3a25,{mt:MT.POLY})}Q(-.2325,-.23,.0112,0xb9bdc0,MT.STEEL);Q(-.233,-.232,.0042,0x7d8184,MT.STEEL)}
  for(const[a,b]of[[-.1365,-.1345],[-.2335,-.2305]]){tubeZ(m,[[a,.0215],[b,.0205]],{y:JD,seg:20,cap:.02,col:0x85898c,mt:MT.STEEL});tubeZ(m,[[a-.0009,.0118],[b+.0009,.0118]],{y:JD,seg:16,cap:.02,col:0x050505,mt:MT.POLY})}}
