"use strict";
// SCOPES: eight of them, each with its own glass, its own cross and its own body on the weapon. The wheel zooms while you aim (and never changes the weapon then), X takes another scope, Shift holds your breath.
// SILENCER: U screws it on or off. CAMOUFLAGE: snipers are painted for the weather, and repainted when it changes. What is on them at the start is chosen in the Builder (weapons/gun-setup.js)

// min, max: zoom. ffp: the cross grows with the picture, so its marks always mean the same (1 mark = 1 metre at 1 km); otherwise it stays as it is. coat: colour of the coating, lit: of the lamp. L, r, ro: length, tube, eyepiece
const SCOPES=[
  {id:'patrol',name:'Patrol 1-8x24',min:1,max:8,ffp:1,cross:'ring',coat:'90,150,255',lit:'#ff3a22',L:.200,r:.0154,ro:.0198},
  {id:'field',name:'Field 3-9x40',min:3,max:9,cross:'duplex',coat:'120,210,140',lit:'#ff3a22',L:.225,r:.0140,ro:.0205},
  {id:'forest',name:'Forest 2.5-10x50',min:2.5,max:10,cross:'posts',coat:'190,110,235',lit:'#ff2c1a',L:.245,r:.0152,ro:.0232},
  {id:'army',name:'Old army 3-9x42',min:3,max:9,ffp:1,cross:'army',coat:'230,170,90',lit:'#ff6a2a',army:1},
  {id:'marks',name:'Marksman 5-25x56',min:5,max:25,ffp:1,cross:'tree',coat:'110,190,150',lit:'#ff3a22',L:.320,r:.0172,ro:.0252,col:0x8a7552,tall:1},
  {id:'long',name:'Long range 7-35x56',min:7,max:35,ffp:1,cross:'fine',coat:'100,140,255',lit:'#ff3a22',L:.330,r:.0178,ro:.0258,tall:1,hood:.055},
  {id:'night',name:'Night hunter 3-12x50',min:3,max:12,cross:'glow',coat:'235,120,190',lit:'#ff8a1e',L:.270,r:.0162,ro:.0232,col:0x2c3029},
  {id:'range',name:'Range finder 4-20x50',min:4,max:20,ffp:1,cross:'range',coat:'90,205,215',lit:'#ff4a24',L:.290,r:.0172,ro:.0236,box:1},
  // pip: only the glass is magnified (weapons/combat-scope.js). none: the sights of the weapon itself
  {id:'close',name:'Close combat 1.5-4x',min:1.5,max:4,pip:1,cross:'dot',coat:'90,200,150',lit:'#ff2a1a'},{id:'iron',name:'Iron sights',min:1,max:1,none:1,cross:'dot',coat:'0,0,0',lit:'#ff2a1a'}];
// where a scope sits on each weapon: beginning, height of the middle, height of the rail
const SMOUNT={rifle:[-.075,.103,.0628],sniper:[-.125,.107,.0588],dmr:[-.1,.108,.0648],svd:[-.135,.109,.0785]},SFIRST={rifle:['patrol',3.4],sniper:['marks',7.5],dmr:['forest',5],svd:['army',4],ak:['iron',1],smg:['iron',1],shotgun:['iron',1],lmg:['iron',1]};
// THE CLOSE COMBAT SCOPE on each weapon: where its back sits (z), the height of the rail (b), side: it needs a mount on the side, rail: it brings its own rail. The middle of the glass is PIPH above the rail; PIPD: from your eye to the scope; PIPG: radius of the glass, PIPB: how deep it lies
const PIPH=.0447,PIPD=.19,PIPG=.0200,PIPB=.004,PIPM={rifle:{z:-.005,b:.0628},sniper:{z:-.005,b:.0588},dmr:{z:-.005,b:.0648},svd:{z:.045,b:.0785,side:1},ak:{z:.045,b:.0785,side:1},smg:{z:0,b:.0628},lmg:{z:.010,b:.0748},shotgun:{z:.010,b:.0610,rail:1}};
// which ones fit on a weapon
const scopesFor=g=>SCOPES.filter(s=>s.none?SFIRST[g]?.[0]==='iron':s.pip?PIPM[g]:SFIRST[g]?.[0]!=='iron');
// what the choice does to a weapon: with a big scope the whole view goes into the glass, with the close combat scope and with iron sights the weapon stays in view
function sightOn(g,q){const G=GUNS[g],b=G.sb||(G.sb={scope:G.scope,far:G.far,zoom:G.zoom,ads:G.ads}),m=PIPM[g];if(q.s.pip)Object.assign(G,{scope:0,far:0,pip:q.z,zoom:1.25,ads:[0,-(m.b+PIPH),PIPD-m.z]});else if(q.s.none)Object.assign(G,{scope:0,far:0,pip:0,zoom:b.zoom,ads:b.ads});else Object.assign(G,{scope:b.scope,far:b.far,pip:0,zoom:q.z,ads:b.ads})}

function scopeModel(m,gun,s,warm){if(s.pip){combatScope(m,gun);return}if(warm){thermalScope(m,gun,s);return}const[z,y,b]=SMOUNT[gun],V=gun==='svd',K=0x141517;
  if(s.army){armyScope(m,z,y,b,V?1:0);if(V)svdMount(m,y,.030,.104);return}
  const{L,r,ro}=s,C=s.col??SCOPEC,zt=z+L*.47,yt=y+r*1.10,rb=ro*1.17;rifleScope(m,z,y,L,r,ro,b,C);if(V)svdMount(m,y,z+L*.305-.016,z+L*.615+.016);
  // high knobs with a second row of numbers
  if(s.tall){gripRing(m,[0,yt+.0195,zt],1,.0080,.0098,.0106,32,C);lid(m,[0,yt+.0275,zt],1,1,.0098,K);m.tube([[0,yt+.0182,zt],[0,yt+.0197,zt]],.0117,30,0xc9cac2,{mt:MT.PAINT,cap:0});const x=-r*1.08-.0150;gripRing(m,[x-.0065,y,zt],0,.0062,.0092,.0100,30,C);lid(m,[x-.0065,y,zt],0,-1,.0092,K)}
  // a long shade in front of the glass
  if(s.hood){const e=z+L;tubeZ(m,[[e-.003,rb*1.0],[e-.002,rb*1.03],[e+s.hood-.002,rb*1.03],[e+s.hood,rb*1.0]],{y,col:C,seg:44,cap:0});bore(m,y,e+s.hood,e-.001,rb*.96,rb*.94,0x060607)}
  // the range finder: a box over the tube with two small windows in front
  if(s.box){const t=y+r*1.02,a=z+L*.60,q=z+L*.80;m.extrude([[a,t-.004],[a,t+.013],[a+.006,t+.0165],[q-.004,t+.0165],[q,t+.013],[q,t-.004]],-.0150,.0150,.0020,K,{mt:MT.POLY});for(const x of[-.0072,.0072]){m.tube([[x,t+.0072,q-.001],[x,t+.0072,q+.0022]],.0050,18,C,{mt:MT.GUN,cap:.05});m.tube([[x,t+.0072,q+.0021],[x,t+.0072,q+.0026]],.0040,18,x<0?0x2a0f14:0x101a2a,{mt:MT.LENS,cap:.1})}for(let i=0;i<3;i++)m.box(-.0085+i*.0065,t+.0160,a+.008,-.0045+i*.0065,t+.0176,a+.013,0x2a2c2e,{mt:MT.POLY,bv:.0006})}}

// ---- the silencer: goes over the muzzle. SILZ: where it begins, how thick, what is left of the noise
const SILZ={rifle:[.545,.0188,30],ak:[.531,.0188,34],smg:[.284,.0178,14],sniper:[.752,.0228,46],svd:[.784,.0205,42],dmr:[.738,.0198,40]},SILL=.205;
function silencer(m,y,z,R){const C=0x1e2022,G={mt:MT.GUN},e=z+SILL;tubeZ(m,[[z,R*.80],[z+.002,R*.92],[z+.004,R*.92]],{y,seg:36,col:C,cap:.05});gripRing(m,[0,y,z+.004],2,.022,R*.95,R*1.02,36,C);
  tubeZ(m,[[z+.026,R*.93],[z+.027,R],[z+.060,R],[z+.061,R*.965],[z+.064,R*.965],[z+.065,R],[e-.034,R],[e-.033,R*.965],[e-.030,R*.965],[e-.029,R],[e-.003,R],[e,R*.90],[e+.0004,R*.55]],{y,seg:40,col:C,cap:0});
  // flats for a wrench, the front with its holes, the dark bore
  for(let i=0;i<6;i++){const a=i*1.0472+.52,c=Math.cos(a),s=Math.sin(a);m.tube([[c*R*.66,y+s*R*.66,e-.001],[c*R*.66,y+s*R*.66,e+.0009]],R*.115,10,0x08090a,{mt:MT.POLY,cap:.05});m.tube([[c*(R+.0001),y+s*(R+.0001),e-.022],[c*(R+.0001),y+s*(R+.0001),e-.010]],[.0008,.0017],7,0x0c0d0e,{mt:MT.POLY,cap:.3})}
  tubeZ(m,[[e-.001,R*.42],[e+.0012,R*.40]],{y,seg:24,col:0x3a3d3f,mt:MT.STEEL,cap:.05});tubeZ(m,[[e+.0010,R*.27],[e+.0017,R*.27]],{y,seg:18,col:0x030303,mt:MT.POLY,cap:.02})}

// ---- the crosses. Numbers are marks (thousandths) for ffp scopes, otherwise hundredths of the radius of the picture. k thin black, i lit by the lamp
const SCROSS=(()=>{const T=(x,y,t,a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`,g=(c,x)=>`<g class="${c}">${x}</g>`,p=(d,w)=>`<path d="${d}"${w?` stroke-width="${w}"`:''}/>`,posts=(a,b,w,up=1)=>p(`M${-b} 0H${-a}M${a} 0H${b}M0 ${a}V${b}`+(up?`M0 ${-b}V${-a}`:''),w);
  const ticks=(n,st,f)=>{let d='';for(let i=st;i<=n+1e-6;i+=st){const h=1.75*f(Math.round(i*10)/10);if(h)for(const s of[-1,1])d+=`M${(s*i).toFixed(2)} ${-h}v${2*h}`}return d},down=(n,st,f)=>{let d='';for(let i=st;i<=n+1e-6;i+=st){const h=1.6*f(Math.round(i*10)/10);if(h)d+=`M${-h} ${i.toFixed(2)}h${2*h}`}return d};
  // a tree of marks under the middle, for wind and distance
  const tree=(n,st,dot)=>{let d='',c='',t='';for(let y=st;y<=n;y+=st){const w=Math.ceil(1.5+y*.55);for(let x=1;x<=w;x++)for(const s of[-1,1])c+=`<circle cx="${s*x}" cy="${y}" r="${dot}"/>`;for(let x=.5;x<w;x+=1)for(const s of[-1,1])d+=`M${s*x} ${y-.16}v.32`;if(y%4===0)t+=T(w+.7,y+.42,y,'start')+T(-w-.7,y+.42,y,'end')}return g('k',p(d))+g('d',c)+g('t',t)};
  return{
    ring:g('i',p('M-3.4 9.4A10 10 0 0 1 -10 0A10 10 0 0 1 10 0A10 10 0 0 1 3.4 9.4',1.6)+'<circle r="1.05"/>')+g('k',posts(12,30,.45)+p(down(8,2,()=>.9)+'M0 1.9V9'))+g('p',posts(30,620,5)),
    duplex:g('k',p('M-34 0H34M0-34V34',.8))+g('p',posts(34,110,3.4))+g('i','<circle r="1.3"/>'),
    posts:g('k',p('M-24 0H24M0-24V24',.95))+g('p',posts(24,110,4.8,0))+g('i','<circle r="2"/>'),
    army:g('i',p('M-1.7 2L0 0L1.7 2')+[4,7.6,11.2].map(y=>p(`M-1.15 ${y+1.35}L0 ${y}L1.15 ${y+1.35}`)).join(''))+g('k',p('M-10 0H-2.6M2.6 0H10')+p(ticks(10,1,i=>i<2?0:i%5?.34:.75)))+g('t',T(-10,-1.6,10)+T(10,-1.6,10)+T(-5,-1.6,5)+T(5,-1.6,5)+[200,400,600,800,1000].map((d,i)=>T(-22+i*3.2,9.4-1700/d,d/100)).join(''))+g('k',p('M-24 10.4H-7')+p('M'+Array.from({length:21},(_,i)=>{const d=200+i*40;return`${(-22+(d-200)/200*3.2).toFixed(2)} ${(10.4-1700/d).toFixed(2)}`}).join('L'))),
    tree:g('k',p('M-20 0H-1.6M1.6 0H20M0-20V-1.6M0 1.6V20')+p(ticks(10,.5,i=>i%1?.14:i%5?.28:.48)+down(20,.5,i=>i%1?.14:i%5?.28:.48))+p(down(10,1,()=>.2).replace(/M(-?[\d.]+) ([\d.]+)/g,'M$1 -$2')))+g('p',posts(20,150,1.3))+tree(12,2,.15)+g('i',p('M-1.6 0H-.5M.5 0H1.6M0 .5V1.6M0-1.6V-.5')+'<circle r=".2"/>')+g('t',T(-5,-1.25,5)+T(5,-1.25,5)+T(-10,-1.25,10)+T(10,-1.25,10)),
    fine:g('k',p('M-14 0H-1M1 0H14M0-14V-1M0 1V16')+p(ticks(8,.2,i=>i%1===0?.30:Math.round(i*10)%5===0?.19:.10)+down(10,.2,i=>i%1===0?.30:Math.round(i*10)%5===0?.19:.10)))+g('p',posts(14,120,.85))+tree(10,2,.095)+g('i',p('M-1 0H-.32M.32 0H1M0 .32V1M0-1V-.32')+'<circle r=".13"/>')+g('t',[4,8].map(v=>T(-v,-.85,v)+T(v,-.85,v)).join('')),
    glow:g('p',posts(34,110,2.4))+g('k',p('M-34 0H-22M22 0H34M0-34V-22M0 22V34',.9))+g('i',p('M-21 0H-3.2M3.2 0H21M0-21V-3.2M0 3.2V21',1.35)+'<circle r="1.4"/>'+p([6,11,16].map(v=>`M${-v}-1.7v3.4M${v}-1.7v3.4M-1.7 ${v}h3.4`).join(''),.95)),
    range:g('k',p('M-15 0H-1.5M1.5 0H15M0-15V-1.5M0 1.5V18')+p(ticks(10,1,i=>i<2?0:i%5?.24:.46)+down(16,1,i=>i<2?0:i%5?.24:.46)))+g('p',posts(15,140,1.05))+g('i','<circle r="1.5" fill="none"/><circle r=".28"/>')+g('t',T(-5,-1.3,5)+T(5,-1.3,5)+T(-10,-1.3,10)+T(10,-1.3,10))}})();

// ---- camouflage. The numbers are the colours in the picture (gunC in materials/shaders.js)
const GCAMO=[['By weather',-1],['None',0],['Snow',1],['Forest',2],['Autumn',3],['Desert',4],['Rain and storm',5],['Night',6]],GCSNIPE={sniper:1,svd:1,dmr:1},GCNOW={from:-1,to:-1,k:1,t:null};
// which one fits now: snow and sand first, then night, then what falls from the sky. While the weather turns it is already the one to come
function camoFits(P){const w=P.w,E=w.env,M=w.M,W=WEATHERS[M.theme]?.[P.lwN??P.lw?.to??P.skyNow?.()??M.weather]||w.wx||{};if(E.cam===2)return 1;if((E.dark||0)>.7)return 6;if(E.cam===1)return 4;if(W.rain||W.dark||W.snow)return 5;return E.cam===3?3:2}
const gunTint=g=>g.gt!==undefined?g.gt||undefined:GCSNIPE[g.gun]&&GCNOW.t||undefined;

// ==== IN THE GAME
{const P=Play.prototype,ST={},MADE=new Map(),SC=LS.get('scopes')||{},SIL=LS.get('silencers')||{},SETC=LS.get('guncamo')||{};
  for(const g in SFIRST){const s=scopesFor(g).find(q=>q.id===SC[g]?.id)||SCOPES.find(q=>q.id===SFIRST[g][0]),z=clamp(+SC[g]?.z||SFIRST[g][1],s.min,s.max);ST[g]={s,z,to:z};sightOn(g,ST[g])}
  const keep=()=>{const o={};for(const g in ST)o[g]={id:ST[g].s.id,z:Math.round(ST[g].to*100)/100};LS.set('scopes',o)};
  // what a silencer does to a weapon: soldiers hear it much less far, no flash, a little less force and kick
  const quiet=(g,on)=>{const G=GUNS[g],b=G.loud||(G.loud={noise:G.noise,dmg:G.dmg,kick:G.kick,vol:G.vol,sil:G.sil});Object.assign(G,on?{noise:SILZ[g][2],dmg:b.dmg*.95,kick:b.kick*.86,vol:b.vol*.3,sil:1}:b)};for(const g in SILZ)if(SIL[g])quiet(g,1);
  const made=(A,k,f)=>{if(!MADE.has(k)){const p=A.X.gun.part;MADE.set(k,p?p(f):null)}return MADE.get(k)};
  // the pieces you have added to your own weapon
  P.gunKit=function(g){const o=[],s=ST[g]?.s;if(s&&!s.none&&!(s.pip&&this.R.gpBad)){const th=!!this.scopeWarm?.(g,s),k=made(this.app,g+s.id+(th?'_warm':''),m=>scopeModel(m,g,s,th));/* np: never painted */if(k&&th)k.np=1;o.push(k)}if(SILZ[g]&&SIL[g])o.push(made(this.app,g+'_sil',m=>silencer(m,this.app.X.gun[g].mz[1],SILZ[g][0],SILZ[g][1])));return o.filter(Boolean)};
  P.muzOf=(g,W)=>SILZ[g]&&SIL[g]?[W.mz[0],W.mz[1],SILZ[g][0]+SILL]:W.mz;
  P.camoT=function(g){if(!GCSNIPE[g])return null;const c=SETC[g]??-1;return c<0?GCNOW.t:c?[10+c,10+c,1,0]:null};
  P.scoping=function(){const p=this.p,g=GUNS[p.gun];return!!(!p.ride&&!p.dead&&!this.uav&&!this.bino&&!this.map&&!this.zip&&g&&(g.scope||g.pip)&&(p.zoom||p.z01>.3||this.in.aim&&p.rel>0))};
  // dy: like the wheel, below 0 comes closer
  P.scopeZoom=function(dy){const q=ST[this.p.gun];if(!q)return;const a=q.to;q.to=clamp(a*Math.exp(-dy*.0018),q.s.min,q.s.max);if(Math.abs(q.to-a)>.004){this.zoomFx?.(dy<0,.45);keep();if(q.s.pip)this.say(q.to.toFixed(1)+'x',.8)}this.scT=this.time};
  P.scopeId=function(){return ST[this.p.gun]?.s.id};
  P.setScope=function(g,id){const q=ST[g],s=SCOPES.find(s=>s.id===id);if(!q||!s)return;/* the close combat scope begins at 2.5 times; the other scope comes back as you left it */if(s.pip&&!q.s.pip){q.old=q.to;q.to=2.5}else if(!s.pip&&q.s.pip)q.to=q.old??q.to;q.s=s;q.to=clamp(q.to,s.min,s.max);q.z=q.to;sightOn(g,q);keep();this.scT=this.time};
  P.nextScope=function(){const p=this.p,q=ST[p.gun];if(!q){this.say('This weapon has no scope to change',1.6);return}if(this.att_?.[p.gun]?.x){this.say('You have only this scope with you',1.6);return}const L=scopesFor(p.gun);this.setScope(p.gun,L[(L.indexOf(q.s)+1)%L.length].id);if(!(p.z01>.5))p.draw=Math.min(p.draw,.25);this.fx('take',{v:.7});this.say(q.s.none?q.s.name:'Scope: '+q.s.name+(q.s.pip?'':this.heatSays()),1.8)};
  P.setSilencer=function(g,on){if(!SILZ[g])return;SIL[g]=on?1:0;LS.set('silencers',SIL);quiet(g,on)};
  P.turnSilencer=function(){const p=this.p,g=p.gun;if(!SILZ[g]){this.say(GUNS[g].sil?'This weapon already has a silencer':'No silencer fits this weapon',1.6);return}if(this.att_?.[g]?.q===0){this.say('You have no silencer with you',1.6);return}if(p.rel>0)return;this.setSilencer(g,!SIL[g]);p.zoom=0;p.draw=0;p.cd=Math.max(p.cd,.9);this.fx('magout',{v:.8,rate:.8});this.fx('magin',{v:.8,rate:.75,delay:.35});this.say(SIL[g]?'Silencer on':'Silencer off',1.6)};
  P.gunCamo=(g,c)=>{SETC[g]=c;LS.set('guncamo',SETC)};
  // raising the scope: the eyepiece comes closer to your eye and grows, all the way in one smooth move
  const scSize=z=>lerp(.46,1,sstep(.40,1,z)),p_zoom=G=>!!(G.p.zoom&&G.p.z01<.5);
  // every picture: the zoom glides, breath and camouflage follow
  const{equip}=P;P.equip=function(...a){const g=this.p.gun,r=equip.apply(this,a);if(this.p.gun!==g)this.in.aim=0;return r};
  const{draw}=P,step=function(G){if(G.in.aim&&GUNS[G.p.gun]?.scope&&!G.p.zoom&&G.p.rel<=0&&!G.p.rz)G.in.aim=0;const t=G.time,dt=clamp(t-(G.scL??t),0,.1),p=G.p,q=ST[p.gun];G.scL=t;for(const g in ST){const o=ST[g];if(o.z!==o.to){o.z=Math.abs(o.to/o.z-1)<.002?o.to:o.z*Math.pow(o.to/o.z,1-Math.exp(-dt*13));sightOn(g,o)}}
    const hold=q&&GUNS[p.gun].scope&&p.z01>.7&&G.in.run&&!G.brX;G.brS=clamp((G.brS??1)-(hold?dt/6:-dt/7),0,1);if(G.brS<=0)G.brX=1;if(G.brX&&G.brS>.35)G.brX=0;G.brH=!!hold;G.brK=easeTo(G.brK??1,hold?.07:G.brX?1.9:1,hold?5:2.2,dt);
    const C=GCNOW,n=camoFits(G);if(C.to<0){C.from=C.to=n;C.k=1}else if(n!==C.to&&C.k>=1){C.from=C.to;C.to=n;C.k=0}if(C.k<1)C.k=Math.min(1,C.k+dt/5);C.t=[10+C.from,10+C.to,C.k,0]};
  P.draw=function(...a){if(!this.map)step(this);const R=this.R,k=this.sc&&!this.map&&ST[this.p.gun]?1:0,A=R.asp||R.W/R.H;const sz=this.scS=scSize(this.p.z01),tn=performance.now(),want=!k&&!!ST[this.p.gun]&&!!GUNS[this.p.gun].scope&&!this.p.ride&&!this.uav&&!this.map&&!this.p.dead&&(p_zoom(this)||tn-(R.arK||0)>1200)&&!this.behind?.();if(want)R.arK=tn;R.arWant=want;R.scp=k?[.41*Math.min(1,A)*sz,A,.0016,1]:this.camScp?.()||null;
    // the dark edge moves when your eye is not quite behind the glass; the colour of the coating
    if(k){const p=this.p,q=ST[p.gun].s,v=clamp(p.spd/4,0,1);R.sce=[clamp(-p.sx*1.5+Math.sin(p.bob)*.035*v,-.34,.34),-clamp(-p.sy*1.5+p.kick*.11+Math.abs(Math.cos(p.bob))*.03*v,-.34,.34),Math.max(.3,1-(1-clamp(p.z01,0,1))*.55-Math.min(.10,p.kick*.05))];R.scc=q.coatC||(q.coatC=q.coat.split(',').map(v=>v/255))}try{return draw.apply(this,a)}finally{R.scp=null}};
  // the sounds of the Dragunov, and of everything with a silencer on it
  Object.assign(SFX,{sil_rifle:[.56,5,.3],sil_ak:[.60,5,.3],sil_smg:[.48,4,.28],sil_dmr:[.60,5,.32],sil_svd:[.64,5,.32],sil_sniper:[.70,6,.34],sil_pistol:[.46,4,.26],shutter:[.42,2,.14]});
  const F=Play2.prototype,{fx}=F,LOW={rifle:[.90,1.7],ak:[.82,1.8],smg:[1,1.3],sniper:[.62,2.5],svd:[.68,2.3],dmr:[.74,2.1]};
  F.fx=function(n,o){if(typeof n==='string'&&(n.startsWith('shot_')||n.startsWith('far_'))){const g=n.slice(n.indexOf('_')+1);if(!o?.at&&(SIL[g]&&LOW[g]||g==='pistol'&&n==='shot_pistol'&&this.p.gun==='pistol')){if(this.sx?.has('sil_'+g))return fx.call(this,'sil_'+g,o);if(LOW[g])return fx.call(this,'shot_pistol',{...o,rate:LOW[g][0],v:LOW[g][1]})}if(g==='svd'&&!this.sx?.has('shot_svd')){const q=this.p,d=o?.at?Math.hypot(o.at[0]-q.x,o.at[2]-q.z):0;return fx.call(this,d>42&&this.sx?.has('far_sniper')?'far_sniper':'shot_sniper',{...o,rate:(o?.rate||1)*1.13,v:(o?.v??1)*.95})}}return fx.call(this,n,o)};

  // ---- the picture in the scope
  const box=$('scope'),mk=(c,h='')=>{const d=document.createElement('div');d.className=c;d.innerHTML=h;return d},ret=mk('ret'),read=mk('rd','<b></b><i><u></u></i>'),far=mk('rf'),dot=mk('ldot');box.replaceChildren(ret,dot,far,read);
  let clipN=0;/* o: your own sizes for this weapon (CROSSK in weapons/gun-setup.js): k the whole cross, w its lines, n its numbers, d its points */const wide=(s,sc,m=1,o={})=>(s.ffp?Math.max(.065,.46*m/sc):.8*m/(o.k||1))*(o.w||1),big=(s,sc,m=1,o={})=>(s.ffp?Math.max(1.15,4.5*m/sc):6)*(o.n||1),css=(s,sc,m,o={})=>`--w:${wide(s,sc,m,o).toFixed(4)}px;--ds:${o.d||1};font-size:${big(s,sc,m,o).toFixed(3)}px`,svg=(s,sc,m=1,o={},id='scclip'+(++clipN))=>`<svg viewBox="-100 -100 200 200" fill="none" stroke-linecap="butt" style="--lit:${s.lit}"><clipPath id="${id}"><circle r="99.6"/></clipPath><g clip-path="url(#${id})"><g transform="scale(${sc})" style="${css(s,sc,m,o)}">${SCROSS[s.cross]}</g></g></svg>`,mil=z=>.21054*z;
  let last='',lz=0,lt='';addEventListener('resize',()=>{show.z=0});
  const show=G=>{const p=G.p,q=ST[p.gun];if(!q)return;const s=q.s,o=q.r||{},sc=(s.ffp?Math.max(mil(q.z),s.army?2.6:2.05):1)*(o.k||1),key=s.id+(q.rk||'');/* far out the cross stays large enough to read; its marks are exact from about 10x on, with the old army scope from 9x */if(last!==key){last=key;lz=0;ret.innerHTML=svg(s,sc,1,o);box.style.setProperty('--lit',s.lit)}
    if(s.ffp&&Math.abs(sc-lz)>1e-4){lz=sc;const g=ret.firstElementChild.lastElementChild.firstElementChild;g.setAttribute('transform',`scale(${sc.toFixed(4)})`);g.style.cssText=css(s,sc,1,o);ret.classList.toggle('far',sc<1.25)}
    const E=G.w.env,hk=G.oth||(G.nvOn?G.vis:0),/* black hot is a light picture: its cross stays dark */c=(hk&&hk!==2?'scth ':'')+((E.dark||0)>.35||(E.exp||1)>2.4||(G.nvK||0)>.5?'sclit':'')+(G.laserLit?.()?' sclas':'');if(c!==lt){lt=c;box.className=c}
    const zs=G.scS??1;if(Math.abs(zs-(show.z??0))>.0005){show.z=zs;ret.style.transform=`translate(-50%,-50%) scale(${zs.toFixed(4)})`}
    const b=read.firstElementChild,tx=(q.z<9.95?q.z.toFixed(1):Math.round(q.z))+'x';if(b.textContent!==tx)b.textContent=tx;{const o=G.time-(G.scT??-9)<1.6?1:.55;if(o!==show.o)read.style.opacity=show.o=o}const h=(G.brS??1)<.995,i=b.nextElementSibling;if(h!==show.h){show.h=h;i.style.opacity=h?1:0}if(h)i.firstElementChild.style.transform=`scaleX(${G.brS.toFixed(3)})`;if(!!G.brX!==show.x){show.x=!!G.brX;read.classList.toggle('out',show.x)}
    // measured four times a second
    if(s.box){if(!(Math.abs(G.time-(G.rfT??-9))<.25)){G.rfT=G.time;const[a,u]=G.aimDir(),cu=Math.cos(u),d=[Math.sin(a)*cu,Math.sin(u),Math.cos(a)*cu],e=[p.x,p.y+p.eye,p.z];let t=G.w.ray(...e,...d,2500,4).t;for(const g of G.guards){if(g.dead)continue;const n=(g.x-e[0])*d[0]+(g.y+1.1-e[1])*d[1]+(g.z-e[2])*d[2];if(n>0&&n<t&&Math.hypot(e[0]+d[0]*n-g.x,(e[1]+d[1]*n-g.y-1)*.5,e[2]+d[2]*n-g.z)<.45)t=n}far.textContent=t<2499?Math.round(t)+' m':'- - -'}}else if(far.textContent)far.textContent=''};
  const A=App.prototype,{hud,pkey}=A;
  A.hud=function(...a){const r=hud.apply(this,a),G=this.play;if(G?.sc){show(G);if(!G.scH&&ST[G.p.gun]){G.scH=1;const n=+LS.get('scopehint')||0;if(n<3&&G.p.state!=='x'){LS.set('scopehint',n+1);G.say(this.touchUI?'':'Right click: scope down again.  Wheel: zoom.  Shift: hold your breath.  X: another scope',3.2)}}}return r};
  // the wheel belongs to the scope as long as you aim, and for a moment after it. It never takes another weapon then
  let aimed=0;addEventListener('wheel',e=>{const a=window.perimeter,G=a?.play;if(!G||a.paused||G.map||G.radio||G.bino||G.uav||!$('wrap').hidden)return;const p=G.p,t=performance.now(),on=!p.ride&&(p.zoom||p.z01>.3||G.in.aim);if(on)aimed=t;if(!on&&t-aimed>300)return;e.preventDefault();e.stopImmediatePropagation();if(on&&Math.abs(e.deltaY)>1&&G.scoping())G.scopeZoom(clamp(e.deltaY*(e.deltaMode===1?33:1),-140,140))},{capture:true,passive:false});
  // RIGHT CLICK ONCE: the scope or the camera is up and stays there. Right click again: down. Weapons without a scope are aimed as long as you hold the button
  const{mdown,mup}=A,own=(a,e)=>{const G=a.play,p=G?.p;return e.button===2&&G&&!a.paused&&!p.dead&&GUNS[p.gun]?.scope&&!p.ride&&!G.uav&&!G.bino&&!G.map&&!G.zip&&!G.nest&&!!(document.pointerLockElement||a.free)};
  A.mdown=function(e){if(!own(this,e)||performance.now()-(this.tt||0)<700)return mdown.call(this,e);e.preventDefault();const G=this.play,p=G.p,up=p.zoom||G.in.aim;G.in.aim=up?0:1;p.zoom=!up&&p.rel<=0?1:0;p.rz=!up&&p.rel>0?1:0};
  A.mup=function(e){if(own(this,e)){this.play.in.fire2=0;return}return mup.call(this,e)};
  A.pkey=function(e){const G=this.play;if(G&&!this.paused&&!G.map&&!G.p.dead&&G.state==='run'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!G.uav&&!G.p.ride&&!G.zip&&!G.bino&&!G.radio){const c=e.code;if(c==='KeyX'){if(!e.repeat)G.nextScope();return}if(c==='KeyU'){if(!e.repeat)G.turnSilencer();return}if(G.scoping()&&/^(Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(c)){G.scopeZoom(/Add|Equal/.test(c)?-70:70);return}}return pkey.call(this,e)};
  // the pictures of the crosses, for the Builder (weapons/gun-setup.js). Nothing of this stands in the pause menu
  window.SCOPEPIC={svg,mil};
  // the mission begins with what was put on the weapons in the Builder
  const{kitOn}=P;P.kitOn=function(...a){const r=kitOn.apply(this,a),T=this.att_=attClean(this.kit_?.att)||{};for(const g in ST){const q=ST[g],id=T[g]?.s||SFIRST[g][0],s=SCOPES.find(s=>s.id===id),z=q.s===s?q.to:id===SFIRST[g][0]?SFIRST[g][1]:Math.sqrt(s.min*s.max);q.s=s;q.z=q.to=clamp(z,s.min,s.max);sightOn(g,q);q.r=T[g]?.r;q.rk=q.r?JSON.stringify(q.r):''}
    for(const g in SILZ){const on=T[g]?.q===2;if(!!SIL[g]!==on){SIL[g]=on?1:0;quiet(g,on)}}for(const g in GCSNIPE)SETC[g]=T[g]?.c??-1;return r};

  // ---- the Dragunov in the row of weapons: its outline
  const X=z=>((z+.3725)*279+7).toFixed(1),Y=y=>((.146-y)*279).toFixed(1),pl=L=>'M'+L.map(([z,y])=>X(z)+' '+Y(y)).join('L')+'Z',bx=(a,b,c,d)=>pl([[a,b],[c,b],[c,d],[a,d]]),S=[
    [[-.0880,.035],[-.075,.055],[-.05,.062],[.176,.062],[.212,.050],[.212,-.0165],[.07,-.0195],[-.0880,-.02]],[[.21,-.006],[.21,.060],[.468,.055],[.468,.000]],[[.46,.016],[.46,.058],[.527,.058],[.56,.033],[.744,.033],[.744,.018]],[[.744,.004],[.744,.036],[.756,.085],[.777,.085],[.779,.004]],[[.775,.012],[.866,.012],[.866,.039],[.775,.039]],
    [[.0740,-.008],[.0800,-.080],[.0890,-.130],[.1650,-.118],[.1530,-.078],[.1440,-.008]],[[-.062,-.012],[-.004,-.017],[-.017,-.056],[-.031,-.108],[-.040,-.122],[-.088,-.122],[-.071,-.050]],[[-.052,.031],[-.36,.013],[-.36,-.013],[-.135,-.006],[-.052,-.0215]],[[-.044,-.104],[-.044,-.1235],[-.36,-.170],[-.36,-.140],[-.19,-.113]],[[-.206,.015],[-.284,.015],[-.284,-.16],[-.206,-.14]],[[-.33,.012],[-.372,.008],[-.372,-.172],[-.33,-.166]],[[-.30,.020],[-.30,.045],[-.17,.045],[-.166,.020]],
    [[-.135,.085],[-.135,.133],[-.055,.131],[-.052,.122],[.0,.128],[.052,.128],[.10,.126],[.162,.128],[.162,.090],[.05,.090],[-.052,.096]],[[.012,.126],[.012,.144],[.040,.144],[.040,.126]],[[.03,.06],[.03,.092],[.10,.092],[.108,.06]],[[.287,-.006],[.313,-.006],[.315,-.112],[.285,-.112]]];
  const ico=`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 90" preserveAspectRatio="none"><path d="${S.map(pl).join('')}"/><path d="M${X(-.01)} ${Y(-.018)}L${X(-.004)} ${Y(-.049)}L${X(.04)} ${Y(-.050)}L${X(.052)} ${Y(-.018)}" fill="none" stroke="#000" stroke-width="2"/></svg>`)}")`;
  window.gunIcon=(s,q)=>{if(q!=='svd')return;s.style.webkitMask=s.style.mask=ico+' 0 0/100% 100% no-repeat'};
}
