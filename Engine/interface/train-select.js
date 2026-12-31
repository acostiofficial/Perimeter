"use strict";
// THE TRAIN BY ITSELF: a click on a train chooses the train, a click on the rails the rails. The chosen train has its own panel: its settings (the same as with its
// rails, train-panel.js), and along the bottom how each car looks. It can be dragged along its line. What a car wears is kept with the train (w.tn.x)

Object.assign(Train.prototype,{
  // the cars in their order with the empty spaces, and what each of them wears
  kinds(){return this.cars_?.length?this.cars_:this.cars.map(c=>c.t)},
  looks(){const x=this.kinds().map(()=>null);for(const c of this.cars)if(c.tx)x[c.i]=c.tx;return x},
  // the place on the line that is nearest to a point
  near(x,z){const P=this.path,n=Math.min(4000,Math.max(20,Math.ceil(P.L/4))),d=s=>{const p=P.at(s);return(p[0]-x)**2+(p[2]-z)**2};let b=0,m=1e18;for(let i=0;i<=n;i++){const s=P.L*i/n,q=d(s);if(q<m){m=q;b=s}}for(let h=P.L/n;h>.02;h/=2)for(const s of[b-h,b+h])if(s>=0&&s<=P.L&&d(s)<m){m=d(s);b=s}return b}
});
Object.assign(App.prototype,{
  // trn: {u: name of its rails, i: which car, back: the second train of two tracks}
  trnNow(){const q=this.trn;return q&&(this.w.trains||[]).find(t=>!!t.path.back===!!q.back&&t.path.ws?.some(w=>w.u===q.u))||null},
  trnCar(){if(this.tool!==0||this.sel)return null;const t=this.trnNow();return t?t.cars.find(c=>c.i===this.trn.i)||t.cars[0]:null},
  trnOf(c){return(this.w.trains||[]).find(t=>t.cars.includes(c))||this.trnNow()},
  // the way that carries the settings of this train
  trnWay(t){return t.path.ws.find(w=>w.u===this.trn?.u)||t.path.ws[0]},
  trnPick(w,i,back=false){if(this.tool!==0)this.setTool(0);this.sel=this.last=null;this.gnd=null;this.route=false;this.trn={u:w.u,i,back};this.ui();this.busy=2;OV.want()},
  trnKeep(c){const t=this.trnOf(c);if(!t)return;/* both trains of a line with two tracks look the same */this.trainSet(this.trnWay(t),t,t.path.back?{s:t.path.tn?.s}:{})},
  trnDel(){const t=this.trnNow();if(!t)return;const L=t.path.ws;this.M.ways=this.M.ways.map(w=>{if(!L.includes(w))return w;const o={...w,tr:'none'};delete o.tn;return o});this.trn=null;this.w.xk='';this.commit();this.toast('Train deleted. The rails stay; click them to put a train on again')},
  trnCarDel(){const t=this.trnNow(),c=this.trnCar();if(!t||!c)return;const C=t.kinds(),X=t.looks();if(C.filter(q=>q!=='gap').length<2){this.trnDel();return}const i=c.i;this.trn.i=Math.max(0,Math.min(i,C.length-2));this.trainSet(this.trnWay(t),t,{c:C.filter((_,j)=>j!==i),x:X.filter((_,j)=>j!==i)})},
  // which car lies under the pointer, if nothing stands before it
  trnHit(px,py){const L=this.w.trains;if(!L?.length||this.studioPreview)return null;this.view();const d=this.dir(px,py),e=this.eye;let b=null,m=1e9;for(const t of L)for(const c of t.cars){const q=(c.x-e[0])*d[0]+(c._y-e[1])*d[1]+(c.z-e[2])*d[2],r=c.l;if(q<-r||Math.hypot(c.x-e[0]-d[0]*q,c._y+1.8-e[1]-d[1]*q,c.z-e[2]-d[2]*q)>r)continue;const I=rigidInv(c._m),p=mpt(I,e),o=v3.sub(mpt(I,v3.add(e,d)),p),B=TYPES[c.t].bb;let a=0,z=1e9;for(let i=0;i<3;i++){const u=[1.75,B[4],c.l/2][i],l=[-1.75,.1,-c.l/2][i];if(Math.abs(o[i])<1e-9){if(p[i]<l||p[i]>u)z=-1;continue}let s=(l-p[i])/o[i],f=(u-p[i])/o[i];if(s>f)[s,f]=[f,s];a=Math.max(a,s);z=Math.min(z,f)}if(z>=a&&a<m){m=a;b={t,c,d:a}}}
    if(!b)return null;const h=this.hit(px,py);if(h&&Math.hypot(h.x-e[0],h.y-e[1],h.z-e[2])<m-(h.obj?.2:3))return null;return b},
  trnRows(){const t=this.trnNow(),c=this.trnCar();if(!t||!c)return null;const S=this.trnWay(t),n=t.cars.indexOf(c)+1,rows=t.path.back?[el('p',{textContent:'This is the second train of a line with two tracks. It has the same cars and settings as the first one.'}),btn('Select the first train',()=>this.trnPick(S,c.i))]:this.trainRows(S);
    return[el('div',{cls:'row'},el('b',{cls:'grow',textContent:'Train: '+TYPES[c.t].name+', '+n+' of '+t.cars.length}),btn('Delete the train',()=>this.trnDel(),{cls:'hot'})),el('div',{cls:'row tight'},btn('Select the rails',()=>{this.setTool(5);this.rs=S;this.rj=null;this.ui();this.busy=2},{cls:'grow'}),btn('Delete this car',()=>this.trnCarDel(),{cls:'grow'})),...rows]},
  // the chosen car is framed, the rest of its train a little weaker
  trnInk(){const t=this.tool===0&&!this.sel?this.trnNow():null;if(!t)return;const c=this.trnCar();for(const q of t.cars)if(q!==c)this.frameBox({...q,y:1},[1,.97,.88,.45]);this.frameBox({...c,y:1},[.88,.25,.1,.9])},
  trnDrag(px,py){const g=this.trd,h=this.hit(px,py,false);if(!g||!h)return;const t=g.t;t.s=clamp(t.near(h.x,h.z)+g.off,t.len+1,Math.max(t.len+1,t.path.L-1));t.put();this.busy=2},
  trnDrop(){const g=this.trd;this.trd=null;if(g)this.trainSet(this.trnWay(g.t),g.t,{})}
});
{const A=App.prototype,{props,tap,begin,setTool,open,startPlay,key,hint,studioTree,txPut,txUses,txGone,cancel}=A;
  A.props=function(){if(this.sel||this.area||this.route||this.tie)this.trn=null;if(this.trn&&!this.sel){const r=this.trnRows();if(r){try{return[...r,...this.lookRows()].filter(Boolean)}catch(e){console.warn(e);return r}}this.trn=null}return props.call(this)};
  A.tap=function(px,py){const free=this.tool===0&&!this.area&&!this.route&&!this.tie&&!this.sp||this.tool===5&&!this.rd&&!(this.rs&&this.roadPt(this.rs.p,px,py)>=0);if(!free||this.studioPreview)return tap.call(this,px,py);const q=this.trnHit(px,py),t0=this.trn;if(q){this.trnPick(q.t.path.ws[0],q.c.i,!!q.t.path.back);return}this.trn=null;const r=tap.call(this,px,py);if(t0&&this.tool===0&&!this.sel)this.ui();return r};
  A.begin=function(p){if(p.b===0&&this.tool===0&&this.trn&&!this.sel&&!this.studioPreview){const q=this.trnHit(p.sx,p.sy),t=this.trnNow();if(q&&q.t===t&&!t.path.back){const h=this.hit(p.sx,p.sy,false);if(h){this.act='train';this.trd={t,off:t.s-t.near(h.x,h.z)};return}}}return begin.call(this,p)};
  A.cancel=function(){if(this.act==='train'){this.act=null;this.trd=null;this.w.setTrains();return}return cancel.call(this)};
  A.setTool=function(i){this.trn=null;return setTool.call(this,i)};A.open=function(...a){this.trn=this.trd=null;return open.apply(this,a)};A.startPlay=function(...a){this.trn=this.trd=null;return startPlay.apply(this,a)};
  A.key=function(e){if(!this.play&&!this.studioClosed&&this.trn&&this.trnCar()&&$('wrap').hidden&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||'')&&!e.ctrlKey&&!e.metaKey&&!e.target.closest?.('#studioMissionDock,#studioObjects')){if(e.code==='Escape'){this.trn=null;this.ui();this.busy=2;return}if(e.code==='Delete'||e.code==='Backspace'){e.preventDefault();this.trnCarDel();return}}return key.call(this,e)};
  A.hint=function(){hint.call(this);if(!this.play&&this.trn&&this.trnCar()&&!(this.hu>performance.now()))$('hint').textContent=(this.touchUI?'Tap':'Click')+' another car to choose it. Drag the train along its rails. '+(this.touchUI?'Tap':'Click')+' the rails to change them.'};
  // the trains stand in the list of the scene, too
  A.studioTree=function(){const r=studioTree.call(this),T=(this.w?.trains||[]).filter(t=>t.path.ws),q=$('studioSearch').value.toLowerCase().trim(),L=$('studioObjects');if(!T.length||!this.studioReady||q&&!'trains railway'.includes(q))return r;const now=this.trn&&this.tool===0&&!this.sel?this.trnNow():null;
    for(const p of L.querySelectorAll('p'))p.remove();L.prepend(...T.map((t,i)=>btn('Train '+(i+1)+' \u00b7 '+t.cars.length+' cars',()=>{if(this.studioClosed)return;this.previewMode(false);const c=t.cars[0];Object.assign(this.cam,{x:c.x,z:c.z,d:Math.max(38,Math.min(90,this.cam.d)),up:0});this.clampCam();this.trnPick(t.path.ws[0],c.i,!!t.path.back)},{cls:'studio-object','aria-current':String(t===now),title:'Click to choose this train'})));return r};
  // the large choice of textures, for a car
  A.txPut=async function(c,sc,t,w=1){const o=c.o;if(!o?._tr||sc!==0)return txPut.call(this,c,sc,t,w);const car=this.lkObj()||o,q={...(car.tx||{})},id=c.s.id;if(t<0||t===txBase(id)&&t<24)delete q[id];else{const x=q[id]?.[2]||(t>23?{w:1}:null);q[id]=x?[t,w,x]:[t,w]}if(Object.keys(q).length)car.tx=q;else delete car.tx;this.trnKeep(car);if(t>=0)this.toast(capFirst(txName(t))+' put on')};
  // a deleted texture leaves the cars as well
  A.txUses=function(i){let n=txUses.call(this,i);for(const w of this.M.ways||[])for(const m of w.tn?.x||[])if(m&&Object.values(m).some(q=>q[0]===i))n++;return n};
  A.txGone=function(i){txGone.call(this,i);if(this.M.ways?.some(w=>w.tn?.x))this.M.ways=this.M.ways.map(w=>w.tn?.x?{...w,tn:trainClean({...w.tn,x:w.tn.x.map(m=>{if(!m)return null;const o={};for(const k in m)if(m[k][0]!==i)o[k]=m[k];else if(m[k][2]?.c)o[k]=[-1,0,{c:m[k][2].c}];return o})})}:w)}}
