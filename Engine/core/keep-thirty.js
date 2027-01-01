"use strict";
// AT LEAST 30 PICTURES A SECOND, whatever quality, resolution or graphics way is chosen. In a mission the real time of a picture is watched. When it stays above a thirtieth of a second,
// the most expensive things you see least are made cheaper, one step at a time; when there is time to spare for a while, they come back. The step is remembered for the next start
//        step:        0   1    2    3    4    5
const KEEP={k:0,key:'keep30e',bad:0,okT:0,at:0,upAt:0,w:12,px:1,
  B:[1,.93,.86,.80,.74,.68],/* blades of grass in a tuft */W:[1,1.01,1.02,1.03,1.04,1.05],/* and how broad their clumps are */T:[1,1,1,.95,.91,.87],/* tufts */
  PF:[1,1,1,.95,.90,.85],/* points that are drawn, with Film */PX:[1,.90,.78,.66,.55,.46],/* and without it */F:[1,1,1,.92,.84,.76],/* how far one sees things */
  get on(){return this.o??(this.o=LS.get('keep30on')!==0)},set on(v){this.o=!!v;LS.set('keep30on',v?1:0);if(!v)this.k=0;this.px=1},
  who(){return(GCARD.backend||'')+'/'+(typeof A!=='undefined'&&A?A.gq:0)},
  live(){return this.on&&!!window.perimeter?.play},
  begin(){const q=LS.get(this.key);this.k=q&&q.who===this.who()?clamp(q.k|0,0,5):0;this.px=this.k?1:0;this.bad=this.okT=0;this.w=12},
  // samples for smooth edges: four, then two, none only at the very end
  ms(R,n){return!this.live()||this.k<2?n:this.k<5?Math.min(n,2):0},
  points(film){return this.live()&&this.px?(film?this.PF:this.PX)[this.k]:1}};
{const P=App.prototype,R_=Renderer.prototype,W=World.prototype,{adapt,gfxRows,startPlay,perfTick}=P,{drawOf}=R_,{grass}=W,far=GFX.far;
  P.startPlay=function(...a){KEEP.begin();return startPlay.apply(this,a)};
  P.adapt=function(dt){adapt.call(this,dt);const R=this.R,G=this.play,K=KEEP;if(!K.on||!G||this.paused||R.still||this.tr_||R.wait||this.lv||G.map||!((G.time||0)>4)){K.bad=0;return}
    const f=(this.ema||.016)*1000,t=performance.now(),T3=this.fpsTarget===30,gpu=R.gpu||0,go=(v,up)=>{K.k=v;K.px=up||gpu>f*.42?1:K.px;K.at=t;K.bad=K.okT=0;if(up)K.upAt=t;LS.set(K.key,{who:K.who(),k:v});R.gs=0;R.resize();this.pf=null};
    if(f>(T3?36:25.6)){K.okT=0;K.bad+=dt;if(K.bad>1.4&&K.k<5&&t-K.at>1700){/* it did not last: the next attempt comes much later */if(K.upAt&&t-K.upAt<12000){K.upAt=0;K.w=Math.min(400,K.w*3)}go(K.k+1)}}
    else{K.bad=Math.max(0,K.bad-dt);/* faster than 34 pictures a second for a while: one step back, and it is seen whether that lasts */if(K.k&&f<(T3?35:23)){if((K.okT+=dt)>K.w)go(K.k-1,1)}else K.okT=0}};
  P.perfTick=function(ms){const o=$('perfMonitor'),b=this.perf?.at;perfTick.call(this,ms);if(!o.hidden&&this.perf?.at!==b&&o.textContent&&this.play&&KEEP.on&&KEEP.k)o.textContent+=' \u00B7 keep '+(this.fpsTarget===30?30:40)+': step '+KEEP.k};
  R_.drawOf=function(...a){const s=drawOf.apply(this,a),k=this.compat||this.res/* a size you chose is never touched */?1:KEEP.points(!!this.filmWant?.());if(k>=1)return s;const q=Math.sqrt(k);return s.map(v=>Math.max(16,Math.round(v*q/2)*2))};
  GFX.far=function(){return far.call(this)*(KEEP.live()?KEEP.F[KEEP.k]:1)};
  W.grass=function(o){grass.call(this,o);const q=this.R.tf_;if(!q||o.lo)return;/* Vulkan is given a thicker meadow than DirectX and OpenGL */if(!otherWay()&&!LITE.on)q.blades=(q.blades||1)*1.12;
    if(o.play){const k=KEEP.on?KEEP.k:0;if(k){q.blades=(q.blades||1)*KEEP.B[k];q.wide=(q.wide||1)*KEEP.W[k];q.dens*=KEEP.T[k]}}
    // the Builder: fewer blades while the view moves, all of them as soon as it stands still
    else if(!this.R.still){q.blades=(q.blades||1)*.8;q.wide=(q.wide||1)*1.05}};
  P.gfxRows=function(d){const o=gfxRows.call(this,d),n='Keep '+(this.fpsTarget===30?30:40)+' FPS',s=segs(['On','Off'],KEEP.on?0:1,i=>{KEEP.on=!i;this.R.resize();this.busy=2;this.pf=null;d()});s.setAttribute('aria-label',n);s.classList.add('gcy');const at=o.findIndex(e=>e.textContent?.startsWith('MSAA'));
    o.splice(at<0?3:at,0,el('div',{cls:'gcr'},el('span',{textContent:n}),el('div',{cls:'gcc'},s)),el('p',{textContent:KEEP.on?'Below '+(this.fpsTarget===30?30:40)+' pictures a second the game takes away a little grass and extra samples until it is fast enough, and gives them back later. Only with resolution on Auto it also draws fewer points.'+(this.play&&KEEP.k?' Now: step '+KEEP.k+' of 5.':''):'The picture stays exactly as chosen, however slow it becomes.'}));return o}}
