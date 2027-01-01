"use strict";
// FIELDS AROUND THE BASE: small parcels of farmland in the basin of the Carpathians. They lie in open, flat places between the
// woods, in groups, never everywhere, and keep clear of buildings, fences and roads. Nothing is stored in the mission: build
// something there and the parcel makes room. The rule stands here and once more, word for word, in the ground surface
// (parcel in materials/shaders.js), so that trees know where a field is
const FLD={n:320,c:10};                            // squares of the map of good places, and the side of one in metres
const ihash=(x,y,s)=>{let h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,2246822519|0))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))&65535)/65535};
Object.assign(World.prototype,{
  // how good a place is for a field (0 to 255), between the squares of the map
  fieldGood(x,z){const F=this.fd.S,n=FLD.n,u=x/FLD.c+n/2-.5,v=z/FLD.c+n/2-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;if(i<0||j<0||i>n-2||j>n-2)return 0;const k=(j*n+i)*2;return(F[k]*(1-a)+F[k+2]*a)*(1-b)+(F[k+n*2]*(1-a)+F[k+n*2+2]*a)*b},
  // true when x, z lies in a field
  field(x,z){const D=this.fd,L=FLD.n*FLD.c/2;if(!D||!CARP.on||x<=-L||z<=-L||x>=L||z>=L)return false;const m=FLD.n*2,k=((z+L)/5|0)*m+((x+L)/5|0),c=D.C[k];if(c)return c===2;const r=this.parcel(((k%m)+.5)*5-L,((k/m|0)+.5)*5-L);D.C[k]=r?2:1;return r},
  fieldLand(x,z){const cx=Math.floor(x/430),cz=Math.floor(z/430);let d=9,b=[cx,cz];for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const kx=cx+i,kz=cz+j,ex=kx+.15+.7*ihash(kx,kz,1)-x/430,ez=kz+.15+.7*ihash(kx,kz,2)-z/430,l=ex*ex+ez*ez;if(l<d){d=l;b=[kx,kz]}}return b},
  parcel(X,Z){const q=((Z+1600)/10|0)*320+((X+1600)/10|0);if(this.fd.S[q*2+1]<100)return false;const x=X+Math.sin(Z/170)*14,z=Z+Math.sin(X/190)*14,[bx,bz]=this.fieldLand(x,z),
    a=ihash(bx,bz,3)*3.14159,s=Math.sin(a),o=Math.cos(a),wx=lerp(24,62,ihash(bx,bz,4)),wz=lerp(110,240,ihash(bx,bz,5)),ry=z*o-x*s,f1=Math.floor(ry/wz),sh=ihash(f1,bx,6)*60,rx=x*o+z*s+sh,f0=Math.floor(rx/wx),id=f0+(bx*97+bz*389)+'_'+(f1+bz*97),D=this.fd.P,h=D.get(id);if(h!==undefined)return h;
    const mx=(f0+.5)*wx-sh,good=t=>{const my=(f1+t)*wz;return this.fieldGood(mx*o-my*s,mx*s+my*o)},v=ihash(f0+bx*97+bz*389,f1+bz*97,7)>.07&&good(.5)>128&&good(.2)>110&&good(.8)>110&&(my=>{const q=this.fieldLand(mx*o-my*s,mx*s+my*o);return q[0]===bx&&q[1]===bz})((f1+.5)*wz);D.set(id,v);return v},
  // the map of good places: made when the plants are, before them
  fields(){const n=FLD.n,c=FLD.c,L=n*c/2,N=n*n,fm_=this.M.farm?1:0;if(!CARP.on){this.fd=null;return}
    const T=this.fdT||(this.fdT=(()=>{const A=new Float32Array(N);for(let k=0;k<N;k++){const x=(k%n+.5)*c-L,z=((k/n|0)+.5)*c-L,r=Math.hypot(x,z)+(lnoise(x/210+3,z/210+50)-.5)*260,p=lnoise(x/470+33.7,z/470+8.2)*.62+lnoise(x/190+5.1,z/190+61.4)*.38;A[k]=sstep(.45,.53,p+(.47-woodAt(x,z))*.42)*(1-sstep(1330,1480,r))}return A})()),S=new Uint8Array(N*2),B=new Float32Array(N).fill(99);
    // how far the nearest building, fence or road is, up to 60 metres
    const near=(x0,z0,x1,z1,f)=>{for(let j=Math.max(0,Math.floor((z0+L-60)/c));j<=Math.min(n-1,(z1+L+60)/c);j++)for(let i=Math.max(0,Math.floor((x0+L-60)/c));i<=Math.min(n-1,(x1+L+60)/c);i++){const d=f((i+.5)*c-L,(j+.5)*c-L),k=j*n+i;if(d<B[k])B[k]=d}};
    for(const o of this.M.obj){const t=TYPES[o.t];if(t.nat||t.cat===4||o.t==='guard')continue;const s=o.s||1,b=t.box||[t.bb[0],t.bb[2],t.bb[3],t.bb[5]],C=Math.cos(o.r),Q=Math.sin(o.r),r=Math.hypot(Math.max(-b[0],b[2]),Math.max(-b[1],b[3]))*s;near(o.x-r,o.z-r,o.x+r,o.z+r,(x,z)=>{const X=x-o.x,Z=z-o.z,u=(X*C-Z*Q)/s,v=(X*Q+Z*C)/s;return Math.hypot(Math.max(b[0]-u,u-b[2],0),Math.max(b[1]-v,v-b[3],0))*s})}
    for(const w of this.M.ways||[]){if(w.k==='tunnel')continue;const P=this.way(w).L,T=this.tunnels().length;for(let i=0;i<P.length;i+=2)if(!(T&&this.lidAt(P[i][0],P[i][1])!==null))near(P[i][0],P[i][1],P[i][0],P[i][1],(x,z)=>Math.max(0,Math.hypot(x-P[i][0],z-P[i][1])-w.w/2-2))}
    for(const[k,A]of this.M.W||[]){const a=(Math.floor(k/TKN)-TKH)*TS,b=(k%TKN-TKH)*TS;if(Math.max(Math.abs(a),Math.abs(b))>L+TS)continue;for(let q=0;q<A.length;q+=7)if(A[q]===A[q]){const x=a+q%WN*CELL,z=b+(q/WN|0)*CELL;near(x-50,z-50,x-50,z-50,(X,Z)=>Math.hypot(X-x,Z-z)+6)}}
    // steep ground is left alone. Outside the square it does not change, so it is worked out once
    const kO=this.rk+this.rv+[PLACE.x,PLACE.z];let O=this.fdO;if(!O||O.k!==kO){O=this.fdO={k:kO,s:new Float32Array(N)};for(let k=0;k<N;k++){const x=(k%n+.5)*c-L,z=((k/n|0)+.5)*c-L;if(T[k]>0&&!inMap(x,z)){const s=this.slopeAt(x,z);O.s[k]=Math.hypot(s[0],s[1])}}}
    for(let k=0;k<N;k++){const x=(k%n+.5)*c-L,z=((k/n|0)+.5)*c-L,g=T[k]>0?1-sstep(.10,.19,inMap(x,z)?this.slope(x,z):O.s[k]):0;S[k*2]=fm_*255*T[k]*g*sstep(16,46,B[k]);S[k*2+1]=fm_*255*sstep(4,34,B[k]+(lnoise(x/23,z/23)-.5)*12)*(1-sstep(.2,.32,inMap(x,z)?0:O.s[k]))}
    {const C=new Uint8Array(N);for(let k=0;k<N;k++)C[k]=S[k*2+1]>=64?1:0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;if(!S[k*2+1])continue;let c=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const x=i+a,z=j+b;if(x>=0&&z>=0&&x<n&&z<n)c+=C[z*n+x]}S[k*2+1]*=sstep(11,17,c)}}
    // what changed: the pieces of forest around it grow again
    const D=this.fd,V=this.fdV||(this.fdV=new Uint32Array(4096));let ch=!D;if(D)for(let k=0;k<N;k++)if(Math.abs(D.S[k*2]-S[k*2])>3||Math.abs(D.S[k*2+1]-S[k*2+1])>3){ch=true;const a=Math.floor((k%n*c-L)/FCELL)+32,b=Math.floor(((k/n|0)*c-L)/FCELL)+32;for(let j=Math.max(0,b-3);j<=Math.min(63,b+3);j++)for(let i=Math.max(0,a-3);i<=Math.min(63,a+3);i++)V[j*64+i]=(V[j*64+i]&~1023)|(this.ver&1023)}if(!ch)return;
    this.fd={S,C:new Uint8Array(N*4),P:new Map()};const R=this.R,gl=R.gl;let t=R.crT;const o=!t;if(o)t=R.crT=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,n,n,0,gl.RG,gl.UNSIGNED_BYTE,S);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);if(o)for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b)},
  fieldSig(a,b){return this.fdV&&a>=-32&&b>=-32&&a<32&&b<32?this.fdV[(b+32)*64+a+32]:0}
});

// no fields: everything that is not built on belongs to nature
const NOFARM=new Float32Array(12).fill(-1);
