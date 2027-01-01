"use strict";
// WIND THAT FLOWS. Until now every movement was "time x strength of the wind": whenever the weather changed the strength a little, trees, grass, rain and mist jumped to another place at once.
// Now the way the wind has gone is added up step by step, with a clock that runs even when single pictures take longer, and the strength itself swells and calms down slowly. The card gets
// wdp: x how far the gusts have travelled in metres, z the strength added up over time, w that calm clock (GUST and SWAY in materials/shaders.js)
{const R=Renderer.prototype,{begin,uni,shRest}=R,WRAP=2688;
  R.windNow=function(S){const N=S.env.wnd,t=S.time||0,o=this.wi||(this.wi={t,T:t,d:.02,z:N[2],s:0,q:N[2]*t,x:N[0],y:N[1]}),off=GFX.f&&!GFX.f.wind;let dt=t-o.t;o.t=t;if(dt<0||dt>1){o.T=t;o.z=N[2];o.q=N[2]*t;o.x=N[0];o.y=N[1];dt=0}
    // one long picture does not make one long step: the clock follows the real one softly and never stands still while it runs
    if(dt>0){o.d+=(dt-o.d)*.15;let a=o.d+clamp((t-o.T-o.d)*.08,-o.d*.3,o.d*.5+.004);if(t-o.T>.35)a=t-o.T;o.T+=a;const k=1-Math.exp(-a/3);o.z+=(N[2]-o.z)*k;o.x+=(N[0]-o.x)*k;o.y+=(N[1]-o.y)*k;const T=o.T,z=o.z*(1+.17*Math.sin(T*.213)+.13*Math.sin(T*.087+1.3)+.08*Math.sin(T*.47+.6));o.v=z;o.q+=z*a;o.s=(o.s+(2.5+7*z)*a)%WRAP}
    const z=off?0:Math.max(0,o.v??o.z),l=Math.hypot(o.x,o.y)||1;this.wv=[o.x/l,o.y/l,z<.004?0:z];(this.wdp||(this.wdp=new Float32Array(4))).set([o.s,0,o.q,o.T]);this.wZ=o.q;return this.wv};
  // for mist and curtains of rain: a wind that, times the time, gives the way really gone
  R.windWay=function(S){const t=S.time||0,o=this.wi;return o&&t>1?(.5*o.T+2.2*o.q)/t:.5+2.2*S.env.wnd[2]};
  R.uni=function(p,S,VP,vm){uni.call(this,p,S,VP,vm);if(p.u.wdp&&this.wdp)this.gl.uniform4fv(p.u.wdp,this.wdp)};
  // the shadow of what moves in the wind moves with it in every picture near you, and in every second one farther away
  R.shRest=function(i,ev){const r=shRest.call(this,i,ev);if(!r||!(this.qi>0)||!((this.wv?.[2]||0)>.12)||!window.perimeter?.play||KEEP.k>=3)return r;return i===0?false:i===2?(ev&1)!==0:r}}

// ==== WEATHER AND EYES: in heavy rain, snow, dust, fog and mist nobody sees farther than the air allows, also those you have shot at. Seen through it, they aim worse
{const P=Play.prototype;
  // how far a man can be made out, in metres
  P.seeFar=function(){const t=this.time;if(t-(this.sfT??-9)<.5&&t>=this.sfT)return this.sfD;this.sfT=t;const w=this.w,E=w.env,W=w.wx,p=this.p,f=(E.fogD||0)*(.80+.35*Math.exp(-Math.max(p.y,0)/520))*(typeof thinAir==='function'?thinAir({eye:[0,p.y,0]}):1);
    return this.sfD=1.4/Math.max(1e-4,f+.0060*(W.rain||0)+.0100*(W.snow||0)+.0120*(W.dust||0)+.0120*Math.min(1.5,E.mist||0))};
  P.seeR=function(r){const d=this.seeFar();return Math.min(r*clamp(Math.sqrt(d/150),.42,1),d*.8)};
  P.hitK=function(d){return lerp(1,.35,sstep(.35,.9,d/this.seeFar()))}}
