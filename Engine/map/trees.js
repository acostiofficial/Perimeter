"use strict";
// MOUNTAIN TREES: firs of every age, dead trees and logs. The shapes are the models of map/forest-models.js (by LOLIPOP and Dari,
// CC BY 4.0). Here they get their size, their light and their place in the game.
// Each has five steps: close by (0), up to about 45 metres (1), up to about 110 metres (2), far away (3), the other end of the map (4).
// Mesh.form says which shape is being built, map/parts.js builds them all and map/wild.js picks one for each tree

// the numbers of one step, unpacked once
const forestPart=(()=>{const C=new Map();return(name,p,l)=>{const L=FOREST[name][p];if(!L)return null;l=Math.min(l,L.length-1);const key=name+p+l;let q=C.get(key);if(!q){const[c,n,s,us,t]=L[l],b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);C.set(key,q={c,P:new Int16Array(u.buffer,0,c*3),U:new Int16Array(u.buffer,c*6,c*2),N:new Int8Array(u.buffer,c*10,c*3),I:new Uint16Array(u.buffer,c*13+(c&1),n),s:s/32767,us:us/32767})}return q}})();
// surfaces 40 to 42: old bark, branches and the bark of firs, from the pictures in textures/trees
const BARK=40,TWIG=41,FBARK=42;
// put a model into k. o.h: how much taller, o.w: how much wider, o.mir: seen in a mirror, o.r: turned, o.c / o.b: colour of branches and bark
// one tuft of the pack: which (map/grass-models.js), where, size, turn, colour
const TUFT=43;
function packTuft(k,i,x,z,s,r,col=0xa2a2a2){const m=k.f,[h,,P]=TUFTS[i],c=Math.cos(r),n=Math.sin(r);m.pk=1;m.mt=TUFT;for(let q=0;q<P.length;q+=5){const a=P[q],b=P[q+2];m.vert([x+(a*c+b*n)*s,P[q+1]*s,z+(b*c-a*n)*s],[a*.4,1,b*.4],P[q+3],P[q+4],shade(col,.72+.34*P[q+1]/h))}}
function packTree(k,name,o,step=Mesh.lod){const m=k.f,h=o.h,w=(o.mir?-1:1)*(o.w||h),wz=Math.abs(w),ca=Math.cos(o.r||0),sa=Math.sin(o.r||0),lean=o.lean||0,tap=o.tap||0;m.pk=1;
  for(const p of['b','l']){const q=forestPart(name,p,step);if(!q)continue;const leaf=p==='l',{P,U,N,I,s,us}=q,col=leaf?o.c||0xbababa:o.b||0xc4c0ba;m.mt=leaf?TWIG:/^fir/.test(name)?FBARK:BARK;
    // the middle of the crown at every height, and how far it reaches there
    let H=1;for(let i=1;i<P.length;i+=3)H=Math.max(H,P[i]);const R=new Float32Array(18);if(leaf)for(let i=0;i<P.length;i+=3){const j=clamp(P[i+1]/H*16|0,0,16);R[j]=Math.max(R[j],Math.hypot(P[i],P[i+2]))}
    for(const i of I){const y=P[i*3+1]*s,g=1+tap*(.14-sstep(.12,1,y/(H*s))),a=P[i*3]*s*g,b=P[i*3+2]*s*g,x=a*w+lean*y*y*.01,z=b*wz,X=x*ca+z*sa,Z=z*ca-x*sa;let n,c=col;
      if(leaf){// light falls on a crown as on one round thing; each branch keeps a part of its own direction
        const r=Math.hypot(a,b)||1e-3,f=N[i*3+1]<0?-1:1,v=clamp(r/(R[clamp(y/(H*s)*16|0,0,16)]*s*g+.01),0,1);n=[a/r*w/wz*(.25+.75*v)+N[i*3]*f/127*w/wz*.35,.62+N[i*3+1]*f/127*.35,b/r*(.25+.75*v)+N[i*3+2]*f/127*.35];c=shade(col,lerp(.80,1.06,v))}
      else n=[N[i*3]/127*w/wz,N[i*3+1]/127,N[i*3+2]/127];
      m.vert([X,y*h,Z],v3.norm([n[0]*ca+n[2]*sa,n[1],n[2]*ca-n[0]*sa]),U[i*2]*us,U[i*2+1]*us,c)}
    // THE FOOT OF THE TRUNK goes on into the ground, a little wider with every step, so that no gap opens on a slope. The bark goes on with it
    if(!leaf&&name!=='log'){const D=Math.min(1.1,.1*H*s*h)/h,g=1+tap*.14,at=(i,d)=>{const f=g*(1+.42*d/D),x=P[i*3]*s*f*w,z=P[i*3+2]*s*f*wz;return[x*ca+z*sa,(P[i*3+1]*s-d)*h,z*ca-x*sa]},nr=i=>{const n=[N[i*3]/127*w/wz,.12,N[i*3+2]/127];return v3.norm([n[0]*ca+n[2]*sa,n[1],n[2]*ca-n[0]*sa])};
      for(let t=0;t+2<I.length;t+=3){const lo=[0,1,2].filter(j=>P[I[t+j]*3+1]*s<.03);if(lo.length!==2)continue;const j=3-lo[0]-lo[1],C=I[t+j],A=I[t+(j+1)%3],B=I[t+(j+2)%3],ex=P[B*3]-P[A*3],ez=P[B*3+2]-P[A*3+2],l2=ex*ex+ez*ez,yc=P[C*3+1]*s;if(l2<1||yc<.03)continue;
        const q=((P[C*3]-P[A*3])*ex+(P[C*3+2]-P[A*3+2])*ez)/l2,k=D/yc,du=[0,1].map(a=>(U[C*2+a]-U[A*2+a]-(U[B*2+a]-U[A*2+a])*q)*k),V=(i,d)=>m.vert(at(i,d?D:0),nr(i),(U[i*2]-(d?du[0]:0))*us,(U[i*2+1]-(d?du[1]:0))*us,col);V(B,0);V(A,0);V(A,1);V(B,0);V(A,1);V(B,1)}}}}

// tap: how much narrower the top is than in the model. H, R, y0: height, width of the crown and where it begins, for the places where
// a tree has little room (map/wild.js)
const CONIFERS=[
  {m:'fir1',h:2.35,w:1.92,tap:.22,c:0xdce0da,H:21.9,R:5,y0:.3},                        // fir with branches down to the ground
  {m:'fir2',h:2.78,w:1.82,tap:.18,c:0xd4dad4,H:25.7,R:4.6,y0:3.3},                     // tall and narrow
  {m:'fir3',h:2.50,w:1.98,tap:.22,c:0xd8e0d8,H:20.1,R:4.7,y0:.4},                      // full
  {m:'fir6',h:2.15,w:1.90,c:0xdee2d6,H:14.2,R:4.3,y0:.3},                      // younger
  {m:'fir1',h:2.95,w:1.86,tap:.28,mir:1,r:1.3,c:0xced4cc,lean:.12,H:27.5,R:4.9,y0:.5}];// old one
const mountainTree=(k,f)=>packTree(k,CONIFERS[f].m,CONIFERS[f]);
const coniferCols=(k,f)=>{const o=CONIFERS[f];k.col(-.3,0,-.3,.3,5,.3);const b=Math.max(1.9,o.y0);k.col(-1.3,b,-1.3,1.3,b+(o.H-b)*.45,1.3,2);k.col(-.7,b+(o.H-b)*.45,-.7,.7,o.H*.8,.7,2)};
