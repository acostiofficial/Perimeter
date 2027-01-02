"use strict";
// YOUR OWN MUSIC IN A LOOP: one piece for the menu of the game and one for every mission, chosen in the Builder (tab Sound). They go before the songs in Data/music (sounds/sound-settings.js), which play as before where nothing is chosen.
// M.song {id, n pieces, name, type, z size, d length in seconds, v volume 5..100}. Mission file: music. Menu: song in the storage of the Builder and in campaign.cube. The files are kept like the videos (interface/mission-order.js)
const SONGTOP=120e6,songClean=q=>q&&typeof q==='object'&&/^[a-z0-9]{4,24}$/.test(q.id)&&Number.isInteger(q.n)&&q.n>0&&q.n<60?{id:q.id,n:q.n,name:String(q.name||'Music').slice(0,80),type:/^(audio|video)\/[\w.+-]{2,30}$/.test(q.type)?q.type:'audio/mpeg',z:Math.max(0,+q.z||0),d:Math.max(0,+q.d||0),v:clamp(Math.round(+q.v)||70,5,100)}:null,
  // every sound and video file that belongs to a mission file
  mediaOf=f=>[filmClean(f?.films?.before),filmClean(f?.films?.after),songClean(f?.music)].filter(Boolean);
{const T=toFile,I=fromFile;toFile=function(M){const o=T(M),s=songClean(M.song);if(s)o.music=s;return o};fromFile=function(d){const M=I(d),s=songClean(d.music);if(s)M.song=s;return M}}
CAMP.song=function(){return songClean(GAMEONLY?this.src?.song:LS.get('menusong'))};
{const x=CAMP.extra;CAMP.extra=function(){const s=this.song();return{...x.call(this),...(s?{song:s}:{})}}}
FILM.used=function(id){return[LS.get('menusong'),...(LS.get('intro')||[]),...(LS.get('outro')||[])].some(q=>q?.id===id)||(LS.get('index')||[]).some(q=>mediaOf(LS.get('m:'+q.id)).some(v=>v.id===id))};
FILM.putSong=async function(b,tell=()=>{}){if(b.size>SONGTOP)throw Error('This file has '+Math.round(b.size/1e6)+' MB. The most is '+SONGTOP/1e6+' MB');tell('Listening to the file');
  const d=await new Promise((ok,no)=>{const a=new Audio(),u=URL.createObjectURL(b),end=(f,x)=>{clearTimeout(t);a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');URL.revokeObjectURL(u);f(x)},t=setTimeout(()=>end(no,Error('This file did not open')),20000);a.preload='metadata';a.onloadedmetadata=()=>end(ok,isFinite(a.duration)?a.duration:0);a.onerror=()=>end(no,Error('This file cannot be played. Use MP3, WAV, OGG, M4A or FLAC'));a.src=u});
  const id=uid(),C=FILMCUT/4*3,n=Math.max(1,Math.ceil(b.size/C)),f=songClean({id,n,name:b.name,type:b.type,z:b.size,d:Math.round(d*10)/10,v:70});await this.run('readwrite',s=>s.put(b,id));if(PROGRAM?.look)for(let i=0;i<n;i++){tell('Saving the music, '+Math.round(i/n*100)+' %');PROGRAM.look(filmPart(f,i),await base64Of(b.slice(i*C,(i+1)*C)));await nap(80)}return f};
// ---- the player
{const next=MUSIC.next;
  MUSIC.own=function(kind,A){return kind==='menu'?CAMP.song():kind==='game'?songClean(A?.M?.song):null};
  MUSIC.next=async function(S,kind){const f=this.own(kind,window.perimeter);if(!f||this.gone===f.id)return next.call(this,S,this.of(kind,window.perimeter));const j=++this.job;this.busy=true;
    try{const u=await FILM.get(f);if(!u)throw Error(f.name+' is not on this computer');if(j!==this.job)return;const ac=S.ac,g=ac.createGain();g.gain.value=0;g.connect(S.musicG);let a,s;
      // a short loop is kept unpacked, so that it goes round without a gap; a long piece is read as it plays
      if(f.d>0&&f.d<=75){const B=await ac.decodeAudioData(await(await fetch(u)).arrayBuffer());if(j!==this.job){g.disconnect();return}s=ac.createBufferSource();s.buffer=B;s.loop=true;s.connect(g);s.start();a={pause(){try{s.stop()}catch(e){}},removeAttribute(){}}}
      else{a=new Audio(u);a.loop=true;s=ac.createMediaElementSource(a);s.connect(g);await a.play();if(j!==this.job){a.pause();s.disconnect();g.disconnect();return}}
      this.cur={a,s,g,u:'',n:f.name,k:-1,own:f.v/100}}
    catch(e){if(j===this.job){console.warn('music',e);this.gone=f.id}}finally{if(j===this.job)this.busy=false}};
  // silent behind the loading screen and the videos
  MUSIC.tick=function(){const A=window.perimeter,S=A?.sfx;if(!S?.musicG)return;if(!this.L){this.list();return}const kind=LOADER.on?'':A.play?'game':GAMEONLY?'menu':'',o=kind?this.own(kind,A):null,key=kind+(o?.id||this.of(kind,A));
    if(key!==this.kind){this.kind=key;this.busy=false;this.gone='';this.drop(kind?2:1.2);this.wait=performance.now()+(o?250:kind==='game'?3000:900);return}
    if(!kind||SOUNDQ.v.music<=0||SOUNDQ.v.all<=0){if(this.cur)this.drop(1);return}const c=this.cur;if(!c){if(!this.busy&&performance.now()>(this.wait||0)&&S.ac.state==='running')this.next(S,kind);return}const k=(A.play&&A.paused?.45:1)*(c.own!==undefined?(o?.v??70)/100:c.lv??1);if(c.k!==k){c.g.gain.setTargetAtTime(k,S.ac.currentTime,c.k<0?.9:.35);c.k=k}};
  // the program may play at once; a browser waits for the first click
  if(GAMEONLY){const o=GAME.opened;GAME.opened=function(A,...a){const r=o.call(this,A,...a);let n=0;const h=setInterval(()=>{if(A.sfx){clearInterval(h);if(!PROGRAM&&!navigator.userActivation?.hasBeenActive)return;try{A.snd.start();if(A.snd.ac)A.sfx.attach(A.snd.ac);A.snd.ac?.resume?.()}catch(e){console.warn(e)}}else if(++n>40)clearInterval(h)},150);return r}}}
// ---- the panel, tab Sound
if(!GAMEONLY){const A=App.prototype,{startCard,orderRows,remove}=A,clock=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');let hear=null;const quiet=()=>{if(hear){hear.a.pause();if(hear.b.isConnected)hear.b.textContent='Listen';hear=null}};
  const rows=(app,title,say,get,set)=>{const f=get(),msg=el('p',{role:'status',textContent:f?f.name+', '+clock(f.d)+', '+(f.z/1e6).toFixed(1)+' MB. It plays in a loop.':say}),n=el('span',{cls:'lv',textContent:(f?.v??70)+' %'});
    const pick=()=>chooseFile('audio/*,.mp3,.wav,.ogg,.oga,.opus,.m4a,.aac,.flac,.weba',async b=>{if(app.filmBusy)return;app.filmBusy=1;quiet();msg.className='';try{const M=app.M,q=await FILM.putSong(b,s=>msg.textContent=s);if(app.M!==M){FILM.drop(q);return}q.v=f?.v??70;set(q);if(f)FILM.drop(f);app.sheet()}catch(e){msg.className='warn';msg.textContent=String(e?.message||e)}finally{app.filmBusy=0}});
    return[el('h3',{textContent:title}),msg,el('div',{cls:'row'},btn(f?'Another file':'Choose an audio file',pick,{cls:'grow'}),f?btn('Listen',async e=>{const b=e.currentTarget;if(hear?.b===b){quiet();return}quiet();const u=await FILM.get(f);if(!u){app.toast('This file is not on this computer. Choose it again');return}const a=new Audio(u);a.loop=true;a.volume=clamp(f.v/100*SOUNDQ.k('music')*SOUNDQ.k('all'),0,1);hear={a,b};b.textContent='Stop';a.play().catch(()=>quiet())},{cls:'grow'}):null,f?btn('Take it away',()=>{quiet();set(null);FILM.drop(f);app.sheet()}):null),
      f?el('label',{cls:'rg'},'Volume',el('input',{type:'range',min:5,max:100,step:5,value:f.v,'aria-label':'Volume of this music',on:{input:e=>{f.v=+e.target.value;n.textContent=f.v+' %';if(hear)hear.a.volume=clamp(f.v/100*SOUNDQ.k('music')*SOUNDQ.k('all'),0,1)},change:()=>set(f)}}),n):null].filter(Boolean)};
  A.startCard=function(...a){const M=this.M;return[...startCard.apply(this,a),...rows(this,'Music of the mission','No music. Choose one, and it plays in a loop from the beginning to the end of this mission.',()=>songClean(M.song),q=>{if(q)M.song=q;else delete M.song;this.saveNow()})]};
  A.orderRows=function(...a){return[...orderRows.apply(this,a),...rows(this,'Music in the menu of the game','No music. Choose one, and it plays in a loop while the menu of the game is open.',()=>CAMP.song(),q=>{if(q)LS.set('menusong',q);else LS.del('menusong');CAMP.share(600)})]};
  A.remove=async function(id){const s=songClean(LS.get('m:'+id)?.music),r=await remove.call(this,id);if(s)FILM.drop(s);return r};
  const play=A.startPlay;A.startPlay=function(...a){quiet();return play.apply(this,a)}}
