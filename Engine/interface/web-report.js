"use strict";
// WHEN THE GAME STOPS IN THE BROWSER: what happened is written down, the next start is lighter and goes on by itself, and a report can be copied and sent.
// weblog: the last 90 lines, also of the runs before. A tab that closes without saying so (sessionStorage run) counts as a stop as well
const WEBLOG={key:'weblog',L:[],add(s){try{const t=new Date().toTimeString().slice(0,8)+' '+String(s).replace(/^V120 /,'').slice(0,420);this.L=[...LS.get(this.key)||[],t].slice(-90);LS.set(this.key,this.L)}catch(e){}},
  text(){const R=window.perimeter?.R;return['Perimeter, '+VER,navigator.userAgent,'Drawn by: '+(GCARD.raw||'not known'),'Picture: '+['full','light','lightest'][LITE.on]+(R?', '+R.W+' x '+R.H:''),'Screen: '+innerWidth+' x '+innerHeight+' x '+devicePixelRatio,'',...(LS.get(this.key)||[])].join('\n')},
  button(){return btn('Copy the report',async e=>{const b=e?.currentTarget||e?.target,t=this.text();WEBLOG.held=1;try{await navigator.clipboard.writeText(t);if(b)b.textContent='Copied'}catch(_){prompt('Copy the report:',t)}})}};
if(WEBGAME){const SS={get(k){try{return sessionStorage.getItem('perimeter:'+k)}catch(e){return null}},set(k,v){try{v===null?sessionStorage.removeItem('perimeter:'+k):sessionStorage.setItem('perimeter:'+k,v)}catch(e){}}};
  window.perimeterGpuLog=s=>WEBLOG.add(s);WEBLOG.add('---- page opened, '+$('ver').textContent);
  let seen=0;const note=t=>{if(seen++<12)WEBLOG.add('mistake: '+t)};addEventListener('error',e=>{if(e.message)note(e.message+' '+String(e.filename||'').split('/').pop()+':'+e.lineno)});addEventListener('unhandledrejection',e=>note(String(e.reason?.stack||e.reason).slice(0,300)));
  const began=LITE.begin;let first=true;LITE.begin=function(){const was=first&&SS.get('run');first=false;
    // the page was gone in the middle of loading or playing: a tab that fell over
    if(was&&/load|play/.test(was)){WEBLOG.add('the last run ended by itself while: '+was);this.on=this.want();this.down()}
    // after a crash Chrome and Edge draw without the graphics card until every window is closed. The game would hardly move then, so this is said before anything is loaded
    if(GCARD.weak===2&&!SS.get('slow')){WEBLOG.add('no graphics card: '+GCARD.raw);setTimeout(()=>{const b=$('cvGo');b.textContent='Play without it (very slow)';b.onclick=()=>{SS.set('slow','1');open3D()}},0);throw Object.assign(Error('The browser draws without your graphics card right now. After a crash it switches the card off until it is closed. Close all windows of the browser, open it again and come back to this page. If that does not help, turn on graphics acceleration in the settings of the browser, under System.'),{software:true})}
    began.call(this);SS.set('run','load')};
  setInterval(()=>{const a=window.perimeter;if(a&&!a.lost)SS.set('run',document.hidden?'away':a.play&&!a.paused?'play '+a.M.name+', '+Math.round(performance.now()/1000)+' s':'menu')},1500);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)SS.set('run','away')});addEventListener('pagehide',()=>SS.set('run',null));
  document.addEventListener('webglcontextlost',e=>{const a=window.perimeter,R=a?.R;if(e.target?.id!=='gl'||a?.lost)return;SS.set('run',null);WEBLOG.add('THE CARD STOPPED. Picture '+LITE.on+', '+(a?.play?'play, '+a.M.name:a?'menu':'loading')+', busy with: '+(R?.stuck?.()||R?.lastPhase||R?.step||'not known'));LITE.down()},true);
  // the message, and on by itself after a moment. The browser can keep the 3D view back for up to two minutes after a stop; open3D waits for it
  cardLost=function(A,part,again){SS.set('again','1');const n=LITE.kept,go=()=>location.reload(),p=el('p',{role:'status'});let t=8;const tick=()=>{if(WEBLOG.held){p.textContent='Press Go on when you are ready.';return}p.textContent='The game goes on in '+t+' seconds.';if(t--<=0){go();return}setTimeout(tick,1000)};setTimeout(tick,0);
    return[el('h2',{textContent:'The graphics card stopped the picture'}),el('p',{textContent:n>1&&LITE.on>1?'The lightest picture was on already. Close the browser completely and open it again, or try another browser.':LITE.left?'It stopped at: '+LITE.left+'. This part is left out from now on, everything else stays as it was.':'Nothing is lost that was saved. The game starts again with a lighter picture.'}),p,el('div',{cls:'row'},btn('Go on',go,{cls:'hot grow'}),WEBLOG.button())]};
  // after such a stop the videos of the beginning are not shown again
  const{enter}=GAME;GAME.enter=async function(go){const a=SS.get('again');if(!a)return enter.call(this,go);SS.set('again',null);const list=CAMP.list;CAMP.list=function(k){return k==='intro'?[]:list.call(this,k)};try{return await enter.call(this,go)}finally{CAMP.list=list}};
  // Configuration, Graphics: choose the picture
  const P=App.prototype,{gfx}=P;P.gfx=function(...a){const r=gfx.apply(this,a),go=f=>()=>{f();SS.set('again','1');SS.set('run',null);location.reload()},on=LITE.on,box=el('div',{},el('h3',{textContent:'Picture in the browser'}),
      el('p',{textContent:on?(on>1?'Lightest: 720p, no shadows, no mountains.':'Light: simple surfaces that every card can draw.')+' The full picture looks like the game for Windows, but the graphics card can stop with it. Then the game comes back with the light one.':'Full, like the game for Windows. When the graphics card stops, the game comes back with the light one.'}),
      el('div',{cls:'row'},...[['Full',0],['Light',1],['Lightest',2]].map(([t,l])=>btn(t+(l===on?' (now)':''),go(()=>LITE.put(l)),{cls:'grow',disabled:l===on}))),
      on===1?btn(LS.get('litegrass')!==0?'Grass blades off':'Grass blades on',go(()=>{LS.get('litegrass')!==0?LS.set('litegrass',0):LS.del('litegrass');LITE.put(1)})):'',WEBLOG.button());
    r?.prepend?.(box);return r}}
