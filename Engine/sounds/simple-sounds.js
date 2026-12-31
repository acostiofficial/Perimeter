"use strict";
// SIMPLE SOUNDS: small synthesized effects, used on phones and in the editor

class Sound{
  constructor(){this.on=true}
  start(){if(this.ac){if(this.ac.state==='suspended')this.ac.resume().catch(()=>{});return}
    try{const C=self.AudioContext||self.webkitAudioContext,a=this.ac=new C();this.out=a.createGain();this.out.gain.value=this.on?.5:0;this.out.connect(a.destination);
      const nb=this.nb=a.createBuffer(1,a.sampleRate,a.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }catch(e){this.ac=null}}
  mute(on){this.on=on;if(this.ac)this.out.gain.value=on?.5:0}
  noise(dur,f0,f1,vol){if(!this.ac||!this.on)return;const a=this.ac,t=a.currentTime,s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=this.nb;f.type='lowpass';f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(this.out);s.start(t,rnd(.3));s.stop(t+dur)}
  tone(f0,f1,dur,vol,type='square'){if(!this.ac||!this.on)return;const a=this.ac,t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+dur)}
}
