"use strict";
// CHANGE A VEHICLE: click any vehicle, then Change vehicle, and pick another kind. It takes the same place and angle and
// keeps the patrol route and whatever else both kinds share. The list stays open, so you can try several

const isVehicle=o=>!!o&&(!!TYPES[o.t].drive||!!TYPES[o.t].uav);
Object.assign(App.prototype,{
  // the objects it would stand in
  touches(o){const w=this.w,T=need(o.t),b=T.bb,s=o.s||1,y=(o._y??w.oy(o))+.25,g=o._gone,L=new Set(),S=Math.sin(o.r),C=Math.cos(o.r),W=(b[3]-b[0])/2*s*.8,z0=b[2]*s+W,z1=b[5]*s-W,n=Math.max(1,Math.ceil((z1-z0)/1.2));if(T.drive?.fly)return L;
    for(const q of w.M.obj){if(q===o||!isVehicle(q)&&TYPES[q.t].cat===3)continue;const Q=need(q.t);if(!Q.c||(q.x-o.x)**2+(q.z-o.z)**2>(T.rad*s+Q.rad*(q.s||1))**2)continue;const m=q.s||1;for(let i=0;i<=n&&!L.has(q);i++){const l=z0+(z1-z0)*i/n,[u,v]=w.loc(q,o.x+S*l,o.z+C*l),r=W/m,f=(y-(q._y??w.oy(q)))/m;for(const c of Q.c)if(c[6]&1&&c[4]>f+.35&&c[1]<f+1.4/m&&(u-clamp(u,c[0],c[3]))**2+(v-clamp(v,c[2],c[5]))**2<r*r){L.add(q);break}}}return L},
  changeTo(id){const o=this.sel;if(!isVehicle(o)||o.t===id)return;const A=TYPES[o.t],B=need(id),D=B.drive,was=this.touches(o);this.route=false;o.t=id;
    // what the new one has no use for is put aside, and comes back when you pick one that can use it
    const K=this.swap?.o===o?this.swap.keep||(this.swap.keep={}):{},can={crew:!!B.mount,route:!!D,loop:!!D,skill:!!D,alt:!!D?.fly&&!!D.jet===!!A.drive?.jet};for(const k in can)if(!can[k]&&o[k]!==undefined){K[k]=k==='alt'?[!!A.drive.jet,o[k]]:o[k];delete o[k]}else if(o[k]===undefined&&K[k]!==undefined){if(k!=='alt'&&can[k])o[k]=K[k];else if(k==='alt'&&D?.fly&&K.alt[0]===!!D.jet)o.alt=K.alt[1]}o._rg=null;o._br=0;this.commit();this.busy=2;
    const hit=[...this.touches(o)].filter(q=>!was.has(q));this.toast(hit.length?`${B.name} is bigger and touches the ${lc(TYPES[hit[0].t].name)}. Move or turn it a little`:'Changed to '+(/^[A-Z][a-z]/.test(B.name)?lc(B.name):B.name))},
  changeRows(o){const S=this.swap,L=onShelf(S.cat),name=TYPES[o.t].name;return[
    el('div',{cls:'row'},el('b',{cls:'grow',textContent:name+': change it to'}),btn('Done',()=>{this.swap=null;this.ui()},{cls:'hot'})),
    el('div',{cls:'scroll'},...Object.keys(SHELVES).map(i=>btn(CATS[i],()=>{S.cat=+i;S.show=1;this.ui()},{cls:'chip','aria-pressed':String(+i===S.cat)}))),
    el('div',{cls:'scroll items'},...L.map(t=>{const b=el('button',{cls:'it','aria-pressed':String(t.id===o.t),on:{click:()=>this.changeTo(t.id)}}),c=itemPic(t.id);b.append(c,t.name);return b}))]}
});
{const A=App.prototype,{props,ui,setTool}=A;
  A.props=function(){const o=this.sel;if(this.swap&&(this.area||this.route||this.swap.o!==o))this.swap=null;if(this.area||!isVehicle(o))return props.call(this);if(this.swap)return this.changeRows(o);const k=props.call(this);k[0].lastChild.before(btn('Change vehicle',()=>{this.route=false;this.swap={o,cat:TYPES[o.t].shelf??5,show:1};this.ui()},{id:'chV'}));return k};
  A.setTool=function(i){this.swap=null;return setTool.call(this,i)};
  // bring the chosen picture into view when the list opens
  A.ui=function(){ui.call(this);const S=this.swap;if(S&&this.tool===0){const R=$('tray').querySelector('.scroll.items'),a=R?.querySelector('[aria-pressed=true]');if(R&&S.show)R.scrollLeft=a?a.offsetLeft-R.offsetLeft-(R.clientWidth-a.offsetWidth)/2:0;S.show=0}}}
