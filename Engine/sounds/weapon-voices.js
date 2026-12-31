"use strict";
// EVERY WEAPON WITH ITS OWN VOICE. The recordings are put together by Data/tools/make-weapon-sounds.py. Here: how loud the new ones are, pistols and heavy weapons that reload with other parts, and automatic fire:
// each shot softly ends the echo of the one before it, so a burst stays clear and only its last shot rolls away over the land; and the shots follow each other evenly, even when the pictures do not
Object.assign(SFX,{shot_hmg:[1.2,20,.5],shot_svd:[1.08,19,.5],shot_salvo:[1.15,26,.4],shot_tank:[1.45,34,.5],shot_howitzer:[1.6,42,.5],far_rifle:[.95,15,.4],far_dmr:[1.05,17,.4],far_svd:[1.1,19,.45],far_hmg:[1.2,20,.45],far_magnum:[1,14,.4],magout_p:[.28,2,.12],magin_p:[.34,2,.12],bolt_p:[.34,2,.14],magout_h:[.4,2,.14],magin_h:[.46,2,.14],bolt_h:[.42,2,.16]});
for(const[g,s]of[['pistol','_p'],['magnum','_p'],['lmg','_h'],['hmg','_h']])if(GUNS[g]&&!GUNS[g].snd)GUNS[g].snd=s;
{const S=Sfx.prototype,{play}=S,LAST=new Map();
S.play=function(n,o={}){if(typeof n!=='string'||!this.ac||!/^(shot|sil|far)_/.test(n))return play.call(this,n,o);
  // who shoots: you, or somebody at that place
  const t=this.ac.currentTime,k=o.at?n.slice(n.indexOf('_'))+Math.round(o.at[0]/3)+','+Math.round(o.at[2]/3):'me',q=LAST.get(k),g=GUNS[n.slice(n.indexOf('_')+1)];let dl=o.delay||0,iv=0;
  if(!o.at&&g?.auto&&q&&t-q.c<g.gap*2.2){iv=lerp(q.iv||g.gap,t-q.c,.3);dl+=clamp(q.c+q.dl+iv-t,0,.035)}
  this.lg=null;play.call(this,n,dl?{...o,delay:dl}:o);const G=this.lg;if(!G)return;const at=this.lt;
  if(q&&at-q.at<.27&&at>=q.at)try{q.g.setValueAtTime(q.v,at+.015);q.g.setTargetAtTime(0,at+.02,.055);q.s.stop(at+.34)}catch(e){}
  LAST.set(k,{g:G,s:this.ls,v:this.lv,at,c:t,dl,iv});if(LAST.size>80)LAST.delete(LAST.keys().next().value)}}
