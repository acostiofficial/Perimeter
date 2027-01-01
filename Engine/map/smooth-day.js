"use strict";
// THE DAY GOES BY WITHOUT JUMPS. The light used to be worked out anew every four seconds, and the sun jumped on with it. Now it is worked out for two hours of the day that lie a little apart, and what you see is
// a mixture of both; the sun itself moves in every picture. How long a whole day takes is chosen in the mission (Time & light). M.flow: 0 the time stands still, 1 as in older missions, else seconds for 24 hours
const DAYS=[86400,43200,21600,14400,8640,5400,3600,2400,1200,600,300,180,120,60,30,10];
const flowClean=v=>v===true||v===1?1:typeof v==='number'&&isFinite(v)&&v>1?Math.round(clamp(v,10,86400)):0,flowOf=M=>{const f=flowClean(M.flow);return f===1?8640:f};
const flowText=F=>{const n=(v,s)=>v+' '+s+(v===1?'':'s'),t=F<60?n(F,'second'):F<3600?n(Math.round(F/60),'minute'):n(Math.floor(F/3600),'hour')+(F%3600?' '+Math.round(F%3600/60)+' minutes':''),g=86400/F;return'A whole day takes '+t+'. One minute of play is '+(g<60?n(Math.round(g),'minute'):n(Math.round(g/6)/10,'hour'))+' of the day.'};
// the rows in Time & light
const flowRows=(M,done,save)=>{const F=flowOf(M),o=[el('h3',{textContent:'Time passes while you play'}),segs(['Off','On'],F?1:0,i=>{if(i)M.flow=M.flow||1;else delete M.flow;done()})];if(!F)return o;let i0=0;DAYS.forEach((d,i)=>{if(Math.abs(Math.log(d/F))<Math.abs(Math.log(DAYS[i0]/F)))i0=i});
  const p=el('p',{role:'status',textContent:flowText(F)}),r=el('input',{type:'range',id:'flowR',min:0,max:DAYS.length-1,step:1,value:i0,'aria-label':'Speed of the sun, from slow to fast',on:{input:e=>{const d=DAYS[+e.target.value];M.flow=d===8640?1:d;p.textContent=flowText(d)},change:()=>save()}});r.style.width='100%';o.push(el('h3',{textContent:'Speed of the sun'}),r,p);return o};
// where the sun stands, or the moon after dark: the same sum as in makeEnv (map/seasons.js)
const sunFor=(M,h)=>{const s=sunAt(M.theme,h),e=elevOf(M.theme,h),d=e>-4.5?[...s]:[...bodyAt((h+12)%24,10)],a=(M.sunT||0)*Math.PI/180,c=Math.cos(a),q=Math.sin(a),r=v=>[v[0]*c+v[2]*q,v[1],v[2]*c-v[0]*q];d[1]=Math.max(d[1],.012);return{d:r(v3.norm(d)),s:e<=-12?null:r(s)}};
{const KEEP=new Set(['cl','over','land','mix_','cam','snowy','snD','snA','wnd','thm','grass','g3','sunD','skyD','tk','lk','grade','hiK']),P=Play.prototype,{passTime}=P;
  const at=(M,a)=>{const w0=WEAR,h=a%24,E=makeEnv({...M,hr:h,time:kindAt(M.theme,h)});WEAR=w0;return E};
  // both ends of a change of weather, between two hours. g: the same for the colours of the film, which follow more seldom
  const endsMix=(p,n,k,g)=>{const o={h:p.h};for(const s of['A','B']){const u=p[s].E,v=n[s].E,E={...(k<.5?u:v)};for(const q in v)if(q in u&&!KEEP.has(q))E[q]=mixAny(u[q],v[q],q==='lk'?g:k);if(u.grade&&v.grade)E.grade=mixAny(u.grade,v.grade,g);E.land=u.land;o[s]={E,cl:mixAny(p[s].cl,n[s].cl,k)}}return o};
  // the far mountains carry their shade with them and take a while to make: only now and then, never while one is being made
  const land=(P,w,L)=>{const t=P.time,o=P.dayL;if(!L||w.R.hor?.job||L.key===w.env.land?.key)return;if(o&&(t-o.t<8||v3.dot(o.s,w.env.sunD)>.9988))return;P.dayL={t,s:[...w.env.sunD]};w.env.land=L};
  P.passTime=function(dt){const w=this.w,M=w.M,F=flowOf(M);if(!F)return passTime.call(this,dt);const v=24/F,R=w.R,T=turnOf(M);if(this.dayA===undefined)this.dayA=hourOf(M);const a=this.dayA+=v*dt,h=this.dayH=a%24;R.skyEv=clamp(F/120,2.2,10);
    if(!this.dayE){this.dayE=1;w.env={...w.env,cl:T?{...w.env.cl}:w.env.cl};delete w.env.mix_}
    const e=w.env,dh=clamp(v*1.1,.1,1.5);let K=this.dayK;
    if(T){// the weather changes as well (map/changing-weather.js): both ends of it are worked out for this hour
      const L=e.land;let N=null;if(!K||!K.E0||a>=K.h1){this.dayK=K={h0:a,h1:a+dh,E0:K?.E1||turnEnds(M,h),E1:turnEnds(M,(a+dh)%24),n:9,g:0,l:-99};this.trnE=1;N=K.E0.A.E.land}K.n+=dt;/* five times a second while it changes, else once a second */if(!this.trn||K.n>=(this.trK>0&&this.trK<1?.2:1)){K.n=0;const q=clamp((a-K.h0)/(K.h1-K.h0),0,1);if(this.time-K.l>2.6){K.l=this.time;K.g=q}this.trn=endsMix(K.E0,K.E1,q,K.g);this.trK=undefined;this.trT=1}const f=M.flow;M.flow=0;try{passTime.call(this,dt)}finally{M.flow=f}e.land=L;if(N)this.dayN=N;land(this,w,this.dayN)}
    else{if(!K)K=this.dayK={h0:a,h1:a+dh,A:at(M,a),B:at(M,a+dh),n:9,l:-99};
      if(a>=K.h1){K.A=K.B;K.h0=K.h1;K.h1=Math.max(K.h1,a)+dh;K.B=at(M,K.h1);K.n=9}
      if((K.n+=dt)>=(F<=1200?0:.1)){K.n=0;const{A,B}=K,k=clamp((a-K.h0)/(K.h1-K.h0),0,1);for(const q in B)if(!KEEP.has(q))e[q]=mixAny(A[q],B[q],k);const N=k<.5?A:B;e.tk=N.tk;const ov=e.over?.cl;e.over=N.over||null;if(e.over&&ov)e.over.cl=ov;
        // the colours of the film are blended by the last step itself, so they get a new goal only now and then
        if(this.time-K.l>clamp(dh/v*.34,2.6,12)){K.l=this.time;const g=clamp(k+1.5*v/dh,0,1);e.lk=mixAny(A.lk,B.lk,g);e.grade=mixAny(A.grade,B.grade,g)}
        R.sky.airE=null;land(this,w,N.land)}}
    const s=sunFor(M,h);e.sunD=s.d;e.skyD=s.s;delete e.mix_;this.gloom=e.dark};
  const A_=App.prototype,{stopPlay}=A_;A_.stopPlay=function(...a){const d=this.play?.dayE,r=stopPlay.apply(this,a);if(d&&!this.play){this.R.skyEv=0;this.w.setEnv();this.busy=2}return r}}
