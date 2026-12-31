"use strict";
// WHAT A BULLET SOUNDS LIKE WHERE IT STRIKES: 22 surfaces, each with five sounds, a deeper blow for heavy calibres, ricochets, bullets that fly past you, and pieces that fall down after a hit or an
// explosion. The files im_*.mp3 are calculated by Data/tools/make-impact-sounds.py. When one of them is missing, the older sounds are played
{const K={concrete:[.62,6,.25],brick:[.60,6,.22],plaster:[.55,5,.2],tile:[.55,6,.28],rock:[.62,7,.25],gravel:[.55,5,.1],sand:[.50,4.5,.08],dirt:[.56,5,.1],snow:[.48,4.5,.05],leaves:[.42,4.5,.06],ice:[.58,7,.25],wood:[.60,6,.2],tree:[.58,6,.12],steel:[.50,9,.35],sheet:[.55,8,.32],car:[.60,7.5,.25],
  armor:[.62,10,.35],barrel:[.58,9,.32],glass:[.58,7,.25],plastic:[.52,5,.15],water:[.52,6,.08],body:[.55,4.5,.05],heavy:[.62,10,.3],rico:[.34,10,.4],crack:[.80,9,.3],pass:[.55,4,.12],fstones:[.42,7,.22],fglass:[.40,7,.25],fmetal:[.42,8,.3],fwood:[.42,7,.2],frubble:[.48,9,.25],fearth:[.42,7,.1]};
for(const n in K)SFX['im_'+n]=K[n];
// things that are of one stuff all over; otherwise the material of the very spot that was hit counts
const THING={barrels:'barrel',fuel:'barrel',tank:'barrel',watertower:'barrel',cans:'plastic',tyres:'plastic',toilet:'plastic',drone:'plastic',cone:'plastic',sandbags:'sand',net:'leaves',flag:'leaves',plants:'leaves',tent:'leaves',rock:'rock',boulder:'rock',wire:'sheet',sign:'sheet',ammocrates:'wood',crate:'wood',crates:'wood',pallet:'wood',log:'tree',stump:'tree',deadtree:'tree',helipad:'concrete',runway:'concrete',taxiway:'concrete',bunker:'concrete',radome:'plastic'},
  STUFF={1:'plaster',2:'concrete',3:'wood',4:'steel',5:'sheet',6:'tile',7:'rock',8:'tree',9:'sheet',10:'leaves',12:'plastic',13:'steel',20:'leaves',21:'leaves',22:'leaves',23:'sand',31:'wood',32:'steel',34:'leaves',35:'leaves',36:'glass'},BRICK=new Set(['guardhouse','longbarracks','st_civil','st_town','washroom','messhall']),
  // how often it is thrown on, and what falls down afterwards
  BOUNCE={armor:.42,steel:.32,rock:.30,concrete:.17,ice:.17,barrel:.12,car:.10,gravel:.08,tile:.06,brick:.06,sheet:.05,water:.05,dirt:.03},DROPS={concrete:'fstones',rock:'fstones',brick:'frubble',plaster:'frubble',tile:'fglass',wood:'fwood',gravel:'fearth',dirt:'fearth'},P=Play.prototype,D=Play2.prototype;
// r: what the look along the bullet's way met, k: where, e, d, t: from where, which way, how far
P.stuffAt=function(r,k,e,d,t){const w=this.w,o=r&&!r.ground?r.obj:null;
  if(!o){if(w.M.W?.size){const l=w.water(k[0],k[2]);if(l>k[1]+.02)return kindOf(w.M)===2?'ice':'water'}const u=this.soil(k[0],k[2]).u;return u==='hard'?'concrete':u==='grass'?'dirt':K[u]?u:'dirt'}
  const T=TYPES[o.t],m0=this.hitAt?.mt,raw=m0>127,m=raw?m0&63:m0;if(THING[o.t])return THING[o.t];if(raw&&m===12)return'glass';if(heavyV(T)||T.id==='apc')return'armor';if(T.drive)return m===12||m===20?'plastic':'car';if(T.tree||T.cat===3)return'tree';if(T.cat===8)return'steel';
  const s=STUFF[m];if(s==='plaster'&&BRICK.has(o.t))return'brick';if(s)return s;if(T.cat===0)return METAL.has(o.t)?'sheet':BRICK.has(o.t)?'brick':'plaster';return METAL.has(o.t)?'sheet':'wood'};
// a bullet strikes. z: calibre as in impact(). False: there is no such sound
D.hitSound=function(r,k,e,d,t,z=1){if(!this.sx)return false;const s=this.stuffAt(r,k,e,d,t),dl=t/850,hv=z>=1.35;if(!this.sx.has('im_'+s))return false;
  this.fx('im_'+s,{at:k,delay:dl,rate:hv?rnd(.78,.87):z<.8?rnd(1.05,1.13):rnd(.96,1.05),v:hv?1.3:z<.8?.8:1});if(hv)this.fx('im_heavy',{at:k,delay:dl,v:z>1.8?1:.75});if(s==='dirt'&&this.soil(k[0],k[2]).u==='grass')this.fx('im_leaves',{at:k,delay:dl,v:.4});
  // the flatter it strikes, the sooner it is thrown on
  const n=this.hitAt?.n,flat=n?1-Math.abs(v3.dot(n,d)):.5;if(Math.random()<(BOUNCE[s]||0)*(.35+1.5*flat))this.fx('im_rico',{at:k,delay:dl+.012,rate:hv?.82:1});
  if(DROPS[s]&&Math.random()<(hv?.55:.10))this.fx('im_'+DROPS[s],{at:k,delay:dl+rnd(.18,.34),v:hv?.42:.22,rate:rnd(1.05,1.3)});return true};
// somebody shoots at you and misses: a crack when it is close, or it hums past, and it strikes the ground beside you
D.missSound=function(d){const X=this.sx,p=this.p;if(!X?.has('im_crack'))return false;if(Math.random()<.75)this.fx(Math.random()<.6?'im_crack':'im_pass',{delay:d/780,pan:rnd(-.7,.7),v:rnd(.5,1),rate:rnd(.92,1.1)});
  if(Math.random()<.5){const k=[p.x+rnd(-4,4),p.y,p.z+rnd(-4,4)],in_=p.y>this.w.h(p.x,p.z)+.25,s=in_?this.w.under(p.x,p.z,p.y)==='hard'?'concrete':'wood':this.stuffAt(null,[k[0],this.w.h(k[0],k[2]),k[2]]);this.fx(X.has('im_'+s)?'im_'+s:'hitdirt',{at:k,delay:d/780+.01,v:.7});if(BOUNCE[s]&&Math.random()<BOUNCE[s]*1.2)this.fx('im_rico',{at:k,delay:d/780+.02,v:.8})}return true};
// older names that have a better sound now
const fx=D.fx;D.fx=function(n,o){const X=this.sx;if(X){if(n==='flesh'&&X.has('im_body'))n='im_body';else if(n==='rico'&&X.has('im_rico'))n='im_rico';else if(n==='glass'&&X.has('im_glass')){fx.call(this,'im_glass',o);if(!(this.time-(this.glT??-9)<.12)){this.glT=this.time;fx.call(this,'im_fglass',{...o,delay:(o?.delay||0)+rnd(.16,.36),v:(o?.v??1)*.5})}return}}return fx.call(this,n,o)};
// after an explosion everything it has thrown up comes down again: earth, rubble or metal. The explosion itself sounds as before
const {blastFx,smash,raze}=P;P.blastFx=function(x,y,z,kd,kg,...a){const v=blastFx.call(this,x,y,z,kd,kg,...a),W=this.kgNow(kd,kg);if(this.sx&&W>=.15&&kd!=='pop'&&!((this.bms?.length||0)>3)&&y-this.w.h(x,z)<4.5){const C=Math.cbrt(W),u=this.soil(x,z).u,at=[x,y,z],dl=.45+.3*C,q={at,delay:dl,v:clamp(.45+.4*C,.5,2),rate:clamp(1.12-.08*C,.7,1.1),max:Math.min(420,110*C)};
  if(u==='water')this.fx('im_water',{at,rate:clamp(.75-.07*C,.4,.75),v:.8+.5*C,max:300});else this.fx(u==='hard'?'im_frubble':u==='gravel'?'im_fstones':'im_fearth',q);if(kd==='vehicle')this.fx('im_fmetal',{...q,delay:dl+rnd(.1,.4)})}return v};
// things that are driven over or fall to pieces
const breaks=(G,o,v,rate)=>{if(!G.sx)return;const s=G.stuffAt({obj:o},[o.x,o._y||0,o.z]),n={wood:'fwood',tree:'fwood',plaster:'frubble',brick:'frubble',concrete:'frubble',rock:'fstones',tile:'fglass',glass:'fglass'}[s]||(['steel','sheet','barrel','car','armor'].includes(s)?'fmetal':0);if(n)G.fx('im_'+n,{at:[o.x,(o._y||0)+.5,o.z],v,rate,delay:.05,max:300})};
if(smash)P.smash=function(o,...a){const was=o._gone,r=smash.call(this,o,...a);if(!was&&o._gone){this.hitAt=null;breaks(this,o,1,rnd(.9,1.1))}return r};
if(raze)P.raze=function(o,...a){const was=o._gone,r=raze.call(this,o,...a);if(!was&&o._gone){this.hitAt=null;const big=(TYPES[o.t].rad||2)>4;breaks(this,o,big?1.9:1.1,big?.72:.95)}return r}}
