"use strict";
// CLOUDS NEVER JUMP. A change of the weather, or the evening coming, gives the clouds a new goal (how much of the sky they fill, how thick, how high, which kinds). They used to have it at once: at nightfall a sky
// full of clouds was empty from one picture to the next, and in the morning they were all back. Now they grow and dissolve towards it, as fast as real ones can. Only while you play; the Builder shows what you choose at once
// the most each number may change in one second
const CLPACE={cov:.022,den:1,base:.02,top:.05,puff:.025,ci:.02,mac:.02,dark:.022,air:.08};
{const W=World.prototype,P=Play.prototype,{turnTo}=W,{passTime}=P;
  W.turnTo=function(T,k){const c=this.env.cl,G=typeof window!=='undefined'&&window.perimeter?.play;if(!G||!c||G.w!==this)return turnTo.call(this,T,k);const was={};for(const q in CLPACE)was[q]=c[q];turnTo.call(this,T,k);const goal={};for(const q in CLPACE){goal[q]=c[q];if(typeof was[q]==='number')c[q]=was[q]}this.clGoal={G,goal}};
  P.passTime=function(dt){const r=passTime.call(this,dt),w=this.w,q=w.clGoal,c=w.env?.cl;if(!q||!c)return r;if(q.G!==this){w.clGoal=null;return r}const f=1-Math.exp(-dt/5);let left=0;
    for(const k in CLPACE){const a=c[k],b=q.goal[k];if(typeof a!=='number'||typeof b!=='number'||a===b)continue;const d=b-a,m=CLPACE[k]*dt,s=clamp(d*f,-m,m);if(Math.abs(d)<CLPACE[k]*.02)c[k]=b;else{c[k]=a+s;left=1}}
    c.soft=1;if(!left)w.clGoal=null;return r}}
