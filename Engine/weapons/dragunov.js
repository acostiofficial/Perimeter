"use strict";
// THE DRAGUNOV: a long self-loading marksman's rifle. Reddish laminated wood with an open stock you can put your thumb through, a slotted wooden hand guard, a slim barrel with a hooded front sight and a long slotted
// flash hider, a ribbed box magazine for ten, and the scope on a bracket at the left side. No maker's marks. It stands here with its numbers, its sounds and its shape
GUNS.svd={name:'Dragunov',mag:10,dmg:125,gap:.27,snd:'_ak',noise:142,spread:.018,zoom:4,rel:2.7,scope:1,far:1,kick:1.65,hip:[-.1,-.155,.25],ads:[0,-.109,.16],vol:1.05};
SLOTS.splice(SLOTS.indexOf('sniper')+1,0,'svd');KITRES.svd=40;MZF.svd={s:.36,f:.5};
GW.svd={g:'svd',n:'Dragunov',d:2.3,r:1.45};if(!GWK.includes('svd'))GWK.splice(GWK.indexOf('sniper')+1,0,'svd');
const SVW=0x9a4f22,SVD_=0x7a3c1a,SVB=.0255;

function svdBody(m){const lo=Mesh.lod,G={mt:MT.BLUED},S={mt:MT.STEEL},WD={mt:MT.STOCK};
  // receiver, ribbed cover, the opening for the bolt, the long safety lever
  m.extrude([[-.088,-.02],[-.088,.031],[-.082,.035],[.212,.035],[.212,-.0145],[.16,-.0175],[.07,-.0185]],-.0168,.0168,.0022,AKK,G);
  m.tube([[0,.0265,-.0875],[0,.034,-.071],[0,.0385,-.052],[0,.0385,.176]],[[.0142,.0115],[.0151,.0195],[.0158,.0236],[.0158,.0230]],lo?16:26,AKK,{mt:MT.BLUED,sq:.32,cap:.12});m.box(-.0168,.0325,-.084,.0168,.036,.176,0x1a1b1c,{mt:MT.BLUED,bv:.0008});
  if(!lo)for(const z of[-.04,-.005,.03,.065])m.tube([[-.0145,.0475,z],[-.0098,.0585,z],[0,.0628,z],[.0098,.0585,z],[.0145,.0475,z]],.0016,6,AKK,{mt:MT.BLUED,cap:.4});
  m.extrude([[.0835,.024],[.0835,.0465],[.09,.0515],[.164,.0505],[.193,.0385],[.193,.0035],[.1355,.0055],[.1265,.0115],[.125,.0225]],-.0174,-.0157,.0004,0x0f1011,G);
  m.extrude([[-.0225,.0075],[-.0195,.022],[-.001,.0255],[.0075,.0355],[.0765,.0335],[.0785,.0185],[.06,.0172],[-.0075,.0038]],-.0192,-.0170,.0007,0x1c1d1f,G);m.tube([[-.0168,.0128,-.0145],[-.0208,.0128,-.0145]],.0068,16,0x2b2d2f,{mt:MT.STEEL,cap:.1});
  if(!lo){akPin(m,-.0112,.012,.0024,0x8a8e90,0,.0168);akPin(m,-.0098,.03,.0024,0x8a8e90,0,.0168);akPin(m,-.0062,.052,.0024,0x8a8e90,0,.0168);m.tube([[.0168,.0295,-.074],[.0168,.0305,.18]],.0021,7,AKK,{mt:MT.BLUED,cap:.6})}
  // the rail for the scope on the left side
  m.box(.0162,-.004,.012,.0212,.0175,.128,0x1c1d1f,{mt:MT.BLUED,bv:.0014});m.box(.0212,.0125,.012,.0232,.0170,.128,0x1c1d1f,{mt:MT.BLUED,bv:.0008});
  // trigger, guard, catch of the magazine
  m.tube([[0,-.018,-.012],[0,-.043,-.0095],[0,-.0510,-.0005],[0,-.0514,.040],[0,-.0455,.0515],[0,-.017,.0535]],[.0062,.0019],8,AKK,{mt:MT.BLUED,sq:.6,cap:0});m.tube([[0,-.016,.014],[0,-.029,.0165],[0,-.0385,.0225],[0,-.0405,.0305]],[.0044,.0036,.0028,.002],8,0x35383a,S);m.box(-.0085,-.036,.058,.0085,-.016,.072,AKK,{mt:MT.BLUED,bv:.0015});
  // the stock: one piece of wood with an opening for the thumb and a second one behind it. Built of parts that reach into each other
  const w=.0155,b=.0050,P=(Q,x=w,c=SVW,v=b)=>m.extrude(Q,-x,x,v,c,WD);
  P([[-.062,-.012],[-.004,-.017],[-.008,-.034],[-.017,-.056],[-.024,-.084],[-.031,-.108],[-.040,-.122],[-.078,-.125],[-.088,-.112],[-.079,-.082],[-.071,-.050]],.0148,SVW,.0062);
  P([[-.052,.0305],[-.088,.0300],[-.13,.0245],[-.2,.0215],[-.302,.0165],[-.302,-.0130],[-.222,-.0085],[-.135,-.0040],[-.100,-.0085],[-.080,-.0215],[-.052,-.0215]]);
  P([[-.038,-.102],[-.044,-.1235],[-.100,-.1345],[-.200,-.1500],[-.302,-.1640],[-.302,-.1350],[-.232,-.1230],[-.190,-.1130],[-.150,-.1080],[-.096,-.1040]],.0142);
  P([[-.206,.0150],[-.292,.0110],[-.292,-.1580],[-.226,-.1420],[-.214,-.1130],[-.206,-.0700],[-.203,-.0300]]);
  P([[-.284,.0165],[-.354,.0130],[-.3555,-.0560],[-.284,-.0560]]);P([[-.284,-.1080],[-.3565,-.1080],[-.3575,-.1735],[-.284,-.1615]]);P([[-.334,.0120],[-.3545,.0120],[-.3575,-.1700],[-.334,-.1660]]);
  if(!lo){m.tube([[-.0125,-.082,-.312],[.0125,-.082,-.312]],.0022,8,0x8a8e90,S);
    // layers of the wood, seen as fine dark lines
    for(const s of[-1,1])for(const[y0,y1,z0,z1]of[[.0105,.0068,-.112,-.348],[.0010,-.0030,-.126,-.348],[-.1475,-.1580,-.206,-.350],[-.0420,-.0420,-.214,-.350]])m.tube([[s*w,y0,z0],[s*w,y1,z1]],.00055,4,SVD_,{mt:MT.STOCK,cap:0})}
  m.extrude([[-.3535,.0125],[-.3680,.0085],[-.3725,-.0800],[-.3710,-.1700],[-.3565,-.1735]],-.0158,.0158,.0040,0x141516,{mt:MT.POLY});
  // the leather rest for the cheek, with its clip
  m.tube([[0,.0195,-.302],[0,.0270,-.290],[0,.0300,-.235],[0,.0310,-.180],[0,.0265,-.166]],[[.0110,.0080],[.0162,.0140],[.0168,.0148],[.0162,.0140],[.0110,.0080]],lo?12:20,0x2a1410,{mt:MT.NYLON,cap:.5});if(!lo){m.box(-.0170,-.0120,-.262,-.0150,.0260,-.247,0x1c1d1f,{mt:MT.BLUED,bv:.0006});m.box(.0150,-.0120,-.262,.0170,.0260,-.247,0x1c1d1f,{mt:MT.BLUED,bv:.0006});m.tube([[.0165,-.004,-.2545],[.0215,-.004,-.2545]],.0042,10,0x3a3d3f,S)}
  // hand guard: two halves of wood with two rows of slots, steel caps at both ends
  m.tube([[0,.0265,.2100],[0,.0265,.2160]],[[.0246,.0318],[.0250,.0322]],lo?14:26,AKK,{mt:MT.BLUED,sq:.46,cap:.05});m.tube([[0,.0262,.2150],[0,.0262,.2260],[0,.0268,.2900],[0,.0278,.4560],[0,.0278,.4620]],[[.0232,.0304],[.0246,.0318],[.0240,.0308],[.0208,.0262],[.0200,.0254]],lo?14:28,SVW,{mt:MT.STOCK,sq:.46,cap:.06});m.tube([[0,.0278,.4600],[0,.0278,.4680],[0,.0278,.4710]],[[.0216,.0270],[.0216,.0270],[.0195,.0245]],lo?14:26,AKK,{mt:MT.BLUED,sq:.46,cap:.05});
  if(!lo)for(const s of[-1,1]){m.box(Math.min(s*.0236,s*.0252),.0255,.222,Math.max(s*.0236,s*.0252),.0263,.3,SVD_,{mt:MT.STOCK,bv:0});for(const[y,L]of[[.0405,[.275,.319,.363,.407]],[.0210,[.253,.297,.341,.385,.429]]])for(const z of L){const k=lerp(.0240,.0207,clamp((z-.29)/.166,0,1))-(y>.03?.0006:0);m.tube([[s*(k-.0004),y,z-.0125],[s*(k+.0004),y,z-.0095],[s*(k+.0004),y,z+.0095],[s*(k-.0004),y,z+.0125]],[[.0009,.0012],[.0011,.0034],[.0011,.0034],[.0009,.0012]],8,0x080706,{mt:MT.POLY,cap:.2})}}
  foreGrip(m,-.0040,.300,SVW,.0140,WD);
  // rear sight on its block
  m.extrude([[.186,.034],[.186,.0600],[.194,.0655],[.236,.0640],[.246,.0560],[.246,.034]],-.0148,.0148,.0026,AKK,G);m.extrude([[.176,.0700],[.176,.0730],[.238,.0672],[.238,.0644]],-.0068,.0068,.0007,0x1c1d1f,G);m.box(-.0102,.0668,.186,.0102,.0734,.1925,0x1a1b1c,{mt:MT.BLUED,bv:.0012});for(const s of[-1,1])m.box(Math.min(s*.0016,s*.0084),.0700,.1735,Math.max(s*.0016,s*.0084),.0770,.1765,AKK,{mt:MT.BLUED,bv:.0004});
  // gas tube and block, the slim barrel
  tubeZ(m,[[.468,.0088],[.474,.0092],[.478,.0080],[.522,.0080]],{y:.0490,seg:18,col:AKK,mt:MT.BLUED});tubeZ(m,[[.500,.0100],[.503,.0108],[.530,.0108],[.534,.0086]],{y:.0490,seg:18,col:AKK,mt:MT.BLUED});m.extrude([[.506,.038],[.506,.0585],[.527,.0585],[.536,.0500],[.546,.0370],[.560,.0325],[.560,.0165],[.514,.0165]],-.0084,.0084,.0030,AKK,G);
  tubeZ(m,[[.455,.0102],[.512,.0100],[.514,.0122],[.556,.0122],[.560,.0098],[.62,.0092],[.752,.0083]],{y:SVB,seg:20,col:0x26282a,mt:MT.BLUED});if(!lo)m.tube([[.0088,.0525,.512],[.0138,.0540,.512]],.0030,8,AKL,S);
  // front sight: tower with a window and a round hood around the post
  tubeZ(m,[[.744,.0104],[.747,.0118],[.778,.0118],[.781,.0104]],{y:SVB,seg:20,col:AKK,mt:MT.BLUED});jackPlate(m,[.7465,.752,.756,.761,.766,.771,.7775],.0052,()=>.0330,z=>lerp(.0420,.0660,clamp((z-.7465)/.012,0,1)),z=>z<=.756||z>=.771?null:[.0440,.0440+.0110*Math.min(1,(z-.756)/.004,(.771-z)/.003)],AKK);
  {const H=[];for(let i=0;i<=(lo?8:18);i++){const a=i/(lo?8:18)*6.2832;H.push([Math.cos(a)*.0088,.0755+Math.sin(a)*.0088,.7665])}m.tube(H,[.0017,.0075],8,AKK,{mt:MT.BLUED,sq:.5,cap:0})}m.tube([[0,.0655,.7665],[0,.0770,.7665]],[.0014,.0009],8,0x55585a,S);m.extrude([[.747,.0145],[.778,.0145],[.774,.0030],[.756,.0030]],-.0050,.0050,.0014,AKK,G);
  // flash hider with five long slots
  tubeZ(m,[[.780,.0092],[.783,.0114],[.794,.0114],[.797,.0100],[.850,.0112],[.862,.0118],[.866,.0112]],{y:SVB,seg:lo?12:24,cap:.03,col:AKK,mt:MT.BLUED});if(!lo)for(let i=0;i<5;i++){const a=1.5708+i*1.2566,c=Math.cos(a),s=Math.sin(a);m.tube([[c*.0100,SVB+s*.0100,.801],[c*.0104,SVB+s*.0104,.806],[c*.0113,SVB+s*.0113,.846],[c*.0112,SVB+s*.0112,.851]],[.0010,.0022,.0022,.0010],7,0x050505,{mt:MT.POLY,cap:.2})}tubeZ(m,[[.866,.0062],[.8668,.0062]],{y:SVB,seg:14,cap:.02,col:0x040404,mt:MT.POLY})}

// the magazine: a slightly curved steel box with ribs like a waffle
function svdMag(m){const lo=Mesh.lod,G={mt:MT.BLUED},C=0x1f2123,F=[[.1440,-.008],[.1470,-.040],[.1530,-.078],[.1630,-.116]],B=[[.0740,-.008],[.0755,-.040],[.0800,-.080],[.0890,-.128]];m.extrude([...F,...[...B].reverse()],-.0128,.0128,.0026,C,G);if(lo)return;
  const at=(u,v)=>{const a=alongAK(B,u),b=alongAK(F,u);return[lerp(a[0],b[0],v),lerp(a[1],b[1],v)]},line=(L,r=.0023)=>{for(const s of[-1,1])m.tube(L.map(([u,v])=>{const p=at(u,v);return[s*.0127,p[1],p[0]]}),r,6,C,{mt:MT.BLUED,cap:.8})};
  for(const v of[.16,.38,.60])line([[.24,v],[.5,v],[.74,v]]);line([[.30,.82],[.62,.82]]);for(const u of[.24,.49,.74])line([[u,.16],[u,.60]]);line([[.30,.82],[.30,.62]],.0019);for(const u of[.84,.93])line([[u,.04],[u,.96]],.0021);
  m.extrude([[.0865,-.1255],[.1645,-.1135],[.1655,-.1185],[.0875,-.1310]],-.0142,.0142,.0012,0x2a2c2e,G)}

// THE OLD ARMY SCOPE: a soft eyepiece with folds, a slim neck, a round block with two drums and a lamp below, a hood in front. z: where it begins, y: height of the middle, base: height of what it stands on
function armyScope(m,z,y,base,side){const C=0x34372f,K=0x141516,T=(a,o={})=>tubeZ(m,a.map(([q,R])=>[z+q,R]),{y,col:C,seg:Mesh.lod?14:36,cap:0,mt:MT.PAINT,...o}),zt=z+.161;
  T([[0,.0190],[.001,.0228],[.005,.0236],[.010,.0196],[.015,.0226],[.020,.0190],[.026,.0212],[.030,.0188]],{col:0x0d0e0f,mt:MT.POLY});T([[.029,.0196],[.033,.0208],[.076,.0208],[.082,.0176]],{col:K,mt:MT.POLY});for(let i=0;i<5;i++)T([[.040+i*.007,.0214],[.043+i*.007,.0214]],{col:0x0d0e0f,mt:MT.POLY});
  T([[.082,.0166],[.090,.0144],[.112,.0126],[.128,.0126],[.134,.0190],[.1345,.0196],[.188,.0196],[.1885,.0190],[.193,.0166],[.236,.0166]]);T([[.234,.0166],[.236,.0178],[.262,.0178],[.264,.0184],[.296,.0184],[.297,.0170]],{col:K,mt:MT.POLY});
  bore(m,y,z+.0004,z+.016,.0188,.0165,0x050506);lens(m,y,z+.015,.0168,-1,.0022);bore(m,y,z+.297,z+.268,.0170,.0155,0x050506);lens(m,y,z+.269,.0157,1,.0030);
  // the drum on top with its white scale, the one on the right side
  m.tube([[0,y+.0175,zt],[0,y+.0240,zt]],.0135,28,C,{mt:MT.PAINT,cap:0});m.tube([[0,y+.0240,zt],[0,y+.0285,zt]],.0126,28,0xc9cac2,{mt:MT.PAINT,cap:0});gripRing(m,[0,y+.0285,zt],1,.0060,.0118,.0128,32,K);lid(m,[0,y+.0345,zt],1,1,.0118,K);if(!Mesh.lod)for(let i=0;i<20;i++){const a=i/20*6.28318;m.box(Math.sin(a)*.0127-.0002,y+.0242,zt+Math.cos(a)*.0127-.0002,Math.sin(a)*.0127+.0002,y+(i%5?.0258:.0272),zt+Math.cos(a)*.0127+.0002,0x101112,{mt:MT.PAINT,bv:0})}
  m.tube([[-.0175,y,zt],[-.0240,y,zt]],.0130,28,C,{mt:MT.PAINT,cap:0});m.tube([[-.0240,y,zt],[-.0275,y,zt]],.0122,28,0xc9cac2,{mt:MT.PAINT,cap:0});gripRing(m,[-.0330,y,zt],0,.0056,.0114,.0124,32,K);lid(m,[-.0330,y,zt],0,-1,.0114,K);
  // the lamp and its battery
  if(!Mesh.lod){tubeZ(m,[[z+.126,.0070],[z+.129,.0082],[z+.172,.0082],[z+.175,.0070]],{y:y-.0225,col:K,mt:MT.POLY,seg:18,cap:.2});gripRing(m,[0,y-.0225,z+.118],2,.0085,.0074,.0084,22,C);m.box(-.004,y-.02,z+.14,.004,y-.012,z+.16,C,{mt:MT.PAINT,bv:.001})}
  if(!side){m.box(-.0125,base-.0060,z+.128,.0125,base+.0040,z+.190,K,{mt:MT.GUN,bv:.0016});for(const q of[.136,.182])m.box(-.0085,base+.003,z+q-.006,.0085,y-.012,z+q+.006,K,{mt:MT.GUN,bv:.0014})}}
// what carries a scope on the left side of the Dragunov
function svdMount(m,y,a=.030,b=.104){const K=0x1b1c1e,G={mt:MT.GUN};m.extrude([[.018,-.003],[.122,-.003],[.122,.024],[.108,.046],[.100,.074],[.034,.074],[.030,.046],[.018,.024]],.0225,.0285,.0014,K,G);m.box(.0010,.0715,a,.0285,.0785,b,K,{mt:MT.GUN,bv:.0014});m.box(-.0100,.0725,a,.0040,.0785,b,K,{mt:MT.GUN,bv:.0014});
  if(!Mesh.lod){m.extrude([[.050,.026],[.090,.026],[.084,.056],[.056,.056]],.0280,.0292,.0004,0x0c0d0e,G);m.tube([[.0285,.010,.070],[.0335,.010,.070]],.0062,16,0x3a3d3f,{mt:MT.STEEL,cap:.15});m.extrude([[.068,.012],[.074,.012],[.104,.004],[.103,-.001]],.0320,.0345,.0006,0x2b2d2f,{mt:MT.STEEL});for(const z of[.040,.094])screw(m,[.0285,.064,z],0,1,.0024)}}
