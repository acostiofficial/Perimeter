"use strict";
// THE SCENE LIST IN GROUPS. Things of one kind that stand together (a run of fence, a row of lamps, the trees of a yard) get a folder of their own, the largest first. What stands alone follows below them.
// sceneGroups(list): [{key, n, x, z, r, items}]. The key stays the same as long as the first thing of the group is there
const GROUPID=new WeakMap();let groupN=0;
const sceneGroups=L=>{if(L.length<9)return null;const T=TYPES[L[0].t],far=T.line?T.line*1.45:clamp((T.rad||2)*3,12,45),up=L.map((_,i)=>i),top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},cell=new Map(),at=v=>Math.floor(v/far);
  L.forEach((o,i)=>{const a=at(o.x),b=at(o.z);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const j of cell.get((a+u)+','+(b+v))||[]){const q=L[j];if(Math.hypot(o.x-q.x,o.z-q.z)<=far){const m=top(i),n=top(j);if(m!==n)up[Math.max(m,n)]=Math.min(m,n)}}const k=a+','+b,c=cell.get(k);if(c)c.push(i);else cell.set(k,[i])});
  const G=new Map();L.forEach((o,i)=>{const k=top(i),g=G.get(k);if(g)g.push(o);else G.set(k,[o])});const all=[...G.values()],big=all.filter(g=>g.length>2).sort((a,b)=>b.length-a.length);if(!big.length||all.length===1)return null;
  return{groups:big.map(items=>{const o=items[0];if(!GROUPID.has(o))GROUPID.set(o,++groupN);let x=0,z=0,r=0;for(const q of items){x+=q.x/items.length;z+=q.z/items.length}for(const q of items)r=Math.max(r,Math.hypot(q.x-x,q.z-z));return{key:'group:'+GROUPID.get(o),items,x,z,r}}),rest:all.filter(g=>g.length<3).flat()}};
Object.assign(App.prototype,{
  // close every folder, or open the first level so that all kinds can be seen
  studioFold(open){this.studioFolders.clear();this.studioLimits.clear();this.studioSearchClosed=null;if($('studioSearch').value)$('studioSearch').value='';if(open)for(const c of[...CATS,'Other'])this.studioFolders.add('cat:'+c);this.studioLastSel=this.sel;this.studioTree();$('studioObjects').scrollTop=0},
  // show a whole group from above
  studioShowGroup(g){this.previewMode(false);this.tool=0;this.area=null;this.route=false;this.last=null;Object.assign(this.cam,{x:g.x,z:g.z,up:0,d:clamp(g.r*2.6+22,24,3000)});this.clampCam();this.busy=2;this.ui()},
  studioDropGroup(g,name){const S=new Set(g.items);this.M.obj=this.M.obj.filter(o=>!S.has(o));if(S.has(this.sel))this.sel=null;this.route=false;this.commit();this.toast(S.size+' x '+name+' deleted. Ctrl+Z brings them back.')}
});
if(!GAMEONLY&&$('studioSearch')){const b=(t,o,h)=>btn(t,()=>window.perimeter?.studioFold(o),{title:h});$('studioSearch').after(el('div',{id:'studioFold'},b('Collapse all',0,'Close every folder'),b('Show all kinds',1,'Open the folders, so that every kind of object can be seen')))}
