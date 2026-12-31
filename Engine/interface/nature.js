"use strict";
// NATURE IN THE EDITOR: plant by hand, clear a place with a round brush, or click one tree or stone to delete it

Object.assign(App.prototype,{
  // how many objects there are, without trees, bushes and rocks
  count(){let n=0;for(const o of this.M.obj)if(!TYPES[o.t].nat)n++;return n},
  // Mission, Terrain: one size for all grass, seen at once while the slider moves
  grassRow(){const M=this.M,o=el('span',{cls:'lv'}),show=()=>{o.textContent=Math.round(grassSize(M.gs)*100)+' %'},put=(v,end)=>{M.gs=grassSize(v);if(M.gs===1)delete M.gs;show();this.w.ver++;this.busy=2;if(end)this.save()},i=el('input',{type:'range',id:'grassSize','aria-label':'Grass size in percent',min:GRMIN*100,max:GRMAX*100,step:5,value:Math.round(grassSize(M.gs)*100),on:{input:e=>put(e.target.value/100),change:e=>put(e.target.value/100,true)}});show();
    return[el('h3',{textContent:'Grass size'}),el('div',{cls:'row'},el('label',{cls:'rg grow'},i,o),btn('Natural',()=>{i.value=100;put(1,true)})),el('p',{textContent:'All grass on the map, also the tall grass you planted. Crops on fields keep their size.'})]},
  // one plant set by hand
  plantSize(o){const l=this.range('Size',30,300,Math.round((o.s||1)*100),v=>{o.s=clamp(v/100,.3,3);o._m=o._gm=undefined;this.w.ver++;this.busy=2},' %');l.querySelector('input').addEventListener('change',()=>this.commit());return el('div',{cls:'row'},l)},
  weeding(){return this.tool===1&&this.cat===3&&!!this.nx},
  weedRows(){return[segs(['Plant','Remove'],this.nx?1:0,i=>{this.nx=i;this.last=null;this.ui();this.busy=2}),this.nx?el('div',{cls:'row'},this.range('Size',4,60,this.br.size,v=>this.br.size=v,' m')):null].filter(Boolean)},
  weed(px,py){const h=this.hit(px,py,false);if(!h)return;this.hov=h;const M=this.M,r=this.br.size/2,l=this.weedAt;if(l&&Math.hypot(l[0]-h.x,l[1]-h.z)<r*.4)return;if(!l)M.clr=[...M.clr||[]];this.weedAt=[h.x,h.z];
    // small circles inside the new one are not needed any more
    M.clr=M.clr.filter(c=>Math.hypot(c[0]-h.x,c[1]-h.z)+c[2]>r);if(M.clr.length<MAXCLR&&!M.clr.some(c=>Math.hypot(c[0]-h.x,c[1]-h.z)+r<=c[2]))M.clr.push([round2(h.x),round2(h.z),r]);this.w.weed(h.x,h.z,r)},
  // the tree, bush or stone under the pointer, when nothing you built is in front of it
  natHit(px,py,t){const d=this.dir(px,py),far=Math.max(1700,this.cam.d*3),r=this.w.ray(...this.eye,...d,Math.min(far,t+.5),0,{noRoof:this.noRoof,step:Math.max(3,this.cam.d/200)});return r.obj&&TYPES[r.obj.t].nat?r.obj:null},
  delNat(o){const M=this.M;if(M.obj.includes(o))M.obj=M.obj.filter(q=>q!==o);else if((M.clr||[]).length<MAXCLR)M.clr=[...M.clr||[],[Math.round(o.x*8)/8,Math.round(o.z*8)/8,.5]];this.sel=null;this.commit()}
});
{const A=App.prototype,{tap}=A;
  A.tap=function(px,py){if(this.tool===0&&!this.area&&!this.route&&!this.tie&&!this.sp){const h=this.hit(px,py),e=this.eye,t=h?Math.hypot(h.x-e[0],h.y-e[1],h.z-e[2]):1e5,o=this.natHit(px,py,t);if(o){this.dOf=null;this.sel=o;this.ui();this.busy=2;return}}return tap.call(this,px,py)}}
