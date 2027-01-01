"use strict";
// ENGINE: maths, noise, colours and the mesh builder

const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
let seed=1;const srnd=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)};
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
const vnoise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let f=x-i,g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);
  return lerp(lerp(hash(i,j),hash(i+1,j),f),lerp(hash(i,j+1),hash(i+1,j+1),f),g)};
const fbm=(x,z)=>vnoise(x,z)*.55+vnoise(x*2.1+7,z*2.1+3)*.3+vnoise(x*4.3+1,z*4.3+9)*.15;

const M4={
  id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
  mul(a,b,o=new Float32Array(16)){for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  persp(f,as,n,fr){const t=1/Math.tan(f/2),d=1/(n-fr);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(fr+n)*d,-1,0,0,2*fr*n*d,0])},
  ortho(s,n,f){return new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])},
  look(e,a,u){let zx=e[0]-a[0],zy=e[1]-a[1],zz=e[2]-a[2],l=1/Math.hypot(zx,zy,zz);zx*=l;zy*=l;zz*=l;
    let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=1/Math.hypot(xx,xy,xz);xx*=l;xy*=l;xz*=l;
    const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
    return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1])},
  // basis from heading + ground pitch/roll, y-up, model +z is forward
  pose(x,y,z,h,pitch=0,roll=0,s=1){const sh=Math.sin(h),ch=Math.cos(h),sp=Math.sin(pitch),cp=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll);
    const f=[sh*cp,sp,ch*cp],l0=[ch,0,-sh],u0=[-sh*sp,cp,-ch*sp];
    const l=[l0[0]*cr+u0[0]*sr,l0[1]*cr+u0[1]*sr,l0[2]*cr+u0[2]*sr],u=[u0[0]*cr-l0[0]*sr,u0[1]*cr-l0[1]*sr,u0[2]*cr-l0[2]*sr];
    return new Float32Array([l[0]*s,l[1]*s,l[2]*s,0,u[0]*s,u[1]*s,u[2]*s,0,f[0]*s,f[1]*s,f[2]*s,0,x,y,z,1])}
};
const rgb=h=>[(h>>16&255),(h>>8&255),(h&255)];
const mixc=(a,b,t)=>{a=rgb(a);b=rgb(b);return (Math.round(lerp(a[0],b[0],t))<<16)|(Math.round(lerp(a[1],b[1],t))<<8)|Math.round(lerp(a[2],b[2],t))};
const shade=(h,k)=>{const c=rgb(h).map(v=>clamp(Math.round(v*k),0,255));return c[0]<<16|c[1]<<8|c[2]};
const lin=h=>rgb(h).map(v=>Math.pow(v/255,2.2));

const v3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
// Mesh: triangles with position, normal, uv, colour; colour alpha holds 0 for self-lit or surface id + 1
class Mesh{
  constructor(mt=0){this.f=[];this.c=[];this.n=0;this.mt=mt;this.fix=false}
  use(col,o){this.mt=o&&o.mt!==undefined?o.mt:this.fix?this.mt:Mesh.CM.has(col)?Mesh.CM.get(col):0}
  vert(p,n,u,v,col,lit=1){let mt_=this.mt;if(!lit&&Mesh.dark&&col!==0xff9a3c&&col!==0xcfe2ff){/* lamps of a vehicle: dark glass (human-player/lights-off.js) */lit=1;mt_=13;col=(col>>16&255)*.42<<16|(col>>8&255)*.42<<8|(col&255)*.42}this.f.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v);this.c.push(((lit?mt_+1:0)<<24|(col&255)<<16|(col>>8&255)<<8|(col>>16&255))>>>0);this.n++}
  tri(a,b,c,col,k,lit=1){let n=v3.cross(v3.sub(b,a),v3.sub(c,a));const l=Math.hypot(...n);if(l<1e-9)return;n=v3.mul(n,1/l);if(k&&v3.dot(n,v3.sub(a,k))<0){n=v3.mul(n,-1);[b,c]=[c,b]}
    this.vert(a,n,0,0,col,lit);this.vert(b,n,0,0,col,lit);this.vert(c,n,0,0,col,lit)}
  quad(a,b,c,d,col,k,lit){this.tri(a,b,c,col,k,lit);this.tri(a,c,d,col,k,lit)}
  // polygon fan with its own vertex normals, wound to match them
  face(P,N,col,lit=1){for(let i=1;i<P.length-1;i++){let q=[0,i,i+1];const g=v3.cross(v3.sub(P[i],P[0]),v3.sub(P[i+1],P[0]));if(v3.dot(g,g)<1e-16)continue;if(v3.dot(g,v3.add(v3.add(N[0],N[i]),N[i+1]))<0)q=[0,i+1,i];for(const j of q)this.vert(P[j],N[j],0,0,col,lit)}}
  // box; plain ones get softly rounded edges (bv), tapered ones keep hard edges
  box(x0,y0,z0,x1,y1,z1,col,o={}){const{tx=0,tf=0,tb=0,top=col,lit=1}=o;this.use(col,o);const w=[x1-x0,y1-y0,z1-z0],mn=Math.min(...w);let bv=Mesh.lod?0:o.bv??(tx||tf||tb||!lit?0:Math.min(.022,mn*.22));
    if(bv>.0005){const lo=[x0,y0,z0],hi=[x1,y1,z1],P=(sx,sy,sz,ax)=>{const s=[sx,sy,sz];return[0,1,2].map(i=>s[i]>0?hi[i]-(i===ax?0:bv):lo[i]+(i===ax?0:bv))},E=(ax,s)=>{const n=[0,0,0];n[ax]=s;return n};
      for(let ax=0;ax<3;ax++)for(const s of[-1,1]){const b=(ax+1)%3,c=(ax+2)%3,q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const k=[0,0,0];k[ax]=s;k[b]=u;k[c]=v;return P(...k,ax)}),n=E(ax,s);this.face(q,[n,n,n,n],ax===1&&s>0?top:col)}
      for(let ax=0;ax<3;ax++){const b=(ax+1)%3,c=(ax+2)%3;for(const u of[-1,1])for(const v of[-1,1]){const k=[0,0,0];k[b]=u;k[c]=v;const g=(e,f)=>{const m=[...k];m[ax]=e;return P(...m,f)},nb=E(b,u),nc=E(c,v);this.face([g(-1,b),g(1,b),g(1,c),g(-1,c)],[nb,nb,nc,nc],col)}}
      for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])this.face([P(x,y,z,0),P(x,y,z,1),P(x,y,z,2)],[E(0,x),E(1,y),E(2,z)],col);return this}
    const k=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],b=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],t=[[x0+tx,y1,z0+tb],[x1-tx,y1,z0+tb],[x1-tx,y1,z1-tf],[x0+tx,y1,z1-tf]];
    for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(b[i],b[j],t[j],t[i],col,k,lit)}this.quad(...t,top,k,lit);if(!o.nb)this.quad(...b,col,k,lit);return this}
  // frustum along y with a round, smooth side
  cone(x,z,y0,r0,y1,r1,seg,col,o={}){const{jit=0,top=col,lit=1,rot=0,dx=0,dz=0}=o;this.use(col,o);if(seg>5&&!jit)seg=Math.max(seg,o.seg||10);if(Mesh.lod)seg=Math.max(5,Math.ceil(seg*.45));const a=[],b=[],N=[],h=y1-y0,sl=(r0-r1)/Math.hypot(h,r0-r1),cs=Math.sqrt(1-sl*sl);
    for(let i=0;i<seg;i++){const t=rot+i/seg*6.28318,j=1+srnd(-jit,jit),C=Math.cos(t),S=Math.sin(t);a.push([x+C*r0*j,y0,z+S*r0*j]);b.push([x+dx+C*r1*j,y1,z+dz+S*r1*j]);N.push([C*cs,sl,S*cs])}
    const up=[0,1,0],c=[x+dx,y1,z+dz];for(let i=0;i<seg;i++){const j=(i+1)%seg;this.face(r1>.001?[a[i],a[j],b[j],b[i]]:[a[i],a[j],b[i]],[N[i],N[j],N[j],N[i]],col,lit);if(r1>.001)this.face([b[i],b[j],c],[up,up,up],top,lit)}return this}
  // swept tube: smooth round (or squarish, sq 0..1) skin along a path; r is a number or [side,up]
  tube(P,R,seg,col,o={}){this.use(col,o);if(Mesh.lod)seg=Math.max(4,Math.ceil(seg*.4));const{lit=1,sq=0,cap=1}=o,n=P.length,F=[];const pr=Array.isArray(R)&&typeof R[0]==='number'&&R.length!==P.length;R=P.map((_,i)=>{const r=Array.isArray(R)&&!pr?R[i]:R;return Array.isArray(r)?r:[r,r]});
    for(let i=0;i<n;i++){const t=v3.norm(v3.sub(P[Math.min(n-1,i+1)],P[Math.max(0,i-1)])),x=Math.abs(t[0])>.93?[0,0,1]:[1,0,0],u=v3.norm(v3.add(x,t,-v3.dot(x,t))),v=v3.cross(t,u);F.push([t,u,v])}
    const pw=1/(1+sq*2.2),sg=q=>Math.sign(q)*Math.pow(Math.abs(q),pw),ring=(i,ins=1,push=0)=>{const[t,u,v]=F[i],q=[];for(let k=0;k<seg;k++){const a=k/seg*6.28318,c=Math.cos(a),s=Math.sin(a);q.push(v3.add(v3.add(v3.add(P[i],u,sg(c)*R[i][0]*ins),v,sg(s)*R[i][1]*ins),t,push))}return q};
    const nr=i=>{const[t,u,v]=F[i],a=Math.max(0,i-1),b=Math.min(n-1,i+1),l=Math.hypot(...v3.sub(P[b],P[a]))||1,q=[];for(let k=0;k<seg;k++){const g=k/seg*6.28318,c=Math.cos(g),s=Math.sin(g),e=1+sq*2.2,cc=Math.sign(c)*Math.pow(Math.abs(c),(2-1/e)*.999),ss=Math.sign(s)*Math.pow(Math.abs(s),(2-1/e)*.999),dr=((R[b][0]-R[a][0])*c*c+(R[b][1]-R[a][1])*s*s)/l;q.push(v3.norm(v3.add(v3.norm(v3.add(v3.mul(u,cc/R[i][0]),v,ss/R[i][1])),t,-dr)))}return q};
    let A=ring(0),NA=nr(0);const end=(i,A,NA,s)=>{const r=Math.min(...R[i])*.45*cap,t=v3.mul(F[i][0],s);let p=A,q=NA;for(const[k,d]of Mesh.lod?[]:[[.8,.6],[.45,.92]]){const B=ring(i,k,s*r*d),M=NA.map(m=>v3.norm(v3.add(v3.mul(m,k*.9),t,d)));for(let j=0;j<seg;j++){const e=(j+1)%seg;this.face([p[j],p[e],B[e],B[j]],[q[j],q[e],M[e],M[j]],col,lit)}p=B;q=M}const c=v3.add(P[i],t,r);for(let j=0;j<seg;j++)this.face([p[j],p[(j+1)%seg],c],[q[j],q[(j+1)%seg],t],col,lit)};
    if(cap)end(0,A,NA,-1);for(let i=1;i<n;i++){const B=ring(i),NB=nr(i);for(let j=0;j<seg;j++){const e=(j+1)%seg;this.face([A[j],A[e],B[e],B[j]],[NA[j],NA[e],NB[e],NB[j]],col,lit)}A=B;NA=NB}if(cap)end(n-1,A,NA,1);return this}
  // side profile [z,y] given real thickness and a soft edge: receivers, stocks, magazines
  extrude(Q,x0,x1,bv,col,o={}){this.use(col,o);let ar=0;const n=Q.length;for(let i=0;i<n;i++){const a=Q[i],b=Q[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1]}if(ar<0)Q=[...Q].reverse();const E=Q.map((p,i)=>{const q=Q[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return[(q[1]-p[1])/l,-(q[0]-p[0])/l]}),V=Q.map((p,i)=>{const a=E[(i+n-1)%n],b=E[i],m=[a[0]+b[0],a[1]+b[1]],d=Math.max(.35,(m[0]*a[0]+m[1]*a[1]));return[m[0]/d,m[1]/d]}),I=Q.map((p,i)=>[p[0]-V[i][0]*bv,p[1]-V[i][1]*bv]);
    for(let i=0;i<n;i++){const j=(i+1)%n,e=[0,E[i][1],E[i][0]],P=(q,x)=>[x,q[1],q[0]];this.face([P(Q[i],x0+bv),P(Q[j],x0+bv),P(Q[j],x1-bv),P(Q[i],x1-bv)],[e,e,e,e],col);for(const[s,x,y]of[[-1,x0,x0+bv],[1,x1,x1-bv]]){const f=[s,0,0];this.face([P(Q[i],y),P(Q[j],y),P(I[j],x),P(I[i],x)],[e,e,f,f],col)}}
    const ix=[...Q.keys()],X=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let gd=200;while(ix.length>2&&gd--){for(let i=0;i<ix.length;i++){const a=I[ix[(i+ix.length-1)%ix.length]],b=I[ix[i]],c=I[ix[(i+1)%ix.length]];if(ix.length>3&&(X(a,b,c)<=0||ix.some(k=>{const p=I[k];return p!==a&&p!==b&&p!==c&&X(a,b,p)>=0&&X(b,c,p)>=0&&X(c,a,p)>=0})))continue;for(const[s,x]of[[-1,x0],[1,x1]])this.face([[x,a[1],a[0]],[x,b[1],b[0]],[x,c[1],c[0]]],[[s,0,0],[s,0,0],[s,0,0]],col);ix.splice(i,1);break}}return this}
  // lumpy ball with smooth normals: rocks, sandbags, shoulders
  blob(c,r,det,amp,col,o={}){this.use(col,o);if(Mesh.lod)det=Math.max(0,Math.min(1,det-1));const t=1.618,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v3.norm);let F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    for(let d=0;d<det;d++){const M=new Map(),m=(a,b)=>{const k=a<b?a*9999+b:b*9999+a;if(!M.has(k)){M.set(k,V.length);V.push(v3.norm(v3.add(V[a],V[b])))}return M.get(k)};F=F.flatMap(([a,b,c])=>{const x=m(a,b),y=m(b,c),z=m(c,a);return[[a,x,z],[b,y,x],[c,z,y],[x,y,z]]})}
    const sd=srnd(0,90),sq=o.sq||0,P=V.map(v=>{const n=(vnoise(v[0]*1.5+sd,v[1]*1.5+v[2]*1.1+sd)-.5)*2+(vnoise(v[2]*3.4+sd,v[0]*3.1-v[1]*2.3+sd)-.5),k=(1+amp*n)*(sq?1/Math.pow(Math.abs(v[0])**4+Math.abs(v[1])**4+Math.abs(v[2])**4,.25*sq):1);return[c[0]+v[0]*r[0]*k,c[1]+v[1]*r[1]*k,c[2]+v[2]*r[2]*k]}),N=P.map(()=>[0,0,0]);for(const f of F){const g=v3.cross(v3.sub(P[f[1]],P[f[0]]),v3.sub(P[f[2]],P[f[0]]));for(const i of f)N[i]=v3.add(N[i],g)}for(const f of F)this.face(f.map(i=>P[i]),f.map(i=>v3.norm(N[i])),col);return this}
  // leaf card
  card(c,u,v,n,col){const p=(a,b)=>v3.add(v3.add(c,u,a),v,b),q=[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,-1,0,0],[1,1,1,1],[-1,1,0,1]];for(const[a,b,s,t]of q)this.vert(p(a,b),n,s,t,col);return this}
  sheet(a,b,c,d,w,h,col){const n=[0,1,0],q=[[a,0,0],[b,w,0],[c,w,h],[a,0,0],[c,w,h],[d,0,h]];for(const o of[q,[...q].reverse()])for(const[p,u,v]of o)this.vert(p,n,u,v,col);return this}
  wheel(r,w,seg,col,hub,at=[0,0,0]){const p=(x)=>[at[0]+x,at[1],at[2]];this.tube([p(-w),p(-w*.75),p(w*.75),p(w)],[r*.86,r,r,r*.86],20,col,{mt:12,cap:.2});for(const s of[-1,1])this.tube([p(s*w*.7),p(s*w*1.08)],[r*.6,r*.52],14,hub,{mt:4,cap:.3});return this}
  // more points on large faces, so that shade kept in the points can change along a wall. The longest edges are cut in the middle first, always
  // in all triangles that share them, so no gap opens. At most part more triangles than before
  cut(part,min,fine=500){const f=this.f,c=this.c,V=new Map(),id=i=>{const k=Math.round(f[i*8]*fine)+','+Math.round(f[i*8+1]*fine)+','+Math.round(f[i*8+2]*fine);let v=V.get(k);if(v===undefined)V.set(k,v=V.size);return v};let T=[],room=Math.floor(this.n/3*part);for(let i=0;i+2<this.n;i+=3)T.push([0,1,2].map(j=>({p:f.slice((i+j)*8,(i+j)*8+8),v:id(i+j)})).concat(c[i],[[c[i],c[i+1],c[i+2]]]));
    const len=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1],a.p[2]-b.p[2]);let nv=V.size;for(let pass=0;pass<40&&room>0;pass++){const E=new Map();T.forEach((t,i)=>{for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],l=len(a,b);if(l<min)continue;const k=a.v<b.v?a.v*1e6+b.v:b.v*1e6+a.v;let e=E.get(k);if(!e)E.set(k,e={l,t:[],m:nv++});e.t.push([i,j])}});if(!E.size)break;const L=[...E.values()].sort((a,b)=>b.l-a.l),top=L[0].l*.62,used=new Set(),add=[];
      for(const e of L){if(e.l<top||room<e.t.length)break;if(e.t.some(q=>used.has(q[0])))continue;for(const[i,j]of e.t){used.add(i);const t=T[i],a=t[j],b=t[(j+1)%3],o=t[(j+2)%3],n=v3.norm([3,4,5].map(k=>a.p[k]+b.p[k])),m={v:e.m,p:[(a.p[0]+b.p[0])/2,(a.p[1]+b.p[1])/2,(a.p[2]+b.p[2])/2,...n,(a.p[6]+b.p[6])/2,(a.p[7]+b.p[7])/2]};T[i]=[a,m,o,t[3],t[4]];add.push([m,b,o,t[3],t[4]]);room--}}if(!add.length)break;for(const t of add)T.push(t)}
    const F=this.f=[],C=this.c=[];for(const t of T)for(let j=0;j<3;j++){for(const v of t[j].p)F.push(v);C.push(t[3])}this.n=T.length*3}
  build(gl){const buf=new ArrayBuffer(this.n*36),F=new Float32Array(buf),U=new Uint32Array(buf),bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
    for(let i=0;i<this.n;i++){for(let j=0;j<8;j++)F[i*9+j]=this.f[i*8+j];U[i*9+8]=this.c[i];for(let j=0;j<3;j++){const v=this.f[i*8+j];if(v<bb[j])bb[j]=v;if(v>bb[j+3])bb[j+3]=v}}
    const vao=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);[[3,0],[3,12],[2,24]].forEach(([s,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,36,o)});gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,36,32);gl.bindVertexArray(null);return{vao,vb,n:this.n,bb,mat:0,f:null,k:0}}
}
Mesh.CM=new Map();Mesh.lod=0;
// puts new points into a model that is already in use, without changing which object it is
function renew(gl,o,m){const q=m.build(gl),a=o.vao,b=o.vb;Object.assign(o,{vao:q.vao,vb:q.vb,n:q.n});if(o.vm)Object.assign(o.vm,{vao:q.vao,vb:q.vb,n:q.n});gl.deleteVertexArray(a);gl.deleteBuffer(b)}
// SHADE OF A MODEL ON ITSELF: how much light gaps, joints and hollows lose, kept in every point (second number of its uv). From every point looks
// go out against the triangles of the whole thing, up to R metres. T: the models [points, model in use] that get it, all: those that throw shade,
// N: number of looks, more(p): extra light lost at a place. Done in short pieces (BAKE in map/parts.js)
function*shadeSelf(gl,T,all,R,N,o={}){const fine=o.fine||500;for(const[m]of T)if(m.n<16000){m.cut(o.part||.4,o.min,fine);yield}let nt=0;for(const m of all)nt+=m.n/3;const A=new Float32Array(nt*9);let k=0;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const m of all){for(let i=0;i<m.n;i++)for(let c=0;c<3;c++){const v=m.f[i*8+c];A[k++]=v;if(v<lo[c])lo[c]=v;if(v>hi[c])hi[c]=v}yield}
  // a grid of small boxes, so that a look only meets what is near
  let S=R/2;const D=()=>[0,1,2].map(c=>Math.max(1,Math.ceil((hi[c]-lo[c])/S+1e-6)));let d=D();while(d[0]*d[1]*d[2]>4e5){S*=1.3;d=D()}const cell=(t,f)=>{const a=[0,0,0],b=[0,0,0];for(let c=0;c<3;c++){const x=A[t*9+c],y=A[t*9+3+c],z=A[t*9+6+c];a[c]=clamp(Math.floor((Math.min(x,y,z)-lo[c])/S),0,d[c]-1);b[c]=clamp(Math.floor((Math.max(x,y,z)-lo[c])/S),0,d[c]-1)}for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++)for(let x=a[0];x<=b[0];x++)f((z*d[1]+y)*d[0]+x)};
  const C=new Uint32Array(d[0]*d[1]*d[2]+1);for(let t=0;t<nt;t++){cell(t,q=>C[q+1]++);if((t&2047)===2047)yield}for(let i=1;i<C.length;i++)C[i]+=C[i-1];const I=new Uint32Array(C[C.length-1]),at=C.slice();for(let t=0;t<nt;t++){cell(t,q=>I[at[q]++]=t);if((t&2047)===2047)yield}
  const L=Array.from({length:N},(_,i)=>{const r=Math.sqrt((i+.5)/N),a=i*2.399963+.4;return[Math.cos(a)*r,Math.sin(a)*r,Math.sqrt(1-r*r)]}),seen=new Uint32Array(nt);let stamp=0;
  // first thing a look meets: how far away (parts of R, 1 = nothing). Second number 1: it came from behind, so the point lies inside something
  const look=(ox,oy,oz,x,y,z)=>{stamp++;let best=R,back=0,last=-1;const n=Math.ceil(R/(S*.5));for(let s=0;s<=n;s++){const e=Math.min(R,s*S*.5);if(e>best+S)break;const a=Math.floor((ox+x*e-lo[0])/S),b=Math.floor((oy+y*e-lo[1])/S),c=Math.floor((oz+z*e-lo[2])/S);if(a<0||b<0||c<0||a>=d[0]||b>=d[1]||c>=d[2])continue;const q=(c*d[1]+b)*d[0]+a;if(q===last)continue;last=q;
    for(let i=C[q];i<C[q+1];i++){const t=I[i];if(seen[t]===stamp)continue;seen[t]=stamp;const p=t*9,ax=A[p],ay=A[p+1],az=A[p+2],ux=A[p+3]-ax,uy=A[p+4]-ay,uz=A[p+5]-az,vx=A[p+6]-ax,vy=A[p+7]-ay,vz=A[p+8]-az,hx=y*vz-z*vy,hy=z*vx-x*vz,hz=x*vy-y*vx,D=ux*hx+uy*hy+uz*hz;if(D>-1e-14&&D<1e-14)continue;const g=1/D,wx=ox-ax,wy=oy-ay,wz=oz-az,u=(wx*hx+wy*hy+wz*hz)*g;if(u<0||u>1)continue;const kx=wy*uz-wz*uy,ky=wz*ux-wx*uz,kz=wx*uy-wy*ux,v=(x*kx+y*ky+z*kz)*g;if(v<0||u+v>1)continue;const l=(vx*kx+vy*ky+vz*kz)*g;if(l>R*1e-3&&l<best){best=l;back=D<0?1:0}}}look.b=best<R?back:0;return best/R};
  let w=0;for(const[m,out]of T){const f=m.f,V=new Map(),W=new Int32Array(m.n),Q=[];for(let i=0;i<m.n;i++){const q=i*8,j=(i-i%3)*8,h=Math.round(f[q]*fine*2)+','+Math.round(f[q+1]*fine*2)+','+Math.round(f[q+2]*fine*2)+','+Math.round(f[q+3]*9)+','+Math.round(f[q+4]*9)+','+Math.round(f[q+5]*9);let v=V.get(h);if(v===undefined){V.set(h,v=Q.length);Q.push([f[q],f[q+1],f[q+2],f[q+3],f[q+4],f[q+5],0,0,0,0,1])}W[i]=v;const e=Q[v];for(let c=0;c<3;c++)e[6+c]+=(f[j+c]+f[j+8+c]+f[j+16+c])/3;e[9]++;if((i&1023)===1023)yield}
    for(const e of Q){const[px,py,pz,nx,ny,nz]=e;let tx=e[6]/e[9]-px,ty=e[7]/e[9]-py,tz=e[8]/e[9]-pz;const h=tx*nx+ty*ny+tz*nz;tx-=nx*h;ty-=ny*h;tz-=nz*h;const l=Math.hypot(tx,ty,tz)||1,s=Math.min(R*.12,l*.25)/l,O=[px+tx*s+nx*R*.015,py+ty*s+ny*R*.015,pz+tz*s+nz*R*.015],X=v3.norm(Math.abs(ny)>.9?[1,0,0]:[nz,0,-nx]),Y=[ny*X[2]-nz*X[1],nz*X[0]-nx*X[2],nx*X[1]-ny*X[0]];let lost=0,ins=0;
      for(const g of L){const a=look(O[0],O[1],O[2],X[0]*g[0]+Y[0]*g[1]+nx*g[2],X[1]*g[0]+Y[1]*g[1]+ny*g[2],X[2]*g[0]+Y[2]*g[1]+nz*g[2]);lost+=1-a;ins+=look.b}
      e[10]=ins>N*.45?.7:clamp(1-lost/N*1.15,.30,1);if(o.more)e[10]*=1-o.more([px,py,pz]);if((++w&7)===7)yield}
    for(let i=0;i<m.n;i++)f[i*8+7]=1-Q[W[i]][10];yield;if(gl.isContextLost())return;renew(gl,out,m)}}

const easeTo=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
