"use strict";
// WEATHER THAT CHANGES: in Mission, under Weather, you choose what the weather turns into while you play, when that begins and how long it
// takes. Rain thins out before the clouds open and the sun comes through; the other way round the sky closes first, and then it begins to
// rain or snow. M.turn: {to: number of the weather, at: minutes, over: minutes, back: 1 when it goes on turning back and forth}

const TURNAT=[0,30],TURNOVER=[.5,15];
const turnOf=M=>{const T=M.turn;return T&&T.to!==M.weather&&WEATHERS[M.theme][T.to]?T:null};
// the same for every kind of value: numbers, lists of numbers, and things made of them. What cannot be mixed changes half way
function mixAny(u,v,k){if(typeof u==='number'&&typeof v==='number')return u===v?u:u+(v-u)*k;if(u&&v&&typeof u==='object'&&typeof v==='object'){if(ArrayBuffer.isView(u)&&ArrayBuffer.isView(v)&&u.length===v.length){const o=new u.constructor(u.length);for(let i=0;i<o.length;i++)o[i]=u[i]+(v[i]-u[i])*k;return o}if(Array.isArray(u)&&Array.isArray(v)&&u.length===v.length)return u.map((a,i)=>mixAny(a,v[i],k));if(!Array.isArray(u)&&!Array.isArray(v)&&Object.getPrototypeOf(u)===Object.prototype){const o={...(k<.5?u:v)};for(const q in u)if(q in v)o[q]=mixAny(u[q],v[q],k);return o}}return k<.5?u:v}
const TURNKEEP=new Set(['cl','over','land','mix_','cam','snowy','snD','snA','sunD','skyD','night','tk','elv','wnd','thm','grass','g3']);
// k: 0 the first weather, 1 the other one. Falling water, light and wind do not change at the same moment
function weatherMix(M,A,B,k){const wa=wxOf(M),wb=wxOf({...M,weather:M.turn.to}),pa=Math.max(wa.rain||0,wa.snow||0,wa.dust||0),pb=Math.max(wb.rain||0,wb.snow||0,wb.dust||0),worse=pb>=pa,sky=worse?sstep(0,.62,k):sstep(.30,1,k),fall=worse?sstep(.45,1,k):sstep(0,.58,k),wx=mixAny(wa,wb,sky);
  for(const q of['rain','snow','dust'])wx[q]=lerp(wa[q]||0,wb[q]||0,fall);for(const q of['rain','snow'])if(wx[q]<.03)wx[q]=0;wx.wind=lerp(wa.wind,wb.wind,fall);wx.sight=lerp(wa.sight??1,wb.sight??1,sky);
  // thunder only while it really rains hard, and never one in the middle of nothing
  wx.thunder=fall<.35?wa.thunder||0:fall>.65?wb.thunder||0:Math.min(wa.thunder||0,wb.thunder||0);wx.name=(k<.5?wa:wb).name;
  const E={};for(const q in B.E)E[q]=TURNKEEP.has(q)?A.E[q]:mixAny(A.E[q],B.E[q],sky);E.wnd=[A.E.wnd[0],A.E.wnd[1],wx.wind];E.cl=mixAny(A.cl,B.cl,sky);E.over=(sky<.5?A.E.over:B.E.over)||null;
  // the ground is wet at once when it rains, and dries slowly
  E.wet=Math.max(lerp(A.E.wet||0,B.E.wet||0,worse?fall:k*k),wx.rain>0?Math.min(1,.3+.7*wx.rain):0);E.fair=k>=1?B.E.fair:k<=0?A.E.fair:false;return{wx,E}}
// everything a mission would look like in the other weather, at this hour
const turnEnds=(M,h)=>{const q=h==null?{}:{hr:h,time:kindAt(M.theme,h)},w0=WEAR,a=makeEnv({...M,...q}),b=makeEnv({...M,...q,weather:M.turn.to});WEAR=w0;return{A:{E:a,cl:{...a.cl}},B:{E:b,cl:{...b.cl}},h}};
World.prototype.turnTo=function(T,k){const{wx,E}=weatherMix(this.M,T.A,T.B,k),e=this.env,c=e.cl;this.wx=wx;/* the same things are changed, not new ones made: shadows and clouds go on */Object.assign(c,E.cl,{soft:1});delete E.cl;Object.assign(e,E);e.cl=c;delete e.mix_;this.R.sky.airE=null;const M=this.M;if(this.wearK!==(k>=.5)){this.wearK=k>=.5;WEAR=wearOf(M,wxOf(k>=.5?{...M,weather:M.turn.to}:M))}};
{const pass=Play.prototype.passTime;
  Play.prototype.passTime=function(dt){const w=this.w,M=w.M,T=turnOf(M);if(!T)return pass.call(this,dt);
    this.dayT=(this.dayT||0)+dt;const flow=M.flow&&this.dayT>=PASSEVERY;if(M.flow&&flow){this.dayH=((this.dayH??hourOf(M))+this.dayT/60*PASS)%24;this.dayT=0}
    if(!this.trn||flow){const old=w.env.cl,h=M.flow?this.dayH??hourOf(M):null;this.trn=turnEnds(M,h);if(!this.trnE){this.trnE=1;w.env={...w.env,cl:{...old}}}if(flow){const E=this.trn.A.E,c=w.env.cl;w.env={...E,cl:c}}this.trT=1}
    this.trC=(this.trC||0)+dt;if((this.trT=(this.trT||0)+dt)<.2)return;this.trT=0;const t=this.trC/60-T.at,n=T.over;let k=clamp(t/n,0,1);if(T.back&&t>0){/* it stays as long as it stayed before, at least three minutes, and turns back */const hold=Math.max(3,T.at),P=(n+hold)*2,u=t%P;k=u<n?u/n:u<n+hold?1:u<n*2+hold?1-(u-n-hold)/n:0}
    if(k===this.trK&&!flow)return;this.trK=k;w.turnTo(this.trn,k);this.gloom=w.env.dark;const s=this.sx,W=w.wx;
    // what you hear follows what falls
    if(s?.ac){const at=s.ac.currentTime,A=s.amb||(s.amb=[]);for(const[q,v]of[['wind',s.noWnd?((kindOf(M)===2?.1:.055)+.2*Math.min(2,W.wind))*.3:0],['rain',s.noRain&&W.rain?.12+.09*W.rain:0]]){let l=A.find(l=>l.name===q);if(!l&&v>0){l=s.loop(q,.001,.3);if(l){l.name=q;A.push(l)}}if(l){l.g.gain.cancelScheduledValues(at);l.g.gain.setTargetAtTime(Math.max(.0001,v*(q==='rain'?Math.min(1,W.rain*2.2):1)),at,.6);if(q==='wind')l.s.playbackRate.setTargetAtTime(.92+.16*W.wind,at,1)}}}};
  const stop=App.prototype.stopPlay;App.prototype.stopPlay=function(...a){const t=this.play?.trn,r=stop.apply(this,a);if(t&&!this.play){this.w.wearK=undefined;this.w.setEnv();this.busy=2}return r}}
// ---- the rows in the Mission panel
App.prototype.turnRows=function(){const M=this.M,w=this.w,L=WEATHERS[M.theme],T=turnOf(M),done=()=>{w.wearK=undefined;w.setEnv();this.save();this.sheet();this.busy=2},names=['It stays'].concat(L.map(q=>q.name).filter((_,i)=>i!==M.weather)),ids=L.map((_,i)=>i).filter(i=>i!==M.weather),wa=wxOf(M);
  const o=[el('h3',{textContent:'The weather changes while you play'}),segs(names,T?ids.indexOf(T.to)+1:0,i=>{if(!i)delete M.turn;else M.turn={at:3,over:2,...M.turn,to:ids[i-1]};done()})];if(!T){o.push(el('p',{textContent:'Choose what '+wa.name.toLowerCase()+' turns into during the mission.'}));return o}
  const row=(id,label,min,max,step,k,say)=>{const p=el('span',{cls:'lv',textContent:say(T[k])});return el('label',{cls:'rg'},label,el('input',{type:'range',id,min,max,step,value:T[k],'aria-label':label,on:{input:e=>{M.turn={...M.turn,[k]:+e.target.value};p.textContent=say(+e.target.value)},change:()=>{this.save()}}}),p)};
  o.push(row('turnAt','Begins after',...TURNAT,.5,'at',v=>v?v+' min':'at once'),row('turnOver','Takes',...TURNOVER,.5,'over',v=>v+' min'),segs(['Changes once','Back and forth'],T.back?1:0,i=>{const q={...M.turn};if(i)q.back=1;else delete q.back;M.turn=q;done()}));
  let ends=null;const p=el('p',{role:'status',textContent:'Drag to see the change here. When you let go, the mission shows the weather it begins with.'});o.push(el('label',{cls:'rg'},'See it',el('input',{type:'range',id:'turnSee',min:0,max:100,step:1,value:0,'aria-label':'Look at the change of the weather',on:{input:e=>{ends=ends||turnEnds(M,M.hr??null);if(!this.turnSeen){this.turnSeen=1;w.env={...w.env,cl:{...w.env.cl}}}w.turnTo(ends,e.target.value/100);p.textContent=e.target.value+'% of the way from '+wa.name.toLowerCase()+' to '+L[T.to].name.toLowerCase()+'.';this.busy=2},change:()=>{this.turnSeen=0;done()}}})),p);return o};
// ---- in the mission file
const turnOut=M=>{const T=turnOf(M),L=planOf(M);if(L)return{weatherDay:L.map(q=>({from:hourText(q.h),weather:WEATHERS[M.theme][q.w].name,takes:q.o}))};return T?{weatherChange:{to:WEATHERS[M.theme][T.to].name,after:T.at,takes:T.over,...(T.back?{backAndForth:true}:{})}}:{}};
const turnIn=(d,theme)=>{if(Array.isArray(d?.weatherDay)){const L=planClean(d.weatherDay.map(q=>{const t=/^(\d{1,2}):(\d\d)$/.exec(q?.from||'');return{h:t?+t[1]+t[2]/60:NaN,w:WEATHERS[theme].findIndex(w=>w.name===q?.weather),o:q?.takes}}),theme);if(L.length)return{plan:L}}const c=d&&d.weatherChange;if(!c||typeof c!=='object')return{};const to=WEATHERS[theme].findIndex(q=>q.name===c.to),n=(v,[a,b],e)=>typeof v==='number'&&isFinite(v)?clamp(v,a,b):e;return to<0?{}:{turn:{to,at:n(c.after,TURNAT,3),over:n(c.takes,TURNOVER,2),...(c.backAndForth===true?{back:1}:{})}}};
