"use strict";
// DOOR LOCKS IN THE EDITOR: for every building, and for every single door of it, what you find in the game:
//   l  locked, you have to pick the lock     u  closed but not locked     o  stands open
// Stored with the building as o.locks, one letter for each doorway, "-" where nothing was chosen (map/doors.js: doorSt)

const LOCKS=['l','u','o'],LOCKN=['Pick the lock','No lock','Stands open'],LOCKC={l:[.88,.25,.1],u:[.2,.72,.42],o:[.35,.68,.95]};
Object.assign(App.prototype,{
  gatesOf(o){return(this.w.gates||[]).filter(g=>g.o===o)},
  // the chosen door of the selected building; -1 means all of them
  doorSel(o){const n=this.gatesOf(o).length;return this.dOf===o&&this.dI<n?this.dI:n===1?0:-1},
  setLock(o,L,v){const n=TYPES[o.t].doors.length,s=[...(o.locks||'').padEnd(n,'-')].slice(0,n);for(const g of L)s[g.i]=v;o.locks=s.join('');this.commit()},
  doorRows(o){const G=this.gatesOf(o);if(!G.length)return[];const i=this.doorSel(o),L=i<0?G:[G[i]],S=new Set(L.map(g=>g.st)),st=S.size===1?L[0].st:'',R=[],one=G.length===1;
    const pick=el('div',{cls:'grow wide'},segs(LOCKN,LOCKS.indexOf(st),q=>this.setLock(o,L,LOCKS[q])));
    if(!one)R.push(el('div',{cls:'row'},el('span',{textContent:'Doors'}),el('div',{cls:'grow'},segs(['All',...G.map((_,q)=>String(q+1))],i+1,q=>{this.dOf=o;this.dI=q-1;this.busy=2;this.ui()}))));
    R.push(el('div',{cls:'row'},one?el('span',{textContent:'Door'}):null,pick));
    const same=this.M.obj.filter(q=>q!==o&&q.t===o.t),str=q=>this.gatesOf(q).map(g=>g.st).join(''),d=str(o),dif=same.filter(q=>str(q)!==d);
    if(dif.length)R.push(el('div',{cls:'row tight'},btn(`Same doors for every ${lc(TYPES[o.t].name)} (${dif.length} more)`,()=>{for(const q of dif){const n=TYPES[q.t].doors.length,s=Array(n).fill('-');for(const g of G)s[g.i]=g.st;q.locks=s.join('')}this.commit();this.toast('Done. Undo brings the old doors back')},{cls:'grow'})));
    return R},
  // corners of a doorway in the world
  gateRect(g){const o=g.o,d=g.d,s=g.s,y=o._y+d.y*s,P=(u,h)=>{const[a,b]=d.ax==='x'?[u,d.at]:[d.at,u];return[o.x+(a*o._c+b*o._s)*s,y+h*s,o.z+(-a*o._s+b*o._c)*s]};return[P(d.m-d.w/2,0),P(d.m+d.w/2,0),P(d.m+d.w/2,d.h),P(d.m-d.w/2,d.h)]},
  // coloured frames show each doorway of the selected building; the chosen one is filled
  doorMarks(o){const G=this.gatesOf(o),i=this.doorSel(o),R=this.R,wd=clamp(this.cam.d*.0045,.05,.5);G.forEach((g,n)=>{const Q=this.gateRect(g),on=G.length>1&&i===n,c=LOCKC[g.st],k=[...c,i<0||on||G.length===1?.95:.5],m=Q.reduce((a,p)=>v3.add(a,p,.25),[0,0,0]);
      for(let a=0;a<4;a++){const p=Q[a],q=Q[(a+1)%4],w=wd*(on?1.7:1),e=p=>{const u=v3.norm(v3.sub(p,m));return v3.add(p,u,w)},p2=e(p),q2=e(q);R.otri(p,q,q2,k);R.otri(p,q2,p2,k)}
      if(on){const f=[...c,.34];R.otri(Q[0],Q[1],Q[2],f);R.otri(Q[0],Q[2],Q[3],f)}})},
  // a tap on a doorway of the selected building chooses that door
  doorTap(px,py,h){const o=this.sel;if(!o||!TYPES[o.t].doors)return false;const e=this.eye,d=this.dir(px,py),far=h?Math.hypot(h.x-e[0],h.y-e[1],h.z-e[2])+.5:1e9;let b=-1,bt=far;this.gatesOf(o).forEach((g,i)=>{const Q=this.gateRect(g),u=v3.sub(Q[1],Q[0]),v=v3.sub(Q[3],Q[0]),n=v3.cross(u,v),k=v3.dot(n,d);if(Math.abs(k)<1e-6)return;const t=v3.dot(n,v3.sub(Q[0],e))/k;if(t<0||t>bt)return;const p=v3.sub(v3.add(e,d,t),Q[0]),a=v3.dot(p,u)/v3.dot(u,u),c=v3.dot(p,v)/v3.dot(v,v);if(a>-.12&&a<1.12&&c>-.08&&c<1.12){bt=t;b=i}});
    if(b<0)return false;this.dOf=o;this.dI=b;this.ui();this.busy=2;return true}
});
