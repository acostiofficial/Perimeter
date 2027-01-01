"use strict";
// WEATHER MADE BY THE LAND. Over the whole landscape lies a net of 96 x 96 points with the pressure of the air and how strongly it rises or sinks there. Every half second it goes on one step:
//   height     the air over high ground is thinner; where it is pushed up a slope by the wind it cools and clouds form, behind the ridge it sinks and the sky opens
//   sun        slopes that face the sun warm up, the pressure falls and air streams together there: heaps grow over ridges by day. At night cold air fills the valleys
//   systems    large highs and lows wander over the land with the wind. In a low the air rises: more clouds, lower and taller. In a high it sinks: clear sky, higher and flatter clouds
// The clouds themselves (CLFIELD in core/sky.js) ask this map: x more or fewer of them, y how much higher their foot lies, z how tall they tower, w the pressure. Their shadows on the land ask it too
const PRN=96;
{const R=Renderer.prototype,{begin}=R,I=(i,j)=>j*PRN+i,
  blur=(A,r,n=2)=>{const N=PRN,T=new Float32Array(N*N);for(let q=0;q<n;q++){for(let j=0;j<N;j++){let s=0;for(let i=-r;i<=r;i++)s+=A[I(clamp(i,0,N-1),j)];for(let i=0;i<N;i++){T[I(i,j)]=s/(2*r+1);s+=A[I(Math.min(N-1,i+r+1),j)]-A[I(Math.max(0,i-r),j)]}}for(let i=0;i<N;i++){let s=0;for(let j=-r;j<=r;j++)s+=T[I(i,clamp(j,0,N-1))];for(let j=0;j<N;j++){A[I(i,j)]=s/(2*r+1);s+=T[I(i,Math.min(N-1,j+r+1))]-T[I(i,Math.max(0,j-r))]}}}return A};
  function*heights(w,q){const N=PRN,c=q.side/N,H=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){H[I(i,j)]=w.outer((i+.5-N/2)*c,(j+.5-N/2)*c);if(i%16===15)yield}
    const s=q.s=blur(Float32Array.from(H),1,2),l=q.l=blur(Float32Array.from(H),9,2);q.gx=new Float32Array(N*N);q.gz=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=I(i,j);q.gx[k]=(s[I(Math.min(N-1,i+1),j)]-s[I(Math.max(0,i-1),j)])/(2*c);q.gz[k]=(s[I(i,Math.min(N-1,j+1))]-s[I(i,Math.max(0,j-1))])/(2*c)}
    q.up=new Float32Array(N*N);q.out=new Float32Array(N*N*4);q.show=new Float32Array(N*N*4);q.ok=1}
  // one step of the weather
  const go=(q,E,t,first,dt_)=>{const N=PRN,c=q.side/N,[wx,wz,ws]=E.wnd||[1,0,.2],s=E.sunD,day=E.night||!(E.sunK>0)?0:clamp(s[1]*1.6,0,1)*Math.min(1,E.sunK),P=q.p||(q.p=new Float32Array(N*N)),D=(q.way=(q.way||0)+(first?0:dt_*(6+16*ws)));
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=I(i,j),x=(i+.5-N/2)*c,z=(j+.5-N/2)*c,gx=q.gx[k],gz=q.gz[k],n=1/Math.sqrt(1+gx*gx+gz*gz),warm=day*((s[1]-gx*s[0]-gz*s[2])*n-s[1])*1.6,rel=clamp((q.s[k]-q.l[k])/260,-1,1),X=(x-wx*D)/6800+t*.0011,Z=(z-wz*D)/6800;
      // wandering highs and lows, and smaller ones in them
      const sys=(lnoise(X+31.7,Z+8.1)*.68+lnoise(X*2.3+5.3,Z*2.3+71.2)*.32-.5)*3.4;P[k]=clamp(sys*.75-warm*1.1-rel*day*.45+rel*(1-day)*.30,-1.6,1.6)}
    blur(P,2,1);const U=q.up,V=q.u2||(q.u2=new Float32Array(N*N)),b=900*(.5+ws)/c,at=(A,u,v)=>{u=clamp(u,0,N-1.001);v=clamp(v,0,N-1.001);const i=u|0,j=v|0,a=u-i,d=v-j,k=I(i,j);return(A[k]*(1-a)+A[k+1]*a)*(1-d)+(A[k+N]*(1-a)+A[k+N+1]*a)*d};
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=I(i,j),l=P[I(Math.max(0,i-1),j)]+P[I(Math.min(N-1,i+1),j)]+P[I(i,Math.max(0,j-1))]+P[I(i,Math.min(N-1,j+1))]-4*P[k],rise=(q.gx[k]*wx+q.gz[k]*wz)*(1.1+1.9*Math.min(ws,1.6)),src=clamp(rise,-1.1,1.1)+clamp(l*2.2,-.5,.5)-P[k]*.62;
      // what rises is carried on by the wind for a while, and dies away
      V[k]=first?src:lerp(src,at(U,i-wx*b*.12,j-wz*b*.12),.86)}
    q.up=V;q.u2=U;const O=q.out,C=blur(Float32Array.from(V),5,2);for(let k=0;k<N*N;k++){const u=clamp(C[k]*1.15,-1.1,1.1),p=P[k];O[k*4]=u*.17;O[k*4+1]=clamp(.07+.09*p-.05*u+clamp((q.l[k]-q.base)/2600,0,.14),0,.30);O[k*4+2]=clamp(u*.75-p*.20,0,1);O[k*4+3]=p}
    if(first)q.show.set(O)};
  R.airPress=function(S){if(S.bg||S.fogD===0||!S.env?.cl||!this.wld?.outer||this.sky.st<3)return;const w=this.wld,E=S.env,L=E.land,id=(w.M.id||'')+'/'+(L?.T.id||'flat')+'/'+[PLACE.x,PLACE.z]+'/'+(w.rk||0);let q=this.prs;if(!q||q.id!==id){if(L&&this.hor?.cur?.id!==L.T.id&&L.T.map&&!CARP.on)return;const s=Math.max((L?.T.back||0)*2.1,18000),o=this.prs,was=o?.ok&&o.t&&o.side===s?o:o?.was;q=this.prs={id,side:s,ok:0,at:0,was:was?.side===s&&was.M===w.M?was:null,M:w.M,way:was?.way};q.g=heights(w,q)}
    const now=performance.now();if(q.g){const t0=now;try{while(performance.now()-t0<.7)if(q.g.next().done){q.g=null;break}}catch(e){this.prs={id,bad:1};console.warn('Pressure:',e);return}if(q.g)return;if(q.was){q.keep=q.was.show;q.t=q.was.t}q.base=q.l[I(PRN/2,PRN/2)]}if(!q.ok)return;
    const first=!q.n;if(first||now-q.at>(this.touch?1600:500)){q.at=now;q.n=(q.n||0)+1;go(q,E,S.time||0,first,this.touch?1.6:.5)}
    // it never jumps: what is shown follows what was worked out
    if(first&&q.keep){q.show.set(q.keep);q.keep=q.was=null;q.old_=1}const gl=this.gl,k=first&&!q.old_?1:this.touch?.05:.016;if(!first&&(q.f=(q.f||0)+1)%(this.touch?9:3))return;const A=q.show,O=q.out;for(let i=0;i<A.length;i++)A[i]+=(O[i]-A[i])*k;if(!q.t){q.t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,q.t);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,v)}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,q.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,PRN,PRN,0,gl.RGBA,gl.FLOAT,A);gl.bindTexture(gl.TEXTURE_2D,null)};
  // for a program that draws clouds. unit: free place for the picture, off: how far the clouds have drifted
  R.pressU=function(u,unit,off,c){if(!u.pK)return;const gl=this.gl,q=this.prs?.ok&&this.prs.n?this.prs:this.prs?.was,on=q?.ok&&q.t;gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,on?q.t:this.nB);gl.uniform1i(u.PR,unit);gl.activeTexture(gl.TEXTURE0);/* a closed blanket of rain clouds only gets hills and hollows */gl.uniform4f(u.pK,off[0],off[1],on?CLM/q.side:0,on?lerp(1,.30,sstep(.70,.95,c.cov)):0)};
  R.begin=function(S){const r=begin.call(this,S);try{this.airPress(S)}catch(e){this.prs={id:this.prs?.id,bad:1};console.warn('Pressure:',e)}return r}}
