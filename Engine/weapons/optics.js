"use strict";
// RIFLE SCOPES, seen from close by: eyepiece with a rubber ring, ring for the zoom, knobs that can be gripped, two split mounts with their
// screws, a bell with a sunshade, and glass that lies deep inside and mirrors the sky. All measures in metres, z points forward

const SCOPEC=0x1b1c1e;
// a ring with teeth, for knobs: C middle, ax 0 x 1 y 2 z, h how long, r inner and q outer radius, N teeth
function gripRing(m,C,ax,h,r,q,N,col,o={}){m.use(col,{mt:o.mt??MT.GUN});const b=(ax+1)%3,c=(ax+2)%3,at=(a,R,t)=>{const p=[...C];p[ax]+=t;p[b]+=Math.cos(a)*R;p[c]+=Math.sin(a)*R;return p},dir=a=>{const n=[0,0,0];n[b]=Math.cos(a);n[c]=Math.sin(a);return n},A=[0,0,0],B=[0,0,0];A[ax]=-1;B[ax]=1;const w=6.28318/N;
  for(let i=0;i<N;i++){const a=i*w,T=[[a,r],[a+w*.18,q],[a+w*.62,q],[a+w*.80,r],[a+w,r]];for(let j=0;j<4;j++){const[x,R]=T[j],[y,S]=T[j+1],d=j===0?-.8:j===2?.8:0,n=v3.norm(v3.add(dir((x+y)/2),dir((x+y)/2+1.5708),d));m.face([at(x,R,0),at(y,S,0),at(y,S,h),at(x,R,h)],[n,n,n,n],col);for(const[t,k]of[[0,A],[h,B]])m.face([at(x,R,t),at(y,S,t),at(y,r*.6,t),at(x,r*.6,t)],[k,k,k,k],col)}}}
// a flat round lid with a soft edge
function lid(m,C,ax,s,r,col,o={}){m.use(col,{mt:o.mt??MT.GUN});const b=(ax+1)%3,c=(ax+2)%3,N=o.N||28,p=(a,R,t)=>{const q=[...C];q[ax]+=t*s;q[b]+=Math.cos(a)*R;q[c]+=Math.sin(a)*R;return q},n=(a,k)=>{const q=[0,0,0];q[ax]=s*(1-k);q[b]=Math.cos(a)*k;q[c]=Math.sin(a)*k;return v3.norm(q)},e=Math.min(.0012,r*.15);for(let i=0;i<N;i++){const a=i/N*6.28318,d=(i+1)/N*6.28318;m.face([p(a,r,0),p(d,r,0),p(d,r-e,e),p(a,r-e,e)],[n(a,1),n(d,1),n(d,.1),n(a,.1)],col);m.face([[...p(0,0,e)],p(a,r-e,e),p(d,r-e,e)],[n(0,0),n(a,0),n(d,0)],col)}}
// a tube seen from inside, and the glass at its end. d: 1 looks forward, -1 back
function bore(m,y,z0,z1,R0,R1,col){m.use(col,{mt:MT.POLY});const N=36;for(let i=0;i<N;i++){const a=i/N*6.28318,b=(i+1)/N*6.28318,p=(t,R,z)=>[Math.cos(t)*R,y+Math.sin(t)*R,z],n=t=>[-Math.cos(t),-Math.sin(t),0];m.face([p(a,R0,z0),p(b,R0,z0),p(b,R1,z1),p(a,R1,z1)],[n(a),n(b),n(b),n(a)],col)}}
function lens(m,y,z,R,d,h){m.use(0x101014,{mt:MT.LENS});const N=36,K=5,p=(t,k)=>[Math.cos(t)*R*k,y+Math.sin(t)*R*k,z+d*h*(1-k*k)],n=(t,k)=>v3.norm([Math.cos(t)*k*2*h/R,Math.sin(t)*k*2*h/R,d]);for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i/N*6.28318,b=(i+1)/N*6.28318,k=j/K,q=(j+1)/K;m.face(j?[p(a,k),p(b,k),p(b,q),p(a,q)]:[p(a,0),p(b,q),p(a,q)],j?[n(a,k),n(b,k),n(b,q),n(a,q)]:[n(a,0),n(b,q),n(a,q)],0x101014)}}
const screw=(m,C,ax,s,r)=>{lid(m,C,ax,s,r,0x3a3c3e,{mt:MT.STEEL,N:12});const q=[...C];q[ax]+=s*.0013;lid(m,q,ax,s*.2,r*.5,0x08090a,{mt:MT.POLY,N:6})};

// z: the eyepiece, y: height of the middle, L: length, r: tube, ro: eyepiece, base: height of the rail it sits on
function rifleScope(m,z,y,L,r,ro,base,C=SCOPEC){const Z=q=>z+q,T=(a,o={})=>tubeZ(m,a.map(([q,R])=>[Z(q),R]),{y,col:C,seg:40,cap:0,...o}),re=ro*1.02,rb=ro*1.17;
  // eyepiece: rubber, body, white line, ring for the zoom with its small lever
  T([[0,re*.86],[.0008,re*.95],[.003,re],[.013,re],[.0145,re*.97]],{col:0x0e0f10,mt:MT.POLY});T([[.0145,re*.93],[.040,re*.93],[.048,re*.88],[.052,re*.78]]);T([[.0162,re*.945],[.0172,re*.945]],{col:0x8e9088,mt:MT.PAINT});
  gripRing(m,[0,y,Z(.053)],2,.014,r*1.20,r*1.32,44,0x141517);T([[.0665,r*1.26],[.0700,r*1.18],[.074,r]]);m.box(-.003,y+r*1.2,Z(.056),.003,y+r*1.62,Z(.064),0x141517,{mt:MT.GUN,bv:.0012});
  bore(m,y,Z(0),Z(.012),re*.86,re*.80,0x050506);lens(m,y,Z(.0115),re*.81,-1,.0022);
  // the tube, thicker in the middle where the knobs sit
  const c=L*.47;T([[.073,r],[c-.030,r],[c-.024,r*1.13],[c+.024,r*1.13],[c+.030,r],[L*.665,r],[L*.70,r*1.10],[L*.775,rb*.93],[L*.80,rb],[L*.80+.012,rb]],{seg:44});
  T([[L*.80+.012,rb*1.0],[L*.80+.0128,rb*1.035],[L*.80+.0165,rb*1.035],[L*.80+.0173,rb]]);T([[L*.80+.0173,rb],[L-.004,rb],[L-.001,rb*1.012],[L,rb*.985],[L+.0004,rb*.92]],{seg:44});
  bore(m,y,Z(L),Z(L-.022),rb*.92,rb*.86,0x050506);lens(m,y,Z(L-.021),rb*.87,1,.0032);
  // knob on top: base with a scale, grip, lid with a slot for a coin
  const zt=Z(c),yt=y+r*1.10;m.tube([[0,yt-.003,zt],[0,yt+.0042,zt],[0,yt+.0052,zt]],[.0128,.0128,.0119],32,C,{mt:MT.GUN,cap:0});for(let i=0;i<30;i++){const a=i/30*6.28318,h=i%5?.0011:.0021;m.box(Math.sin(a)*.01288-.0002,yt+.0040-h,zt+Math.cos(a)*.01288-.0002,Math.sin(a)*.01288+.0002,yt+.0040,zt+Math.cos(a)*.01288+.0002,0xc9cac2,{mt:MT.PAINT,bv:0})}
  m.tube([[0,yt+.0050,zt],[0,yt+.0072,zt]],.0106,28,0x0c0d0e,{mt:MT.GUN,cap:0});gripRing(m,[0,yt+.0070,zt],1,.0105,.0112,.0121,36,C);m.tube([[0,yt+.0172,zt],[0,yt+.0190,zt]],.0113,32,C,{mt:MT.GUN,cap:0});lid(m,[0,yt+.0190,zt],1,1,.0113,C);m.box(-.0058,yt+.0196,zt-.0008,.0058,yt+.0204,zt+.0008,0x060607,{mt:MT.POLY,bv:0});
  // the one for left and right under its cap, and the one for the distance on the other side
  const xs=r*1.08;m.tube([[-xs+.003,y,zt],[-xs-.0045,y,zt]],.0122,30,C,{mt:MT.GUN,cap:0});gripRing(m,[-xs-.0140,y,zt],0,.0098,.0110,.0118,34,C);lid(m,[-xs-.0140,y,zt],0,-1,.0109,C);
  m.tube([[xs-.003,y,zt],[xs+.0035,y,zt]],.0150,32,C,{mt:MT.GUN,cap:0});gripRing(m,[xs+.0035,y,zt],0,.0100,.0136,.0147,40,C);lid(m,[xs+.0133,y,zt],0,1,.0136,C);for(let i=0;i<12;i++){const a=i/12*6.28318;m.box(xs+.0141,y+Math.sin(a)*.0112-.0004,zt+Math.cos(a)*.0112-.0004,xs+.0147,y+Math.sin(a)*.0112+.0004,zt+Math.cos(a)*.0112+.0004,0xc9cac2,{mt:MT.PAINT,bv:0})}
  // two mounts: upper and lower half with a gap, four screws, a foot on the rail with its clamp and nut
  for(const q of[L*.305,L*.615]){const g=Z(q),R=r*1.20,b=base;for(const[a0,a1]of[[.05,3.09],[3.19,6.23]]){m.use(0x232527,{mt:MT.GUN});const N=18,hw=.0085,P=(i,R,t)=>{const a=lerp(a0,a1,i/N);return[Math.cos(a)*R,y+Math.sin(a)*R,g+t]},D=i=>{const a=lerp(a0,a1,i/N);return[Math.cos(a),Math.sin(a),0]},F=[0,0,1],K=[0,0,-1];for(let i=0;i<N;i++){m.face([P(i,R,-hw),P(i+1,R,-hw),P(i+1,R,hw),P(i,R,hw)],[D(i),D(i+1),D(i+1),D(i)],0x232527);m.face([P(i,R,hw),P(i+1,R,hw),P(i+1,r*.98,hw),P(i,r*.98,hw)],[F,F,F,F],0x232527);m.face([P(i,R,-hw),P(i+1,R,-hw),P(i+1,r*.98,-hw),P(i,r*.98,-hw)],[K,K,K,K],0x232527)}}
    for(const s of[-1,1]){m.box(s*R-.0036,y-.0062,g-.0085,s*R+.0036,y-.0003,g+.0085,0x232527,{mt:MT.GUN,bv:.0012});m.box(s*R-.0036,y+.0003,g-.0085,s*R+.0036,y+.0058,g+.0085,0x232527,{mt:MT.GUN,bv:.0012});for(const t of[-.0045,.0045])screw(m,[s*R*1.02,y+.0058,g+t],1,1,.0021)}
    m.extrude([[g-.0085,y-r*.9],[g+.0085,y-r*.9],[g+.0105,b+.006],[g+.0125,b+.001],[g+.0125,b-.004],[g-.0125,b-.004],[g-.0125,b+.001],[g-.0105,b+.006]],-.0098,.0098,.0014,0x232527,{mt:MT.GUN});m.box(-.0142,b-.0068,g-.0122,.0142,b+.0018,g+.0122,0x232527,{mt:MT.GUN,bv:.0016});m.tube([[.0138,b-.0022,g],[.0188,b-.0022,g]],.0044,6,0x3a3c3e,{mt:MT.STEEL,cap:.1});screw(m,[-.0142,b-.0022,g],0,-1,.0032)}}
