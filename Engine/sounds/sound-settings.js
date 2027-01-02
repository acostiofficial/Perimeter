"use strict";
// SOUND SETTINGS: how loud everything is, how strong the reverb is and how long it lasts; sounds of the menus; and music.
// Music: the Builder puts your songs into one file, Data/music.pack (sounds/music-pack.js). Or put the files into Data/music and write their names into Data/music/list.json, "menu" for the title screen and "game" for missions

// name, key, value at the beginning, highest value, what you hear when you let the slider go
const SNDROWS=[['Main volume','all',100,100,'rack'],['Menu sounds','menu',70,100,'zoomin'],['Weapons and effects','fx',100,150,'shot_pistol'],['Vehicles','veh',100,150,'horn_car'],['Weather and nature','nat',100,150,'bird_robin'],['Music','music',60,100,''],['Reverb','echo',100,200,'shot_pistol']],SNDSIZE=['Short','As recorded','Long'];
const SOUNDQ={get v(){if(!this.o){const q=LS.get('sounds80')||{};this.o={size:clamp(q.size??1,0,2)|0};for(const[,k,d,m]of SNDROWS)this.o[k]=clamp(Number.isFinite(q[k])?q[k]:d,0,m)}return this.o},put(k,v){this.v[k]=v;LS.set('sounds80',this.o)},reset(){this.o=null;LS.del('sounds80')},
  // the ear hears steps of the same ratio as equal
  k(n){return Math.pow(this.v[n]/100,1.6)}};
// what belongs to which slider; all other sounds are effects
const sndKind=n=>/^(wind|rain|thunder|bird|crow|eagle|owl|flap|flush|peck|crickets)/.test(n)?'nat':/^(rotor|engine|jet|lift|train|horn)/.test(n)?'veh':'fx';

{const S=Sfx.prototype,{attach,play,loop,echo}=S;
  S.attach=function(ac){if(!ac||this.ac)return attach.call(this,ac);attach.call(this,ac);const G=v=>{const g=ac.createGain();g.gain.value=v;return g};
    // one pair of faders for each kind: the direct sound, and what goes into the reverb
    this.bus={};for(const k of['fx','veh','nat']){const d=G(1),s=G(1);d.connect(this.dry);s.connect(this.send);this.bus[k]={d,s}}
    this.weatherDry.disconnect();this.weatherDry.connect(this.bus.nat.d);this.weatherWet.disconnect();this.weatherWet.connect(this.bus.nat.s);
    this.rev=G(1);this.si.disconnect();this.si.connect(this.rev);this.rev.connect(this.out);
    // menus and music are heard while the mission is paused, so they do not go through its main fader
    this.top=G(1);this.top.connect(ac.destination);this.menuG=G(1);this.menuG.connect(this.top);this.musicG=G(1);this.musicG.connect(this.top);this.levels(0)};
  S.levels=function(s=.06){if(!this.ac||!this.bus)return;const q=SOUNDQ,t=this.ac.currentTime,set=(g,v)=>{if(s)g.gain.setTargetAtTime(v,t,s);else g.gain.value=v},all=q.k('all');for(const k in this.bus){set(this.bus[k].d,q.k(k));set(this.bus[k].s,q.k(k))}set(this.rev,q.v.echo/100);set(this.top,all);set(this.menuG,q.k('menu'));set(this.musicG,q.k('music'));set(this.out,this.off_?0:.9*all);
    const d=window.perimeter?.snd;if(d?.ac&&d.on)d.out.gain.value=.5*all*q.k('fx');if(this.irK!==q.v.size)this.room()};
  S.mute=function(on){this.off_=!!on;if(this.ac)this.out.gain.setTargetAtTime(on?0:.9*SOUNDQ.k('all'),this.ac.currentTime,.05)};
  // the recorded echo, faded out earlier, or stretched so that it sounds like a larger room
  S.echo=function(){if(!this.ac||!this.ir)return echo.call(this);const d=this.ir;this.ir=null;this.ac.decodeAudioData(d,b=>{this.ir0=b;this.room()},()=>{})};
  S.room=function(){const b=this.ir0,z=SOUNDQ.v.size;if(!b||!this.si)return;this.irK=z;if(z===1){this.si.buffer=b;return}const r=b.sampleRate,q=z===2?1.9:1,n=Math.max(1,Math.floor(b.length*(z===2?q:.6))),o=this.ac.createBuffer(b.numberOfChannels,n,r),g=1/Math.sqrt(q);
    for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),d=o.getChannelData(c);for(let i=0;i<n;i++){const x=i/q,j=x|0,f=x-j,v=(s[j]||0)*(1-f)+(s[j+1]||0)*f;d[i]=z===2?v*g:v*Math.exp(-i/r*7)*(1-i/n)}}this.si.buffer=o};
  // while a sound is started, its kind stands in for the common way out
  const via=(o,n,f)=>{const b=o.bus?.[sndKind(n)];if(!b)return f();const d=o.dry,s=o.send;o.dry=b.d;o.send=b.s;try{return f()}finally{o.dry=d;o.send=s}};
  S.loop=function(n,...a){return via(this,n,()=>loop.call(this,n,...a))};
  S.play=function(n,o={}){const r=via(this,n,()=>play.call(this,n,o));
    // outside, an explosion comes back from the hills, softer and duller the farther they are away. A shot does not: its recording has the open air in it already, and a copy of it sounded like a second shot
    if(this.bus&&(this.L.ind||0)<.15&&this.n<14&&!o.back_&&/^(boom|ex_(small|mid|big|huge|fuel))$/.test(n)){const e=SOUNDQ.v.echo/100;if(e>0&&(o.v??1)>.2){/* the hills that send it back lie behind the explosion or beside it: an echo never comes from nearer than the blow itself */const c=[this.L.x,this.L.y,this.L.z],D_=o.at?Math.hypot(o.at[0]-c[0],o.at[2]-c[2]):0,h=D_>5?Math.atan2(o.at[0]-c[0],o.at[2]-c[2]):Math.random()*6.28;for(const[d_,w,k]of[[150,rnd(-.7,.7),.55],[265,rnd(-1.3,1.3),.42]]){const a=h+w,big=1,d=D_+d_*1.7;via(this,n,()=>play.call(this,n,{...o,back_:1,wall:0,at:[c[0]+Math.sin(a)*d*big,c[1]+12,c[2]+Math.cos(a)*d*big],v:(o.v??1)*k*e*(n==='boom'?1:.6),max:900}))}}}
    return r};
  // one sound without a mission: menus, and what the sliders let you hear
  S.click=function(n,v=1,to=this.menuG,wet=0){if(!this.has(n)||!this.top)return;const ac=this.ac,B=this.b[n],s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime;s.buffer=B[Math.random()*B.length|0];const lp=this.lp[n];g.gain.value=v*(SFX[n]?.[0]??.4);s.connect(g);g.connect(to);
    if(lp){g.gain.setTargetAtTime(0,t+.55,.06)}if(wet>0&&this.si.buffer){const c=ac.createConvolver(),w=ac.createGain();c.normalize=false;c.buffer=this.si.buffer;w.gain.value=wet*.4;g.connect(c);c.connect(w);w.connect(this.top);setTimeout(()=>{try{w.disconnect()}catch(e){}},6000)}
    s.start(t,lp?lp[0]:0);if(lp)s.stop(t+1);s.onended=()=>g.disconnect()};
  // simple effects on phones and before the recordings are there
  const Q=Sound.prototype,{start,mute}=Q,lvl=o=>{if(o.ac&&o.on)o.out.gain.value=.5*SOUNDQ.k('all')*SOUNDQ.k('fx')};Q.start=function(){const r=start.call(this);lvl(this);return r};Q.mute=function(on){mute.call(this,on);lvl(this)}}

// MUSIC: one song after the other in a new order each time. It fades when the mission begins or ends, and is softer while the game is paused
const MUSIC={L:null,cur:null,kind:'',job:0,last:'',
  /* missions: {number of the mission: songs}. They take the place of those for all missions. vol: {song: 0..1} */vol:{},
  async list(){this.L={};try{const q=JSON.parse(await getText('music/list.json')),ok=L=>(Array.isArray(L)?L:[]).filter(n=>typeof n==='string'&&n&&!/[\\/:]|\.\./.test(n));for(const k of['menu','game'])this.L[k]=ok(q[k]);for(const k in q.missions||{}){const l=ok(q.missions[k]);if(l.length)this.L['game '+k]=l}this.vol=q.vol&&typeof q.vol==='object'?q.vol:{}}catch(e){this.L={};console.warn('music',e)}},
  get some(){return Object.values(this.L||{}).some(l=>l.length)},
  loud(n){const v=+this.vol[n];return Object.hasOwn(this.vol,n)&&v>=0?Math.min(1,v):1},
  // the list for what is open now
  of(kind,A){const k='game '+A?.M?.id;return kind==='game'&&this.L?.[k]?.length?k:kind},
  drop(s=1){const c=this.cur;this.cur=null;this.job++;if(!c)return;const t=c.g.context.currentTime;c.g.gain.cancelScheduledValues(t);c.g.gain.setTargetAtTime(0,t,s/3);setTimeout(()=>{try{c.a.pause();c.a.removeAttribute('src');c.s.disconnect();c.g.disconnect()}catch(e){}URL.revokeObjectURL(c.u)},s*1000+300)},
  async next(S,kind){const L=this.L[kind]||[];if(!L.length)return;const j=++this.job;let n=L[Math.random()*L.length|0];if(L.length>1)while(n===this.last)n=L[Math.random()*L.length|0];this.last=n;this.busy=true;
    try{const b=await getFile('music/'+n);if(j!==this.job)return;const u=URL.createObjectURL(b),a=new Audio(u),s=S.ac.createMediaElementSource(a),g=S.ac.createGain();g.gain.value=0;s.connect(g);g.connect(S.musicG);const c=this.cur={a,s,g,u,n,k:-1,lv:this.loud(n)};a.loop=L.length===1;a.onended=()=>{if(this.cur===c)this.drop(.1)};a.onerror=()=>{if(this.cur===c){this.bad(n);this.drop(.1)}};await a.play()}catch(e){if(j===this.job){this.bad(n,e);this.drop(.1)}}finally{this.busy=false}},
  bad(n,e){console.warn('music',n,e||'');for(const k in this.L)this.L[k]=this.L[k].filter(q=>q!==n)},
  tick(){const A=window.perimeter,S=A?.sfx;if(!S?.musicG)return;if(!this.L){this.list();return}const kind=A.play?'game':GAMEONLY?'menu':'';if(kind!==this.kind){this.kind=kind;this.drop(2.5);this.wait=performance.now()+(kind==='game'?3000:900);return}
    if(!kind||SOUNDQ.v.music<=0||SOUNDQ.v.all<=0){if(this.cur)this.drop(1);return}const c=this.cur;if(!c){if(!this.busy&&performance.now()>(this.wait||0)&&S.ac.state==='running')this.next(S,kind);return}const k=A.play&&A.paused?.45:1;if(c.k!==k){c.g.gain.setTargetAtTime(k,S.ac.currentTime,c.k<0?.9:.35);c.k=k}}};
setTimeout(()=>{if(!MUSIC.L)MUSIC.list()},1500);
setInterval(()=>{try{MUSIC.tick()}catch(e){console.warn('music',e)}},400);

{const P=App.prototype;
  // the rows. In a mission, on the title screen and in the Builder they are the same
  P.sndRows=function(d){const S=this.sfx,q=SOUNDQ,wake=()=>{this.snd.start();if(this.snd.ac)S?.attach(this.snd.ac)},row=(n,...c)=>el('div',{cls:'gcr'},el('span',{textContent:n}),el('div',{cls:'gcc'},...c)),
      hear=(k,s)=>{if(!s||!S)return;wake();if(!S.top)return;const e=k==='echo'?q.v.echo/100:0,to=k==='menu'?S.menuG:S.top;S.click(s,k==='menu'||k==='all'?1:k==='echo'?.7:q.k(k),to,e)};
    const out=SNDROWS.map(([n,k,,m,s])=>{const o=el('output',{textContent:Math.round(q.v[k])+' %'}),i=el('input',{type:'range',min:0,max:m,step:5,value:q.v[k],'aria-label':n,on:{input:e=>{q.put(k,+e.target.value);o.textContent=Math.round(q.v[k])+' %';wake();S?.levels()},change:()=>hear(k,s)}});i.style.flex='2 1 60px';o.style.flex='0 0 64px';return row(n,i,o)});
    const z=segs(SNDSIZE,q.v.size,i=>{q.put('size',i);wake();S?.levels();hear('echo','shot_pistol');d()});z.setAttribute('aria-label','Length of the reverb');z.style.flex='1';out.push(row('Length of the reverb',z));
    out.push(el('p',{role:'status',textContent:MUSIC.some?'Music: '+(MUSIC.L.menu?.length||0)+' for the menu, '+Object.entries(MUSIC.L).reduce((s,[k,l])=>s+(k==='menu'?0:l.length),0)+' for missions.':'No music yet. Songs can be added in the Builder, where the music of the menu is chosen.'}),el('div',{cls:'row'},btn('Reset to Default Settings',()=>{q.reset();S?.levels();d()},{cls:'grow'})));return out};
  P.sndBox=function(){const o=el('div',{cls:'gcp'}),d=()=>o.replaceChildren(...this.sndRows(d));d();return o};
  P.soundPage=function(back){const leave=()=>{this.gpg=null;back()};this.gpg=leave;this.show(false,el('h2',{textContent:'Sound'}),this.sndBox(),el('div',{cls:'row'},btn('OK',leave,{cls:'hot grow',id:'sndOK'})))};
  GAME.screens.sound=A=>A.soundPage(()=>GAME.open('title'));
  // buttons of the menus click. The first press also wakes the sound card, which a browser allows only then
  addEventListener('click',e=>{const A=window.perimeter,b=e.target.closest?.('button');if(!A?.sfx||!b||!b.closest('#wrap'))return;A.snd.start();if(A.snd.ac)A.sfx.attach(A.snd.ac);if(SOUNDQ.v.menu>0)A.sfx.click(/^(Back|Cancel|Main menu|Continue)/.test(b.textContent)?'zoomout':'zoomin',1)},true)}
