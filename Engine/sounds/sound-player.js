"use strict";
// SOUND PLAYER: plays the recorded sounds in space, with direction, distance and the speed of sound

// name: volume, distance in metres at which it is that loud, echo inside rooms
const SFX={thunder:[1.5,700,.5],thunder_far:[1.35,1500,.4],horn:[1.15,70,.3],horn_car:[.5,16,.2],horn_truck:[.6,22,.25],far_ak:[1,15,.4],far_lmg:[1.05,17,.4],far_smg:[.85,12,.35],far_shotgun:[1.1,16,.45],far_jack:[1.1,16,.45],far_sniper:[1.1,20,.45],glass:[.75,7,.2],beep:[.4,5,.05],door:[.55,3,.15],shot_rpg:[1.05,14,.4],keys:[.4,2,.1],shot_smg:[.85,12,.45],shot_shotgun:[1.1,16,.55],shot_jack:[1.05,16,.5],shot_lmg:[1.05,17,.5],shot_magnum:[1,14,.5],shot_dmr:[1.05,17,.5],pump:[.42,2,.14],shellin:[.34,2,.1],zoomin:[.3,2,0],zoomout:[.3,2,0],shot_rifle:[.95,15,.5],shot_ak:[1,15,.5],shot_sniper:[1.1,20,.55],shot_pistol:[.42,4,.25],boom:[1.5,26,.6],step_snow:[.34,2,.05],step_gravel:[.26,2,.08],step_grass:[.2,2,.04],step_dirt:[.24,2,.05],step_hard:[.24,2,.22],magout:[.3,2,.12],magout_ak:[.34,2,.12],magin_ak:[.4,2,.12],bolt_ak:[.42,2,.14],magin:[.36,2,.12],bolt:[.32,2,.14],rack:[.36,2,.14],dry:[.28,2,.1],shell:[.13,1.500,.2],hitdirt:[.5,5,.1],hitwall:[.55,6,.22],hitmetal:[.42,7,.3],rico:[.28,8,.4],crack:[.75,9,.3],whiz:[.6,4,.1],body:[.5,3,.12],cloth:[.2,2,.04],take:[.42,2,.12],bird_tit:[.25,11,.12],bird_finch:[.30,12,.12],bird_black:[.34,15,.14],bird_chiff:[.21,11,.12],bird_robin:[.27,12,.14],bird_wren:[.31,12,.14],bird_night:[.42,22,.18],bird_cuckoo:[.42,34,.2],bird_pigeon:[.34,16,.16],bird_swallow:[.22,11,.08],bird_sparrow:[.26,7,.08],bird_jay:[.40,18,.2],bird_magpie:[.34,16,.18],crow:[.50,20,.25],crows:[.52,28,.25],eagle:[.95,60,.35],owl:[.40,20,.2],flap:[.45,4,.08],flush:[.60,6,.1],peck:[.46,16,.2],flesh:[.45,4,.05],hurt:[.7,2,.05]};
// Only weather goes through the altitude-controlled bus, not engines or other effects.
const WEATHER_AUDIO=new Set(['wind','rain','thunder','thunder_far']);
function aircraftWeatherMix(ride,cloud){
  const normal={level:1,rate:1,cutoff:16000};
  if(!ride||!(ride.fly||ride.D?.jet||ride.D?.fly)||!cloud||!Number.isFinite(ride.y))return normal;
  const base=cloudFoot(cloud),top=cloudTop(cloud),start=Math.max(0,base*.18);
  if(!Number.isFinite(base)||!Number.isFinite(top)||top<=start)return normal;
  const t=Math.max(0,Math.min(1,(ride.y+1.5-start)/(top-start))),f=t*t*(3-2*t);
  return{level:1-f,rate:1-.38*f,cutoff:16000-13800*f};
}
function weatherRamp(param,value,t){
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);
  else{const current=param.value;param.cancelScheduledValues(t);param.setValueAtTime(current,t)}
  param.linearRampToValueAtTime(value,t+.25);
}
const BIGS=/^(boom|ex_|shot_(tank|howitzer|salvo|rpg)$)/;
class Sfx{
  // every sound is a file in this folder; sounds.json tells how many variants are in it and how long one lasts
  constructor(){this.b={};this.lp={};this.n=0;this.L={x:0,y:0,z:0,h:0,ind:0};this.last={};this.load().then(()=>{this.done=true},e=>{this.fail=true;console.warn(e)})}
  async load(){const list=JSON.parse(await getText('sounds/sounds.json')),C=self.OfflineAudioContext||self.webkitOfflineAudioContext,oc=(()=>{if(matchMedia('(pointer:coarse)').matches)try{return new C(1,1,24000)}catch(e){}return new C(1,1,44100)})();
    const one=async([n,o])=>{try{const raw=await(await getFile('sounds/'+(o.file||n+'.mp3'))).arrayBuffer();if(n==='ir_in'){this.ir=raw;this.echo();return}this.cut(n,o,await new Promise((ok,no)=>{const p=oc.decodeAudioData(raw,ok,no);p?.then?.(ok,no)}),oc)}catch(e){console.warn('sound',n,e)}};
    const Q=Object.entries(list);await Promise.all(Array.from({length:6},async()=>{while(Q.length)await one(Q.shift())}))}
  // one file into its variants. MP3 adds a short silence in front, which is measured and skipped
  cut(n,o,a,oc){const r=a.sampleRate,g=o.gain||1,k=o.variants||1,D=Array.from({length:a.numberOfChannels},(_,i)=>a.getChannelData(i));if(g!==1)for(const d of D)for(let i=0;i<d.length;i++)d[i]*=g;if(o.loop){this.b[n]=[a];this.lp[n]=[o.loop,o.loop+o.seconds];return}
    const L=o.seconds?Math.min(a.length,Math.round(o.seconds*r)):a.length;let m=0,q=0;for(let i=0;i<L;i++)m=Math.max(m,Math.abs(D[0][i]));while(q<L&&Math.abs(D[0][q])<m*.1)q++;const off=Math.round(clamp(q-(o.onset||0)*r,0,.06*r)),out=[];
    for(let v=0;v<k;v++){const s=v*L+off,e=Math.min(a.length,s+L);if(e-s<9)break;const b=oc.createBuffer(D.length,e-s,r);D.forEach((d,i)=>b.getChannelData(i).set(d.subarray(s,e)));out.push(b)}this.b[n]=out}
  // the room echo has to be at the sound card's own rate, so it waits for the sound card
  echo(){if(!this.ac||!this.ir)return;const d=this.ir;this.ir=null;this.ac.decodeAudioData(d,b=>{this.si.buffer=b},()=>{})}
  attach(ac){if(!ac||this.ac)return;this.ac=ac;const g=this.out=ac.createGain(),c=ac.createDynamicsCompressor();g.gain.value=.9;c.threshold.value=-4;c.knee.value=4;c.ratio.value=14;c.attack.value=.001;c.release.value=.07;g.connect(c);c.connect(ac.destination);this.dry=ac.createGain();this.dry.connect(g);this.wi=ac.createGain();this.wi.gain.value=0;this.si=ac.createConvolver();this.si.normalize=false;this.send=ac.createGain();this.send.connect(this.wi);this.wi.connect(this.si);this.si.connect(g);this.weatherDry=ac.createGain();this.weatherDry.connect(this.dry);this.weatherWet=ac.createGain();this.weatherWet.connect(this.send);this.weatherShots=new Set();this.echo()}
  has(n){return!!(this.ac&&this.b[n])}
  listen(x,y,z,h,ind){const L=this.L;L.x=x;L.y=y;L.z=z;L.h=h;if(this.ac&&L.ind!==ind){L.ind=ind;const t=this.ac.currentTime;this.wi.gain.setTargetAtTime(ind*.5,t,.12)}}
  where(p){const L=this.L,dx=p[0]-L.x,dz=p[2]-L.z,d=Math.hypot(dx,p[1]-L.y,dz),a=wrapA(L.h-Math.atan2(dx,dz));return{d,pan:d<.6?0:Math.sin(a)*Math.min(.85,.25+d/14),back:Math.cos(a)<0}}
  play(n,o={}){const B=this.b[n];if(!B||!this.ac||this.n>34)return;const weather=WEATHER_AUDIO.has(n),dry=weather?this.weatherDry:this.dry,send=weather?this.weatherWet:this.send;const ac=this.ac,[v,ref,rv]=SFX[n]||[.5,4,.1];let i=Math.floor(Math.random()*B.length);if(B.length>1&&i===this.last[n])i=(i+1)%B.length;this.last[n]=i;let g=v*(o.v??1),lp=0,pan=o.pan||0,delay=o.delay||0,wet=rv;
    if(o.at){const w=this.where(o.at);if(w.d>(o.max||ref*26))return;g*=w.d>ref?Math.pow(ref/w.d,.92):1;pan=w.pan;lp=19000/(1+Math.pow(w.d/(ref*4),1.25));/* something big: with distance the air takes the sharp crack away first, until only a dull thump is left */if(BIGS.test(n)){g*=Math.exp(-w.d/1500)*(w.d>ref?Math.pow(ref/w.d,.18):1);lp=(n==='ex_far'?5200:14000)/(1+Math.pow(w.d/(n==='ex_nuke'?700:3*Math.min(ref,42)),1.35))}if(w.back)lp*=.72;if(o.wall)lp*=.3;delay+=w.d/343;wet=Math.min(1.500,rv*(1+w.d/(ref*3)))}
    if(g<.0015)return;const s=ac.createBufferSource(),t=ac.currentTime+delay;s.buffer=B[i];s.playbackRate.value=(o.rate||1)*rnd(.965,1.035);let k=s;if(lp&&lp<15000){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(260,lp);f.Q.value=.3;k.connect(f);k=f}const G=ac.createGain();G.gain.value=g;/* for sounds/weapon-voices.js */this.lg=G.gain;this.ls=s;this.lt=t;this.lv=g;k.connect(G);if(this.L.ind){const e=ac.createGain();e.gain.value=wet*.5;G.connect(e);e.connect(send)}if(ac.createStereoPanner){const P=ac.createStereoPanner();P.pan.value=clamp(pan,-1,1);G.connect(P);P.connect(dry)}else G.connect(dry);if(weather)this.weatherShots.add(s);this.n++;s.onended=()=>{this.n--;this.weatherShots.delete(s);G.disconnect()};s.start(t)}
  loop(n,v,fade=1){if(!this.has(n))return null;const weather=WEATHER_AUDIO.has(n),dry=weather?this.weatherDry:this.dry,send=weather?this.weatherWet:this.send;const ac=this.ac,s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter(),t=ac.currentTime;f.type='lowpass';f.frequency.value=16000;s.buffer=this.b[n][0];s.loop=true;const lp=this.lp[n]||[0,0];s.loopStart=lp[0];s.loopEnd=lp[1];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+fade);s.connect(f);f.connect(g);let P=null;if(ac.createStereoPanner){P=ac.createStereoPanner();g.connect(P);P.connect(dry)}else g.connect(dry);const e=ac.createGain();e.gain.value=.12;g.connect(e);e.connect(send);s.start(0,lp[0]+(LOOSELOOP.test(n)?Math.random()*(lp[1]-lp[0])*.95:0));return{s,g,f,P}}
  // a motor siren winds up, wails, and runs down when the power is cut
  siren(at){if(!this.has('siren'))return;const ac=this.ac,t=ac.currentTime;if(at&&!this.sr){const l=this.sr=this.loop('siren',.0,.05);l.s.playbackRate.setValueAtTime(.3,t);l.s.playbackRate.exponentialRampToValueAtTime(1,t+2.6);l.on=t}if(at&&this.sr){const w=this.where(at),l=this.sr,g=.42*Math.min(1,(t-l.on+.15)/1.6)*(w.d>18?Math.pow(18/w.d,.8):1);l.g.gain.setTargetAtTime(g,t,.12);l.f.frequency.setTargetAtTime(Math.max(700,15000/(1+w.d/70)*(w.back?.75:1)),t,.12);if(l.P)l.P.pan.setTargetAtTime(w.pan,t,.1)}else if(!at&&this.sr){const l=this.sr;this.sr=null;const r=l.s.playbackRate;r.cancelScheduledValues(t);r.setValueAtTime(Math.max(.31,r.value),t);r.exponentialRampToValueAtTime(.22,t+3.4);l.g.gain.cancelScheduledValues(t);l.g.gain.setTargetAtTime(0,t+.6,.9);l.s.stop(t+4.5)}}
  // engines: one looping sound per vehicle, moved through space
  motor(id,n,at,v,rate,ref){if(!this.has(n))return;const M=this.mo=this.mo||{},t=this.ac.currentTime;let l=M[id];if(!l){l=M[id]=this.loop(n,0,.01);if(!l){delete M[id];return}l.g.gain.cancelScheduledValues(t)}const w=this.where(at);l.g.gain.setTargetAtTime(v*(w.d>ref?Math.pow(ref/w.d,1.05):1),t,.14);l.f.frequency.setTargetAtTime(Math.max(240,17000/(1+Math.pow(w.d/(ref*2.6),1.2))),t,.14);l.s.playbackRate.setTargetAtTime(rate,t,.25);if(l.P)l.P.pan.setTargetAtTime(w.pan,t,.1)}
  // loops that are looked after by themselves, such as trains and the bell of a crossing
  hold(id,...a){this.motor(id,...a);if(this.mo?.[id])this.mo[id].own=1}
  let(id){const l=this.mo?.[id];if(l){l.own=0;const k={};for(const i in this.mo)if(i!==id)k[i]=1;this.motors(k)}}
  motors(keep){for(const id in this.mo||{})if(!keep[id]&&!this.mo[id].own){const l=this.mo[id],t=this.ac.currentTime;l.g.gain.setTargetAtTime(0,t,.25);l.s.stop(t+1.5);delete this.mo[id]}}
  // Safe to call periodically: decoding may finish after the mission starts.
  ambient(M){if(!this.ac)return;const W=wxOf(M),A=this.amb=this.amb||[];
    for(const[n,v,fade]of[['wind',this.noWnd?((kindOf(M)===2?.1:.055)+.2*Math.min(2,W.wind))*.3:0,2.5],['rain',this.noRain&&W.rain?.12+.09*W.rain:0,1.5]]){
      if(!v||A.some(l=>l.name===n))continue;const l=this.loop(n,v,fade);if(!l)continue;
      l.name=n;if(n==='wind')l.s.playbackRate.value=.92+.16*W.wind;
      A.push(l);
    }
  }
  weather(ride,cloud,ins=0,tun=false){if(!this.ac)return;let m=aircraftWeatherMix(ride,cloud);const t=this.ac.currentTime;/* under a roof wind and rain are heard from outside only, deep in a tunnel not at all */if(ins>0){ins=Math.round(ins*20)/20;m={...m,level:m.level*(1-ins*(tun?1:.72)),cutoff:Math.round(Math.min(m.cutoff,lerp(9000,tun?320:900,ins)))}}
    if(this.weatherLevel!==m.level){this.weatherLevel=m.level;weatherRamp(this.weatherDry.gain,m.level,t);weatherRamp(this.weatherWet.gain,m.level,t)}
    for(const l of this.amb||[]){
      if(l.cutoff!==m.cutoff){l.cutoff=m.cutoff;weatherRamp(l.f.frequency,m.cutoff,t)}
      if(l.name==='rain'&&l.rate!==m.rate){l.rate=m.rate;weatherRamp(l.s.playbackRate,m.rate,t)}
    }
  }
  hush(){if(!this.ac)return;for(const i in this.mo||{})this.mo[i].own=0;this.motors({});const t=this.ac.currentTime;for(const l of[...(this.amb||[]),this.sr].filter(Boolean)){l.g.gain.cancelScheduledValues(t);l.g.gain.setTargetAtTime(0,t,.12);l.s.stop(t+.8)}this.amb=[];this.sr=null;
    for(const s of this.weatherShots){try{s.stop(t)}catch(e){}}this.weatherShots.clear();
    // Reset on the next active mission, not while old weather is fading out.
    this.weatherLevel=undefined;
  }
  mute(on){if(this.ac)this.out.gain.setTargetAtTime(on?.0:.9,this.ac.currentTime,.05)}
}
