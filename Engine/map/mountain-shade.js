"use strict";
// SHADOWS OF THE MOUNTAINS. A low sun behind a ridge puts the whole valley into shade: ground, roads, houses, trees, vehicles and people.
// The shadow maps round the player reach about 100 metres; this is the large scale. For every point of a net of 80 metres over the whole land it
// is worked out, up to which height the shade reaches there. Whatever lies lower is in the shade, a tower or a peak that stands out of it is lit.
// Made in small pieces in the background, again when the sun has moved. It is read for the corners of the triangles, so it needs no place among the
// pictures of a surface (GROUND uses all 16 that a DirectX card has). Mission: mountainShadow true (M.mts=1)

const MTN=320,MTC=80,MTU=19,MTO=640,MTOC=40;                          // points along a side, metres between them, place of the picture on the card
const MTV=`uniform highp sampler2D mtT;uniform float mtK;out float mS_;
float mtAt(vec3 w){if(mtK<=0.)return 1.;vec2 u=w.xz/${(MTN*MTC).toFixed(1)}+.5,e=abs(u-.5);if(max(e.x,e.y)>.497)return 1.;vec2 s=textureLod(mtT,u,0.).rg;return mix(1.,smoothstep(-s.y,s.y,w.y-s.x+s.y*.35),mtK);}
`;
{const P=Renderer.prototype,{prog,uni,airPlan}=P,H=Horizon.prototype,{tick,idle}=H;
  // every surface that is lit by the sun gets the shade from its corners
  P.prog=function(v,f){if(f.includes('in float mS_;')&&!v.includes('mtAt'))/* a shader may leave its main early, so main is called from a new one */v=v.replace('void main(){',()=>MTV+'void mtMain_(){')+'\nvoid main(){mS_=1.;mtMain_();mS_=mtAt(wp);}';return prog.call(this,v,f)};
  P.uni=function(p,S,...a){uni.call(this,p,S,...a);const u=p.u,gl=this.gl;if(u.mtT===undefined)return;const q=this.mt,E=S.env;gl.activeTexture(gl.TEXTURE0+MTU);gl.bindTexture(gl.TEXTURE_2D,this.mtTex());gl.uniform1i(u.mtT,MTU);gl.uniform1f(u.mtK,q?.on&&!S.bg&&!S.flat&&E.mts&&E.sunK?q.k:0);gl.activeTexture(gl.TEXTURE0)};
  P.mtTex=function(){const gl=this.gl;if(this.mtX&&this.mtG===gl)return this.mtX;const t=this.mtX=gl.createTexture();this.mtG=gl;gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,1,1,0,gl.RG,gl.FLOAT,new Float32Array([-9e3,1]));return t};
  // how much of the sun reaches this place past the mountains, 0 to 1
  P.mtLit=function(x,y,z){const q=this.mt;if(!q?.on)return 1;const u=x/MTOC+MTO/2-.5,v=z/MTOC+MTO/2-.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>MTO-2||j>MTO-2)return 1;const a=u-i,b=v-j,g=c=>{const o=(j*MTO+i)*2+c,D=q.D;return lerp(lerp(D[o],D[o+2],a),lerp(D[o+MTO*2],D[o+MTO*2+2],a),b)},w=g(1);return lerp(1,sstep(-w,w,y-g(0)+w*.35),q.k)};
  // no light in the haze round you where the mountain takes the sun away
  P.airPlan=function(S){airPlan.call(this,S);if(!(this.aF>0||this.aB)||!S.env.mts||!S.env.sunK)return;const m=this.mtLit(...S.eye);this.aF*=lerp(.2,1,m);if(m<.4)this.aB=false};
  // the work: first the heights of the land, once; then the shade for this sun
  P.mtWork=function(E,ms){const w=this.wld,L=E.land,C=this.hor.cur;if(!w||!L||!E.mts||!E.sunK||!w.rc||w.env?.land?.T!==L.T)return false;/* not before the mountains stand */if(C?.id!==L.T.id)return false;let q=this.mt;if(!q||q.M!==w.M||q.G!==w.M.H||q.T!==L.T)q=this.mt={M:w.M,G:w.M.H,T:L.T,h:null,D:null,on:false,k:0,job:null,s:null};
    const s=E.sunD,same=a=>a&&Math.abs(a[0]-s[0])+Math.abs(a[1]-s[1])*3+Math.abs(a[2]-s[2])<.004;let fresh=false;if(q.on&&q.k<1){q.k=Math.min(1,q.k+.08);fresh=true}
    if(!q.job){if(same(q.s))return fresh;q.job={s:[...s],g:mtMake(w,q,s)}}
    const t=performance.now();do{const r=q.job.g.next();if(r.done){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+MTU);gl.bindTexture(gl.TEXTURE_2D,this.mtTex());gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,MTO,MTO,0,gl.RG,gl.FLOAT,r.value);gl.activeTexture(gl.TEXTURE0);q.D=r.value;q.s=q.job.s;q.job=null;q.on=true;return true}}while(performance.now()-t<ms);return true};
  H.tick=function(S){tick.call(this,S);if(!S.bg)this.R.mtWork(S.env,1.6)};
  H.idle=function(E){const a=idle.call(this,E),b=!!E&&this.R.mtWork(E,6);return a||b};
  const load=World.prototype.load;World.prototype.load=function(M){this.R.wld=this;return load.call(this,M)};
}
function*mtMake(w,q,s){const n=MTN,c=MTC;let H=q.h;if(!H){H=new Float32Array(n*n);let top=-1e9;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const y=H[j*n+i]=w.outer((i+.5-n/2)*c,(j+.5-n/2)*c);if(y>top)top=y;if(i%80===79)yield}q.top=top;q.h=H}
  // the heights between the points of the net, on a round curve, so that no ridge is cut off straight and no slope shades itself in patches
  const m=MTO,e=MTOC;let U=q.u;if(!U){const V=new Float32Array(m*n),cr=(a,b,d,f,t)=>b+.5*t*(d-a+t*(2*a-5*b+4*d-f+t*(3*(b-d)+f-a)));U=new Float32Array(m*m);for(let j=0;j<n;j++){for(let i=0;i<m;i++){const x=(i+.5)*n/m-.5,a=Math.floor(x),t=x-a,g=k=>H[j*n+clamp(k,0,n-1)];V[j*m+i]=cr(g(a-1),g(a),g(a+1),g(a+2),t)}if(j%8===7)yield}for(let j=0;j<m;j++){const y=(j+.5)*n/m-.5,a=Math.floor(y),t=y-a,g=(k,i)=>V[clamp(k,0,n-1)*m+i];for(let i=0;i<m;i++)U[j*m+i]=cr(g(a-1,i),g(a,i),g(a+1,i),g(a+2,i),t);if(j%8===7)yield}q.u=U}
  const h=Math.hypot(s[0],s[2])||1e-6,X=s[0]/h/e,Z=s[2]/h/e,tan=s[1]/h,D=new Float32Array(m*m*2),S=[];for(let d=90;d<m*e*1.42;d+=Math.max(e,d*.045))S.push(d);
  for(let j=0;j<m;j++)for(let i=0;i<m;i++){const y0=U[j*m+i];let T=y0-300,at=90;for(const d of S){const fall=d*tan;if(q.top-fall<Math.max(T,y0-60))break;const u=i+X*d,v=j+Z*d,a=Math.floor(u),b=Math.floor(v);if(a<0||b<0||a>m-2||b>m-2)break;const f=u-a,g=v-b,o=b*m+a,y=(U[o]*(1-f)+U[o+1]*f)*(1-g)+(U[o+m]*(1-f)+U[o+m+1]*f)*g-fall;if(y>T){T=y;at=d}}const k=(j*m+i)*2;D[k]=T-2.5-1.5*Math.min(1,at/400);D[k+1]=1+at*.005;if(i%32===31)yield}
  return D}
// THE SIDE OF THE SUN. M.sunT turns the sun, and the moon, round the map: degrees. Where the highest mountain stands, seen from here
function peakSide(w,x,z){let best=0,q=-9;const y=w.outer(x,z);for(let a=0;a<360;a+=4){const t=a*Math.PI/180;for(let r=1700;r<=9300;r+=400){const e=(w.outer(x+Math.sin(t)*r,z+Math.cos(t)*r)-y)/r;if(e>q){q=e;best=a}}}return best}
// behind: the sun goes down behind that mountain. Otherwise it stands opposite and lights its face
function sunToPeak(w,M,x,z,behind){const E=makeEnv({...M,sunT:0}),s=E.sunD;M.sunT=((Math.round((peakSide(w,x,z)+(behind?0:180)-Math.atan2(s[0],s[2])*180/Math.PI)/5)*5)%360+360)%360;if(!M.sunT)delete M.sunT;M.mts=1}
