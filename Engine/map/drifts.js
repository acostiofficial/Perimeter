"use strict";
// DRIFTS: heaps of snow (or sand in the desert) that lie all over the map, so that you see how much has fallen: soft mounds in
// the open, banks along every road, snow piled against walls and fences on the side of the wind and around the trees. They have
// a real shape, but nothing bumps into them. How high they are follows the amount in the Mission panel (M.cov, map/seasons.js).
// They are drawn with the same shader as the banks beside wheel tracks (vehicles/tracks.js)

const DRQ=[[55,140],[85,360],[125,800]],DRC=11;   // Low, Medium, High: how far, how many at most; side of a cell in metres
Object.assign(World.prototype,{
  // one heap: middle, height, half length, half width, direction of its length. It follows the slope of the ground
  heap(L,x,z,H,a,b,t){if(H<.03||this.M.W?.size&&this.water(x,z)>this.h(x,z)-.1)return;const y=this.h(x,z),d=.7;/* never on a wall of earth: its slope would carry the edge of the heap up into the air */if(Math.hypot(this.h(x+d,z)-this.h(x-d,z),this.h(x,z+d)-this.h(x,z-d))>1.5*d)return;L.push({x,z,A:[x,y,z,H],B:[a,b,Math.cos(t),Math.sin(t)],C:[(this.h(x+d,z)-this.h(x-d,z))/(2*d),(this.h(x,z+d)-this.h(x,z-d))/(2*d),hash(x*3.1,z*1.7),0]})},
  hardAt(x,z){return this.paintAt(x,z)>2||!!this.wayAt(x,z,.25)&&!(this.tunnels().length&&this.lidAt(x,z)!==null)},
  // what lies in one square of 11 metres: a mound or two, and the banks along the edge of roads and yards
  heapCell(i,j,D,sand){const L=[],x0=i*DRC,z0=j*DRC,w=this.env.wnd,wa=Math.atan2(w[1],w[0]);
    for(let q=0;q<2;q++){const a=hash(i*3.7+q*11,j*2.9+5),b=hash(i*1.9+7,j*4.3+q*13),c=hash(i*5.3+q*3,j*1.3+9);if(sand||c>.62)continue;const x=x0+a*DRC,z=z0+b*DRC;if(this.hardAt(x,z)||this.hardAt(x+1.8,z)||this.hardAt(x-1.8,z)||this.hardAt(x,z+1.8)||this.hardAt(x,z-1.8)||this.ceil(x,z,this.h(x,z)+.3)<1e8||Math.hypot(...this.slopeAt(x,z))>.6)continue;
      this.heap(L,x,z,(sand?.22+1.3*D:.05+.62*D)*(.45+.75*a),2.2+3.2*b,1.3+1.7*c,wa+(a-.5)*.9)}
    for(let v=0;v<4;v++)for(let u=0;u<4;u++){const x=x0+(u+.5)*DRC/4,z=z0+(v+.5)*DRC/4;if(this.hardAt(x,z))continue;let gx=0,gz=0;const e=1.9;if(this.hardAt(x+e,z))gx++;if(this.hardAt(x-e,z))gx--;if(this.hardAt(x,z+e))gz++;if(this.hardAt(x,z-e))gz--;if(!gx&&!gz||this.ceil(x,z,this.h(x,z)+.3)<1e8)continue;
      const h=hash(x*1.3,z*2.7);if(h<.08)continue;this.heap(L,x,z,(sand?.05+.7*D:.10+.72*D)*(.65+.55*h),2.1,.85+.35*h,Math.atan2(gx,-gz)+(h-.5)*.25)}
    return L},
  // against the walls of one thing, on the side the wind comes from, lower on the other
  heapAt(o,D,sand){const T=TYPES[o.t],L=[],s=o.s||1,w=this.env.wnd;if(T.tree&&!T.low){const r=.75*s+.35;this.heap(L,o.x-w[0]*.2,o.z-w[1]*.2,(sand?.6*D:.10+.55*D)*Math.min(1.3,s),r*1.35,r*1.15,Math.atan2(w[1],w[0]));return L}
    if(T.nat||T.drive||T.cat===4||T.rug||(o.y||0)>.05||!T.bb||T.bb[4]*s<.8||T.bb[1]>.6)return L;const B=T.line?[-T.line/2,0,-.12,T.line/2,0,.12]:T.box?[T.box[0],0,T.box[1],T.box[2],0,T.box[3]]:T.bb,c=Math.cos(o.r),n=Math.sin(o.r),W=(B[3]-B[0])*s,Q=(B[5]-B[2])*s;if(Math.max(W,Q)<1||Math.max(W,Q)>90)return L;
    for(const[nx,nz,len,off]of[[0,1,W,B[5]*s],[0,-1,W,-B[2]*s],[1,0,Q,B[3]*s],[-1,0,Q,-B[0]*s]]){if(len<1||T.line&&nx||T.doors?.some(d=>d.w>2.4&&(d.ax==='x'?nz:nx)===Math.sign(d.at)))continue;const ax=nx*c+nz*n,az=-nx*n+nz*c,f=-(ax*w[0]+az*w[1]),k=f>.2?1:f>-.3?.5:.28,m=Math.max(1,Math.round(len/2.6)),cx=(B[0]+B[3])/2*s,cz=(B[2]+B[5])/2*s;
      for(let i=0;i<m;i++){const t=((i+.5)/m-.5)*len,lx=nx?nx>0?off+.22:-off-.22:cx+t,lz=nz?nz>0?off+.22:-off-.22:cz+t,x=o.x+lx*c+lz*n,z=o.z-lx*n+lz*c,h=hash(x*2.1,z*3.3);if(h<.12||this.paintAt(x,z)>2||this.wayAt(x,z,.4))continue;if(this.doors?.some(d=>Math.hypot(d.x-x,d.z-z)<(d.w||1)/2+1.3))continue;
        this.heap(L,x,z,(sand?.12+1.3*D:.10+.80*D)*k*(.6+.6*h),len/m*.5+.75,.75+.7*D+.3*h,Math.atan2(nx?c:-n,nx?n:c))}}
    return L},
  // everything around f, a little of it worked out in each picture, the nearest first
  driftsAt(f,play){const E=this.env,R=this.R,S=this.dr||(this.dr={cells:new Map(),key:'',n:0,at:[1e9,0],t:0,buf:null}),D=E.soD,sand=E.soK===3,[far,max]=DRQ[R.qi]||DRQ[0],key=[E.soK,D.toFixed(3),R.qi].join(),ver=play?0:this.ver,now=performance.now();if(play&&!S.on)for(const[k,c]of S.cells)if(c.gv!==this.gv)S.cells.delete(k);S.on=play;if(S.key!==key){S.key=key;S.cells=new Map();S.ob=null;S.t=0}
    const a=Math.floor(f[0]/DRC),b=Math.floor(f[2]/DRC),r=Math.ceil(far/DRC);if(!DRS[r]){const L=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(Math.hypot(i,j)<=r)L.push([i,j]);DRS[r]=L.sort((p,q)=>Math.hypot(...p)-Math.hypot(...q))}
    let made=0,miss=false;for(const[i,j]of DRS[r]){const k=(a+i+4096)*8192+b+j+4096;const c=S.cells.get(k);if(c&&(play||c.ver===ver))continue;if(performance.now()-now>2){miss=true;break}const l=this.heapCell(a+i,b+j,D,sand);l.ver=ver;l.gv=this.gv;S.cells.set(k,l);made++}
    if(S.cells.size>2600)for(const k of S.cells.keys()){const i=Math.floor(k/8192)-4096-a,j=k%8192-4096-b;if(Math.hypot(i,j)>r+6)S.cells.delete(k)}
    if(!S.ob)S.ob=new Map();
    // the list for the card: made again when you have moved, when new squares are ready, and now and then because vehicles flatten them
    if(!S.buf||S.t===0||now-S.t>(made||miss||S.miss?250:900)||Math.hypot(f[0]-S.at[0],f[2]-S.at[1])>7){const L=[],q2=far*far,add=l=>{for(const h of l){const d=(h.x-f[0])**2+(h.z-f[2])**2;if(d<q2)L.push([d,h])}},obj=o=>{const d=(o.x-f[0])**2+(o.z-f[2])**2;if(d>(far+20)**2||o._gone)return;let l=S.ob.get(o);const id=o.x+','+o.z+','+o.r+','+(o.s||1);if(!l||l.id!==id){if(performance.now()-now>5){miss=true;return}S.ob.set(o,l=this.heapAt(o,D,sand));l.id=id}add(l)};
      for(const[i,j]of DRS[r]){const l=S.cells.get((a+i+4096)*8192+b+j+4096);if(l)add(l)}for(const o of this.M.obj)if(!TYPES[o.t].low)obj(o);const tr=(far*.6)**2;for(const C of[this.wc,this.far.values()])for(const c of C)if((c.x-f[0])**2+(c.z-f[2])**2<(far*.6+30)**2)for(const o of c.big)if(TYPES[o.t].tree&&(o.x-f[0])**2+(o.z-f[2])**2<tr)obj(o);
      L.sort((p,q)=>p[0]-q[0]);const n=Math.min(L.length,max),B=S.buf&&S.buf.length>=max*20?S.buf:new Float32Array(max*20);for(let i=0;i<n;i++){const h=L[i][1],o=i*20;B.set(h.A,o);if(L[i][0]<4900&&R.pressed(h.x,h.z))B[o+3]*=.3;B.set(h.B,o+4);B.set(h.C,o+8)}S.buf=B;S.n=n;S.at=[f[0],f[2]];S.t=now;S.miss=miss;S.new_=true}
    S.f=f;S.r=far;return S}
});
const DRS={};
// is the living sand drawn; how thick the loose sand lies
const R_LS=w=>!!(w.R&&LSD.may(w.R,{env:w.env})),sandDeep=D=>clamp(.075+.35*D,.08,.17);
Object.assign(Renderer.prototype,{
  // the shader of loose snow, mud and sand, made when it is needed for the first time
  bankProg(){if(!this.pBM){this.step='snow drifts';this.pBM=this.prog(VSB,FSM.replace('#version 300 es','#version 300 es\n#define BERM'))}return this.ready(this.pBM)?this.pBM:null},
  heaps(S){const D=this.dr_,gl=this.gl;if(!D||!D.n||S.bg||S.mir||S.md===3)return;const p=this.bankProg();if(!p)return;if(!this.hpV){this.hpV=gl.createVertexArray();this.hpB=gl.createBuffer();gl.bindVertexArray(this.hpV);gl.bindBuffer(gl.ARRAY_BUFFER,this.hpB);for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null)}
    if(D.new_||this.hpD!==D){D.new_=false;this.hpD=D;gl.bindBuffer(gl.ARRAY_BUFFER,this.hpB);gl.bufferData(gl.ARRAY_BUFFER,D.buf.subarray(0,D.n*20),gl.DYNAMIC_DRAW)}
    this.uni(p,S,this.VP);gl.uniform4f(p.u.bH,D.r,-1,D.f[0],D.f[2]);gl.uniform4f(p.u.bC,...LSSAND,S.env.soK);gl.uniform4f(p.u.qP,S.env.soK===1?Math.min(.72,S.env.soD*.75)*.55:this.sh_?sandDeep(S.env.soD)*.55:0,0,0,0);gl.disable(gl.CULL_FACE);gl.bindVertexArray(this.hpV);gl.drawArraysInstanced(gl.TRIANGLES,0,216,D.n);gl.bindVertexArray(null);this.job('snow drifts')}
});
