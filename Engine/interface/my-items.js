"use strict";
// MY ITEMS: choose a part of the map, give it a name, and it becomes an item of your own in the Build tray: a tower with
// its soldiers, a checkpoint, a whole camp. Everything keeps its settings: weapons, routes, locks, crews.
// Items belong to you, not to one mission. They are kept in this browser and online beside your missions (collection "items").
//
// one item: {id, name, t: time of saving, pic: small picture, o: objects as in a mission file, x and z from the middle}
// extra for what stands on something else: on = number of that object in the list, dy = how far above its foot

const MINE='my',MAXPART=400;
const spin=(x,z,a)=>{const c=Math.cos(a),s=Math.sin(a);return[x*c+z*s,-x*s+z*c]};
Object.assign(App.prototype,{
  // ---- the list
  mineAll(){if(this.mineL)return this.mineL;let L=LS.get('items');L=Array.isArray(L)?L:[];try{const q=JSON.parse(document.getElementById('mission')?.textContent||'null')?.items;if(Array.isArray(q)&&!LS.get('itemsIn')){for(const i of q)if(!L.some(k=>k.id===i.id))L.push(i);LS.set('itemsIn',1)}}catch(e){}return this.mineL=L.filter(i=>i&&typeof i.id==='string'&&Array.isArray(i.o)&&i.o.length)},
  keepMine(){if(!LS.set('items',this.mineL))this.toast('This browser has no room left. The item is kept until you close the page')},
  async sendMine(i){if(!this.db)return;try{await this.db.doc('items/'+i.id).set({name:i.name,t:i.t,data:JSON.stringify({o:i.o,pic:i.pic||''})});i.up=1;this.keepMine()}catch(e){console.warn(e)}},
  async syncMine(){if(!this.db)return;try{const s=await this.db.collection('items').get(),L=this.mineAll(),on=new Set();for(const d of s.docs){const v=d.data();on.add(d.id);const l=L.find(q=>q.id===d.id);if(l&&l.t>=v.t){l.up=1;continue}let q;try{q=JSON.parse(v.data)}catch(e){continue}if(!Array.isArray(q.o)||!q.o.length)continue;const n={id:d.id,name:String(v.name||'Item').slice(0,40),t:+v.t||0,o:q.o,pic:String(q.pic||''),up:1};if(l)Object.assign(l,n);else L.push(n)}
      // sent before and no longer online: deleted on another device
      this.mineL=L.filter(i=>!i.up||on.has(i.id));for(const i of this.mineL)if(!i.up)await this.sendMine(i);for(const i of this.mineL)if(on.has(i.id)&&s.docs.find(d=>d.id===i.id).data().t<i.t)await this.sendMine(i);this.keepMine();if(this.mine&&!this.mineL.includes(this.mine))this.mine=null;if(this.tool===1&&this.cat===MINE)this.ui()}catch(e){console.warn(e)}},
  // ---- choosing an area
  startArea(L=[]){this.setTool(0);this.sel=null;this.route=false;this.area={L:new Set(L),name:''};if(L.length)this.area.name=this.nameFor(L);this.ui();this.busy=2},
  endArea(){this.area=null;this.act=null;this.ui();this.busy=2},
  // a point in the area's own directions, which are those of the view when you began to drag
  areaBox(){const a=this.area,[x,z]=a.a,[X,Z]=a.b,s=Math.sin(a.yaw),c=Math.cos(a.yaw),dx=X-x,dz=Z-z;return{u:dx*c-dz*s,v:dx*s+dz*c,c,s}},
  areaDone(){const a=this.area,q=this.areaBox(),[x,z]=a.a,L=a.add?a.L:new Set(),lo=(m,n)=>Math.min(m,n),hi=(m,n)=>Math.max(m,n);for(const o of this.M.obj){if(TYPES[o.t].one||TYPES[o.t].nat)continue;const dx=o.x-x,dz=o.z-z,u=dx*q.c-dz*q.s,v=dx*q.s+dz*q.c;if(u>=lo(0,q.u)&&u<=hi(0,q.u)&&v>=lo(0,q.v)&&v<=hi(0,q.v))L.add(o)}a.L=L;a.a=a.b=null;if(!a.named)a.name=L.size?this.nameFor([...L]):'';if(!L.size)this.toast('Nothing in that area');this.ui();this.busy=2},
  areaTap(px,py){const h=this.hit(px,py);let o=h&&h.obj;if(!o){let bd=24;for(const q of this.M.obj)if(!TYPES[q.t].nat&&(TYPES[q.t].cat===4||TYPES[q.t].rad<1.5)){const s=this.project(q.x,q._y+TYPES[q.t].cy,q.z);if(s){const d=Math.hypot(s[0]-px,s[1]-py);if(d<bd){bd=d;o=q}}}}if(!o||!this.M.obj.includes(o))return;if(TYPES[o.t].one){this.toast('A mission has only one of these, so it cannot be part of an item');return}const a=this.area;if(!a.L.delete(o))a.L.add(o);if(!a.named)a.name=a.L.size?this.nameFor([...a.L]):'';this.ui();this.busy=2},
  // a building or tower with everything that stands in it, on it or against it
  withIn(o){const L=[o];for(const q of this.M.obj)if(q!==o&&!TYPES[q.t].one&&!TYPES[q.t].nat&&Math.hypot(q.x-o.x,q.z-o.z)<60&&inBox(o,q.x,q.z)<.35&&(TYPES[q.t].rad*(q.s||1)<=TYPES[o.t].rad*(o.s||1)))L.push(q);return L},
  countOf(L){const g=L.reduce((a,o)=>a+(o.t==='guard'?1:crewOf(o)),0);return{g,txt:`${L.length} object${L.length===1?'':'s'}`+(g?`, with ${g} soldier${g===1?'':'s'}`:'')}},
  nameFor(L){const B=L.filter(o=>o.t!=='guard').sort((a,b)=>{const k=o=>(TYPES[o.t].cat===0?1e4:TYPES[o.t].post?9e3:0)+(TYPES[o.t].nat?-1e4:0)+(need(o.t).rad||0);return k(b)-k(a)}),g=this.countOf(L).g,s=g?`${g} soldier${g>1?'s':''}`:'';return(B[0]?TYPES[B[0].t].name+(s?' with '+s:''):s?s:'My item').slice(0,40)},
  areaRows(){const a=this.area,L=[...a.L];if(!L.length)return[el('div',{cls:'row'},el('b',{cls:'grow',textContent:'Select an area'}),btn('Cancel',()=>this.endArea())),el('p',{textContent:'Drag a box over the ground around everything you want to use again.'})];
    const n=el('input',{id:'arName',value:a.name,maxLength:40,'aria-label':'Name of the item',cls:'grow',on:{input:e=>{a.name=e.target.value;a.named=true},keydown:e=>{if(e.key==='Enter')this.saveArea()}}});
    return[el('div',{cls:'row'},el('b',{cls:'grow',textContent:this.countOf(L).txt}),btn('Cancel',()=>this.endArea())),el('div',{cls:'row'},n,btn('Save as my item',()=>this.saveArea(),{cls:'hot',id:'arSave'}))]},
  // frames around the chosen things and the box while you drag it
  areaInk(){const a=this.area,R=this.R,c=this.cam.d;if(a.a&&a.b){const q=this.areaBox(),[x,z]=a.a,P=(u,v)=>[x+u*q.c+v*q.s,z-u*q.s+v*q.c],C=[P(0,0),P(q.u,0),P(q.u,q.v),P(0,q.v)],wd=Math.max(.12,c*.0045),at=(p,r,t)=>{const X=lerp(p[0],r[0],t),Z=lerp(p[1],r[1],t);return[X,this.w.h(X,Z)+.25,Z]};for(let i=0;i<4;i++){const p=C[i],r=C[(i+1)%4],n=clamp(Math.ceil(Math.hypot(p[0]-r[0],p[1]-r[1])/4),1,60);for(let k=0;k<n;k++)R.ribbon(at(p,r,k/n),at(p,r,(k+1)/n),wd,[1,.97,.88,.95])}}
    // chosen things glow orange and get a frame on the ground
    let n=0;const far=a.L.size>60||c>130;for(const o of a.L){if(++n<220)this.frameBox(o,[1,.42,.12,.95]);if(o.t==='guard'||n>MAXPART)continue;const t=need(o.t),s=(o.s||1)*1.012,m=o._tl?o._m:M4.pose(o.x,o._y,o.z,o.r,0,0,s);for(const q of far?t.lo:[...t.parts,t.roof])R.add(q,m,[1,.36,.06,.5])}},
  // ---- saving
  packArea(L){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const o of L){x0=Math.min(x0,o.x);x1=Math.max(x1,o.x);z0=Math.min(z0,o.z);z1=Math.max(z1,o.z)}
    // the middle is the biggest thing when there is just one building, so it lands exactly where you click
    const B=L.filter(o=>TYPES[o.t].cat===0||TYPES[o.t].post),mx=B.length===1?B[0].x:(x0+x1)/2,mz=B.length===1?B[0].z:(z0+z1)/2;
    return L.map(o=>{const q=packObj(o);q.x=round2(o.x-mx);q.z=round2(o.z-mz);if(q.route)q.route=q.route.map(p=>[round2(p[0]-mx),round2(p[1]-mz)]);if(q.ties){q.ties=q.ties.filter(i=>L.some(p=>p.tid===i));if(!q.ties.length)delete q.ties}
      // standing on a tower or an upper floor: remember on what
      if(o.y>.02){let b=null;for(const p of L)if(p!==o&&p.t!=='guard'&&TYPES[p.t].cat!==4&&inBox(p,o.x,o.z)<.05&&need(p.t).bb[4]*(p.s||1)>.5&&(!b||TYPES[p.t].rad<TYPES[b.t].rad))b=p;if(b){q.on=L.indexOf(b);q.dy=round2(o._y-b._y)}}return q})},
  saveArea(){const a=this.area,L=[...a.L].filter(o=>this.M.obj.includes(o));if(!L.length)return;if(L.length>MAXPART){this.toast(`An item can hold ${MAXPART} objects. This area has ${L.length}`);return}
    const i={id:uid(),name:(a.name||'').trim().slice(0,40)||this.nameFor(L),t:Date.now(),o:this.packArea(L),pic:''};this.area=null;try{i.pic=this.picOf(L)}catch(e){console.warn(e)}
    this.mineAll().unshift(i);this.keepMine();this.sendMine(i);this.tool=1;this.cat=MINE;this.pick_(i);this.toast(`"${i.name}" is now in Build, My items. ${this.touchUI?'Tap':'Click'} the ground to place it`)},
  // a small photo of the real place
  picOf(L){const R=this.R,w=this.w,M=this.M,c={...this.cam},t=this.tool,h=this.hovP,s=this.sel,E=w.env,tm=M.time;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,top=0;for(const o of L){const T=need(o.t),r=Math.min(T.rad*(o.s||1),TYPES[o.t].line?2:40);x0=Math.min(x0,o.x-r);x1=Math.max(x1,o.x+r);z0=Math.min(z0,o.z-r);z1=Math.max(z1,o.z+r);top=Math.max(top,T.bb[4]*(o.s||1))}
    const r=Math.max(2.2,Math.hypot(x1-x0,z1-z0)*.36,Math.min(top,24)*.62),k=.62;let u='';try{this.moving_(performance.now());this.tool=9;w.env=makeEnv({...M,time:0,weather:0,hr:null,mist:0,mtv:0,sunT:0});w.env.fogD=0;M.time=0;this.sel=this.last=null;this.hovP=null;Object.assign(this.cam,{x:clamp((x0+x1)/2,-LIM,LIM),z:clamp((z0+z1)/2,-LIM,LIM),d:clamp(r/(.4586*k),12,SZ),p:.5,up:0});this.R.gStd=1;this.draw();
      const cx=(x0+x1)/2,cz=(z0+z1)/2,q=this.project(cx,this.w.h(cx,cz)+Math.min(top,24)*.42,cz),vp=this.cv.getBoundingClientRect(),fx=R.cw/vp.width,fy=R.ch/vp.height,H=R.ch*k,W=Math.min(H*84/58,R.cw),X=clamp((q?q[0]-vp.left:vp.width/2)*fx-W/2,0,R.cw-W),Y=clamp((q?q[1]-vp.top:vp.height/2)*fy-H/2,0,R.ch-H),cv=el('canvas',{width:168,height:116}),g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(R.cv,X,Y,W,H,0,0,168,116);u=cv.toDataURL('image/jpeg',.82)}finally{this.R.gStd=0;this.R.gNow=1;M.time=tm;makeEnv(M);w.env=E;Object.assign(this.cam,c);this.tool=t;this.hovP=h;this.sel=s;this.busy=2}return u},
  // ---- placing
  pick_(i){this.mine=i;this.last=null;this.lastG=null;this.rot=0;if(i)for(const q of i.o)if(Object.hasOwn(TYPES,q.type))need(q.type);this.ui();this.busy=2},
  // the objects of an item at a place, turned by a. Heights are worked out on the ground as it is there
  partsAt(i,x,z,a){const L=i.o.filter(q=>q&&Object.hasOwn(TYPES,q.type)&&!TYPES[q.type].wreck&&!TYPES[q.type].one).slice(0,MAXPART).map(q=>{const o=readObj(q),[u,v]=spin(o.x,o.z,a);o.x=x+u;o.z=z+v;o.r=wrapA(o.r+a);if(o.route)o.route=o.route.map(p=>{const[m,n]=spin(p[0],p[1],a);return[clamp(x+m,-LIM,LIM),clamp(z+n,-LIM,LIM)]});return o});return L},
  // cables inside the item join this copy only
  freshTies(L){const N=new Map();for(const o of L)if(o.tid){const n=tieId();N.set(o.tid,n);o.tid=n}for(const o of L)if(o.ties)o.ties=o.ties.map(i=>N.get(i)).filter(Boolean)},
  heights(i,L){i.o.forEach((q,k)=>{const o=L[k],b=L[q.on];if(!o||!b||!isFinite(q.dy)||b===o)return;const y=this.w.h(b.x,b.z)+(b.y||0)+q.dy-this.w.h(o.x,o.z);o.y=Math.abs(y)<.02?0:Math.round(clamp(y,-20,80)*100)/100})},
  placeMine(h,a=this.rot){const i=this.mine,M=this.M;if(!i)return;const L=this.partsAt(i,h.x,h.z,a);if(this.count()+L.length>MAXOBJ){this.toast(`Limit of ${MAXOBJ} objects reached`);return}if(L.some(o=>Math.max(Math.abs(o.x),Math.abs(o.z))>LIM-10)){this.toast('It does not fit here: this is the end of the world');return}for(const o of L)need(o.t);
    // buildings need level ground. Several buildings of one item stand on one level
    const F=L.filter(o=>TYPES[o.t].flat);if(F.length){this.w.fresh();const y=F.length>1?this.w.h(h.x,h.z):undefined;for(const o of F){this.w.level(o,y);o._ev=this.evenKey(o)}this.w.flush(1e9)}
    this.heights(i,L);this.freshTies(L);M.obj.push(...L);this.snd.noise(.06,900,300,.15);this.last=null;this.lastG=null;this.commit();this.lastG={i,x:h.x,z:h.z,a,hi:this.hi};this.ui()},
  // turning: the group you placed last, or the one about to be placed
  turnMine(d){const g=this.lastG;this.rot=wrapA((g&&g.hi===this.hi?g.a:this.rot)+d);if(g&&g.hi===this.hi){const m=this.mine;this.step(-1);this.mine=g.i;this.placeMine({x:g.x,z:g.z},this.rot);this.mine=m||g.i}this.ui();this.busy=2},
  editMine(){const g=this.lastG,n=g?this.partsAt(g.i,g.x,g.z,g.a).length:0,L=this.M.obj.slice(-n);this.startArea(L)},
  // see-through picture under the pointer
  ghostMine(h){const g=this.lastG;if(g&&g.hi===this.hi&&Math.hypot(g.x-h.x,g.z-h.z)<2.5)return;const R=this.R,X=this.X,L=this.partsAt(this.mine,h.x,h.z,this.rot),out=L.some(o=>Math.max(Math.abs(o.x),Math.abs(o.z))>LIM-10),k=out?[.8,.1,.1,.55]:[.95,.6,.2,.4];this.heights(this.mine,L);for(const o of L){const y=o._y=this.w.h(o.x,o.z)+(o.y||0);if(L.length<90)this.frameBox(o,out?[.9,.12,.1,.8]:[1,.9,.6,.55]);if(o.t==='guard'){drawSoldier(R,X.bodyLo,X.gunLo,{x:o.x,y,z:o.z,h:o.r,ph:0,amp:0,aim:.12,gun:armOf(o).g,t:0});continue}const t=need(o.t),m=!o.y&&this.w.lies(o.t)?this.w.tryAt(o.t,o.x,o.z,o.r,o.s||1):M4.pose(o.x,y,o.z,o.r,0,0,o.s||1);for(const q of L.length>60?t.lo:[...t.parts,t.roof])R.add(q,m,k);if(TOWS[o.t])this.w.ghostGun(R,o.t,m,o.r,k);if(o.t==='weapon')gunOn(R,X,o.weapon,M4.pose(o.x,y+.05,o.z,o.r,0,1.5))}},
  // ---- the tray
  mineRows(){const L=this.mineAll(),i=this.mine;if(!L.length)return[el('p',{textContent:'Nothing here yet. Choose a part of your map once, and place it as often as you like, also in other missions.'}),el('div',{cls:'row'},btn('Select an area',()=>this.startArea(),{cls:'hot'}))];
    const S=el('div',{cls:'scroll items'},...L.map(q=>{const b=el('button',{cls:'it','aria-pressed':String(q===i),title:q.name,on:{click:()=>this.pick_(q)}}),c=el('span',{cls:'pic mine'});if(/^data:image\/jpeg;base64,[\w+/=]+$/.test(q.pic||''))c.style.backgroundImage=`url("${q.pic}")`;b.append(c,el('span',{cls:'nm',textContent:q.name}));return b}),(()=>{const b=el('button',{cls:'it new',on:{click:()=>this.startArea()}});b.append(el('span',{cls:'pic plus',textContent:'+'}),'New item');return b})()),k=[S];
    if(i){const placed=this.lastG&&this.lastG.hi===this.hi,d=btn('Delete item',()=>{if(d.dataset.sure)this.dropMine(i);else{d.dataset.sure=1;d.textContent='Sure?';d.className='hot'}});
      k.push(el('div',{cls:'row'},btn('Turn left',()=>this.turnMine(Math.PI/12)),btn('Turn right',()=>this.turnMine(-Math.PI/12)),placed?btn('Select it',()=>this.editMine(),{title:'Choose the group you just placed'}):null,el('input',{id:'miName',value:i.name,maxLength:40,'aria-label':'Name of the item',cls:'grow',on:{change:e=>{i.name=e.target.value.trim().slice(0,40)||i.name;i.t=Date.now();this.keepMine();this.sendMine(i);this.ui()}}}),d))}
    return k},
  async dropMine(i){this.mineL=this.mineAll().filter(q=>q!==i);this.mine=null;this.lastG=null;this.keepMine();this.ui();this.toast('Item deleted. What you placed with it stays');if(this.db)try{await this.db.doc('items/'+i.id).delete()}catch(e){}}
});
// saved items come from the online store after the missions
{const C=App.prototype.cloud;App.prototype.cloud=async function(){await C.call(this);await this.syncMine()}}
