"use strict";
// THUNDER: lightning with a real bolt, light that fills the sky, and thunder that arrives later the farther away it struck.
// Chosen in the Mission panel wherever it rains (M.thun: 0 none, 1 far away, 2 storm)

const THUNDERS=['None','Far away','Storm'];
// never in winter and never while it snows, whatever a mission file says
const thunOf=(M,W)=>W.rain&&!W.snow&&kindOf(M)!==2?M.thun??(W.thunder?2:0):W.dark?M.thun??1:0;
Object.assign(Play.prototype,{
  storm(dt){const k=this.w.wx.snow>0||kindOf(this.w.M)===2?0:this.w.wx.thunder;if(!k){this.lit=0;if(this.bolts)this.bolts.length=0;return}this.lit=Math.max(0,(this.lit||0)*(1-dt*7)-dt*.6);const calm=LS.get('calmflash');const B=this.bolts||(this.bolts=[]);for(const b of B){b.t+=dt;for(let i=0;i<b.f.length;i++){const f=b.f[i];if(b.t>=f&&b.t-dt<f&&!(calm&&i)){this.lit=Math.max(this.lit,b.l*rnd(.6,1)*(this.w.env.night?.8:.55)*(calm?.3:1));this.litAt=b.at}}}if(B.length&&B[0].t>.9)B.shift();if((this.thT=(this.thT??rnd(2,5))-dt)>0)return;this.thT=k>1?rnd(4,12):rnd(8,20);
    const p=this.p,near=k>1&&Math.random()<.3,d=near?rnd(320,750):k>1?rnd(900,3000):rnd(3000,6500),
      // most strokes fall where you are looking, so that you see them
      a=p.h+(Math.random()<.7?rnd(-.6,.6):rnd(-3.1,3.1));this.strike(p.x+Math.sin(a)*d,p.z+Math.cos(a)*d,d)},
  strike(x,z,d){const w=this.w,g=w.h(x,z),top=g+rnd(800,1050)+d*.10,S=[],grow=(p,q,n,wd,dep)=>{let a=p;for(let i=1;i<=n;i++){const f=i/n,j=(1-f)*.0+Math.sin(f*Math.PI)*.5+.18,s=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])/n*.62*j,b=i===n?q:[lerp(p[0],q[0],f)+rnd(-s,s)*1.5,lerp(p[1],q[1],f)+rnd(-s,s)*.5,lerp(p[2],q[2],f)+rnd(-s,s)*1.5];S.push([a,b,wd*(dep?1-f*.7:1),sstep(top,top-280,b[1])]);if(dep<2&&i>2&&i<n-1&&Math.random()<(dep?.08:.15)){const L=(a[1]-g)*rnd(.25,.6),t=rnd(6.28);grow(b,[b[0]+Math.sin(t)*L*.8,b[1]-L*rnd(.35,.8),b[2]+Math.cos(t)*L*.8],Math.round(rnd(6,12)),wd*.45,dep+1)}a=b}};
    grow([x+rnd(-140,140),top,z+rnd(-140,140)],[x,g-2,z],38,1,0);(this.bolts||(this.bolts=[])).push({S,t:0,d,at:[x,g+260,z],l:clamp(1.15-d/5200,.22,1),f:[.001,rnd(.07,.12),rnd(.18,.3),rnd(.34,.46)].slice(0,2+(Math.random()*3|0))});
    if(this.sx?.has('thunder')){const far=d>1300;this.fx(far?'thunder_far':'thunder',{at:[x,g+260,z],rate:rnd(.88,1.06),v:far?1.5:1,max:9000})}else this.fuse.push({t:Math.min(9,d/343),f:()=>this.snd.noise(2.6,240,40,d<1300?.7:.35)})},
  // the flash comes from where the stroke is: it lights the land, the walls and what they mirror like a lamp far away, in the same picture as the clouds
  boltLight(S,L,e){const k=(this.lit||0)*(1-(S.ins?.k||0)),b=this.litAt;if(k<.01||!b)return;const d=v3.sub(b,e),l=Math.hypot(...d)||1,far=v3.add(e,v3.norm([d[0],Math.max(d[1],l*.35),d[2]]),400),c=k*(this.w.env.night?1.5:1.1);S.boltD=v3.norm(d);L.unshift({ng:1,bolt:1,p:far,r:3000,c:[c*.82,c*.9,c*1.2],d:[0,-1,0],cos:-1.3})},
  // the bolt itself: a white core in a violet glow, that flickers and is gone in half a second
  drawBolts(e){for(const b of this.bolts||[]){let k=0;for(const f of b.f)if(b.t>=f)k=Math.max(k,Math.exp(-(b.t-f)*9));k*=Math.exp(-b.d*(this.w.env.fogD||0)*.10);if(k<.04)continue;const w=Math.max(.6,b.d*.00095)/.009;for(const[p,q,s,c]of b.S){if(c<.02)continue;this.beam(p,q,e,[.60,.64,1,.13*k*s*c],w*8*s);this.beam(p,q,e,[.72,.76,1,.30*k*s*c],w*3*s);this.beam(p,q,e,[1.6,1.65,1.9,Math.min(1,1.3*k)*c],w*Math.max(.42,s))}}}
});
