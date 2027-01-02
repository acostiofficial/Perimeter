"use strict";
// SAVED GAMES of the finished game: Save game and Load game in the pause menu, Continue and Load game in the main menu, Quit with "Save and quit".
// A save is a list of everything that has changed since the mission began: you, soldiers, vehicles, tasks, what is destroyed, doors, C4, trains and weather. To go on, the mission is opened as always and the list is put back
// before the first picture. Nothing of it is ever part of the mission itself.
// Storage: saves [{id, mid mission, name, t date, s seconds played, d tasks done, n tasks, auto}] and save:ID, the list
const SAVEMAX=20;
const SAVES={next:null,left:0,
  list(){const L=LS.get('saves');return(Array.isArray(L)?L:[]).filter(q=>q&&typeof q.id==='string'&&typeof q.mid==='string').sort((a,b)=>b.t-a.t)},
  when(t){const d=new Date(t),n=new Date(),two=v=>String(v).padStart(2,'0'),h=two(d.getHours())+':'+two(d.getMinutes()),y=new Date(n);y.setDate(n.getDate()-1);return d.toDateString()===n.toDateString()?'Today '+h:d.toDateString()===y.toDateString()?'Yesterday '+h:two(d.getDate())+'.'+two(d.getMonth()+1)+'.'+d.getFullYear()+' '+h},
  say(q){return this.when(q.t)+', played '+gameTime(q.s)+(q.n?', '+q.d+' of '+q.n+' tasks done':'')+(q.auto?', saved when the game was closed':'')},
  del(id){LS.set('saves',this.list().filter(q=>q.id!==id));LS.del('save:'+id)},
  // ---- small and simple values only: numbers, words, lists of them. Everything else is built anew with the mission
  pk(v,d=0){if(typeof v==='number')return Number.isFinite(v)?Math.round(v*1e4)/1e4:undefined;if(v===null||typeof v==='boolean')return v;if(typeof v==='string')return v.length<200?v:undefined;if(typeof v!=='object'||d>3)return undefined;if(Array.isArray(v)){if(v.length>600)return undefined;const L=v.map(q=>this.pk(q,d+1));return L.includes(undefined)?undefined:L}
    const p=Object.getPrototypeOf(v);if(p!==Object.prototype&&p!==null)return undefined;const K=Object.keys(v),o={};if(K.length>60)return undefined;for(const k of K){const q=this.pk(v[k],d+1);if(q===undefined)return undefined;o[k]=q}return o},
  take(o,no){const q={};for(const k of Object.keys(o)){if(k[0]==='_'||no.has(k))continue;const v=this.pk(o[k]);if(v!==undefined)q[k]=v}return q},
  // is it still the same mission
  sig(M){let h=5381;const add=v=>{h=(h*33^v)>>>0};for(const o of M.obj){for(let i=0;i<o.t.length;i++)add(o.t.charCodeAt(i));add(Math.round(o.x*10)|0);add(Math.round(o.z*10)|0)}return M.obj.length+'.'+h},
  noG:new Set(['o','G','sk','gw','N','n','b','b0','src','task','grip','muz','off','name']),noV:new Set(['b','G','D','T','H','src','o0','sk','L','W','legs','name','fly','tow','pts2','parked_','muz','sg','under_','on','lift']),noP:new Set(['ride','tr','safe']),
  keysG:['steps','walked','shotsN','hitsN','headN','hurtN','time','kills','raised','wrecks','alarm','alarmed','quiet','sent','quietT','camOff','men','nanos','tkN','noLift','dayH','dayA','trC','plT','lw','lwN','lwO'],
  // why it cannot be saved just now, or nothing
  why(G){const p=G.p,w=G.w;if(G.state!=='run'||p.dead)return'The mission is over';if(G.peace)return'Nothing to save on a free walk';if(p.ride&&(p.ride.lift||p.ride===G.lift))return'You are already on the way out';if(p.ride&&!(p.ride instanceof Ride))return'Get off the train first';if(p.ride?.fall||G.chute)return'Come down first';if(G.uav)return'Leave the drone first';if(G.nest)return'Let go of the machine gun first';if(G.zip||G.climb)return'Get off the cable or the ladder first';
    if(!p.ride&&(p.vy<-3||p.y>w.floor(p.x,p.z,p.y+.55)+1.6))return'Stand on the ground first';if(G.icbm||G.salvo?.r?.length||G.rockets?.length||G.fuse?.length||(w.brF||[]).some(q=>q.t<q.T))return'Wait until the explosions are over';return''},
  // ---- the list
  make(G){const w=G.w,M=w.M,I=new Map(M.obj.map((o,i)=>[o,i])),of=r=>I.get(r.o0||r.src),live=[...G.rovers.filter(r=>!r.lift&&!r.fall),...G.rides.filter(r=>!r.fall)],S={v:1,mid:M.id,sig:this.sig(M),g:{},p:this.take(G.p,this.noP)};
    for(const k of this.keysG){const v=this.pk(G[k]);if(v!==undefined)S.g[k]=v}
    S.gone=M.obj.flatMap((o,i)=>o._gone&&!o._pho?[i]:[]);S.br=M.obj.flatMap((o,i)=>o._br?[[i,o._br]]:[]);
    S.objs=G.objs.map(j=>[j.o.label||'',j.done?1:0,j.armed?1:0]);S.cams=G.cams.map(c=>[c.on?1:0,this.pk(c.h)]);S.alarms=G.alarms.map(a=>a.on?1:0);
    S.men=G.guards.map(g=>{const rep=g.state==='report',f=g.N||g.src?{x:g.x,y:g.y,z:g.z,h:g.h,hp:g.hp,dead:g.dead,died:g.died,fall:g.fall,dt2:g.dt2,armed:g.armed,state:g.state,det:g.det,wary:g.wary,last:g.last,h0:g.h0}:this.take(g,this.noG),q=this.take(f,this.noG);if(rep)Object.assign(q,{state:'patrol',goal:null,path:null,need:false,wait:1});if(g.spotted&&G.guards.some(m=>m.task?.b===g))q.spotted=false;return[g._i,q]});
    S.cars=live.filter(r=>of(r)!==undefined).map(r=>[of(r),r instanceof Ride?1:0,this.take(r,this.noV),r.b._br||0,G.p.ride===r?1:0]);
    S.wr=w.ex.filter(e=>!e._gone&&!e._rv&&!e._tw&&(e._wk||String(e.t).startsWith('rest_'))).map(e=>[e.t,...['x','z','r','y','s','_y'].map(k=>this.pk(e[k]??0)),e._wk?1:0,e._m?this.pk([...e._m]):null]);
    S.tow=M.obj.flatMap((o,i)=>o._tw?._dead?[i]:[]);
    S.drops=G.drops.map(d=>this.take(d,new Set())).filter(d=>GUNS[d.gun]);
    S.bombs=G.bombs.filter(b=>!b.go).map(b=>{const r=b.o?._rv;return[this.pk(v3.sub(b.p,v3.mul(b.n,.03))),this.pk([...b.n]),b.rc?1:0,b.rc?0:this.pk(b.t),r&&of(r)!==undefined?['v',of(r)]:I.has(b.o)?['o',I.get(b.o)]:null]});
    S.gates=(w.gates||[]).map(g=>[g.lock?1:0,g.want?1:0,this.pk(g.open),g.hold||0,g.keep?1:0,g.rest?1:0,g.L.map(l=>l._gone?1:0).join('')]);S.lifts=(w.lifts||[]).map(L=>L.go??L.at);
    S.trains=(w.trains||[]).map(t=>[this.pk(t.s),t.dir,this.pk(t.v),this.pk(t.wait),t.hold?1:0,t.still?1:0,t.dead?1:0,t.cars.map(c=>c._gone?1:0).join('')]);
    S.brLog=G.brLog||[];S.brD=G.brD?[...G.brD].map(([u,q])=>[(M.ways||[]).findIndex(b=>b.u===u),q.n,[...q.P],q.at]):[];return S},
  // ---- a new line in the list of saves. Returns what to tell the player
  put(A,auto){const G=A.play,no=G?this.why(G):'Nothing to save';if(no)return no;let S;try{S=this.make(G)}catch(e){console.error(e);return'This moment could not be saved'}
    const M=A.M,id=auto?'auto':uid(),L=this.list().filter(q=>q.id!==id);if(!auto&&L.filter(q=>!q.auto).length>=SAVEMAX)return'There are '+SAVEMAX+' saves already. Delete an old one under Load game';
    if(!LS.set('save:'+id,S)){LS.del('save:'+id);return'There is no room for another save. Delete an old one under Load game'}
    if(!LS.set('saves',[{id,mid:M.id,name:M.name,t:Date.now(),s:Math.round(G.time),d:G.objs.filter(j=>j.done).length,n:G.objs.length,...(auto?{auto:1}:{})},...L])){LS.del('save:'+id);return'There is no room for another save. Delete an old one under Load game'}G.savedAt=G.time;return''},
  // ---- opens the mission of a save and goes on
  load(A,q){const S=LS.get('save:'+q.id);if(!S||S.v!==1){this.del(q.id);A.toast?.('This save cannot be read any more');return false}const L=CAMP.ids();if(S.mid!==A.M.id&&!L.includes(S.mid)){A.toast?.('The mission of this save is not in the game any more');return false}
    this.next=S;if(A.play)A.stopPlay();if(S.mid===A.M.id){$('wrap').hidden=true;A.startPlay(false);A.lock?.()}else LOADER.next(A,S.mid).finally(()=>{if(this.next===S&&!A.play)this.next=null});return true},
  // every mission that begins comes by here, before its first picture (interface/editor.js)
  begin(G){G.guards.forEach((g,i)=>g._i=i);const S=this.next;this.next=null;if(!S||G.peace||S.mid!==G.w.M.id)return;if(S.sig!==this.sig(G.w.M)){G.say('This mission was changed after you saved, so it begins from the start',6);return}this.back(G,S)},
  back(G,S){const w=G.w,M=w.M,p=G.p,O=M.obj,bad=[],part=(n,f)=>{try{f()}catch(e){console.error('Saved game, '+n+':',e);bad.push(n)}},own=['fx','say','explode','burn','blastFx','brDust','brRubble','chain'];
    // quiet: nothing of this is heard or seen
    const snd=G.snd,sx=G.sx;for(const k of own)G[k]=()=>{};G.snd={noise(){},tone(){},start(){}};
    try{
      // bridges that are down, first: everything else stands on the ground they leave
      part('bridges',()=>{const men=G.guards,rov=G.rovers,rid=G.rides;G.guards=[];G.rovers=[];G.rides=[];try{for(const[u,P,at]of S.brLog||[]){const b=M.ways?.[u];if(b)G.dropBridge(b,P,at)}for(const q of w.brF||[])q.t=Math.min(q.t,q.T-.001);if(w.brF?.length)G.stepBridges(9)}finally{G.guards=men;G.rovers=rov;G.rides=rid}G.fuse.length=0;if(S.brD?.length)G.brD=new Map(S.brD.filter(q=>M.ways?.[q[0]]).map(([u,n,P,at])=>[M.ways[u].u,{n,P:new Map(P),at,t:-9}]))});
      part('time',()=>{for(const k in S.g)G[k]=S.g[k]});
      part('things',()=>{for(const i of S.gone)if(O[i])O[i]._gone=true;for(const[i,v]of S.br)if(O[i])O[i]._br=v});
      part('wrecks',()=>{w.ex=w.ex.filter(e=>!e._wk&&!String(e.t).startsWith('rest_'));for(const i of S.tow||[]){const g=O[i]?._tw;if(g){g._gone=true;g._dead=1;w.ex=w.ex.filter(e=>e!==g)}}
        for(const[t,x,z,r,y,s,_y,wk,m]of S.wr){need(t);if(!TYPES[t])continue;const q={t,x,z,r,y,s,...(wk?{_wk:1}:{})};q._y=_y;q._c=Math.cos(r);q._s=Math.sin(r);if(m)w.leaned(q,Float32Array.from(m));w.ex.push(q);if(wk)w.stampWreck(q)}});
      part('vehicles',()=>{const at=new Map(S.cars.map(c=>[c[0],c])),of=r=>O.indexOf(r.o0||r.src);G.rovers=G.rovers.filter(r=>{const c=at.get(of(r));if(c&&!c[1]){Object.assign(r,c[2]);r.b._br=c[3];r.path=null;r.sync();return true}r.gone_=1;w.ex=w.ex.filter(e=>e!==r.b);return false});
        for(const[i,ride,f,br,me]of S.cars)if(ride&&O[i]){const o=O[i];O[i]._gone=true;const n=new Ride(o,G);Object.assign(n,f);n.b._br=br;n.on=false;n.sync();G.rides.push(n);w.ex.push(n.b);if(me)G.rideMe=n}});
      part('soldiers',()=>{const at=new Map(S.men);G.guards=G.guards.filter(g=>{const q=at.get(g._i);if(!q){if(g.N)g.drop_();return false}if(q.dead&&g.N)g.drop_();if(q.dead){g.grip=null;if(g.src)g.gun='ak'}Object.assign(g,q);g.px=g.x;g.pz=g.z;g.sees=false;return true})});
      part('tasks',()=>{G.objs.forEach((j,i)=>{const q=S.objs[i];if(q){j.done=!!q[1];j.armed=q[2]}});G.cams.forEach((c,i)=>{const q=S.cams[i];if(q){c.on=!!q[0];c.h=q[1]??c.h}});G.alarms.forEach((a,i)=>{a.on=S.alarms[i]!==0});G.drops=S.drops.map(d=>({...d}))});
      part('C4',()=>{G.bombs=[];for(const[k,n,rc,t,at]of S.bombs){let o=null;if(at?.[0]==='o')o=O[at[1]];else if(at)o=[...G.rides,...G.rovers].find(r=>O.indexOf(r.o0||r.src)===at[1])?.b||null;G.rcNext=rc;try{G.arm(k,n,o&&!o._gone?o:null)}finally{G.rcNext=0}if(!rc)G.bombs[G.bombs.length-1].t=Math.max(3,t)}});
      part('doors',()=>{if((w.gates||[]).length===S.gates.length)w.gates.forEach((g,i)=>{const q=S.gates[i];g.lock=q[0];g.want=q[1];g.open=q[2];g.hold=q[3];g.keep=q[4];if(q[5])g.rest=1;g.L.forEach((l,k)=>{if(q[6][k]==='1')l._gone=true;else{l.open=g.open;w.swing(l)}})});(w.lifts||[]).forEach((L,i)=>{const a=S.lifts[i];if(a===undefined)return;L.at=a;L.go=null;L.v=0;L.y=a?L.A.y1:L.A.y0;w.setLift(L,1)})});
      part('trains',()=>{if((w.trains||[]).length!==S.trains.length)return;w.trains.forEach((t,i)=>{const[s,dir,v,wait,hold,still,dead,cars]=S.trains[i];if(dead){t.dead=true;t.v=0;for(const c of t.cars)c._gone=true;return}t.s=s;t.dir=dir;t.v=v;t.wait=wait??0;t.hold=!!hold;t.still=!!still;t.cars.forEach((c,k)=>{if(cars[k]==='1')c._gone=true});t.put()})});
      part('you',()=>{Object.assign(p,S.p);p.tr=null;p.job=null;p.zoom=0;p.z01=0;p.spd=0;p.wx=p.wz=p.vy=0;p.rel=0;p.draw=0;p.cd=0;if(!p.has[p.gun])p.gun=held(p)[0];G.kick0=0;const n=G.rideMe;delete G.rideMe;if(n){const{h,pitch}=p;G.getIn({o:n.b,r:n});if(p.ride===n){p.h=h;p.pitch=pitch}}p.safe=G.time+3});
      part('weather',()=>{G.trK=undefined;G.trT=1;G.trn=null;G.dayK=null;G.dayT=1e3;if(G.dayH!==undefined||G.lw||G.trC>0)G.passTime(1/60)});
      G.devs=G.devices();w.ver++;G.hk='';G.alD=G.alarm>0;const men=S.g.men;setTimeout(()=>{if(men!==undefined)G.men=men},0);
    }finally{for(const k of own)delete G[k];G.snd=snd;G.sx=sx;G.fuse.length=0;G.boom=[0,0,0,0];G.msgT=0}
    G.say(bad.length?'Saved game loaded, but not everything could be put back: '+bad.join(', '):'Saved game loaded',4)},
  // ---- away from a running mission, to the main menu or out of the game
  leave(A,quit){const G=A.play,go=()=>{this.left=1;if(quit)this.quit(A);else{this.left=0;A.stopPlay()}};if(!G||G.state!=='run'||G.peace||G.savedAt===G.time){go();return}
    const no=this.why(G),msg=el('p',{role:'status',cls:no?'warn':'',textContent:no?'It cannot be saved at this moment. '+no+'.':'Do you want to save where you are?'});
    A.show(false,el('h2',{textContent:quit?'Quit the game':'Main menu'}),msg,el('div',{cls:'row'},no?null:btn(quit?'Save and quit':'Save and leave',()=>{const e=this.put(A);if(e){msg.className='warn';msg.textContent=e;return}go()},{cls:'hot grow'}),btn(quit?'Quit without saving':'Leave without saving',go,{cls:'grow'}),btn('Back',()=>A.pauseMenu(),{cls:'grow'})))},
  // the program closes. A page can only close itself in some browsers: in the others it says that you may close it
  quit(A){this.left=1;if(PROGRAM){quitGame();return}try{if(document.fullscreenElement)document.exitFullscreen()?.catch?.(()=>{})}catch(e){}if(A.play)A.stopPlay();try{window.close()}catch(e){}setTimeout(()=>GAME.open('bye'),120)}
};
if(GAMEONLY){
  GAME.screens.bye=function(A){gameMenu(A,'See you soon','Your saved games stay in this browser. You can close this page now.',[['Main menu',()=>{SAVES.left=0;GAME.open('title')}]])};
  // the list: go on, or delete
  GAME.screens.load=function(A,sure){const L=SAVES.list(),back=()=>A.play?A.pauseMenu():GAME.open('title'),names=CAMP.ids(),row=q=>{const gone=q.mid!==A.M.id&&!names.includes(q.mid),n=(names.length>1&&names.includes(q.mid)?(names.indexOf(q.mid)+1)+'. ':'')+q.name;return el('div',{cls:'kitr svr'},el('span',{cls:'grow'},el('b',{textContent:n}),el('small',{textContent:gone?'This mission is not in the game any more':SAVES.say(q)})),...(sure===q.id?[btn('Delete it',()=>{SAVES.del(q.id);GAME.screens.load(A)},{cls:'hot',id:'svSure'}),btn('Keep',()=>GAME.screens.load(A))]:[gone?null:btn('Load',()=>SAVES.load(A,q),{cls:'hot','aria-label':'Load '+n+', '+SAVES.when(q.t)}),btn('Delete',()=>GAME.screens.load(A,q.id),{'aria-label':'Delete '+n+', '+SAVES.when(q.t)})].filter(Boolean)))};
    A.show(false,el('h2',{textContent:'Load game'}),L.length?el('div',{cls:'kit svl'},...L.map(row)):el('p',{textContent:'There are no saved games yet. During a mission press Escape, then Save game.'}),el('div',{cls:'row'},btn('Back',back,{cls:'grow'+(L.length?'':' hot'),id:'svBack'})));if(sure)$('svSure')?.focus({preventScroll:true})};
  const A=App.prototype,{pauseMenu,finish}=A,title=GAME.screens.title;
  A.pauseMenu=function(...a){const r=pauseMenu.apply(this,a),c=$('card'),R=c.querySelector('.row:last-of-type'),msg=el('p',{role:'status',cls:'svm'}),b=btn('Save game',()=>{const e=SAVES.put(this);msg.className='svm'+(e?' warn':'');msg.textContent=e?e+'.':'Saved. You find it under Load game';if(!e){b.textContent='Saved';b.disabled=true}},{cls:'grow',id:'svSave'});
    const l=SAVES.list().length?btn('Load game',()=>{GAME.at='load';GAME.screens.load(this)},{cls:'grow',id:'svLoad'}):null,go=R?.querySelector('.hot'),L=[b,msg,l].filter(Boolean);/* Continue stands first, then Save and Load, in the same list as the rest. The line that says it is saved takes no room before */if(go)go.after(...L);else c.append(el('div',{cls:'row'},...L));return r};
  // lost: back to the last save of this mission
  A.finish=function(...a){const r=finish.apply(this,a),P=this.play,q=P?.state==='lost'&&!P.peace&&SAVES.list().find(s=>s.mid===this.M.id);if(q)$('card').append(el('div',{cls:'row'},btn('Load the last save, '+SAVES.when(q.t),()=>SAVES.load(this,q),{cls:'grow',id:'svLast'})));return r};
  // the main menu begins with Continue when there is a save
  GAME.screens.title=function(A){title.call(this,A);const m=document.querySelector('#card .gml'),q=SAVES.list().find(s=>s.mid===A.M.id||CAMP.ids().includes(s.mid));if(!m)return;const add=(t,f,s)=>{const x=btn('',f,{cls:'gmb'});x.append(t);if(s)x.append(el('small',{textContent:s}));return x};if(!SAVES.list().length)return;const L=[...m.children],at=L.findIndex(b=>b.firstChild?.textContent==='Configuration'),l=add('Load game',()=>GAME.open('load'));if(at>=0)L[at].before(l);else m.append(l);if(q){const c=add('Continue',()=>SAVES.load(A,q),q.name+', '+SAVES.when(q.t));m.prepend(c);c.focus({preventScroll:true})}};
  // the window or the page is closed in the middle of a mission: the place is kept as well
  addEventListener('pagehide',()=>{const A=window.perimeter;if(SAVES.left||!A?.play||LOADER.on||A.play.time<20||A.play.savedAt===A.play.time)return;try{SAVES.put(A,1)}catch(e){}});
  document.head.append(el('style',{textContent:'.svl{max-height:min(56vh,520px);overflow:auto;gap:5px}.svr{padding:8px 8px 8px 12px;gap:8px}.svr b{display:block;opacity:1}.svr small{display:block}.svr button{min-height:38px;padding:4px 14px}.svm{margin:0}.svm:empty{display:none}.mz .mzpause .svm{padding:0 16px 6px;font-size:15px}.row>.svm{flex-basis:100%}'}));
}
// which columns a bridge lost, so that a save can take it down the same way
{const P=Play.prototype,{dropBridge}=P;P.dropBridge=function(b,q,at=[]){(this.brLog||(this.brLog=[])).push([(this.w.M.ways||[]).indexOf(b),[...q],[...at]]);return dropBridge.call(this,b,q,at)}}
