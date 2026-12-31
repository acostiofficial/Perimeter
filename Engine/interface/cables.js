"use strict";
// CABLES IN THE EDITOR: select a tower, press "Connect a cable", then choose the other tower

const TIES=6,tieId=()=>Math.random().toString(36).slice(2,8).padEnd(6,'0');
Object.assign(App.prototype,{
  tiesOf(o){return(this.w.cables||[]).filter(c=>c.a===o||c.b===o)},
  // why two towers cannot be joined, or nothing
  noTie(o,p){if(!TYPES[p.t].post)return'Choose a tower with a platform';if(this.tiesOf(o).some(c=>c.a===p||c.b===p))return'These two are already connected';if(this.tiesOf(o).length>=TIES||this.tiesOf(p).length>=TIES)return`A tower can hold ${TIES} cables`;const c=this.w.cable(o,p);if(c.L<8)return'These towers are too close to each other';if(c.L>CABLE_MAX)return`Too far: a cable can be ${CABLE_MAX} metres long`;if(!c.ok)return'One platform must be higher than the other, or you cannot slide';return''},
  tie_(p){const o=this.tie,e=this.noTie(o,p);if(e){this.toast(e);return}for(const q of[o,p])if(!q.tid)q.tid=tieId();(o.ties=o.ties||[]).push(p.tid);this.tie=null;this.sel=o;this.commit();const c=this.w.cable(o,p);this.toast(this.w.cableHits(c)?'Connected, but something is in the way. You would fall off there':`Connected: ${Math.round(c.L)} m. You slide from the ${lc(TYPES[c.a.t].name)} down`)},
  untie(c){for(const[a,b]of[[c.a,c.b],[c.b,c.a]])if(a.ties){a.ties=a.ties.filter(i=>i!==b.tid);if(!a.ties.length)delete a.ties}this.commit()},
  tieRows(o){if(this.tie)return[el('div',{cls:'row'},el('b',{cls:'grow',textContent:'Connect the '+lc(TYPES[o.t].name)}),btn('Cancel',()=>{this.tie=null;this.ui();this.busy=2})),el('p',{textContent:'Choose the other tower. Green ones fit. You always slide from the higher platform to the lower one.'})];
    const L=this.tiesOf(o);return[...L.map(c=>{const p=c.a===o?c.b:c.a,bad=this.w.cableHits(c);return el('div',{cls:'row'},el('span',{cls:'grow'+(bad||!c.ok?' warn':''),textContent:`Cable ${c.a===o?'down to':'from'} the ${lc(TYPES[p.t].name)}: ${Math.round(c.L)} m, ${Math.round(c.drop)} m down.`+(!c.ok?' Too flat to slide.':bad?' Something is in the way.':'')}),btn('Remove',()=>this.untie(c)))}),el('div',{cls:'row'},btn('Connect a cable',()=>{this.tie=o;this.ui();this.busy=2},{cls:'grow',id:'tieGo',title:'A cable to slide down to another tower'}))]},
  tieInk(){let n=0;for(const p of this.M.obj)if(p!==this.tie&&TYPES[p.t].post&&++n<80&&!this.noTie(this.tie,p)){this.frameBox(p,[.2,.85,.42,.95]);const y=p._y+this.w.deck(p.t).y*(p.s||1);if(p.y===0||!p.y)this.frameBox({...p,_y:y,y:1},[.2,.85,.42,.95])}}
});
{const D=App.prototype.draw;App.prototype.draw=function(...a){this.w.tieSel=this.sel;return D.apply(this,a)}}
{const A=App.prototype,{tap,props,hint,setTool,key,dup,open,pkey,hud,areaDone}=A;
  A.tap=function(x,y){if(!this.tie||this.tool!==0){this.tie=null;return tap.call(this,x,y)}let h=this.hit(x,y),o=h&&h.obj;if(o&&!TYPES[o.t].post)o=this.M.obj.find(p=>TYPES[p.t].post&&Math.hypot(p.x-o.x,p.z-o.z)<4)||o;if(!o){let bd=40;for(const p of this.M.obj)if(TYPES[p.t].post){const s=this.project(p.x,p._y+this.w.deck(p.t).y,p.z);if(s){const d=Math.hypot(s[0]-x,s[1]-y);if(d<bd){bd=d;o=p}}}}if(o&&o!==this.tie)this.tie_(o)};
  A.props=function(){if(this.tie&&this.tie!==this.sel)this.tie=null;const o=this.sel;if(this.tie)return this.tieRows(o);const k=props.call(this);if(o&&!this.area&&!this.route&&TYPES[o.t].post)k.splice(1,0,...this.tieRows(o));return k};
  A.hint=function(){hint.call(this);if(this.tie&&!(this.hu>performance.now())&&!this.play)$('hint').textContent=(this.touchUI?'Tap':'Click')+' the tower at the other end.'};
  A.setTool=function(i){this.tie=null;return setTool.call(this,i)};A.open=function(...a){this.tie=null;return open.apply(this,a)};
  A.key=function(e){if(!this.play&&e.code==='Escape'&&this.tie){this.tie=null;this.ui();this.busy=2;return}return key.call(this,e)};
  // a copy starts without cables
  A.dup=function(){const o=this.sel;dup.call(this);if(this.sel&&this.sel!==o&&this.sel.tid){delete this.sel.tid;delete this.sel.ties;this.w.strings()}};
  A.pkey=function(e){if(this.play?.zip&&!this.paused){if(e.code==='KeyV'){if(!e.repeat)this.play.zipFP=!this.play.zipFP;return}if(e.code==='KeyB')return}return pkey.call(this,e)};
  A.hud=function(){hud.call(this);const z=!!this.play?.zip;if(z!==this.zk){this.zk=z;for(const i of['cross','gmk'])$(i).style.visibility=z?'hidden':''}}}
