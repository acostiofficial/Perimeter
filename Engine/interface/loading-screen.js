"use strict";
// THE LOADING SCREEN. It covers the picture while a mission is opened, and behind it the mission is really drawn, once in every direction, until grass, trees, shaders and files are ready.
// Time stands still meanwhile: no guard moves and nobody hears you. Then comes the video of the briefing, if there is one, and the mission begins. After a won mission: its video, the result, and the next mission
const LOADER={on:0,hold:0,st:null,
  dom(){if(this.el)return this.el;const E=el('div',{id:'loader',hidden:true});E.innerHTML='<div class="lscr-pic"></div>'+(LOGO.is(GAMEONLY?CAMP.src?.title||'Perimeter':gameName())?'<div class="lscr-logo">'+LOGO.pic({light:1})+'</div>':'')+'<div class="lscr-text"><h1></h1><p class="lscr-line"></p><div class="lscr-box"><p class="lscr-say" role="status"></p><div class="lscr-bar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><i></i></div></div></div><video playsinline></video><p class="lscr-skip">Enter: skip</p>';document.body.append(E);E.addEventListener('click',()=>this.tap());const q=s=>E.querySelector(s);this.q={pic:q('.lscr-pic'),name:q('h1'),line:q('.lscr-line'),bar:q('.lscr-bar'),fill:q('.lscr-bar i'),say:q('.lscr-say'),box:q('.lscr-box'),v:q('video'),skip:q('.lscr-skip')};return this.el=E},
  // q: {name, load, pic}
  show(q){const E=this.dom(),p=isPic(q.load?.p)||picClean(q.pic)||CAMP.cover();clearTimeout(this.ht);this.on=1;this.p=this.s=0;this.q.pic.style.backgroundImage=p?'url('+p+')':'';this.q.name.textContent=q.name||'';this.q.line.textContent=q.load?.t||'';E.className='';E.hidden=false;this.go(0);this.say('Loading');this.q.pic.classList.remove('run');void E.offsetWidth;this.q.pic.classList.add('run')},
  // the bar glides to where the loading is, exactly like the one when the game starts (GAME.bar in interface/game-start.js)
  go(p){this.p=Math.max(this.p,Math.min(1,p));if(!this.gt)this.gt=setInterval(()=>this.glide(),50);this.glide()},
  glide(){this.s=this.p-this.s<.004?this.p:this.s+(this.p-this.s)*.22;const n=Math.round(this.s*100);this.q.fill.style.transform=`scaleX(${this.s.toFixed(4)})`;this.q.bar.setAttribute('aria-valuenow',n);if(this.s>=1||!this.on){clearInterval(this.gt);this.gt=0}},
  async full(){this.go(1);while(this.on&&this.s<1)await nap(30);await nap(280)},say(s){if(this.said!==s||this.q.say.textContent!==s)this.q.say.textContent=this.said=s},
  hide(){this.on=0;const E=this.dom();E.classList.add('out');this.ht=setTimeout(()=>{E.hidden=true;this.q.pic.style.backgroundImage='';this.q.pic.classList.remove('run')},620)},
  // two pictures of the browser: what was just changed is really on the screen
  shown:()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(f,30)));setTimeout(f,400)}),
  tap(){const f=this.tapF;if(f)f()},
  // ---- a video over everything. true: it was there and has ended or was skipped
  async film(f,url){const u=url||await FILM.get(f);if(!u)return false;const E=this.dom(),v=this.q.v,was=this.on;clearTimeout(this.ht);this.on=1;this.filming=1;E.hidden=false;E.className='film';this.q.skip.hidden=false;const A=window.perimeter;A?.sfx?.mute(true);
    await new Promise(ok=>{let done=0;const t0=performance.now(),end=()=>{if(done)return;done=1;clearTimeout(t);this.tapF=null;v.onended=v.onerror=null;v.pause();v.removeAttribute('src');v.load();ok()},t=setTimeout(()=>{if(v.readyState<2)end()},12000);v.volume=clamp(SOUNDQ.k('all'),0,1);v.onended=v.onerror=end;this.tapF=()=>{if(performance.now()-t0>250)end()};v.src=u;v.play().catch(()=>{v.muted=true;v.play().catch(end)});setTimeout(()=>{if(!done)this.q.skip.classList.add('low')},4000)});
    v.muted=false;this.q.skip.classList.remove('low');this.q.skip.hidden=true;this.filming=0;/* it stays black until something else is shown */E.className='film';if(was)this.on=1;else this.hide();return true},
  // the panel shows how it looks
  async preview(M){if(this.on)return;this.show({name:M.name,load:M.load,pic:M.pic});const s=(M.load?.s??6)*1000,t0=performance.now();let stop=0;this.tapF=()=>stop=1;while(!stop&&performance.now()-t0<Math.max(1500,s)){this.go((performance.now()-t0)/Math.max(1500,s));this.say(this.p<.4?'Building the mission':this.p<.8?'Grass and trees':'Almost ready');await nap(40)}if(!stop)await this.full();this.tapF=null;this.hide()},
  // ---- a mission begins. ask: starts it (the old startPlay)
  async begin(A,ask){const M=A.M,L=M.load||{};let ok=false;try{await this.shown();this.say('Building the mission');const film=SAVES.next?Promise.resolve(null):FILM.get(M.films?.in).catch(()=>null);FILM.get(M.films?.out).catch(()=>{});ask();for(let i=0;!A.play&&i<800;i++){this.go(.02+.16*(1-Math.exp(-i/60)));await nap(50)}if(!A.play)throw Error('The mission did not start');if(GAMEONLY&&GAME.back)GAME.back.hidden=true;
      this.warm(A,(L.s??6)*1000);while(this.hold)await nap(40);if(!A.play)return;/* broken off */this.still=1;this.say('Loading');await this.full();if(!A.play)return;
      const u=await film;if(u&&A.play){this.still=1;await this.film(M.films.in,u)}
      if(!A.play)return;if(!A.touchUI&&!PAD.on&&(L.k||!document.pointerLockElement&&!A.free)){this.still=1;this.go(1);this.say('Click, or press a key, to begin');this.dom().className='wait';await new Promise(r=>{this.tapF=r});this.tapF=null;this.el.classList.remove('wait');A.lock()}ok=true}
    catch(e){console.error(e);A.toast?.(String(e.message||e).slice(0,120))}
    finally{this.hold=0;this.still=0;this.tapF=null;if(A.play){A.last_=undefined;A.play.acc=0;A.sfx?.mute(false)}this.hide()}return ok},
  // ---- drawing it in every direction. Runs inside the pictures of the game (A.frame, below)
  warm(A,min){const P=A.play,p=P.p,own=Object.getPrototypeOf(P).frame,Q=[];/* the wrecks and moving parts that would otherwise be built in the first minute */
    {const ids=[...new Set(A.M.obj.filter(o=>TYPES[o.t].drive).map(o=>o.t).concat(A.M.obj.filter(o=>o.via).map(o=>VIA[o.via].t)))];if(!A.R.compat){for(const id of ids)Q.push(()=>need(wreckId(id)),()=>moving(id));for(const b in BLOW)if(A.M.obj.some(o=>o.t===b))Q.push(()=>need(TYPES['rest_'+b]?'rest_'+b:wreckId(b)))}}
    let n=0;P.frame=function(dt){if(n++<3)own.call(P,1/60)};A.adapt=()=>{};A.sfx?.mute(true);this.st={P,Q,n0:Q.length,min,t0:performance.now(),k:0,ok:0,h:p.h,pt:p.pitch,why:'',wt:performance.now()};this.hold=1},
  loose(A){const S=this.st;if(!S)return;this.st=null;this.hold=0;delete S.P.frame;delete A.adapt;A.ema=.016;A.R.gs=0;A.cool=performance.now()+3000;S.P.p.h=S.h;S.P.p.pitch=S.pt},
  // one picture of it
  step(A,ms,frame){const S=this.st,P=S.P,p=P.p,R=A.R,N=12;if(A.play!==P){this.loose(A);return}const was=A.last_,v=Math.min(N,Math.floor(S.k/5));p.h=v<N?wrapA(S.h+v*2*Math.PI/N):S.h;p.pitch=v<N?-.04:S.pt;this.late=0;frame.call(A,ms);if(A.last_===was)return;S.k++;const q=S.Q.pop();if(q)try{q()}catch(e){console.warn(e)}
    const now=performance.now(),t=now-S.t0,why=[this.late?'Preparing the graphics':'',S.Q.length?'Vehicles':'',A.w.growing?'Grass and trees':'',this.files>0?'Textures and sounds':'',A.lv?'Preparing the graphics':''].filter(Boolean)[0]||'';if(why!==S.why){S.why=why;S.wt=now}S.ok=why||v<N?0:S.ok+1;
    const done=v>=N&&(S.ok>=20||/* something that never gets ready must not keep the mission away */now-S.wt>15000)||t>50000,part=.18+.5*Math.min(1,S.k/(N*5))+.24*Math.min(1,S.ok/20);this.say(done?'Almost ready':why||'Looking around');this.go(Math.min(done?1:.95,.18+.82*Math.min(done?1:part,t/Math.max(1,S.min))));if(done&&t>=S.min){this.go(1);this.loose(A)}},
  // ---- on to another mission
  async next(A,id){if(this.on)return;let f;try{f=await CAMP.file(id);if(!f)throw Error('That mission could not be opened')}catch(e){A.toast?.(String(e.message||e));return}this.show({name:f.name,load:loadClean({p:f.loading?.picture,s:f.loading?.seconds??6,t:f.loading?.text,k:f.loading?.waitForClick}),pic:f.picture});
    try{await this.shown();if(A.play)A.stopPlay();A.saveIf();A.fresh=false;A.open(fromFile(f));$('wrap').hidden=true;await nap(60)}catch(e){console.error(e);A.toast?.('That mission could not be opened');this.hide();return}if(GAMEONLY)LS.set('campAt',id);this.inner=1;try{await this.begin(A,()=>A.startPlay(false))}finally{this.inner=0}}
};
LOADER.files=0;LOADER.late=0;
{const A=App.prototype,{startPlay,frame,finish,pause,look,mdown,mup}=A,ready=Renderer.prototype.ready,get=getFile;
  Renderer.prototype.ready=function(q){const r=ready.call(this,q);if(!r&&q)LOADER.late=1;return r};
  getFile=async function(p){LOADER.files++;try{return await get(p)}finally{LOADER.files--}};
  // Walk here and Play again begin at once, everything is there already
  A.startPlay=function(peace,...a){const go=()=>startPlay.call(this,peace,...a);if(LOADER.on||peace||this.play||this.lost||!GAMEONLY&&LS.get('ldtest')===0)return go();if(this.studioClosed)return;const M=this.M;LOADER.show({name:M.name,load:M.load,pic:M.pic});if(GAMEONLY&&CAMP.ids().includes(M.id))LS.set('campAt',M.id);LOADER.begin(this,go)};
  A.frame=function(ms){if(LOADER.still||LOADER.filming){this.last_=ms;return}if(LOADER.hold&&this.play)return LOADER.step(this,ms,frame);return frame.call(this,ms)};
  A.pause=function(...a){if(LOADER.on){if(LOADER.filming){LOADER.all=1;LOADER.tap()}return}return pause.apply(this,a)};A.look=function(...a){if(!LOADER.on)return look.apply(this,a)};A.mdown=function(e){if(LOADER.on){LOADER.tap();return}return mdown.call(this,e)};A.mup=function(e){if(!LOADER.on)return mup.call(this,e)};
  addEventListener('keydown',e=>{if(!LOADER.on||e.key==='Alt'||/^F\d/.test(e.key))return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const a=window.perimeter;if(LOADER.tapF){/* a video is only skipped on purpose */if(LOADER.filming&&!/^(Enter|NumpadEnter|Space|Escape)$/.test(e.code))return;if(e.code==='Escape')LOADER.all=1;LOADER.tap();return}if(e.code==='Escape'&&!GAMEONLY&&a?.play&&LOADER.hold){LOADER.loose(a);a.stopPlay()}},true);
  // a controller: the lower button skips and begins
  setInterval(()=>{if(LOADER.on&&LOADER.tapF&&PAD.t&&PAD.read()&&(PAD.hit(0)||PAD.hit(9)))LOADER.tap()},50);
  // ---- the end of a mission
  const after=(app)=>{const P=app.play,M=app.M,c=$('card');if(!P||P.state!=='won'||P.peace)return;const L=CAMP.ids(),i=L.indexOf(M.id),id=CAMP.next(M.id);if(i<0||L.length<2)return;if(!id){if(GAMEONLY)LS.set('campAt',L[0]);c.append(el('p',{textContent:'That was the last of '+L.length+' missions.'}));return}if(GAMEONLY)LS.set('campAt',id);
    // nothing begins by itself: the results stay until you press a button
    c.querySelector('.hot')?.classList.remove('hot');const b=btn('Start next mission',()=>LOADER.next(app,id),{cls:'hot grow',id:'nextM'}),row=[...c.querySelectorAll(':scope>.row')].pop();c.insertBefore(el('p',{textContent:'Next mission: '+CAMP.name(id)}),row||null);if(row)row.prepend(b);else c.append(el('div',{cls:'row'},b))};
  A.finish=function(){const P=this.play,f=[this.M.films?.out,...(CAMP.last(this.M.id)?CAMP.list('outro'):[])].filter(Boolean),end=()=>{if(this.play!==P)return;finish.call(this);after(this)};if(P.state!=='won'||P.peace||!f.length||P.filmed||!GAMEONLY&&LS.get('ldtest')===0){end();return}P.filmed=1;this.paused=true;P.closeMap?.();this.sfx?.hush();LOADER.films(f).catch(e=>console.warn(e)).then(end)}}
// the menu of the game: interface/game-start.js
