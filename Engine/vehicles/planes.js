"use strict";
// JET PLANES: three Sukhoi fighters. They are drawn in real metres and then made a little smaller, so that they
// fit the hangar. Every one keeps its own paint in all seasons (materials 26, 27 and 28 in materials/shaders.js)

const JET=.84;
// makes a finished vehicle smaller, with its glass, colliders and moving parts
function shrink(k,s){const S=new Set([k.m,...k.subs.map(q=>q.m)]);for(const m of S)for(let i=0;i<m.f.length;i+=8)for(let j=0;j<3;j++)m.f[i+j]*=s;for(const q of k.subs){q.pv=q.pv.map(v=>v*s);if(q.r)q.r*=s}for(const g of k.g)g.P=g.P.map(p=>p.map(v=>v*s));for(const c of k.c)for(let i=0;i<6;i++)c[i]*=s}
// a wing or fin: outline Q as [a,b] pairs, sharp edges all round (bevel B wide), thickness t, thinner where thin(a,b) says.
// F puts a point [height above the middle of the blade, a, b] into the plane
function foil(m,Q,B,t,col,mt,F,thin=()=>1){const T=new Mesh();T.extrude(Q,-B,B,B,col,{mt});const f=T.f,O=F([0,0,0]);for(let i=0;i+2<T.n;i+=3){const P=[],N=[];for(let j=0;j<3;j++){const q=(i+j)*8,x=f[q],b=f[q+1],a=f[q+2],k=t/2/B*thin(a,b);P.push(F([x*k,a,b]));const n=v3.norm([f[q+3]/Math.max(k,.02),f[q+5],f[q+4]]);N.push(v3.norm(v3.sub(F(n),O)))}m.mt=mt;m.face(P,N,col)}}
// a flat five-pointed star, lying at c with the directions u and v
function star5(m,c,u,v,r,n){const P=(q,a)=>v3.add(v3.add(c,u,Math.sin(a)*q),v,Math.cos(a)*q);for(const[k,col,l]of[[1.22,0xe9e6da,0],[1,0xb3211c,.004]]){m.mt=GEL;for(let i=0;i<5;i++){const a=i*1.25664,z=v3.mul(n,l);for(const s of[-1,1])m.face([c,P(r*k,a),P(r*k*.42,a+s*.62832)].map(p=>v3.add(p,z)),[n,n,n],col)}}}
// board number, built from strokes
const DIG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',7:'abc',8:'abcdefg',9:'abcdfg'};
function boardNo(m,txt,x,y,z,h,s,col){const w=h*.5,t=h*.15;[...txt].forEach((c,i)=>{const z0=z-s*(i*(w+t*1.6)),B=(a,b,d,e)=>m.box(x-.004,y+b,Math.min(z0-s*a,z0-s*d),x+.004,y+e,Math.max(z0-s*a,z0-s*d),col,{mt:GEL,bv:0}),S={a:[0,h-t,w,h],d:[0,0,w,t],g:[0,h/2-t/2,w,h/2+t/2],b:[w-t,h/2,w,h],c:[w-t,0,w,h/2],f:[0,h/2,t,h],e:[0,0,t,h/2]};for(const q of DIG[c])B(...S[q])})}
function missile(m,x,y,z,l,r,big){m.tube([[x,y,z+l/2],[x,y,z+l/2-r*3],[x,y,z-l/2]],[r*.3,r,r],10,0xd9dbd6,{mt:GEL,cap:.8});m.tube([[x,y,z-l/2],[x,y,z-l/2-.03]],r*.75,8,0x1a1a1a,{mt:4,cap:.1});m.tube([[x,y,z+l*.12],[x,y,z+l*.08]],r*1.02,10,0x8a5a24,{mt:GEL,cap:0});if(Mesh.lod)return;for(let i=0;i<4;i++){const a=i*1.5708+.785,c=Math.cos(a),s=Math.sin(a),P=(q,Z)=>[x+c*q,y+s*q,Z];for(const[z0,z1,h]of[[z-l*.46,z-l*.3,r*(big?3.2:2.6)],[z+l*.18,z+l*.27,r*2.4]]){m.mt=GEL;for(const e of[-1,1])m.quad(P(r,z0),P(r,z1),P(h,z0+(z1-z0)*.35),P(h,z0),0xc9ccc6,v3.add(P(r,z0),[-s*e,c*e,0]))}}}
// one plane. o: paint, the row of round sections nose to tail, cockpit, and what tells the three types apart
function flanker(k,o){const m=k.m,L=Mesh.lod,c=o.col,mt=o.mt,DK=0x2a2c2e,G=0x9aa3a6,R=o.body,wide=o.wide;
  // body: the nose cone has its own colour
  const cut=o.cone,bodyT=(A,col,mat,cap)=>m.tube(A.map(q=>[0,q[3],q[0]]),A.map(q=>[q[1],q[2]]),26,col,{mt:mat,cap,sq:0});bodyT(R.slice(0,cut+1),o.nose,GEL,.6);bodyT(R.slice(cut),c,mt,.4);
  if(o.probe)rod(k,[[0,R[0][3],R[0][0]-.05],[0,R[0][3],R[0][0]+(wide?.9:1.15)]],.024,0xb9bcb8,4);
  // the wide flat middle between the engines
  m.tube([[0,2.86,3.6],[0,2.86,2.2],[0,2.86,.2],[0,2.86,-4],[0,2.84,-7.4],[0,2.84,-8.3]],[[1.15,.08],[1.7,.2],[2.2,.3],[2.3,.28],[2.1,.17],[1.6,.06]],22,c,{mt,sq:.12,cap:.2});
  for(const s of[-1,1]){const W=(h=2.9,dih=0)=>([u,a,b])=>[s*b,h+u+dih*Math.max(0,b-2.2),a];
    // wing with the curved root that runs up to the cockpit
    foil(m,[[wide?7:6.7,wide?1:.45],[5.9,wide?1.2:.78],[4.4,1.18],[2.9,1.6],[1.65,2.15],[-3.05,7.05],[-4.75,7.05],[-4.9,2.3],[-6.6,2.25],[-6.6,.3],[6,.3]],.26,.3,c,mt,W(2.92,-.02),(a,b)=>lerp(1,.34,clamp((b-1.4)/5.6,0,1))*(a>2.5?.5:1));
    // rail and missile at the tip
    m.tube([[s*7.12,2.82,-2.5],[s*7.12,2.82,-5.1]],[.07,.07],8,c,{mt,cap:.8});if(o.tip)missile(m,s*7.12,2.62,-3.2,3,.075);
    if(o.canard)foil(m,[[4.55,.9],[2.75,3.25],[1.95,3.25],[2.55,.9]],.12,.1,c,mt,W(3.0,.03),(a,b)=>lerp(1,.4,(b-1)/2.2));
    // tail planes, fins, small fins underneath
    foil(m,[[-6.1,2.35],[-8.75,4.95],[-9.95,4.95],[-9.35,2.35]],.16,.13,c,mt,W(2.72),(a,b)=>lerp(1,.4,(b-2.3)/2.6));
    const V=([u,a,b])=>[s*(2.18+u),b,a],cu=5.1,O=o.square?[[-3.9,2.95],[-6.75,5.85],[-8.7,5.85],[-8.75,4.1],[-7.75,2.95]]:[[-3.9,2.95],[-6.55,5.55],[-6.95,5.85],[-8.45,5.85],[-8.75,4.1],[-7.75,2.95]];
    foil(m,O,.14,.17,c,mt,V,(a,b)=>lerp(1,.45,(b-3)/2.8));if(o.tips)foil(m,[[-6.42,5.42],[-6.95,5.87],[-8.47,5.87],[-8.545,5.42]],.1,.17,o.tips,GEL,V,()=>.62);
    // the darker moving part of the fin
    if(o.rud)foil(m,[[-7.75,3.35],[-8.05,5.4],[-8.63,5.4],[-8.7,4.1],[-8.05,3.35]],.05,.15,o.rud,GEL,V,()=>1);
    foil(m,[[-5.1,2.45],[-7.5,2.45],[-7.95,1.62],[-6.35,1.62]],.08,.08,c,mt,([u,a,b])=>[s*(2.2+u),b,a]);
    m.tube([[s*2.16,2.8,-3.2],[s*2.18,2.8,-5],[s*2.18,2.78,-8.4],[s*2.18,2.78,-9.7]],[[.12,.12],[.34,.24],[.32,.24],[.12,.1]],14,c,{mt,sq:.2,cap:.4});
    // engine: raked intake, long housing, dark nozzle
    m.tube([[s*1.22,2.02,2.0],[s*1.22,2.02,.6],[s*1.22,2.06,-1.6]],[[.52,.5],[.54,.54],[.6,.6]],18,c,{mt,sq:.6,cap:0});m.tube([[s*1.22,2.06,-1.6],[s*1.22,2.16,-4],[s*1.22,2.36,-6.4],[s*1.22,2.44,-7.3]],[[.62,.6],[.7,.66],[.66,.64],[.6,.58]],20,c,{mt,cap:.1});
    for(const e of[-1,1])m.extrude([[1.95,2.52],[3.05,2.62],[2.9,2.4],[1.95,1.5]],s*1.22+e*.5-.03,s*1.22+e*.5+.03,.01,c,{mt});m.box(s*1.22-.53,2.5,1.9,s*1.22+.53,2.64,3.05,c,{mt,bv:0});m.box(s*1.22-.53,1.49,1.6,s*1.22+.53,1.55,2.02,c,{mt,bv:0});m.box(s*1.22-.48,1.55,1.7,s*1.22+.48,2.52,1.74,0x07090a,{mt:12,bv:0});m.quad([s*1.22-.48,2.49,1.75],[s*1.22+.48,2.49,1.75],[s*1.22+.48,2.49,3],[s*1.22-.48,2.49,3],0x14181a,[0,9,2]);
    m.tube([[s*1.22,2.44,-7.25],[s*1.22,2.46,-7.7],[s*1.22,2.47,-8.4],[s*1.22,2.48,-9]],[.6,.61,.56,.46],20,0x2d2b2b,{mt:4,cap:0});if(!L)for(const[z,r]of[[-7.6,.618],[-8.1,.592],[-8.55,.54]])m.tube([[s*1.22,2.46,z],[s*1.22,2.46,z-.05]],r,20,0x4a4442,{mt:4,cap:0});m.tube([[s*1.22,2.48,-8.45],[s*1.22,2.48,-8.4]],.5,18,0x120f0e,{mt:4,cap:.05});
    {const B=k.sub('burn',[s*1.22,2.48,-8.5]);if(k.mv){B.tube([[s*1.22,2.48,-8.6],[s*1.22,2.48,-9.3],[s*1.22,2.48,-10.4],[s*1.22,2.48,-11.6]],[.36,.33,.2,.03],14,0xff9a3c,{lit:0,cap:.2});B.tube([[s*1.22,2.48,-8.6],[s*1.22,2.48,-9.6],[s*1.22,2.48,-10.4]],[.24,.16,.02],12,0xcfe2ff,{lit:0,cap:.2})}}
    // stars on the wings and fins, number on the intakes, lights at the wing tips
    star5(m,[s*4.7,2.965,-2.75],[1,0,0],[0,0,1],.52,[0,1,0]);star5(m,[s*2.275,4.35,-7],[0,0,1],[0,1,0],.4,[s,0,0]);boardNo(m,o.no,s*1.785,1.8,s>0?1.4:.35,.62,s,o.noc);m.box(s*7.1-.05,2.88,-2.75,s*7.1+.05,2.95,-2.6,s>0?0xff3020:0x30ff60,{lit:0,bv:0});
    // pylons and the four missiles you can fire
    for(const x of[3.75,5.2])m.extrude([[-1.5,2.9],[-3.6,2.9],[-3.4,2.55],[-1.8,2.55]],s*x-.04,s*x+.04,.01,c,{mt});
    // main wheels
    const g=k.sub(s>0?'gearL':'gearR',[s*2.0,2.3,-1.7]);g.tube([[s*2.0,2.3,-1.65],[s*2.2,.62,-1.7]],[.1,.075],10,0xc9ccc8,{mt:GEL,cap:.2});g.tube([[s*1.95,1.9,-.9],[s*2.18,.95,-1.68]],[.04,.04],8,0xaeb2ae,{mt:4,cap:.2});g.wheel(.5,.17,12,0x1f1f1d,0x7f8a86,[s*2.36,.5,-1.7]);g.box(s*2.02-.03,1.05,-2.2,s*2.02+.03,2.2,-1.25,c,{mt,bv:0})}
  [[1,3.75],[-1,3.75],[1,5.2],[-1,5.2]].forEach(([s,x],i)=>{const q=k.sub('ms'+i,[s*x,2.4,-2.4]);missile(q,s*x,2.42,-2.3,3.3,.095,1)});
  {const z=o.leg,g=k.sub('gearN',[0,2.1,z]);g.tube([[0,2.2,z],[0,.5,z+.08]],[.085,.065],10,0xc9ccc8,{mt:GEL,cap:.2});if(wide)for(const s of[-1,1])g.wheel(.34,.1,12,0x1f1f1d,0x7f8a86,[s*.17,.34,z+.08]);else g.wheel(.34,.13,12,0x1f1f1d,0x7f8a86,[0,.34,z+.08]);g.tube([[0,1.05,z+.12],[0,1.05,z+.17]],.1,10,0xfff2cf,{lit:0,cap:.2});g.box(-.03,.95,z-.42,.03,1.9,z-.36,0xaeb2ae,{mt:4,bv:0})}
  // cannon in the root of the right wing, air brake seam, aerials
  m.tube([[-1.02,3.12,5.6],[-1.02,3.12,4.6]],.07,8,DK,{mt:4,cap:.2});rod(k,[[0,o.spine,-.6],[.0,o.spine+.42,-1]],.02,DK,4);if(!L){for(const z of[1.1,-1.3,-3.4])m.tube([[0,o.at(z)[2],z+.012],[0,o.at(z)[2],z-.012]],[o.at(z)[0]*1.012,o.at(z)[1]*1.012].map((v,i,a)=>[a[0],a[1]]),26,0x4b565a,{mt:GEL,cap:0});if(o.irst)m.blob([.0,o.irst[0],o.irst[1]],[.13,.13,.14],1,0,0x1c2328,{mt:4})}
  o.canopy(k,m);
  k.col(-1.9,1.45,-8.6,1.9,3.15,3);k.col(-(wide?1.1:.75),1.95,3,wide?1.1:.75,wide?3.7:3.4,wide?9.4:8.6);k.col(-(wide?.95:.52),wide?3.7:3.4,2.9,wide?.95:.52,4.1,wide?6.4:6.2,2);k.col(-.8,3.15,-6,.8,3.6,3,6);k.col(-.35,2.45,-(wide?12.7:11),.35,3.25,-8.6);for(const s of[-1,1]){const X=(a,b)=>[Math.min(s*a,s*b),Math.max(s*a,s*b)];for(const[a,b,z0,z1]of[[1.9,3.6,-4.9,1.2],[3.6,5.3,-4.85,-.2],[5.3,7.1,-4.8,-1.8],[2.3,4.9,-9.8,-6.5]]){const[p,q]=X(a,b);k.col(p,2.7,z0,q,3.02,z1,6)}{const[p,q]=X(2.08,2.28);k.col(p,3,-8.6,q,5.85,-4.6,6)}{const[p,q]=X(2.05,2.6);k.col(p,0,-2.2,q,2.7,-1.2,4)}}
  shrink(k,JET)}
// round sections: z, half width, half height, height of the middle
const jetAt=R=>z=>{let i=0;while(i<R.length-2&&R[i+1][0]>z)i++;const a=R[i],b=R[i+1],q=clamp((a[0]-z)/(a[0]-b[0]),0,1);return[1,2,3].map(j=>lerp(a[j],b[j],q))};
const FL27=[[9.7,.05,.05,2.34],[9.3,.17,.17,2.35],[8.6,.33,.33,2.38],[7.75,.47,.48,2.45],[7,.56,.6,2.53],[6,.64,.74,2.65],[5,.7,.82,2.75],[3.5,.76,.88,2.86],[2,.84,.84,2.95],[0,.96,.72,2.98],[-2,1,.62,2.96],[-4.5,.9,.5,2.92],[-7,.55,.4,2.86],[-9,.36,.34,2.84],[-10.6,.22,.22,2.84],[-11.3,.1,.1,2.84]],
  FL34=[[10.7,.14,.05,2.3],[10.3,.4,.15,2.31],[9.5,.68,.3,2.36],[8.5,.88,.47,2.45],[7.5,1.0,.63,2.52],[6.2,1.1,.72,2.55],[5,1.14,.8,2.6],[3.5,1.12,.96,2.8],[2,1.05,.98,2.98],[0,1,.82,3],[-2,1,.66,2.98],[-4.5,.92,.54,2.95],[-7,.64,.46,2.92],[-9,.48,.43,2.94],[-11,.42,.42,2.97],[-12.4,.3,.3,3],[-13,.1,.1,3]];
// the drop-shaped canopy of the Su-27 and Su-35
function bubble(k,m,fr){const S=[[6.95,.2,3.1,.05],[6.0,.47,3.24,.62],[5.05,.53,3.4,.74],[4.05,.48,3.52,.56],[3.05,.27,3.66,.16]],A=[.12,.85,1.5708,2.29,3.0216],P=(q,a)=>[Math.cos(a)*q[1],q[2]+Math.sin(a)*q[3],q[0]];for(let i=0;i<S.length-1;i++)for(let j=0;j<4;j++)k.glass([P(S[i],A[j]),P(S[i],A[j+1]),P(S[i+1],A[j+1]),P(S[i+1],A[j])],[0,3.2,(S[i][0]+S[i+1][0])/2]);
  const arc=(q,r,o=.0)=>rod(k,[0,.4,.8,1.2,1.57,1.94,2.34,2.74,3.14].map(a=>v3.add(P(q,a),[Math.cos(a)*o,Math.sin(a)*o,0])),r,fr,0);arc(S[1],.036);arc(S[3],.03);for(const s of[-1,1])rod(k,S.map(q=>[s*q[1],q[2]+.02,q[0]]),.035,fr,0);
  const T=0x15191a;m.mt=12;m.quad([-.42,3.46,5.9],[.42,3.46,5.9],[.44,3.7,3.7],[-.44,3.7,3.7],T,[0,0,5]);m.box(-.36,3.3,5.75,.36,3.62,6.15,T,{mt:12,bv:0});m.box(-.1,3.6,5.95,.1,3.78,6,0x3d5a50,{mt:4,bv:0});m.box(-.24,3.5,4.18,.24,4.16,4.34,0x2f3631,{mt:10,bv:.03});m.box(-.17,3.98,4.2,.17,4.2,4.42,0x24292a,{mt:10,bv:.03})}
def('su34','Su-34 bomber',5,k=>{const R=FL34,F=0x3f7f80;flanker(k,{body:R,at:jetAt(R),cone:3,col:0x4f9d9c,mt:26,nose:0xcfd2cc,probe:1,wide:1,canard:1,tip:1,square:0,no:'03',noc:0xb3211c,leg:4.6,spine:3.8,canopy(k,m){
  // two seats side by side under a wide armoured cockpit
  const V=(s,q)=>[s*q[0],q[1],q[2]],A=[[0,3.2,7.55],[.6,3.13,7.2],[1.0,3.2,6.1],[1.05,3.42,4.6]],B=[[0,4.0,6.2],[.5,3.95,6.05],[.8,3.88,5.45],[.86,3.88,4.5]],fr=0x2e5f61;
  for(const s of[-1,1]){k.glass([V(s,A[0]),V(s,A[1]),V(s,B[1]),V(s,B[0])],[0,3.4,5.4]);k.glass([V(s,A[1]),V(s,A[2]),V(s,B[2]),V(s,B[1])],[0,3.4,5]);k.glass([V(s,A[2]),V(s,A[3]),V(s,B[3]),V(s,B[2])],[0,3.4,5]);for(const p of[[B[0],B[1],B[2],B[3]],[A[1],B[1]],[A[2],B[2]],[A[3],B[3]],[A[0],A[1],A[2],A[3]]])rod(k,p.map(q=>V(s,q)),.03,fr,0);
    // the body closes up to the lower edge of the windows
    {const D=[[.93,2.7,7.15],[1.09,2.68,6.1],[1.135,2.7,4.45]],n=[[.62,.72,.3],[.86,.5,.08],[.9,.44,0]].map(v3.norm),E=[A[1],A[2],[1.05,3.44,4.45]];m.mt=26;for(let i=0;i<2;i++)m.face([V(s,E[i]),V(s,E[i+1]),V(s,D[i+1]),V(s,D[i])],[n[i],n[i+1],n[i+1],n[i]].map(q=>[s*q[0],q[1],q[2]]),0x4f9d9c);m.face([V(s,[0,3.2,7.58]),V(s,E[0]),V(s,D[0]),V(s,[.5,2.95,7.62])],[[0,.95,.3],n[0],n[0],[.3,.9,.3]].map((q,i)=>v3.norm([s*q[0],q[1],q[2]])),0x4f9d9c)}
    // roof with a hatch over each seat
    const T=[0,4.12,5.9],U=[0,4.17,4.5],n=[0,1,0];m.mt=26;m.face([B[0],B[1],[.5,4.05,5.7],T].map(q=>V(s,q)),[n,n,n,n],0x4f9d9c);m.face([B[1],B[2],[.5,4.05,5.7]].map(q=>V(s,q)),[n,n,n],0x4f9d9c);m.face([B[2],B[3],[.62,4.06,4.5],[.5,4.05,5.7]].map(q=>V(s,q)),[n,n,n,n],0x4f9d9c);m.face([T,[.5,4.05,5.7],[.12,4.115,5.7]].map(q=>V(s,q)),[n,n,n],0x4f9d9c);m.face([T,[.12,4.115,5.7],[.12,4.155,4.7],U].map(q=>V(s,q)),[n,n,n,n],0x4f9d9c);m.face([U,[.12,4.155,4.7],[.62,4.065,4.7],[.62,4.06,4.5]].map(q=>V(s,q)),[n,n,n,n],0x4f9d9c);k.glass([[.12,4.115,5.7],[.5,4.05,5.7],[.6,4.065,4.7],[.12,4.155,4.7]].map(q=>V(s,q)),[0,3.4,5]);
    for(const y of[0])m.box(s*.42-.23,3.2,4.62,s*.42+.23,4.0,4.78,0x2f3631,{mt:10,bv:.03})}
  rod(k,[[0,3.2,7.55],[0,4,6.2],[0,4.12,5.9]],.035,fr,0);m.mt=12;m.quad([-.9,3.2,6.5],[.9,3.2,6.5],[1,3.42,4.5],[-1,3.42,4.5],0x15191a,[0,0,5]);m.box(-.7,3.1,6.15,.7,3.45,6.45,0x15191a,{mt:12,bv:0});m.quad([-1.02,3.4,4.5],[1.02,3.4,4.5],[.62,4.05,4.5],[-.62,4.05,4.5],0x15191a,[0,3.5,-9]);
  m.tube([[0,3.36,4.55],[0,3.36,3.4],[0,3.36,1.6],[0,3.3,-.6],[0,3.2,-3]],[[1.0,.8],[.96,.82],[.82,.72],[.62,.5],[.3,.16]],22,0x4f9d9c,{mt:26,cap:.05})}})});
def('su35','Su-35 fighter',5,k=>flanker(k,{body:FL27,at:jetAt(FL27),cone:3,col:0x7f97a8,mt:27,nose:0x4a525a,probe:1,square:1,tip:0,rud:0x39434c,no:'21',noc:0xb3211c,leg:4.3,spine:3.62,irst:[3.2,7.0],canopy(k,m){bubble(k,m,0x5f7486)}}));
def('su27','Su-27 fighter',5,k=>flanker(k,{body:FL27,at:jetAt(FL27),cone:3,col:0xb4c2ca,mt:28,nose:0xe6e2d3,probe:1,square:0,tip:1,tips:0xe6e2d3,no:'33',noc:0x23508c,leg:4.3,spine:3.62,irst:[3.2,7.0],canopy(k,m){bubble(k,m,0x90a2ae)}}));
Object.assign(SEATS,{su34:[.42*JET,2.8*JET,5.12*JET],su35:[0,2.93*JET,4.72*JET],su27:[0,2.93*JET,4.72*JET]});
