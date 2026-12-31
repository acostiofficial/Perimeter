"use strict";
// THE PANEL FOR ROADS AND RAILS IN THE PLACE YOU CHOSE (map/roads-here.js)
const WAYSETS=[{n:'None',o:{}},{n:'Everything',o:{}},{n:'Roads',o:{rail:false,river:false}},{n:'Railway',o:{road:0,river:false,homes:false}}];
Object.assign(App.prototype,{
  hereRows(o){const q=placeClean(this.M.place),T=LANDS[this.M.land??0]||LANDS[0],h=o.h||(o.h={river:true,rail:true,road:true,homes:true}),t=el('span',{cls:'lv',textContent:o.deep.toFixed(1)+' m'}),go=add=>{this.close();this.roadsHere({add,seed:o.seed,deep:o.deep,river:h.river,rail:h.rail,road:h.road?undefined:0,homes:h.homes})};
    return[el('p',{textContent:q?'Here: '+T.name+', '+Math.round(q.y)+' m high, '+(Math.hypot(q.x,q.z)/1000).toFixed(1)+' km from the middle. The land stays as it is.':'Here: the open basin in the middle of the '+T.name+'. The land stays as it is.'}),btn('Choose another place',()=>{this.close();this.placeOpen()}),
      el('div',{cls:'seg',role:'group','aria-label':'What is made'},...[['river','River'],['rail','Railway'],['road','Roads'],['homes','Villages']].map(([k,n])=>btn(n,()=>{h[k]=!h[k];this.sheet()},{'aria-pressed':String(!!h[k])}))),
      el('div',{cls:'row'},el('label',{textContent:'Number',htmlFor:'rmSeed'}),el('input',{id:'rmSeed',type:'number',min:0,max:4294967295,value:o.seed,cls:'grow',on:{input:e=>o.seed=e.target.valueAsNumber||0}}),btn('Another',()=>{o.seed=Math.floor(Math.random()*9000)+1;$('rmSeed').value=o.seed})),
      el('label',{cls:'rg'},'Depth of the river',el('input',{type:'range',id:'rmDeep',min:.5,max:12,step:.1,value:o.deep,'aria-label':'Depth of the river in metres',on:{input:e=>{o.deep=+e.target.value;t.textContent=o.deep.toFixed(1)+' m'}}}),t),
      el('div',{cls:'row'},btn('Add to this mission',()=>go(true),{cls:'hot grow',id:'rmAdd'}),btn('New mission here',()=>go(false),{cls:'grow',id:'rmGo'})),el('p',{textContent:'Added to this mission, your buildings stay and the ways go round them; Undo takes everything away again.'})]}
});
