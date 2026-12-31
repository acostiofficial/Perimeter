"use strict";
// THE CAMERA, built after the picture of it: every place on its back is given in points of that picture (CPX), so buttons, eyepiece, screen and logo lie exactly where they lie there. The body has the grain
// of leather (MT.FLAG on a weapon, see lth in materials/shaders.js), the letters of the logo are raised steel. camLens (weapons/camera-lenses.js) puts the lens in front
const CPX=.072/545,cpx=x=>.079-(x-655.5)*CPX,cpy=y=>-.052-(y-724.5)*CPX;
// a flat shape from interface/logo.js: x, y: its middle in metres, s: metres for one of its units, z0: where it stands, z1: its face, b: how broad its bevelled edge is
function camShape(m,q,x,y,s,z0,z1,b,col,mt=MT.PAINT){m.use(col,{mt});const p=q.p,{I,N}=b?LOGO.rim(q,b):{I:p},F=b?I:p,at=(P,i,z)=>[x-P[i*2]*s,y+P[i*2+1]*s,z],n=[0,0,-1];for(let i=0;i<q.t.length;i+=3)m.face([at(F,q.t[i],z1),at(F,q.t[i+1],z1),at(F,q.t[i+2],z1)],[n,n,n],col);
  if(z0!==z1)for(const[a,c]of q.c)for(let i=0;i<c;i++){const j=a+i,k=a+(i+1)%c,O=N||LOGO.rim(q,0).N,d=v=>v3.norm([-O[v*2],O[v*2+1],-.75]);m.face([at(p,j,z0),at(p,k,z0),at(F,k,z1),at(F,j,z1)],[d(j),d(k),d(k),d(j)],col)}}
// a square with round corners, in points of the picture
const camRound=(x0,y0,x1,y1,r,n=5)=>{const P=[];for(const[cx,cy,a]of[[x1-r,y0+r,-90],[x1-r,y1-r,0],[x0+r,y1-r,90],[x0+r,y0+r,180]])for(let i=0;i<=n;i++){const t=(a+90*i/n)/57.29578;P.push([cpx(cx+Math.cos(t)*r),cpy(cy+Math.sin(t)*r)])}return P};
// a ribbed knob that stands upright: ONE closed piece from its foot to its lid, flat ribs with narrow grooves, a slanted shining edge at the top
function camKnob(m,cx,cz,y0,y1,r,N,col){const P=[],w=6.28318/N,g=r*.93,e=.00055;for(let i=0;i<N;i++)for(const[u,R]of[[0,g],[.16,g],[.30,r],[.86,r]])P.push([(i+u)*w,R]);
  const at=(q,y,d=0)=>[cx+Math.cos(q[0])*(q[1]-d),y,cz+Math.sin(q[0])*(q[1]-d)],n=P.length;
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],A=at(a,0),B=at(b,0),k=[B[2]-A[2],0,A[0]-B[0]],mid=[(A[0]+B[0])/2-cx,(A[2]+B[2])/2-cz],s=k[0]*mid[0]+k[2]*mid[1]<0?-1:1,f=v3.norm([k[0]*s,0,k[2]*s]),low=a[1]<r&&b[1]<r,c=low?0x050506:col,h=v3.norm([f[0],.9,f[2]]);
    m.use(c,{mt:MT.GUN});m.face([at(a,y0),at(b,y0),at(b,y1-e),at(a,y1-e)],[f,f,f,f],c);
    const c2=low?0x0a0a0b:0x4a4640;m.use(c2,{mt:MT.GUN});m.face([at(a,y1-e),at(b,y1-e),at(b,y1,e),at(a,y1,e)],[h,h,h,h],c2);
    m.use(0x1b1c1e,{mt:MT.POLY});m.face([at(a,y1,e),at(b,y1,e),[cx,y1,cz],[cx,y1,cz]],[[0,1,0],[0,1,0],[0,1,0],[0,1,0]],0x1b1c1e)}}
function camBody(m){const lo=Mesh.lod,K=0x1d1e20,R_=0x131416,LE=lo?MT.POLY:MT.FLAG,L=(...q)=>q.map(([x,y])=>[cpx(x),cpy(y)]);
  // origin: where the right hand closes. x to the left hand, z forward. Body, shoulders, hump with its nose, bottom plate
  camPlate(m,lo?L([157,312],[1257,312],[1257,990],[157,990]):camRound(157,312,1257,992,19),-.0335,.0195,lo?0:.0024,K,{mt:LE});camPlate(m,L([371,375],[378,311],[449,258],[880,258],[955,311],[962,375]),-.03352,.0185,lo?0:.0022,K,{mt:LE});
  camPlate(m,L([464,264],[513,134],[554,90],[781,90],[825,134],[865,264]),-.0342,.0170,lo?0:.0024,K,{mt:LE});m.tube([[.0062,-.004,.014],[.0062,-.030,.018],[.0055,-.066,.017],[.0055,-.090,.013]],[[.0160,.0230],[.0162,.0240],[.0162,.0235],[.0155,.0215]],lo?10:22,0x1b1c1e,{mt:LE,sq:.4,cap:.3});if(lo)return;
  camPlate(m,[[CAMX-.0215,-.004],[CAMX-.0170,.020],[CAMX-.0110,.0265],[CAMX+.0110,.0265],[CAMX+.0170,.020],[CAMX+.0215,-.004]],.015,.0255,.0030,K);camPlate(m,L([163,984],[172,1000],[214,1017],[1236,1017],[1252,1000],[1256,984]),-.0328,.0190,.0016,0x1d1e21,{mt:LE});
  // the plate of the grip at the right edge, and the fine gaps between the parts: dark, with a glint on their lower side
  camPlate(m,L([1206,352],[1262,360],[1273,374],[1273,980],[1262,989],[1206,989]),-.0338,-.0040,.0012,0x232427,{mt:LE});
  const gap=(x0,y0,x1,y1,z=-.03362)=>{const v=x1-x0<y1-y0,w=.00013,X0=cpx(x0),X1=cpx(x1),Y0=cpy(y0),Y1=cpy(y1),n=[0,0,-1],q=(a,b,c,d,z,k)=>{m.use(k,{mt:MT.POLY});m.face([[a,b,z],[c,b,z],[c,d,z],[a,d,z]],[n,n,n,n],k)};if(v){q(X0+w,Y0,X0-w,Y1,z,0x030304);q(X0-w,Y0,X0-w*1.9,Y1,z,0x4a4b4f)}else{q(X0,Y0+w,X1,Y0-w,z,0x030304);q(X0,Y0-w,X1,Y0-w*1.9,z,0x4a4b4f)}};
  gap(159,375,1204,375.1);gap(1204,612,1204.1,988);gap(166,991,1247,991.1);gap(466,265,863,265.1,-.0338);
  // the eyepiece: a broad barrel with rings, a rim, a grey cone that leads inside, and dark glass, free all around
  const ex=cpx(664),ey=cpy(217);camTurn(m,[[-.0325,.0186],[-.0352,.0186],[-.0357,.0180],[-.0364,.0180],[-.0369,.0187],[-.0398,.0187],[-.0405,.0181],[-.0411,.0181],[-.0416,.0186],[-.0458,.0184],[-.0484,.0177]],ex,ey,72,0x2d2b2a);camTurn(m,[[-.0484,.0177],[-.0495,.0168],[-.0496,.0158],[-.0488,.0151]],ex,ey,72,0x1a1a1b);camTurn(m,[[-.0488,.0151],[-.0476,.0147],[-.0446,.0117]],ex,ey,72,0x32302e);camTurn(m,[[-.0446,.0117],[-.0440,.0113],[-.0418,.0110]],ex,ey,60,0x0a0a0b);
  for(const[r0,r1,z,c]of[[.0110,.0100,-.0420,0x101112],[.0100,.0096,-.0424,0x26272a],[.0096,.0074,-.0423,0x08090a],[.0074,.0071,-.0426,0x1c1e20],[.0071,.0048,-.0425,0x0a0c0b],[.0048,.0045,-.0428,0x1d2119],[.0045,.0020,-.0427,0x0b0f0a],[.0020,.0001,-.0429,0x151d0e]])camTurn(m,[[z,r0],[z-.0006,r1]],ex,ey,52,c);
  for(const[x,y,r,c]of[[-.0043,.0040,.0010,0xe6ecec],[-.0035,.0049,.0004,0xc6d0d2],[.0008,.0001,.0006,0x9dbb4c],[-.0012,.0011,.0005,0xb9c56a],[.0022,-.0008,.0003,0x6d8a3a]])lid(m,[ex+x,ey+y,-.0436],2,-1,r,c,{mt:MT.PAINT,N:10});
  // the small ribbed wheel for your eyesight beside it: a ring with a hole
  gripRing(m,[cpx(871),cpy(200),-.0330],2,.0062,.0040,.0046,22,0x0f1011,{mt:MT.POLY});camTurn(m,[[-.0361,.0040],[-.0366,.0036],[-.0364,.0027],[-.0330,.0026]],cpx(871),cpy(200),28,0x17181a);
  // hot shoe
  m.box(CAMX-.011,.0300,-.010,CAMX+.011,.0328,.010,0x5a5d60,{mt:MT.STEEL,bv:.0006});m.box(CAMX-.007,.0324,-.0105,CAMX+.007,.0334,.010,R_,{mt:MT.POLY,bv:.0003});
  // the screen: a gap, a frame with round corners, black glass
  camPlate(m,camRound(360,517,950,939,17),-.0338,-.0320,.0002,0x040405);camPlate(m,camRound(364,521,946,935,14),-.0358,-.0320,.0011,0x1b1c1f);camPlate(m,camRound(374,531,936,917,7),-.0366,-.0345,.0003,0x050506);
  // round buttons: a dark gap, a rim of metal, a face that sinks in a little, and the sign
  const S=LOGO_.s,INK=0xd3d6de,B=(px,py,rp,s,k=1)=>{const x=cpx(px),y=cpy(py),r=rp*CPX;camTurn(m,[[-.0334,r+.00085],[-.0337,r+.0007],[-.0337,r-.0002]],x,y,40,0x030304);camTurn(m,[[-.0334,r],[-.0350,r*.99],[-.0357,r*.955],[-.0358,r*.915],[-.0355,r*.875]],x,y,44,0x4c4841,MT.GUN);camTurn(m,[[-.0355,r*.875],[-.0353,r*.55],[-.0353,.00002]],x,y,40,0x1b1c1f);if(s)camShape(m,S[s],x,y,CPX*k,-.03535,-.03552,0,INK)};
  B(280,441,36,'menu');B(379,441,32,'play');B(267,569,31,'i');B(266,654,31,'in');B(266,740,31,'out');B(267,826,31,'bin');B(949,389,31,'af');B(1025,925,28,'up2');B(1142,925,28,'f');
  // the small stick: a round, shining knob
  {const x=cpx(993),y=cpy(645),r=22*CPX;camTurn(m,[[-.0334,r+.0009],[-.0337,r+.0007],[-.0337,r-.0002]],x,y,36,0x030304);camTurn(m,[[-.0334,r],[-.0352,r*.99],[-.0359,r*.93],[-.0362,r*.80]],x,y,36,0x4c4841,MT.GUN);camTurn(m,[[-.0362,r*.80],[-.0366,r*.5],[-.0368,.00002]],x,y,32,0x202226)}
  // the pad with four ways: a deep gap, a polished edge with fine rays, a hollow disc, and OK in its middle
  {const x=cpx(1095),y=cpy(768),r=78*CPX,N=300;camTurn(m,[[-.0336,91*CPX],[-.0339,89*CPX],[-.0336,86*CPX],[-.0335,r]],x,y,72,0x070708);camTurn(m,[[-.0334,r],[-.0352,r*.995],[-.0359,r*.97]],x,y,72,0x3b3c40,MT.GUN);
    for(let i=0;i<N;i++){const a=i/N*6.28318,b=(i+1)/N*6.28318,w=Math.abs(Math.sin(i*12.9898)*43758.5)%1,c=[0x2a2b2e,0x323337,0x3f4146,0x55575d][w*w*4|0],r1=r*(.915-.085*w),t=(w-.5)*.55,n=u=>v3.norm([Math.cos(u+t)*.55,Math.sin(u+t)*.55,-1]),p=(u,R,z)=>[x+Math.cos(u)*R,y+Math.sin(u)*R,z];m.use(c,{mt:MT.GUN});m.face([p(a,r*.97,-.0359),p(b,r*.97,-.0359),p(b,r1,-.0357),p(a,r1,-.0357)],[n(a),n(b),n(b),n(a)],c)}
    camTurn(m,[[-.03565,r*.91],[-.0353,r*.70],[-.0350,r*.40]],x,y,72,0x212226,MT.GUN);camTurn(m,[[-.0350,r*.47],[-.0349,r*.43],[-.0349,r*.40]],x,y,48,0x040405);const q=30.5*CPX;camTurn(m,[[-.0348,q],[-.0361,q*.99],[-.0367,q*.95],[-.0368,q*.91],[-.0365,q*.87]],x,y,44,0x4c4841,MT.GUN);camTurn(m,[[-.0365,q*.87],[-.0364,.00002]],x,y,40,0x1b1c1f);camShape(m,S.ok,x,y,CPX*.94,-.0366,-.03668,0,INK);for(const[s,dx,dy]of[['up',1.5,-56],['dn',1,56],['le',-59,1],['ri',58,1]])camShape(m,S[s],cpx(1095+dx),cpy(768+dy),CPX*.95,-.0355,-.0359,0,0xc4c7cf)}
  // the wheel under the thumb lies in a window
  camPlate(m,camRound(1107,341,1216,386,5),-.0338,-.0320,.0002,0x030304);gripRing(m,[cpx(1162),cpy(382),-.0300],1,.0050,.0066,.0072,34,0x18191b);
  // THE LOGO: raised letters of brushed steel over their own shadow
  {const x=cpx(690.5),y=cpy(441),k=398/LOGO_.w*CPX;for(const q of LOGO_.l){camShape(m,{p:LOGO.rim(q,-2.2).I,c:q.c,t:q.t},x-.8*k,y-1.2*k,k,-.03358,-.03358,0,0x060607,MT.POLY);camShape(m,q,x,y,k,-.0335,-.0347,1.9,0x5d5c60,MT.GUN)}}
  // shutter button on the grip, the dial for the kinds of picture: a low broad ring under a higher one
  m.tube([[.004,.0035,.020],[.004,.0046,.021]],.0060,20,0x3a3d3f,{mt:MT.STEEL,cap:.35});camKnob(m,.1296,-.0120,-.0008,.0066,.0104,46,0x17181a);camKnob(m,.1296,-.0120,.0060,.0132,.0090,40,0x1c1d1f);
  // where the lens sits, a lug, and the strap: a grey band that hangs down at the left
  tubeZ(m,[[.018,.0335,CAMX,CAMY],[.0225,.0335,CAMX,CAMY]],{seg:44,cap:.03,col:K,mt:MT.POLY});tubeZ(m,[[.0222,.0300,CAMX,CAMY],[.0245,.0300,CAMX,CAMY]],{seg:44,cap:.03,col:0x9a9d9f,mt:MT.STEEL});m.tube([[.1440,-.0045,-.016],[.1486,-.0050,-.016],[.1510,-.0078,-.016],[.1520,-.0130,-.016],[.1521,-.0330,-.0165],[.1519,-.0575,-.017]],.00185,14,0x47484b,{mt:MT.NYLON,cap:.3});m.tube([[.036,-.012,.0205],[.036,-.012,.0222]],.0040,14,0x2a0f0f,{mt:MT.POLY,cap:.2})}
// the hands at the camera: gloves of dark fleece, down over the whole arm (flc in materials/shaders.js). The index finger lies flat over the shutter
function camHand(m,H){const a=m.f.length,c0=m.c.length;gloveHand(m,H);const F=m.f,C=(MT.FLAG+128+1)<<24>>>0;if(H===HANDS.C)for(let i=a;i<F.length;i+=8){const w=sstep(-.046,.004,F[i])*sstep(-.010,.003,F[i+1]);F[i]+=.0095*w;F[i+1]-=.0142*w}for(let i=c0;i<m.c.length;i++)m.c[i]=(C|0x34302f)>>>0}
