"use strict";
// DIRECTX 11, DIRECTX 12 AND OPENGL. Vulkan takes the large shaders of the game as they are. DirectX does not: it translates every shader a second time, and one that
// holds Low, Medium and High together takes it up to a minute, for every kind of surface. So there each shader is made for one quality only. The game starts
// with the small one for Low; those for Medium and High are made in the background and put in when they are finished
const OTHERWAYS=['Direct3D 11','D3D11-on-12 / D3D12','OpenGL'],otherWay=()=>OTHERWAYS.includes(GCARD.backend),dxWay=()=>/D3D|Direct3D/.test(GCARD.backend||'');

// ---- STEPS: a way that has not proved itself yet begins on Low with your resolution and all colours. After 45 seconds of pictures without a stop Medium is allowed, then
// High. When the card stops, the way goes one step back and stays there. Step 0 is the old safe mode: 720p and hardly any effects. Every new version begins again at step 1
const wayKey=()=>'way:'+GCARD.backend,wayState=()=>{const q=LS.get(wayKey());return q&&q.v===VER?q:{v:VER,s:dxWay()?2:1,m:3}},wayStage=()=>otherWay()?wayState().s:3,wayTop=()=>LITE.on?0:typeof PHONE!=='undefined'&&PHONE.coarse&&WEBGAME&&!(typeof GFX!=='undefined'&&GFX.s?.q)?1:[0,0,1,2][wayStage()]??2;
const wayLost=()=>{if(!otherWay()||globalThis.stopFound?.()||globalThis.groundBlame?.())return;/* a part of the picture that can be left out is switched off by itself (careful-start.js) */{const R=typeof A!=='undefined'&&A?A.R:null,g=R&&GUILTY[R.stuck()];if(g&&!R.go.no(g)){gpuPhase('switched off for the next start: '+PARTS[g]);return}}const q=wayState(),s=Math.max(0,q.s-1);LS.set(wayKey(),{v:VER,s,m:s});gpuPhase('way '+GCARD.backend+' goes back to step '+s)};
function wayBegin(gl){if(!otherWay())return;gpuPhase('way '+GCARD.backend+', step '+wayStage());
  // DirectX gives a flat value of the first corner to the whole triangle, OpenGL that of the last one. To copy the latter, an extra stage was put into every single object. Here
  // all corners of a triangle have the same flat values, so the extra stage is not needed
  if(dxWay())try{const x=gl.getExtension('WEBGL_provoking_vertex');x?.provokingVertexWEBGL(x.FIRST_VERTEX_CONVENTION_WEBGL)}catch(e){}}
// the stop is noted before anything else hears of it; also while the game is still loading
document.addEventListener('webglcontextlost',e=>{if(e.target?.id==='gl'&&!(typeof A!=='undefined'&&A&&A.lost))wayLost()},true);

// ---- one shader for each quality
{const R=Renderer.prototype,{prog,full}=R,Q=/uniform float ([^;]*\bqual\b[^;]*);/g,has=s=>/uniform float [^;]*\bqual\b[^;]*;/.test(s);
  const fixed=(s,i)=>s.replace(Q,(m,l)=>{const L=l.split(',').map(t=>t.trim()).filter(t=>t!=='qual');return(L.length?'uniform float '+L.join(',')+';':'')+'const float qual='+i+'.;'});
  R.prog=function(v,f){if(!dxWay()||!has(v)&&!has(f))return prog.call(this,v,f);const i=this.qi||0,q=prog.call(this,fixed(v,i),fixed(f,i));q.vf=[v,f];q.lv=i;q.sv={};(this.lvP||(this.lvP=[])).push(q);return q};
  // at most two are being made at a time, and at most one is put in before a picture begins, never in the middle of one
  R.lvTick=function(){const L=this.lvP,i=this.qi;if(!L||i===undefined||this.gl.isContextLost())return;let busy=0;for(const q of L)for(const k in q.sv)if(q.sv[k].making)busy++;
    for(const q of L){if(q.lv===i||!q.ok)continue;let s=q.sv[i];if(!s){if(busy>=2)continue;s=q.sv[i]=prog.call(this,fixed(q.vf[0],i),fixed(q.vf[1],i));s.making=true;busy++;continue}
      if(s.making){let ok=false;try{ok=this.ready(s)}catch(e){/* this one stays as it was */console.warn(e);s.making=false;q.lv=i;q.old=true;gpuPhase('shader for quality '+i+' not made');continue}if(!ok)continue;s.making=false}
      q.sv[q.lv]={p:q.p,u:q.u,ok:true,sh:[]};q.p=s.p;q.u=s.u;q.lv=i;return}};
  R.full=function(){if(this.lvP)this.lvTick();return full.call(this)};
  // From Medium on every shader also writes down how shiny a floor is, and the reflections read that (mk_ in materials/shaders.js, FWF in core/mirror.js). The small shaders of Low write another number in the same place:
  // read as shine it turned dry concrete, metal and grass into mirrors. So there are no reflections until all shaders are those of the chosen quality
  const{mirrors}=R;R.lvSame=function(){return!this.lvP||this.lvP.every(q=>!q.ok||q.lv===this.qi&&!q.old)};
  R.mirrors=function(S){return(!dxWay()||this.lvSame())&&mirrors.call(this,S)}}

// ---- going up the steps
{const P=App.prototype,{level}=P;
  P.level=function(i,sc){const t=wayTop();if(!this.R.compat&&i>t){this.wayWant=i;this.note=QUAL[i].name+' comes by itself when '+GCARD.backend+' has run well for a while';if(this.gq>=t&&!this.lv)return;i=t}else if(i<=t)this.wayWant=0;return level.call(this,i,sc)};
  let t=0,seen=0;setInterval(()=>{const X=typeof A!=='undefined'?A:null;if(!X||X.lost||!otherWay()||document.hidden)return;const R=X.R,n=R.submitted||0;if(n===seen)return;seen=n;t++;if(LITE.on){/* the light picture stays as it is (light-picture.js) */R.watch=true;return}const q=wayState();
    // while a way is on trial the end of every job is watched, so that a stop can name the one that never finished
    R.watch=q.s<q.m||t<60;if(!globalThis.groundReady?.()){t=Math.min(t,20);return}if(R.compat||q.s>=q.m||t<45)return;t=0;LS.set(wayKey(),{...q,s:q.s+1});X.top=Math.max(X.top,wayTop());gpuPhase('way '+GCARD.backend+' goes on to step '+(q.s+1));const w=X.wayWant;if(w){X.level(Math.min(w,wayTop()),1);if(w>wayTop())X.wayWant=w}X.gd?.()},1000)}
