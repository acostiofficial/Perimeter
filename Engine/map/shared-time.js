"use strict";
// ONE SHARE OF TIME FOR EVERYTHING THAT GROWS: near trees, far forest, woods, grass and mountains are made while you move. Each of them used to have its own time in every
// picture, together up to 14 thousandths of a second on a fast train. Now they share one small piece, and when the pictures come too slowly it becomes smaller still
const SHARE=[5,2.2];// thousandths of a second for one picture: when all is well, when it is slow
{const W=World.prototype,now=()=>performance.now();
  const S={frame:-1,left:9,turn:0};World.share=S;
  // play only: the builder and the photo camera take the time they need
  S.live=()=>typeof A!=='undefined'&&!!A&&!!A.play&&!A.paused&&!A.manual&&!A.R.still;
  S.open=R=>{const f=R.submitted||0;if(S.frame!==f){S.frame=f;S.left=lerp(SHARE[0],SHARE[1],R.slow_||0);S.turn++}};
  S.use=(R,ms,k,f,slot=-1)=>{if(!S.live())return f(ms);S.open(R);/* nothing left in a slow picture: it is this one's turn again in one of the next three */if(slot>=0&&S.skip(R,slot))return true;const t=now(),r=f(Math.min(ms,Math.max(.25,S.left*k)));S.left-=now()-t;return r};
  S.skip=(R,slot)=>(R.slow_||0)>.3&&S.left<.5&&S.turn%3!==slot;
  const{farGrow,ftGrow,woodStep}=W,tick=Horizon.prototype.tick;
  W.farGrow=function(x,z,R,ms){return S.use(this.R,ms,.6,m=>farGrow.call(this,x,z,R,m))};
  // the far forest: when nothing was missing it is looked through again a little later. While it is slow it works in every second picture
  W.ftGrow=function(x,z,R,ms){const L=S.live(),q=this.ftQ_;if(L&&q){S.open(this.R);const t=now();if(q.done&&t-q.t<130&&Math.hypot(x-q.x,z-q.z)<24&&Math.abs(R-q.R)<R*.1&&q.k===this.farKey()){this.ftD=1e9;return false}if(!q.done&&(S.left<.4||(this.R.slow_||0)>.5&&S.turn&1)){return true}}
    const r=S.use(this.R,ms,1,m=>ftGrow.call(this,x,z,R,m));this.ftQ_=L?{done:!r,t:now(),x,z,R,k:this.farKey()}:null;return r};
  W.woodStep=function(ms){return S.use(this.R,ms,.7,m=>woodStep.call(this,m),1)};
  /* never nothing: a meadow that is not there yet is seen at once */W.grassMs=function(){if(!S.live())return 1.6;S.open(this.R);return clamp(S.left,.9,1.8)};
  Horizon.prototype.tick=function(q){const L=q.env.land;if(q.bg||!L)return;if(!S.live())return tick.call(this,q);if(this.cur?.k===L.key+this.res(L.T,L))return;S.use(this.R,this.cur?2.5:4,1,m=>this.work(L,this.cur?Math.max(1,m):4))}}
