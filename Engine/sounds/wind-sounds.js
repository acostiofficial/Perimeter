"use strict";
// THE WIND YOU HEAR: the recorded wind of the game, played in several layers at once. Each layer runs at a speed of its own, so they never meet at the same place again and no loop can be
// heard. A deep one carries the weight, one on each side has its own gusts, one stands far away and wanders slowly, a light one is the air in the trees near you. Gusts take seconds to
// come and go. Nothing whistles and nothing is made of tones: only the recording, louder and softer, brighter and darker
class WindSound{
  constructor(S){this.S=S;const ac=this.ac=S.ac;this.t=Math.random()*400;this.wood=0;this.open=0;this.all=[];this.lid=ac.createBiquadFilter();this.lid.type='lowpass';this.lid.frequency.value=15000;this.lid.Q.value=.1;this.bus=ac.createGain();this.bus.gain.value=0;this.bus.connect(this.lid);this.lid.connect(S.weatherDry);this.bus.gain.setTargetAtTime(1,ac.currentTime,1.5);
    const buf=S.b.wind[0],[l0,l1]=S.lp.wind||[0,buf.duration],L=(rate,hp,lp,pan)=>{const s=ac.createBufferSource(),a=ac.createBiquadFilter(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;s.loop=true;s.loopStart=l0;s.loopEnd=l1;s.playbackRate.value=rate;a.type='highpass';a.frequency.value=hp;a.Q.value=.1;b.type='lowpass';b.frequency.value=lp;b.Q.value=.1;g.gain.value=0;s.connect(a);a.connect(b);b.connect(g);let P=null;if(ac.createStereoPanner){P=ac.createStereoPanner();P.pan.value=pan;g.connect(P);P.connect(this.bus)}else g.connect(this.bus);s.start(0,l0+Math.random()*(l1-l0)*.95);const o={s,a,b,g,P};this.all.push(o);return o};
    this.deep=L(.53,20,520,0);this.low=L(.71,30,900,-.15);this.left=L(.88,60,2600,-.6);this.right=L(1.06,60,2600,.6);this.far=L(.79,120,1300,.3);this.tree=[L(1.31,700,7500,-.45),L(1.47,800,8500,.5)]}
  set(p,v,k=.7){p.setTargetAtTime(v,this.ac.currentTime,k)}
  // 0 to 1: long swells of 10 to 30 seconds with shorter ones on them
  gust(o,q=1){const t=(this.t+o)*q;return clamp(sstep(.22,.80,lnoise(t*.055+3.7,11.3+o)*.66+lnoise(t*.19+9,27.1+o)*.34),0,1)}
  step(P,ride,ins,tun){const now=performance.now(),dt=Math.min(.5,(now-(this.at||now))/1000);this.at=now;const p=P.p,w=P.w,W=w.wx||wxOf(w.M),U=P.uav,x=U?U.p[0]:p.x,z=U?U.p[2]:p.z,y=U?U.p[1]:p.y+1.7,v=clamp(W.wind||0,0,2.6),s=this.set.bind(this);this.t+=dt*(1+.35*v);
    if((this.lk=(this.lk||0)-dt)<=0){this.lk=1;let tr=0;for(const o of w.near(x,z)||[]){const T=TYPES[o.t];if(!T||o._gone||!T.tree||T.herb)continue;const d=Math.hypot(o.x-x,o.z-z);if(d<26)tr+=1-d/30}let h=0;for(let i=0;i<6;i++){const a=i*1.047;h+=w.outer(x+Math.sin(a)*45,z+Math.cos(a)*45)/6}const al=y-w.outer(x,z);this.wood=clamp(Math.max(tr*.16,sstep(.42,.62,woodAt(x,z))*.8),0,1)*clamp(1-(al-14)/30,0,1);this.open=al>14?1:sstep(-1,13,y-1.7-h)}
    const V=(.045+.20*Math.pow(v,1.05))*(1+.25*this.open),g=this.gust(0),gl=this.gust(3.1),gr=this.gust(7.7),gf=this.gust(-9.3,.7),bare=w.M.theme===2?.6:1;
    s(this.lid.frequency,ride?lerp(2600,700,ins):ins>0?lerp(8000,tun?260:700,ins):15000,.4);s(this.bus.gain,ride?.75:1.25,.5);
    s(this.deep.g.gain,V*(.75+1.15*g)*(1+.5*sstep(1,2.2,v)),1.1);s(this.low.g.gain,V*(.30+.75*g),.9);
    s(this.left.g.gain,V*(.10+.80*gl),.8);s(this.left.b.frequency,900+2600*gl,.9);s(this.right.g.gain,V*(.10+.80*gr),.8);s(this.right.b.frequency,900+2600*gr,.9);
    s(this.far.g.gain,V*(.15+.45*gf),1.5);if(this.far.P)s(this.far.P.pan,Math.sin(this.t*.035)*.6,2);
    this.tree.forEach((q,i)=>s(q.g.gain,V*this.wood*bare*(.05+.55*Math.pow(i?gr:gl,1.6)),.6))}
  stop(){const t=this.ac.currentTime;this.bus.gain.cancelScheduledValues(t);this.bus.gain.setTargetAtTime(0,t,.2);for(const l of this.all)try{l.s.stop(t+1.2)}catch(e){}setTimeout(()=>{try{this.lid.disconnect()}catch(e){}},1700)}
}
{const S=Sfx.prototype,{weather,hush}=S;
  S.weather=function(ride,cloud,ins=0,tun=false){const r=weather.call(this,ride,cloud,ins,tun),P=window.perimeter?.play;if(!this.ac||!P||this.noWnd||!this.has('wind')||P.state!=='run'&&!this.wnd)return r;try{(this.wnd||(this.wnd=new WindSound(this))).step(P,ride,ins,tun)}catch(e){console.warn('wind',e);this.noWnd=true;try{this.wnd?.stop()}catch(q){}this.wnd=null}return r};
  S.hush=function(){if(this.wnd){this.wnd.stop();this.wnd=null}return hush.call(this)}}
